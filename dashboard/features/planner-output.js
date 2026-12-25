/* User-triggered only. Private reports live in memory; no report ledger or public files. */
(() => {
  'use strict';
  if(typeof registerPlannerFeature!=='function')return;
  let dialog,M,P,owner='',report=null,pages=[],pageIndex=0,stamp=null,timer,observer,generation=0,busy=null;
  const free=typeof document!=='undefined'&&Boolean(document.documentElement?.dataset?.freeBuild);
  const q=s=>dialog.querySelector(s);
  const account=()=>free?'local:'+window.FreeDeviceStore?.writer:(getAuthSession()?.email||'')+'|'+(getAuthSession()?.accessToken||'');
  const blocked=()=>isLocked||isPrivacyBlind||(!free&&!getAuthSession()?.accessToken);
  const say=text=>{q('[data-output-status]').textContent=text;};
  const edition=free?'free':'paid';
  const printWindows=new Set();
  function revokePrint(){for(const win of printWindows){try{win.close();}catch{}}printWindows.clear();}
  function clear(message=''){
    generation++;busy=null;report=null;pages=[];stamp=null;pageIndex=0;revokePrint();
    if(!dialog)return;q('[data-output-preview]').replaceChildren();q('[data-output-note]').replaceChildren();q('[data-output-confirm]').checked=false;q('[data-output-share-enable]').checked=false;
    stage(1);if(message)say(message);
  }
  function guard(){
    if(blocked()||account()!==owner)throw Error('계정 또는 잠금 상태가 변경되었습니다. 다시 열어주세요.');
    if(free){if(!window.FreeDeviceStore?.ready||window.FreeDeviceStore.error)throw Error('기기 기록을 확인할 수 없습니다. 원본을 보존하고 백업을 확인하세요.');}
    else if(!initialServerHydrationFinished)throw Error('로그인과 현재 DB 연결을 먼저 확인해주세요.');
  }
  function settled(){
    guard();
    if(free){if(window.FreeDeviceStore.pending||saveStatus.saving)throw Error('작성 중인 내용의 기기 저장을 먼저 확인해주세요.');}
    else if(hasPendingPlannerSave()||plannerSaveInFlight)throw Error('작성 중인 내용의 DB 저장을 먼저 확인해주세요.');
  }
  function scope(c){return{start:c.start,end:c.end,sections:c.sections,sensitive:c.sensitive,personalConsent:c.personalConsent,blank:c.blank,timeStart:c.timeStart,timeEnd:c.timeEnd};}
  async function source(c){
    if(!dialog?.open)throw Error('출력 화면이 닫혔습니다.');
    settled();const original=account();
    if(free){
      const store=window.FreeDeviceStore;
      return{source:c.blank?{}:(store.current?.state||state),updatedAt:String(store.current?.revision||'')+':'+String(store.sequence),scope:scope(c),authority:'own-local-device'};
    }
    await ensureFreshAuthSession();
    if(account()!==original)throw Error('로그인 세션이 갱신되었습니다. 다시 미리보기를 열어주세요.');
    guard();
    const response=await fetchWithTimeout('/api/planner_output',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+getAuthSession().accessToken},body:JSON.stringify(scope(c))},20000);
    const payload=await response.json().catch(()=>({}));guard();if(!dialog.open||account()!==original)throw Error('출력 계정 또는 화면이 변경되었습니다.');
    if(!response.ok)throw Error(payload.error||'현재 출력 권한과 원본을 확인할 수 없습니다.');
    if(payload.authority!=='own-approved-account'||!payload.source||JSON.stringify(payload.scope)!==JSON.stringify(scope(c)))throw Error('본인 출력 범위 응답을 확인할 수 없습니다.');
    return payload;
  }
  function config(){
    return M.config({template:q('[name=template]').value,start:q('[name=start]').value,end:q('[name=end]').value,
      sections:Array.from(dialog.querySelectorAll('[name=section]:checked')).map(n=>n.value),sensitive:Array.from(dialog.querySelectorAll('[name=sensitive]:checked')).map(n=>n.value),
      personalConsent:q('[name=personalConsent]').checked,blank:q('[name=blank]').checked,detail:q('[name=detail]').value,
      landscape:q('[name=paper]').value==='landscape',mono:q('[name=tone]').value==='mono',title:q('[name=title]').value,
      extra:q('[name=extra]').value.split(',').map(v=>v.trim()).filter(Boolean),lines:q('[name=lines]').value,timeStart:q('[name=timeStart]').value,timeEnd:q('[name=timeEnd]').value});
  }
  function stage(n){
    for(const node of dialog.querySelectorAll('[data-output-stage]'))node.hidden=Number(node.dataset.outputStage)!==n;
    q('[data-output-steps]').textContent=['1. 기간·양식 선택','2. 미리보기·범위 확인','3. 저장·인쇄·직접 공유'][n-1];
    q('[data-output-viewer]').hidden=n===1;
    dialog.scrollTop=0;
  }
  function currentPreview(){
    if(!report)return;
    q('[data-output-preview]').innerHTML=P.svg(pages[pageIndex]);
    q('[data-output-page-number]').textContent=(pageIndex+1)+' / '+pages.length+' 페이지';
    q('[data-output-page-prev]').disabled=pageIndex===0;q('[data-output-page-next]').disabled=pageIndex===pages.length-1;
    q('[data-output-preview]').classList.toggle('actual-size',q('[data-output-zoom]').checked);
  }
  async function preview(){
    if(busy)return;const token=++generation,operation={token};busy=operation;
    say('현재 권한과 원본 범위를 확인하고 있습니다…');
    try{
      const c=config(),payload=await source(c);if(token!==generation)return;guard();
      report=M.build(payload.source,c,{edition,revision:payload.updatedAt});
      const canvas=document.createElement('canvas'),context=canvas.getContext('2d');
      pages=P.layout(report,(s,size)=>{context.font=`${size}px ${P.family}`;return context.measureText(s).width;});
      stamp={revision:payload.updatedAt,mutation:plannerMutationSeq,owner:account(),scope:JSON.stringify(scope(c)),signature:JSON.stringify([report.rows,report.excluded,report.storedDays])};pageIndex=0;
      q('[data-output-note]').replaceChildren(...report.notes.map(v=>{const p=document.createElement('p');p.textContent=v;return p;}));
      q('[data-output-summary]').textContent=report.status+' · 선택 '+report.rows.length+'행 · '+pages.length+'페이지 · '+(report.private?'본인용 / 공유 금지':'공유는 기본 꺼짐');
      q('[data-output-excel]').hidden=c.blank||c.detail!=='detail'||!report.rows.length;
      const excelOption=q('[data-output-share-type] option[value=excel]');excelOption.disabled=q('[data-output-excel]').hidden;excelOption.hidden=excelOption.disabled;if(excelOption.disabled)q('[data-output-share-type]').value='png';
      q('[data-output-share-enable]').disabled=report.private;q('[data-output-share-enable]').checked=false;
      currentPreview();stage(2);say('미리보기에서 범위와 민감 내용 포함 여부를 확인해주세요.');
    }catch(error){if(token===generation){clear();say(error.message||'출력을 준비하지 못했습니다. 원본은 변경하지 않았습니다.');}}
    finally{if(busy===operation)busy=null;}
  }
  async function recheck(){
    guard();if(!dialog.open||!report||!stamp||stamp.owner!==account()||stamp.mutation!==plannerMutationSeq)throw Error('기록이 바뀌었습니다. 다시 미리보기를 만들어주세요.');
    const current=report,token=generation,payload=await source(report.config);
    if(token!==generation||current!==report||payload.updatedAt!==stamp?.revision||stamp?.owner!==account()||stamp?.mutation!==plannerMutationSeq)throw Error('권한 또는 원본이 변경되었습니다. 다시 미리보기를 확인해주세요.');
    const checked=M.build(payload.source,current.config,{edition});
    if(JSON.stringify([checked.rows,checked.excluded,checked.storedDays])!==stamp.signature)throw Error('원본 범위가 변경되었습니다. 다시 미리보기를 확인해주세요.');
    guard();return current;
  }
  function filename(ext){return`beyond-planner-${report.config.template}-${report.config.start}-${pageIndex+1}.${ext}`;}
  async function imageFile(type){
    const url=URL.createObjectURL(new Blob([P.svg(pages[pageIndex])],{type:'image/svg+xml;charset=utf-8'}));
    try{
      const image=new Image();await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('그림을 만들지 못했습니다. 인쇄/PDF 저장을 사용해주세요.'));image.src=url;});
      const canvas=document.createElement('canvas');canvas.width=pages[pageIndex].w*2;canvas.height=pages[pageIndex].h*2;
      const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,type,type==='image/jpeg'?.95:undefined));
      if(!blob)throw Error('그림 저장이 지원되지 않습니다. 인쇄/PDF 저장을 사용해주세요.');
      return new File([blob],filename(type==='image/jpeg'?'jpg':'png'),{type});
    }finally{URL.revokeObjectURL(url);}
  }
  function save(file){
    const url=URL.createObjectURL(file),link=document.createElement('a');link.href=url;link.download=file.name;link.rel='noopener';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function fileAction(kind,share=false){
    if(busy)return;
    if(!q('[data-output-confirm]').checked){say('먼저 출력 범위 확인을 체크해주세요.');return;}
    if(share&&(!q('[data-output-share-enable]').checked||report?.private)){say('공유는 직접 켜야 하며 민감 항목은 본인 저장만 가능합니다.');return;}
    const token=generation,operation={token};busy=operation;say('저장 직전 접근 권한과 현재 원본을 재확인합니다…');
    try{
      await recheck();
      const file=kind==='excel'?new File([M.spreadsheet(report)],filename('xml'),{type:'application/vnd.ms-excel'}):await imageFile(kind==='jpeg'?'image/jpeg':'image/png');
      await recheck();
      if(share){
        if(typeof navigator.share!=='function'||typeof navigator.canShare!=='function'||!navigator.canShare({files:[file]})){say('이 브라우저는 파일 공유를 지원하지 않습니다. 파일을 저장한 뒤 원하는 앱에 직접 첨부하세요.');return;}
        try{await navigator.share({files:[file],title:'플래너 출력'});if(dialog.open)say('공유창을 닫았습니다. 실제 발송은 선택한 앱에서 확인하세요.');}
        catch(error){if(dialog.open)say(error?.name==='AbortError'?'공유를 취소했습니다. 자동 발송하지 않았습니다.':'파일 공유를 열지 못했습니다. 저장 후 원하는 앱에 직접 첨부하세요.');}
      }else{save(file);say('파일 저장 요청을 전달했습니다. 다운로드 또는 파일 앱에서 확인하세요.');}
    }catch(error){if(token===generation){clear();say(error.message||'출력하지 않았습니다. 다시 확인해주세요.');}}
    finally{if(busy===operation)busy=null;}
  }
  async function print(pdf=false){
    if(busy)return;if(!q('[data-output-confirm]').checked){say('먼저 출력 범위 확인을 체크해주세요.');return;}
    if(blocked()||!report||!stamp||account()!==owner){say('현재 본인 출력 미리보기를 다시 확인해주세요.');return;}
    revokePrint();const win=window.open('about:blank','_blank');
    if(!win){say('인쇄창이 차단되었습니다. 이 사이트의 팝업을 허용한 뒤 다시 눌러주세요.');return;}
    win.opener=null;printWindows.add(win);
    const token=generation,operation={token};busy=operation;
    try{
      await recheck();if(win.closed)throw Error('인쇄창이 닫혔습니다.');
      const html=P.printDocument(pages,report);win.document.open();win.document.write(html);win.document.close();
      await win.document.fonts.ready;
      await recheck();
      if(win.closed)throw Error('인쇄창이 닫혔습니다.');
      win.addEventListener('afterprint',()=>{win.close();printWindows.delete(win);},{once:true});
      win.focus();win.print();
      if(dialog.open)say(pdf?'브라우저 인쇄창에서 PDF로 저장을 선택하세요. iPhone/iPad는 프린트 미리보기의 공유·파일 저장 메뉴를 확인하세요.':'인쇄 요청을 전달했습니다. 프린터·용지·머리글/바닥글 설정은 인쇄창에서 확인하세요.');
    }catch(error){if(token===generation){revokePrint();clear();say(error.message||'인쇄를 열지 못했습니다.');}}
    finally{if(busy===operation)busy=null;}
  }
  function preset(type,blank=false){
    q('[name=template]').value=type;q('[name=blank]').checked=blank;
    const current=q('[name=start]').value||iso(selectedDate),dates=M.period(type,current);
    q('[name=start]').value=dates[0];q('[name=end]').value=dates[1];
    q('[name=paper]').value=['week','month','annual','quarter'].includes(type)?'landscape':'portrait';
    q('[name=title]').value='';
    for(const b of dialog.querySelectorAll('[data-output-preset]'))b.setAttribute('aria-pressed',String(b.dataset.outputPreset===type));
    clear();
  }
  function tick(){
    if(!dialog?.open)return;
    if(blocked()||account()!==owner){clear();dialog.close();return;}
    if(report&&stamp?.mutation!==plannerMutationSeq)clear('기록이 바뀌었습니다. 다시 미리보기를 만들어주세요.');
  }
  function create(){
    dialog=document.createElement('dialog');dialog.id='plannerOutputDialog';dialog.className='planner-output-dialog';dialog.setAttribute('aria-labelledby','plannerOutputTitle');
    dialog.innerHTML=`<header class="output-heading"><div><small>BEYOND / PERSONAL PLANNER</small><h2 id="plannerOutputTitle">플래너 출력</h2></div><button type="button" data-output-close aria-label="플래너 출력 닫기">×</button></header>
      <p class="output-steps" data-output-steps>1. 기간·양식 선택</p><p data-output-status role="status" aria-live="polite"></p>
      <section data-output-stage="1"><div class="output-presets">${[['day','일간 1장','오늘 중요한 일과 시간'],['week','주간','월~일 · 역할별 실행'],['month','월간','달력과 중점 목표'],['goals','목표 · 회고','가치와 다음 행동'],['blank','빈 양식','기록 없이 필기용'],['custom','맞춤 출력','필요한 기간·항목만']].map(([v,t,d])=>`<button type="button" data-output-preset="${v}"><strong>${t}</strong><span>${d}</span></button>`).join('')}</div>
      <form data-output-form><div class="output-options"><label>양식<select name="template">${[['day','일간'],['week','주간 월~일'],['month','월간 일~토'],['goals','목표·결정 회고'],['annual','연간 목표 로드맵'],['quarter','분기 목표·회고'],['custom','맞춤']].map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label><label>자료<select name="detail"><option value="summary">한 장 요약(초과·긴 항목 생략 표시)</option><option value="detail">요약 + 선택 기록 전체 상세 표</option></select></label>
      <label>시작 날짜<input name="start" type="date" required></label><label>종료 날짜<input name="end" type="date" required></label>
      <label>용지<select name="paper"><option value="portrait">A4 세로</option><option value="landscape">A4 가로</option></select></label><label>색상<select name="tone"><option value="brand">브랜드 톤</option><option value="mono">흑백</option></select></label>
      <label>시간 시작<input name="timeStart" type="time" step="3600" value="08:00"></label><label>시간 끝<input name="timeEnd" type="text" inputmode="numeric" value="22:00" placeholder="24:00까지"></label>
      <label>제목(선택)<input name="title" maxlength="80"></label><label>수기 빈칸 이름(쉼표로 구분)<input name="extra" maxlength="160" placeholder="다음 행동, 담당, 기한"></label><label>수기 줄 수<input name="lines" type="number" min="0" max="12" value="4"></label><label class="output-check"><input name="blank" type="checkbox">실제 기록 없는 빈 양식</label></div>
      <fieldset><legend>본인 자료 범위</legend><div class="output-checks">${[['tasks','우선업무',true],['schedule','시간별 일정',true],['identity','역할·가치·결정 기준',true],['goals','목표·다음 행동',true],['notes','메모',false],['review','성찰·이월 검토',false],['owners','담당자 이름',false],['decisions','앱 내 대표 결정',false]].map(([v,t,on])=>`<label><input name="section" type="checkbox" value="${v}" ${on?'checked':''}>${t}</label>`).join('')}</div></fieldset>
      <details class="output-sensitive"><summary>민감 항목 · 기본 제외 / 본인 출력만</summary><p>자유 입력 속 민감 내용을 완벽하게 자동 판별할 수 없습니다. 미리보기를 직접 확인하세요. 외부 앱·타인·타 지점 자료는 연결하지 않습니다.</p><div class="output-checks">${[['finance','개인 재무'],['health','건강'],['faith','신앙'],['coaching','상담·코칭 표현'],['contacts','개인 연락처']].map(([v,t])=>`<label><input name="sensitive" type="checkbox" value="${v}">${t}</label>`).join('')}</div><label class="output-check"><input name="personalConsent" type="checkbox">민감 항목을 본인용 파일에 포함하는 것을 확인했습니다. 앱 내 공유는 사용할 수 없습니다.</label></details>
      <p class="output-help">일간·주간·월간·연간·분기는 양식의 날짜 범위를 맞춥니다. 임의 기간은 맞춤 출력을 사용하세요. 민감 내용의 자동 판별은 완전하지 않으므로 미리보기를 직접 확인하세요. 현재 저장 상태를 표시하며 과거 실적을 추정하지 않습니다. 백업·복원은 기존 Excel 백업 메뉴를 사용하세요.</p>
      <button type="button" class="output-primary" data-output-build>미리보기</button></form></section>
      <section data-output-stage="2" hidden><p data-output-summary></p><label class="output-check"><input data-output-confirm type="checkbox">기간·항목·생략 표시·민감 내용 포함 여부를 확인했습니다.</label><div class="output-actions"><button type="button" data-output-back>설정으로</button><button type="button" class="output-primary" data-output-next>저장·인쇄로</button></div></section>
      <section data-output-stage="3" hidden><p>PDF는 브라우저 인쇄창에서 저장합니다. 그림은 현재 페이지, 상세형 Excel XML은 선택한 전체 표 기록입니다. 수신자에게 자동 발송하지 않습니다.</p><div class="output-actions"><button type="button" data-output-pdf>PDF로 저장(인쇄창)</button><button type="button" data-output-print>인쇄</button><button type="button" data-output-png>PNG 현재 페이지</button><button type="button" data-output-jpeg>JPEG 현재 페이지</button><button type="button" data-output-excel>Excel XML(.xml) 전체 표</button></div><label class="output-check"><input data-output-share-enable type="checkbox">선택한 파일의 공유창을 직접 엽니다(기본 꺼짐 · 민감 항목 불가)</label><div class="output-actions"><select data-output-share-type aria-label="공유 파일 형식"><option value="png">현재 페이지 PNG</option><option value="jpeg">현재 페이지 JPEG</option><option value="excel">상세 표 Excel XML</option></select><button type="button" data-output-share>파일 공유창 열기</button><button type="button" data-output-return>미리보기로</button></div></section>
      <section data-output-viewer hidden><nav class="output-pager" aria-label="출력 페이지"><button type="button" data-output-page-prev aria-label="이전 출력 페이지">‹</button><strong data-output-page-number></strong><button type="button" data-output-page-next aria-label="다음 출력 페이지">›</button><label><input data-output-zoom type="checkbox">실제 크기</label></nav><div class="output-paper-scroll"><div data-output-preview></div></div><details class="output-source-note"><summary>집계 범위·출처·제외 항목 확인</summary><div data-output-note></div></details></section>`;
    document.body.append(dialog);
    q('[data-output-close]').onclick=()=>{clear();dialog.close();};dialog.addEventListener('cancel',()=>clear());
    dialog.addEventListener('close',()=>{clear();clearInterval(timer);observer?.disconnect();owner='';q('[name=title]').value='';q('[name=extra]').value='';q('[name=personalConsent]').checked=false;dialog.querySelectorAll('[name=sensitive]').forEach(n=>n.checked=false);});
    q('[data-output-form]').onsubmit=e=>{e.preventDefault();void preview();};
    q('[data-output-form]').addEventListener('input',()=>clear());
    q('[name=template]').onchange=()=>preset(q('[name=template]').value,q('[name=blank]').checked);
    q('[name=start]').onchange=()=>{const type=q('[name=template]').value;if(['day','week','month','annual','quarter'].includes(type))preset(type,q('[name=blank]').checked);};
    dialog.querySelectorAll('[data-output-preset]').forEach(b=>{b.onclick=()=>{if(b.dataset.outputPreset==='blank')preset(q('[name=template]').value,true);else preset(b.dataset.outputPreset);};});
    q('[data-output-build]').onclick=preview;q('[data-output-back]').onclick=()=>stage(1);
    q('[data-output-next]').onclick=()=>{if(!q('[data-output-confirm]').checked){say('출력 범위 확인을 체크해주세요.');return;}stage(3);say('저장·인쇄·공유 직전에 현재 권한과 원본을 다시 확인합니다.');};
    q('[data-output-return]').onclick=()=>stage(2);
    q('[data-output-png]').onclick=()=>fileAction('png');q('[data-output-jpeg]').onclick=()=>fileAction('jpeg');q('[data-output-excel]').onclick=()=>fileAction('excel');
    q('[data-output-share]').onclick=()=>fileAction(q('[data-output-share-type]').value,true);
    q('[data-output-pdf]').onclick=()=>print(true);q('[data-output-print]').onclick=()=>print(false);
    q('[data-output-page-prev]').onclick=()=>{pageIndex=Math.max(0,pageIndex-1);currentPreview();};q('[data-output-page-next]').onclick=()=>{pageIndex=Math.min(pages.length-1,pageIndex+1);currentPreview();};
    q('[data-output-zoom]').onchange=currentPreview;
  }
  async function open(context='day'){
    if(blocked())throw Error('본인 로그인과 잠금 상태를 확인해주세요.');
    [M,P]=await Promise.all([loadPlannerFeature('outputModel'),loadPlannerFeature('outputPages')]);
    if(!document.querySelector('link[data-output-styles]')){
      const assets=JSON.parse(el('plannerFeatureAssets')?.textContent||'{}'),ref=assets.output?.style;
      if(!ref?.startsWith('./'))throw Error('출력 스타일 경로를 확인할 수 없습니다.');
      const cssUrl=new URL(ref,document.baseURI);if(cssUrl.origin!==location.origin)throw Error('출력 스타일 경로를 확인할 수 없습니다.');
      const link=document.createElement('link');link.rel='stylesheet';link.dataset.outputStyles='true';link.href=cssUrl.href;
      await new Promise((resolve,reject)=>{link.onload=resolve;link.onerror=()=>reject(Error('출력 화면을 불러오지 못했습니다.'));document.head.append(link);});
    }
    if(!dialog)create();clear();owner=account();guard();
    q('[name=start]').value=iso(selectedDate);q('[name=end]').value=iso(selectedDate);
    const type=['day','week','month','annual','goals'].includes(context)?context:context==='year'?'annual':context==='foundation'?'goals':'day';
    preset(type);q('[name=personalConsent]').checked=false;dialog.querySelectorAll('[name=sensitive]').forEach(n=>n.checked=false);
    const decisions=q('[name=section][value=decisions]');decisions.checked=false;decisions.disabled=!(document.body.classList.contains('ceo-mode')&&(free||getAuthSession()?.tier==='ceo'));
    const menu=document.querySelector('.top-more-menu');if(menu?.open){menu.open=false;menu.querySelector('summary')?.focus();}
    dialog.showModal();timer=setInterval(tick,500);observer=new MutationObserver(tick);observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  }
  registerPlannerFeature('output',{open});
})();
