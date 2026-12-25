const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const session={email:'output-fixture@example.test',provider:'supabase',accessToken:'isolated-output-fixture',tier:'ceo',expiresAt:4102444800};
async function paid(context,page,request,info,options={}){
  await context.addInitScript(({session,mode})=>{localStorage.setItem('beyondWorkAuthSession.v1',JSON.stringify(session));if(mode)localStorage.setItem('beyondWorkMode',mode);},{session,mode:info.project.metadata.plannerMode});
  await context.route('**/*',r=>{const url=new URL(r.request().url());return url.hostname==='127.0.0.1'||url.protocol==='blob:'&&url.origin.startsWith('http://127.0.0.1:')?r.continue():r.abort();});
  const control={denied:false,alter:false,count:0,denyAt:0};
  await page.route('**/api/planner_output',async route=>{
    control.count++;if(control.denied||control.count===control.denyAt)return route.fulfill({status:403,json:{error:'현재 출력 권한이 회수되었습니다.'}});
    const scope=route.request().postDataJSON(),snapshot=await(await request.get('/qa/snapshot')).json(),source=snapshot.state;
    // The existing editor normalizer uses an empty string for zero Money input.
    // This fixture represents an actual stored zero returned by the DB; the
    // report must preserve it without changing that unrelated editor behavior.
    for(const row of source.finance?.months?.['2026-12']||[])if(row.title==='실제 0원')row.amount=0;
    if(control.alter)source.days['2026-12-25'].tasks.A[0].text='원본이 달라짐';
    return route.fulfill({json:{source:scope.blank?{}:source,updatedAt:scope.blank?'':snapshot.updatedAt,scope,authority:'own-approved-account',checkedAt:new Date().toISOString()}});
  });
  await page.goto('/dashboard/index.html');await expect(page.locator('#bootScreen')).toHaveCount(0);
  await page.evaluate(async long=>{
    state=loadEmptyState();selectedDate=parseDate('2026-12-25');
    state.foundation={mission:'약속을 지키는 실행',values:['성실','신앙'],roles:[{role:'운영자',goal:'가상 현장 점검',renewal:''}]};
    state.profile={...state.profile,job:'운영자',goals:'다음 행동을 분명히',healthStatus:'PRIVATE_HEALTH_FIXTURE'};
    state.year.goals=['가상 프로젝트 품질 검토'];
    const d=ensureDay('2026-12-25');d.tasks={A:[{id:'out-1',text:long||'가상 현장 점검',status:'미완료',done:false},{id:'out-2',text:'완료한 검토',status:'완료',done:true},{id:'out-3',text:'개인 이자 납부',financeItemId:'private',status:'미완료'},{id:'out-4',text:'성경 읽기',status:'미완료'},{id:'out-5',text:'고객 상담 010-1234-5678 qa@example.test',status:'미완료'}],B:[],C:[]};
    d.scheduleUnit='60';d.appointments={'09:00':'가상 회의','14:00':'가상 점검'};d.appointmentMerges={'14:00':2};d.memo='PRIVATE_MEMO_FIXTURE';d.wins='직접 적은 성과';
    state.finance.months['2026-12']=[{title:'정산 기록',amount:1234500,status:'확인 중'},{title:'실제 0원',amount:0},{title:'미기록 금액',amount:null}];
    await saveState();renderAll();
  },options.long||'');
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
  await page.waitForTimeout(2900);await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
  return control;
}
async function open(page){await page.locator('[data-output-context=day]').click();await expect(page.locator('#plannerOutputDialog')).toBeVisible();}
async function preview(page){await page.locator('[data-output-build]').click();await expect(page.locator('[data-output-preview] > svg')).toBeVisible();}
async function actions(page){await page.locator('[data-output-confirm]').check();await page.locator('[data-output-next]').click();}
test.beforeEach(async({request})=>{await request.post('/qa/reset');await request.post('/qa/free-offline',{data:{offline:false}});});

