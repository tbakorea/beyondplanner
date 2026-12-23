/* Edition adapter compiled into the same classic-script scope as the planner.
   The dashboard source is never modified. No fabricated account or token. */
function requirePlannerAuth() {}
function getAuthSession() { return null; }
async function ensureFreshAuthSession() { return null; }
function isApprovalAdminEmail() { return false; }
function isApprovalAdminSession() { return false; }
function logoutPlanner() {}
function resumePendingPlannerSave() { return false; }
function loadCachedPlannerState() {
  const saved = window.FreeDeviceStore.current?.state;
  return saved ? migrateState(clonePlannerValue(saved)) : null;
}
function persistDisplayCache() {}
function queueDisplayCachePersist() {}
function plannerStorageKey() { return 'free-planner'; }
function plannerStateMetaKey() { return 'free-planner-meta'; }
function plannerStateBaseKey() { return 'free-planner-base'; }
function plannerDisplayCacheKey() { return 'free-planner-display'; }
function readPlannerBaseState() { return clonePlannerValue(window.FreeDeviceStore.current?.state || window.freeInitialBase || loadEmptyState()); }
function writePlannerBaseState() {}
function getStateMeta() { return window.freeStateMeta || {}; }
function saveStateMeta(meta) { window.freeStateMeta = {...getStateMeta(), ...meta}; }
function canPersistDerivedState() { return accountSaveReady && window.FreeDeviceStore.ready; }
async function hydrateServerConfig() {}
async function hydrateServerState() { return false; }
async function hydrateTodaySlice() { return false; }
async function pullServerStateIfNewer() {}
async function refreshServerStateAfterResume() {}
async function refreshServerStateInBackground() {}
function queuePassiveServerPull() {}
function queueResumeServerValidation() {}
function checkScheduledBackupEmail() {}
async function sendPlannerBackupEmail() {}
function loadApprovalUsers() {}
function updateCoachBubble() {}
function openSectionCoach() {}
function renderCoach() {}
async function runAiSearch() {}
async function askAi() {}
async function requestAiSearchAnswer() { aiSearch = {query: '', answer: '', loading: false, error: ''}; }
function freeNetworkFetch(resource, options = {}) {
  const url = new URL(typeof resource === 'string' ? resource : resource.url, document.baseURI);
  if (url.origin !== 'https://api.open-meteo.com' || url.pathname !== '/v1/forecast' || (options.method || 'GET') !== 'GET') {
    return Promise.reject(new Error('기기 저장판에서는 계정·AI 서버에 연결하지 않습니다.'));
  }
  return window.fetch(url.href, {...options, credentials: 'omit'});
}
function saveState(options = {}) {
  if (!accountSaveReady) return;
  pendingDailyTaskControlSave = null;
  captureTaskRecoveryHistory();
  markLocalStateUpdated({pendingSnapshotValid: true});
  saveStatus.ready = true; saveStatus.saving = true; saveStatus.message = '기기 저장 중';
  renderPlannerSaveStatus();
  let snapshot;
  try { snapshot = options.raw ? clonePlannerValue(state) : preparePlannerStateForPersistence(clonePlannerValue(state)); }
  catch (error) {
    window.FreeDeviceStore.fail(error); saveStatus.saving = false; renderPlannerSaveStatus();
    const failed = Promise.reject(error); failed.catch(() => {}); return failed;
  }
  const request = window.FreeDeviceStore.save(snapshot);
  request.then(() => {
    if (window.FreeDeviceStore.pending) return;
    saveStateMeta({dirty: false, lastSavedAt: window.FreeDeviceStore.current?.at});
    saveStatus.saving = false; saveStatus.message = '이 기기에 저장됨';
    renderPlannerSaveStatus();
    window.freeLearning?.schedule();
  }, error => { saveStatus.saving = false; saveStatus.message = error.message; renderPlannerSaveStatus(); });
  return request;
}
function saveDailyTaskControlAction() {
  markDailyTaskMutation(2200);
  const pending = saveState();
  renderDayAfterTaskMutation({deferRender: true});
  return pending;
}
function saveCriticalPlannerAction() {
  markDailyTaskMutation(2200); markPlannerInputEditing(900); markDailyFieldEditing(900);
  invalidateCarryoverTaskCache(); refreshDailyStatusViews(); return saveState();
}
function scheduleAccountSave() { if (accountSaveReady) void saveState(); }
function flushPlannerSave() { return saveState(); }
function persistStateToServer() { return saveState(); }
function renderPlannerSaveStatus() {
  const store = window.FreeDeviceStore;
  const name = store.error ? 'alert' : store.pending || saveStatus.saving ? 'saving' : 'saved';
  const ko = getAppLanguage() === 'ko';
  const message = store.error?.message || (name === 'saved' ? (ko ? '이 기기에 저장됨' : 'Saved on this device') : (ko ? '기기 저장 중' : 'Saving on this device'));
  const clock = el('headerSaveClock');
  if (clock) { clock.dataset.saveState = name; clock.title = message; clock.setAttribute('aria-label', message); }
  const pill = el('topSaveStatus');
  if (pill) { pill.dataset.saveState = name; pill.textContent = compactSaveStatusLabel(name); pill.title = message; }
  const connection = el('plannerConnectionStatus');
  if (connection) { connection.hidden = name === 'saved'; connection.dataset.saveState = name; connection.textContent = message; }
  const note = el('freeDeviceSaveStatus'); if (note) note.textContent = message;
  setText('#saveNowButton', ko ? (store.error ? '저장 다시 시도' : '저장 확인') : (store.error ? 'Retry save' : 'Check save'));
}
function renderSidebar() {
  renderCoreSidebar(); renderPlannerSaveStatus();
  setText('#topAccountStatus', getAppLanguage() === 'ko' ? '기기 저장형 무료판 · 가입 없음' : 'Free on this device · No account');
  window.freeLearning?.schedule();
}
function renderOnboarding(day) {
  renderCoreOnboarding(day);
  if (document.body.hasAttribute('data-free-learning')) {
    setText('#onboardingPanel .onboarding-restore span', getAppLanguage() === 'ko' ? '오늘 평가' : 'Daily score');
  }
  window.freeLearning?.schedule();
}
function renderFoundation() {
  renderCoreFoundation();
  const sections = [...document.querySelectorAll('.settings-group-card')];
  for (const section of sections) {
    const heading = section.querySelector('header strong');
    if (heading?.textContent.match(/운영과 데이터|Operations/i)) {
      const detail = section.querySelector('header small');
      if (detail) detail.textContent = getAppLanguage() === 'ko' ? '프로젝트와 기기 기록을 관리합니다.' : 'Manage projects and device records.';
    }
  }
  document.querySelectorAll('.app-setting-section').forEach(section => {
    const title = section.querySelector('strong');
    if (title?.textContent.match(/검색.*AI|Search.*AI/i)) section.hidden = true;
  });
  setText('#weatherSettingStatus', getAppLanguage() === 'ko' ? '날씨는 온라인에서 확인하며 기록은 이 기기에 저장합니다.' : 'Weather needs a connection; records stay on this device.');
}
function normalizePrimaryNavigationLabels(language = getAppLanguage()) {
  normalizeCoreNavigationLabels(language);
  const ko = language === 'ko';
  document.querySelectorAll('[data-top-view="search"], [data-view="search"]').forEach(node => { node.textContent = ko ? '검색' : 'Search'; node.setAttribute('aria-label', node.textContent); });
  setText('#topSearchToggle', ko ? '검색' : 'Search');
  setText('#view-search h2', ko ? '기록 검색' : 'Search records');
  setText('#view-search .eyebrow', ko ? '이 기기의 기록' : 'On this device');
  setAttr('#headerSearch', 'placeholder', ko ? '이 기기의 기록 검색' : 'Search this device');
  setAttr('#searchPageInput', 'placeholder', ko ? '검색어를 입력하세요' : 'Enter a search term');
  setText('.brand-block h1', 'Beyond Free');
  setText('#topSecurityTools > summary', ko ? '보안 · 잠금' : 'Privacy & lock');
  setText('#freeBackupButton', ko ? 'JSON 백업' : 'JSON backup');
}
function initializePlannerCachedState() {
  const saved = loadCachedPlannerState();
  if (saved) { state = saved; selectedSheetId = state.customSheets.activeId; }
  window.freeInitialBase = clonePlannerValue(state);
}
function showBootLoadFailure() { window.freeBootFailure(new Error('기기 기록을 열지 못했습니다. 원본은 보존됩니다.')); }
function renderFreeInitialFrame() {
  const resume = window.freeUpdateResume;
  const views = ['day','week','month','year','foundation','notes','memos','projects','search'];
  if (!resume || !views.includes(resume.view) || !/^\d{4}-\d{2}-\d{2}$/.test(resume.date || '')) {
    renderHydratedTodayFrame(); return;
  }
  selectedDate = parseDate(resume.date);
  if (/^\d{4}-\d{2}$/.test(resume.financeMonth || '')) selectedFinanceMonth = resume.financeMonth;
  showView(resume.view,{render:false});
  currentDayPanel = ['week','main','memo'].includes(resume.panel) ? resume.panel : 'main';
  settingsTab = resume.settingsTab === 'app' ? 'app' : 'user';
  selectedMemoKey = typeof resume.memo === 'string' ? resume.memo.slice(0,256) : '';
  projectDetailOpen = resume.projectDetail === true;
  searchQuery = typeof resume.query === 'string' ? resume.query.slice(0,1000) : '';
  renderStartupFrame({forceLists:true});
  if (resume.view !== 'day') renderActiveViewSections({forceLists:true});
  stabilizeDaySwipePosition(currentDayPanel);
  queuePlannerMaintenance({syncMoney:true,backup:true},2600);
}
async function setup() {
  setupGlobalInputEditingGuard(); setupSelectors(); setupTabs();
  accountSaveReady = true; initialServerHydrationFinished = true;
  saveStatus = {ready: true, environment: 'device', saving: false, message: '이 기기에 저장됨'};
  selectedDate = todayInPlanner(); selectedFinanceMonth = monthKey(selectedDate);
  currentDayPanel = 'main'; daySwipeKey = '';
  renderFreeInitialFrame();
  const store = window.FreeDeviceStore;
  window.addEventListener('free-storage-error', () => { saveStatus.saving = false; renderPlannerSaveStatus(); });
  el('freeInstallButton').onclick = window.freeInstall;
  el('freeProtectStorage').onclick = window.freeProtectStorage;
  el('freeBackupButton').onclick = async () => {
    document.activeElement?.blur(); await new Promise(resolve => setTimeout(resolve, 0));
    try { await saveState(); } catch { /* Export the retained pending copy even when storage is full. */ }
    window.freeDownloadBackup();
  };
  window.freeSaveBeforeUpdate = async () => {
    document.activeElement?.blur();
    await new Promise(resolve => setTimeout(resolve, 0));
    await saveState(); await store.flush();
  };
  window.freeCanAutoUpdate = () => {
    // These fields require explicit submission instead of ordinary autosave.
    const anniversaryDraft = el('anniversaryTitle')?.value.trim();
    const headerQuery = el('headerSearch')?.value.trim();
    return !isLocked && !isPrivacyBlind && !anniversaryDraft
      && (!headerQuery || headerQuery === searchQuery.trim());
  };
  window.freeGetUpdateContext = () => ({view:getActiveViewName(),date:iso(selectedDate),panel:currentDayPanel,
    financeMonth:selectedFinanceMonth,memo:selectedMemoKey,settingsTab,projectDetail:projectDetailOpen,query:searchQuery});
  el('weatherChip').onclick = () => { showView('foundation'); setSettingsTab('app'); renderAll(); };
  const localSearch = () => {
    searchQuery = (el('searchPageInput')?.value || el('headerSearch')?.value || '').trim();
    aiSearch = {query: '', answer: '', loading: false, error: ''}; renderAll();
  };
  el('searchPageSubmit').onclick = localSearch;
  el('topSearchSubmit').onclick = () => { searchQuery = el('headerSearch').value.trim(); showView('search'); renderAll(); };
  el('headerSearch').onkeydown = event => { if (event.key === 'Enter') { event.preventDefault(); el('topSearchSubmit').click(); } };
  el('searchPageInput').onkeydown = event => { if (event.key === 'Enter') { event.preventDefault(); localSearch(); } };
  const firstUse = !store.current;
  if (firstUse) await saveState();
  renderPlannerSaveStatus(); await window.freeOpeningReady; hideBootScreen();
  window.setTimeout(() => window.freeLearning?.init({firstUse}), 0);
  void navigator.storage?.persisted?.().then(value => { el('freeStorageProtection').textContent = value ? '저장 공간 보호가 적용되어 있습니다. 파일 백업도 보관하세요.' : '파일 백업으로 기기 기록을 보관하세요.'; }).catch(() => {});
  scheduleIdleTask(() => setupWeather({persist: false}), 1800);
}
