const {test,expect}=require('@playwright/test');
test.use({colorScheme:'dark'});
const key='beyondPlanner.systemMidnight.v1',legacy='beyondPlanner.appearance.v1';
async function open(context,page,{enabled=true,base=null,free=false}={}){
 await context.addInitScript(({key,legacy,enabled,base})=>{if(!localStorage.getItem('appearance-fixture-seeded')){localStorage.setItem('beyondWorkAuthSession.v1',JSON.stringify({email:'appearance-fixture@example.invalid',provider:'supabase',accessToken:'fixture-only',tier:'ceo',expiresAt:4102444800}));if(enabled!==null)localStorage.setItem(key,JSON.stringify({enabled}));if(base)localStorage.setItem(legacy,JSON.stringify(base));localStorage.setItem('appearance-fixture-seeded','1');}window.themeFrames=[];function frame(){if(document.body)themeFrames.push({root:getComputedStyle(document.documentElement).backgroundColor,body:getComputedStyle(document.body).backgroundColor,theme:document.documentElement.dataset.appearance});if(themeFrames.length<160)requestAnimationFrame(frame)}requestAnimationFrame(frame);},{key,legacy,enabled,base});
 await context.route('**/*',async r=>{const url=new URL(r.request().url());if(url.hostname!=='127.0.0.1')return r.abort();if(enabled&&!free&&url.pathname==='/api/state'&&r.request().method()==='GET')await new Promise(resolve=>setTimeout(resolve,600));return r.continue();});
 await page.goto(free?'/free/':'/dashboard/index.html');if(enabled&&!free)for(let i=0;i<3;i++){await page.screenshot({path:test.info().outputPath('initial-'+i+'.png')});await page.waitForTimeout(60)}await expect(page.locator('#bootScreen')).toHaveCount(0);await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
}
async function settings(page){await page.evaluate(()=>{showView('foundation');document.querySelector('#settingsAppTab').click()});await expect(page.getByRole('switch',{name:'시스템 심야모드 연동'})).toBeVisible();await expect(page.locator('.appearance-option>span>strong')).toHaveText('시스템 심야모드 연동');await expect(page.locator('.menu-visibility-option>span>strong')).toHaveText('메인 메뉴')}
async function audit(page){return page.evaluate(()=>{
 const lum=c=>{const m=c.match(/[\d.]+/g);if(!m||m.length===4&&+m[3]===0)return null;const a=m.slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return a[0]*.2126+a[1]*.7152+a[2]*.0722};const rows=[];
 for(const e of document.querySelectorAll('body *')){if(e.closest('svg,video,canvas,[data-output-preview]'))continue;const b=e.getBoundingClientRect(),s=getComputedStyle(e);if(b.width<1||b.height<1||b.bottom<0||b.top>innerHeight||s.visibility==='hidden'||s.display==='none')continue;let bg=null;for(let p=e;p&&bg===null;p=p.parentElement)bg=lum(getComputedStyle(p).backgroundColor);bg??=0;const fg=lum(s.color),ratio=fg===null?99:(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05),text=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()),gradient=[...s.backgroundImage.matchAll(/rgba?\([^)]*\)/g)].some(m=>(lum(m[0])||0)>.8);if(((bg>.5||gradient)&&b.width*b.height>1000)||(text&&ratio<4.5&&parseFloat(s.fontSize)<24))rows.push({cl:e.className,id:e.id,ratio,text:e.textContent.slice(0,25)})}return rows;
 })}