test('context output is lazy, personal, read-only and excludes private defaults',async({context,page,request},info)=>{
  const calls=[];page.on('request',r=>{if(r.url().includes('planner-output'))calls.push(r.url());});
  await paid(context,page,request,info);expect(calls).toEqual([]);
  const entry=await page.locator('[data-output-context=day]').boundingBox(),bar=await page.locator('#dailyPulseZone').boundingBox();
  expect(entry.height).toBeGreaterThanOrEqual(44);expect(entry.y).toBeGreaterThanOrEqual(bar.y);expect(entry.y+entry.height).toBeLessThanOrEqual(bar.y+bar.height+1);
  const original=(await(await request.get('/qa/snapshot')).json()).state;
  await open(page);await preview(page);
  const svg=page.locator('[data-output-preview]');await expect(svg).toContainText('가상 현장 점검');await expect(svg).not.toContainText('PRIVATE_');await expect(svg).not.toContainText('개인 이자');await expect(svg).not.toContainText('성경 읽기');await expect(svg).not.toContainText('010-1234');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  expect(await page.locator('#plannerOutputDialog').evaluate(n=>n.scrollWidth<=n.clientWidth+1)).toBe(true);
  await page.screenshot({path:info.outputPath('output-day-preview.png')});
  expect((await(await request.get('/qa/snapshot')).json()).state).toEqual(original);
  await page.locator('[data-output-close]').click();await expect(page.locator('#plannerOutputDialog')).toBeHidden();
  await page.screenshot({path:info.outputPath('output-daily-entry.png')});
});

test('revoked permission and changed source block every file before download',async({context,page,request},info)=>{
  const control=await paid(context,page,request,info);let downloads=0;page.on('download',()=>downloads++);
  await open(page);await preview(page);await actions(page);control.denied=true;
  await page.locator('[data-output-png]').click();await expect(page.locator('[data-output-status]')).toContainText('권한이 회수');await expect(page.locator('[data-output-preview] > svg')).toHaveCount(0);expect(downloads).toBe(0);
  control.denied=false;await preview(page);await actions(page);control.alter=true;
  await page.locator('[data-output-png]').click();await expect(page.locator('[data-output-status]')).toContainText('원본 범위가 변경');expect(downloads).toBe(0);
});

test('private opt-in requires confirmation, disables file sharing and exports typed limited Excel XML',async({context,page,request},info)=>{
  await paid(context,page,request,info);await open(page);await page.locator('[name=detail]').selectOption('detail');
  await page.locator('.output-sensitive > summary').click();await page.locator('[name=sensitive][value=finance]').check();await page.locator('[name=sensitive][value=health]').check();
  await page.locator('[data-output-build]').click();await expect(page.locator('[data-output-status]')).toContainText('본인 출력 경고');
  await page.locator('[name=personalConsent]').check();await preview(page);await actions(page);
  await expect(page.locator('[data-output-share-enable]')).toBeDisabled();await expect(page.locator('[data-output-share-enable]')).not.toBeChecked();
  const done=page.waitForEvent('download');await page.locator('[data-output-excel]').click();const file=await done;
  const path=info.outputPath('selected-records.xml');await file.saveAs(path);const xml=await fs.readFile(path,'utf8');
  expect(xml).toContain('ss:Type="Number">1234500');expect(xml).toContain('ss:Type="Number">0');expect(xml).toContain('ss:Type="DateTime"');expect(xml).toContain('PRIVATE_HEALTH_FIXTURE');expect(xml).not.toContain('PRIVATE_MEMO_FIXTURE');expect(xml).not.toContain('BEYOND_WORK_BACKUP_JSON');expect(xml).not.toContain('ss:Formula');
});

