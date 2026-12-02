// Run: node tests/postpone_regression.js
function runPostponeRegression(source) {
  const names = ["applyInactiveTaskStatus", "getTaskMarker", "getTaskMarkerLabel", "shouldStrikeTask",
    "getTaskStatusControl", "formatCompactMonthDay", "schedulePostponedTask", "removePostponedTaskOccurrence",
    "getPostponeRestorePriority", "setTaskCompletionState"];
  const functions = names.map(name => {
    const match = source.match(new RegExp(`function ${name}\\([^\\n]*\\{\\n[\\s\\S]*?\\n\\}`));
    if (!match) throw new Error(`Missing ${name}`);
    return match[0];
  }).join("\n");
  return new Function(`
    const assert = (ok, label) => { if (!ok) throw new Error(label); };
    const TASK_COMPLETION_ALIAS_KEYS = ["completed", "checked", "complete", "isDone"];
    const selectedDate = "2026-10-26", iso = x => x;
    const parseDate = x => new Date(x + "T00:00:00");
    const escapeAttr = String, escapeHtml = String;
    const priorities = [["A"], ["B"], ["C"]];
    const state = { days: {} };
    const ensureDay = (key = selectedDate) => state.days[key] ||= { tasks: { A: [], B: [], C: [] } };
    const normalizeDayTasks = () => {};
    let seq = 0, saves = 0;
    const newTaskId = () => "new-" + ++seq;
    const stampTaskLifecycleMutation = task => task.lifecycleUpdatedAt = "2026-10-26T01:00:00Z";
    const clearTaskCompletionRecord = task => { setTaskCompletionState(task, false); task.completedAt = ""; task.completedDate = ""; };
    const isTaskCompleted = task => task.status === "완료";
    const guardDailyEdit = () => false;
    const clearTaskScheduleLinkForInactive = () => {};
    const markCarryoverIdentityDeletedForDate = () => {};
    const removeCarryoverCopiesMatchingRef = () => {};
    const getCarryoverDeleteFromKey = key => key;
    const assignTaskOrder = () => {};
    const markDailyTaskDeletedForDate = () => {};
    const saveCriticalPlannerAction = () => saves++;
    const renderDayAfterTaskMutation = () => {};
    ${functions}
    const task = {id:"original",text:"보고서 제출",status:"완료",done:true,priority:"B",delegate:"기존 담당자"};
    ensureDay().tasks.B.push(task);
    applyInactiveTaskStatus(task, "연기");
    assert(task.status === "연기" && !task.done && task.postponeMode === "undated" && !task.postponeDate, "postpone starts undated");
    assert(task.delegate === "", "postpone clears delegated owner");
    assert(getTaskMarkerLabel(getTaskMarker(task)) === "→" && shouldStrikeTask(task), "arrow and strike");
    assert(getTaskStatusControl(task, "연기").includes('>미정</button>'), "undated button label");
    schedulePostponedTask(task, "B", "2026-10-28");
    assert(task.postponeDate === "2026-10-28" && task.status === "연기", "source records chosen date");
    assert(ensureDay("2026-10-28").tasks.B.length === 1 && !ensureDay("2026-10-28").tasks.B[0].done, "one open task on target date with original priority");
    schedulePostponedTask(task, "B", "2026-10-28");
    assert(ensureDay("2026-10-28").tasks.B.length === 1, "same date does not duplicate");
    schedulePostponedTask(task, "B", "2026-10-29");
    assert(ensureDay("2026-10-28").tasks.B.length === 0 && ensureDay("2026-10-29").tasks.B.length === 1, "new date removes old target");
    assert(getTaskStatusControl(task,"연기").includes('>10/29</button>') && saves === 3, "date label and persistence requests");
    return "9 postpone regression checks passed";
  `)();
}

if (typeof require !== "undefined" && require.main === module) {
  const fs = require("node:fs"), path = require("node:path");
  const source = fs.readFileSync(path.join(__dirname, "../dashboard/app.js"), "utf8");
  console.log(runPostponeRegression(source));
  runPostponeCompletionRegression(source);
}

