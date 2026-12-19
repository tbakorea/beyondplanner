const {test,expect} = require('@playwright/test');

test('memo grid opens one editor and returns to the filtered scroll position', async ({page,request},info)=>{
  await request.post('/qa/reset');
  await page.addInitScript(()=>localStorage.setItem('beyondWorkAuthSession.v1',JSON.stringify({
    email:'qa@example.test',provider:'supabase',accessToken:'fixture',tier:'ceo',expiresAt:4102444800
  })));
  await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
  await page.goto('/dashboard/index.html');
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  await page.evaluate(()=>{
    const titles=['공간 디자인 회의','다음 주 주요 일정','신규 프로젝트 구상','현장 방문 기록','브랜드 방향 정리','아침 독서 노트'];
    const notes=['공간의 첫인상은 빛과 재료에서 시작한다.','월요일 오전에 팀별 제안 검토하기.','초기 비용과 운영 범위를 먼저 정리한다.','샘플 비교 후 마감재 색상을 결정한다.','간결한 문장과 여백으로 핵심을 전달한다.','중요한 일을 위한 시간을 먼저 확보하자.'];
    const d=todayInPlanner();
    for(let i=0;i<48;i++){
      const day=ensureDay(iso(d));
      day.memoTitle=titles[i%6];
      day.memo=notes[i%6]+'\n\n기록 '+(i+1);
      d.setDate(d.getDate()-1);
    }
    showView('memos');
  });
  const cards=page.locator('#memoList [data-memo-key]');
  const list=page.locator('#memoList'),editor=page.locator('#memoDetail [data-memo-detail-field="memo"]');
  const back=page.locator('#memoBackButton'),search=page.locator('#memoSearchInput');
  await expect(cards).toHaveCount(48);
  await expect(back).toBeHidden();
  expect(await list.evaluate(n=>n.scrollWidth<=n.clientWidth+1)).toBeTruthy();
  await page.screenshot({path:info.outputPath('memo-grid.png')});
  await cards.first().click();
  await expect(list).toBeHidden();
  await expect(editor).toBeVisible();
  expect((await editor.boundingBox()).width).toBeGreaterThan(page.viewportSize().width*0.65);
  await page.screenshot({path:info.outputPath('memo-editor.png')});
  await editor.fill('검토 완료 · 다음 단계 준비');
  await back.click();
  await expect(cards.first()).toContainText('검토 완료');
  await expect.poll(async()=>JSON.stringify((await(await request.get('/qa/snapshot')).json()).state.days)).toContain('검토 완료');
  await search.fill('기록');
  await cards.last().scrollIntoViewIfNeeded();
  const offset=await list.evaluate(n=>n.scrollTop);
  expect(offset).toBeGreaterThan(0);
  await cards.last().click();
  await expect(editor).toHaveJSProperty('readOnly',true);
  await back.click();
  await expect(search).toHaveValue('기록');
  await expect.poll(()=>list.evaluate(n=>n.scrollTop)).toBeCloseTo(offset,0);
  await search.fill('없는검색어');
  await expect(back).toBeHidden();
  await list.getByText('검색 지우기').click();
  await expect(cards).toHaveCount(48);
});

test('memo sharing previews only selected text and never sends on cancel or fallback', async ({page,request},info)=>{
  await request.post('/qa/reset');
  await page.addInitScript(()=>{
    localStorage.setItem('beyondWorkAuthSession.v1',JSON.stringify({
      email:'qa@example.test',provider:'supabase',accessToken:'fixture',tier:'ceo',expiresAt:4102444800
    }));
    window.copies=[];
    window.shares=[];
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>window.copies.push(text)}});
    Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{
      if (!window.allowShare) throw new DOMException('cancel','AbortError');
      window.shares.push(data);
    }});
  });
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto('/dashboard/index.html');
  await expect(page.locator('#bootScreen')).toHaveCount(0);
  await page.evaluate(()=>{
    Object.assign(ensureDay(iso(todayInPlanner())),{
      memoTitle:'현장 미팅',memo:'금요일 오후 두 시에 현장에서 만나요.',record:'자료 준비',wins:'개인 기록'
    });
    showView('memos');
  });
  await page.locator('#memoList [data-memo-key]').first().click();
  const open=page.locator('#memoShareButton'), draft=page.locator('#memoShareText');
  const send=page.locator('#memoShareSend');
  await open.click();
  await expect(draft).toHaveValue(/^현장 미팅\n.*\n\n금요일 오후 두 시에 현장에서 만나요\.$/);
  await expect(send).toBeInViewport({ratio:0.99});
  await page.screenshot({path:info.outputPath('memo-share.png')});
  await page.getByRole('button',{name:'+ Daily Note'}).click();
  await expect(draft).toHaveValue(/자료 준비$/);
  await draft.fill('금요일 두 시에 만나요.');
  await send.click();
  await expect(page.locator('#memoShareStatus')).toContainText('취소');
  expect(await page.evaluate(()=>[window.shares,window.copies])).toEqual([[],[]]);
  await page.evaluate(()=>{window.allowShare=true;});
  await send.click();
  await expect(draft).toBeHidden();
  expect(await page.evaluate(()=>window.shares)).toEqual([{text:'금요일 두 시에 만나요.'}]);
  await page.evaluate(()=>Object.defineProperty(navigator,'share',{value:undefined}));
  await open.click();
  await expect(send).toBeDisabled();
  await expect(draft).toHaveValue(/금요일 오후 두 시에 현장에서 만나요\.$/);
  await page.locator('#memoShareCopy').click();
  expect(await page.evaluate(()=>window.copies)).toEqual([await draft.inputValue()]);
  await page.locator('#memoShareClose').click();
  await expect(page.locator('#memoDetail [data-memo-detail-field="wins"]')).toHaveValue('개인 기록');
});
