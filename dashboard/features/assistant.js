// The assistant stages proposals only. All writes use the planner's existing save queue.
(() => {
  "use strict";
  if (typeof el !== "function") return;
  const dialog = el("assistant");
  const ui = name => el("assist" + name);
  const content = ui("Content"), input = ui("Input");
  const dayKey = () => iso(selectedDate);
  const status = message => { ui("Status").textContent = message; };
  const amount = n => Number(n).toLocaleString("ko-KR") + "원";
  const labels = {task:"업무", priority:"중요도", schedule:"일정", memo:"메모", income:"수입", expense:"지출", delegate:"위임"};
  const validDate = d => typeof d === "string" && isValidIsoDate(d) && iso(parseDate(d)) === d;
  const shift = (d, n) => {
    const next = parseDate(d);
    next.setDate(next.getDate() + n);
    return iso(next);
  };
  const openTask = t => t.text?.trim() && !shouldStrikeTask(t);
  const clean = text => String(text || "").trim().toLowerCase().replace(/\s+/g, " ");
  const tasks = () => getDayTaskSnapshots(dayKey()).filter(t => t.text?.trim());
  const projects = () => (state.projects?.items || []).filter(p => p.title && p.status !== "완료");
  const goals = () => [...(state.weeks?.[weekKey()]?.priorities || []).filter(p => !p.done).map(p => p.text),
    ...(state.year?.goals || [])].filter(Boolean).slice(0, 10);
  const appointments = key => Object.entries(state.days[key]?.appointments || {}).filter(([,v]) => v?.trim()).sort();
  let actor, date, revision, rows = [], controller, recognition, voice, generation = 0;
  const ready = () => dialog.open && !isLocked && !isPrivacyBlind && actor === getAuthSession()?.email
    && date === dayKey() && canPersistDerivedState();
  const version = () => [plannerMutationSeq, lastServerUpdatedAt, dayKey()].join("|");
  function node(tag, text, parent = content, cls = "") {
    const child = document.createElement(tag);
    child.className = cls;
    child.textContent = text;
    parent.append(child);
    return child;
  }
  function button(text, run, parent = content) {
    const b = node("button", text, parent, "entry");
    b.onclick = run;
    return b;
  }
  function reset(message = "") {
    generation++;
    controller?.abort();
    controller = null;
    ui("Ask").disabled = false;
    rows = [];
    content.replaceChildren();
    ui("Apply").hidden = true;
    status(message);
    dialog.querySelector("main").scrollTop = 0;
    dialog.querySelectorAll("nav button").forEach(b => b.removeAttribute("aria-current"));
  }
  function jump(view, key) {
    dialog.close();
    if (key && validDate(key)) openDailyPageForDate(parseDate(key));
    else showView(view);
  }
  function ranked() {
    const identity = buildCoachingIdentity();
    const terms = goals().flatMap(g => clean(g).split(/\s+/)).filter(w => w.length >= 2);
    return [...tasks(), ...getCarryoverTasks(selectedDate)].filter(openTask).map(t => {
      const goal = terms.find(word => clean(t.text).includes(word));
      const due = /마감|제출|긴급|오늘|납부/.test(t.text);
      const hit = matchCoachingIdentity(t, identity);
      const score = (t.priority === "A" ? 4 : t.priority === "B" ? 2 : 0) + (goal ? 3 : 0) + (due ? 4 : 0) + (hit && !hit.review ? 3 : 0);
      return {...t, score, why:[hit && (hit.review ? "기준 확인 필요 · " : "나의 기준 연결 후보 · ") + hit.criterion.text.slice(0, 50), goal && "목표 · " + goal, due && "마감 표현", t.date < date && "이월 " + t.date]
        .filter(Boolean).join(" · ") || "현재 중요도 " + t.priority};
    }).sort((a,b) => b.score - a.score);
  }
  function flow(days) {
    const end = shift(date, days - 1);
    const list = [];
    const months = new Set(Array.from({length:days}, (_,i) => shift(date,i).slice(0,7)));
    for (const month of months) {
      function add(item, fixed) {
        const key = getMoneyItemDate(item, month);
        if (!item.title || !key || key < date || key > end || item.status === "완료") return;
        if (fixed && (key < item.startDate || (item.repeatEndMode === "date" && item.repeatEndDate && key > item.repeatEndDate))) return;
        const id = fixed ? item.id + "-" + month : item.id;
        if (getDayTaskSnapshots(key).some(t => t.financeItemId === id && isTaskCompleted(t))) return;
        list.push({key, item});
      }
      (state.finance?.months?.[month] || []).forEach(i => add(i,false));
      (state.finance?.fixed || []).forEach(i => add(i,true));
    }
    return list.sort((a,b) => a.key.localeCompare(b.key));
  }
  function money() {
    reset();
    const list = flow(30);
    const visible = moneyAmountsVisible();
    for (const days of [7,30]) {
      const subset = list.filter(r => r.key < shift(date, days));
      const total = type => subset.reduce((n,{item}) => n + (item.type === type ? parseMoneyAmount(item.amount) : 0),0);
      node("h3", days + "일 예정 · " + subset.length + "건");
      if (visible) node("p", "수입 " + amount(total("수입")) + "  −  지출 " + amount(total("지출")) + "\n순유입 " + amount(total("수입") - total("지출")));
    }
    node("small", visible ? "예정액 기준 · 잔액 제외 · 금액 미입력은 합계에서 제외" : "Money에서 금액 숨김을 사용 중입니다.");
    const seen = new Set();
    list.forEach(({key,item}) => {
      const id = [key,item.type,clean(item.title),parseMoneyAmount(item.amount)].join("|");
      node("div", key + "  " + item.type + " · " + item.title +
        (visible ? (item.amount ? "  " + amount(parseMoneyAmount(item.amount)) : " · 금액 미입력") : "") +
        (seen.has(id) ? " · 중복 확인" : ""), content, "entry");
      seen.add(id);
    });
    button("Money 열기", () => jump("notes"));
  }
  function records(query) {
    const words = clean(query).split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 2).map(w => w.replace(/(에서|에게|은|는|을|를|와|과|이|가)$/,""));
    if (!words.length) return [];
    const found = [];
    function take(key, label, text, view = "day") {
      if (!text) return;
      const s = clean(key + " " + label + " " + text);
      const score = words.filter(w => w && s.includes(w)).length;
      if (score) found.push({key,label,text:String(text).slice(0,400),score,view});
    }
    for (const [key,day] of Object.entries(state.days)) {
      getDayTaskSnapshots(key).filter(t => !t.financeItemId).forEach(t => take(key,t.status,t.text + " " + (t.delegate || "")));
      appointments(key).forEach(([time,text]) => take(key,time,text));
      for (const field of ["memo","record","wins","lesson","carry"]) take(key,"메모",day[field]);
    }
    for (const p of state.projects?.items || []) take("", "프로젝트", [p.title,p.nextAction,p.notes].join(" "), "projects");
    for (const [month,items] of Object.entries(state.finance?.months || {})) {
      items.filter(i => i.title).forEach(i => take(getMoneyItemDate(i,month) || month,i.type,
        i.title + (moneyAmountsVisible() ? " " + i.amount : ""), "notes"));
    }
    return found.sort((a,b) => b.score - a.score || b.key.localeCompare(a.key)).slice(0,20);
  }
  function patterns() {
    const start = shift(date,-56);
    const stats = {};
    for (const key of Object.keys(state.days).filter(k => k >= start && k < date)) {
      for (const task of getDayTaskSnapshots(key).filter(t => t.text && !["취소","위임"].includes(t.status))) {
        const slot = extractTaskTimeHint(task.text);
        const group = slot ? (slot.slot < '12:00' ? "오전" : "오후") : "시간 미지정";
        const s = stats[group] ||= {done:0,total:0};
        s.total++;
        if (isTaskCompleted(task)) s.done++;
      }
    }
    return Object.entries(stats).map(([group,s]) => group + " " + s.done + "/" + s.total + "건 완료");
  }
  function showToday() {
    const list = ranked();
    node("h3","먼저 할 일");
    if (!list.length) node("p","등록된 미완료 업무가 없습니다.");
    list.slice(0,3).forEach((t,i) => node("small", t.why, node("div", (i+1) + "   " + t.text, content, "entry")));
    if (list.length > 3) button("나머지 " + (list.length-3) + "건 보기", () => jump("day"));
    node("h3","시간표");
    appointments(date).forEach(([slot,text]) => node("div",slot+"    "+text,content,"entry"));
    if (!appointments(date).length) node("p","예정된 일정이 없습니다.");
    button("하루 마감 초안", () => {
      const done = tasks().filter(isTaskCompleted).map(t => t.text);
      preview([{kind:"memo",date,text:"완료 · " + (done.join(", ") || "없음") + "\n다음 행동 · " + (list[0]?.text || "내일 계획 점검")}],"오늘 메모 끝에 추가합니다.");
    });
    button("목표와 실행 패턴", () => {
      reset("최근 8주 · 업무에 적힌 시간대 기준입니다. 실제 작업 시간과 다를 수 있습니다.");
      node("p",patterns().join("\n") || "분석할 과거 업무가 없습니다.");
      goals().forEach(g => {
        const words = clean(g).split(/\s+/).filter(w => w.length > 1);
        const matched = list.filter(t => words.some(w => clean(t.text).includes(w)));
        button(g + "\n" + (matched.map(t => t.text).slice(0,3).join(", ") || "같은 단어를 포함한 업무 없음 · 행동 제안 받기"),
          () => {input.value = g + " 목표의 첫 행동을 한 가지 업무로 제안해줘"; input.focus();});
      });
    });
  }
  function delegation() {
    reset("위임 상태의 기록입니다. 연락 문구만 작성하며 자동 전송하지 않습니다.");
    const seen = new Set();
    for (const key of Object.keys(state.days).sort().reverse()) {
      for (const t of getDayTaskSnapshots(key).filter(t => t.text && t.status === "위임")) {
        if (t.id && seen.has(t.id)) continue;
        seen.add(t.id || t);
        const card = node("div", key + " · " + (t.delegate || "담당자 미지정") + "\n" + t.text,content,"entry");
        button("확인 문구 작성", () => {
          input.value = (t.delegate || "담당자") + "님, " + t.text + " 진행 상황과 완료 예정일을 알려주시겠어요?";
          input.focus();
        },card);
        button("후속 업무 추가", () => preview([{kind:"task",date,priority:"B",text:(t.delegate || "")+" 진행 확인 · "+t.text}]),card);
      }
    }
    if (!seen.size) node("p","위임한 업무가 없습니다.");
  }

  // Reserve whole grid intervals, including every covered cell of a merged block.
  function grid(key) {
    const day = state.days[key] || {scheduleUnit:getEffectiveScheduleUnit(key),appointments:{}};
    const slots = getScheduleSlotsForDay(day);
    const unit = getScheduleSlotIntervalMinutes(slots);
    const busy = new Set(slots.filter(s => day.appointments?.[s]?.trim() ||
      getAppointmentSpan(day,s) > 1 || isCoveredAppointmentSlot(day,s,slots)));
    const now = new Date();
    function reserve(start, minutes, from = "") {
      const index = slots.indexOf(start);
      const span = Math.max(1,Math.ceil(minutes/unit));
      const block = slots.slice(index,index+span);
      if (index < 0 || block.length !== span || block.some(s => busy.has(s)) || start < from ||
          (key === iso(now) && slotToMinutes(start) < now.getHours()*60+now.getMinutes())) return 0;
      block.forEach(s => busy.add(s));
      return span;
    }
    return {slots,unit,reserve};
  }
  function allocate() {
    reset();
    const {unit,slots} = grid(date);
    const prefs = node("div","",content,"assistTools");
    const start = node("select","",prefs);
    start.setAttribute("aria-label","시작 시각");
    slots.forEach(s => start.add(new Option(s,s)));
    const now = new Date();
    start.value = slots.find(s => date !== iso(now) || slotToMinutes(s) >= now.getHours()*60+now.getMinutes()) || slots.at(-1);
    const duration = node("select","",prefs);
    duration.setAttribute("aria-label","기본 소요 시간");
    for (let n = unit; n <= 180; n += unit) duration.add(new Option(n+"분", String(n)));
    const occupied = appointments(date).map(([,v]) => clean(v));
    const candidates = ranked().filter(t => !extractTaskTimeHint(t.text) && !occupied.some(v => v.includes(clean(t.text))));
    node("small","확정·병합 일정은 보호합니다. 시작 시각을 바꾸면 남은 업무를 다시 배치합니다.");
    const choices = candidates.map((t,i) => {
      const label = node("label","",content);
      const check = node("input","",label);
      check.type = "checkbox";
      check.checked = i < 3;
      node("span",t.text + " · " + t.why,label);
      return {check,t};
    });
    if (!choices.length) return status("새로 배치할 업무가 없습니다.");
    const plan = button("빈 시간에 배치", () => {
      const available = grid(date), list = [], missed = [];
      for (const {check,t} of choices) {
        if (!check.checked) continue;
        const minutes = Number(duration.value);
        const time = slots.find(s => available.reserve(s,minutes,start.value));
        if (time && list.length < 24) list.push({kind:"schedule",date,time,minutes,text:t.text,reason:t.why});
        else missed.push(t.text);
      }
      if (!list.length) return status("선택한 업무 또는 남은 빈 시간이 없습니다.");
      preview(list, missed.length ? "미배치 · "+missed.join(", ") : "빈 시간에만 추가합니다.");
    });
    prefs.after(plan);
  }
  function checkDraft(item, grids, seen) {
    const {kind, text, date:key, priority} = item;
    if (!Object.hasOwn(labels,kind) || typeof text !== "string" || !text.trim() || text.length > 1500) return "항목 내용을 확인하세요.";
    if (!validDate(key) || key > shift(iso(todayInPlanner()),3650)) return "날짜를 확인하세요.";
    if (key < iso(todayInPlanner()) && (key !== date || isDailyEditLocked(key) || !["memo","priority"].includes(kind))) return "과거 날짜는 보존 전 메모와 중요도만 수정할 수 있습니다.";
    if (["task","priority","delegate"].includes(kind) && !["A","B","C"].includes(priority)) return "중요도를 확인하세요.";
    const matches = getDayTaskSnapshots(key).filter(t => clean(t.text) === clean(text));
    const id = JSON.stringify([key,kind === "delegate" ? "task" : kind,clean(text),item.time || ""]);
    if (seen.has(id)) return "같은 제안이 있습니다.";
    seen.add(id);
    switch (kind) {
      case "priority":
        if (key !== date || matches.length !== 1 || !openTask(matches[0])) return "해당 날짜에 동일한 미완료 업무 1건이 필요합니다.";
        item.taskId = matches[0].id;
        item.before = matches[0].priority;
        break;
      case "task": case "delegate":
        if (matches.length) return "같은 날짜에 이미 있는 업무입니다.";
        if (kind === "delegate" && !item.owner?.trim()) return "담당자가 필요합니다.";
        if (extractTaskTimeHint(text)) return "업무에서 시간 표기를 빼고 일정으로 별도 입력하세요.";
        break;
      case "memo":
        if (state.days[key]?.memo?.includes(text)) return "이미 있는 메모입니다.";
        break;
      case "schedule": {
        const g = grids[key] ||= grid(key);
        if (!Number.isInteger(item.minutes) || item.minutes < 0 || item.minutes > 720) return "소요 시간을 확인하세요.";
        item.span = g.reserve(item.time, item.minutes);
        if (!item.span) return "빈 시간표 칸을 선택하세요. 지난 시간·병합·중복은 사용할 수 없습니다.";
        item.duration = item.span*g.unit;
        break;
      }
      case "income": case "expense":
        if (!Number.isSafeInteger(item.amount) || item.amount <= 0) return "양의 원화 금액이 필요합니다.";
        if ((state.finance?.months?.[key.slice(0,7)] || []).some(r => getMoneyItemDate(r,key.slice(0,7)) === key &&
          clean(r.title) === clean(text) && r.type === labels[kind])) return "같은 날 이미 등록된 자금 항목입니다.";
        break;
    }
    return "";
  }
  function validate() {
    const grids = {}, seen = new Set();
    let count = 0, valid = true;
    for (const row of rows) {
      const {check,item,note} = row;
      const error = check.checked ? checkDraft(item,grids,seen) : "";
      if (check.checked) count++;
      note.textContent = error || (check.checked && item.kind === "schedule" ? item.duration+"분 · " : "") + (item.reason || "");
      note.style.color = error ? "#a3332c" : "";
      if (error) valid = false;
    }
    ui("Apply").disabled = !valid || !count;
    ui("Apply").textContent = count+"건 적용";
    return valid && count > 0;
  }
  function preview(items, message = "선택한 항목만 반영합니다.") {
    reset(message);
    revision = version();
    for (const raw of items) {
      if (!raw || !Object.hasOwn(labels,raw.kind) || typeof raw.text !== "string") continue;
      const item = {...raw,text:raw.text.trim(),owner:String(raw.owner || "").trim()};
      const card = node("div","",content,"entry");
      const label = node("label","",card);
      const check = node("input","",label);
      check.type = "checkbox";
      check.checked = true;
      check.onchange = validate;
      const prev = item.kind === "priority" && tasks().find(t => t.text === item.text);
      const tags = [labels[item.kind], prev && prev.priority+" →", ["priority","task","delegate"].includes(item.kind) && item.priority,
        item.kind === "delegate" && item.owner, ["income","expense"].includes(item.kind) && amount(item.amount),
        item.project && "관련 제안 · " + item.project].filter(Boolean);
      node("strong",tags.join(" "),label);
      const field = (type,key,title) => {
        const control = node("input","",card);
        control.type = type;
        control.setAttribute("aria-label",title);
        control.value = item[key] || "";
        control.oninput = () => {
          item[key] = control.value.trim();
          validate();
        };
      };
      if (item.kind === "priority") node("p",item.text,card);
      else {
        field("text","text","내용");
        field("date","date","날짜");
        if (item.kind === "schedule") field("time","time","시간");
      }
      rows.push({check,item,note:node("small","",card)});
    }
    ui("Apply").hidden = rows.length === 0;
    validate();
    ui("Status").scrollIntoView({block:"nearest"});
  }
  function write(item) {
    const {date:key,kind,priority,text,time} = item;
    const day = ensureDay(key);
    if (kind === "schedule") {
      if (!grid(key).reserve(time,item.minutes)) throw Error();
      day.appointments[time] = text;
      if (item.span > 1) day.appointmentMerges[time] = item.span;
    } else if (kind === "memo") {
      day.memo = [day.memo,text].filter(Boolean).join("\n");
    } else if (kind === "income" || kind === "expense") {
      const month = key.slice(0,7);
      const entry = {...emptyMoneyItem(labels[kind]),title:text,amount:String(item.amount),dueDay:String(Number(key.slice(-2)))};
      state.finance ||= createFinanceState();
      if (!state.finance.months) normalizeFinanceState(state.finance);
      (state.finance.months[month] ||= []).push(entry);
      linkMoneyItemToTask(entry,month,entry.id,false);
    } else if (kind === "priority") {
      const loc = findCurrentTaskLocation(day,{id:item.taskId},"",-1,{normalize:false});
      if (!loc || loc.priority !== item.before || !openTask(loc.task)) throw Error();
      loc.task.priority = priority;
      loc.task.priorityUnset = false;
      stampTaskLifecycleMutation(loc.task);
      alignDailyTaskPriorityLocations(day);
    } else {
      if (getDayTaskSnapshots(key).some(t => clean(t.text) === clean(text))) throw Error();
      const t = addTaskToDate(key,text,priority);
      if (kind === "delegate") Object.assign(t,{status:"위임",delegate:item.owner});
      stampTaskLifecycleMutation(t);
    }
  }
  ui("Apply").onclick = () => {
    if (!ready() || revision !== version()) return reset("기록이 변경되었거나 동기화 중입니다. 다시 제안받으세요.");
    if (!validate()) return;
    const selected = rows.filter(r => r.check.checked);
    captureUndo("AI Assistant 일괄 적용");
    try {
      selected.forEach(r => write(r.item));
    } catch {
      state = pendingUndoAction.state;
      pendingUndoAction = null;
      invalidateCarryoverTaskCache();
      return reset("일정 또는 업무 충돌로 전체 변경을 취소했습니다.");
    }
    saveState({fastSave:true});
    dialog.close();
    renderAll();
    const savedSeq = plannerMutationSeq, owner = actor, base = state;
    pendingUndoAction.assistantGuard = () => owner === getAuthSession()?.email && canPersistDerivedState() &&
      !isLocked && !isPrivacyBlind && savedSeq === plannerMutationSeq && state === base;
    showUndoNotice("AI Assistant · "+selected.length+"건 반영");
  };

  function contextFor(query,live = false) {
    const ctx = {identity:buildCoachingIdentity(),selectedDate:date,today:iso(todayInPlanner())};
    if (ui("Day").checked) {
      ctx.tasks = tasks().filter(t => !t.financeItemId).slice(0,30).map(t => [t.priority,t.text,t.status]);
      ctx.schedule = appointments(date);
      ctx.goals = goals();
    }
    if (!live && ui("History").checked) {
      ctx.matches = records(query).filter(r => r.view !== "notes").slice(0,10);
      ctx.patterns = patterns();
    }
    if (!live && ui("Project").checked) ctx.projects = projects().slice(0,15).map(p => [p.title,p.nextAction,p.dueDate]);
    if (JSON.stringify(ctx).length > 14000) throw Error("선택한 자료가 많습니다. 자료 범위를 줄여주세요.");
    return ctx;
  }
  async function request(body, signal) {
    if (!ready()) throw Error("계정과 저장 상태를 확인해주세요.");
    const response = await fetch("/api/ask",{method:"POST",signal,
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+getAuthSession().accessToken},
      body:JSON.stringify(body)});
    const data = await response.json();
    if (!response.ok) throw Error(data.error || "연결 실패");
    return data;
  }
  function readFile(file) {
    return new Promise((resolve,reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(Error("첨부를 읽을 수 없습니다."));
      reader.readAsDataURL(file);
    });
  }
  async function ask(prompt) {
    const file = ui("Upload").files[0];
    const question = prompt || input.value.trim() || (file ? "자료를 요약하고 명확한 업무와 금액만 추출해줘" : "");
    if (!question) return status("요청을 입력하거나 사진·PDF를 첨부하세요.");
    if (file && !confirm("선택한 파일을 OpenAI에 전송해 분석할까요? 문서에 포함된 개인정보를 먼저 확인하세요.")) return;
    reset("초안 작성 중…");
    controller = new AbortController();
    const token = generation, start = version(), signal = controller.signal;
    const timer = setTimeout(() => { if (token === generation) reset("응답 대기 시간이 지났습니다."); },55000);
    ui("Ask").disabled = true;
    try {
      const context = contextFor(question);
      const attachment = file ? await readFile(file) : undefined;
      if (token !== generation) return;
      const result = await request({mode:"plan",question,context,attachment},signal);
      if (token !== generation) return;
      if (!ready() || version() !== start) return reset("기록이 바뀌었습니다. 다시 요청해주세요.");
      if (!Array.isArray(result.items)) throw Error("새 AI 연결 설정이 필요합니다.");
      const showPreview = () => {
        if (!ready() || version() !== start || coachingIdentityKey(context.identity) !== coachingIdentityKey()) return reset("나의 기준이나 기록이 바뀌었습니다. 다시 요청해주세요.");
        preview(result.items,result.summary || "초안을 확인하세요.");
        node("div").innerHTML = renderIdentityBasisHtml(context.identity, result.identityBasis);
      };
      if (result.identityReviewRequired === true || context.identity.criteria.some(item => item.partial) || (Array.isArray(result.identityBasis) && result.identityBasis.some(item => item?.status === "review"))) {
        const partial = context.identity.criteria.some(item => item.partial);
        node("h3", partial ? "긴 기준은 확인이 필요합니다" : "나의 기준과 충돌 가능성이 있습니다");
        if (partial) node("p", "긴 항목은 앞 240자만 공유했습니다. 중요한 기준이 빠지지 않았는지 확인해주세요.");
        node("div").innerHTML = renderIdentityBasisHtml(context.identity, result.identityBasis);
        button("기준을 확인했습니다 · 초안 검토", showPreview);
      } else showPreview();
      if (context.matches?.length) {
        node("h3","참고한 기록");
        context.matches.forEach(r => button(r.key+" · "+r.label+"  "+r.text,() => jump(r.view,r.key)));
      }
    } catch(e) {
      if (token === generation) {
        reset(e.message+" · 직접 입력과 시간 배치는 계속 사용할 수 있습니다.");
        if (input.value.trim()) button("입력한 내용을 업무로 추가",() => preview([{kind:"task",date,text:input.value.trim(),priority:"B"}]));
      }
    } finally { clearTimeout(timer); }
  }
  function stopVoice() {
    recognition?.abort();
    recognition = null;
    ui("Dictate").textContent = "받아쓰기";
    if (voice) {
      clearTimeout(voice.timer);
      clearInterval(voice.identityTimer);
      voice.stream?.getTracks().forEach(t => t.stop());
      voice.peer?.close();
      voice.audio.srcObject = null;
      voice = null;
    }
    ui("Live").textContent = "실시간 대화";
    window.speechSynthesis?.cancel();
  }
  async function startLive() {
    if (voice) {stopVoice(); return status("대화를 종료했습니다.");}
    if (!confirm("마이크 음성과 선택한 오늘 자료를 OpenAI에 보내 최대 3분간 대화합니다. API 비용이 발생하며 기록은 변경하지 않습니다. 시작할까요?")) return;
    stopVoice();
    const v = voice = {audio:new Audio(),identityKey:coachingIdentityKey()};
    ui("Live").textContent = "대화 종료";
    status("마이크 연결 중…");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio:true});
      if (voice !== v || !ready()) {stream.getTracks().forEach(t => t.stop()); return;}
      v.stream = stream;
      v.timer = setTimeout(() => { if (voice === v) {stopVoice(); status("3분 대화를 마쳤습니다.");} },180000);
      v.identityTimer = setInterval(() => {
        if (voice === v && (!ready() || v.identityKey !== coachingIdentityKey())) {
          stopVoice(); status("나의 기준이나 계정이 바뀌어 대화를 종료했습니다. 다시 시작해주세요.");
        }
      },1000);
      const peer = v.peer = new RTCPeerConnection();
      peer.ontrack = event => {
        if (voice !== v) return;
        v.audio.srcObject = event.streams[0] || new MediaStream([event.track]);
        v.audio.play().catch(() => {if (voice === v) {stopVoice(); status("기기에서 소리 재생을 허용해주세요.");}});
      };
      peer.onconnectionstatechange = () => {
        if (voice === v && ["failed","disconnected","closed"].includes(peer.connectionState)) {
          stopVoice(); status("대화 연결이 종료되었습니다.");
        }
      };
      peer.addTrack(stream.getAudioTracks()[0],stream);
      const channel = peer.createDataChannel("oai-events");
      channel.onmessage = event => {
        if (voice !== v) return;
        const message = JSON.parse(event.data);
        if (message.type === "session.started") status("듣고 있습니다. 읽기 전용 대화입니다.");
        if (message.type === "error") {stopVoice(); status("음성 세션을 확인해주세요.");}
      };
      await peer.setLocalDescription(await peer.createOffer());
      if (peer.iceGatheringState !== "complete") await new Promise(resolve => {
        peer.onicegatheringstatechange = () => {if (peer.iceGatheringState === "complete") resolve();};
        setTimeout(resolve,4000);
      });
      if (voice !== v) return;
      const response = await request({mode:"live",context:contextFor("",true),sdp:peer.localDescription.sdp});
      if (voice === v && v.identityKey === coachingIdentityKey()) await peer.setRemoteDescription({type:"answer",sdp:response.sdp});
    } catch {
      if (voice === v) {stopVoice(); status("음성 연결을 확인하세요. 받아쓰기와 직접 입력도 가능합니다.");}
    }
  }
  ui("Live").onclick = startLive;
  ui("Dictate").onclick = () => {
    if (recognition) return recognition.stop();
    stopVoice();
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech) return status("이 브라우저에서는 키보드의 받아쓰기를 이용하세요.");
    const mic = recognition = new Speech();
    mic.lang = "ko-KR";
    mic.continuous = true;
    mic.onresult = e => {
      if (recognition !== mic || !ready()) return;
      for (let i=e.resultIndex;i<e.results.length;i++) if (e.results[i].isFinal) input.value = (input.value+" "+e.results[i][0].transcript).trim().slice(0,12000);
      input.dispatchEvent(new Event("input"));
    };
    mic.onend = () => {if (recognition === mic) {recognition = null; ui("Dictate").textContent = "받아쓰기";}};
    mic.onerror = () => {if (recognition === mic) status("기기와 브라우저의 마이크 권한을 확인해주세요.");};
    ui("Dictate").textContent = "중지";
    mic.start();
  };
  ui("Read").onclick = () => {
    stopVoice();
    if (!window.speechSynthesis) return status("음성 읽기를 지원하지 않는 환경입니다.");
    const speech = new SpeechSynthesisUtterance(ui("Brief").textContent+" "+ui("Status").textContent);
    speech.lang = "ko-KR";
    speechSynthesis.speak(speech);
  };
  ui("File").onclick = () => {
    if (ui("Upload").value) {ui("Upload").value = ""; ui("Upload").onchange();}
    else ui("Upload").click();
  };
  ui("Upload").onchange = () => {
    const file = ui("Upload").files[0];
    const invalid = file && (file.size > 3000000 || !["image/jpeg","image/png","application/pdf"].includes(file.type));
    if (invalid) ui("Upload").value = "";
    ui("File").textContent = ui("Upload").value ? "첨부 해제" : "첨부";
    reset(invalid ? "3MB 이하 JPG·PNG·PDF를 첨부하세요." : file?.name || "");
  };
  function run(job) {
    if (!ready()) return reset("계정과 저장 상태를 확인해주세요.");
    reset();
    dialog.querySelector('nav [data-job="'+job+'"]')?.setAttribute("aria-current","true");
    switch (job) {
      case "today": showToday(); break;
      case "slots": allocate(); break;
      case "rank": {
        const changes = ranked().filter(t => t.date === date && !t.financeItemId).map(t => ({
          kind:"priority", text:t.text,date,priority:t.score >= 4 ? "A" : t.score >= 2 ? "B" : "C",reason:t.why,before:t.priority
        })).filter(r => r.priority !== r.before);
        if (changes.length) preview(changes.slice(0,24),"목표 단어·마감 표현을 기준으로 제안합니다.");
        else {status("현재 중요도를 유지해도 좋습니다."); showToday();}
        button("AI로 우선순위 검토",() => {
          if (!ui("Day").checked) {ui("Options").open = true; return status("선택일 업무와 목표를 자료에 포함해주세요.");}
          ask("기존 업무의 목표와 긴급도를 검토하고 변경이 필요한 priority만 제안해줘.");
        });
        break;
      }
      case "split": {
        const carry = getCarryoverTasks(selectedDate);
        status(carry.length ? "업무를 선택하면 원본은 유지하고 작은 단계로 나눕니다." : "이월 업무가 없습니다.");
        carry.forEach(t => button(t.date+" · "+t.text, () => {
          const brief = "이월 업무 ‘"+t.text+"’를 오늘 할 구체적인 3단계 업무로 쪼개줘.";
          input.value = brief;
          preview(["자료 확인","초안 작성","결과 검토"].map(step => ({kind:"task",priority:t.priority,date,text:t.text+" · "+step})),
            "기본 분할 예시입니다. 입력을 확인한 후 AI 초안으로 맞춤 분할할 수 있습니다.");
        }));
        break;
      }
      case "meeting":
        if (!input.value.trim() && !ui("Upload").value) {status("회의록을 붙여 넣거나 동의를 받은 자료를 첨부하고 회의 정리를 누르세요.");input.focus();break;}
        ask("회의의 결정사항과 미결사항을 메모로, 후속 행동은 업무·위임으로 분류해줘.\n"+input.value);
        break;
      case "calendar":
        for (let i=0;i<7;i++) {
          const key = shift(date,i);
          button(key+" · "+getDayTaskSnapshots(key).filter(openTask).length+"건\n"+(appointments(key).map(([s,t]) => s+" "+t).join("\n") || "일정 없음"),() => jump("day",key));
        }
        button("월간 캘린더",() => jump("month"));
        break;
      case "projects":
        button("프로젝트 전체 보기",() => jump("projects"));
        projects().forEach(p => {
          const due = p.dueDate || p.endDate;
          const card = node("div",p.title+" · "+(due ? (due < date ? "기한 경과 " : "기한 ")+due : "기한 미정")+"\n"+(p.nextAction || "다음 행동 미등록"),content,"entry");
          if (p.nextAction) button("오늘 할 일로",() => preview([{kind:"task",priority:"A",date,text:"["+p.title+"] "+p.nextAction}]),card);
          button("다음 행동 제안",() => {
            input.value = [p.title,p.goal,p.nextAction,due,"진행 위험과 다음 한 가지 업무를 제안해줘."].filter(Boolean).join(" · ");
            input.focus();
          },card);
        });
        break;
      case "more":
        button("위임과 후속 확인",delegation);
        button("Money · 7일과 30일",money);
        for (const [name,view] of [["주간 초점","week"],["메모","memos"],["코칭","coach"],["설정","foundation"]]) button(name,() => jump(view));
        for (const [section,title] of [["tasks","업무"],["schedule","시간표"],["memo","메모"]]) button(title+" 코칭",() => {dialog.close();openSectionCoach(section);});
        break;
    }
  }
  ui("Find").onclick = () => {
    reset();
    const found = records(input.value);
    status(found.length ? "관련 기록 "+found.length+"건 · 최근 기록 우선" : "이름이나 핵심 단어를 두 글자 이상 입력하세요.");
    found.forEach(r => button(r.key+" · "+r.label+"\n"+r.text,() => jump(r.view,r.view === "day" ? r.key : "")));
  };
  ui("Ask").onclick = () => ask();
  input.oninput = () => {if (rows.length || controller) reset("입력이 변경되었습니다. 다시 초안을 만드세요.");};
  dialog.querySelectorAll("[data-job]").forEach(b => b.onclick = () => run(b.dataset.job));
  ui("Close").onclick = () => dialog.close();
  dialog.onclose = () => {
    stopVoice(); reset();
    input.value = ui("Upload").value = "";
    ui("File").textContent = "첨부";
    ui("Options").open = false;
    dialog.querySelectorAll("input[type=checkbox]").forEach(c => c.checked = false);
    ui("Brief").textContent = "";
  };
  window.addEventListener("pagehide",() => dialog.close());
  window.addEventListener("storage",e => {if (dialog.open && (!e.key || e.key === AUTH_SESSION_KEY)) dialog.close();});
  document.addEventListener("visibilitychange",() => {if (document.hidden && dialog.open) stopVoice();});
  el("assistantOpen").onclick = async event => {
    event.stopPropagation();
    if (isLocked || isPrivacyBlind) return;
    actor = getAuthSession()?.email;
    date = dayKey();
    ui("Date").textContent = formatDate(selectedDate);
    dialog.showModal();
    if (!ready()) {
      reset("최신 기록 확인 중…");
      const token = generation;
      for (let i=0;i<50 && !ready();i++) {
        await new Promise(resolve => setTimeout(resolve,100));
        if (!dialog.open || generation !== token) return;
      }
    }
    if (!ready()) return reset("저장소 확인 후 다시 열어주세요.");
    const list = ranked();
    const done = tasks().filter(isTaskCompleted).length;
    ui("Brief").textContent = (new Date().getHours() >= 17 ? "오늘 마감" : "하루 시작") +
      " · 완료 "+done+"건 · 남은 일 "+list.length+"건"+(list.length ? "\n먼저 "+list[0].text : "") +
      (buildCoachingIdentity().criteria.length ? "\n등록한 나의 기준을 모든 AI 요청에 함께 사용합니다." : "\n나의 정보에 중요한 기준 한 가지를 입력해주세요.");
    run("today");
  };
})();
