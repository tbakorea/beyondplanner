const {test,expect}=require('@playwright/test');
const session={email:'header-controls@example.test',provider:'supabase',accessToken:'isolated-fixture-only',tier:'ceo',expiresAt:4102444800};
async function open(context,page,info){
  await context.addInitScript(({session,mode})=>{
    localStorage.setItem('beyondWorkAuthSession.v1',JSON.stringify(session));
    localStorage.setItem('beyondWorkOnboardingCollapsed.v1','1');
    if(mode)localStorage.setItem('beyondWorkMode',mode);
  },{session,mode:info.project.metadata.plannerMode});
  await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto('/dashboard/index.html');
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
}
test.beforeEach(async({request})=>{await request.post('/qa/reset');});

test('display settings and account settings stay distinct without losing an entered task',async({context,page},info)=>{
  await open(context,page,info);
  await page.locator('#taskBoard .task-text-input').first().fill('QA 메뉴 이동 전 한글 입력');
  const settings=page.locator('.quick-strip > .settings-nav-button');
  if(await settings.isVisible()){
    const box=await settings.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);
    await settings.click();
    await expect(page.locator('#settingsAppTab')).toHaveAttribute('aria-selected','true');
    await expect(page.locator('#settingsAppPanel')).toBeVisible();
    await page.locator('.quick-strip > [data-top-view="day"]').click();
    await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('QA 메뉴 이동 전 한글 입력');
  }
  await page.locator('.manage-menu-button').click();
  await page.locator('.top-menu-nav [data-top-view="foundation"]').click();
  await expect(page.locator('#settingsUserTab')).toHaveAttribute('aria-selected','true');
  await expect(page.locator('#settingsUserPanel')).toBeVisible();
  await page.locator('#languageSelect').selectOption('en');
  await expect(page.locator('.manage-menu-button')).toHaveAccessibleName('All features');
  await expect(page.locator('.manage-menu-label')).toHaveText('More');
  await page.locator('.quick-strip > [data-top-view="day"]').click();
  await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('QA 메뉴 이동 전 한글 입력');
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
  await page.reload();
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('QA 메뉴 이동 전 한글 입력');
  await expect(page.locator('.manage-menu-button')).toHaveAccessibleName('All features');
});

test('menu keyboard navigation and dismiss remain clear during an unacknowledged save',async({context,page},info)=>{
  await open(context,page,info);
  let release,posting=false;
  const gate=new Promise(resolve=>{release=resolve;});
  await context.route('**/api/state',async r=>{
    if(r.request().method()==='POST'){posting=true;await gate;}
    await r.continue();
  });
  try{
    await page.locator('#taskBoard .task-cycle').first().click();
    await expect.poll(()=>posting).toBe(true);
    await expect(page.locator('#headerSaveClock')).not.toHaveAttribute('data-save-state','saved');
    const menu=page.locator('.manage-menu-button');
    await expect(menu).toHaveAccessibleName('전체 메뉴');
    await expect(menu).toHaveAttribute('title','전체 메뉴');
    const box=await menu.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);
    await expect(menu).toBeInViewport({ratio:1});
    const label=await menu.locator('.manage-menu-label').boundingBox();
    expect(label.width).toBeGreaterThan(20);expect(label.height).toBeGreaterThan(9);
    expect(label.y+label.height).toBeLessThanOrEqual(box.y+box.height+1);
    await menu.focus();await page.keyboard.press('ArrowDown');
    await expect(menu).toHaveAttribute('aria-expanded','true');
    await expect(page.locator('.top-menu-nav [data-top-view="search"]')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.top-menu-nav [data-top-view="notes"]')).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.locator('.top-menu-nav [data-top-view="foundation"]')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menu).toBeFocused();await expect(menu).toHaveAttribute('aria-expanded','false');
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded','true');
    const panel=await page.locator('.top-more-panel').boundingBox();
    expect(panel.x).toBeGreaterThanOrEqual(0);expect(panel.y).toBeGreaterThanOrEqual(0);
    expect(panel.x+panel.width).toBeLessThanOrEqual(page.viewportSize().width+1);
    expect(panel.y+panel.height).toBeLessThanOrEqual(page.viewportSize().height+1);
    if(page.viewportSize().width>640)await expect.poll(async()=>{
      const position=await page.locator('.top-more-panel').boundingBox();
      const anchor=await menu.boundingBox();
      return Math.abs(position.y-anchor.y-anchor.height-8);
    }).toBeLessThanOrEqual(1);
    await page.screenshot({path:info.outputPath('header-menu.png'),animations:'disabled'});
    await page.locator('#closeMoreMenu').click();
    await expect(menu).toBeFocused();
    release();
    await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
    await expect(menu).toHaveAccessibleName('전체 메뉴');
    await page.screenshot({path:info.outputPath('header-resting.png'),animations:'disabled'});
    if(page.viewportSize().width>640)await page.locator('.app-header').screenshot({path:info.outputPath('header-controls.png'),animations:'disabled'});
  }finally{release();}
});
