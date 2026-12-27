// Hypothetical integration contract ONLY. Not imported by the app or API.
// Source-side authorization/cohort membership is an assumption, not implemented here.
const assert=require('node:assert/strict');
function hypotheticalWorkSummary(events,{allowedSource,authorized,cohort,start,end}){
  if(!authorized||!Array.isArray(cohort))return{measurable:false,reason:'권한 또는 업무 대상 분모 미확인'};
  const eligible=new Set(cohort.filter(p=>p.eligibleWorkDays>0&&p.joinedAt<=start).map(p=>p.id));
  const unique=new Map();
  for(const event of events){
    // Never inspect personal planner bodies, titles, diaries or finance fields.
    if(event.source!==allowedSource||event.source==='planner'||!eligible.has(event.actor))continue;
    if(event.at<start||event.at>=end||!event.id||!event.sourceId)continue;
    if(!['next_action_result','approved_result'].includes(event.kind))continue;
    if(event.kind==='next_action_result'&&!event.outcomeCode)continue;
    if(event.kind==='approved_result'&&(event.approved!==true||!event.proofRef))continue;
    unique.set(event.source+':'+event.id,event);
  }
  const meaningful=[...unique.values()];
  return{measurable:eligible.size>0,eligible:eligible.size,
    participants:new Set(meaningful.map(e=>e.actor)).size,
    verifiedResults:new Set(meaningful.filter(e=>e.kind==='approved_result')
      .map(e=>e.source+':'+e.sourceId+':'+e.proofRef)).size};
}
const options={allowedSource:'work-fixture',authorized:true,start:'2026-12-21',end:'2026-12-28',cohort:[
  {id:'a',eligibleWorkDays:5,joinedAt:'2026-12-01'},
  {id:'b',eligibleWorkDays:4,joinedAt:'2026-12-01'},
  {id:'leave',eligibleWorkDays:0,joinedAt:'2026-12-01'},
  {id:'new',eligibleWorkDays:2,joinedAt:'2026-12-24'},
]};
const action={source:'work-fixture',id:'action-1',sourceId:'record-1',actor:'a',at:'2026-12-23',kind:'next_action_result',outcomeCode:'next_step_agreed'};
const fixtures=[action,{...action},
  {...action,id:'view',actor:'b',kind:'pageview'},
  {...action,id:'login',actor:'b',kind:'login'},
  {...action,id:'personal',source:'planner',kind:'approved_result',approved:true,proofRef:'private'},
  {...action,id:'new-person',actor:'new'},
  {...action,id:'holiday',actor:'leave'},
  {...action,id:'old',at:'2026-12-20'},
  {...action,id:'unverified',kind:'approved_result',approved:false},
  {...action,id:'verified',kind:'approved_result',approved:true,proofRef:'source-proof-1'},
  {...action,id:'verified-replayed',kind:'approved_result',approved:true,proofRef:'source-proof-1'},
];
assert.deepEqual(hypotheticalWorkSummary(fixtures,options),{measurable:true,eligible:2,participants:1,verifiedResults:1});
assert.equal(hypotheticalWorkSummary(fixtures,{...options,authorized:false}).measurable,false);
assert.equal(hypotheticalWorkSummary(fixtures,{...options,cohort:null}).measurable,false);
const output=JSON.stringify(hypotheticalWorkSummary(fixtures,options));
for(const forbidden of ['actor','sourceId','proofRef','private','personal'])assert.equal(output.includes(forbidden),false);
console.log('Hypothetical work-only aggregate contract passed; no live data or runtime integration.');
