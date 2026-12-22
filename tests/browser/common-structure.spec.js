const {test,expect}=require('@playwright/test');
const session={email:'structure-fixture@example.test',provider:'supabase',accessToken:'isolated-fixture-only',tier:'ceo',expiresAt:4102444800};
async function open(context,page,edition,info){
  await context.addInitScript(({edition,session,mode})=>{
    if(edition==='paid'){
      localStorage.setItem('beyondWorkAuthSession.v1',JSON.stringify(session));
      localStorage.setItem('beyondWorkOnboardingCollapsed.v1','1');
      if(mode)localStorage.setItem('beyondWorkMode',mode);
    }else if(mode){
      const key='beyondFree.preferences.v1',prefs=JSON.parse(localStorage.getItem(key)||'{}');
      if(!prefs.beyondWorkMode){prefs.beyondWorkMode=mode;localStorage.setItem(key,JSON.stringify(prefs));}
    }
  },{edition,session,mode:info.project.metadata.plannerMode});
  await page.goto(edition==='free'?'/free/':'/dashboard/index.html');
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
  if(edition==='free'){
    // Dismiss the real first-use card. Calling open() directly queues a second
    // page render and does not represent this menu journey's initial state.
    await expect(page.locator('#freeLearningCard')).toBeVisible();
    await page.locator('#freeLearningCard [data-learn-action=dismiss]').click();
    await expect(page.locator('#freeLearningCard')).toBeHidden();
  }
}
async function more(page){
  const node=page.locator('.top-more-menu');if(!await node.evaluate(n=>n.open))await node.locator(':scope > summary').click();
}
async function group(page,id){await more(page);const node=page.locator('#'+id);if(!await node.evaluate(n=>n.open))await node.locator(':scope > summary').click();}
async function saved(page){await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');}
test.beforeEach(async({request})=>{
  await request.post('/qa/reset');await request.post('/qa/free-offline',{data:{offline:false}});
  await request.post('/qa/free-worker',{data:{version:''}});await request.post('/qa/free-ads',{data:{enabled:true,campaigns:[]}});
  // The legacy HTTP fixture is day-only. These journeys also open profile and
  // project screens, so seed the complete, normal planner root before launch.
  const snapshot=await(await request.get('/qa/snapshot')).json();
  snapshot.state.foundation={mission:'',values:Array(6).fill(''),roles:[]};
  snapshot.state.year={goals:Array(8).fill(''),future:Array(8).fill('')};
  await request.post('/api/state',{data:{state:snapshot.state,baseUpdatedAt:snapshot.updatedAt}});
});
for(const edition of ['paid','free']){
  test(`${edition}: repeat and project shortcuts stay reachable with a long list and preserve an edit`,async({context,page},info)=>{
    const errors=[],api=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))api.push(r.url());});
    await open(context,page,edition,info);
    await page.evaluate(async()=>{
      const day=ensureDay();day.tasks={A:Array.from({length:30},(_,i)=>({id:'structure-'+i,text:'구조 검증 업무 '+i,status:'미완료',done:false,priority:'A'})),B:[],C:[]};
      state.projects.items[0].title='구조 검증 프로젝트';
      await saveState();renderDay({forceLists:true});
    });
    const field=page.locator('#taskBoard .task-text-input').first();await field.fill('메뉴 이동 중 작성한 한글 업무');await field.press('Enter');await saved(page);
    await expect(page.locator('#taskBoard .task-add-repeat')).not.toBeInViewport();
    const scroll=await page.locator('#taskBoard').evaluate(n=>n.scrollTop);
    await more(page);
    for(const action of ['repeat','projects']){
      const button=page.locator(`[data-menu-action=${action}]`);await expect(button).toBeInViewport({ratio:.99});
      const box=await button.boundingBox();expect(box.height).toBeGreaterThanOrEqual(44);
    }
    await page.locator('[data-menu-action=repeat]').click();await expect(page.locator('#repeatManagerDialog')).toBeVisible();
    await page.locator('#closeRepeatManagerButton').click();expect(await page.locator('#taskBoard').evaluate(n=>n.scrollTop)).toBe(scroll);
    await more(page);await page.locator('[data-menu-action=projects]').click();await expect(page.locator('#view-projects')).toBeVisible();
    await expect(page.locator('#projectList')).toContainText('구조 검증 프로젝트');
    await page.locator('.quick-strip > [data-top-view=day]').click();await expect(field).toHaveValue('메뉴 이동 중 작성한 한글 업무');
    await more(page);await expect(page.locator('.top-menu-nav [data-top-view=foundation]')).toHaveAccessibleName('내 정보');
    await page.locator('.top-menu-nav [data-top-view=foundation]').click();await expect(page.locator('#settingsUserTab')).toHaveAttribute('aria-selected','true');
    const app=page.locator('.quick-strip > .settings-nav-button');
    if(await app.isVisible()){await expect(app).toHaveAccessibleName('앱 설정');await app.click();await expect(page.locator('#settingsAppTab')).toHaveAttribute('aria-selected','true');}
    await page.locator('.quick-strip > [data-top-view=day]').click();await saved(page);
    await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);await expect(field).toHaveValue('메뉴 이동 중 작성한 한글 업무');
    if(edition==='free')expect(api).toEqual([]);expect(errors).toEqual([]);
    await more(page);await page.screenshot({path:info.outputPath(edition+'-purpose-menu.png'),animations:'disabled'});
  });

  test(`${edition}: backups and security are separate, all controls remain reachable and labels survive English`,async({context,page},info)=>{
    await open(context,page,edition,info);
    const field=page.locator('#taskBoard .task-text-input').first();await field.fill('목적별 메뉴에서도 안전한 기록');await expect(field).toHaveValue('목적별 메뉴에서도 안전한 기록');await field.press('Enter');await saved(page);
    await more(page);await expect(page.locator('#accountNewPassword')).toBeHidden();await expect(page.locator('#topExportButton')).toBeHidden();
    for(const id of ['topMenuTools','topSecurityTools',...(edition==='free'?['freeDeviceTools']:[])]){
      const summary=page.locator('#'+id+' > summary');
      expect(await summary.evaluate(node=>{const range=document.createRange();range.selectNodeContents(node);return range.getBoundingClientRect().width<=node.getBoundingClientRect().width-20;})).toBe(true);
      const box=await summary.boundingBox();expect(box.width).toBeGreaterThan(240);expect(box.height).toBeGreaterThanOrEqual(44);
    }
    await group(page,'topMenuTools');await expect(page.locator('#topExportButton')).toHaveText('Excel 백업');await expect(page.locator('#topImportButton')).toHaveText('백업 가져오기');
    await expect(page.locator('#lockNowButton')).toBeHidden();
    const downloadPromise=page.waitForEvent('download');await page.locator(edition==='free'?'#freeBackupButton':'#topExportButton').click();
    const file=await downloadPromise,stream=await file.createReadStream();let bytes='';for await(const chunk of stream)bytes+=chunk;
    expect(bytes).toContain('목적별 메뉴에서도 안전한 기록');
    expect(file.suggestedFilename()).toMatch(edition==='free'?/\.beyondwork\.json$/:/\.xls$/);
    await page.locator('#topTaskRecoveryButton').click();await expect(page.locator('#taskRecoveryDialog')).toBeVisible();
    await page.locator('#taskRecoveryDialog .recovery-close').click();
    await group(page,'topSecurityTools');await expect(page.locator('#lockNowButton')).toBeVisible();await expect(page.locator('#accountNewPassword')).toBeHidden();
    if(edition==='paid'){
      await page.locator('#accountPasswordDetails > summary').click();await page.locator('#accountNewPassword').fill('fixture-only-value');
    }else{
      await expect(page.locator('#accountPasswordDetails')).toBeHidden();await expect(page.locator('#logoutButton')).toBeHidden();
      expect(await page.evaluate(()=>getAuthSession())).toBe(null);
    }
    await page.keyboard.press('Escape');await expect(page.locator('.manage-menu-button')).toBeFocused();
    await more(page);await expect(page.locator('#topMenuTools')).not.toHaveAttribute('open','');await expect(page.locator('#topSecurityTools')).not.toHaveAttribute('open','');
    if(edition==='paid'){
      await group(page,'topSecurityTools');await expect(page.locator('#accountNewPassword')).toBeHidden();
      await page.locator('#accountPasswordDetails > summary').click();await expect(page.locator('#accountNewPassword')).toHaveValue('fixture-only-value');
    }
    await page.locator('#closeMoreMenu').click();await more(page);await page.locator('.top-menu-nav [data-top-view=foundation]').click();
    await page.locator('#languageSelect').selectOption('en');await saved(page);
    if(edition==='paid'){
      const heading=page.locator('.settings-profile-summary h3');await expect(heading).toBeVisible();
      const box=await heading.boundingBox();expect(box.width).toBeGreaterThan(240);expect(box.height).toBeLessThan(100);
    }
    for(const control of await page.locator('.quick-strip > button:visible, .quick-strip .manage-menu-button:visible').all())await expect(control).toBeInViewport({ratio:.99});
    await more(page);
    await expect(page.locator('#topMenuTools > summary')).toHaveText('Records & backup');
    await expect(page.locator('#topSecurityTools > summary')).toHaveText(edition==='free'?'Privacy & lock':'Security & account');
    await expect(page.locator('[data-menu-action=repeat]')).toHaveText('Repeats');await expect(page.locator('.top-menu-nav [data-top-view=foundation]')).toHaveAccessibleName('My profile');
    const panel=await page.locator('.top-more-panel').boundingBox();expect(panel.x).toBeGreaterThanOrEqual(0);expect(panel.y).toBeGreaterThanOrEqual(0);expect(panel.x+panel.width).toBeLessThanOrEqual(page.viewportSize().width+1);expect(panel.y+panel.height).toBeLessThanOrEqual(page.viewportSize().height+1);
    await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);await more(page);await expect(page.locator('#topMenuTools > summary')).toHaveText('Records & backup');
    await page.screenshot({path:info.outputPath(edition+'-english-menu.png'),animations:'disabled'});
  });
}