function runPostponeCompletionRegression(source) {
  const assert = require('node:assert/strict');
  const cache = new Map([['beyondWorkAuthSession.v1', JSON.stringify({email:'postpone-qa@example.test',provider:'supabase',accessToken:'fixture-only'})]]);
  const storage = {getItem:k=>cache.get(k)||null,setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k)};
  const win = {location:{search:'',pathname:'/dashboard/index.html',hash:''},setTimeout:()=>1,clearTimeout:()=>{}};
  const doc = {getElementById:()=>null,querySelector:()=>null,activeElement:null,hidden:false};
  const program = source.slice(0, source.lastIndexOf('\nsetup().catch('));
  new Function('window','localStorage','document','navigator','assert',program+`
    todayInPlanner=()=>parseDate('2026-12-02');selectedDate=todayInPlanner();
    saveCriticalPlannerAction=()=>{};renderDayAfterTaskMutation=()=>{};guardDailyEdit=()=>false;
    state=migrateState({days:{},weeks:{},months:{},repeats:{priorityTasks:[]}});
    const root=normalizeTask({id:'origin',text:'보고서 제출 10:00',priority:'B',status:'미완료'});
    ensureDay().tasks.B.push(root);
    schedulePostponedTask(root,'B','2026-12-05');
    const rootLink=root.postponeId;
    const target=ensureDay('2026-12-05');
    const child=target.tasks.B.find(t=>t.postponedFrom===rootLink);
    assert.ok(child,'postpone creates the linked future task');
    selectedDate=parseDate('2026-12-05');schedulePostponedTask(child,'B','2026-12-08');
    const secondLink=child.postponeId;
    const lastDay=ensureDay('2026-12-08');
    syncVisibleTaskTimeHints(lastDay,[],{dayKey:'2026-12-08'});
    assert.ok(lastDay.appointments['10:00'].includes('보고서 제출'));
    lastDay.appointments['10:00']+=' / 별도 회의';
    target.tasks.C.push(normalizeTask({id:'unrelated',text:root.text,status:'미완료'}));
    syncVisibleTaskTimeHints(target,[],{dayKey:'2026-12-05'});
    target.tasks.A.push(normalizeTask({id:'finished-history',text:'이미 완료',status:'완료',done:true,postponedFrom:rootLink}));
    ensureDay('2026-12-01').tasks.A.push(normalizeTask({id:'past',text:'지난 기록',status:'미완료',postponedFrom:rootLink}));
    const sharedDay=ensureDay('2026-12-09');
    sharedDay.tasks.B.push(normalizeTask({id:'linked-shared',text:root.text,status:'미완료',postponedFrom:rootLink}));
    sharedDay.tasks.C.push(normalizeTask({id:'independent-shared',text:root.text,status:'미완료'}));
    syncVisibleTaskTimeHints(sharedDay,[],{dayKey:'2026-12-09'});
    selectedDate=parseDate('2026-12-02');
    const base=clonePlannerValue(state);
    assert.equal(cycleTaskMarker(root,'2026-12-02'),'완료');
    assert.ok(root.done && root.completedDate==='2026-12-02','today keeps its completion record');
    assert.ok(!target.tasks.B.some(t=>t.id===child.id),'completion removes the future postponed task');
    assert.ok(!getDayTasks('2026-12-08').some(t=>t.postponedFrom===secondLink),'later postponement descendants also disappear');
    assert.equal(lastDay.appointments['10:00'],'별도 회의','only the linked schedule segment is cleared');
    assert.ok(target.tasks.C.some(t=>t.id==='unrelated'),'same-title independent work survives');
    assert.ok(target.appointments['10:00'].includes('보고서 제출'),'independent same-title schedule survives');
    assert.ok(sharedDay.appointments['10:00'].includes('보고서 제출'),'a shared schedule segment keeps its independent owner');
    assert.ok(!sharedDay.autoTaskScheduleLinks['task:linked-shared'] && sharedDay.autoTaskScheduleLinks['task:independent-shared'],'only the postponed schedule owner is removed');
    assert.ok(target.tasks.A.some(t=>t.id==='finished-history'),'completed future history survives');
    assert.ok(ensureDay('2026-12-01').tasks.A.some(t=>t.id==='past'),'past records survive');
    assert.ok(target.deletedTaskIdentities.includes('id:'+child.id),'old linked copy IDs are suppressed');
    const remote=clonePlannerValue(base);remote.notes.freeform='다른 기기 메모';
    remote.days['2026-12-05'].tasks.B.find(t=>t.id===child.id).text='오래된 기기의 연기 업무 편집';
    state=mergePlannerStates(base,state,remote);
    assert.ok(!getDayTasks('2026-12-05').some(t=>t.id===child.id),'stale merge cannot resurrect a removed future task');
    assert.ok(getDayTasks('2026-12-05').some(t=>t.id==='finished-history'),'completed history also survives normalization');
    assert.equal(state.notes.freeform,'다른 기기 메모');
    const current=getDayTasks('2026-12-02').find(t=>t.id==='origin');
    cycleTaskMarker(current,'2026-12-02');cycleTaskMarker(current,'2026-12-02');
    applyInactiveTaskStatus(current,'연기');schedulePostponedTask(current,'B','2026-12-05');
    applyDeletedDailyTaskIdentities(ensureDay('2026-12-05'),'2026-12-05');
    assert.ok(getDayTasks('2026-12-05').some(t=>t.postponedFrom===current.postponeId),'explicitly postponing again remains possible');
  `)(win,storage,doc,{language:'ko-KR'},assert);
  console.log('Postponed completion, chain cleanup, history preservation, stale merge and re-postponement passed');
}
