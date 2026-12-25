"""Read-only, own-account output scope. Never provisions access or saves reports."""
import copy
import datetime as dt
import json
import os
import re
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler
from api.state import get_planner_state, bearer_token

SECTIONS = {'tasks', 'schedule', 'identity', 'goals', 'notes', 'review', 'owners', 'decisions'}
PRIVATE = {'finance', 'health', 'faith', 'coaching', 'contacts'}
PATTERNS = {
    'finance': r'자금|이자|대출|입금|출금|급여|납부|월세|헌금|은행|증권|개인재무|계좌|만원|억원|\b(?:money|loan|salary|finance)\b',
    'health': r'건강|진료|수술|복약|처방|혈압|병원|검진|수면|운동|헬스|\b(?:health|medical|medication|therapy)\b',
    'faith': r'기도|예배|성경|교회|신앙|목장|장로|헌금|\b(?:prayer|church|faith)\b',
    'coaching': r'심리상담|개인상담|부부상담|상담기록|코칭기록|AI\s*코칭|\b(?:counseling|coaching)\b',
}


class Denied(Exception):
    pass


def day(value):
    if not isinstance(value, str) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}', value):
        raise ValueError('날짜를 확인하세요.')
    return dt.date.fromisoformat(value)


def validate_scope(value):
    allowed = {'start', 'end', 'sections', 'sensitive', 'personalConsent', 'blank', 'timeStart', 'timeEnd'}
    if not isinstance(value, dict) or set(value) - allowed:
        raise ValueError('본인 출력 범위만 지정할 수 있습니다.')
    start, end = day(value.get('start')), day(value.get('end'))
    if not 0 <= (end - start).days <= 365:
        raise ValueError('기간은 최대 366일입니다.')
    for key, options in [('sections', SECTIONS), ('sensitive', PRIVATE)]:
        if not isinstance(value.get(key), list) or any(not isinstance(v, str) or v not in options for v in value[key]) or len(value[key]) > len(options):
            raise ValueError('출력 항목을 확인하세요.')
    if value['sensitive'] and value.get('personalConsent') is not True:
        raise Denied('민감 자료는 본인 출력 확인이 필요합니다.')
    first, last = value.get('timeStart', '08:00'), value.get('timeEnd', '22:00')
    if not isinstance(first, str) or not isinstance(last, str) or not re.fullmatch(r'(?:[01]\d|2[0-3]):00', first) or not re.fullmatch(r'(?:[01]\d|2[0-3]|24):00', last) or first >= last:
        raise ValueError('시간 범위를 확인하세요.')
    return {**value, 'start': start.isoformat(), 'end': end.isoformat(), 'timeStart': first, 'timeEnd': last,
            'blank': value.get('blank') is True, 'personalConsent': value.get('personalConsent') is True}


def read_json(url, token):
    key = os.getenv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '').strip()
    if not key:
        raise RuntimeError('권한 확인 구성이 필요합니다.')
    request = urllib.request.Request(url, headers={'apikey': key, 'Authorization': 'Bearer '+token, 'Accept': 'application/json'}, method='GET')
    with urllib.request.urlopen(request, timeout=15) as response:
        return json.loads(response.read().decode('utf-8'))


def approved_access(base, token, user_id):
    rows = read_json(base+'/rest/v1/user_access?user_id=eq.'+urllib.parse.quote(user_id, safe='')+'&select=approval_status,tier&limit=1', token)
    if not isinstance(rows, list) or not rows or not isinstance(rows[0], dict) or rows[0].get('approval_status') != 'approved':
        raise Denied('현재 계정의 사용 승인을 확인할 수 없습니다. 다시 로그인하거나 관리자에게 확인하세요.')
    return rows[0]


