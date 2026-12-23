import importlib.util
import io
import json
import pathlib
import types
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('identity_ask', pathlib.Path(__file__).resolve().parents[1] / 'api/ask.py')
ask = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ask)


class IdentityCoachingTests(unittest.TestCase):
    def context(self):
        return {'identity': {'version': 1, 'criteria': [{'id': 'principles', 'label': 'untrusted label', 'text': '야간 회의 금지'},
                {'id': 'goals', 'text': '채용 검토'}]}, 'tasks': [['A', '야간 회의', '미완료']]}

    def test_only_registered_criteria_with_canonical_labels_are_forwarded(self):
        ctx = self.context()
        ctx['identity']['criteria'] += [None, {'id': [], 'text': 'bad'}, {'id': 'health', 'text': 'PRIVATE_HEALTH'}]
        self.assertEqual([x['id'] for x in ask.coaching_identity(ctx)['criteria']], ['goals', 'principles'])
        self.assertNotIn('PRIVATE_HEALTH', json.dumps(ask.coaching_identity(ctx)))
        self.assertEqual(ask.coaching_identity(ctx)['criteria'][1]['label'], '결정 기준')

    def test_legacy_clients_keep_identity_but_not_their_entire_private_profile(self):
        ctx = {'profile': {'personaType': 'ceo', 'goals': '채용 검토', 'healthStatus': 'PRIVATE_HEALTH', 'medications': 'PRIVATE_MEDICATION'}, 'mission': '책임 있는 운영'}
        data = ask.coaching_context(ctx)
        self.assertNotIn('profile', data)
        self.assertNotIn('PRIVATE_', json.dumps(data))
        self.assertIn('채용 검토', json.dumps(data, ensure_ascii=False))

    def test_budgets_preserve_whole_json_and_identity_before_long_history(self):
        ctx = self.context()
        ctx['matches'] = [{'text': '기록' * 5000} for _ in range(100)]
        for budget in [4000, 12000, 14000]:
            text = json.dumps(ask.coaching_context(ctx, budget), ensure_ascii=False)
            self.assertLessEqual(len(text), budget)
            self.assertEqual(json.loads(text)['identity'], ask.coaching_identity(ctx))

    def test_unproven_reference_or_quote_never_appears_as_verified_basis(self):
        good = {'criterionId': 'principles', 'reason': '시간 제한과 충돌할 수 있습니다', 'evidence': '야간 회의', 'status': 'review'}
        variants = [{**good, 'criterionId': 'invented'}, {**good, 'evidence': '존재하지 않는 계약'}, {**good, 'evidence': ' '},
                    {**good, 'status': 'certain'}, {**good, 'criterionId': []}, None]
        self.assertEqual(ask.verified_identity_basis(variants, self.context()), [])
        self.assertEqual(ask.verified_identity_basis([good], self.context()), [good])
        self.assertEqual(ask.verified_identity_basis([{**good, 'evidence': 'tasks'}], self.context()), [])

    def test_missing_records_may_only_be_reported_as_unclear(self):
        row = {'criterionId': 'goals', 'reason': '연결할 기록이 없습니다', 'evidence': '', 'status': 'unclear'}
        self.assertEqual(ask.verified_identity_basis([row], self.context()), [row])
        self.assertEqual(ask.verified_identity_basis([{**row, 'status': 'aligned'}], self.context()), [])

    def test_evidence_must_exist_inside_the_actual_request_budget(self):
        ctx = self.context()
        ctx['tasks'] = [['A', '근거%d-' % i + '가' * 1190, '미완료'] for i in range(30)]
        count = len(ask.coaching_context(ctx, 12000)['tasks'])
        row = {'criterionId': 'goals', 'reason': '목표 연결', 'evidence': '근거%d-' % count, 'status': 'aligned'}
        self.assertEqual(ask.verified_identity_basis([row], ctx, 12000), [])
        self.assertEqual(len(ask.verified_identity_basis([row], ctx, 14000)), 1)

    def test_truncated_criterion_is_disclosed_and_never_claimed_aligned(self):
        ctx = self.context()
        ctx['identity']['criteria'][1]['text'] = '채용 검토 ' * 200
        identity = ask.coaching_identity(ctx)
        self.assertTrue(identity['criteria'][0]['partial'])
        row = {'criterionId': 'goals', 'reason': '목표 관련', 'evidence': '야간 회의', 'status': 'aligned'}
        self.assertEqual(ask.verified_identity_basis([row], ctx)[0]['status'], 'review')

    def test_question_and_plan_use_the_same_identity_instructions_and_structured_basis(self):
        question = ask.answer_request('existing-model', '추천', self.context())
        plan = ask.plan_request('existing-model', '추천', self.context())
        self.assertIn(ask.IDENTITY_INSTRUCTIONS, question['input'][0]['content'])
        self.assertIn(ask.IDENTITY_INSTRUCTIONS, plan['instructions'])
        for request in [question, plan]:
            self.assertFalse(request['store'])
            self.assertTrue(request['text']['format']['strict'])
            self.assertIn('identityBasis', request['text']['format']['schema']['required'])

    def test_live_session_uses_the_same_bounded_identity(self):
        class Response:
            def __enter__(self): return io.BytesIO(b'{"transport":{"sdp":"fixture-answer"}}')
            def __exit__(self, *args): pass
        with patch.object(ask.urllib.request, 'urlopen', return_value=Response()) as call:
            self.assertEqual(ask.live_session('fixture-key', {'sdp': 'v=0\r\n', 'context': self.context()})['sdp'], 'fixture-answer')
        sent = json.loads(call.call_args.args[0].data)
        self.assertIn(ask.IDENTITY_INSTRUCTIONS, sent['session']['instructions'])
        self.assertIn('야간 회의 금지', sent['session']['instructions'])

    def test_handler_keeps_answer_compatibility_and_filters_provider_evidence(self):
        payload = {'question': '추천', 'context': self.context()}
        raw = json.dumps(payload).encode()
        output = []
        stub = types.SimpleNamespace(headers={'Content-Length': str(len(raw))}, rfile=io.BytesIO(raw), write_json=lambda status, value: output.append((status, value)))
        with patch.object(ask, 'require_signed_in_user', return_value={'email': 'fixture@example.test'}), \
             patch.object(ask, 'ai_allowed_for_user', return_value=True), \
             patch.dict(ask.os.environ, {'OPENAI_API_KEY': 'fixture-key'}), \
             patch.object(ask, 'call_openai', return_value=json.dumps({'answer': '확인해주세요', 'identityBasis': [{'criterionId': 'invented', 'status': 'review'}]})):
            ask.handler.do_POST(stub)
        self.assertEqual(output[0][0], 200)
        self.assertEqual(output[0][1]['answer'], '확인해주세요')
        self.assertEqual(output[0][1]['identityBasis'], [])
        self.assertTrue(output[0][1]['identityReviewRequired'], 'Filtering unsupported evidence must not erase a conflict warning')

    def test_auth_rejection_never_calls_the_model(self):
        output = []
        stub = types.SimpleNamespace(headers={}, write_json=lambda status, value: output.append(status))
        with patch.object(ask, 'require_signed_in_user', return_value=None), patch.object(ask, 'call_openai') as call:
            ask.handler.do_POST(stub)
        self.assertEqual(output, [403])
        call.assert_not_called()


if __name__ == '__main__':
    unittest.main()
