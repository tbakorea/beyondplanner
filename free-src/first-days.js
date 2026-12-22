/* Presentation only: examples never enter planner state, history or backups. */
window.freeLearning = (() => {
  const KEY = 'beyondFree.learning.v1', DAY = 86400000, DAYS = 5;
  let initialized = false, record = null, manual = false, expanded = false;
  let feature = 0, queued = false, timer = 0, signature = '', card;
  let tipField = null, tip = null, mutedField = null;
  const examples = new Map();
  const ko = () => getAppLanguage() === 'ko';
  const copy = (a, b) => ko() ? a : b;
  const features = () => [
    [copy('중요한 일과 시간을 한눈에', 'Priorities meet your calendar'), copy('A 업무를 먼저 정하고, 업무 이름에 14:00처럼 시간을 적으면 시간표에도 연결됩니다.', 'Choose an A priority. Add a time such as 14:00 to its name to connect it to your schedule.'), 'task', copy('업무 입력해 보기', 'Try a priority')],
    [copy('반복되는 일은 한 번만', 'Set recurring work once'), copy('매주·매월 반복되는 일은 반복업무로 등록하세요. 해당 날짜의 우선업무에 나타납니다.', 'Set a weekly or monthly repeat. It appears in priorities on the relevant dates.'), 'repeat', copy('반복업무 살펴보기', 'Explore repeats')],
    [copy('이번 주의 초점을 오늘의 실행으로', 'Bring your week into today'), copy('주간 초점에서 큰 방향을 정하고, 오늘의 우선업무로 실행할 일을 좁혀보세요.', 'Set a direction in Weekly Focus, then choose today’s concrete priorities.'), 'week', copy('주간 초점 열기', 'Open Weekly Focus')],
    [copy('Money도 실행 계획과 함께', 'Keep Money in the plan'), copy('지출과 입금 일정을 Money에 정리하고, 필요한 항목을 오늘의 업무와 연결하세요.', 'Organize payments and income in Money and connect relevant items to your daily work.'), 'money', copy('Money 살펴보기', 'Explore Money')],
    [copy('가입 없이, 인터넷 없이도', 'No account. Ready offline.'), copy('기록은 이 기기에 저장합니다. 오프라인 준비 후 자료·백업 메뉴에서 파일도 보관하세요. 다른 기기와 자동으로 연동되지 않습니다.', 'Records stay on this device. Finish offline setup and keep a file from Records & backup. Other devices do not sync automatically.'), 'device', copy('기기 저장·설치 열기', 'Open device & install')],
  ];
  function read() {
    try {
      const value = JSON.parse(freePreferences.getItem(KEY) || 'null');
      return value && Number.isFinite(value.startedAt) && value.startedAt > 0 ? value : null;
    } catch { return null; }
  }
  function enabled() {
    const age = record ? Date.now() - record.startedAt : -1;
    return manual || Boolean(record && !record.dismissed && age >= 0 && age < DAYS * DAY);
  }
  function store() { if (record) freePreferences.setItem(KEY, JSON.stringify(record)); }
  function restoreExamples() {
    for (const [field, original] of examples) {
      if (field.getAttribute('placeholder') === original.hint) {
        if (original.placeholder === null) field.removeAttribute('placeholder');
        else field.setAttribute('placeholder', original.placeholder);
      }
      field.removeAttribute('data-free-example');
    }
    examples.clear();
  }
  function placeholders() {
    restoreExamples();
    if (!enabled() || isLocked || isPrivacyBlind || iso(selectedDate) !== iso(todayInPlanner())) return;
    const fields = [
      ['#taskBoard .task-text-input', copy('예: 견적 확인', 'e.g. Review quote')],
      ['#appointmentList input, #appointmentList textarea', copy('예: 집중 시간', 'e.g. Focus time')],
      ['.weekly-priority-text', copy('예: 이번 주 계약 마무리', 'e.g. Finish this week’s contract')],
      ['[data-day-field="wins"]', copy('예: 가장 중요한 일을 마쳤어요', 'e.g. Finished my most important task')],
    ];
    for (const [selector, hint] of fields) {
      const field = [...document.querySelectorAll(selector)].find(node => !node.value.trim() && !node.readOnly && !node.disabled);
      if (!field) continue;
      examples.set(field, {placeholder: field.getAttribute('placeholder'), hint});
      field.placeholder = hint; field.dataset.freeExample = 'true';
    }
  }
  function clearTip() {
    if (tipField) {
      const ids = (tipField.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && id !== 'freeLearningTip');
      if (ids.length) tipField.setAttribute('aria-describedby', ids.join(' '));
      else tipField.removeAttribute('aria-describedby');
    }
    tip?.remove(); tip = null; tipField = null;
  }
  function fieldTip() {
    const field = document.activeElement;
    if (mutedField && mutedField !== field) mutedField = null;
    if (!enabled() || isLocked || isPrivacyBlind || field === mutedField || iso(selectedDate) !== iso(todayInPlanner())) { clearTip(); return; }
    let panel, text;
    if (field?.matches('#taskBoard .task-text-input, #taskBoard .priority-select')) {
      panel = field.closest('.day-task-panel');
      text = copy('A는 오늘의 핵심, B는 중요한 보조, C는 여유가 있을 때. 업무 하나부터 시작하세요.', 'A is essential, B supports it, C is optional. Start with one task.');
    } else if (field?.matches('#appointmentList input, #appointmentList textarea')) {
      panel = field.closest('.day-schedule-panel');
      text = copy('중요한 일에 시간을 먼저 잡아주세요. 업무 이름에 시간을 적어도 시간표에 연결됩니다.', 'Reserve time for important work first. A time in a task name also connects it to the schedule.');
    } else if (field?.matches('[data-day-field="wins"], [data-day-field="record"], [data-day-field="lesson"]')) {
      panel = field.closest('.day-memo-panel');
      text = copy('길게 쓰지 않아도 좋아요. 오늘 끝낸 일이나 배운 점 한 줄이면 충분합니다.', 'One line is enough: what you finished or learned today.');
    }
    if (!panel || !text || field.readOnly) { clearTip(); return; }
    if (tipField === field && tip?.textContent === text) return;
    clearTip(); tip = document.createElement('p'); tip.id = 'freeLearningTip';
    tip.className = 'free-learning-tip'; tip.setAttribute('role', 'note'); tip.textContent = text;
    panel.querySelector('.panel-title-row')?.after(tip);
    tipField = field;
    const ids = new Set((field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
    ids.add(tip.id); field.setAttribute('aria-describedby', [...ids].join(' '));
  }
  function step() {
    const day = state.days[iso(todayInPlanner())] || {};
    const tasks = Object.values(day.tasks || {}).flat().some(task => String(task.text || '').trim());
    const time = Object.values(day.appointments || {}).some(value => String(value || '').trim());
    const review = ['wins', 'record', 'lesson'].some(key => String(day[key] || '').trim());
    return {done: [tasks, time, review], index: !tasks ? 0 : !time ? 1 : !review ? 2 : 3};
  }
  function refresh() {
    queued = false;
    if (!initialized) return;
    placeholders(); fieldTip();
    const visible = enabled() && !isLocked && !isPrivacyBlind && getActiveViewName() === 'day' && iso(selectedDate) === iso(todayInPlanner());
    const wasVisible = !card.hidden; card.hidden = !visible;
    if (!visible) { if (wasVisible) scheduleClassicViewportFit(); return; }
    // Do not move a keyboard user's work while typing or composing Korean.
    if (isTextEntryPlannerTarget() && signature) return;
    const status = step(), items = features(), item = items[feature];
    const age = record ? Date.now() - record.startedAt : 0;
    const day = Math.max(1, Math.min(DAYS, Math.floor(age / DAY) + 1));
    const next = JSON.stringify([ko(), status, manual, day, feature, expanded]);
    if (signature === next) return;
    signature = next;
    const titles = [copy('중요한 일에 집중하는 하루.', 'Make room for what matters.'), copy('중요한 일에 시간을 잡아주세요.', 'Give important work a time.'), copy('오늘의 한 줄이 내일을 바꿔요.', 'One line makes tomorrow clearer.'), copy('오늘의 흐름이 완성됐어요.', 'Your daily flow is ready.')];
    const details = [copy('업무 하나를 적고 중요도를 골라보세요. 중요한 일과 시간을 한 화면에서 정리합니다.', 'Write one task and choose its priority. Keep important work and time in one view.'), copy('시간표에 실행할 시간을 적어보세요. 업무 이름에 14:00처럼 적어도 연결됩니다.', 'Reserve a time in the schedule, or put a time such as 14:00 in a task name.'), copy('완료한 일이나 배운 점을 짧게 남겨보세요. 실행과 회고가 이어집니다.', 'Note one thing you finished or learned. Connect action with reflection.'), copy('중요한 일 → 시간 → 회고. 나에게 맞는 하루를 이어가세요.', 'Priority → time → reflection. Keep building a day that works for you.')];
    const actions = [copy('첫 업무 입력', 'Write a priority'), copy('시간표에 배치', 'Set a time'), copy('한 줄 회고 쓰기', 'Write a reflection'), copy('시작 안내 마치기', 'Finish introduction')];
    const focused = card.contains(document.activeElement) ? document.activeElement.dataset.learnAction : '';
    card.innerHTML = `
      <div class="free-learning-heading"><small>BEYOND · ${escapeHtml(manual ? copy('사용 가이드', 'QUICK GUIDE') : copy(`처음 ${day}/5일`, `DAY ${day} OF 5`))}</small>
        <button class="free-learning-close" type="button" data-learn-action="dismiss" aria-label="${escapeAttr(copy('시작 안내 그만 보기', 'Dismiss introduction'))}">×</button></div>
      <h3 id="freeLearningTitle">${escapeHtml(titles[status.index])}</h3><p>${escapeHtml(details[status.index])}</p>
      <ol class="free-learning-steps" aria-label="${escapeAttr(copy('하루의 흐름', 'Daily flow'))}">${[copy('우선업무', 'Priorities'), copy('시간', 'Time'), copy('회고', 'Reflect')].map((label, index) => `<li class="${status.done[index] ? 'is-done' : ''}" ${status.index === index ? 'aria-current="step"' : ''}><span aria-hidden="true">${status.done[index] ? '✓' : index + 1}</span>${escapeHtml(label)}${status.done[index] ? `<span class="free-sr-only">${escapeHtml(copy(' 완료', ' complete'))}</span>` : ''}</li>`).join('')}</ol>
      <div class="free-learning-actions"><button type="button" data-learn-action="start">${escapeHtml(actions[status.index])}</button><button type="button" data-learn-action="features" aria-expanded="${expanded}" aria-controls="freeLearningFeatures">${escapeHtml(expanded ? copy('특징 접기', 'Less') : copy('앱의 특징 둘러보기', 'Explore Beyond'))}</button></div>
      <div id="freeLearningFeatures" class="free-learning-feature" ${expanded ? '' : 'hidden'}>
        <strong>${escapeHtml(item[0])}</strong><p>${escapeHtml(item[1])}</p>
        <div><button type="button" data-learn-action="feature">${escapeHtml(item[3])}<span aria-hidden="true"> →</span></button><nav aria-label="${escapeAttr(copy('앱 특징 이동', 'Browse features'))}"><button type="button" data-learn-action="previous" aria-label="${escapeAttr(copy('이전 특징', 'Previous feature'))}">‹</button><span aria-live="polite">${feature + 1}/5</span><button type="button" data-learn-action="next" aria-label="${escapeAttr(copy('다음 특징', 'Next feature'))}">›</button></nav></div>
      </div>`;
    if (focused) card.querySelector(`[data-learn-action="${focused}"]`)?.focus({preventScroll: true});
    scheduleClassicViewportFit();
  }
  function schedule() {
    if (!initialized || queued) return;
    queued = true; requestAnimationFrame(refresh);
  }
  function dismiss() {
    manual = false;
    if (record) { record.dismissed = true; store(); }
    expanded = false; signature = ''; clearTip(); restoreExamples(); schedule();
  }
  function armTimer() {
    clearTimeout(timer);
    if (!record || record.dismissed) return;
    const age = Date.now() - record.startedAt;
    if (age < 0 || age >= DAYS * DAY) return;
    const next = Math.min(DAYS * DAY - age, DAY - age % DAY);
    timer = window.setTimeout(() => { feature = Math.min(4, Math.floor((Date.now() - record.startedAt) / DAY)); signature = ''; schedule(); armTimer(); }, next + 20);
  }
  function open() {
    manual = true; expanded = false; signature = '';
    document.querySelector('.top-more-menu')?.removeAttribute('open');
    document.activeElement?.blur(); selectedDate = todayInPlanner(); showView('day');
    renderAll(); refresh();
    card.scrollIntoView({block: 'nearest'}); card.querySelector('[data-learn-action="start"]')?.focus({preventScroll: true});
  }
  function start(action) {
    // Stay in the current Today DOM: showView queues a second render that can
    // replace the focused input. Synchronous focus also retains iOS activation.
    document.activeElement?.blur();
    if (action === 'review') {
      scrollDayPanel('memo', 'auto');
      document.querySelector('[data-day-field="wins"]')?.focus({preventScroll: true});
    } else {
      scrollDayPanel('main', 'auto');
      setMobileDayFocusMode(action === 'task' ? 'tasks' : 'schedule');
      const selector = action === 'task' ? '#taskBoard .task-text-input' : '#appointmentList input, #appointmentList textarea';
      const fields = [...document.querySelectorAll(selector)];
      (fields.find(field => !field.value.trim()) || fields[0])?.focus({preventScroll: true});
    }
  }
  function init({firstUse}) {
    if (initialized) return;
    initialized = true; record = read();
    if (!record && firstUse) { record = {startedAt: Date.now(), dismissed: false}; store(); freePreferences.setItem(ONBOARDING_COLLAPSED_KEY, '1'); }
    if (record) document.body.dataset.freeLearning = 'enrolled';
    card = document.createElement('section'); card.id = 'freeLearningCard';
    card.className = 'free-learning-card'; card.hidden = true;
    card.setAttribute('aria-labelledby', 'freeLearningTitle');
    el('onboardingPanel').before(card);
    feature = record ? Math.max(0, Math.min(4, Math.floor((Date.now() - record.startedAt) / DAY))) : 0;
    el('freeLearningButton').onclick = open;
    card.onclick = event => {
      const action = event.target.closest('[data-learn-action]')?.dataset.learnAction;
      if (action === 'dismiss') { dismiss(); return; }
      if (action === 'features') expanded = !expanded;
      if (action === 'previous') feature = (feature + 4) % 5;
      if (action === 'next') feature = (feature + 1) % 5;
      if (action === 'start') {
        const index = step().index;
        if (index === 3) dismiss(); else start(['task', 'schedule', 'review'][index]);
      }
      if (action === 'feature') {
        const target = features()[feature][2];
        if (target === 'task') start('task');
        if (target === 'repeat') openRepeatManager('list');
        if (target === 'week') handleOnboardingAction('week');
        if (target === 'money') showView('notes');
        if (target === 'device') {
          document.querySelector('.top-more-menu').open = true; el('freeDeviceTools').open = true;
          el('freeInstallButton').focus();
        }
      }
      schedule();
    };
    for (const event of ['input', 'change', 'focusin', 'focusout', 'click']) document.addEventListener(event, schedule);
    document.addEventListener('focusout', event => { if (event.target === mutedField) mutedField = null; });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && tip) { mutedField = tipField; clearTip(); } });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { schedule(); armTimer(); } });
    window.addEventListener('pageshow', schedule);
    window.addEventListener('focus', () => { schedule(); armTimer(); });
    renderOnboarding(ensureDay()); refresh(); armTimer();
  }
  return {init, schedule, open};
})();