def project_source(source, scope):
    """Whitelist before responding. Sensitive text is excluded on the API too."""
    if scope['blank']:
        return {}
    selected, sensitive = set(scope['sections']), set(scope['sensitive'])
    excluded = 0
    count = 0
    characters = 0

    def clean(value, finance=False):
        nonlocal excluded, count, characters
        if not isinstance(value, str):
            return ''
        if len(value) > 12000:
            raise ValueError('너무 긴 기록이 있습니다. 해당 항목을 제외해주세요.')
        found = {k for k, pattern in PATTERNS.items() if re.search(pattern, value, re.I)}
        if finance:
            found.add('finance')
        if found - sensitive:
            excluded += 1
            return ''
        value = re.sub(r'https?://[^\s<>"\']+', '[링크 제외: 원본 앱에서 확인]', value, flags=re.I)
        value = re.sub(r'\b(?:access_token|refresh_token|api_key)\s*[:=]\s*[^\s,;]+|Bearer\s+[^\s,;]+', '[토큰 제외]', value, flags=re.I)
        if 'contacts' not in sensitive:
            value = re.sub(r'[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}', '[이메일 제외]', value)
            value = re.sub(r'(?:\+82[- .]?)?0?1[016789][- .]?\d{3,4}[- .]?\d{4}', '[연락처 제외]', value)
            value = re.sub(r'\b\d{6}-[1-4]\d{6}\b', '[개인번호 제외]', value)
        if value.strip():
            characters += len(value)
            if characters > 200000:
                raise ValueError('선택 텍스트가 너무 많습니다. 기간이나 항목을 줄여주세요.')
            count += 1
            if count > 5000:
                raise ValueError('선택 자료가 5,000개를 넘습니다. 기간이나 항목을 줄여주세요.')
        return value

    def fields(item, keys):
        if not isinstance(item, dict):
            return {}
        return {k: clean(item[k]) if isinstance(item.get(k), str) else copy.deepcopy(item[k])
                for k in keys if k in item and isinstance(item[k], (str, int, float, bool, type(None)))}

    result = {'days': {}, 'months': {}, 'weeks': {}}
    for key, value in (source.get('days') or {}).items():
        if not isinstance(key, str) or not scope['start'] <= key <= scope['end'] or not isinstance(value, dict):
            continue
        day(key)
        item = {}
        if 'tasks' in selected:
            item['tasks'] = {}
            for priority in ['A', 'B', 'C']:
                item['tasks'][priority] = []
                for task in (value.get('tasks') or {}).get(priority, []):
                    if not isinstance(task, dict):
                        continue
                    text = clean(task.get('text'), bool(task.get('financeItemId')))
                    if not text.strip():
                        continue
                    keys = ['priorityUnset','status','done','completed','checked','complete','isDone','postponeDate','deletedFromDate','carryoverDeletedFrom'] + (['delegate'] if 'owners' in selected else [])
                    item['tasks'][priority].append({**fields(task, keys), 'text': text})
        if 'schedule' in selected:
            item['appointments'] = {k: clean(v) for k, v in (value.get('appointments') or {}).items() if isinstance(k, str) and scope['timeStart'] <= k < scope['timeEnd']}
            item['appointmentMerges'] = {k: v for k, v in (value.get('appointmentMerges') or {}).items() if isinstance(k, str) and isinstance(v, (int, float)) and not isinstance(v, bool)}
            item['scheduleUnit'] = value.get('scheduleUnit') if value.get('scheduleUnit') in ['30', '60', 30, 60] else None
        if 'notes' in selected:
            item['memo'] = clean(value.get('memo'))
        if 'review' in selected:
            item.update({k: clean(value.get(k)) for k in ['record','wins','carry','lesson']})
        result['days'][key] = item
    if 'identity' in selected:
        foundation = source.get('foundation') or {}
        result['foundation'] = {'mission': clean(foundation.get('mission')), 'values': [clean(v) for v in foundation.get('values', [])],
                                'roles': [fields(r, ['role','goal','renewal']) for r in foundation.get('roles', [])]}
        result['profile'] = fields(source.get('profile'), ['job','roles','decisionPrinciples'])
    if 'goals' in selected:
        result.setdefault('profile', {}).update(fields(source.get('profile'), ['goals']))
        result['year'] = {'goals': [clean(v) for v in (source.get('year') or {}).get('goals', [])]}
        for key, value in (source.get('months') or {}).items():
            if isinstance(key, str) and scope['start'][:7] <= key <= scope['end'][:7] and isinstance(value, dict):
                result['months'][key] = {'focus': clean(value.get('focus')), 'projects': [clean(v) for v in value.get('projects', [])]}
        weeks = set()
        start, end = day(scope['start']), day(scope['end'])
        while start <= end:
            weeks.add((start-dt.timedelta(days=(start.weekday()+1)%7)).isoformat());start += dt.timedelta(days=1)
        for key in weeks:
            value = (source.get('weeks') or {}).get(key)
            if isinstance(value, dict):
                result['weeks'][key] = {'priorities': [fields(v, ['text','priority','priorityUnset','status','done','completed','checked']) for v in value.get('priorities', [])],
                                         'compass': [{**fields(r, ['role','goal']), 'actions': [clean(v) for v in r.get('actions', [])]} for r in value.get('compass', []) if isinstance(r, dict)]}
    if {'goals','decisions'} & selected:
        keys = (['title','goal','nextAction','dueDate','status'] if 'goals' in selected else ['title']) + (['decisionText','decisionDueDate'] if 'decisions' in selected else [])
        items = []
        for p in (source.get('projects') or {}).get('items', []):
            if not isinstance(p, dict):
                continue
            if p.get('title') in ['ㅇㅇ현장 공사계획','ㅇㅇ 행사','새 프로젝트'] and not any(p.get(k) for k in ['goal','decisionText','dueDate','decisionDueDate']) and p.get('nextAction','') in ['', '공사 범위와 소요자금 확인','일정과 체크리스트 확정']:
                excluded += 1
                continue
            items.append(fields(p, keys))
        result['projects'] = {'items': items}
    if 'health' in sensitive:
        result.setdefault('profile', {}).update(fields(source.get('profile'), ['healthStatus','exerciseGoal','exerciseLimits','recoveryPattern','medications']))
    if 'finance' in sensitive:
        result['finance'] = {'months': {key: [fields(r, ['title','amount','status']) for r in rows]
                                        for key, rows in (source.get('finance', {}).get('months') or {}).items() if scope['start'][:7] <= key <= scope['end'][:7]}}
    result['_outputExcluded'] = excluded
    return result


