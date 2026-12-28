const {test,expect}=require('@playwright/test');

test('Free defaults new dates to hourly slots and preserves an explicit half-hour choice offline',async({page,request},info)=>{
  const api=[];page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))api.push(r.url());});
  await open(page);
  expect(await page.evaluate(()=>ensureDay().scheduleUnit)).toBe('60');
  await expect(page.locator('#appointmentList [data-appointment-slot="08:30"]')).toHaveCount(0);
  await expect(page.locator('#appointmentList [data-appointment-slot="09:00"]')).toHaveCount(1);
  await page.screenshot({path:info.outputPath('free-hourly-default.png')});
  await page.evaluate(()=>{showView('foundation');setSettingsTab('app');renderAll();});
  await page.locator('#scheduleUnit30').click();await saved(page);
  await expect(page.locator('#scheduleUnit30')).toHaveAttribute('aria-pressed','true');
  await page.locator('.quick-strip > [data-top-view="day"]').click();
  // The view queues a second paint; enter text once that navigation is drawn.
  await page.waitForFunction(()=>!activeViewRenderFrame && Object.keys(pendingActiveViewRenderOptions).length===0);
  const half=page.locator('#appointmentList [data-appointment-slot="08:30"] input');
  await half.fill('QA 사용자 선택 30분 일정');await half.press('Tab');await saved(page);
  const today=await page.evaluate(()=>iso(selectedDate));
  await expect.poll(()=>page.evaluate(key=>FreeDeviceStore.current.state.days[key].appointments['08:30'],today)).toBe('QA 사용자 선택 30분 일정');
  await expect(page.locator('html')).toHaveAttribute('data-offline-ready','true');
  await request.post('/qa/free-offline',{data:{offline:true}});
  try{
    await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);
    await expect(half).toHaveValue('QA 사용자 선택 30분 일정');
    expect(await page.evaluate(()=>ensureDay().scheduleUnit)).toBe('30');
    expect(await page.evaluate(()=>{const d=new Date(selectedDate);d.setDate(d.getDate()+1);return ensureDay(iso(d)).scheduleUnit;})).toBe('30');
    expect(await page.evaluate(key=>state.days[key].appointments['08:30'],today)).toBe('QA 사용자 선택 30분 일정');
    expect(api).toEqual([]);
  }finally{await request.post('/qa/free-offline',{data:{offline:false}});}
});

test('Free preserves legacy half-hour text and merge duration while unused dates default hourly',async({page})=>{
  await open(page);
  await page.evaluate(async()=>{
    const legacy=clonePlannerValue(state),key=iso(selectedDate),day=legacy.days[key];
    delete day.scheduleUnit;legacy.scheduleUnitChanges=[];
    day.appointments={'08:30':'QA 이전 30분 일정','09:30':'QA 별도 일정'};
    day.appointmentMerges={'08:30':2};day.memo='QA 보존할 메모';
    await FreeDeviceStore.save(legacy);
  });
  await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);
  const row=page.locator('#appointmentList [data-appointment-slot="08:30"]');
  await expect(row).toHaveAttribute('data-appointment-span','2');
  await expect(row.locator('textarea')).toHaveValue('QA 이전 30분 일정');
  expect(await page.evaluate(()=>({unit:ensureDay().scheduleUnit,memo:ensureDay().memo,other:ensureDay().appointments['09:30']}))).toEqual({unit:'30',memo:'QA 보존할 메모',other:'QA 별도 일정'});
  expect(await page.evaluate(()=>{const d=new Date(selectedDate);d.setDate(d.getDate()+1);return ensureDay(iso(d)).scheduleUnit;})).toBe('60');
  await saveAndReload(page);
  await expect(row.locator('textarea')).toHaveValue('QA 이전 30분 일정');
});

async function saveAndReload(page){await page.evaluate(()=>saveState());await saved(page);await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);}

