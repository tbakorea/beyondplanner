const {test,expect}=require('@playwright/test');
const session={email:'browser-qa@example.test',provider:'supabase',accessToken:'isolated-fixture-only',tier:'ceo',expiresAt:4102444800};
async function open(context,page,info){
  await context.addInitScript(({session,mode})=>{
    localStorage.setItem('beyondWorkAuthSession.v1',JSON.stringify(session));
    if(mode)localStorage.setItem('beyondWorkMode',mode);
  },{session,mode:info.project.metadata.plannerMode});
  await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto('/dashboard/index.html');
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(page.locator('#topSaveStatus')).toHaveAttribute('data-save-state','saved');
}
test.beforeEach(async({request})=>{await request.post('/qa/reset');});

test('an existing workday opens compact while planning, daily scoring and explicit choices survive reload',async({context,page,request},info)=>{
  await open(context,page,info);
  const guide=page.locator('#onboardingPanel');
  await expect(guide).toHaveClass(/is-collapsed/);
  expect((await guide.boundingBox()).height).toBeLessThan(60);
  await expect(page.locator('#taskBoard .task-text-input').first()).toBeInViewport({ratio:0.95});
  await page.screenshot({path:info.outputPath('today-compact.png')});
  await guide.locator('[data-onboarding-toggle]').click();
  await expect(guide.locator('h3')).toBeVisible();
  await expect(guide.locator('.onboarding-step-list button')).toHaveCount(6);
  await page.reload();
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(guide.locator('h3')).toBeVisible();
  await guide.locator('[data-daily-self-check] summary').click();
  const score=guide.locator('[data-self-score="4"]').first();
  const axis=await score.getAttribute('data-self-axis');
  await score.click();
  await expect.poll(async()=>{
    const saved=await(await request.get('/qa/snapshot')).json();
    return Object.values(saved.state.days).some(day=>day.selfAssessment?.[axis]===4);
  }).toBe(true);
  await guide.locator('[data-onboarding-toggle]').click();
  await page.reload();
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(guide).toHaveClass(/is-collapsed/);
  await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('QA 업무 01');
  await page.locator('#dailyNextDay').click();
  await expect(guide).toBeHidden();
  await expect(page.locator('#dailyTodayButton')).toBeInViewport();
  if(info.project.metadata.plannerMode==='ceo')expect(await page.locator('#dailyCalendarToggle').evaluate(n=>{
    const text=document.createRange();text.selectNodeContents(n.querySelector('#dayTitle'));
    const style=getComputedStyle(n);
    return text.getBoundingClientRect().width<=n.getBoundingClientRect().width-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)+1;
  })).toBe(true);
  await page.locator('#dailyTodayButton').click();
  await expect(guide).toHaveClass(/is-collapsed/);
});

test('an empty workday keeps first-use guidance and respects an explicit collapse',async({context,page,request},info)=>{
  const snapshot=await(await request.get('/qa/snapshot')).json();
  Object.values(snapshot.state.days).forEach(day=>{day.tasks={A:[],B:[],C:[]};day.appointments={};});
  await request.post('/api/state',{data:{state:snapshot.state,baseUpdatedAt:snapshot.updatedAt}});
  await open(context,page,info);
  const guide=page.locator('#onboardingPanel');
  await expect(guide.locator('h3')).toBeVisible();
  await page.locator('#taskBoard .task-text-input').first().fill('QA 첫 계획');
  await page.locator('#dailyCompletion').click();
  await expect(guide.locator('h3')).toBeVisible();
  await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('QA 첫 계획');
  await guide.locator('[data-onboarding-toggle]').click();
  await page.reload();
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(guide).toHaveClass(/is-collapsed/);
  await guide.locator('[data-onboarding-toggle]').click();
  await expect(guide.locator('[data-onboarding-action="task"]').first()).toBeVisible();
});

