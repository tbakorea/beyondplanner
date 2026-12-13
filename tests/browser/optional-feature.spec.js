const { test, expect } = require('@playwright/test');
const fs = require('node:fs/promises');
const session = { email:'optional-qa@example.test', provider:'supabase', accessToken:'isolated-fixture-only', tier:'ceo', expiresAt:4102444800 };

async function open(context, page) {
  await context.addInitScript(({ session, mode }) => {
    localStorage.setItem('beyondWorkAuthSession.v1', JSON.stringify(session));
    if (mode) localStorage.setItem('beyondWorkMode', mode);
  }, { session, mode:test.info().project.metadata.plannerMode });
  await context.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await page.goto('/dashboard/index.html');
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(page.locator('#topSaveStatus')).toHaveAttribute('data-save-state', 'saved');
}

async function exportButton(page) {
  await page.evaluate(() => { showView('foundation'); renderAll(); });
  await page.locator('#settingsDataTools').evaluate(n => { n.open = true; });
  return page.locator('#settingsExportButton');
}

test.beforeEach(async ({ request }) => {
  await request.post('/qa/reset');
  const snapshot = await (await request.get('/qa/snapshot')).json();
  snapshot.state.foundation = { mission:'', values:[''], roles:[], renewal:'' };
  snapshot.state.year = { goals:[], future:[] };
  await request.post('/api/state', { data:{state:snapshot.state, baseUpdatedAt:snapshot.updatedAt} });
});

test('Today does not load export code; concurrent requests use one module and the latest saved input', async ({ context, page, request }, info) => {
  const requests = [];
  page.on('request', r => { if (r.url().includes('/features/workbook.js')) requests.push(r.url()); });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await open(context, page);
  expect(requests).toHaveLength(0);
  await page.screenshot({ path:info.outputPath('split-styles-today.png') });
  let release;
  const held = new Promise(resolve => { release = resolve; });
  await page.route('**/features/workbook.js?*', async route => { await held; await route.continue(); });
  const files = page.evaluate(() => Promise.all([createPlannerWorkbookFile(), createPlannerWorkbookFile()]));
  await expect.poll(() => requests.length).toBe(1);
  const text = '내보내기 대기 중 최신 업무 <검토> & 확인';
  await page.locator('#taskBoard .task-text-input').first().fill(text);
  await expect(page.locator('#topSaveStatus')).toHaveAttribute('data-save-state', 'saved');
  const snapshot = await (await request.get('/qa/snapshot')).json();
  release();
  const exported = await files;
  expect(requests).toHaveLength(1);
  for (const file of exported) {
    expect(file.contentType).toBe('application/vnd.ms-excel');
    expect(file.filename).toMatch(/\.xls$/);
    expect(file.content).toContain('&lt;검토&gt; &amp; 확인');
    const restored = await page.evaluate(content => parsePlannerImportPayload(content), file.content);
    expect(restored.state.days).toEqual(snapshot.state.days);
    expect(restored.state.days[Object.keys(snapshot.state.days).sort().at(-1)].tasks.A[0].text).toBe(text);
  }
  const button = await exportButton(page);
  const downloadReady = page.waitForEvent('download');
  await button.click();
  const download = await downloadReady;
  expect(await download.failure()).toBeNull();
  const content = await fs.readFile(await download.path(), 'utf8');
  expect(content).toContain('BEYOND_WORK_BACKUP_JSON');
  expect(content).toContain('&lt;검토&gt;');
  expect(requests).toHaveLength(1);
  expect(errors).toEqual([]);
});