test('Paid retains its existing half-hour default',async({context,page,request})=>{
  await request.post('/qa/reset');
  await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await context.addInitScript(()=>localStorage.setItem('beyondWorkAuthSession.v1',JSON.stringify({email:'hour-default-qa@example.test',provider:'supabase',accessToken:'isolated-fixture-only',tier:'ceo',expiresAt:4102444800})));
  await page.goto('/dashboard/index.html');await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
  expect(await page.evaluate(()=>getEffectiveScheduleUnit())).toBe('30');
  await expect(page.locator('#appointmentList [data-appointment-slot="08:30"]')).toHaveCount(1);
});
async function open(page){
  await page.goto('/free/');
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
}
async function saved(page){await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');}
async function deviceTools(page){
  const menu=page.locator('.top-more-menu');
  if(!await menu.evaluate(n=>n.open))await menu.locator(':scope > summary').click();
  const tools=page.locator('#freeDeviceTools');
  if(!await tools.evaluate(n=>n.open))await tools.locator(':scope > summary').click();
}
async function recordTools(page){
  const menu=page.locator('.top-more-menu');
  if(!await menu.evaluate(n=>n.open))await menu.locator(':scope > summary').click();
  const tools=page.locator('#topMenuTools');
  if(!await tools.evaluate(n=>n.open))await tools.locator(':scope > summary').click();
}
test.beforeEach(async({request,context},info)=>{
  if(info.project.metadata.plannerMode)await context.addInitScript(mode=>{
    const key='beyondFree.preferences.v1',prefs=JSON.parse(localStorage.getItem(key)||'{}');
    if(!prefs.beyondWorkMode){prefs.beyondWorkMode=mode;localStorage.setItem(key,JSON.stringify(prefs));}
  },info.project.metadata.plannerMode);
  await request.post('/qa/free-ads',{data:{enabled:true,campaigns:[]}});
  await request.post('/qa/free-worker',{data:{version:''}});
  await request.post('/qa/free-offline',{data:{offline:false}});
});
test('Free starts empty without signup, isolates paid caches and keeps records through restart',async({context,page,browser},info)=>{
  const calls=[],errors=[];page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))calls.push(r.url());});page.on('pageerror',e=>errors.push(e.message));
  await context.addInitScript(()=>{
    if(!localStorage.getItem('paidIsolationFixture')){
      localStorage.setItem('paidIsolationFixture','present');
      localStorage.setItem('beyondWorkAuthSession.v1',JSON.stringify({email:'paid-only@example.test',provider:'supabase',accessToken:'must-never-be-used',tier:'ceo'}));
      localStorage.setItem('franklinClassicPlanner2026.v1.paid-only%40example.test',JSON.stringify({secret:'PAID RECORD MUST STAY PRIVATE'}));
    }
  });
  await open(page);
  await expect(page.locator('#coachBubble')).toBeHidden();
  await expect(page.locator('#assistantOpen')).toHaveCount(0);
  await expect(page.locator('[data-section-ai]:visible')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText('PAID RECORD MUST STAY PRIVATE');
  expect(await page.evaluate(()=>getAuthSession())).toBe(null);
  const input=page.locator('#taskBoard .task-text-input').first();
  await input.fill('무료 현장 점검 14:00');await input.press('Enter');await saved(page);
  const row=page.locator('#taskBoard .task-row').first();
  await row.locator('.task-cycle').click();await saved(page);await expect(row).toHaveClass(/marker-check/);
  const taskId=await page.evaluate(()=>Object.values(state.days[iso(selectedDate)].tasks).flat().find(t=>t.text==='무료 현장 점검 14:00').id);
  await page.goto('/free/?reset=1');await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(row).toHaveClass(/marker-check/);
  expect(await page.evaluate(()=>Object.values(state.days[iso(selectedDate)].tasks).flat().find(t=>t.text==='무료 현장 점검 14:00').id)).toBe(taskId);
  await page.locator('.manage-menu-button').click();
  await page.locator('.top-menu-nav [data-top-view=search]').click();
  await page.locator('#searchPageInput').fill('현장 점검');await page.locator('#searchPageSubmit').click();
  await expect(page.locator('#searchResults')).toContainText('무료 현장 점검');
  await page.locator('.quick-strip > [data-top-view=day]').click();
  const other=await browser.newContext({...info.project.use,timezoneId:'Asia/Seoul'});
  try{const device=await other.newPage();await open(device);await expect(device.locator('#taskBoard')).not.toContainText('무료 현장 점검');}finally{await other.close();}
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('beyondWorkAuthSession.v1')).accessToken)).toBe('must-never-be-used');
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('franklinClassicPlanner2026.v1.paid-only%40example.test')).secret)).toBe('PAID RECORD MUST STAY PRIVATE');
  const paid=await context.newPage();await paid.goto('/login/');
  expect(await paid.evaluate(()=>navigator.serviceWorker.controller)).toBe(null);await paid.close();
  expect(calls).toEqual([]);expect(errors).toEqual([]);
  await page.screenshot({path:info.outputPath('free-today.png'),animations:'disabled'});
});

