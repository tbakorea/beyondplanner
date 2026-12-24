// Public app links only. Does not read planner records, account data or URL tokens.
(() => {
  'use strict';
  const free = location.pathname.startsWith('/free/');
  const name = free ? 'Beyond Free' : 'Beyond Work';
  const url = 'https://beyondplanner.vercel.app/' + (free ? 'free/' : 'login/');
  const icon = (free ? '/free/' : '/dashboard/') + 'icon-180.png';
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const embedded = /KAKAOTALK|ChatGPT|Instagram|FBAN|FBAV|Line\/|NAVER|; wv\)/i.test(ua) ||
    (ios && !/Safari|CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua));
  const display = matchMedia('(display-mode: standalone)');
  let deferred, installed = false, dialog;
  const installedMode = () => display.matches || navigator.standalone === true || matchMedia('(display-mode: fullscreen)').matches;
  const standalone = () => installed || installedMode();
  const status = text => { dialog.querySelector('[data-install-status]').textContent = text; };
  function refresh() {
    document.querySelectorAll('[data-planner-install], #freeInstallButton').forEach(button => {
      button.textContent = standalone() ? '앱 링크 공유' : '링크 공유 · 홈 화면 추가';
    });
    if (!dialog) return;
    dialog.querySelector('[data-install-action]').hidden = standalone();
    dialog.querySelector('[data-install-action]').textContent = deferred && !embedded ? '홈 화면에 추가 · 설치' : '홈 화면에 추가 방법';
    dialog.querySelector('[data-install-help]').hidden = true;
    dialog.querySelector('[data-external-help]').hidden = true;
    dialog.querySelector('[data-install-intro]').textContent = installedMode() ? '홈 화면에서 실행 중입니다. 앱 링크를 공유할 수 있습니다.' : installed ? '브라우저에서 설치를 확인했습니다. 앱 링크를 공유할 수 있습니다.' : '설치 없이 웹으로 이용하거나, 홈 화면에 아이콘을 추가하세요.';
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); deferred = event; refresh();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null; installed = true; refresh();
    if (dialog?.open) status('브라우저에서 설치 완료를 확인했습니다.');
  });
  display.addEventListener?.('change', refresh);
  function externalHelp() {
    const target = ios ? 'Safari' : 'Chrome 등 외부 브라우저';
    dialog.querySelector('[data-external-help]').hidden = false;
    dialog.querySelector('[data-external-text]').textContent =
      `카카오톡·ChatGPT 등의 공유 또는 … 메뉴에 ‘${ios ? 'Safari에서 열기' : '다른 브라우저로 열기'}’가 표시되면 선택하세요. 메뉴가 없으면 아래 링크를 복사하고, ${target}를 직접 열어 주소창에 붙여 넣으세요. 앱 안에서 외부 브라우저를 자동으로 열거나 설치할 수는 없습니다.`;
  }
  function guide() {
    if (standalone()) return;
    dialog.querySelector('[data-install-help]').hidden = false;
    dialog.querySelector('[data-install-steps]').textContent = ios
      ? 'Safari에서 이 링크 열기 → 공유(또는 … → 공유) → ‘홈 화면에 추가’ → 추가. 해당 항목이 지원되는 경우에 사용할 수 있습니다.'
      : /Android/i.test(ua)
        ? 'Chrome 등 외부 브라우저에서 이 링크 열기 → 브라우저의 ⋮ 메뉴 → ‘앱 설치’ 또는 ‘홈 화면에 추가’. 메뉴 이름과 지원 여부는 브라우저에 따라 다릅니다.'
        : /Macintosh|Mac OS X/.test(ua)
          ? 'Safari에서 지원되는 경우 파일 → Dock에 추가. Chrome·Edge에서는 브라우저 메뉴의 ‘설치’ 또는 ‘바로가기 만들기’를 확인하세요.'
          : '브라우저 메뉴에서 ‘앱 설치’, ‘홈 화면에 추가’ 또는 ‘바로가기 만들기’를 확인하세요. 지원하지 않으면 웹으로 계속 이용할 수 있습니다.';
    if (embedded) externalHelp();
  }
  async function install() {
    if (standalone()) return;
    if (!deferred || embedded) { guide(); return; }
    const event = deferred; deferred = null;
    try {
      await event.prompt();
      const choice = await event.userChoice;
      refresh();
      status(choice?.outcome === 'accepted' ? '설치 요청을 전달했습니다. 완료 여부는 브라우저에서 확인하세요.' : '설치를 취소했습니다. 웹으로 계속 이용할 수 있습니다.');
    } catch { refresh(); guide(); status('설치창을 열지 못했습니다. 브라우저 메뉴의 추가 방법을 확인하세요.'); }
  }
  function create() {
    dialog = document.getElementById('freeInstallDialog') || document.createElement('dialog');
    dialog.id ||= 'plannerInstallDialog';
    dialog.className = 'planner-install-card';
    dialog.setAttribute('aria-labelledby', 'plannerInstallTitle');
    dialog.innerHTML = `<button type="button" class="planner-install-close free-dialog-close" aria-label="안내 닫기">×</button>
      <header><img src="${icon}" width="56" height="56" alt=""><div><p>BEYOND</p><h2 id="plannerInstallTitle">${name}</h2><span>${free ? '가입 없이, 이 기기에 담는 하루.' : '중요한 일과 시간을 하나의 흐름으로.'}</span></div></header>
      <p data-install-intro></p>
      <div class="planner-install-actions"><button type="button" data-open-web>웹으로 열기</button><button type="button" data-install-action>홈 화면에 추가 방법</button></div>
      <section data-install-help hidden><h3>홈 화면에 추가 · 바로가기 설치</h3><p data-install-steps></p></section>
      <details data-external-details><summary>카카오톡·ChatGPT 안에서 열었나요?</summary><p>외부 브라우저에서 열기 메뉴를 사용하거나 링크를 복사해 Safari·Chrome 주소창에 붙여 넣으세요.</p></details>
      <section data-external-help hidden><h3>외부 브라우저에서 열기</h3><p data-external-text></p></section>
      <div class="planner-install-link"><label for="plannerPublicLink">공개 앱 링크 · 개인 기록은 공유되지 않음</label><input id="plannerPublicLink" readonly value="${url}" spellcheck="false"><div><button type="button" data-share-link>링크 공유</button><button type="button" data-copy-link>링크 복사</button></div></div>
      <p class="planner-install-note">${free ? '가입 없이 이 기기에 기록하며 AI 기능은 제공하지 않습니다. 다른 기기로 자동 이전되지 않습니다. 이미 기록이 있다면 먼저 파일로 백업하고 설치한 앱에서 필요한 경우 복원하세요. 브라우저 데이터 삭제나 기기 분실에 대비해 백업을 보관하세요.' : '기존 계정과 이용 권한으로 로그인합니다. 설치해도 로그인·결제·접근 권한은 바뀌지 않습니다. 다른 브라우저나 설치한 앱에서 다시 로그인해야 할 수 있습니다. 온라인 연결이 필요합니다.'}</p>
      <p data-install-status role="status" aria-live="polite"></p>`;
    if (!dialog.isConnected) document.body.append(dialog);
    const input = dialog.querySelector('input');
    dialog.querySelector('.planner-install-close').onclick = () => dialog.close();
    dialog.querySelector('[data-install-action]').onclick = install;
    dialog.querySelector('[data-open-web]').onclick = () => embedded ? externalHelp() : dialog.close();
    dialog.querySelector('[data-copy-link]').onclick = async () => {
      try { await navigator.clipboard.writeText(url); status('앱 링크를 복사했습니다. 개인 기록이나 로그인 정보는 포함하지 않습니다.'); }
      catch { input.focus(); input.select(); status('자동 복사를 지원하지 않습니다. 선택된 링크를 길게 눌러 복사하세요.'); }
    };
    dialog.querySelector('[data-share-link]').onclick = async () => {
      if (typeof navigator.share !== 'function') { input.focus(); input.select(); status('공유창을 지원하지 않습니다. 링크 복사 버튼을 사용하세요.'); return; }
      try { await navigator.share({title: name, url}); status('공유창을 닫았습니다.'); }
      catch (error) { status(error?.name === 'AbortError' ? '공유를 취소했습니다.' : '공유창을 열지 못했습니다. 링크 복사를 사용하세요.'); }
    };
  }
  function open() {
    if (!dialog) create();
    // User-triggered only: no startup popup, persistence write, polling or app reload.
    refresh(); status('');
    const menu = document.querySelector('.top-more-menu');
    if (menu?.open) { menu.open = false; menu.querySelector('summary')?.focus(); }
    if (!dialog.open) dialog.showModal();
  }
  window.PlannerInstallGuide = {open};
  document.addEventListener('click', event => { if (event.target.closest('[data-planner-install]')) open(); });
  refresh();
})();
