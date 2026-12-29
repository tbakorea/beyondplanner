/* Device-only OS appearance opt-in. No account, planner records, network or timers. */
(() => {
  'use strict';
  if (window.__beyondPlannerAppearanceV2) return;
  window.__beyondPlannerAppearanceV2 = true;
  const legacyKey='beyondPlanner.appearance.v1', key='beyondPlanner.systemMidnight.v1';
  const root=document.documentElement, normalModes=['light','dark','system'];
  function media(query){try{return typeof window.matchMedia==='function'?window.matchMedia(query):null;}catch{return null;}}
  const dark=media('(prefers-color-scheme: dark)'), forced=media('(forced-colors: active)');
  let enabled=false,normal='light',stored=true;
  function read(){
    try{const v=JSON.parse(localStorage.getItem(legacyKey)||'null');const mode=v?.mode==='midnight'?v.previous:v?.mode;normal=normalModes.includes(mode)?mode:'light';}catch{normal='light';}
    try{enabled=JSON.parse(localStorage.getItem(key)||'null')?.enabled===true;}catch{enabled=false;}
  }
  function apply(){
    const osDark=dark?.matches===true;
    const effective=enabled&&dark?(osDark?'midnight':'light'):(normal==='system'?(osDark?'dark':'light'):normal);
    root.dataset.appearance=effective;
    const meta=document.querySelector('meta[name="theme-color"]');
    if(meta){meta.dataset.originalColor ||= meta.content;meta.content=forced?.matches||effective==='light'?meta.dataset.originalColor:effective==='midnight'?'#111315':'#171a20';}
    document.querySelectorAll('[data-system-midnight]').forEach(e=>{e.checked=enabled&&Boolean(dark);e.disabled=!dark;});
    document.querySelectorAll('[data-appearance-status]').forEach(e=>e.textContent=!dark?'이 브라우저는 시스템 화면 모드 연동을 지원하지 않습니다. 기존 화면을 유지합니다.':!stored?'기기 설정을 저장하지 못해 연동을 해제했습니다. 다시 열면 이전 설정일 수 있습니다.':enabled?'이 기기에만 적용 · 시스템 다크에서 심야, 라이트에서 밝은 화면':'연동 꺼짐 · 기존 일반 화면 유지');
  }
  function change(e){if(!e.target.matches('[data-system-midnight]'))return;enabled=Boolean(dark)&&e.target.checked;try{localStorage.setItem(key,JSON.stringify({enabled}));stored=true;}catch{enabled=false;stored=false;}apply();}
  function listen(m){if(m?.addEventListener)m.addEventListener('change',apply);else if(m?.addListener)m.addListener(apply);}
  function resume(){if(stored)read();apply();}
  read();apply();
  document.addEventListener('DOMContentLoaded',apply,{once:true});
  document.addEventListener('change',change);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume();});
  window.addEventListener('pageshow',resume);
  window.addEventListener('storage',e=>{if(e.key===key||e.key===legacyKey||e.key===null){read();stored=true;apply();}});
  listen(dark);listen(forced);
})();