test('Free fails closed when device storage is unavailable and does not open an editable empty planner',async({context,page})=>{
  await context.addInitScript(()=>{IDBFactory.prototype.open=function(){throw new Error('기기 저장소 접근 불가');};});
  await page.goto('/free/');await expect(page.locator('#bootMessage')).toContainText('기기 저장소 접근 불가');
  await expect(page.locator('#taskBoard .task-text-input')).toHaveCount(0);
  await expect(page.locator('.app-shell')).toHaveAttribute('inert','');
});

test('Free installation guidance is reachable, dismissible and does not promise automatic transfer',async({page})=>{
  await open(page);await deviceTools(page);await page.locator('#freeInstallButton').click();
  await expect(page.locator('#freeInstallDialog')).toBeVisible();
  await expect(page.locator('#freeInstallDialog')).toContainText('먼저 파일로 백업');
  await expect(page.locator('#freeInstallDialog')).toContainText('AI 기능은 제공하지 않습니다');
  await page.locator('#freeInstallDialog .free-dialog-close').click();
  await expect(page.locator('#freeInstallDialog')).toBeHidden();
  await expect(page.locator('#freeSponsor')).toBeHidden();
  if(await page.locator('.top-more-menu').evaluate(n=>n.open))await page.locator('#closeMoreMenu').click();
  await page.evaluate(()=>{showView('foundation');setSettingsTab('user');renderAll();});
  await expect(page.locator('#settingsUserPanel .settings-step-heading p')).toHaveText('나의 목표와 계획에 필요한 정보를 입력합니다.');
  await expect(page.locator('#topAccountStatus')).toHaveText('기기 저장형 무료판 · 가입 없음');
});

test('Free recovers an immediate restart before IndexedDB acknowledges a composed edit',async({page})=>{
  await open(page);
  await page.evaluate(()=>{
    const store=window.FreeDeviceStore,commit=store.commit.bind(store);
    store.commit=async entry=>{await new Promise(()=>{});return commit(entry);};
  });
  const input=page.locator('#taskBoard .task-text-input').first();
  await input.evaluate(n=>{n.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));n.value='기기 미저장 한글';n.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}));n.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'글'}));n.dispatchEvent(new InputEvent('input',{bubbles:true}));});
  await input.press('Enter');
  await expect(page.locator('#headerSaveClock')).not.toHaveAttribute('data-save-state','saved');
  expect(await page.evaluate(()=>localStorage.getItem('beyondFree.pending.v1')?.includes('기기 미저장 한글'))).toBe(true);
  page.on('dialog',d=>d.accept());await page.reload();
  await expect(page.locator('#bootScreen')).toHaveCount(0);await saved(page);
  await expect(page.locator('#taskBoard input[value="기기 미저장 한글"]')).toHaveCount(1);
});

