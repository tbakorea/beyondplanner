const {test,expect}=require('@playwright/test');
async function open(page){
  await page.goto('/free/');await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
  await expect(page.locator('#freeLearningCard')).toBeVisible();
}
async function saved(page){await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');}
async function bounds(page){
  const header=await page.locator('.app-header').boundingBox(),nav=await page.locator('.header-tools').boundingBox();
  const view=await page.locator('#view-day').boundingBox(),date=await page.locator('#dailyHeader').boundingBox();
  expect(date.y).toBeGreaterThanOrEqual(header.y+header.height-1);
  expect(view.y+view.height).toBeLessThanOrEqual(page.viewportSize().height+1);
  if(page.viewportSize().width<=640)expect(view.y+view.height).toBeLessThanOrEqual(nav.y+1);
  const row=page.locator('#taskBoard .task-row').first();await expect(row).toBeVisible();
  // Completing a task queues a list refresh. Measure the current row after
  // that DOM replacement rather than dereferencing a detached element box.
  await expect.poll(async()=>(await row.boundingBox())?.height??Infinity).toBeLessThanOrEqual(64);
}
test.beforeEach(async({request,context},info)=>{
  await request.post('/qa/free-offline',{data:{offline:false}});
  await request.post('/qa/free-worker',{data:{version:''}});
  await request.post('/qa/free-ads',{data:{enabled:true,campaigns:[]}});
  if(info.project.metadata.plannerMode)await context.addInitScript(mode=>{
    const key='beyondFree.preferences.v1',prefs=JSON.parse(localStorage.getItem(key)||'{}');
    if(!prefs.beyondWorkMode){prefs.beyondWorkMode=mode;localStorage.setItem(key,JSON.stringify(prefs));}
  },info.project.metadata.plannerMode);
});
test('Free Today keeps the guide, date and compact first task inside the visible workspace',async({page},info)=>{
  const errors=[],api=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))api.push(r.url());});
  await open(page);await bounds(page);
  const board=await page.locator('#taskBoard').boundingBox(),field=page.locator('#taskBoard .task-text-input').first();
  const first=await field.boundingBox();expect(first.y-board.y).toBeLessThan(48);
  await expect(field).toBeInViewport({ratio:.99});
  const card=page.locator('#freeLearningCard'),heading=await card.locator('h3').boundingBox();
  expect(heading.y).toBeGreaterThan((await page.locator('.app-header').boundingBox()).height);
  await page.screenshot({path:info.outputPath('free-today-first-use.png'),animations:'disabled'});
  await field.fill('오늘 화면에서 입력한 실제 업무');await field.press('Enter');await saved(page);
  await card.locator('[data-learn-action=dismiss]').click();await expect(card).toBeHidden();await bounds(page);
  await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('오늘 화면에서 입력한 실제 업무');
  await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);await bounds(page);
  await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('오늘 화면에서 입력한 실제 업무');
  expect(errors).toEqual([]);expect(api).toEqual([]);
});
test('Free Today scrolls a long priority list to its last task without moving to another panel',async({page},info)=>{
  await open(page);
  const field=page.locator('#taskBoard .task-text-input').first();await field.fill('처음 입력한 업무');await field.press('Enter');await saved(page);
  await page.evaluate(async()=>{
    for(let i=2;i<=34;i++)addTaskToDate(iso(selectedDate),'레이아웃 검증 업무 '+i,'A');
    await saveState();renderDay({forceLists:true});
  });
  await bounds(page);const board=page.locator('#taskBoard'),swipe=page.locator('#daySwipe');
  const start=await swipe.evaluate(n=>n.scrollLeft);
  const last=page.locator('#taskBoard input[value="레이아웃 검증 업무 34"]');
  await last.scrollIntoViewIfNeeded();await expect(last).toBeInViewport({ratio:.99});
  expect(await board.evaluate(n=>n.scrollTop)).toBeGreaterThan(0);
  expect(await swipe.evaluate(n=>n.scrollLeft)).toBeCloseTo(start,0);
  await board.evaluate(n=>n.scrollTo({top:n.scrollHeight,behavior:'instant'}));
  await expect(page.locator('#taskBoard .task-recovery-open')).toBeInViewport({ratio:.99});
  await board.evaluate(n=>n.scrollTo({top:0,behavior:'instant'}));
  await page.locator('#taskBoard .task-cycle').first().click();await saved(page);
  const before=await page.evaluate(()=>JSON.stringify(FreeDeviceStore.backup().state));
  await page.locator('#freeLearningCard [data-learn-action=dismiss]').click();await bounds(page);
  expect(await page.evaluate(()=>JSON.stringify(FreeDeviceStore.backup().state))).toBe(before);
  await page.screenshot({path:info.outputPath('free-today-long-list.png'),animations:'disabled'});
});
test('Free Today expanded guide remains scrollable and restores the task workspace after closing',async({page},info)=>{
  await open(page);const card=page.locator('#freeLearningCard');
  await card.locator('[data-learn-action=features]').click();await expect(card.locator('#freeLearningFeatures')).toBeVisible();
  const view=page.locator('#view-day');await view.evaluate(n=>n.scrollTo({top:n.scrollHeight,behavior:'instant'}));
  const date=await page.locator('#dailyHeader').boundingBox(),header=await page.locator('.app-header').boundingBox();
  expect(date.y).toBeGreaterThanOrEqual(header.y+header.height-1);
  await card.locator('[data-learn-action=dismiss]').click();await expect(card).toBeHidden();await bounds(page);
  await page.locator('#taskBoard .task-text-input').first().fill('안내를 닫아도 계속 작성');
  await page.locator('#taskBoard .task-text-input').first().press('Enter');await saved(page);
  const size=page.viewportSize();
  if(size.width<=640){
    await page.setViewportSize({width:size.width,height:600});await bounds(page);
    await page.setViewportSize(size);await bounds(page);
  }
  await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('안내를 닫아도 계속 작성');
  await page.screenshot({path:info.outputPath('free-today-after-guide.png'),animations:'disabled'});
});