for (const failure of ['network', 'missing registration', 'timeout']) {
  test(`an optional ${failure} failure leaves Today usable and retries on the next export`, async ({ context, page, request }) => {
    await open(context, page);
    const before = await (await request.get('/qa/snapshot')).json();
    let attempts = 0;
    let release = () => {};
    await page.route('**/features/workbook.js?*', async route => {
      attempts++;
      if (attempts > 1) return route.continue();
      if (failure === 'network') return route.abort('failed');
      if (failure === 'timeout') {
        await new Promise(resolve => { release = resolve; });
        return route.abort('failed');
      }
      return route.fulfill({ contentType:'application/javascript', body:'// Missing implementation' });
    });
    const button = await exportButton(page);
    const notice = page.waitForEvent('dialog', { timeout:15000 });
    page.once('dialog', dialog => dialog.accept());
    await button.click();
    try {
      expect((await notice).message()).toContain('다시 시도');
    } finally { release(); }
    const unchanged = await (await request.get('/qa/snapshot')).json();
    expect(unchanged.state.days).toEqual(before.state.days);
    await page.evaluate(() => { showView('day'); renderAll(); });
    const row = page.locator('#taskBoard .task-row').filter({ has:page.locator('input[value="QA 업무 01"]') });
    await row.locator('.task-cycle').click();
    await expect(row).toHaveClass(/marker-check/);
    await expect(page.locator('#topSaveStatus')).toHaveAttribute('data-save-state', 'saved');
    const again = await exportButton(page);
    const downloadReady = page.waitForEvent('download');
    await again.click();
    const download = await downloadReady;
    expect(await download.failure()).toBeNull();
    expect(attempts).toBe(2);
    const restored = await page.evaluate(content => parsePlannerImportPayload(content), await fs.readFile(await download.path(), 'utf8'));
    const snapshot = await (await request.get('/qa/snapshot')).json();
    expect(restored.state.days).toEqual(snapshot.state.days);
  });
}

test('email backup awaits the module, records success and preserves preferences edited during the request', async ({ context, page, request }) => {
  await open(context, page);
  let attempts = 0;
  await page.route('**/features/workbook.js?*', route => ++attempts === 1 ? route.abort('failed') : route.continue());
  const sent = [];
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  await page.route('**/api/email-backup', async route => {
    sent.push(route.request().postDataJSON());
    await pending;
    await route.fulfill({ json:{ ok:true } }); // Isolated sink; no email is sent.
  });
  const before = await page.evaluate(() => state.appSettings.sections.backup.email.lastSentAt);
  const failed = await page.evaluate(() => sendBackupEmailNow({ silent:true, recipient:'fixture@example.test' }));
  expect(failed).toBe(false);
  expect(sent).toHaveLength(0);
  expect(await page.evaluate(() => state.appSettings.sections.backup.email.lastSentAt)).toBe(before);
  await exportButton(page);
  await page.evaluate(() => setSettingsTab('app'));
  const success = page.evaluate(() => sendBackupEmailNow({ silent:true, recipient:'fixture@example.test' }));
  try {
    await expect.poll(() => sent.length).toBe(1);
    await page.locator('#backupEmailRecipient').fill('updated@example.test');
    await page.locator('#backupEmailRecipient').dispatchEvent('change');
    await expect(page.locator('#topSaveStatus')).toHaveAttribute('data-save-state', 'saved');
  } finally { release(); }
  expect(await success).toBe(true);
  expect(sent).toHaveLength(1);
  expect(sent[0].contentType).toBe('application/vnd.ms-excel');
  expect(sent[0].content).toContain('BEYOND_WORK_BACKUP_JSON');
  expect(await page.evaluate(() => Boolean(state.appSettings.sections.backup.email.lastSentAt))).toBe(true);
  await expect(page.locator('#topSaveStatus')).toHaveAttribute('data-save-state', 'saved');
  const snapshot = await (await request.get('/qa/snapshot')).json();
  expect(snapshot.state.appSettings.sections.backup.email.recipient).toBe('updated@example.test');
  expect(snapshot.state.appSettings.sections.backup.email.lastSentAt).toBeTruthy();
});

test('an older HTML shell without the feature manifest can still export its records', async ({ context, page, request }) => {
  await open(context, page);
  await page.locator('#plannerFeatureAssets').evaluate(n => n.remove());
  const file = await page.evaluate(() => createPlannerWorkbookFile());
  const restored = await page.evaluate(content => parsePlannerImportPayload(content), file.content);
  const current = await page.evaluate(() => JSON.parse(JSON.stringify(state)));
  expect(restored.state).toEqual(current);
  const snapshot = await (await request.get('/qa/snapshot')).json();
  const key = Object.keys(snapshot.state.days).sort().at(-1);
  expect(restored.state.days[key].tasks.A.filter(t => t.text).map(t => ({id:t.id, text:t.text, done:t.done})))
    .toEqual(snapshot.state.days[key].tasks.A.map(t => ({id:t.id, text:t.text, done:t.done})));
});
