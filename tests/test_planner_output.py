import copy
import io
import json
import types
import unittest
import threading
import urllib.request
import urllib.error
from http.server import HTTPServer
from unittest.mock import patch
from api import planner_output as output


class PlannerOutputTests(unittest.TestCase):
    def scope(self, **changes):
        return output.validate_scope({'start':'2026-12-25','end':'2026-12-25','sections':['tasks','schedule','identity','goals'],'sensitive':[],**changes})

    def source(self):
        return {'profile':{'job':'본인 역할','healthStatus':'PRIVATE_HEALTH','email':'PRIVATE_EMAIL'},'foundation':{'mission':'실행','values':['성실','신앙'],'roles':[]},
                'days':{'2026-12-25':{'tasks':{'A':[{'text':'본인 업무','done':False},{'text':'개인 이자','financeItemId':'private'},{'text':'고객 상담 010-1234-5678 https://x.test/?access_token=SECRET'}],'B':[],'C':[]},'appointments':{'09:00':'회의','23:00':'범위 밖'},'memo':'PRIVATE_MEMO'},'2026-12-24':{'memo':'OUTSIDE_RANGE'}},
                'finance':{'months':{'2026-12':[{'title':'실제 기록','amount':0}]}},'year':{'goals':['실제 목표']},'projects':{'items':[{'title':'프로젝트','goal':'검토','budget':99999,'notes':'PRIVATE_COST','decisionText':'PRIVATE_DECISION'}]}}

    def test_scope_rejects_other_users_branches_invalid_dates_and_unconsented_private_fields(self):
        for extra in [{'user_id':'someone-else'},{'branch':'other'},{'start':'2026-02-30'},{'end':'2028-01-01'},{'sections':['unknown']}]:
            with self.assertRaises((ValueError, TypeError)):
                self.scope(**extra)
        with self.assertRaises(output.Denied):self.scope(sensitive=['health'])

    def test_server_projection_is_read_only_and_excludes_unselected_fields_and_secrets(self):
        source=self.source();before=copy.deepcopy(source);data=output.project_source(source,self.scope());text=json.dumps(data,ensure_ascii=False)
        for marker in ['PRIVATE_','SECRET','OUTSIDE_RANGE','범위 밖','010-1234-5678','financeItemId','99999']:
            self.assertNotIn(marker,text)
        self.assertIn('고객 상담',text);self.assertGreater(data['_outputExcluded'],0);self.assertEqual(source,before)

    def test_private_opt_in_is_explicit_and_retains_actual_zero_without_inference(self):
        data=output.project_source(self.source(),self.scope(sensitive=['health','finance'],personalConsent=True))
        self.assertEqual(data['profile']['healthStatus'],'PRIVATE_HEALTH');self.assertEqual(data['finance']['months']['2026-12'][0]['amount'],0)
        self.assertNotIn('email',data['profile'])

    def test_blank_does_not_copy_any_source_records(self):
        self.assertEqual(output.project_source(self.source(),self.scope(blank=True)),{})

    def test_collection_checks_current_approval_before_and_after_reading_only_own_rls_state(self):
        seen=[]
        def read(url,token):
            seen.append((url,token));return {'id':'verified-owner'} if url.endswith('/auth/v1/user') else [{'approval_status':'approved','tier':'ceo'}]
        with patch.dict('os.environ',{'NEXT_PUBLIC_SUPABASE_URL':'https://fixture.invalid'}),patch.object(output,'read_json',side_effect=read),patch.object(output,'get_planner_state',return_value={'state':self.source(),'updatedAt':'revision'}) as state:
            result=output.collect('verified-token',self.scope());state.assert_called_once_with('verified-token')
        self.assertEqual(result['authority'],'own-approved-account');self.assertEqual(len(seen),3)
        self.assertTrue(all('verified-owner' in url for url,_ in seen[1:]));self.assertNotIn('verified-token',json.dumps(result))

    def test_suspended_missing_access_or_other_tier_decisions_fail_closed(self):
        for access in [[],[{'approval_status':'suspended','tier':'ceo'}],[{'approval_status':'pending'}]]:
            with patch.object(output,'read_json',return_value=access),self.assertRaises(output.Denied):output.approved_access('https://fixture','token','owner')
        with patch.dict('os.environ',{'NEXT_PUBLIC_SUPABASE_URL':'https://fixture.invalid'}),patch.object(output,'read_json',side_effect=[{'id':'owner'},[{'approval_status':'approved','tier':'staff'}]]),patch.object(output,'get_planner_state') as state,self.assertRaises(output.Denied):
            output.collect('token',self.scope(sections=['decisions']))
        state.assert_not_called()

    def test_revocation_during_collection_never_returns_a_snapshot(self):
        values=[{'id':'owner'},[{'approval_status':'approved','tier':'ceo'}],[{'approval_status':'suspended','tier':'ceo'}]]
        with patch.dict('os.environ',{'NEXT_PUBLIC_SUPABASE_URL':'https://fixture.invalid'}),patch.object(output,'read_json',side_effect=values),patch.object(output,'get_planner_state',return_value={'state':self.source()}),self.assertRaises(output.Denied):output.collect('token',self.scope())

    def handler(self,body=None,token='',origin=None,path='/api/planner_output'):
        h=object.__new__(output.handler);raw=json.dumps(body or {}).encode();h.rfile=io.BytesIO(raw);h.path=path;h.headers={'Content-Length':str(len(raw)),'Host':'fixture.test'}
        if token:h.headers['Authorization']='Bearer '+token
        if origin:h.headers['Origin']=origin
        calls=[];h.reply=types.MethodType(lambda self,code,data:calls.append((code,data)),h);return h,calls

    def test_direct_url_anonymous_and_cross_origin_requests_are_blocked(self):
        h,calls=self.handler();h.do_GET();self.assertEqual(calls[-1][0],401)
        h,calls=self.handler(token='token');h.do_GET();self.assertEqual(calls[-1][0],405)
        h,calls=self.handler(self.scope(),token='token',origin='https://other.test');h.do_POST();self.assertEqual(calls[-1][0],403)

    def test_api_cannot_accept_a_foreign_record_or_user_selector(self):
        for body,path in [({**self.scope(),'user_id':'other'},'/api/planner_output'),(self.scope(),'/api/planner_output?user_id=other')]:
            h,calls=self.handler(body,token='token',path=path)
            with patch.object(output,'collect') as collect:h.do_POST();collect.assert_not_called()
            self.assertEqual(calls[-1][0],400)

    def test_oversized_text_fails_instead_of_silently_truncating_a_record(self):
        source=self.source();source['days']['2026-12-25']['tasks']['A']=[{'text':'가'*12001}]
        with self.assertRaises(ValueError):output.project_source(source,self.scope())

    def test_http_contract_has_no_store_and_never_creates_a_public_file(self):
        class QuietHandler(output.handler):
            def log_message(self, *args):pass
        server=HTTPServer(('127.0.0.1',0),QuietHandler)
        thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
        address='http://127.0.0.1:'+str(server.server_port)
        try:
            with self.assertRaises(urllib.error.HTTPError) as denied:urllib.request.urlopen(address+'/api/planner_output')
            self.assertEqual(denied.exception.code,401);self.assertEqual(denied.exception.headers['Cache-Control'],'no-store')
            request=urllib.request.Request(address+'/api/planner_output',data=json.dumps(self.scope()).encode(),headers={'Authorization':'Bearer fixture','Content-Type':'application/json','Origin':address})
            with patch.object(output,'collect',return_value={'source':{'days':{}},'scope':self.scope(),'authority':'own-approved-account'}) as collect:
                with urllib.request.urlopen(request) as response:
                    self.assertEqual(response.status,200);self.assertEqual(response.headers['Cache-Control'],'no-store');self.assertIsNone(response.headers.get('Access-Control-Allow-Origin'))
                    payload=json.load(response);self.assertNotIn('url',payload);self.assertNotIn('token',payload)
                collect.assert_called_once()
        finally:
            server.shutdown();server.server_close();thread.join(timeout=2)