test('Free aborts a failed local transaction without false saved status and exports the pending copy',async({page})=>{
  await open(page);
  await page.evaluate(()=>{
    const put=IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put=function(value,key){const r=put.call(this,value,key);if(key==='current')r.addEventListener('success',()=>this.transaction.abort());return r;};
  });
  const input=page.locator('#taskBoard .task-text-input').first();await input.fill('저장 실패에도 보존');await input.press('Enter');
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','alert');
  await recordTools(page);
  const downloadPromise=page.waitForEvent('download');await page.locator('#freeBackupButton').click();const download=await downloadPromise;
  const stream=await download.createReadStream();let bytes='';for await(const chunk of stream)bytes+=chunk;
  expect(JSON.parse(bytes).state.days).toBeTruthy();expect(bytes).toContain('저장 실패에도 보존');
  page.on('dialog',d=>d.accept());await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);await saved(page);
  await expect(page.locator('#taskBoard input[value="저장 실패에도 보존"]')).toHaveCount(1);
});

test('Free serves only valid publisher ads, labels them and keeps planning independent',async({request,page},info)=>{
  await request.post('/qa/free-ads',{data:{enabled:true,campaigns:[
    {title:'bad',url:'javascript:alert(1)'},
    {title:'expired',url:'https://example.test/',endsAt:'2000-01-01T00:00:00Z'},
    {title:'파트너 <안내>',body:'기록과 무관한 광고입니다.',url:'https://example.test/campaign'}
  ]}});
  await open(page);await page.locator('.manage-menu-button').click();
  await expect(page.locator('#freeSponsor')).toBeVisible();await expect(page.locator('#freeSponsorTitle')).toHaveText('파트너 <안내>');
  await expect(page.locator('#freeSponsorLink')).toHaveAttribute('rel','sponsored noopener noreferrer');
  expect(await page.locator('#freeSponsorTitle *').count()).toBe(0);
  await page.locator('#freeSponsor').scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath('free-ad.png'),animations:'disabled'});
  const panel=await page.locator('.top-more-panel').boundingBox();
  expect(panel.y).toBeGreaterThanOrEqual(0);expect(panel.y+panel.height).toBeLessThanOrEqual(page.viewportSize().height+1);
  await page.locator('#closeMoreMenu').click();await page.locator('#taskBoard .task-text-input').first().fill('광고와 독립 저장');await saved(page);
});

test('Free prevents a second writer tab from replacing the current local planner',async({context,page})=>{
  await open(page);await page.locator('#taskBoard .task-text-input').first().fill('원래 창의 최신 기록');await saved(page);
  const second=await context.newPage();await second.goto('/free/');await expect(second.locator('#bootMessage')).toContainText('다른 창');
  await expect(second.locator('#taskBoard .task-text-input')).toHaveCount(0);
  await page.close();await second.locator('#bootRetryButton').click();await expect(second.locator('#bootScreen')).toHaveCount(0);
  await expect(second.locator('#taskBoard input[value="원래 창의 최신 기록"]')).toHaveCount(1);
});

