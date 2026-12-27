const {test,expect,webkit}=require('@playwright/test');
const session={email:'release-qa@example.test',provider:'supabase',accessToken:'isolated-fixture-only',tier:'ceo',expiresAt:4102444800};
async function open(context,page){
  await context.addInitScript(value=>localStorage.setItem('beyondWorkAuthSession.v1',JSON.stringify(value)),session);
  await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
  await page.goto(new URL('/dashboard/index.html',test.info().project.use.baseURL).href);
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('QA 업무 01');
}
async function visibility(page,hidden){
  await page.evaluate(hidden=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:hidden});
    document.dispatchEvent(new Event('visibilitychange'));
    if(hidden)plannerHiddenAt=Date.now()-3600000;
  },hidden);
}
async function edit(page,index,text){
  const field=page.locator('#taskBoard .task-text-input').nth(index);
  await field.fill(text);await field.press('Enter');
  await expect(field).not.toBeFocused();
  // Conflict merging protects the recent 6s typing window, as in the resume suite.
  await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved',{timeout:20000});
}

test('Chrome desktop and WebKit phone/tablet retain IDs, completion and a sleeping pending edit together',async({browserName,context,page,request},info)=>{
  test.skip(info.project.name!=='desktop'||browserName!=='chromium','Mixed-engine final acceptance runs once in the desktop job');
  test.setTimeout(90000);
  await request.post('/qa/reset');
  // The local Chromium project can select Chrome; do not pass that channel to WebKit.
  const safari=await webkit.launch({channel:undefined});
  const phone=await safari.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,timezoneId:'Asia/Seoul'});
  const tablet=await safari.newContext({viewport:{width:768,height:1024},isMobile:true,hasTouch:true,timezoneId:'Asia/Seoul'});
  const errors=[];
  let tabletOffline=true;
  try{
    const mobile=await phone.newPage(),pad=await tablet.newPage();
    for(const view of [page,mobile,pad])view.on('pageerror',error=>errors.push(error.message));
    await open(context,page);await open(phone,mobile);await open(tablet,pad);
    await tablet.route('**/api/state*',route=>tabletOffline&&route.request().method()==='POST'?route.abort():route.continue());
    await pad.locator('#taskBoard .task-text-input').nth(2).fill('QA 태블릿 미저장 현장 검토');
    await pad.locator('#taskBoard .task-text-input').first().fill('QA 태블릿 오래된 충돌');
    await pad.locator('#taskBoard .task-text-input').first().press('Enter');
    await expect(pad.locator('#headerSaveClock')).not.toHaveAttribute('data-save-state','saved');
    await visibility(pad,true);
    await edit(page,0,'QA 데스크톱 최신 결정');
    await edit(mobile,1,'QA 휴대폰 완료 업무');
    await mobile.locator('#taskBoard .task-row').nth(1).locator('.task-cycle').click();
    await expect(mobile.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
    tabletOffline=false;
    await visibility(pad,false);
    const expected=[
      {id:'qa-1',text:'QA 데스크톱 최신 결정',done:false},
      {id:'qa-2',text:'QA 휴대폰 완료 업무',done:true},
      {id:'qa-3',text:'QA 태블릿 미저장 현장 검토',done:false},
    ];
    const stored=async()=>{
      const {state}=await(await request.get('/qa/snapshot')).json();
      const key=Object.keys(state.days).sort().at(-1);
      return Object.values(state.days[key].tasks).flat().filter(task=>expected.some(e=>e.id===task.id))
        .map(({id,text,done})=>({id,text,done})).sort((a,b)=>a.id.localeCompare(b.id));
    };
    await expect.poll(stored,{timeout:20000}).toEqual(expected);
    await expect(pad.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
    expect(await pad.evaluate(()=>JSON.parse(localStorage.getItem(plannerStorageKey()+'.suspendedRecovery'))
      .state.days[iso(selectedDate)].tasks.A[0].text)).toBe('QA 태블릿 오래된 충돌');
    for(const [label,view] of [['desktop',page],['phone',mobile],['tablet',pad]]){
      await view.reload();await expect(view.locator('#bootScreen')).toHaveCount(0);
      await expect.poll(()=>view.locator('#taskBoard .task-text-input').evaluateAll(fields=>fields.map(f=>f.value)))
        .toEqual(expect.arrayContaining(expected.map(task=>task.text)));
      await expect(view.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
      await view.screenshot({path:info.outputPath(`acceptance-${label}.png`)});
      expect(await stored()).toEqual(expected);
    }
    expect(errors).toEqual([]);
  }finally{await phone.close();await tablet.close();await safari.close();}
});