test('More and Settings reveal management controls without losing feature entry points or edits',async({context,page,request},info)=>{
  await open(context,page,info);
  await page.locator('#taskBoard .task-text-input').first().fill('QA 메뉴 이동 중 작성한 업무');
  const more=page.locator('.top-more-menu'),summary=more.locator(':scope > summary');
  await summary.click();
  await expect(page.locator('#accountNewPassword')).toBeHidden();
  await expect(page.locator('.top-menu-nav [data-top-view="memos"]')).toHaveCount(0);
  await page.screenshot({path:info.outputPath('more-simple.png'),animations:'disabled'});
  const shortcuts=await more.locator('.top-menu-nav button:visible:not([data-top-view="search"])').evaluateAll(
    items=>items.map(item=>item.getBoundingClientRect().top)
  );
  expect(new Set(shortcuts).size).toBe(1);
  await expect(more.locator('[data-top-view="notes"]')).toHaveAccessibleName('Money');
  for(const button of await more.locator('.top-menu-nav button:visible').all()){
    expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
  await more.locator('#closeMoreMenu').click();
  await expect(summary).toBeFocused();
  await expect(more).not.toHaveAttribute('open','');
  await summary.click();
  await more.locator('[data-menu-tools] > summary').click();
  for(const id of ['saveNowButton','topPrintButton','topExportButton','topImportButton','lockNowButton','logoutButton']){
    await expect(page.locator('#'+id)).toBeVisible();
  }
  // The existing phone interface uses Lock; its privacy-mode controls remain
  // available on the other device layouts rather than being enabled on phones.
  if(!['iphone-compact','iphone-large'].includes(info.project.name))await expect(page.locator('#privacyNowButton')).toBeVisible();
  await page.locator('#logoutButton').scrollIntoViewIfNeeded();
  await expect(page.locator('#logoutButton')).toBeInViewport();
  const menuBox=await page.locator('.top-more-panel').boundingBox();
  expect(menuBox.y).toBeGreaterThanOrEqual(0);
  expect(menuBox.y+menuBox.height).toBeLessThanOrEqual(page.viewportSize().height+1);
  await page.locator('#accountNewPassword').fill('fixture-only-password');
  await page.keyboard.press('Escape');
  await expect(more).not.toHaveAttribute('open','');
  await expect(summary).toBeFocused();
  await summary.click();
  await expect(page.locator('#accountNewPassword')).toBeHidden();
  await more.locator('[data-menu-tools] > summary').click();
  await expect(page.locator('#accountNewPassword')).toHaveValue('fixture-only-password');
  for(const view of ['notes','year','search','foundation']){
    if((await more.getAttribute('open'))===null)await summary.click();
    await more.locator(`.top-menu-nav [data-top-view="${view}"]`).click();
    await expect(page.locator('#view-'+view)).toBeVisible();
    await expect(more).not.toHaveAttribute('open','');
  }
  await expect(page.locator('#languageSelect')).toBeInViewport();
  await expect(page.locator('#settingsLogoutButton')).toBeInViewport();
  await expect(page.locator('#settingsExportButton')).toBeHidden();
  await page.locator('#settingsDataTools > summary').click();
  for(const id of ['settingsExportButton','settingsImportButton','settingsTaskRecoveryButton']){
    const button=page.locator('#'+id);
    await expect(button).toBeInViewport();
    const box=await button.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x+box.width).toBeLessThanOrEqual(page.viewportSize().width+1);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  await page.screenshot({path:info.outputPath('settings-records.png')});
  await page.locator('[data-settings-tab="app"]').click();
  await expect(page.locator('#settingsAppPanel')).toBeVisible();
  await page.locator('.quick-strip > [data-top-view="memos"]').click();
  await expect(page.locator('#view-memos')).toBeVisible();
  await page.locator('.quick-strip > [data-top-view="day"]').click();
  await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('QA 메뉴 이동 중 작성한 업무');
  await expect.poll(async()=>{
    const saved=await(await request.get('/qa/snapshot')).json();
    return Object.values(saved.state.days).some(day=>Object.values(day.tasks||{}).flat().some(task=>task.text==='QA 메뉴 이동 중 작성한 업무'));
  }).toBe(true);
});
