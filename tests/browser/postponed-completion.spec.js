const {test,expect}=require('@playwright/test');
const tasks=day=>Object.values(day?.tasks||{}).flat();

test('completing today removes its postponed future occurrence through save and restart',async({context,page,request},info)=>{
  await request.post('/qa/reset');
  const initial=await(await request.get('/qa/snapshot')).json();
  const today=Object.keys(initial.state.days).sort().at(-1);
  const date=new Date(today+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+3);
  const future=date.toISOString().slice(0,10);
  initial.state.days[future]={tasks:{A:[{id:'qa-independent-future',text:'QA 별도 업무',status:'미완료',done:false}],B:[],C:[]},appointments:{'19:00':'QA 별도 회의'}};
  await request.post('/api/state',{data:{state:initial.state,baseUpdatedAt:initial.updatedAt}});
  await context.addInitScript(mode=>{
    localStorage.setItem('beyondWorkAuthSession.v1',JSON.stringify({email:'browser-qa@example.test',provider:'supabase',accessToken:'isolated-fixture-only',tier:'ceo',expiresAt:4102444800}));
    if(mode)localStorage.setItem('beyondWorkMode',mode);
  },info.project.metadata.plannerMode);
  await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto('/dashboard/index.html');
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(page.locator('#topSaveStatus')).toHaveAttribute('data-save-state','saved');
  const row=page.locator('#taskBoard .task-row').filter({has:page.locator('input[value="QA 업무 01"]')});
  await row.locator('.priority-select').selectOption('연기');
  await row.locator('.postpone-date-button').click();
  const label=await page.evaluate(key=>formatDate(parseDate(key)),future);
  await page.locator(`.daily-calendar-day[aria-label^="${label}"]`).click();
  let postponedId;
  await expect.poll(async()=>{
    const saved=await(await request.get('/qa/snapshot')).json();
    const origin=tasks(saved.state.days[today]).find(t=>t.text==='QA 업무 01');
    postponedId=origin?.postponeId;
    return tasks(saved.state.days[future]).filter(t=>postponedId&&t.postponedFrom===postponedId).length;
  }).toBe(1);
  await row.locator('.task-cycle').click();
  await expect(row).toHaveClass(/marker-check/);
  await expect.poll(async()=>{
    const saved=await(await request.get('/qa/snapshot')).json();
    return {done:tasks(saved.state.days[today]).find(t=>t.text==='QA 업무 01')?.done,future:tasks(saved.state.days[future]).filter(t=>t.postponedFrom===postponedId).length};
  }).toEqual({done:true,future:0});
  await page.reload();await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(row).toHaveClass(/marker-check/);
  await page.evaluate(key=>{selectedDate=parseDate(key);renderAll();},future);
  await expect(page.locator('#taskBoard input[value="QA 업무 01"]')).toHaveCount(0);
  await expect(page.locator('#taskBoard input[value="QA 별도 업무"]')).toHaveCount(1);
  const saved=await(await request.get('/qa/snapshot')).json();
  expect(saved.state.days[future].appointments['19:00']).toBe('QA 별도 회의');
  expect(tasks(saved.state.days[future]).some(t=>t.postponedFrom===postponedId)).toBe(false);
});
