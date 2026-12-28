const { test, expect } = require('@playwright/test');
const session = { email:'browser-qa@example.test', provider:'supabase', accessToken:'isolated-fixture-only', tier:'ceo', expiresAt:4102444800 };
const title = '문화센터장님 이임식';
const rowSelector = '#appointmentList [data-appointment-slot="11:00"]';

test.beforeEach(async ({ request, context }, info) => {
  await request.post('/qa/reset');
  await request.post('/qa/free-offline', { data:{offline:false} });
  await request.post('/qa/free-worker', { data:{version:''} });
  if (info.project.metadata.plannerMode) await context.addInitScript(mode =>
    localStorage.setItem('beyondWorkMode', mode), info.project.metadata.plannerMode);
});

async function open(context, page, request, free) {
  await context.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  if (!free) {
    const snapshot = await (await request.get('/qa/snapshot')).json();
    const day = snapshot.state.days[Object.keys(snapshot.state.days).sort().at(-1)];
    Object.assign(day, { scheduleUnit:'60', appointments:{'10:00':'문화센터장님 마중', '11:00':title}, appointmentMerges:{'11:00':3} });
    await request.post('/api/state', { data:{state:snapshot.state, baseUpdatedAt:snapshot.updatedAt} });
    await context.addInitScript(s => localStorage.setItem('beyondWorkAuthSession.v1', JSON.stringify(s)), session);
  }
  await page.goto(free ? '/free/' : '/dashboard/index.html');
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  if (free) {
    await page.evaluate(async text => {
      const day = ensureDay();
      Object.assign(day, {scheduleUnit:'60', appointments:{'10:00':'문화센터장님 마중', '11:00':text}, appointmentMerges:{'11:00':3}});
      await saveState(); renderDay({forceLists:true});
    }, title);
    await page.locator('#freeLearningCard [data-learn-action=dismiss]').click();
  }
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state', 'saved');
  await expect(page.locator(rowSelector)).toHaveAttribute('data-appointment-span', '3');
}

async function checkReadable(page, fullTitle = title) {
  const row = page.locator(rowSelector), field = row.locator('textarea');
  await row.scrollIntoViewIfNeeded();
  await expect(field).toHaveValue(fullTitle);
  await expect.poll(() => field.evaluate(el => el.clientHeight)).toBeGreaterThan(20);
  const metrics = await field.evaluate(el => {
    const style = getComputedStyle(el), row = el.parentElement;
    const normal = document.querySelector('#appointmentList .appointment-row:not(.is-merged) input');
    const time = row.querySelector('.appointment-time').getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return { size:parseFloat(style.fontSize), normalSize:parseFloat(getComputedStyle(normal).fontSize),
      lineHeight:parseFloat(style.lineHeight), height:el.clientHeight, scrollHeight:el.scrollHeight,
      fitsWidth:el.scrollWidth <= el.clientWidth + 1, left:box.left, right:box.right, timeRight:time.right,
      controls:[...row.querySelectorAll('.split-appointment, .appointment-delete')].filter(b=>getComputedStyle(b).display!=='none')
        .map(b=>b.getBoundingClientRect().left) };
  });
  expect(metrics.size).toBeLessThanOrEqual(metrics.normalSize * 1.15);
  expect(metrics.size).toBeLessThanOrEqual(18);
  expect(metrics.fitsWidth).toBe(true);
  expect(metrics.left).toBeGreaterThanOrEqual(metrics.timeRight - 1);
  for (const controlLeft of metrics.controls) expect(metrics.right).toBeLessThanOrEqual(controlLeft + 1);
  // This title must be fully visible, rather than replaced with an ellipsis.
  expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.height + 1);
  return metrics;
}

