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
      const updateButton = document.getElementById('freeApplyUpdate');
      const waiting = () => { updateButton.hidden = !registration.waiting; };
      waiting();
      registration.addEventListener('updatefound', () => {
        registration.installing?.addEventListener('statechange', () => { waiting(); });
      });
      updateButton.onclick = async () => {
        updateButton.disabled = true;
        try {
          await window.freeSaveBeforeUpdate();
          const worker = registration.waiting;
          if (!worker) { updateButton.hidden = true; updateButton.disabled = false; return; }
          navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), {once: true});
          worker.postMessage({type: 'ACTIVATE_FREE_UPDATE'});
        } catch (error) { updateButton.disabled = false; text('freeOfflineStatus', error.message); }
      };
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
