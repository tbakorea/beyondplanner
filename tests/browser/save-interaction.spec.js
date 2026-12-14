const {test,expect}=require('@playwright/test');
const session={email:'save-qa@example.test',provider:'supabase',accessToken:'isolated-fixture-only',tier:'ceo',expiresAt:4102444800};
async function open(context,page,info){
  await context.addInitScript(({session,mode})=>{
    localStorage.setItem('beyondWorkAuthSession.v1',JSON.stringify(session));
    localStorage.setItem('beyondWorkOnboardingCollapsed.v1','1');
    if(mode)localStorage.setItem('beyondWorkMode',mode);
  },{session,mode:info.project.metadata.plannerMode});
  await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto('/dashboard/index.html');
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(page.locator('#topSaveStatus')).toHaveAttribute('data-save-state','saved');
}
test.beforeEach(async({request})=>{await request.post('/qa/reset');});

test('automatic panel alignment is instant even when CSS requests smooth scrolling',async({context,page},info)=>{
  test.skip(!['iphone-compact','iphone-large','ipad'].includes(info.project.name),'Paged touch layouts');
  await open(context,page,info);
  const result=await page.evaluate(async()=>{
    const node=document.querySelector('#daySwipe');
    const target=node.querySelector('[data-panel="main"]');
    node.style.setProperty('scroll-snap-type','none','important');
    node.scrollTo({left:target.offsetLeft+70,behavior:'instant'});
    scrollDayPanel('main','auto');
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    return {left:node.scrollLeft,target:target.offsetLeft};
  });
  const button=await page.locator('#taskBoard .task-cycle').first().boundingBox();
  // A real press/release must keep its target while a slow touch is held.
  await page.mouse.click(button.x+button.width/2,button.y+button.height/2,{delay:120});
  await expect(page.locator('#dailyCompletion')).toHaveText('1/20');
  expect(Math.abs(result.left-result.target)).toBeLessThanOrEqual(1);
});

test('completion paints before acknowledgement and never claims an unconfirmed save',async({context,page,request},info)=>{
  const initial=await(await request.get('/qa/snapshot')).json();
  const today=Object.keys(initial.state.days).sort().at(-1);
  await open(context,page,info);
  await expect(page.locator('#headerSaveCaption')).toHaveText('저장 완료');
  const headerGeometry=()=>page.evaluate(()=>Object.fromEntries(
    ['.brand-row h1','#weatherChip','#headerSaveClock','#coachBubble','#dailyDateSwipeZone'].map(selector=>{
      const {x,y,width,height}=document.querySelector(selector).getBoundingClientRect();
      return [selector,{x,y,width,height}];
    })
  ));
  const before=await headerGeometry();
  let release,posting=false;
  const gate=new Promise(resolve=>{release=resolve;});
  await context.route('**/api/state',async route=>{
    if(route.request().method()==='POST'){posting=true;await gate;}
    await route.continue();
  });
  try {
    const first=page.locator('#taskBoard .task-row').filter({has:page.locator('input[value="QA 업무 01"]')});
    await first.locator('.task-cycle').click();
    await expect(first).toHaveClass(/marker-check/);
    await expect(page.locator('#dailyCompletion')).toHaveText('1/20');
    await expect.poll(()=>posting).toBe(true);
    await expect(page.locator('#topSaveStatus')).not.toHaveAttribute('data-save-state','saved');
    await expect(page.locator('#headerSaveCaption')).toHaveText('저장 중');
    await expect(page.locator('#headerSaveCaption')).toBeVisible();
    await expect(page.locator('#headerSaveClock')).toHaveAttribute('aria-label',/저장 완료 표시 후 닫아 주세요/);
    expect(await headerGeometry()).toEqual(before);
    const caption=await page.locator('#headerSaveCaption').boundingBox();
    const header=await page.locator('.app-header').boundingBox();
    expect(caption.x).toBeGreaterThanOrEqual(0);
    expect(caption.x+caption.width).toBeLessThanOrEqual(page.viewportSize().width);
    expect(caption.y+caption.height).toBeLessThanOrEqual(header.y+header.height);
    await page.screenshot({path:info.outputPath('save-awareness.png')});
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(page.locator('#headerSaveCaption')).toHaveText('저장 중');
    const snapshot=await(await request.get('/qa/snapshot')).json();
    expect(snapshot.state.days[today].tasks.A[0].done).toBe(false);
    const second=page.locator('#taskBoard .task-row').filter({has:page.locator('input[value="QA 업무 02"]')});
    await second.locator('.task-cycle').click();
    await expect(second).toHaveClass(/marker-check/);
    release();
    await expect(page.locator('#topSaveStatus')).toHaveAttribute('data-save-state','saved');
    await expect(page.locator('#headerSaveCaption')).toHaveText('저장 완료');
    await expect(page.locator('#headerSaveClock')).not.toHaveAttribute('aria-label',/닫아 주세요/);
    const saved=await(await request.get('/qa/snapshot')).json();
    expect(saved.state.days[today].tasks.A.slice(0,2).map(t=>t.done)).toEqual([true,true]);
    await page.reload();
    await expect(page.locator('#bootScreen')).toHaveCount(0);
    await expect(first).toHaveClass(/marker-check/);
    await expect(second).toHaveClass(/marker-check/);
  } finally {release();}
});