test('PNG JPEG and explicit file sharing use the preview and never share a public app link',async({context,page,request},info)=>{
  await context.addInitScript(()=>{Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});Object.defineProperty(navigator,'share',{configurable:true,value:async value=>{window.sharedOutput={...value,files:value.files.map(f=>({name:f.name,size:f.size,type:f.type}))};throw new DOMException('cancel','AbortError');}});});
  await paid(context,page,request,info);await open(page);await preview(page);await actions(page);
  for(const [button,name]of [['png','daily-planner.png'],['jpeg','daily-planner.jpg']]){
    const done=page.waitForEvent('download');await page.locator('[data-output-'+button+']').click();const download=await done;const path=info.outputPath(name);await download.saveAs(path);const data=await fs.readFile(path);
    expect(data.length).toBeGreaterThan(2000);if(button==='png'){expect(data.subarray(1,4).toString()).toBe('PNG');expect(data.readUInt32BE(16)).toBe(1588);expect(data.readUInt32BE(20)).toBe(2246);}else expect(data.subarray(0,2).toString('hex')).toBe('ffd8');
  }
  await page.locator('[data-output-share]').click();expect(await page.evaluate(()=>window.sharedOutput)).toBeUndefined();
  await page.locator('[data-output-share-enable]').check();await page.locator('[data-output-share]').click();await expect(page.locator('[data-output-status]')).toContainText('공유를 취소');
  const value=await page.evaluate(()=>window.sharedOutput);expect(value.files[0].type).toBe('image/png');expect(value.url).toBeUndefined();expect(value.text).toBeUndefined();
});

test('closing and account changes discard pending output and private previews',async({context,page,request},info)=>{
  await paid(context,page,request,info);await open(page);await page.locator('[name=extra]').fill('PRIVATE_FORM_LABEL');await preview(page);
  await page.evaluate(()=>{localStorage.setItem('beyondWorkAuthSession.v1',JSON.stringify({email:'other-fixture@example.test',provider:'supabase',accessToken:'other-fixture-only',tier:'staff',expiresAt:4102444800}));});
  await expect(page.locator('#plannerOutputDialog')).toBeHidden();await expect(page.locator('[data-output-preview] > svg')).toHaveCount(0);await expect(page.locator('[name=extra]')).toHaveValue('');
});

test('Free uses cached output assets offline for blank forms and keeps local records without APIs',async({context,page,request,browserName},info)=>{
  await context.addInitScript(()=>{window.print=()=>{window.__outputPrintHTML=document.documentElement.outerHTML;};});
  if(info.project.metadata.plannerMode)await context.addInitScript(mode=>localStorage.setItem('beyondFree.preferences.v1',JSON.stringify({beyondWorkMode:mode})),info.project.metadata.plannerMode);
  const api=[];page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))api.push(r.url());});
  await page.goto('/free/');await expect(page.locator('#bootScreen')).toHaveCount(0);await expect(page.locator('html')).toHaveAttribute('data-offline-ready','true');
  const input=page.locator('#taskBoard .task-text-input').first();await input.fill('FREE_RECORD_MUST_STAY');await input.press('Enter');await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
  await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
  expect(await page.evaluate(async()=>{const a=JSON.parse(document.getElementById('plannerFeatureAssets').textContent);return Boolean(await caches.match(new URL(a.output.script,document.baseURI).href));})).toBe(true);
  // Linux WebKit's automation offline toggle aborts SW-served scripts too.
  // Match the existing Free offline test: fail every origin response, keeping
  // real CacheStorage/SW handling active. Chromium exercises true offline mode.
  if(browserName==='webkit')await request.post('/qa/free-offline',{data:{offline:true}});else await context.setOffline(true);
  try{
  await open(page);await page.locator('[data-output-preset=blank]').click();await preview(page);await expect(page.locator('[data-output-preview]')).not.toContainText('FREE_RECORD_MUST_STAY');
  await page.locator('[data-output-back]').click();await page.locator('[name=template]').selectOption('week');await preview(page);await expect(page.locator('[data-output-preview]')).toContainText('월요일');
  await page.screenshot({path:info.outputPath('output-free-week-blank.png')});
  await actions(page);const downloaded=page.waitForEvent('download');await page.locator('[data-output-png]').click();await(await downloaded).saveAs(info.outputPath('free-week-blank.png'));
  const printed=page.waitForEvent('popup');await page.locator('[data-output-pdf]').click();const popup=await printed;await expect.poll(()=>popup.evaluate(()=>Boolean(window.__outputPrintHTML))).toBe(true);await popup.close();
  await page.locator('[data-output-close]').click();await expect(input).toHaveValue('FREE_RECORD_MUST_STAY');expect(api).toEqual([]);
  await open(page);await page.locator('[data-output-preset=day]').click();await preview(page);
  await expect(page.locator('[data-output-preview]')).toContainText('FREE_RECORD_MUST_STAY');
  await page.locator('[data-output-close]').click();await expect(input).toHaveValue('FREE_RECORD_MUST_STAY');expect(api).toEqual([]);
  }finally{if(browserName==='webkit')await request.post('/qa/free-offline',{data:{offline:false}});else await context.setOffline(false);}
});

