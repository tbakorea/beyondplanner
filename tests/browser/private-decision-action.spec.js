const {test,expect}=require('@playwright/test');
const session={email:'private-action-qa@example.test',provider:'supabase',accessToken:'isolated-fixture-only',tier:'ceo',expiresAt:4102444800};
test.beforeEach(async({request})=>{await request.post('/qa/reset');});
async function open(context,page,request,{free=false,future=false,cancelledToday=false}={}){
  await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await context.addInitScript(({session,free})=>{
    if(!free)localStorage.setItem('beyondWorkAuthSession.v1',JSON.stringify(session));
    localStorage.setItem('beyondWorkMode','ceo');
    localStorage.setItem('beyondFree.preferences.v1',JSON.stringify({beyondWorkMode:'ceo'}));
  },{session,free});
  if(!free){
    const snapshot=await(await request.get('/qa/snapshot')).json(),today=Object.keys(snapshot.state.days).sort().at(-1);
    snapshot.state.projects={items:[{id:'qa-private-project',title:'QA 본인이 고른 목표',goal:'QA 비공개 목표',nextAction:'QA 후속 확인',decisionText:'QA 차단 해제 결정',decisionDueDate:today,status:'진행'}]};
    if(future){
      const date=new Date(today+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+2);
      snapshot.state.days[date.toISOString().slice(0,10)]={tasks:{A:[{id:'qa-existing-task',text:'QA 이미 등록된 결정',projectTaskId:'project-decision:qa-private-project:QA 차단 해제 결정',status:'미완료',done:false}],B:[],C:[]},appointments:{}};
      if(cancelledToday)snapshot.state.days[today].tasks.A.push({id:'qa-cancelled-task',text:'QA 취소한 이전 결정',projectTaskId:'project-decision:qa-private-project:QA 차단 해제 결정',status:'취소',done:false});
    }
    await request.post('/api/state',{data:{state:snapshot.state,baseUpdatedAt:snapshot.updatedAt}});
  }
  await page.goto(free?'/free/':'/dashboard/index.html');await expect(page.locator('#bootScreen')).toHaveCount(0);
  if(free)await page.evaluate(async()=>{
    state.projects={items:[{id:'qa-private-project',title:'QA 본인이 고른 목표',decisionText:'QA 차단 해제 결정',decisionDueDate:iso(selectedDate),status:'진행'}]};
    await saveState();renderDay({forceLists:true});
  });
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
  await page.getByRole('button',{name:'오늘의 대표 결정'}).click();
}
for(const free of [false,true])test(`${free?'Free':'Paid'} registered decision opens the same private task without a duplicate, completion or telemetry`,async({context,page,request},info)=>{
  const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(!['127.0.0.1'].includes(new URL(r.url()).hostname))external.push(r.url());});
  await open(context,page,request,{free});
  const region=page.getByRole('region',{name:'향후 7일 대표 결정'});
  await expect(region).toContainText('사업 실적을 확인하지 않습니다');
  await region.locator('[data-add-decision]').click();await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
  const before=await page.evaluate(()=>JSON.stringify(state.days));
  const existing=await page.evaluate(()=>Object.values(ensureDay().tasks).flat().filter(t=>t.projectTaskId?.startsWith('project-decision:')).map(t=>({id:t.id,text:t.text,done:t.done})));
  expect(existing).toHaveLength(1);expect(existing[0].done).toBe(false);
  let posts=0;page.on('request',r=>{if(r.method()==='POST'&&new URL(r.url()).pathname.startsWith('/api/'))posts++;});
  await expect.poll(async()=>(await region.getByRole('button',{name:'QA 본인이 고른 목표 등록한 업무 보기'}).boundingBox())?.height||0).toBeGreaterThanOrEqual(44);
  await region.getByRole('button',{name:'QA 본인이 고른 목표 등록한 업무 보기'}).click();
  const target=page.locator('#taskBoard [data-project-decision-key]');
  await expect(target).toBeFocused();await expect(target).toBeInViewport({ratio:.95});
  await expect(target.locator('input.task-text-input')).not.toBeFocused();
  await page.evaluate(()=>renderDay({forceLists:true}));
  await expect(target).toBeFocused();
  expect(await page.evaluate(()=>JSON.stringify(state.days))).toBe(before);
  if(page.viewportSize().width<=640)await expect(page.locator('.day-main-panel')).toHaveClass(/is-focus-tasks/);
  expect(posts).toBe(0);expect(errors).toEqual([]);
  expect(external.some(u=>/analytics|telemetry|tracking/.test(u))).toBe(false);
  await page.screenshot({path:info.outputPath(`${free?'free':'paid'}-existing-action.png`)});
  await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);
  expect(await page.evaluate(()=>Object.values(ensureDay().tasks).flat().filter(t=>t.projectTaskId?.startsWith('project-decision:')).length)).toBe(1);
});