for (const free of [false, true]) {
  test(`${free ? 'Free' : 'Paid'} merged title wraps, keeps its time footprint and survives editing/reload`, async ({context,page,request}, info) => {
    const errors=[]; page.on('pageerror', error => errors.push(error.message));
    await open(context,page,request,free);
    const phone = page.viewportSize().width <= 640;
    const compact = await checkReadable(page);
    if (page.viewportSize().width === 390) expect(compact.height).toBeGreaterThan(compact.lineHeight * 1.5);
    await page.screenshot({path:info.outputPath(`${free?'free':'paid'}-merged-compact.png`)});
    if (phone) {
      await page.locator('[data-mobile-focus-open="schedule"]').click();
      await expect(page.locator('.day-main-panel')).toHaveClass(/is-focus-schedule/);
      await checkReadable(page);
      await page.screenshot({path:info.outputPath(`${free?'free':'paid'}-merged-expanded.png`)});
      const size = page.viewportSize();
      await page.setViewportSize({...size, width:size.width === 390 ? 430 : 390});
      await checkReadable(page);
      await page.setViewportSize(size);
      await checkReadable(page);
    }
    const field = page.locator(rowSelector).locator('textarea');
    const edited = '문화센터장님 이임식 · 행사장 안내 & 참석자 확인';
    await field.fill(edited);
    await field.dispatchEvent('keydown', {key:'Enter', isComposing:true, keyCode:229});
    await expect(field).toBeFocused();
    await field.press('Enter');
    await expect(field).not.toBeFocused();
    await expect(field).toHaveValue(edited);
    await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
    if (!free) {
      await expect.poll(async () => {
        const {state} = await (await request.get('/qa/snapshot')).json();
        return state.days[Object.keys(state.days).sort().at(-1)].appointments['11:00'];
      }).toBe(edited);
    }
    if (free) {
      await expect(page.locator('html')).toHaveAttribute('data-offline-ready','true');
      await request.post('/qa/free-offline',{data:{offline:true}});
    }
    try {
      await page.reload(); await expect(page.locator('#bootScreen')).toHaveCount(0);
    } finally {
      if (free) await request.post('/qa/free-offline',{data:{offline:false}});
    }
    await expect(page.locator(rowSelector).locator('textarea')).toHaveValue(edited);
    if (phone) await page.locator('[data-mobile-focus-open="schedule"]').click();
    const row = page.locator(rowSelector);
    await row.scrollIntoViewIfNeeded();
    const footprint = await row.evaluate(el => ({top:el.offsetTop, bottom:el.offsetTop+el.offsetHeight}));
    await row.locator('.split-appointment').click();
    await expect(row).toHaveAttribute('data-appointment-span','1');
    const restored = await page.locator('#appointmentList [data-appointment-slot="13:00"]').evaluate(el => el.offsetTop+el.offsetHeight);
    expect(Math.abs(restored-footprint.bottom)).toBeLessThanOrEqual(1);
    await expect(row.locator('input')).toHaveValue(edited);
    await row.locator('.appointment-merge-button').click();
    await expect(row).toHaveAttribute('data-appointment-span','2');
    await row.locator('.appointment-merge-button').click();
    await expect(row).toHaveAttribute('data-appointment-span','3');
    expect(await row.evaluate(el=>el.offsetHeight)).toBe(footprint.bottom-footprint.top);
    await expect(row.locator('textarea')).toHaveValue(edited);
    await row.locator('textarea').fill('긴한글일정'.repeat(80));
    await expect.poll(()=>row.locator('textarea').evaluate(el=>el.scrollHeight>el.clientHeight)).toBe(true);
    expect(await row.evaluate(el=>el.offsetHeight)).toBe(footprint.bottom-footprint.top);
    expect(await row.locator('textarea').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
    const mergedField = row.locator('textarea');
    await mergedField.fill(edited); await mergedField.press('Enter');
    // Cancelling a blank-field deletion restores the exact text and its layout.
    await mergedField.fill('');
    page.once('dialog',dialog=>dialog.dismiss());
    await mergedField.press('Enter');
    await expect(mergedField).toHaveValue(edited);
    await expect.poll(()=>mergedField.evaluate(el=>el.clientHeight)).toBeGreaterThan(20);
    page.once('dialog',dialog=>dialog.accept());
    await row.locator('.appointment-delete').click();
    await expect(row).toHaveAttribute('data-appointment-span','1');
    await expect(row.locator('input')).toHaveValue('');
    await page.locator('#undoNotice .undo-notice-action').click();
    await expect(row).toHaveAttribute('data-appointment-span','3');
    await expect(row.locator('textarea')).toHaveValue(edited);
    expect(errors).toEqual([]);
  });
}
