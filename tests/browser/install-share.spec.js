const {test,expect}=require('@playwright/test');
const session={email:'install-fixture@example.test',provider:'supabase',accessToken:'isolated-fixture-only',tier:'ceo',expiresAt:4102444800};
async function mocks(context,options={}){
  await context.addInitScript(options=>{
    if(options.ua)Object.defineProperty(navigator,'userAgent',{configurable:true,value:options.ua});
    if(options.standalone){const original=window.matchMedia;window.matchMedia=q=>q==='(display-mode: standalone)'?{matches:true,addEventListener(){}}:original.call(window,q);}
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{if(options.clipboardFailure)throw Error('blocked');window.copiedLink=text;}}});
    Object.defineProperty(navigator,'share',{configurable:true,value:async value=>{window.sharedLink=value;if(window.cancelShare)throw new DOMException('cancel','AbortError');}});
  },options);
  await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
}
async function paid(context,page,info){
  await context.addInitScript(({session,mode})=>{localStorage.setItem('beyondWorkAuthSession.v1',JSON.stringify(session));if(mode)localStorage.setItem('beyondWorkMode',mode);},{session,mode:info.project.metadata.plannerMode});
  await page.goto('/dashboard/index.html?token=SECRET_QUERY#access_token=SECRET_FRAGMENT');await expect(page.locator('#bootScreen')).toHaveCount(0);
}
async function openMenu(page){await page.locator('.manage-menu-button').click();const entry=page.locator('[data-planner-install]');expect((await entry.boundingBox()).height).toBeGreaterThanOrEqual(44);await entry.click();}
const card=page=>page.locator('.planner-install-card');
test.beforeEach(async({request})=>{await request.post('/qa/reset');});

test('paid menu shares only a public app link and preserves the current task and account',async({context,page},info)=>{
  await mocks(context);await paid(context,page,info);
  await expect(card(page)).toHaveCount(0);
  const input=page.locator('#taskBoard .task-text-input').first();await input.fill('개인 기록은 공유하지 않음');
  await openMenu(page);await expect(card(page)).toContainText('Beyond Work');await expect(card(page)).toContainText('기존 계정');
  await page.locator('[data-copy-link]').click();expect(await page.evaluate(()=>window.copiedLink)).toBe('https://beyondplanner.vercel.app/login/');
  await page.locator('[data-share-link]').click();expect(await page.evaluate(()=>window.sharedLink)).toEqual({title:'Beyond Work',url:'https://beyondplanner.vercel.app/login/'});
  await page.evaluate(()=>{window.cancelShare=true;window.copiedLink='unchanged';});await page.locator('[data-share-link]').click();
  await expect(card(page)).toContainText('공유를 취소');expect(await page.evaluate(()=>window.copiedLink)).toBe('unchanged');
  await page.screenshot({path:info.outputPath('install-share-paid.png')});
  const box=await card(page).boundingBox();expect(box.x).toBeGreaterThanOrEqual(0);expect(box.width).toBeLessThanOrEqual(info.project.use.viewport.width);
  expect(await card(page).evaluate(n=>n.scrollWidth<=n.clientWidth+1)).toBe(true);
  await page.locator('[data-open-web]').click();await expect(card(page)).toBeHidden();await expect(input).toHaveValue('개인 기록은 공유하지 않음');
  expect(await page.evaluate(()=>getAuthSession().email)).toBe(session.email);
  await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);await expect(card(page)).toHaveCount(0);
});

