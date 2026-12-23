/* A bounded Free launch film. Data loading proceeds in parallel. */
window.startFreeOpening = ({skip = false} = {}) => {
  const video = document.getElementById('bootBrandVideo');
  const button = document.getElementById('freeOpeningSkip');
  let finish, timer;
  const ready = new Promise(resolve => {
    let finished = false;
    finish = () => {
      if (finished) return;
      finished = true; clearTimeout(timer); video?.pause();
      if (button) button.hidden = true;
      resolve();
    };
    if (skip || !video || matchMedia('(prefers-reduced-motion: reduce)').matches) { finish(); return; }
    video.muted = true; video.playsInline = true; video.hidden = false;
    video.addEventListener('ended', finish, {once:true});
    video.addEventListener('error', () => { video.hidden = true; finish(); }, {once:true});
    if (button) { button.hidden = false; button.onclick = finish; }
    timer = setTimeout(finish, 4000);
    try { video.play()?.catch(() => { video.hidden = true; finish(); }); }
    catch { video.hidden = true; finish(); }
  });
  window.freeFinishOpening = finish;
  return ready;
};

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

(() => {
  const build = document.documentElement.dataset.freeBuild;
  const store = window.FreeDeviceStore;
  let installPrompt = null;
  const text = (id, value) => { const node = document.getElementById(id); if (node) node.textContent = value; };
  const download = (value, prefix = 'beyond-free-backup') => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], {type: 'application/json'}));
    const link = document.createElement('a'); link.href = url; link.download = `${prefix}-${new Date().toISOString().slice(0,10)}.beyondwork.json`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  window.freeDownloadBackup = () => download(store.backup());
  function fail(error) {
    window.freeFinishOpening?.();
    const boot = document.getElementById('bootScreen');
    boot?.classList.remove('is-hidden'); boot?.classList.add('is-load-failed');
    document.querySelector('.app-shell')?.setAttribute('inert', '');
    text('bootMessage', error?.message || '기기 기록을 열지 못했습니다. 원본을 보존했습니다.');
    const retry = document.getElementById('bootRetryButton');
    if (retry) { retry.hidden = false; retry.onclick = () => location.reload(); }
    document.getElementById('freeRecoveryActions').hidden = false;
    document.getElementById('freeEmergencyBackup').onclick = window.freeDownloadBackup;
    document.getElementById('freeEmergencyBackup').hidden = !store.current && !store.pending && !store.journalText;
    const restore = document.getElementById('freeRestorePrevious');
    restore.hidden = !store.previous;
    restore.onclick = async () => {
      if (!confirm('현재 원본을 별도로 보관하고 이전 기기 저장본을 복구할까요?')) return;
      try { await store.restorePrevious(); location.reload(); } catch (error) { text('bootMessage', error.message); }
    };
  }
  window.freeBootFailure = fail;
  window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); installPrompt = event; });
  window.freeInstall = async () => {
    if (installPrompt) {
      const prompt = installPrompt; installPrompt = null;
      await prompt.prompt();
    } else {
      document.getElementById('freeInstallDialog').showModal();
    }
  };
  window.freeProtectStorage = async () => {
    try {
      const granted = await navigator.storage?.persist?.();
      text('freeStorageProtection', granted ? '브라우저가 저장 공간 보호를 허용했습니다. 파일 백업도 보관하세요.' : '저장 공간은 브라우저가 관리합니다. 파일 백업을 보관하세요.');
    } catch { text('freeStorageProtection', '파일 백업으로 기록을 보관해 주세요.'); }
  };
  async function installWorker() {
    if (!('serviceWorker' in navigator)) { text('freeOfflineStatus', '이 브라우저는 오프라인 설치를 지원하지 않습니다.'); return; }
    try {
      const registration = await navigator.serviceWorker.register('./sw.js', {scope: './', updateViaCache: 'none'});
      window.freeAutoUpdater = window.FreeAutoUpdate({registration,store,
        save:()=>window.freeSaveBeforeUpdate(),capture:()=>window.freeGetUpdateContext()});
      await navigator.serviceWorker.ready;
      text('freeOfflineStatus', '오프라인 사용 준비 완료');
      document.documentElement.dataset.offlineReady = 'true';
    } catch { text('freeOfflineStatus', '오프라인 준비를 완료하지 못했습니다. 온라인에서 다시 열어주세요.'); }
  }
  let lastAdCheck = 0;
  let adRequest = null;
  async function ads() {
    const slot = document.getElementById('freeSponsor');
    if (!navigator.onLine) { slot.hidden = true; return; }
    if (adRequest || Date.now() - lastAdCheck < 600000) return;
    lastAdCheck = Date.now();
    const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), 4000);
    adRequest = (async () => {
      try {
        const response = await fetch('./ads.json', {cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal});
        if (!response.ok) throw new Error('Unavailable');
        const config = await response.json();
        const now = Date.now();
        const campaigns = config.enabled === true && Array.isArray(config.campaigns) ? config.campaigns.filter(item => { try {
          if (!item || typeof item.title !== 'string' || !item.title.trim() || item.title.length > 100) return false;
          if (item.body && (typeof item.body !== 'string' || item.body.length > 300)) return false;
          const url = new URL(item.url);
          if (url.protocol !== 'https:' || url.username || url.password) return false;
          if (item.startsAt && (!Number.isFinite(Date.parse(item.startsAt)) || now < Date.parse(item.startsAt))) return false;
          if (item.endsAt && (!Number.isFinite(Date.parse(item.endsAt)) || now >= Date.parse(item.endsAt))) return false;
          return true;
        } catch { return false; }
        }) : [];
        const campaign = campaigns[Math.floor(Math.random() * campaigns.length)];
        slot.hidden = !campaign;
        if (!campaign) return;
        const link = document.getElementById('freeSponsorLink');
        link.href = campaign.url;
        text('freeSponsorTitle', campaign.title); text('freeSponsorBody', campaign.body || '');
      } catch { slot.hidden = true; }
      finally { clearTimeout(timeout); adRequest = null; }
    })();
    await adRequest;
  }
  window.freeLoadAds = ads;
  window.addEventListener('offline', () => { document.getElementById('freeSponsor').hidden = true; });
  (async () => {
    try {
      await store.open();
      window.freePreferences = store.preferences;
      try {
        const resume = JSON.parse(store.preferences.getItem(window.FreeAutoUpdate.resumeKey) || 'null');
        store.preferences.removeItem(window.FreeAutoUpdate.resumeKey);
        const age = Date.now() - resume?.at;
        if (resume?.skipOpening === true && age >= 0 && age < 120000) window.freeUpdateResume = resume;
      } catch { /* Invalid optional UI context never replaces planner records. */ }
      window.freeOpeningReady = window.startFreeOpening({skip:Boolean(window.freeUpdateResume)});
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = `./app.js?rev=${build}`;
        script.onload = resolve; script.onerror = () => reject(new Error('앱 파일을 열지 못했습니다. 연결 후 다시 시도하세요.'));
        document.body.append(script);
      });
      await window.freeAppReady;
      if (!store.ready) return;
      void installWorker();
      document.querySelector('.top-more-menu').addEventListener('toggle', event => { if (event.target.open) void ads(); });
    } catch (error) { fail(error); }
  })();
})();