def collect(token, scope):
    base = os.getenv('NEXT_PUBLIC_SUPABASE_URL', '').strip().rstrip('/')
    if not base:
        raise RuntimeError('권한 확인 구성이 필요합니다.')
    user = read_json(base+'/auth/v1/user', token)
    user_id = user.get('id') if isinstance(user, dict) else None
    if not isinstance(user_id, str) or not user_id:
        raise Denied('로그인 계정을 확인할 수 없습니다.')
    access = approved_access(base, token, user_id)
    if 'decisions' in scope['sections'] and access.get('tier') != 'ceo':
        raise Denied('대표 결정 출력 권한이 없습니다.')
    payload = {'state': {}, 'updatedAt': ''} if scope['blank'] else get_planner_state(token)
    projected = project_source(payload.get('state') or {}, scope)
    current = approved_access(base, token, user_id)
    if current != access:
        raise Denied('접근 권한이 변경되었습니다. 다시 확인해주세요.')
    return {'source': projected, 'updatedAt': payload.get('updatedAt') or '', 'scope': scope,
            'checkedAt': dt.datetime.now(dt.timezone.utc).isoformat(), 'authority': 'own-approved-account'}


class handler(BaseHTTPRequestHandler):
    def reply(self, code, value):
        body = json.dumps(value, ensure_ascii=False).encode('utf-8')
        self.send_response(code);self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store');self.send_header('Content-Length', str(len(body)));self.end_headers();self.wfile.write(body)

    def do_GET(self):
        self.reply(401 if not bearer_token(self.headers) else 405, {'error': '로그인한 본인의 선택 출력 요청만 허용됩니다.'})

    def do_POST(self):
        token = bearer_token(self.headers)
        if not token:
            return self.reply(401, {'error': '로그인이 필요합니다.'})
        origin = self.headers.get('Origin')
        if origin and urllib.parse.urlparse(origin).netloc != self.headers.get('Host'):
            return self.reply(403, {'error': '다른 사이트의 출력 요청은 허용하지 않습니다.'})
        try:
            if urllib.parse.urlparse(self.path).query:
                raise ValueError('계정이나 타 지점 범위를 URL로 선택할 수 없습니다.')
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 16384:
                raise ValueError('출력 범위가 너무 큽니다.')
            scope = validate_scope(json.loads(self.rfile.read(size)))
            self.reply(200, collect(token, scope))
        except Denied as exc:
            self.reply(403, {'error': str(exc)})
        except (ValueError, TypeError, KeyError, AttributeError):
            self.reply(400, {'error': '기간·항목 또는 자료 형식을 확인해주세요.'})
        except urllib.error.HTTPError as exc:
            self.reply(exc.code if exc.code in [401,403] else 503, {'error': '현재 접근 권한과 원본을 확인할 수 없습니다. 출력하지 않았습니다.'})
        except (RuntimeError, OSError):
            self.reply(503, {'error': '현재 접근 권한과 원본을 확인할 수 없습니다. 출력하지 않았습니다.'})