test('public login keeps authentication required and provides accurate iPhone instructions',async({context,page})=>{
  await mocks(context,{ua:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile Safari/604.1'});
  const stateCalls=[];page.on('request',r=>{if(new URL(r.url()).pathname==='/api/state')stateCalls.push(r.url());});
  await page.goto('/dashboard/index.html');await expect(page).toHaveURL(/\/login\//);await expect(page.locator('#loginForm')).toBeVisible();
  expect((await page.locator('[data-planner-install]').boundingBox()).height).toBeGreaterThanOrEqual(44);
  await page.locator('[data-planner-install]').click();await page.locator('[data-install-action]').click();
  await expect(page.locator('[data-install-steps]')).toContainText('Safari');await expect(page.locator('[data-install-steps]')).toContainText('홈 화면에 추가');
  await expect(page.locator('[data-install-status]')).not.toContainText('완료');
  await page.locator('.planner-install-close').click();await expect(page.locator('#loginForm')).toBeVisible();expect(stateCalls).toEqual([]);
});

test('native install is only prompted by a click after a real event and acceptance is not reported as completion',async({context,page})=>{
  await mocks(context,{ua:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36'});
  await page.goto('/login/');await page.locator('[data-planner-install]').click();await page.locator('[data-install-action]').click();
  await expect(page.locator('[data-install-steps]')).toContainText('⋮ 메뉴');
  const dispatch=async outcome=>page.evaluate(outcome=>{window.promptCalls=0;const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=async()=>{window.promptCalls++;};e.userChoice=Promise.resolve({outcome});window.dispatchEvent(e);return e.defaultPrevented;},outcome);
  expect(await dispatch('dismissed')).toBe(true);expect(await page.evaluate(()=>window.promptCalls)).toBe(0);
  await page.locator('[data-install-action]').click();await expect(page.locator('[data-install-status]')).toContainText('취소');expect(await page.evaluate(()=>window.promptCalls)).toBe(1);
  await dispatch('accepted');await page.locator('[data-install-action]').click();await expect(page.locator('[data-install-status]')).toContainText('설치 요청을 전달');
  await expect(page.locator('[data-install-action]')).toBeVisible();
  await page.evaluate(()=>window.dispatchEvent(new Event('appinstalled')));await expect(page.locator('[data-install-action]')).toBeHidden();
  await expect(page.locator('[data-install-status]')).toContainText('설치 완료를 확인');await expect(page.locator('[data-share-link]')).toBeVisible();
});

test('Free in-app browser guidance never pretends to open Safari or installs automatically and keeps local records',async({context,page})=>{
  await mocks(context,{ua:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 KAKAOTALK ChatGPT',clipboardFailure:true});
  const calls=[];page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))calls.push(r.url());});
  await page.goto('/free/?token=SECRET#access_token=SECRET');await expect(page.locator('#bootScreen')).toHaveCount(0);
  const input=page.locator('#taskBoard .task-text-input').first();await input.fill('기기 기록 보존');await input.press('Enter');await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
  await page.locator('.manage-menu-button').click();await page.locator('#freeDeviceTools > summary').click();await page.locator('#freeInstallButton').click();
  await expect(card(page)).toContainText('먼저 파일로 백업');await expect(card(page)).toContainText('AI 기능은 제공하지 않습니다');
  await page.locator('[data-open-web]').click();await expect(page.locator('[data-external-help]')).toContainText('Safari를 직접 열어 주소창에 붙여');
  await expect(page).toHaveURL(/\/free\/\?token=SECRET/);await page.locator('[data-install-action]').click();await expect(page.locator('[data-install-help]')).toBeVisible();
  await page.locator('[data-copy-link]').click();await expect(page.locator('[data-install-status]')).toContainText('자동 복사를 지원하지');
  await expect(page.locator('#plannerPublicLink')).toHaveValue('https://beyondplanner.vercel.app/free/');
  await page.screenshot({path:test.info().outputPath('install-share-in-app.png')});
  await page.locator('.planner-install-close').click();await expect(input).toHaveValue('기기 기록 보존');
  await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);await expect(card(page)).not.toBeVisible();await expect(input).toHaveValue('기기 기록 보존');expect(calls).toEqual([]);
});

test('standalone Free hides installation guidance while app link sharing stays available',async({context,page})=>{
  await mocks(context,{standalone:true});await page.goto('/free/');await expect(page.locator('#bootScreen')).toHaveCount(0);
  await page.locator('.manage-menu-button').click();await page.locator('#freeDeviceTools > summary').click();await expect(page.locator('#freeInstallButton')).toHaveText('앱 링크 공유');await page.locator('#freeInstallButton').click();
  await expect(page.locator('[data-install-action]')).toBeHidden();await expect(page.locator('[data-install-help]')).toBeHidden();await expect(page.locator('[data-share-link]')).toBeVisible();
  await page.keyboard.press('Escape');await expect(card(page)).toBeHidden();
});

test('edition manifests and touch icons use separate canonical start paths without private parameters',async({request})=>{
  for(const [path,id,start] of [['dashboard','/dashboard/','/dashboard/index.html'],['free','/free/','/free/']]){
    const manifest=await(await request.get('/'+path+'/manifest.webmanifest')).json();expect(manifest.id).toBe(id);expect(manifest.scope).toBe(id);expect(manifest.start_url).toBe(start);expect(manifest.display).toBe('standalone');
    for(const icon of manifest.icons)expect((await request.get('/'+path+'/'+icon.src.replace('./',''))).ok()).toBe(true);
    const html=await(await request.get('/'+path+'/')).text();expect((html.match(/rel="manifest"/g)||[]).length).toBe(1);expect(html).toContain('rel="apple-touch-icon"');
  }
});
