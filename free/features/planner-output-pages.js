/* Vector pages shared by preview, browser PDF/print and PNG/JPEG export. */
(() => {
  'use strict';
  const family='-apple-system, BlinkMacSystemFont, Apple SD Gothic Neo, Noto Sans CJK KR, Malgun Gothic, sans-serif';
  const esc=v=>String(v??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'�').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  function layout(report,measure){
    const r=report,c=r.config,w=c.landscape?1123:794,h=c.landscape?794:1123,pages=[],manualOverflow=[];
    const ink=c.mono?'#111111':'#244d3b',line=c.mono?'#aaaaaa':'#d4dfd7',tint=c.mono?'#f5f5f5':'#f0f5f1';
    measure ||= (s,size)=>Array.from(s).reduce((n,ch)=>n+(/[^\x00-\xff]/.test(ch)?size:size*.58),0);
    function wrap(value,width,size=13){
      const out=[];for(const paragraph of String(value??'').split('\n')){let part='';for(const char of Array.from(paragraph)){if(part&&measure(part+char,size)>width){out.push(part);part=char;}else part+=char;}out.push(part);}return out;
    }
    function page(label){
      if(pages.length>=250)throw Error('출력 페이지가 너무 많습니다. 기간이나 항목을 줄여주세요.');
      const p={w,h,body:[],label};pages.push(p);
      p.body.push(`<rect width="${w}" height="${h}" fill="white"/>`);
      text(p,'BEYOND / PERSONAL PLANNER',36,35,w-72,10,14,1,ink,600);
      text(p,r.title,36,70,w-72,26,31,1,ink,700);
      text(p,c.start+' ~ '+c.end+'  ·  '+r.status+(r.private?'  ·  본인용 / 민감 항목 포함':''),36,95,w-72,12,17,1);
      text(p,label,36,113,w-72,10,14,1,'#516358');return p;
    }
    function text(p,value,x,y,width,size=13,lh=20,max=10000,color='#1e3027',weight=400){
      const lines=wrap(value,width,size),shown=lines.slice(0,max);
      if(lines.length>max&&shown.length)shown[shown.length-1]=shown[shown.length-1].slice(0,-2)+'…';
      shown.forEach((s,i)=>p.body.push(`<text x="${x}" y="${y+i*lh}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${color}">${esc(s)}</text>`));
      return{height:shown.length*lh,truncated:lines.length>max};
    }
    function rule(p,x,y,width){p.body.push(`<path d="M${x} ${y}h${width}" stroke="${line}" stroke-width="0.8" fill="none"/>`);}
    function box(p,title,items,x,y,width,height,size=13,gap=7,itemMax=10000){
      p.body.push(`<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="3" fill="white" stroke="${line}"/>`);
      p.body.push(`<rect x="${x}" y="${y}" width="${width}" height="27" fill="${tint}"/>`);
      text(p,title,x+10,y+19,width-20,11,15,1,ink,600);
      let py=y+48;const bottom=y+height-16;
      for(const item of items){const n=Math.min(itemMax,Math.max(1,Math.floor((bottom-py)/19)+1));if(py>bottom)break;const result=text(p,item,x+10,py,width-20,size,19,n);py+=result.height+gap;}
    }
    function handwriting(p,title,x,y,width,height,labels=[],wanted=c.lines){
      box(p,title,[],x,y,width,height);let py=y+53,index=0;
      const limit=Math.max(wanted,labels.length);
      while(py<y+height-8&&index<limit){const label=labels[index++]||'';if(label)text(p,label,x+10,py-5,width-20,11,16,1,'#52675b');rule(p,x+10,py,width-20);py+=25;}
      if(index<limit)manualOverflow.push({title,labels:labels.slice(index),lines:limit-index});
    }
    const task=rows=>rows.map(x=>(x.status==='완료'?'[완료] ':'[  ] ')+(x.priority?x.priority+' · ':'')+x.text+(x.status&&x.status!=='완료'&&x.status!=='미완료'?' ('+x.status+')':''));
    const all=(section,day)=>r.rows.filter(x=>x.section===section&&(!day||x.date===day));
    function timeline(p,items,x,y,width,height){
      box(p,'시간 계획 · 실제 실행 확인 필요',[],x,y,width,height);
      const cols=items.length>15?2:1,rows=Math.ceil(items.length/cols),cw=(width-20)/cols,lh=Math.min(22,Math.floor((height-55)/Math.max(1,rows)));
      items.forEach((v,i)=>text(p,v,x+10+Math.floor(i/rows)*cw,y+47+(i%rows)*lh,cw-9,12,lh,1));
    }
    function daily(){
      const p=page('한 장 요약 · 긴 기록·초과 항목은 생략 표시 · 상세형 선택 시 전체 표 추가');
      const tasks=all('tasks',c.start),open=tasks.filter(x=>!['완료','위임','취소','연기'].includes(x.status));
      const identityRows=all('identity'),identities=['역할','가치','결정 기준','사명'].flatMap(kind=>identityRows.filter(x=>x.kind===kind).map(x=>x.kind+' · '+x.text)),goals=all('goals').map(x=>x.text);
      const slots=[];for(let hour=Number(c.timeStart.slice(0,2));hour<Number(c.timeEnd.slice(0,2));hour++){
        const hh=String(hour).padStart(2,'0');const entries=all('schedule',c.start).filter(x=>x.status.startsWith(hh+':'));
        const covered=all('schedule',c.start).some(x=>{const a=x.status.split('-');return /^\d{2}:\d{2}$/.test(a[1]||'')&&a[0]<hh+':00'&&a[1]>hh+':00';});
        slots.push(hh+':00  '+(entries.length?entries.map(x=>x.status+' '+x.text).join(' / '):covered?'원본 병합 구간':'미정 / __________________'));
      }
      const note=all('notes',c.start).map(x=>x.text),review=all('review',c.start).map(x=>x.kind+' · '+x.text);
      if(c.landscape){
        const cw=(w-96)/3;box(p,'역할 · 가치 / 최우선 검토 3개',[...identities.slice(0,2),...task(open.slice(0,3)),...goals.slice(0,1)],36,130,cw,220,13,7,1);
        box(p,'우선업무 · 원본 상태',task(tasks),36,362,cw,330);
        timeline(p,slots,48+cw,130,cw,562);
        box(p,'메모 · 성찰 · 미완료 검토',[...note,...review,...open.slice(0,3).map(x=>'이월 검토 · '+x.text)],60+cw*2,130,cw,310);
        handwriting(p,'수기 메모 / 다음 행동',60+cw*2,452,cw,240,c.extra);
      }else{
        box(p,'나의 역할 · 가치',[],36,130,w-72,76,12);
        text(p,'역할 · '+identityRows.filter(x=>x.kind==='역할').map(x=>x.text).join(' / '),46,175,w-92,12,17,1);
        text(p,'가치 · '+identityRows.filter(x=>x.kind==='가치').map(x=>x.text).join(' / '),46,193,w-92,12,17,1);
        box(p,'오늘 최우선 검토 3개 · 저장 중요도 순서 / 자동 변경 없음',task(open.slice(0,3)),36,218,w-72,121,13,7,1);
        box(p,'우선업무 · 원본 상태',task(tasks),36,351,347,355,12);
        timeline(p,slots,395,351,363,355);
        box(p,'메모',note,36,718,347,166,12);
        box(p,'성찰 · 미완료 / 이월 검토',[...review,...open.slice(0,2).map(x=>'이월 검토 · '+x.text)],395,718,363,166,12);
        handwriting(p,'수기 / 다음 행동 · 담당 · 기한은 직접 기록',36,896,w-72,142,c.extra);
      }
    }
    function weekly(){
      const p=page('월요일 ~ 일요일 · 역할 목표는 원본 주간 기준 / 빈칸은 수기용');
      const roles=[...all('identity'),...all('goals')].map(x=>x.kind+' · '+x.text);
      box(p,'역할 · 가치 · 이번 주 중요한 목표',roles,36,130,w-72,c.landscape?104:119,12);
      const top=c.landscape?247:262,gridH=c.landscape?281:568,days=['월','화','수','목','금','토','일'];
      for(let i=0;i<7;i++){
        const d=new Date(c.start+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+i);const key=d.toISOString().slice(0,10);
        const entries=[...all('schedule',key).map(x=>x.status+' '+x.text),...task(all('tasks',key)),...all('review',key).map(x=>x.kind+' · '+x.text)];
        if(c.landscape){const cw=(w-72)/7;box(p,days[i]+' '+key.slice(5),entries,36+cw*i,top,cw,gridH,12);}
        else{const ch=gridH/7;box(p,days[i]+' '+key,entries,36,top+ch*i,w-72,ch,12);}
      }
      const y=top+gridH+13,bh=h-y-83;handwriting(p,'리뷰 / 다음 주 계획 · 자동 등록하지 않음',36,y,w-72,bh,c.extra.length?c.extra:['이번 주 배운 점','다음 주 중요한 일']);
    }
    function monthly(){
      const p=page('월간 달력은 앱과 같이 일요일 시작 · 칸마다 앞부분만 요약 / 상세형에서 전체 확인');
      const focus=all('goals').filter(x=>x.kind.startsWith('월간')).map(x=>x.kind+' · '+x.text);
      box(p,'중점 목표 · 실제 등록한 내용',focus,36,130,w-72,83,12);
      const yy=Number(c.start.slice(0,4)),mm=Number(c.start.slice(5,7))-1,first=new Date(Date.UTC(yy,mm,1,12));
      const top=243,cw=(w-72)/7,ch=c.landscape?66:111,labels=['일','월','화','수','목','금','토'];
      labels.forEach((s,i)=>text(p,s,42+i*cw,233,cw-12,12,18,1,ink,600));
      for(let i=0;i<42;i++){
        const d=new Date(+first);d.setUTCDate(d.getUTCDate()-first.getUTCDay()+i);const key=d.toISOString().slice(0,10),same=d.getUTCMonth()===mm;
        const entries=same?[...all('schedule',key).map(x=>x.status.split('-')[0]+' '+x.text),...task(all('tasks',key))]:[];
        box(p,(same?'':'(')+d.getUTCDate()+(same?'':')'),entries,36+(i%7)*cw,top+Math.floor(i/7)*ch,cw,ch,11.5);
      }
      const y=top+ch*6+13;handwriting(p,'월간 리뷰 / 수기',36,y,w-72,h-y-77,c.extra);
    }
    function goals(){
      const p=page('원본에 있는 목표·역할·다음 행동만 표시 · 분기 배분·진척·완료를 추정하지 않음');
      const gap=14,cw=(w-72-gap)/2,hh=Math.floor((h-360)/2);
      box(p,'가치 · 역할 / 지킬 기준',all('identity').map(x=>x.kind+' · '+x.text),36,130,cw,hh);
      box(p,'등록 목표 · 기간 연결 확인 필요',all('goals').filter(x=>x.kind!=='다음 행동').map(x=>x.kind+' · '+x.text),50+cw,130,cw,hh);
      box(p,'실행 · 다음 행동 / 원본 상태',all('goals').filter(x=>x.kind==='다음 행동').map(x=>x.text+(x.due?' · 기한 '+x.due:' · 기한 미정')).concat(task(all('tasks'))),36,144+hh,cw,hh);
      const decisions=all('decisions').map(x=>x.text+' · '+(x.due||'기한 미정')+' · 결정 확정 여부 확인 필요');
      box(p,'결정 · 회고 / 증빙 확인',decisions.concat(all('review').map(x=>x.text)),50+cw,144+hh,cw,hh);
      const y=158+hh*2;handwriting(p,'계획 대비 실적 · 진척 · 증빙 · 다음 결정은 수기로 확인',36,y,w-72,h-y-76,c.extra);
    }
    function annual(){
      const p=page('연간 등록 목표와 날짜가 있는 기록만 표시 · 목표를 분기에 임의 배분하지 않습니다.');
      box(p,'현재 등록한 연간 목표 · 원본 연도 연결은 확인 필요',all('goals').filter(x=>x.kind==='등록 연간 목표'||x.kind==='목표').map(x=>x.text),36,130,w-72,100,13,7,2);
      const top=244,gridH=c.landscape?330:600,cols=c.landscape?4:2,rows=4/cols,cw=(w-72)/cols,ch=gridH/rows;
      for(let quarter=1;quarter<=4;quarter++){
        const entries=r.rows.filter(x=>{const month=x.date?x.date.slice(0,7):/^\d{4}-\d{2}/.exec(x.source)?.[0];return month&&month.slice(0,4)===c.start.slice(0,4)&&Math.ceil(Number(month.slice(5,7))/3)===quarter;}).map(x=>(x.date?x.date.slice(5):x.source.slice(0,7))+' · '+x.kind+' · '+x.text);
        box(p,'Q'+quarter+' / '+(quarter*3-2)+'-'+quarter*3+'월',['분기 목표 연결: 확인 필요',...entries],36+((quarter-1)%cols)*cw,top+Math.floor((quarter-1)/cols)*ch,cw,ch,12);
      }
      const y=top+gridH+13;handwriting(p,'연간 리뷰 · 다음 행동 / 수기',36,y,w-72,h-y-77,c.extra);
    }
    if(c.template==='day')daily();else if(c.template==='week')weekly();else if(c.template==='month')monthly();else if(c.template==='annual')annual();else goals();
    while(manualOverflow.length){const item=manualOverflow.shift(),p=page('선택한 수기 빈칸의 추가 용지 · 원본 데이터를 수정하지 않습니다.');handwriting(p,item.title,36,130,w-72,h-210,item.labels,item.lines);}
    if(c.detail==='detail'&&!c.blank&&r.rows.length){
      const widths=[.13,.14,.16,.40,.17].map(v=>v*(w-72)),font=12,lh=18;
      let p,y;
      function next(){p=page('선택 기록 전체 상세 · 반복 표 머리 · 긴 행은 다음 페이지에 계속');y=138;let x=36;['날짜','구분','원본 상태','선택 기록','기한 · 담당 · 출처'].forEach((v,i)=>{p.body.push(`<rect x="${x}" y="${y-16}" width="${widths[i]}" height="28" fill="${tint}"/>`);text(p,v,x+5,y,widths[i]-10,11,16,1,ink,600);x+=widths[i];});y+=30;}
      next();
      for(const row of r.rows){
        const values=[row.date||'기간 연결 확인 필요',row.kind+(row.priority?' · '+row.priority:''),row.status||'확인 필요',row.text+(row.number!==null?'\n원본 수치: '+row.number.toLocaleString('ko-KR'):''),(row.due||'기한 미정')+(row.owner?'\n담당 '+row.owner:'')+'\n'+row.source];
        const lines=values.map((v,i)=>wrap(v,widths[i]-12,font));let offset=0,total=Math.max(...lines.map(a=>a.length));
        while(offset<total){
          let capacity=Math.floor((h-91-y)/lh);if(capacity<1){next();capacity=Math.floor((h-91-y)/lh);}
          const take=Math.min(capacity,total-offset);let x=36;
          lines.forEach((a,i)=>{for(let j=0;j<take;j++)if(a[offset+j]!==undefined)text(p,a[offset+j],x+6,y+j*lh,widths[i]-12,font,lh,1);x+=widths[i];});
          y+=take*lh+12;rule(p,36,y-8,w-72);offset+=take;
          if(offset<total){next();text(p,'앞 페이지의 긴 기록 계속',36,y,w-72,10,14,1);y+=19;}
        }
      }
    }
    if(pages.length>250)throw Error('출력 페이지가 너무 많습니다. 기간이나 항목을 줄여주세요.');
    pages.forEach((p,i)=>{
      rule(p,36,h-60,w-72);
      text(p,`${r.source} · 기준 ${r.asOf} KST · ${r.status}${r.excluded?' · 민감/예시 제외 '+r.excluded+'개':''}`,36,h-43,w-72,9,12,1);
      text(p,`선택 ${r.rows.length}행 · ${c.detail==='summary'?'요약은 초과·긴 항목을 생략합니다. 전체는 상세형에서 확인.':'상세 표에 선택 기록 전체 포함.'} · ${i+1}/${pages.length}`,36,h-27,w-72,9,12,1);
    });
    return pages;
  }
  function svg(page){return `<svg xmlns="http://www.w3.org/2000/svg" width="${page.w}" height="${page.h}" viewBox="0 0 ${page.w} ${page.h}" role="img" aria-label="플래너 출력 미리보기">${page.body.join('')}</svg>`;}
  function printDocument(pages,report){
    const orientation=report.config.landscape?'landscape':'portrait',pw=report.config.landscape?297:210,ph=report.config.landscape?210:297;
    return`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${esc(report.title)}</title><style>@page{size:A4 ${orientation};margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0;background:white}.output-page{width:${pw}mm;height:${ph}mm;break-after:page;page-break-after:always;overflow:hidden}.output-page:last-child{break-after:auto;page-break-after:auto}.output-page svg{display:block;width:100%;height:100%}</style></head><body>${pages.map(p=>'<section class="output-page">'+svg(p)+'</section>').join('')}</body></html>`;
  }
  const api={layout,svg,printDocument,family};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(typeof registerPlannerFeature==='function')registerPlannerFeature('outputPages',api);
})();
