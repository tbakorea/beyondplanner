const {test,expect}=require('@playwright/test');
const session={email:'input-refresh@example.test',provider:'supabase',accessToken:'isolated-fixture-only',tier:'ceo',expiresAt:4102444800};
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
async function watch(page){
  await page.evaluate(()=>{
    window.__inputRefreshNodes={month:0,week:0};
    new MutationObserver(records=>{
      for(const record of records){
        if(record.target.id==='monthCalendar')window.__inputRefreshNodes.month+=record.addedNodes.length;
        if(record.target.id==='weekDays')window.__inputRefreshNodes.week+=record.addedNodes.length;
      }
    }).observe(document.querySelector('.app-shell'),{childList:true,subtree:true});
  });
}
test.beforeEach(async({request})=>{await request.post('/qa/reset');});

test('composed task input and Enter preserve identity without rebuilding hidden calendars',async({context,page,request},info)=>{
  await open(context,page,info);await watch(page);
  const input=page.locator('#taskBoard .task-text-input').first(),handle=await input.elementHandle();
  await input.focus();
  await input.evaluate(node=>{
    node.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true,data:''}));
    node.value='현장 검';
    node.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true,inputType:'insertCompositionText',data:'검'}));
    node.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,key:'Enter',isComposing:true}));
  });
  await expect(input).toBeFocused();
  expect(await handle.evaluate(node=>node.isConnected)).toBe(true);
  expect(await page.evaluate(()=>window.__inputRefreshNodes)).toEqual({month:0,week:0});
  await input.evaluate(node=>{
    node.value='현장 검사 14:00';
    node.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'사'}));
    node.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:'사'}));
  });
  await expect(input).toHaveValue('현장 검사 14:00');
  await expect(input).toBeFocused();
  expect(await handle.evaluate(node=>node.isConnected)).toBe(true);
  await input.press('Enter');
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
  expect(await page.evaluate(()=>window.__inputRefreshNodes)).toEqual({month:0,week:0});
  const snapshot=await(await request.get('/qa/snapshot')).json();
  const today=Object.keys(snapshot.state.days).sort().at(-1);
  expect(snapshot.state.days[today].tasks.A.find(t=>t.id==='qa-1')?.text).toBe('현장 검사 14:00');
  expect(snapshot.state.days[today].appointments['14:00']).toContain('현장 검사');
  await page.locator('[data-top-view="week"]:visible').first().click();
  await expect(page.locator(`.week-day[data-date="${today}"]`)).toHaveAttribute('title',/현장 검사/);
  await page.locator('[data-top-view="month"]:visible').first().click();
  await expect(page.locator('#monthCalendar .is-selected .count-pill')).toContainText('20');
  await page.reload();
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(page.locator('#taskBoard input[value="현장 검사 14:00"]')).toHaveCount(1);
});

test('a pending related refresh updates the visible calendar while leaving the other grid untouched',async({context,page},info)=>{
  await open(context,page,info);
  await page.locator('#taskBoard .task-text-input').first().fill('QA 현재 화면 갱신');
  await page.locator('#taskBoard .task-text-input').first().press('Enter');
  await page.locator('[data-top-view="week"]:visible').first().click();
  await expect(page.locator('#weekDays .week-day')).toHaveCount(7);
  await watch(page);
  await page.evaluate(()=>flushDailyTaskRelatedRefresh());
  await expect.poll(()=>page.evaluate(()=>window.__inputRefreshNodes.week)).toBeGreaterThan(0);
  expect(await page.evaluate(()=>window.__inputRefreshNodes.month)).toBe(0);
  await page.locator('[data-top-view="month"]:visible').first().click();
  await expect(page.locator('#monthCalendar .month-cell')).toHaveCount(42);
  await page.evaluate(()=>{window.__inputRefreshNodes={month:0,week:0};flushDailyTaskRelatedRefresh();});
  await expect.poll(()=>page.evaluate(()=>window.__inputRefreshNodes.month)).toBeGreaterThan(0);
  expect(await page.evaluate(()=>window.__inputRefreshNodes.week)).toBe(0);
});
