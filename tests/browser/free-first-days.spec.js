const {test,expect}=require('@playwright/test');
const KEY='beyondFree.learning.v1',DAY=86400000;
async function open(page){
  await page.goto('/free/');await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
  await expect(page.locator('#freeLearningCard')).toBeAttached();
}
async function saved(page){await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');}
async function replay(page){
  await page.locator('.manage-menu-button').click();
  const tools=page.locator('#freeDeviceTools');if(!await tools.evaluate(n=>n.open))await tools.locator('summary').click();
  await page.locator('#freeLearningButton').click();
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

test('first five days show examples without creating data, preserve Korean editing and remember dismissal',async({page},info)=>{
  const errors=[],api=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))api.push(r.url());});
  await open(page);const card=page.locator('#freeLearningCard');await expect(card).toBeVisible();
  await expect(card).toContainText('중요한 일에 집중하는 하루');
  const field=page.locator('#taskBoard .task-text-input').first();await expect(field).toHaveValue('');
  await expect(field).toHaveAttribute('placeholder','예: 견적 확인');
  expect(await page.evaluate(()=>Object.values(state.days).flatMap(d=>Object.values(d.tasks).flat()).filter(t=>t.text?.trim()).length)).toBe(0);
  expect(await page.evaluate(()=>JSON.stringify(FreeDeviceStore.backup()))).not.toContain('견적 확인');
  expect(await page.evaluate(()=>ensureDay().appointments['08:00'])).toBe('');
  const box=await card.boundingBox();expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(page.viewportSize().width+1);
  const close=await card.locator('[data-learn-action=dismiss]').boundingBox();expect(close.width).toBeGreaterThanOrEqual(44);expect(close.height).toBeGreaterThanOrEqual(44);
  await page.screenshot({path:info.outputPath('first-days-welcome.png'),animations:'disabled'});
  await card.locator('[data-learn-action=start]').click();await expect(field).toBeFocused();
  await expect(page.locator('#freeLearningTip')).toBeVisible();await expect(field).toHaveAttribute('aria-describedby',/freeLearningTip/);
  const value='견적 내용을 확인하고 연락하기';
  await field.evaluate((node,value)=>{
    node.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));node.value=value;
    node.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}));
    node.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'기'}));
    node.dispatchEvent(new InputEvent('input',{bubbles:true}));node.setSelectionRange(value.length,value.length);
  },value);
  await expect(field).toHaveValue(value);await expect(field).toBeFocused();
  await field.press('Enter');await saved(page);await expect(card).toContainText('중요한 일에 시간을');
  await card.locator('[data-learn-action=dismiss]').click();await expect(card).toBeHidden();
  await expect(page.locator('[data-free-example]')).toHaveCount(0);
  await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(card).toBeHidden();await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue(value);
  expect(api).toEqual([]);expect(errors).toEqual([]);
});

test('guide and placeholders expire after five days without resetting on restart or manual replay',async({page})=>{
  const start=new Date('2026-12-22T12:00:00+09:00');await page.clock.setFixedTime(start);await open(page);
  const born=await page.evaluate(key=>JSON.parse(freePreferences.getItem(key)).startedAt,KEY);
  await page.locator('#taskBoard .task-text-input').first().fill('나의 실제 기록');await page.locator('#taskBoard .task-text-input').first().press('Enter');await saved(page);
  await page.clock.setFixedTime(new Date(start.getTime()+5*DAY));
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await expect(page.locator('#freeLearningCard')).toBeHidden();await expect(page.locator('[data-free-example]')).toHaveCount(0);
  await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);await expect(page.locator('#freeLearningCard')).toBeHidden();
  expect(await page.evaluate(key=>JSON.parse(freePreferences.getItem(key)).startedAt,KEY)).toBe(born);
  await replay(page);await expect(page.locator('#freeLearningCard')).toBeVisible();await expect(page.locator('#freeLearningCard')).toContainText('사용 가이드');
  expect(await page.evaluate(key=>JSON.parse(freePreferences.getItem(key)).startedAt,KEY)).toBe(born);
  await page.locator('#freeLearningCard [data-learn-action=dismiss]').click();await expect(page.locator('#freeLearningCard')).toBeHidden();
  expect(await page.evaluate(()=>JSON.stringify(state))).toContain('나의 실제 기록');
});

test('an existing device planner is not automatically enrolled after an update',async({page})=>{
  await open(page);await page.locator('#taskBoard .task-text-input').first().fill('기존 사용자의 업무');
  await page.locator('#taskBoard .task-text-input').first().press('Enter');await saved(page);
  await page.evaluate(async key=>{freePreferences.removeItem(key);await FreeDeviceStore.read(['preferences']);},KEY);
  await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(page.locator('#freeLearningCard')).toBeHidden();await expect(page.locator('[data-free-example]')).toHaveCount(0);
  expect(await page.evaluate(key=>freePreferences.getItem(key),KEY)).toBe(null);
  await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('기존 사용자의 업무');
  await replay(page);await expect(page.locator('#freeLearningCard')).toBeVisible();
  expect(await page.evaluate(key=>freePreferences.getItem(key),KEY)).toBe(null);
});