test('Free reopens offline, edits records and restores an exported backup without an account',async({context,page,request,browserName})=>{
  await open(page);
  await page.locator('#taskBoard .task-text-input').first().fill('오프라인 업무');
  await page.locator('#taskBoard .task-text-input').first().press('Enter');await saved(page);
  await expect(page.locator('html')).toHaveAttribute('data-offline-ready','true');
  expect(await page.evaluate(()=>navigator.serviceWorker.controller?.scriptURL)).toContain('/free/sw.js');
  // WebKit's automation-level offline toggle aborts even SW navigations.
  // Fail every origin response instead, exercising the actual cached shell.
  if(browserName==='webkit')await request.post('/qa/free-offline',{data:{offline:true}});
  else await context.setOffline(true);
  await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('오프라인 업무');
  await page.locator('#taskBoard .task-text-input').first().fill('오프라인 수정');
  await page.locator('#taskBoard .task-text-input').first().press('Enter');await saved(page);
  await recordTools(page);
  const downloadPromise=page.waitForEvent('download');await page.locator('#freeBackupButton').click();
  const stream=await(await downloadPromise).createReadStream();let bytes='';for await(const chunk of stream)bytes+=chunk;
  expect(bytes).toContain('오프라인 수정');
  await page.locator('#closeMoreMenu').click();
  page.on('dialog',d=>d.accept());
  const record=JSON.parse(bytes);Object.values(record.state.days).at(-1).tasks.A[0].text='백업에서 복원한 업무';
  await page.locator('#importFile').setInputFiles({name:'device.beyondwork.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(record))});
  await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('백업에서 복원한 업무');await saved(page);
  await page.locator('#importFile').setInputFiles({name:'invalid.beyondwork.json',mimeType:'application/json',buffer:Buffer.from('{invalid')});
  await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('백업에서 복원한 업무');
  const workbookPromise=page.waitForEvent('download');await page.evaluate(()=>exportPlannerWorkbook());
  const workbook=await workbookPromise;expect(workbook.suggestedFilename()).toMatch(/\.xls$/);
  const excelStream=await workbook.createReadStream();let excel='';for await(const chunk of excelStream)excel+=chunk;
  expect(excel).toContain('BEYOND_WORK_BACKUP_JSON');expect(excel).toContain('백업에서 복원한 업무');
  await page.locator('#importFile').setInputFiles({name:'offline.xls',mimeType:'application/vnd.ms-excel',buffer:Buffer.from(excel)});
  await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('백업에서 복원한 업무');await saved(page);
  await page.close();const reopened=await context.newPage();await open(reopened);
  await expect(reopened.locator('#taskBoard .task-text-input').first()).toHaveValue('백업에서 복원한 업무');
  expect(await reopened.evaluate(async()=>{const names=await caches.keys();for(const name of names){const keys=await(await caches.open(name)).keys();if(keys.some(k=>new URL(k.url).pathname.startsWith('/api/')))return true;}return false;})).toBe(false);
});

test('Free automatically updates after composition and focused editing finish, retaining the edit',async({request,page})=>{
  await open(page);await expect(page.locator('html')).toHaveAttribute('data-offline-ready','true');
  const worker=await page.evaluate(()=>navigator.serviceWorker.controller.scriptURL);
  const input=page.locator('#taskBoard .task-text-input').first();
  await input.fill('업데이트 직전 기록');
  await input.dispatchEvent('compositionstart');
  await request.post('/qa/free-worker',{data:{version:'explicit-update'}});
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});
  await expect.poll(()=>page.evaluate(async()=>Boolean((await navigator.serviceWorker.getRegistration()).waiting))).toBe(true);
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  let navigations=0;page.on('framenavigated',frame=>{if(frame===page.mainFrame())navigations++;});
  await page.waitForTimeout(3500);expect(navigations).toBe(0);
  await input.dispatchEvent('compositionend');
  await input.fill('업데이트 직전 최종 한글');await page.waitForTimeout(3500);expect(navigations).toBe(0);
  await expect(page.locator('#freeApplyUpdate')).toBeHidden();
  const navigated=page.waitForEvent('framenavigated',frame=>frame===page.mainFrame());
  await input.blur();await navigated;await page.waitForLoadState('domcontentloaded');
  await expect(page.locator('#bootScreen')).toHaveCount(0);await saved(page);
  await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('업데이트 직전 최종 한글');
  expect(await page.evaluate(()=>Boolean(window.freeUpdateResume?.skipOpening))).toBe(true);
  await expect.poll(()=>page.evaluate(async()=>Boolean((await navigator.serviceWorker.getRegistration()).waiting))).toBe(false);
  expect(await page.evaluate(()=>navigator.serviceWorker.controller.scriptURL)).toBe(worker);
});