test('a removed source does not recreate its task from a stale shortcut',async({context,page,request})=>{
  await open(context,page,request);
  await page.locator('[data-add-decision]').click();
  // Finish the existing registration save before simulating a removed source.
  // Otherwise its authoritative response can restore the still-saved project.
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
  const before=await page.evaluate(()=>JSON.stringify(state.days));
  // Exercise the stale handler atomically: a queued paint between pointer
  // down/up can replace this deliberately invalidated fixture's old button.
  await page.evaluate(()=>{
    const stale=document.querySelector('[data-open-decision]');
    state.projects.items=[];
    stale.click();
  });
  expect(await page.evaluate(()=>JSON.stringify(state.days))).toBe(before);
  await expect(page.locator('[data-open-decision]')).toHaveCount(0);
});

test('a future registered task opens its own date and preserves its identity and incomplete state',async({context,page,request})=>{
  await open(context,page,request,{future:true});
  const saved=await(await request.get('/qa/snapshot')).json();
  const targetDate=Object.keys(saved.state.days).sort().at(-1);
  await page.locator('[data-open-decision]').click();
  expect(await page.evaluate(()=>iso(selectedDate))).toBe(targetDate);
  const target=page.locator('#taskBoard [data-project-decision-key]');await expect(target).toBeFocused();
  const record=await page.evaluate(()=>Object.values(ensureDay().tasks).flat().find(t=>t.id==='qa-existing-task'));
  expect(record).toMatchObject({id:'qa-existing-task',done:false,text:'QA 이미 등록된 결정'});
});

test('paid decisions remain behind the existing login entry',async({page})=>{
  await page.goto('/dashboard/index.html');
  await expect(page).toHaveURL(/\/login(?:\/|\?)/);
  await expect(page.locator('.project-decisions')).toHaveCount(0);
});

test('an active future original wins over a cancelled same-key task on Today',async({context,page,request})=>{
  await open(context,page,request,{future:true,cancelledToday:true});
  // Date navigation initializes existing blank entry slots. Compare actual records.
  const records=()=>page.evaluate(()=>Object.entries(state.days).flatMap(([dayKey,day])=>Object.values(day.tasks||{}).flat()
    .filter(t=>t.text?.trim()).map(t=>({dayKey,id:t.id,text:t.text,done:Boolean(t.done),status:t.status,link:t.projectTaskId||null}))));
  const before=await records();
  await page.locator('[data-open-decision]').click();
  const row=page.locator('#taskBoard [data-project-decision-task-id="qa-existing-task"]');
  await expect(row).toBeFocused();
  await expect(page.locator('#taskBoard [data-project-decision-task-id="qa-cancelled-task"]')).toHaveCount(0);
  expect(await records()).toEqual(before);
});

test('a stale shortcut cannot open a removed task or bypass pending database validation',async({context,page,request})=>{
  await open(context,page,request);
  await page.locator('[data-add-decision]').click();await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
  await page.evaluate(()=>{resumeServerValidationRequired=true;});
  await page.locator('[data-open-decision]').click();
  await expect(page.locator('[data-decision-navigation-status]')).toHaveText('최신 기록 확인 후 다시 열어주세요.');
  await expect(page.locator('#taskBoard [data-project-decision-key]')).not.toBeFocused();
  await page.evaluate(()=>{
    resumeServerValidationRequired=false;
    for(const list of Object.values(ensureDay().tasks))for(let i=list.length-1;i>=0;i--)if(list[i].projectTaskId?.startsWith('project-decision:'))list.splice(i,1);
  });
  await page.locator('[data-open-decision]').click();
  await expect(page.locator('[data-open-decision]')).toHaveCount(0);
  expect(await page.evaluate(()=>Object.values(ensureDay().tasks).flat().filter(t=>t.projectTaskId?.startsWith('project-decision:')).length)).toBe(0);
});

test('jumping to a registered action preserves another pending Korean edit through retry',async({context,page,request})=>{
  await open(context,page,request);
  await page.locator('[data-add-decision]').click();await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
  let offline=true;
  await context.route('**/api/state*',route=>offline&&route.request().method()==='POST'?route.abort():route.continue());
  const input=page.locator('#taskBoard .task-text-input').first();
  await input.fill('QA 보존할 한글 초안');await input.press('Enter');
  await page.locator('[data-open-decision]').click();
  await expect(page.locator('#taskBoard [data-project-decision-key]')).toBeFocused();
  expect(await page.evaluate(()=>Object.values(ensureDay().tasks).flat().some(t=>t.text==='QA 보존할 한글 초안'))).toBe(true);
  offline=false;
  await page.evaluate(()=>flushPlannerSave('QA pending draft retry'));
  await expect.poll(async()=>{
    const {state}=await(await request.get('/qa/snapshot')).json();
    return Object.values(state.days).flatMap(d=>Object.values(d.tasks||{}).flat()).some(t=>t.text==='QA 보존할 한글 초안');
  },{timeout:20000}).toBe(true);
});
