/* A single writer owns the planner. Activate cached code independently, then
   reload only after a quiet, durably saved snapshot. No planner data in SW. */
window.FreeAutoUpdate = ({registration, store, save, capture}) => {
  const KEY = window.FreeAutoUpdate.resumeKey;
  const status = document.getElementById('freeUpdateStatus');
  const button = document.getElementById('freeApplyUpdate');
  const notice = document.createElement('div');
  notice.id = 'freeUpdateNotice'; notice.hidden = true; notice.setAttribute('role','status');
  notice.textContent = '기록을 보관하고 새 버전을 적용합니다'; document.body.append(notice);
  let revision = 0, lastActivity = performance.now(), composing = false, pointer = false;
  let running = false, reloading = false, activationExpected = false, needsReload = false;
  let hadController = Boolean(navigator.serviceWorker.controller), timer, activationTimer;
  let lastCheck = performance.now(), retryAfter = 0;
  const state = {phase:'current'};
  const visible = node => node && node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden';
  const busy = (retryStorage = false) => document.hidden || !navigator.onLine || composing || pointer
    || !store.ready || (!retryStorage && Boolean(store.error))
    || window.freeCanAutoUpdate?.() === false
    || document.activeElement?.matches('input,textarea,select,[contenteditable]:not([contenteditable="false"])')
    || [...document.querySelectorAll('dialog[open],[role="dialog"],.undo-notice.is-visible')].some(visible);
  const pending = () => Boolean(registration.waiting || needsReload);
  const show = (phase, message) => {
    state.phase = phase;
    if (status) { status.hidden = !message; status.textContent = message || ''; }
    if (button) { button.hidden = !pending() || !store.error; button.textContent = '저장 확인 후 업데이트 다시 시도'; }
  };
  const schedule = (delay = 1000) => {
    clearTimeout(timer);
    if (!reloading && pending()) timer = setTimeout(() => void attempt(), delay);
  };
  const activity = event => {
    if (reloading) { event.preventDefault(); event.stopImmediatePropagation(); return; }
    revision++; lastActivity = performance.now();
    if (event.type === 'compositionstart') composing = true;
    if (event.type === 'compositionend') composing = false;
    if (event.type === 'pointerdown') pointer = true;
    if (event.type === 'pointerup' || event.type === 'pointercancel' || event.type === 'blur') pointer = false;
    schedule();
  };
  for (const name of ['beforeinput','input','change','keydown','compositionstart','compositionend','pointerdown','pointerup','pointercancel','focusin','focusout','blur']) {
    window.addEventListener(name, activity, {capture:true});
  }
  for (const name of ['scroll','resize']) window.addEventListener(name, event => {
    if (!reloading) activity(event);
  }, {capture:true,passive:true});
  async function attempt(force = false) {
    if (running || reloading || !pending()) return;
    if (activationExpected && !needsReload) { schedule(); return; }
    if (busy(force) || (!force && (performance.now()-lastActivity < 3000 || performance.now()<retryAfter))) {
      show('waiting', store.error ? '저장 문제를 해결하면 자동 업데이트합니다' : '작성을 마치면 안전하게 자동 업데이트합니다');
      schedule(); return;
    }
    running = true; const version = revision;
    try {
      show('saving','기록 저장을 확인하고 있습니다');
      await save(); await store.flush();
      if (version !== revision || busy()) return;
      if (!needsReload && registration.waiting) {
        if (!activationExpected) {
          activationExpected = true; show('activating','새 버전을 준비하고 있습니다');
          registration.waiting.postMessage({type:'ACTIVATE_FREE_UPDATE'});
          activationTimer = setTimeout(() => {
            activationExpected = false; retryAfter = performance.now()+30000; schedule();
          },15000);
        }
        return;
      }
      if (!needsReload) return;
      // Save context in the same existing preference transaction as the data.
      store.preferences.setItem(KEY, JSON.stringify({...capture(),at:Date.now(),skipOpening:true}));
      await save(); await store.flush();
      if (version !== revision || busy() || store.pending || store.error) {
        store.preferences.removeItem(KEY); return;
      }
      // There is no async gap between the final check and navigation. Shield
      // old DOM input until the new cached page replaces it.
      reloading = true; show('reloading','새 버전을 적용하고 있습니다'); notice.hidden = false;
      const targets = [...document.querySelectorAll('.app-header,.app-shell')].map(node=>[node,node.inert]);
      for (const [node] of targets) node.inert = true;
      setTimeout(() => {
        reloading = false; for (const [node,value] of targets) node.inert = value;
        notice.hidden = true; store.preferences.removeItem(KEY);
        retryAfter = performance.now()+30000; show('waiting','다음 쉬는 순간에 업데이트를 다시 적용합니다'); schedule();
      },7000);
      location.reload();
    } catch {
      store.preferences.removeItem(KEY); retryAfter = performance.now()+30000;
      show('waiting','저장 문제를 해결하면 자동 업데이트합니다');
    } finally { running = false; schedule(); }
  }
  const observeWorker = () => {
    registration.installing?.addEventListener('statechange',()=>schedule());
    schedule();
  };
  registration.addEventListener('updatefound',observeWorker); observeWorker();
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    clearTimeout(activationTimer);
    if (!hadController && !activationExpected) { hadController = true; return; }
    hadController = true; activationExpected = false; needsReload = true; schedule();
  });
  async function check() {
    if (document.hidden || !navigator.onLine || performance.now()-lastCheck<60000) return;
    lastCheck = performance.now();
    try { await registration.update(); } catch { /* Retain installed offline code. */ }
    schedule();
  }
  for (const name of ['focus','pageshow','online']) window.addEventListener(name,()=>{void check();schedule();});
  document.addEventListener('visibilitychange',()=>{void check();schedule();});
  setInterval(()=>void check(),300000);
  if (button) button.onclick = () => void attempt(true);
  return {state,check};
};
window.FreeAutoUpdate.resumeKey = 'beyondFree.updateResume.v1';