test('sleeping offline edits preserve both newer completions from other devices',async({browser,context,page,request},info)=>{
  const initial=await(await request.get('/qa/snapshot')).json();
  const today=Object.keys(initial.state.days).sort().at(-1);
  await open(context,page,info);
  const mac=await browser.newContext({...info.project.use,timezoneId:'Asia/Seoul'});
  const phone=await browser.newContext({...info.project.use,timezoneId:'Asia/Seoul'});
  let offline=true;
  try {
    const desktop=await mac.newPage(),mobile=await phone.newPage();
    await open(mac,desktop,info);await open(phone,mobile,info);
    await context.route('**/api/state',r=>offline&&r.request().method()==='POST'?r.abort():r.continue());
    await page.locator('#taskBoard .task-text-input').nth(2).fill('QA 보존할 오프라인 입력');
    await page.locator('#taskBoard .task-text-input').nth(2).blur();
    await page.evaluate(()=>{
      Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));
      plannerHiddenAt=Date.now()-3600000;
    });
    for(const [target,label] of [[desktop,'QA 업무 01'],[mobile,'QA 업무 02']]){
      const row=target.locator('#taskBoard .task-row').filter({has:target.locator(`input[value="${label}"]`)});
      await row.locator('.task-cycle').click();
      await expect(row).toHaveClass(/marker-check/);
      await expect(target.locator('#topSaveStatus')).toHaveAttribute('data-save-state','saved');
    }
    offline=false;
    await page.evaluate(()=>{
      Object.defineProperty(document,'hidden',{configurable:true,value:false});
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect.poll(async()=>{
      const {state}=await(await request.get('/qa/snapshot')).json();
      const tasks=Object.values(state.days[today].tasks).flat();
      return {first:tasks.find(t=>t.id==='qa-1')?.done,second:tasks.find(t=>t.id==='qa-2')?.done,independent:tasks.find(t=>t.id==='qa-3')?.text};
    },{timeout:20000}).toEqual({first:true,second:true,independent:'QA 보존할 오프라인 입력'});
    await page.reload();
    await expect(page.locator('#bootScreen')).toHaveCount(0);
    await expect(page.locator('#dailyCompletion')).toHaveText('2/20');
    await expect(page.locator('#taskBoard input[value="QA 보존할 오프라인 입력"]')).toHaveCount(1);
  } finally {offline=false;await mac.close();await phone.close();}
});

test('closing immediately after an offline completion preserves it through restart and reconnect',async({context,page,request},info)=>{
  const initial=await(await request.get('/qa/snapshot')).json();
  const today=Object.keys(initial.state.days).sort().at(-1);
  await open(context,page,info);
  let offline=true;
  await context.route('**/api/state',route=>offline&&route.request().method()==='POST'?route.abort():route.continue());
  page.on('dialog',dialog=>dialog.accept());
  const first=page.locator('#taskBoard .task-row').filter({has:page.locator('input[value="QA 업무 01"]')});
  await first.locator('.task-cycle').click();
  // Request restart immediately, without waiting for a save acknowledgement.
  await page.reload();
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(first).toHaveClass(/marker-check/);
  await expect(page.locator('#topSaveStatus')).not.toHaveAttribute('data-save-state','saved');
  await expect(page.locator('#headerSaveCaption')).not.toHaveText('저장 완료');
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('aria-label',/저장 완료 표시 후 닫아 주세요/);
  offline=false;
  await page.evaluate(()=>window.dispatchEvent(new Event('online')));
  await expect(page.locator('#topSaveStatus')).toHaveAttribute('data-save-state','saved');
  await expect(page.locator('#headerSaveCaption')).toHaveText('저장 완료');
  const snapshot=await(await request.get('/qa/snapshot')).json();
  expect(snapshot.state.days[today].tasks.A[0].done).toBe(true);
  expect(snapshot.state.days[today].tasks.A[1].done).toBe(false);
  await page.reload();
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(first).toHaveClass(/marker-check/);
});
