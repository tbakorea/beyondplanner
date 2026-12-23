const {test,expect}=require('@playwright/test');
const session={email:'identity-fixture@example.test',provider:'supabase',accessToken:'isolated-fixture-only',tier:'ceo',expiresAt:4102444800};
async function open(context,page,info){
  await context.addInitScript(({session,mode})=>{localStorage.setItem('beyondWorkAuthSession.v1',JSON.stringify(session));localStorage.setItem('beyondWorkOnboardingCollapsed.v1','1');if(mode)localStorage.setItem('beyondWorkMode',mode);},{session,mode:info.project.metadata.plannerMode});
  await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto('/dashboard/index.html');await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
  // The QA reset intentionally contains only days/weeks/months. Editing
  // identity needs the complete empty shape used by normal planner records.
  await page.evaluate(()=>{const empty=loadEmptyState();state.foundation||=empty.foundation;state.year||=empty.year;state.profile||={};});
}
async function seed(page){
  await page.evaluate(async()=>{
    state.profile={...state.profile,personaType:'ceo',personaCustom:'여러 현장 운영',goals:'채용 검토',decisionPrinciples:'야간 회의 금지',coachingStyle:'짧고 명확하게',healthStatus:'PRIVATE_HEALTH',medications:'PRIVATE_MEDICATION'};
    state.foundation.mission='책임 있는 운영';state.foundation.values=['책임'];state.year.goals=[];
    const d=ensureDay();d.tasks={A:[{id:'identity-cash',text:'현금흐름 점검',status:'미완료',done:false},{id:'identity-hire',text:'채용 검토',status:'미완료',done:false}],B:[],C:[]};
    invalidateCarryoverTaskCache();await saveState();renderAll();
  });
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
}
test.beforeEach(async({request})=>{await request.post('/qa/reset');});

test('identity card reuses saved fields, changes coaching ranking, and never calls AI on startup',async({context,page,request},info)=>{
  let calls=0;page.on('request',r=>{if(new URL(r.url()).pathname==='/api/ask')calls++;});
  await open(context,page,info);await page.evaluate(()=>{showView('foundation');setSettingsTab('user');renderAll();});
  await expect(page.locator('#coachingIdentityCard')).toContainText('기준 한 가지');
  await seed(page);await page.evaluate(()=>{showView('foundation');setSettingsTab('user');renderAll();});
  const card=page.locator('#coachingIdentityCard');await expect(card).toContainText('채용 검토');await expect(card).not.toContainText('PRIVATE_');
  await card.locator('[data-identity-edit]').click();const field=page.locator('[data-profile-field=decisionPrinciples]');await expect(field).toBeFocused();
  await field.fill('명확한 약속을 먼저 확인');await field.blur();
  await expect.poll(async()=>((await(await request.get('/qa/snapshot')).json()).state.profile||{}).decisionPrinciples).toBe('명확한 약속을 먼저 확인');
  await card.locator('[data-identity-coach]').click();await expect(page.locator('.identity-coach-note')).toContainText('채용 검토');
  await expect(page.locator('#coachMessage > strong')).toBeInViewport();
  await page.screenshot({path:info.outputPath('identity-coaching.png')});
  expect(await page.evaluate(()=>buildDailyIntelligence().blueprint.task.id)).toBe('identity-hire');
  await page.evaluate(async()=>{state.profile.goals='현금흐름 점검';await saveState();renderCoach();});
  expect(await page.evaluate(()=>buildDailyIntelligence().blueprint.task.id)).toBe('identity-cash');
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
  await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);
  await page.evaluate(()=>{showView('foundation');setSettingsTab('user');renderAll();});
  await expect(card).toContainText('명확한 약속을 먼저 확인');
  expect(calls).toBe(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.screenshot({path:info.outputPath('identity-card.png')});
});

