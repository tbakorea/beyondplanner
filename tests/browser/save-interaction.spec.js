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

test('saving clock grows, its real hands become a red check, then returns to a small clock',async({context,page,request},info)=>{
  await open(context,page,info);
  const clock=page.locator('#headerSaveClock'),face=clock.locator('.save-clock-face');
  await expect(clock).toHaveAttribute('data-clock-phase','idle');
  await expect(clock.locator('.save-clock-minute')).toHaveCSS('animation-name','none');
  expect(await clock.evaluate(n=>n.getAnimations({subtree:true}).length)).toBe(0);
  const small=await face.boundingBox();
  const geometry=()=>page.evaluate(()=>Object.fromEntries(['.brand-row h1','#weatherChip','#coachBubble','#dailyDateSwipeZone'].map(selector=>{
    const {x,y,width,height}=document.querySelector(selector).getBoundingClientRect();return [selector,{x,y,width,height}];
  })));
  const before=await geometry();
  let release,posting=false;
  const gate=new Promise(resolve=>{release=resolve;});
  await context.route('**/api/state',async route=>{if(route.request().method()==='POST'){posting=true;await gate;}await route.continue();});
  try {
    await page.locator('#taskBoard .task-cycle').first().click();
    await expect.poll(()=>posting).toBe(true);
    await expect(clock).toHaveAttribute('data-clock-phase','saving');
    await expect.poll(async()=>Math.round((await face.boundingBox()).width/small.width*10)).toBe(25);
    expect(await geometry()).toEqual(before);
    const clear=await clock.evaluate(node=>{
      const svg=node.querySelector('svg'),dial=svg.querySelector('.save-clock-dial');
      // Map the ink through the rendered SVG viewport, including ancestor CSS scales.
      const box=dial.getBBox(),viewport=svg.getBoundingClientRect(),scale=viewport.width/svg.viewBox.baseVal.width,stroke=parseFloat(getComputedStyle(dial).strokeWidth)/2;
      const p={x:viewport.x+(box.x-stroke)*scale,y:viewport.y+(box.y-stroke)*scale};
      const q={x:viewport.x+(box.x+box.width+stroke)*scale,y:viewport.y+(box.y+box.height+stroke)*scale};
      const neighbors=['#weatherChip','#coachBubble'].map(s=>document.querySelector(s).getBoundingClientRect());
      return {inside:p.x>=0&&p.y>=0&&q.x<=innerWidth&&q.y<=innerHeight,clear:neighbors.every(r=>q.x<=r.left||p.x>=r.right||q.y<=r.top||p.y>=r.bottom),bounds:{left:p.x,top:p.y,right:q.x,bottom:q.y,width:innerWidth,height:innerHeight}};
    });
    expect(clear.inside,JSON.stringify(clear)).toBe(true);
    expect(clear.clear,JSON.stringify(clear)).toBe(true);
    await page.screenshot({path:info.outputPath('clock-expanded.png')});
    await expect(clock).not.toHaveAttribute('data-save-state','saved');
    release();
    await page.waitForFunction(()=>document.querySelector('#headerSaveClock').dataset.clockPhase==='checking');
    await expect(clock).toHaveCSS('color','rgb(207, 54, 50)');
    await expect.poll(()=>clock.evaluate(node=>{
      const point=(selector,length)=>{const path=node.querySelector(selector);return path.getPointAtLength(length?path.getTotalLength():0).matrixTransform(path.getScreenCTM());};
      const pivot=point('.save-clock-hour path',false),left=point('.save-clock-hour path',true),right=point('.save-clock-minute path',true);
      return left.x<pivot.x&&left.y<pivot.y&&right.x>pivot.x&&right.y<pivot.y;
    })).toBe(true);
    await page.screenshot({path:info.outputPath('clock-red-check.png')});
    await expect(clock).toHaveAttribute('data-clock-phase','idle');
    await expect.poll(async()=>Math.round((await face.boundingBox()).width)).toBe(Math.round(small.width));
    await expect(clock.locator('.save-clock-hour')).toHaveCSS('opacity','1');
    await expect(clock.locator('.save-clock-check')).toHaveCSS('opacity','0');
    const snapshot=await(await request.get('/qa/snapshot')).json();
    expect(Object.values(snapshot.state.days).some(day=>day.tasks.A[0]?.done)).toBe(true);
  } finally {release();}
});

test('new edits cancel an old success animation and a rejected save never becomes a check',async({context,page,request},info)=>{
  await open(context,page,info);
  const clock=page.locator('#headerSaveClock');
  await page.locator('#taskBoard .task-cycle').first().click();
  await page.waitForFunction(()=>document.querySelector('#headerSaveClock').dataset.clockPhase==='checking');
  let reject=true,release;
  const gate=new Promise(resolve=>{release=resolve;});
  await context.route('**/api/state',async route=>{
    if(route.request().method()==='POST'){
      if(reject)return route.fulfill({status:403,contentType:'application/json',body:JSON.stringify({error:'저장 권한 확인 필요'})});
      await gate;
    }
    await route.continue();
  });
  try {
    await page.locator('#taskBoard .task-cycle').nth(1).click();
    await expect(clock).toHaveAttribute('data-save-state','alert');
    await expect(clock).toHaveAttribute('data-clock-phase','alert');
    await page.waitForTimeout(950);
    await expect(clock).toHaveAttribute('data-clock-phase','alert');
    await expect(clock.locator('.save-clock-check')).toHaveCSS('opacity','0');
    reject=false;
    await page.locator('#taskBoard .task-cycle').nth(2).click();
    await expect(clock).toHaveAttribute('data-clock-phase','saving');
    await page.waitForTimeout(950);
    await expect(clock).toHaveAttribute('data-clock-phase','saving');
    release();
    await page.waitForFunction(()=>document.querySelector('#headerSaveClock').dataset.clockPhase==='checking');
    await expect(clock).toHaveAttribute('data-clock-phase','idle');
    await expect(page.locator('#dailyCompletion')).toHaveText('3/20');
  } finally {release();}
});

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
    const snapshot=await(await request.get('/qa/snapshot')).json();
    expect(snapshot.state.days[today].tasks.A[0].done).toBe(false);
    const second=page.locator('#taskBoard .task-row').filter({has:page.locator('input[value="QA 업무 02"]')});
    await second.locator('.task-cycle').click();
    await expect(second).toHaveClass(/marker-check/);
    release();
    await expect(page.locator('#topSaveStatus')).toHaveAttribute('data-save-state','saved');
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
  offline=false;
  await page.evaluate(()=>window.dispatchEvent(new Event('online')));
  await expect(page.locator('#topSaveStatus')).toHaveAttribute('data-save-state','saved');
  const snapshot=await(await request.get('/qa/snapshot')).json();
  expect(snapshot.state.days[today].tasks.A[0].done).toBe(true);
  expect(snapshot.state.days[today].tasks.A[1].done).toBe(false);
  await page.reload();
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(first).toHaveClass(/marker-check/);
});
