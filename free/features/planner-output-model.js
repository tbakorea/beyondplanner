/* Read-only planner projection. No ensure/normalize/save, inferred deadlines or completion writes. */
(() => {
  'use strict';
  const sections = ['tasks','schedule','identity','goals','notes','review','owners','decisions'];
  const privateTypes = ['finance','health','faith','coaching','contacts'];
  const patterns = {
    finance:/자금|이자|대출|입금|출금|급여|납부|월세|헌금|은행|증권|개인재무|계좌|만원|억원|\b(?:money|loan|salary|finance)\b/i,
    health:/건강|진료|수술|복약|처방|혈압|병원|검진|수면|운동|헬스|\b(?:health|medical|medication|therapy)\b/i,
    faith:/기도|예배|성경|교회|신앙|목장|장로|헌금|\b(?:prayer|church|faith)\b/i,
    coaching:/심리상담|개인상담|부부상담|상담기록|코칭기록|AI\s*코칭|\b(?:counseling|coaching)\b/i,
  };
  const str = v => typeof v === 'string' ? v.trim() : '';
  const arr = v => Array.isArray(v) ? v : [];
  const xml = v => String(v ?? '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'�').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  function date(v) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return false;
    const d = new Date(v+'T12:00:00Z');return Number.isFinite(+d) && d.toISOString().slice(0,10) === v;
  }
  function shift(v,n) { const d=new Date(v+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10); }
  const dow = v => new Date(v+'T12:00:00Z').getUTCDay();
  function period(type,start) {
    if (!date(start)) throw Error('날짜를 확인해주세요.');
    if(type==='week'){start=shift(start,-((dow(start)+6)%7));return[start,shift(start,6)];}
    if(type==='month')return[start.slice(0,7)+'-01',shift(start.slice(0,7)+'-01',32).slice(0,7)+'-01'].map((v,i)=>i?shift(v,-1):v);
    if(type==='annual')return[start.slice(0,4)+'-01-01',start.slice(0,4)+'-12-31'];
    if(type==='quarter'){const m=Math.floor((Number(start.slice(5,7))-1)/3)*3+1;const a=start.slice(0,4)+'-'+String(m).padStart(2,'0')+'-01';const d=new Date(a+'T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+3);return[a,shift(d.toISOString().slice(0,10),-1)];}
    return[start,start];
  }
  function config(c={}) {
    const template=['day','week','month','goals','annual','quarter','custom'].includes(c.template)?c.template:'day';
    if(!date(c.start)||!date(c.end)||c.end<c.start||(+new Date(c.end+'T12:00:00Z')-+new Date(c.start+'T12:00:00Z'))/86400000>365)throw Error('기간은 실제 날짜로 최대 366일 이내에서 선택해주세요.');
    if(['day','week','month','annual','quarter'].includes(template)&&JSON.stringify(period(template,c.start))!==JSON.stringify([c.start,c.end]))throw Error('양식의 날짜 범위를 맞춰주세요. 임의 기간은 맞춤 출력을 사용하세요.');
    const sensitive=arr(c.sensitive).filter(x=>privateTypes.includes(x));
    if(sensitive.length && c.personalConsent!==true)throw Error('민감 항목은 본인 출력 경고를 확인해주세요.');
    const first=c.timeStart||'08:00',last=c.timeEnd||'22:00';
    if(!/^(?:[01]\d|2[0-3]):00$/.test(first)||!/^(?:[01]\d|2[0-3]|24):00$/.test(last)||first>=last)throw Error('시간 범위를 확인해주세요.');
    return{template,start:c.start,end:c.end,sections:arr(c.sections).filter(x=>sections.includes(x)),sensitive,personalConsent:c.personalConsent===true,
      blank:c.blank===true,detail:c.detail==='detail'?'detail':'summary',landscape:c.landscape===true,mono:c.mono===true,
      title:mask(secrets(str(c.title))).slice(0,80),extra:arr(c.extra).map(str).filter(Boolean).slice(0,4).map(x=>mask(secrets(x)).slice(0,40)),
      lines:Math.min(12,Math.max(0,Number(c.lines)||0)),timeStart:first,timeEnd:last};
  }
  function categories(text,row={}) {return Object.keys(patterns).filter(k=>patterns[k].test(text)||(k==='finance' && row.financeItemId));}
  function mask(text) {return text.replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g,'[이메일 제외]').replace(/(?:\+82[- .]?)?0?1[016789][- .]?\d{3,4}[- .]?\d{4}/g,'[연락처 제외]').replace(/\b\d{6}-[1-4]\d{6}\b/g,'[개인번호 제외]');}
  function secrets(text){return text.replace(/https?:\/\/[^\s<>"']+/gi,'[링크 제외: 원본 앱에서 확인]').replace(/\b(?:access_token|refresh_token|api_key)\s*[:=]\s*[^\s,;]+|Bearer\s+[^\s,;]+/gi,'[토큰 제외]');}
  function completed(t={}) {
    const s=str(t.status);if(['진행중','위임','취소','연기'].includes(s))return false;
    const truth=v=>v===true||v===1||typeof v==='string'&&['true','1','yes','y','done','complete','completed','checked','완료','완료됨'].includes(v.trim().toLowerCase());
    return ['done','complete','completed','checked','완료','완료됨'].includes(s.toLowerCase())||s.startsWith('완료 ')||['done','completed','checked','complete','isDone'].some(k=>truth(t[k]));
  }
  function placeholder(p){return p&&['ㅇㅇ현장 공사계획','ㅇㅇ 행사','새 프로젝트'].includes(str(p.title))&&!str(p.goal)&&!str(p.decisionText)&&!str(p.dueDate)&&!str(p.decisionDueDate)&&['','공사 범위와 소요자금 확인','일정과 체크리스트 확정'].includes(str(p.nextAction));}
  function build(raw,c,meta={}) {
    c=config(c);const s=c.blank?{}:(raw||{}),rows=[];let excluded=Number(s._outputExcluded)||0,characters=0;
    const has=k=>c.sections.includes(k);
    const clean=(value,row={})=>{const text=str(value);if(!text)return'';if(text.length>12000)throw Error('너무 긴 기록이 있습니다. 해당 항목을 제외하거나 원본을 확인해주세요.');if(categories(text,row).some(k=>!c.sensitive.includes(k))){excluded++;return'';}return c.sensitive.includes('contacts')?secrets(text):mask(secrets(text));};
    function add(section,day,kind,text,extras={}){
      const v=clean(text,extras);if(!v)return;
      characters+=v.length;if(characters>200000)throw Error('선택한 텍스트가 너무 많습니다. 기간이나 항목을 줄여주세요.');
      if(rows.length>=5000)throw Error('선택 자료가 5,000행을 넘습니다. 기간이나 항목을 줄여주세요.');
      rows.push({section,date:date(day)?day:'',kind,text:v,priority:str(extras.priority)||'',status:str(extras.status)||'',owner:has('owners')?clean(extras.delegate||extras.owner):'',due:date(extras.due)?extras.due:'',number:typeof extras.number==='number'&&Number.isFinite(extras.number)?extras.number:null,source:extras.source||section});
    }
    const keys=Object.keys(s.days||{}).filter(k=>date(k)&&k>=c.start&&k<=c.end).sort();
    for(const key of keys){
      const d=s.days[key]||{};
      if(has('tasks'))for(const p of ['A','B','C'])for(const t of arr(d.tasks?.[p])){
        if(!t||typeof t!=='object')continue;
        if([t.deletedFromDate,t.carryoverDeletedFrom].some(v=>date(v)&&v<=key))continue;
        const done=completed(t);add('tasks',key,'업무',t.text,{...t,priority:t.priorityUnset?'?':p,status:done?'완료':str(t.status)||'확인 필요',due:t.postponeDate,source:'일간 우선업무'});
      }
      if(has('schedule'))for(const [time,text]of Object.entries(d.appointments||{}).sort()){
        if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||time<c.timeStart||time>=c.timeEnd)continue;
        const span=Number(d.appointmentMerges?.[time]||1),unit=Number(d.scheduleUnit),start=Number(time.slice(0,2))*60+Number(time.slice(3));
        const end=Number.isInteger(span)&&span>=1&&span<=48&&[30,60].includes(unit)?start+span*unit:null;
        const endText=end!==null&&end<=1440?String(Math.floor(end/60)).padStart(2,'0')+':'+String(end%60).padStart(2,'0'):'종료 미정';
        add('schedule',key,'일정',text,{status:time+'-'+endText,source:'일간 시간별 일정'});
      }
      if(has('notes'))add('notes',key,'메모',d.memo,{source:'일간 메모'});
      if(has('review'))for(const [field,label]of [['record','성찰 기록'],['wins','완료·성과 기록'],['carry','이월 검토 기록'],['lesson','개선 기록']])add('review',key,label,d[field],{source:'일간 '+field});
    }
    if(has('identity')){
      add('identity','','사명',s.foundation?.mission,{source:'나의 기준 · 사명'});
      arr(s.foundation?.values).forEach(v=>add('identity','','가치',v,{source:'나의 기준 · 가치'}));
      arr(s.foundation?.roles).filter(r=>r&&(str(r.goal)||str(r.renewal))).forEach(r=>add('identity','','역할',`${str(r.role)} · ${str(r.goal)||str(r.renewal)}`,{source:'나의 기준 · 역할 목표'}));
      for(const [field,label]of [['job','역할'],['roles','역할'],['decisionPrinciples','결정 기준']])add('identity','',label,s.profile?.[field],{source:'나의 기준 · '+field});
    }
    if(has('goals')){
      add('goals','','목표',s.profile?.goals,{source:'나의 정보 · 현재 목표(기간 연결 확인 필요)'});
      arr(s.year?.goals).forEach(v=>add('goals','','등록 연간 목표',v,{source:'연간 목표(원본에 연도 연결 없음)'}));
      for(const [key,m]of Object.entries(s.months||{}).sort())if(/^\d{4}-\d{2}$/.test(key)&&key>=c.start.slice(0,7)&&key<=c.end.slice(0,7)){
        add('goals','','월간 중점',m?.focus,{source:key+' 월간 중점'});arr(m?.projects).forEach(v=>add('goals','','월간 계획',v,{source:key+' 월간 계획'}));
      }
      const weekKeys=new Set();for(let k=c.start;k<=c.end;k=shift(k,1))weekKeys.add(shift(k,-dow(k)));
      for(const key of weekKeys){const w=s.weeks?.[key];if(!w)continue;
        arr(w.priorities).forEach(t=>add('goals','','주간 초점',t?.text,{priority:t?.priorityUnset?'?':str(t?.priority),status:completed(t)?'완료':str(t?.status)||'확인 필요',source:key+' 시작 원본 주간'}));
        arr(w.compass).forEach(r=>{add('goals','','역할 목표',r?.goal?str(r.role)+' · '+r.goal:'',{source:key+' 주간 역할'});arr(r?.actions).forEach(a=>add('goals','','다음 행동',a,{source:key+' 주간 행동'}));});
      }
      for(const p of arr(s.projects?.items)){
        if(placeholder(p)){excluded++;continue;}
        add('goals','','프로젝트 목표',p?.goal?str(p.title)+' · '+p.goal:'',{status:str(p?.status)||'확인 필요',source:'본인 프로젝트 · 현재 등록 목표'});
        add('goals','','다음 행동',p?.nextAction?str(p.title)+' · '+p.nextAction:'',{due:p?.dueDate,source:'본인 프로젝트 · 다음 행동'});
      }
    }
    if(has('decisions'))for(const p of arr(s.projects?.items))if(!placeholder(p))add('decisions','','결정 검토',p?.decisionText?str(p.title)+' · '+p.decisionText:'',{status:'결정 확정 여부 확인 필요',due:p?.decisionDueDate,source:'앱 내 본인 프로젝트 결정 · 외부 미연결'});
    if(c.sensitive.includes('health'))for(const k of ['healthStatus','exerciseGoal','exerciseLimits','recoveryPattern','medications'])add('private','','건강 · '+k,s.profile?.[k],{source:'본인이 선택한 건강 항목'});
    if(c.sensitive.includes('finance')){
      for(const [key,items]of Object.entries(s.finance?.months||{}))if(key>=c.start.slice(0,7)&&key<=c.end.slice(0,7))for(const m of arr(items)){
        const numeric=typeof m?.amount==='number'?m.amount:/^-?\d+(?:,\d{3})*(?:\.\d+)?$/.test(String(m?.amount??''))?Number(String(m.amount).replaceAll(',','')):null;
        add('private','','개인 재무 기록',m?.title,{status:str(m?.status)||'확인 필요',number:numeric,source:key+' Money · 저장 행(합산·실적 추정 안 함)'});
      }
    }
    const title=c.title||({day:'일간 플래너',week:'주간 플래너',month:'월간 플래너',goals:'목표 · 결정 회고',annual:'연간 목표 로드맵',quarter:'분기 목표 · 회고',custom:'맞춤 플래너'}[c.template]);
    const missing=Math.round((+new Date(c.end+'T12:00:00Z')-+new Date(c.start+'T12:00:00Z'))/86400000)+1-keys.length;
    const notes=[c.blank?'기록을 넣지 않은 빈 양식입니다.':'출처: '+(meta.edition==='free'?'이 기기에 저장한 본인 기록':'서버에서 재확인한 본인 승인 계정 기록')+' · 원본을 수정하지 않습니다.',
      '확정 상태는 원본에 없으므로 작성 기록입니다. 상태는 출력 기준일의 현재 저장값이며 과거 그날의 실적을 복원한 것이 아닙니다.',
      '이월은 당일 미완료 검토와 직접 작성한 이월 기록입니다. 자동 후보를 생성하거나 다음 날로 복사하지 않습니다.',
      '연간 목표의 연도·분기 연결, 진척률·증빙은 원본에 없으면 확인 필요입니다. 외부 앱 자료와 기본 예시 그대로인 프로젝트는 연결·집계하지 않습니다.'];
    if(!c.blank&&missing>0)notes.push(`선택 ${missing+keys.length}일 중 저장 일간 기록 ${keys.length}일. 미작성 날짜는 확인 필요입니다.`);
    if(excluded)notes.push(`선택하지 않은 민감 항목·기본 예시 ${excluded}개를 제외했습니다. 자유 입력의 민감 내용은 자동 판별이 완전하지 않습니다.`);
    return{config:c,title,rows,notes,excluded,missing,storedDays:keys.length,private:c.sensitive.length>0,
      status:c.blank?'빈 양식':!rows.length?'자료 없음 · 확인 필요':excluded||missing>0?'부분 집계 · 작성 기록':'작성 기록',
      asOf:meta.asOf||new Date().toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}),revision:String(meta.revision||''),source:meta.edition==='free'?'기기 기록':'본인 계정 DB'};
  }
  function spreadsheet(report){
    if(report.config.blank||report.config.detail!=='detail'||!report.rows.length)throw Error('Excel은 기록이 있는 상세형에서만 저장할 수 있습니다.');
    const cell=(v,type='String')=>`<Cell${type==='DateTime'?' ss:StyleID="date"':type==='Number'?' ss:StyleID="number"':''}><Data ss:Type="${type}">${xml(v)}</Data></Cell>`;
    const line=(r,height)=>'<Row'+(height?' ss:AutoFitHeight="1" ss:Height="'+height+'"':'')+'>'+r.join('')+'</Row>';
    const header=['날짜','구분','중요도','원본 상태','선택 기록','담당자','원본 기한','원본 수치','출처'];
    const rows=report.rows.flatMap(r=>{
      const chunks=[];let part='',breaks=0;for(const char of Array.from(r.text)){part+=char;if(char==='\n')breaks++;if(Array.from(part).length>=300||breaks>=10){chunks.push(part);part='';breaks=0;}}if(part||!chunks.length)chunks.push(part);
      return chunks.map((text,i)=>line([r.date?cell(r.date+'T00:00:00','DateTime'):cell('기간 연결 확인 필요'),cell(r.kind+(i?' (계속 '+(i+1)+')':'')),cell(r.priority),cell(r.status),cell(text),cell(r.owner),r.due?cell(r.due+'T00:00:00','DateTime'):cell('미정'),i?cell('수치 앞 행 참조'):r.number!==null?cell(r.number,'Number'):cell('확인 필요'),cell(r.source)],Math.min(360,Math.max(40,Math.ceil(text.length/27+(text.match(/\n/g)||[]).length+3)*13))));
    });
    return'<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="Default"><Alignment ss:Vertical="Top" ss:WrapText="1"/><Font ss:FontName="맑은 고딕" ss:Size="10"/></Style><Style ss:ID="date"><NumberFormat ss:Format="yyyy-mm-dd"/></Style><Style ss:ID="number"><NumberFormat ss:Format="#,##0.##"/></Style></Styles><Worksheet ss:Name="선택 기록"><Table><Column ss:Width="85"/><Column ss:Width="95"/><Column ss:Width="50"/><Column ss:Width="110"/><Column ss:Width="300"/><Column ss:Width="80"/><Column ss:Width="85"/><Column ss:Width="90"/><Column ss:Width="240"/>'+line([cell(report.title)])+line([cell(report.config.start+' ~ '+report.config.end+' · 기준 '+report.asOf+' KST · '+report.status)])+line([cell('선택된 표 기록만 포함 · 복원용 백업 아님 · 원본 수치와 미기록을 구분')])+line(header.map(x=>cell(x)))+rows.join('')+'</Table></Worksheet></Workbook>';
  }
  const api={sections,privateTypes,patterns,xml,date,shift,dow,period,config,categories,mask,completed,build,spreadsheet};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(typeof registerPlannerFeature==='function')registerPlannerFeature('outputModel',api);
})();
