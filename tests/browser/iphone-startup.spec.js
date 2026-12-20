const {test, expect} = require('@playwright/test');

for (const issue of ['quota', 'broken-user-cache', 'auth-rejected', 'script-interrupted']) {
  test('planner startup recovers from ' + issue, async ({page,request}) => {
    await request.post('/qa/reset');
    await page.addInitScript(mode => {
      if (!localStorage.getItem('beyondWorkAuthSession.v1')) {
        localStorage.setItem('beyondWorkAuthSession.v1', JSON.stringify({
          email:'qa@example.test', provider:'supabase', accessToken:'fixture',
          refreshToken:'fixtureRefresh', expiresAt:4102444800, tier:'ceo'
        }));
      }
      if (mode === 'broken-user-cache') localStorage.setItem('beyondWorkAuthUsers.v1','{');
      if (mode === 'quota') Storage.prototype.setItem = () => {
        throw new DOMException('full','QuotaExceededError');
      };
    }, issue);
    let interrupted = false, refreshes = 0;
    await page.route('**/*', route => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.hostname !== '127.0.0.1') return route.abort();
      if (issue === 'auth-rejected' && url.pathname === '/api/state' &&
          req.headers().authorization === 'Bearer fixture') {
        return route.fulfill({status:401,json:{error:'expired'}});
      }
      if (url.pathname === '/api/auth') {
        refreshes++;
        return route.fulfill({json:{session:{accessToken:'renewed',expiresAt:4102444800}}});
      }
      if (issue === 'script-interrupted' && !interrupted && url.pathname === '/dashboard/app.js') {
        interrupted = true;
        return route.abort();
      }
      return route.continue();
    });
    await page.goto('/login/', {waitUntil:'commit'});
    if (issue === 'script-interrupted') await page.locator('#bootRetryButton').click();
    await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('QA 업무 01');
    await expect(page.locator('#bootScreen')).toHaveCount(0);
    expect(refreshes).toBe(issue === 'auth-rejected' ? 1 : 0);
  });
}

test('an interrupted preload stays retryable while offline and opens the assistant after reconnecting',async({page,request})=>{
  await request.post('/qa/reset');
  await page.addInitScript(()=>localStorage.setItem('beyondWorkAuthSession.v1',JSON.stringify({email:'retry-qa@example.test',provider:'supabase',accessToken:'fixture',expiresAt:4102444800,tier:'ceo'})));
  let online=false,saves=0;
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname!=='127.0.0.1')return route.abort();
    if(url.pathname==='/dashboard/app.js'&&!online)return route.abort();
    if(url.pathname==='/api/state'&&route.request().method()==='POST')saves++;
    return route.continue();
  });
  await page.goto('/dashboard/index.html');
  const retry=page.locator('#bootRetryButton');
  await expect(retry).toBeVisible();
  await retry.click();
  await expect(retry).toBeEnabled();
  await expect(page.locator('#bootMessage')).toContainText('다시 불러오지 못했습니다');
  expect(saves).toBe(0);
  await expect(page.locator('#taskBoard .task-text-input')).toHaveCount(0);
  online=true;
  await retry.click();
  await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('QA 업무 01');
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  await page.locator('#assistantOpen').click();
  await expect(page.locator('#assistant')).toBeVisible();
});