test('revocation during image conversion and unsupported file sharing do not release a file',async({context,page,request},info)=>{
  await context.addInitScript(()=>{Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>false});Object.defineProperty(navigator,'share',{configurable:true,value:async()=>{throw Error('must not call');}});});
  const control=await paid(context,page,request,info);let downloads=0;page.on('download',()=>downloads++);
  await open(page);await preview(page);await actions(page);await page.locator('[data-output-share-enable]').check();await page.locator('[data-output-share]').click();
  await expect(page.locator('[data-output-status]')).toContainText('파일 공유를 지원하지 않습니다');expect(downloads).toBe(0);
  control.denyAt=control.count+2;await page.locator('[data-output-png]').click();
  await expect(page.locator('[data-output-status]')).toContainText('권한이 회수');expect(downloads).toBe(0);await expect(page.locator('[data-output-preview] > svg')).toHaveCount(0);
});

test('PDF print document is vector Korean, paginated and contains only selected scope',async({context,page,request,browser},info)=>{
  await context.addInitScript(()=>{window.print=()=>{window.__outputPrintHTML=document.documentElement.outerHTML;};});
  await paid(context,page,request,info,{long:'긴 한글 검토 기록 '.repeat(200)+' END_OF_LONG_RECORD'});await open(page);await page.locator('[name=detail]').selectOption('detail');await preview(page);
  await expect(page.locator('[data-output-page-number]')).not.toHaveText('1 / 1 페이지');await actions(page);const printed=page.waitForEvent('popup');await page.locator('[data-output-pdf]').click();const popup=await printed;
  await expect.poll(()=>popup.evaluate(()=>Boolean(window.__outputPrintHTML))).toBe(true);const html=await popup.evaluate(()=>window.__outputPrintHTML);await popup.close();
  const recordText=await page.evaluate(html=>{const doc=new DOMParser().parseFromString(html,'text/html');return Array.from(doc.querySelectorAll('svg')).flatMap(svg=>{const texts=Array.from(svg.querySelectorAll('text')),header=texts.find(n=>n.textContent==='선택 기록');if(!header)return[];const x=Number(header.getAttribute('x'))+1;return texts.filter(n=>Math.abs(Number(n.getAttribute('x'))-x)<.01).map(n=>n.textContent);}).join('');},html);
  expect(recordText.replace(/\s/g,'').includes(('긴 한글 검토 기록 '.repeat(200)+' END_OF_LONG_RECORD').replace(/\s/g,''))).toBe(true);
  expect(html.includes('output-page')).toBe(true);expect(html.includes('PRIVATE_MEMO_FIXTURE')).toBe(false);
  if(info.project.name==='desktop'){
    const printPage=await browser.newPage();try{await printPage.setContent(html);await printPage.pdf({path:info.outputPath('detailed-planner.pdf'),preferCSSPageSize:true,printBackground:true});await printPage.screenshot({path:info.outputPath('output-detail-print.png'),fullPage:false});}finally{await printPage.close();}
  }
});