test.beforeEach(async({request})=>{await request.post('/qa/reset');await request.post('/qa/free-offline',{data:{offline:false}})});
test('ON plus OS dark paints midnight from first app frames, survives reload and keyboard OFF persists',async({context,page},info)=>{
 await open(context,page);expect(await page.evaluate(()=>themeFrames.length>1&&themeFrames.every(f=>f.theme==='midnight'&&f.root==='rgb(17, 19, 21)'&&f.body==='rgb(17, 19, 21)'))).toBe(true);
 if(page.viewportSize().width>=768){
  // Exercise the actual late weather renderer, absent when network is blocked.
  for(const status of ['loading','ready']){
   await page.evaluate(status=>{weatherState={status,icon:'◇',temp:4,tempMin:1,tempMax:7,summary:'가상 날씨',label:'가상 지역'};renderDailyDateTitle()},status);
   await expect(page.locator('.day-title-weather')).toBeVisible();
   await expect(page.locator('.day-title-weather')).toHaveCSS('background-color','rgb(27, 31, 34)');
   expect(await audit(page)).toEqual([]);
  }
  await page.screenshot({path:info.outputPath('late-weather.png')});
 }
 for(const view of ['day','week','month','memos','notes']){await page.evaluate(v=>showView(v),view);expect(await audit(page)).toEqual([]);await page.screenshot({path:info.outputPath('midnight-'+view+'.png')})}
 await settings(page);expect(await page.locator('[data-appearance-select],[data-midnight-toggle]').count()).toBe(0);expect(await page.getByRole('switch').count()).toBe(1);expect(await audit(page)).toEqual([]);await page.screenshot({path:info.outputPath('system-switch.png')});await page.reload();await expect(page.locator('html')).toHaveAttribute('data-appearance','midnight');await expect(page.locator('#bootScreen')).toHaveCount(0);await settings(page);const sw=page.getByRole('switch');await sw.focus();await page.keyboard.press('Space');await expect(sw).not.toBeChecked();await expect(page.locator('html')).toHaveAttribute('data-appearance','light');await page.reload();await expect(page.locator('html')).toHaveAttribute('data-appearance','light');
});
test('OFF defaults ignore OS changes; ON follows light-dark-light without replacing focused pending input',async({context,page})=>{
 await open(context,page,{enabled:null});await expect(page.locator('html')).toHaveAttribute('data-appearance','light');await page.emulateMedia({colorScheme:'light'});await expect(page.locator('html')).toHaveAttribute('data-appearance','light');await settings(page);await page.getByRole('switch').check();await expect(page.locator('html')).toHaveAttribute('data-appearance','light');
 await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
 const input=page.locator('#taskBoard .task-text-input').first();await input.focus();await input.fill('가상 작성 중 보존');await expect(input).toHaveValue('가상 작성 중 보존');const handle=await input.elementHandle();
 await page.emulateMedia({colorScheme:'dark'});await expect(page.locator('html')).toHaveAttribute('data-appearance','midnight');await expect(input).toHaveValue('가상 작성 중 보존');await expect(input).toBeFocused();expect(await handle.evaluate(e=>e.isConnected)).toBe(true);
 await page.emulateMedia({colorScheme:'light'});await expect(page.locator('html')).toHaveAttribute('data-appearance','light');await expect(input).toHaveValue('가상 작성 중 보존');await expect(input).toBeFocused();
 await page.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('pageshow'))});await expect(input).toHaveValue('가상 작성 중 보존');
});
test('ordinary dark is restored on OFF; a former manual midnight never implies opt-in',async({context,page})=>{
 await open(context,page,{enabled:null,base:{mode:'midnight',previous:'dark'}});await expect(page.locator('html')).toHaveAttribute('data-appearance','dark');expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBeNull();await settings(page);await page.getByRole('switch').check();await expect(page.locator('html')).toHaveAttribute('data-appearance','midnight');await page.emulateMedia({colorScheme:'light'});await expect(page.locator('html')).toHaveAttribute('data-appearance','light');await page.getByRole('switch').uncheck();await expect(page.locator('html')).toHaveAttribute('data-appearance','dark');await page.reload();await expect(page.locator('html')).toHaveAttribute('data-appearance','dark');
});
test('Free offline reload and login follow OS appearance with no account or planner transfer',async({context,page,request,browserName},info)=>{
 await open(context,page,{free:true});await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);
 await expect(page.locator('html')).toHaveAttribute('data-offline-ready','true',{timeout:20000});
 expect(await page.evaluate(()=>navigator.serviceWorker.controller?.scriptURL)).toContain('/free/sw.js');
 // Match the established Free PWA test: Linux WebKit's automation offline
 // toggle aborts even SW navigations. Fail origin responses to exercise its cache.
 if(browserName==='webkit')await request.post('/qa/free-offline',{data:{offline:true}});
 else await context.setOffline(true);
 try {
  await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);await expect(page.locator('html')).toHaveAttribute('data-appearance','midnight');expect(await audit(page)).toEqual([]);
  await page.screenshot({path:info.outputPath('free-offline.png')});await page.emulateMedia({colorScheme:'light'});await expect(page.locator('html')).toHaveAttribute('data-appearance','light');
  await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);await expect(page.locator('html')).toHaveAttribute('data-appearance','light');
 } finally {
  if(browserName==='webkit')await request.post('/qa/free-offline',{data:{offline:false}});
  else await context.setOffline(false);
 }
 await page.evaluate(()=>localStorage.removeItem('beyondWorkAuthSession.v1'));await page.goto('/login/');await expect(page.locator('#loginForm')).toBeVisible();await page.emulateMedia({colorScheme:'dark'});await expect(page.locator('html')).toHaveAttribute('data-appearance','midnight');expect(await audit(page)).toEqual([]);
});
test('calendar, date input, output, forced colors and print preserve their original purpose',async({context,page,browserName},info)=>{
 await open(context,page);await page.locator('#dailyCalendarToggle').click();await expect(page.locator('#plannerCalendarSheet')).toBeVisible();expect(await audit(page)).toEqual([]);await page.locator('#plannerCalendarClose').click();await page.locator('[data-output-context=day]').click();await expect(page.locator('#plannerOutputDialog')).toBeVisible();expect(await audit(page)).toEqual([]);await page.screenshot({path:info.outputPath('output.png')});await page.evaluate(()=>document.getElementById('plannerOutputDialog').close());await settings(page);await expect(page.locator('#scheduleStartTime')).toHaveCSS('color-scheme','dark');await page.emulateMedia({media:'print'});await expect(page.locator('html')).toHaveCSS('color-scheme','light');await page.emulateMedia({media:'screen'});if(browserName==='chromium'){await page.emulateMedia({forcedColors:'active'});await expect(page.locator('html')).not.toHaveCSS('background-color','rgb(17, 19, 21)')}
});
test('blocked preference saving fails safely OFF and reloading the script does not add another switch',async({context,page})=>{
 await open(context,page,{enabled:false});await settings(page);await page.evaluate(()=>{const old=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='beyondPlanner.systemMidnight.v1')throw Error('blocked fixture');return old.call(this,k,v)}});await page.getByRole('switch').click();await expect(page.getByRole('switch')).not.toBeChecked();await expect(page.locator('[data-appearance-status]')).toContainText('저장하지 못해');await expect(page.locator('html')).toHaveAttribute('data-appearance','light');await page.addScriptTag({url:'/dashboard/features/appearance.js?v=duplicate-fixture'});expect(await page.getByRole('switch').count()).toBe(1);await expect(page.getByRole('switch')).not.toBeChecked();
});
test('switch viewport has one reachable keyboard control with readable text',async({context,page},info)=>{
 await open(context,page);await settings(page);const sw=page.getByRole('switch',{name:'시스템 심야모드 연동'});await sw.scrollIntoViewIfNeeded();await sw.focus();expect(await audit(page)).toEqual([]);const box=await sw.boundingBox();expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(24);await expect(sw).toBeFocused();expect(await sw.evaluate(e=>getComputedStyle(e,'::after').content)).toBe('none');await page.screenshot({path:info.outputPath('system-midnight-switch.png')});
});