test('question, assistant with no optional data, and voice share identical minimal identity',async({context,page},info)=>{
  await open(context,page,info);await seed(page);const seen=[];
  await page.route('**/api/ask',async r=>{
    const body=r.request().postDataJSON();seen.push(body);
    await r.fulfill({json:body.mode==='live'?{sdp:'v=0\r\nfixture'}:body.mode==='plan'?{summary:'검토',items:[],identityBasis:[]}:
      {answer:'채용 검토부터 확인하세요',identityBasis:[{criterionId:'goals',evidence:'채용 검토',reason:'등록한 목표와 연결한 제안',status:'aligned'}]}});
  });
  await page.evaluate(()=>void requestAiSearchAnswer('오늘 무엇을 먼저 할까요?'));
  await expect(page.locator('#searchResults')).toContainText('채용 검토부터');await expect(page.locator('.identity-answer-basis')).toContainText('추천 근거');
  await page.locator('.identity-answer-basis summary').click();await expect(page.locator('.identity-answer-basis')).toContainText('등록한 목표');
  await page.locator('.quick-strip > [data-top-view=day]').click();
  await page.locator('#assistantOpen').click();await page.locator('#assistInput').fill('다음 행동 추천');await page.locator('#assistAsk').click();
  await expect.poll(()=>seen.length).toBe(2);
  await expect(page.locator('#assistContent')).toContainText('답변의 연결 근거는 확인되지 않았습니다');
  expect(seen[1].context.identity).toEqual(seen[0].context.identity);expect(seen[1].context.tasks).toBeUndefined();
  expect(JSON.stringify(seen)).not.toContain('PRIVATE_');
  await page.evaluate(()=>{
    const track={stop(){window.fixtureMicStopped=true;}};
    // Keep all media objects synthetic. Native Audio/MediaDevices initialization
    // can stall headless WebKit; no physical microphone or audio driver is needed.
    Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>({getTracks:()=>[track],getAudioTracks:()=>[track]})}});
    Object.defineProperty(window,'Audio',{configurable:true,writable:true,value:class{play(){return Promise.resolve();}}});
    Object.defineProperty(window,'RTCPeerConnection',{configurable:true,writable:true,value:class{constructor(){this.iceGatheringState='complete';}addTrack(){}createDataChannel(){return this.channel={};}async createOffer(){return{type:'offer',sdp:'v=0\r\nfixture'};}async setLocalDescription(d){this.localDescription=d;}async setRemoteDescription(){window.fixtureVoiceReady=true;this.channel.onmessage({data:JSON.stringify({type:'session.started'})});}close(){}}});
  });
  await page.locator('#assistOptions summary').click();page.once('dialog',d=>d.accept());await page.locator('#assistLive').click();
  await expect.poll(()=>seen.length).toBe(3);await expect.poll(()=>page.evaluate(()=>window.fixtureVoiceReady)).toBe(true);
  expect(seen[2].context.identity).toEqual(seen[0].context.identity);
  await page.evaluate(()=>{state.profile.goals='새 목표';saveState();});
  await expect(page.locator('#assistStatus')).toContainText('기준이나 계정이 바뀌어');
  expect(await page.evaluate(()=>window.fixtureMicStopped)).toBe(true);
});

test('a response based on an older identity is never presented after an edit',async({context,page},info)=>{
  await open(context,page,info);await seed(page);let release,started=false;
  const gate=new Promise(r=>release=r);
  await page.route('**/api/ask',async r=>{started=true;await gate;await r.fulfill({json:{answer:'OUTDATED_ADVICE',identityBasis:[]}});});
  try {
    await page.evaluate(()=>void requestAiSearchAnswer('오늘 먼저 할 일'));
    await expect.poll(()=>started).toBe(true);await page.evaluate(()=>{state.profile.goals='새로운 기준';saveState();});release();
    await expect(page.locator('#searchResults')).toContainText('다시 질문');await expect(page.locator('#searchResults')).not.toContainText('OUTDATED_ADVICE');
  } finally {release();}
});

test('reported identity conflict requires review before any executable draft is shown',async({context,page,request},info)=>{
  await open(context,page,info);await seed(page);const before=(await(await request.get('/qa/snapshot')).json()).state;
  const date=await page.evaluate(()=>iso(selectedDate));
  await page.route('**/api/ask',r=>r.fulfill({json:{summary:'확인 필요',items:[{kind:'task',text:'야간 회의 검토',date,priority:'B'}],identityBasis:[],identityReviewRequired:true}}));
  await page.locator('#assistantOpen').click();await page.locator('#assistInput').fill('행동 제안');await page.locator('#assistAsk').click();
  await expect(page.locator('#assistContent')).toContainText('충돌 가능성');await expect(page.locator('#assistApply')).toBeHidden();
  await page.getByRole('button',{name:'기준을 확인했습니다 · 초안 검토'}).click();await expect(page.locator('#assistApply')).toBeVisible();
  expect((await(await request.get('/qa/snapshot')).json()).state).toEqual(before);
});

test('Free keeps identity editing local and offers no AI coaching entry',async({context,page},info)=>{
  if(info.project.metadata.plannerMode)await context.addInitScript(mode=>localStorage.setItem('beyondFree.preferences.v1',JSON.stringify({beyondWorkMode:mode})),info.project.metadata.plannerMode);
  const calls=[];page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))calls.push(r.url());});
  await page.goto('/free/');await expect(page.locator('#bootScreen')).toHaveCount(0);
  await page.evaluate(async()=>{state.profile.goals='기기 안의 목표';await saveState();showView('foundation');setSettingsTab('user');renderAll();});
  await expect(page.locator('#coachingIdentityCard')).toContainText('기기 안의 목표');
  await expect(page.locator('#coachingIdentityCard')).not.toContainText('코칭에 사용할');
  await expect(page.locator('[data-identity-coach]')).toBeHidden();await expect(page.locator('#assistantOpen')).toHaveCount(0);
  expect(calls).toEqual([]);
});