test('feature tour leads to real tools without adding sample records and remains inside mobile bounds',async({page},info)=>{
  await open(page);const card=page.locator('#freeLearningCard');
  await card.locator('[data-learn-action=features]').click();
  await expect(card.locator('#freeLearningFeatures')).toContainText('중요한 일과 시간을 한눈에');
  await card.locator('[data-learn-action=next]').click();await expect(card.locator('#freeLearningFeatures')).toContainText('반복되는 일은 한 번만');
  await card.locator('[data-learn-action=feature]').click();await expect(page.locator('#repeatManagerDialog')).toBeVisible();
  await page.locator('#closeRepeatManagerButton').click();
  await card.locator('[data-learn-action=next]').click();await card.locator('[data-learn-action=feature]').click();
  await expect(page.locator('#view-week')).toHaveClass(/active/);await page.locator('.quick-strip > [data-top-view=day]').click();
  await card.locator('[data-learn-action=next]').click();await card.locator('[data-learn-action=feature]').click();
  await expect(page.locator('#view-notes')).toHaveClass(/active/);await page.locator('.quick-strip > [data-top-view=day]').click();
  await card.locator('[data-learn-action=next]').click();await expect(card).toContainText('자동으로 연동되지 않습니다');
  await card.locator('[data-learn-action=feature]').click();await expect(page.locator('#freeInstallButton')).toBeFocused();
  await page.locator('#closeMoreMenu').click();await card.scrollIntoViewIfNeeded();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  expect(await page.evaluate(()=>Object.values(state.days).flatMap(d=>Object.values(d.tasks).flat()).filter(t=>t.text?.trim()).length)).toBe(0);
  expect(await page.evaluate(()=>JSON.stringify(FreeDeviceStore.backup()))).not.toContain('견적 확인');
  await page.screenshot({path:info.outputPath('first-days-features.png'),animations:'disabled'});
});

test('the new guide retains daily self assessment and lets keyboard users dismiss contextual hints',async({page})=>{
  await open(page);
  await page.locator('#onboardingPanel [data-onboarding-toggle]').click();
  const score=page.locator('#onboardingPanel [data-daily-self-check]');await expect(score).toBeVisible();
  await score.locator('summary').click();await score.locator('[data-self-axis=execution][data-self-score="4"]').click();await saved(page);
  expect(await page.evaluate(()=>ensureDay().selfAssessment.execution)).toBe(4);
  await expect(page.locator('#onboardingPanel .onboarding-step-list')).toBeHidden();
  await page.locator('#taskBoard .task-text-input').first().focus();await expect(page.locator('#freeLearningTip')).toBeVisible();
  await page.keyboard.press('Escape');await expect(page.locator('#freeLearningTip')).toHaveCount(0);
  await page.locator('#taskBoard .task-text-input').first().press('Tab');
  await page.locator('#taskBoard .task-text-input').first().focus();await expect(page.locator('#freeLearningTip')).toBeVisible();
});

test('a newcomer completes priority, time and reflection through real inputs and finishes the guide',async({page})=>{
  await open(page);const card=page.locator('#freeLearningCard');
  await card.locator('[data-learn-action=start]').click();
  const task=page.locator('#taskBoard .task-text-input').first();await task.fill('오늘의 핵심 업무');await task.press('Enter');
  await page.locator('#taskBoard .priority-select').first().selectOption('A');await saved(page);
  await expect(card).toContainText('중요한 일에 시간을');
  await card.locator('[data-learn-action=start]').click();
  const time=page.locator('#appointmentList input').first();await expect(time).toBeFocused();await time.fill('집중 업무 시간');
  await card.locator('h3').click();await saved(page);
  await expect(card).toContainText('오늘의 한 줄');await card.locator('[data-learn-action=start]').click();
  const review=page.locator('[data-day-field=wins]');await expect(review).toBeFocused();await review.fill('중요한 업무를 마무리했어요');
  await card.locator('h3').click();await saved(page);
  await expect(card).toContainText('오늘의 흐름이 완성');
  await card.locator('[data-learn-action=start]').click();await expect(card).toBeHidden();
  const stateText=await page.evaluate(()=>JSON.stringify(FreeDeviceStore.backup()));
  expect(stateText).toContain('오늘의 핵심 업무');expect(stateText).toContain('집중 업무 시간');expect(stateText).toContain('중요한 업무를 마무리했어요');
  expect(stateText).not.toContain('예: 견적 확인');
});
