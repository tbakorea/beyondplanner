function makePlannerWorkbookFile() {
  const generatedAt = new Date().toLocaleString("ko-KR");
  const tables = buildPlannerWorkbookTables();
  const backupJson = JSON.stringify(createPlannerBackupEnvelope());
  const restoreSection = `
    <section class="restore-data">
      <h2>Restore Data</h2>
      <table>
        <tbody>
          <tr><td>BEYOND_WORK_BACKUP_JSON</td><td>${escapeHtml(backupJson)}</td></tr>
        </tbody>
      </table>
    </section>
  `;
  const sections = tables.map((table) => `
    <h2>${escapeHtml(table.title)}</h2>
    <table>
      <thead><tr>${table.headers.map((header) => `<th>${escapeHtml(header)}</th>`).join("")}</tr></thead>
      <tbody>
        ${table.rows.length ? table.rows.map((row) => `<tr>${table.headers.map((_, index) => `<td>${escapeHtml(row[index] ?? "")}</td>`).join("")}</tr>`).join("") : `<tr><td colspan="${table.headers.length}">기록 없음</td></tr>`}
      </tbody>
    </table>
  `).join("");
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif; color: #263238; }
    h1 { font-size: 22px; margin: 0 0 4px; }
    h2 { margin: 24px 0 8px; font-size: 16px; color: #28483c; }
    p { margin: 0 0 16px; color: #66736d; }
    table { border-collapse: collapse; width: 100%; margin-bottom: 16px; }
    th, td { border: 1px solid #d9d4c8; padding: 8px; vertical-align: top; mso-number-format:"\\@"; }
    th { background: #eef2ec; font-weight: 800; }
    .restore-data { display: none; mso-hide: all; }
  </style>
</head>
<body>
  <h1>Beyond Work Export Report</h1>
  <p>생성: ${escapeHtml(generatedAt)} · 이 Excel 파일은 설정에서 다시 가져와 복원할 수 있습니다.</p>
  ${restoreSection}
  ${sections}
</body>
</html>`;
  return {
    content: html,
    filename: `beyond-work-excel-${iso(todayInPlanner())}.xls`,
    contentType: "application/vnd.ms-excel",
  };
}


function buildPlannerWorkbookTables() {
  const taskRows = [];
  Object.keys(state.days || {}).sort().forEach((key) => {
    getDayTasks(key).filter((task) => task.text || isTaskCompleted(task) || task.status !== "미완료").forEach((task) => {
      taskRows.push([key, task.priority, task.status || "", isTaskCompleted(task) ? "완료" : "", task.text || "", task.delegate || ""]);
    });
  });
  const appointmentRows = [];
  const weatherRows = [];
  Object.keys(state.days || {}).sort().forEach((key) => {
    const day = state.days[key];
    if (day.weather?.summary) {
      weatherRows.push([
        key,
        day.weather.label || "",
        day.weather.summary || "",
        Number.isFinite(Number(day.weather.temp)) ? Math.round(Number(day.weather.temp)) : "",
        Number.isFinite(Number(day.weather.precipitation)) ? day.weather.precipitation : "",
        Number.isFinite(Number(day.weather.wind)) ? day.weather.wind : "",
        day.weather.advice || "",
      ]);
    }
    getScheduleSlotsForDay(day).forEach((slot) => {
      const text = String(day.appointments?.[slot] || "").trim();
      if (text) appointmentRows.push([key, slot, getAppointmentEndLabel(getScheduleSlotsForDay(day).indexOf(slot), getAppointmentSpan(day, slot), getScheduleSlotsForDay(day)), text]);
    });
  });
  const weekRows = [];
  Object.keys(state.weeks || {}).sort().forEach((key) => {
    const week = state.weeks[key];
    (week.priorities || []).forEach((item, index) => {
      normalizeWeeklyPriority(item);
      if (item.text || item.done || item.status !== "미완료") {
        const priority = item.priorityUnset ? "?" : item.priority || "";
        weekRows.push([key, `Week Focus ${index + 1}`, priority, item.status || "", item.done ? "완료" : "", item.delegate || "", item.postponeDate || "", item.text || ""]);
      }
    });
    (week.compass || []).forEach((item) => {
      if (item.goal) weekRows.push([key, item.role, "", "목표", "", "", "", item.goal]);
      (item.actions || []).forEach((action, index) => {
        if (action) weekRows.push([key, item.role, "", `Action ${index + 1}`, "", "", "", action]);
      });
    });
  });
  const moneyRows = [];
  (state.finance?.fixed || []).forEach((item) => moneyRows.push(["반복", item.dueDay || "", item.type || "", item.category || "", item.status || "", item.title || "", item.amount || "", item.memo || ""]));
  Object.entries(state.finance?.months || {}).sort().forEach(([key, rows]) => {
    rows.forEach((item) => moneyRows.push([key, item.dueDay || "", item.type || "", item.category || "", item.status || "", item.title || "", item.amount || "", item.memo || ""]));
  });
  const projectRows = (state.projects?.items || []).map((project) => [
    project.status || "", project.title || "", project.owner || "", project.startDate || "", project.endDate || "", project.goal || "", project.nextAction || "", project.budget || "", project.actual || "", project.notes || "",
  ]);
  const profileRows = Object.entries(state.profile || {}).map(([key, value]) => [key, Array.isArray(value) ? value.join(", ") : value || ""]);
  return [
    { title: "About Me", headers: ["Field", "Text"], rows: profileRows },
    { title: "Top Tasks", headers: ["Date", "Priority", "Status", "Done", "Task", "Delegate"], rows: taskRows },
    { title: "Schedule", headers: ["Date", "Start", "End", "Text"], rows: appointmentRows },
    { title: "Weather", headers: ["Date", "Location", "Weather", "Temp C", "Precipitation", "Wind", "Advice"], rows: weatherRows },
    { title: "Weekly Focus", headers: ["Week", "Group", "Priority", "Status", "Done", "Delegate", "Postpone", "Text"], rows: weekRows },
    { title: "Money", headers: ["월/반복", "일", "구분", "분류", "상태", "내용", "금액", "메모"], rows: moneyRows },
    { title: "Projects", headers: ["Status", "Project", "Owner", "Start", "End", "Goal", "Next Action", "Budget", "Actual", "Memo"], rows: projectRows },
  ];
}


registerPlannerFeature("workbook", { createFile: makePlannerWorkbookFile });
