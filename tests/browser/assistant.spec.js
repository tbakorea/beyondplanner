const { test, expect } = require('@playwright/test');

test('assistant previews, protects bookings, saves and undoes a task', async ({page,request,context}) => {
  await request.post('/qa/reset');
  await context.addInitScript(() => localStorage.setItem('beyondWorkAuthSession.v1', JSON.stringify({
    email:'browser-qa@example.test', provider:'supabase', accessToken:'isolated-fixture-only',
    tier:'ceo', expiresAt:4102444800
  })));
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/api/ask', route => {
    const {context:ctx} = route.request().postDataJSON();
    const date = ctx.selectedDate;
    return route.fulfill({json:{summary:'확인', items:[
      {kind:'task',text:'초안 검토',date,priority:'B'},
      {kind:'schedule',text:'중복 일정',date,time:'10:00',minutes:30}
    ]}});
  });
  await page.goto('/dashboard/index.html');
  await expect(page.locator('#topSaveStatus')).toHaveAttribute('data-save-state','saved',{timeout:30000});
  await page.locator('#assistantOpen').click();
  await expect(page.locator('#assistBrief')).toContainText('남은 일');
  expect(await page.locator('#assistant main').evaluate(n => n.scrollWidth <= n.clientWidth+1)).toBeTruthy();
  await page.locator('#assistInput').fill('검토 업무 추가');
  await page.locator('#assistAsk').click();
  const apply = page.locator('#assistApply');
  await expect(apply).toBeVisible();
  await expect(apply).toBeDisabled();
  await page.locator('#assistContent input[type=checkbox]').last().uncheck();
  await apply.click();
  const stored = async () => JSON.stringify((await (await request.get('/qa/snapshot')).json()).state.days);
  await expect.poll(stored).toContain('초안 검토');
  await page.locator('.undo-notice-action').click();
  await expect.poll(stored).not.toContain('초안 검토');
  expect(await stored()).toContain('QA 일정');
  expect(errors).toEqual([]);
});
