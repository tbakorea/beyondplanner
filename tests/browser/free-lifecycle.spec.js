const {test,expect}=require('@playwright/test');
async function open(page){await page.goto('/free/');await expect(page.locator('#bootScreen')).toHaveCount(0);await expect(page.locator('html')).toHaveAttribute('data-offline-ready','true');}
async function waiting(request,page,version){
  await request.post('/qa/free-worker',{data:{version}});
  await page.evaluate(async()=>{await(await navigator.serviceWorker.getRegistration()).update();});
  await expect.poll(()=>page.evaluate(async()=>Boolean((await navigator.serviceWorker.getRegistration()).waiting))).toBe(true);
}
async function applied(page,action){
  const navigation=page.waitForEvent('framenavigated',f=>f===page.mainFrame());await action();await navigation;
  await page.waitForLoadState('domcontentloaded');await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
  expect(await page.evaluate(()=>Boolean(window.freeUpdateResume?.skipOpening))).toBe(true);
}
test.beforeEach(async({request,context},info)=>{
  if(info.project.metadata.plannerMode)await context.addInitScript(mode=>{
    const key='beyondFree.preferences.v1',prefs=JSON.parse(localStorage.getItem(key)||'{}');
    if(!prefs.beyondWorkMode){prefs.beyondWorkMode=mode;localStorage.setItem(key,JSON.stringify(prefs));}
  },info.project.metadata.plannerMode);
  await request.post('/qa/free-worker',{data:{version:''}});await request.post('/qa/free-offline',{data:{offline:false}});
});
test('Free opening plays real inline motion while data loads, and can be skipped',async({page},info)=>{
  await page.route('**/free/app.js?*',async route=>{await new Promise(r=>setTimeout(r,1500));await route.continue();});
  await page.goto('/free/',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.locator('#bootBrandVideo').evaluate(v=>v.currentTime)).toBeGreaterThan(.12);
  expect(await page.locator('#bootBrandVideo').evaluate(v=>v.muted&&v.playsInline&&!v.loop)).toBe(true);
  await expect(page.locator('#freeOpeningSkip')).toBeVisible();
  await expect(page.locator('.app-shell')).toHaveAttribute('inert','');
  await page.screenshot({path:info.outputPath('free-opening.png')});
  await page.locator('#freeOpeningSkip').click();await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(page.locator('#taskBoard .task-text-input')).toHaveCount(10);
});
test('Free reduced motion skips the film and unavailable video never blocks the planner',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/free/');await expect(page.locator('#bootScreen')).toHaveCount(0);
  // Offline precaching may download the film; the opening itself does not play it.
  expect(await page.evaluate(()=>document.querySelector('#bootBrandVideo')?.currentTime||0)).toBe(0);
  await page.emulateMedia({reducedMotion:'no-preference'});
  // A page route cannot block a service-worker-cached film. Reject playback
  // itself so this actually exercises fallback even with a complete cache.
  await page.addInitScript(()=>{HTMLMediaElement.prototype.play=function(){window.freePlaybackBlocked=true;return Promise.reject(new DOMException('Playback blocked','NotAllowedError'));};});
  await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);
  expect(await page.evaluate(()=>window.freePlaybackBlocked)).toBe(true);
  await expect(page.locator('#taskBoard .task-text-input')).toHaveCount(10);
});
test('Free stalled navigation falls back to the installed shell without losing records',async({request,page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await open(page);
  const input=page.locator('#taskBoard .task-text-input').first();await input.fill('느린 연결에도 보존');await input.press('Enter');
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
  await request.post('/qa/free-navigation-delay',{data:{seconds:10}});
  try {
    const started=Date.now();await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);
    expect(Date.now()-started).toBeLessThan(8000);
    await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('느린 연결에도 보존');
  } finally {await request.post('/qa/free-navigation-delay',{data:{seconds:0}});}
});
test('Free storage failure defers automatic update and preserves the recoverable pending edit',async({request,page})=>{
  await open(page);const input=page.locator('#taskBoard .task-text-input').first();await input.fill('자동 업데이트 저장 실패 보존');
  await waiting(request,page,'save-failure');
  await page.evaluate(()=>{const s=FreeDeviceStore;window.realCommit=s.commit.bind(s);s.commit=()=>Promise.reject(new Error('QA storage unavailable'));});
  let navigations=0;page.on('framenavigated',f=>{if(f===page.mainFrame())navigations++;});
  await input.blur();
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','alert',{timeout:12000});
  await page.waitForTimeout(3500);expect(navigations).toBe(0);
  expect(await page.evaluate(()=>JSON.stringify(FreeDeviceStore.backup()).includes('자동 업데이트 저장 실패 보존'))).toBe(true);
  await applied(page,()=>page.evaluate(async()=>{FreeDeviceStore.commit=window.realCommit;await saveState();await FreeDeviceStore.flush();}));
  await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('자동 업데이트 저장 실패 보존');
});
test('Free edit arriving during update save cancels navigation until the newest edit is durable',async({request,page})=>{
  await open(page);const input=page.locator('#taskBoard .task-text-input').first();await input.fill('처음 입력');
  await waiting(request,page,'save-race');
  await page.evaluate(()=>{
    const s=FreeDeviceStore,commit=s.commit.bind(s);let once=true;
    s.commit=async entry=>{if(once){once=false;window.commitHeld=true;await new Promise(r=>window.releaseCommit=r);}return commit(entry);};
  });
  await input.blur();await expect.poll(()=>page.evaluate(()=>window.commitHeld)).toBe(true);
  await input.fill('저장 도중 추가된 최신 입력');await page.evaluate(()=>window.releaseCommit());
  let navigations=0;page.on('framenavigated',f=>{if(f===page.mainFrame())navigations++;});
  await page.waitForTimeout(3500);expect(navigations).toBe(0);
  await applied(page,()=>input.blur());
  await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('저장 도중 추가된 최신 입력');
  expect(await page.evaluate(()=>JSON.stringify(FreeDeviceStore.current.state).includes('저장 도중 추가된 최신 입력'))).toBe(true);
});
test('Free unsaved repeating-task dialog blocks updates and resumes the selected future date',async({request,page})=>{
  await open(page);await page.locator('#dailyNextDay').click();const date=await page.evaluate(()=>iso(selectedDate));
  await page.locator('.task-add-repeat').click();await page.locator('#repeatPriorityList .repeat-text').fill('작성 중 반복 업무');
  await waiting(request,page,'modal-draft');await page.locator('#repeatPriorityList .repeat-text').blur();
  let navigations=0;page.on('framenavigated',f=>{if(f===page.mainFrame())navigations++;});
  await page.waitForTimeout(4500);expect(navigations).toBe(0);
  await expect(page.locator('#repeatPriorityList .repeat-text')).toHaveValue('작성 중 반복 업무');
  await page.locator('#repeatPriorityList .repeat-editor-save').click();
  await applied(page,()=>page.locator('#closeRepeatManagerButton').click());
  expect(await page.evaluate(()=>iso(selectedDate))).toBe(date);
  await expect(page.locator('#taskBoard input[value="작성 중 반복 업무"]')).toHaveCount(1);
});
test('Free unsubmitted anniversary outside a dialog stays intact until explicitly added',async({request,page})=>{
  await open(page);await page.evaluate(()=>showView('month'));
  const title=page.locator('#anniversaryTitle');await title.fill('미완성 기념일 초안');
  await waiting(request,page,'inline-draft');await title.blur();
  let navigations=0;page.on('framenavigated',f=>{if(f===page.mainFrame())navigations++;});
  await page.waitForTimeout(4500);expect(navigations).toBe(0);await expect(title).toHaveValue('미완성 기념일 초안');
  await applied(page,()=>page.locator('#addAnniversaryButton').click());
  expect(await page.evaluate(()=>getActiveViewName())).toBe('month');
  expect(await page.evaluate(()=>state.calendar.events.filter(e=>e.title==='미완성 기념일 초안').length)).toBe(1);
});