test('Free keeps corrupted local records and can recover the previous completed transaction',async({page})=>{
  await open(page);
  await page.locator('#taskBoard .task-text-input').first().fill('손상 전 안전한 기록');
  await page.locator('#taskBoard .task-text-input').first().press('Enter');await saved(page);
  await page.evaluate(async()=>{
    await saveState();await FreeDeviceStore.flush();
    const tx=FreeDeviceStore.db.transaction('documents','readwrite');
    tx.objectStore('documents').put({state:{broken:true},revision:500},'current');
    await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=reject;});
  });
  await page.reload();await expect(page.locator('#bootMessage')).toContainText('자동 초기화하지 않았습니다');
  await expect(page.locator('#taskBoard .task-text-input')).toHaveCount(0);
  const recovery=page.waitForEvent('download');await page.locator('#freeEmergencyBackup').click();
  const stream=await(await recovery).createReadStream();let bytes='';for await(const chunk of stream)bytes+=chunk;
  expect(JSON.parse(bytes).state).toEqual({broken:true});
  page.on('dialog',d=>d.accept());
  // Recovery first awaits its IndexedDB transaction, then navigates. Start
  // the bounded-opening assertion against the new document, not the old error.
  await Promise.all([page.waitForNavigation({waitUntil:'domcontentloaded'}),page.locator('#freeRestorePrevious').click()]);
  await expect(page.locator('#bootScreen')).toHaveCount(0);await saved(page);
  await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('손상 전 안전한 기록');
  expect(await page.evaluate(async()=>(await FreeDeviceStore.read(['quarantine'])).quarantine.state)).toEqual({broken:true});
});

test('Free keeps recurrence, Money, projects and memos through local saves without a cloud request',async({page})=>{
  const calls=[];page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))calls.push(r.url());});
  await open(page);
  await page.evaluate(async()=>{
    const day=ensureDay();day.memo='기기 메모';day.record='오늘의 회고';
    state.foundation.mission='지역 사업장 운영';
    state.notes.projects[0]='프로젝트 검토';
    Object.assign(ensureFinanceMonth()[0],{type:'수입',title:'기기 정산',amount:'123456'});
    await saveState();
  });
  await page.locator('.task-add-repeat').click();
  await page.locator('#repeatPriorityList .repeat-text').fill('매월 점검 10:00');
  await page.locator('#repeatPriorityList .repeat-frequency').selectOption('monthly');
  await page.locator('#repeatPriorityList .repeat-editor-save').click();
  await page.locator('#closeRepeatManagerButton').click();await saved(page);
  await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);
  expect(await page.evaluate(()=>({memo:ensureDay().memo,record:ensureDay().record,mission:state.foundation.mission,project:state.notes.projects[0],income:ensureFinanceMonth()[0].amount}))).toEqual({memo:'기기 메모',record:'오늘의 회고',mission:'지역 사업장 운영',project:'프로젝트 검토',income:'123456'});
  await expect(page.locator('#taskBoard input[value="매월 점검 10:00"]')).toHaveCount(1);
  await page.locator('#dailyNextDay').click();
  await expect(page.locator('#taskBoard input[value="매월 점검 10:00"]')).toHaveCount(0);
  await page.evaluate(()=>{const next=new Date(selectedDate);next.setMonth(next.getMonth()+1);next.setDate(todayInPlanner().getDate());selectedDate=next;renderAll();});
  await expect(page.locator('#taskBoard input[value="매월 점검 10:00"]')).toHaveCount(1);
  expect(calls).toEqual([]);
});

test('Free previews and copies a memo without an account or an automatic send',async({page})=>{
  await open(page);
  await page.evaluate(async()=>{
    window.freeCopies=[];
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>window.freeCopies.push(text)}});
    Object.defineProperty(navigator,'share',{configurable:true,value:undefined});
    Object.assign(ensureDay(),{memoTitle:'현장 안내',memo:'오후 두 시에 만나요.',wins:'비공개 회고'});
    await saveState();showView('memos');
  });
  await page.locator('#memoList [data-memo-key]').first().click();await page.locator('#memoShareButton').click();
  await expect(page.locator('#memoShareDialog')).toBeVisible();
  await expect(page.locator('#memoShareText')).toHaveValue(/오후 두 시에 만나요\.$/);
  await expect(page.locator('#memoShareText')).not.toHaveValue(/비공개 회고/);
  await expect(page.locator('#memoShareSend')).toBeDisabled();
  expect(await page.evaluate(()=>window.freeCopies)).toEqual([]);
  await page.locator('#memoShareCopy').click();
  expect(await page.evaluate(()=>window.freeCopies)).toEqual([await page.locator('#memoShareText').inputValue()]);
  await page.locator('#memoShareClose').click();
});
