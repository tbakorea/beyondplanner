const STORAGE_KEY = "franklinClassicPlanner2026.v1";
const LAST_DISPLAY_CACHE_KEY = "beyondWorkLastDisplayState.v1";
const STATE_META_KEY = "beyondWorkPlannerStateMeta.v1";
const STATE_BASE_KEY = "beyondWorkPlannerStateBase.v1";
const volatilePlannerMeta = new Map();
const runtimePlannerBases = new Map();
const INSTALLATION_KEY = "beyondWorkInstallationId";
const LOCK_CONFIG_KEY = "beyondWorkLockConfig.v1";
const BIOMETRIC_KEY = "beyondWorkBiometricCredential.v1";
const PRIVACY_CONFIG_KEY = "beyondWorkPrivacyConfig.v1";
const AUTH_USERS_KEY = "beyondWorkAuthUsers.v1";
const AUTH_SESSION_KEY = "beyondWorkAuthSession.v1";
const ONBOARDING_COLLAPSED_KEY = "beyondWorkOnboardingCollapsed.v1";
const DAILY_OPENING_SEEN_KEY = "beyondWorkDailyOpeningSeen.v1";
const LOCK_TIMEOUT_MS = 5 * 60 * 1000;
const DEFAULT_PRIVACY_TIMEOUT_SECONDS = 0;
const CLASSIC_FIT_MIN_SCALE = 0.58;
const CLASSIC_FIT_IDEAL_WIDTH = 1180;
const CLASSIC_FIT_IDEAL_HEIGHT = 760;
requirePlannerAuth();
if (new URLSearchParams(window.location.search).get("reset") === "1") {
  localStorage.removeItem(plannerStorageKey());
  localStorage.removeItem(plannerStateMetaKey());
  localStorage.removeItem(plannerStateBaseKey());
  localStorage.removeItem(plannerDisplayCacheKey());
  localStorage.removeItem(LAST_DISPLAY_CACHE_KEY);
  history.replaceState(null, "", window.location.pathname);
}
const monthNames = ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"];
const weekdayLabelsKo = ["日", "月", "火", "水", "木", "金", "土"];
const weekdayLabelsEn = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const weekdayNamesKo = ["日曜日", "月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日"];
const weekdayNamesEn = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const weekdays = weekdayLabelsKo;
const koreanCalendarEvents = {
  "2026-01-01": [{ label: "신정", type: "holiday" }],
  "2026-02-16": [{ label: "설 연휴", type: "holiday" }],
  "2026-02-17": [{ label: "설날", type: "holiday" }],
  "2026-02-18": [{ label: "설 연휴", type: "holiday" }],
  "2026-03-01": [{ label: "삼일절", type: "national" }],
  "2026-03-02": [{ label: "삼일절 대체", type: "holiday" }],
  "2026-05-01": [{ label: "노동절", type: "holiday" }],
  "2026-05-05": [{ label: "어린이날", type: "holiday" }],
  "2026-05-24": [{ label: "부처님오신날", type: "holiday" }],
  "2026-05-25": [{ label: "부처님 대체", type: "holiday" }],
  "2026-06-03": [{ label: "지방선거", type: "holiday" }],
  "2026-06-06": [{ label: "현충일", type: "holiday" }],
  "2026-07-17": [{ label: "제헌절", type: "national" }],
  "2026-08-15": [{ label: "광복절", type: "national" }],
  "2026-08-17": [{ label: "광복절 대체", type: "holiday" }],
  "2026-09-24": [{ label: "추석 연휴", type: "holiday" }],
  "2026-09-25": [{ label: "추석", type: "holiday" }],
  "2026-09-26": [{ label: "추석 연휴", type: "holiday" }],
  "2026-10-03": [{ label: "개천절", type: "national" }],
  "2026-10-05": [{ label: "개천절 대체", type: "holiday" }],
  "2026-10-09": [{ label: "한글날", type: "national" }],
  "2026-12-25": [{ label: "성탄절", type: "holiday" }],
};
const solarCalendarEventRules = [
  { month: 1, day: 1, label: "신정", type: "holiday", substitute: false },
  { month: 3, day: 1, label: "삼일절", type: "national", substitute: true },
  { month: 5, day: 1, label: "노동절", type: "holiday", substitute: false },
  { month: 5, day: 5, label: "어린이날", type: "holiday", substitute: true },
  { month: 6, day: 6, label: "현충일", type: "holiday", substitute: false },
  { month: 7, day: 17, label: "제헌절", type: "national", substitute: false },
  { month: 8, day: 15, label: "광복절", type: "national", substitute: true },
  { month: 10, day: 3, label: "개천절", type: "national", substitute: true },
  { month: 10, day: 9, label: "한글날", type: "national", substitute: true },
  { month: 12, day: 25, label: "성탄절", type: "holiday", substitute: true },
];
const koreanHolidayYearCache = new Map();
const lunarDateFormatter = new Intl.DateTimeFormat("ko-KR-u-ca-chinese", {
  timeZone: "Asia/Seoul",
  month: "numeric",
  day: "numeric",
});
const priorities = [
  ["A", "가장 중요한 일"],
  ["B", "중요하지만 유연한 일"],
  ["C", "가능하면 처리할 일"],
];
const selfAssessmentAxes = [
  { key: "execution", ko: "실행력", en: "Execution", hintKo: "완료와 마감", hintEn: "Completion" },
  { key: "time", ko: "시간관리", en: "Time", hintKo: "시간표 반영", hintEn: "Schedule fit" },
  { key: "priority", ko: "우선순위", en: "Priority", hintKo: "중요 업무 보호", hintEn: "Priority focus" },
  { key: "energy", ko: "건강리듬", en: "Energy", hintKo: "몸 상태와 회복", hintEn: "Energy rhythm" },
  { key: "relationship", ko: "관계·위임", en: "People", hintKo: "소통과 위임", hintEn: "People work" },
];
const repeatFrequencies = [
  ["daily", "매일"],
  ["weekly", "매주"],
  ["monthly", "매월"],
  ["yearly", "매년/기념일"],
];
const repeatWeekOptions = [
  ["every", "매주"],
  ["1", "첫째주"],
  ["2", "둘째주"],
  ["3", "셋째주"],
  ["4", "넷째주"],
  ["5", "다섯째주"],
];
const repeatFrequencySortOrder = { yearly: 0, monthly: 1, weekly: 2, daily: 3 };
const repeatCarryOptions = [
  ["auto", "기본이월"],
  ["carry", "이월함"],
  ["none", "이월안함"],
];
const REPEAT_PRIORITY_MIN_ROWS = 0;
const DAILY_EMPTY_TASK_MIN = 3;
const DAILY_EMPTY_TASK_MAX = 5;
const DAILY_DISPLAY_EMPTY_TASK_MIN = 5;
const taskPriorityOptions = ["선택", "A", "B", "C", "위임", "취소", "연기"];
const moneyTypes = ["수입", "지출", "이자", "카드대금", "용돈", "기타"];
const moneyCategories = ["", "카드대금", "적금/이자", "할부금", "렌탈", "관리비", "세금", "보험", "인건비", "생활비", "사업비", "기타"];
const moneyStatuses = ["예정", "확인", "보류", "완료"];
const weatherRegions = {
  ulsan: { latitude: 35.5396, longitude: 129.3115, label: "울산" },
  seoul: { latitude: 37.5665, longitude: 126.978, label: "서울" },
  busan: { latitude: 35.1796, longitude: 129.0756, label: "부산" },
  daegu: { latitude: 35.8714, longitude: 128.6014, label: "대구" },
  gwangju: { latitude: 35.1595, longitude: 126.8526, label: "광주" },
  jeju: { latitude: 33.4996, longitude: 126.5312, label: "제주" },
};
const projectStatuses = ["대기", "진행", "보류", "완료"];
const projectMoneyTypes = ["수입", "비용"];
const projectTemplates = {
  construction: {
    label: "현장 공사계획",
    shortLabel: "공사",
    sampleTitle: "ㅇㅇ현장 공사계획",
    goalLabel: "개요",
    goalPlaceholder: "공사 개요, 범위, 완료 기준을 적습니다.",
    budgetLabel: "소요자금",
    actualLabel: "집행",
    startLabel: "착수",
    endLabel: "준공",
    nextActionLabel: "다음 확인",
    dueDateLabel: "확인일",
    notesLabel: "기타",
    notesPlaceholder: "공사기간, 수지분석, 인허가, 리스크, 기타 메모",
    nextAction: "공사 범위와 소요자금 확인",
    notes: "공사기간:\n수지분석:\n인허가/리스크:\n기타:",
    finances: [
      { type: "수입", title: "예상 수입", probability: "70", timing: "회수 시점" },
      { type: "비용", title: "공사비", probability: "100", timing: "공사 기간" },
      { type: "비용", title: "설계/허가/기타", probability: "100", timing: "착수 전" },
    ],
  },
  event: {
    label: "행사 준비",
    shortLabel: "행사",
    sampleTitle: "ㅇㅇ 행사",
    goalLabel: "행사개요",
    goalPlaceholder: "행사 목적, 대상, 장소, 성공 기준을 적습니다.",
    budgetLabel: "예산",
    actualLabel: "사용",
    startLabel: "시작",
    endLabel: "종료",
    nextActionLabel: "다음 준비",
    dueDateLabel: "준비일",
    notesLabel: "세부내용",
    notesPlaceholder: "일정, 세부내용, 체크리스트, 담당, 기타",
    nextAction: "일정과 체크리스트 확정",
    notes: "일정:\n세부내용:\n체크리스트:\n기타:",
    finances: [
      { type: "수입", title: "참가비/매출", probability: "60", timing: "행사 전후" },
      { type: "비용", title: "장소/장비", probability: "100", timing: "예약 시" },
      { type: "비용", title: "홍보/인력/기타", probability: "100", timing: "준비 기간" },
    ],
  },
  custom: {
    label: "자유 프로젝트",
    shortLabel: "자유",
    sampleTitle: "새 프로젝트",
    goalLabel: "목표",
    goalPlaceholder: "완료 기준과 기대 결과",
    budgetLabel: "예산",
    actualLabel: "실사용",
    startLabel: "시작",
    endLabel: "마감",
    nextActionLabel: "다음 행동",
    dueDateLabel: "실행일",
    notesLabel: "메모",
    notesPlaceholder: "리스크, 의사결정, 확인할 숫자",
    nextAction: "",
    notes: "",
    finances: [
      { type: "수입", title: "", probability: "70", timing: "" },
      { type: "비용", title: "", probability: "100", timing: "" },
      { type: "비용", title: "", probability: "100", timing: "" },
    ],
  },
};
const sheetCellTypes = ["general", "number", "currency", "date", "checkbox"];
const sheetAlignments = ["left", "center", "right"];
const sheetFills = ["none", "yellow", "sage", "rose"];
const SHEET_MIN_ROWS = 6;
const SHEET_MAX_ROWS = 100;
const SHEET_MIN_COLUMNS = 3;
const SHEET_MAX_COLUMNS = 12;
const SHEET_DEFAULT_COLUMN_WIDTH = 132;
const SHEET_MIN_COLUMN_WIDTH = 64;
const SHEET_MAX_COLUMN_WIDTH = 360;
const SHEET_DEFAULT_ROW_HEIGHT = 36;
const SHEET_MIN_ROW_HEIGHT = 28;
const SHEET_MAX_ROW_HEIGHT = 160;
const HANDSONTABLE_LICENSE_KEY = window.BEYOND_HANDSONTABLE_LICENSE_KEY || "non-commercial-and-evaluation";
const HANDSONTABLE_CSS_URL = "https://cdn.jsdelivr.net/npm/handsontable/dist/handsontable.full.min.css";
const HANDSONTABLE_JS_URL = "https://cdn.jsdelivr.net/npm/handsontable/dist/handsontable.full.min.js";
const defaultRoles = ["Me", "Family", "Work", "Growth", "Service", "Health", "People"];
const isMacEnvironment = /Mac|iPhone|iPad/.test(navigator.platform || "") || /Macintosh|iPhone|iPad/.test(navigator.userAgent || "");
const timeSlots = Array.from({ length: 23 }, (_, i) => {
  const minutes = 8 * 60 + i * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});
const hourlyTimeSlots = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, "0")}:00`);
const personaTypes = {
  ceo: "CEO/대표",
  entrepreneur: "개인사업자/프리랜서",
  owner: "자영업자/매장 운영자",
  employee: "직장인/팀원",
  manager: "관리자/팀장",
  student: "학생",
  growth: "Self Growth",
  secondLife: "Next Chapter",
  other: "기타",
};

const defaultProfileFields = {
  personaType: "",
  personaTypesSecondary: [],
  personaCustom: "",
  age: "",
  job: "",
  roles: "",
  goals: "",
  decisionPrinciples: "",
  currentChallenges: "",
  strengths: "",
  risks: "",
  energyWindow: "",
  coachingStyle: "",
  openingDirection: "",
  healthStatus: "",
  medications: "",
  exerciseLimits: "",
  activityLevel: "",
  exerciseGoal: "",
  recoveryPattern: "",
};

const defaultAppSettings = {
  language: "ko",
  schedule: {
    startTime: "08:00",
    endTime: "19:30",
  },
  sections: {
    menu: {
      week: true,
      month: true,
      projects: false,
      notes: true,
      memos: true,
      sheets: false,
      year: true,
    },
    day: { dailyPulseVisible: true },
    week: { carryForwardCompass: true },
    month: { showCalendarAnnotations: true },
    projects: { slideDetail: true },
    money: { showAmounts: true },
    weather: { enabled: true, locationMode: "default", region: "ulsan" },
    sheets: { titleHeaders: true },
    backup: {
      format: "json+xls",
      email: { frequency: "off", recipient: "", lastSentAt: "" },
    },
  },
};

const languageLabels = {
  en: {
    search: "Search",
    day: "Today",
    week: "Week",
    month: "Month",
    projects: "Projects",
    notes: "Money",
    memos: "Memo",
    sheets: "Sheets",
    year: "Year",
    foundation: "Settings",
  },
  ko: {
    search: "검색/질문",
    day: "오늘",
    week: "주간",
    month: "월간",
    projects: "프로젝트",
    notes: "Money",
    memos: "메모",
    sheets: "시트",
    year: "연간",
    foundation: "설정",
  },
};

const commonUiLabels = {
  en: {
    searchToggle: "Ask",
    run: "Go",
    searchEyebrow: "Search",
    quickSearch: "Quick Search",
    searchPlaceholder: "Search or ask",
    topCarryover: "Carryover",
    topSearchCount: "Search",
    loginNeeded: "Login required",
  },
  ko: {
    searchToggle: "검색/질문",
    run: "실행",
    searchEyebrow: "검색",
    quickSearch: "빠른 검색",
    searchPlaceholder: "검색 또는 질문",
    topCarryover: "이월",
    topSearchCount: "검색",
    loginNeeded: "로그인 필요",
  },
};

const settingsLanguageLabels = {
  en: {
    titleEyebrow: "Settings",
    title: "My Setup",
    shortcuts: { year: "Year Calendar", day: "Today View", search: "Ask" },
    tabs: { user: "About Me", app: "App Options" },
    appTitle: "App Options",
    appEyebrow: "App Controls",
    appIntro: "Daily settings stay first. Operations, approval, and backup stay together below.",
    appGroups: [
      ["Core Workflow", "Settings used every day in Today view."],
      ["View & Sections", "Rules for menus, calendars, and visible Money details."],
      ["Operations & Data", "Projects, AI, user approval, and backup in one place."],
    ],
    profileSummary: {
      eyebrow: "Profile Setup",
      title: "Start with five answers.",
      items: [
        ["Basic", "Identity, work, goal, issue, coaching style"],
        ["Optional", "Mission, values, roles, rhythm, health"],
        ["Result", "Better decisions without a long form"],
      ],
    },
    primaryLanguage: "Language",
    appItems: [
      ["Today · Top Tasks", "Keep the daily task list compact, carry unfinished items forward, and read time hints such as 2:00 or (14:00).", "DB saved"],
      ["Today · Schedule", "Choose 30 min or 1 hour blocks. Set the visible start and end time for your day.", ""],
      ["Main Menu", "Choose which sections appear in the main menu. Today and Settings always stay visible.", ""],
      ["Week", "Weekly Focus, role actions, Sunday-start weeks, and carry-forward items.", "Sun start"],
      ["Month · Year", "Sunday-start calendars, Korean holidays, lunar notes, anniversaries, and year navigation.", "YYYY. MM. DD."],
      ["Money", "Show or hide amounts when Money items appear in Today or Week.", ""],
      ["Weather", "Record today's weather automatically and use it for schedule, travel, and energy coaching.", ""],
      ["Projects", "Project list, slide-in detail page, next action, and project money simulation.", "Slide detail"],
      ["Ask · AI", "Ask questions, get section coaching, and use your profile, goals, tasks, and schedule as context.", "Allowed accounts"],
      ["User Approval", "Approve pending signups, pause accounts, and assign CEO, Director, Manager, or Staff roles.", "Admin only"],
      ["Email Backup", "Email the same Excel backup generated by Export. File export and import stay in the top controls.", ""],
    ],
    steps: [
      ["Basic Profile", "Only the fields AI coaching uses immediately."],
    ],
    benefit: "Five short answers are enough to start. Open optional details only when you want more precise coaching.",
    profileMap: ["Basics", "Optional"],
    profileStages: [
      ["Basics", "Ready-to-use profile", "Short answers are enough. One clear line per field is better than a long essay."],
      ["Optional", "Open only when useful", "Mission, roles, rhythm, and health stay available without crowding the first screen."],
    ],
    profileLabels: {
      personaType: "Closest Type",
      personaTypesSecondary: "Other Type",
      personaCustom: "Current Work",
      age: "Life Stage",
      job: "Title / Role",
      roles: "People / Duties I Carry",
      goals: "What I Want to Change This Year",
      decisionPrinciples: "Rules I Keep",
      currentChallenges: "Main Issue This Month",
      strengths: "How Work Goes Well",
      risks: "When I Delay",
      energyWindow: "Best Energy",
      coachingStyle: "Preferred Coaching Style",
      openingDirection: "Opening Message Direction",
      healthStatus: "Body Status",
      medications: "Care / Medication",
      exerciseLimits: "Exercise Limits",
      activityLevel: "Activity Level",
      exerciseGoal: "Movement Goal",
      recoveryPattern: "Sleep / Recovery",
    },
    placeholders: {
      mission: "What do I stand for? What rule should guide my choices?",
      value: "What matters",
      personaCustom: "e.g. I handle real estate development and operations",
      age: "e.g. 40s, 52",
      job: "e.g. CEO, manager, trainer",
      roles: "e.g. company, family, investment, health, team management",
      goals: "e.g. stabilize cash flow, recover health, finish delayed projects",
      decisionPrinciples: "e.g. no overpromising, check cash first, protect family time",
      currentChallenges: "e.g. delayed schedule, money checks, low energy",
      strengths: "e.g. faster alone, clearer with numbers, stronger after meetings",
      risks: "e.g. delay big tasks, cannot refuse requests, work late at night",
      energyWindow: "e.g. 9-11 AM, after 10 PM",
      coachingStyle: "e.g. short and direct, warm, numbers first",
      openingDirection: "e.g. help me start with courage, planning, diligence, and clear priorities",
      healthStatus: "e.g. back pain, blood pressure, fatigue",
      medications: "Medicine, checkups, care routines",
      exerciseLimits: "Health cautions, movements to avoid, medication/checkup notes",
      activityLevel: "e.g. mostly sitting, walk twice a week",
      exerciseGoal: "e.g. walk 20 min daily, rebuild strength",
      recoveryPattern: "e.g. 6 hours sleep, tired after lunch",
    },
    roleLabels: ["Role", "Goal", "Recharge"],
  },
  ko: {
    titleEyebrow: "설정",
    title: "나에게 맞추기",
    shortcuts: { year: "연간 달력", day: "오늘 화면", search: "검색/질문" },
    tabs: { user: "사용자 설정", app: "앱 설정" },
    appTitle: "앱 설정",
    appEyebrow: "앱 관리",
    appIntro: "자주 쓰는 흐름은 위에, 운영과 백업은 아래에 모았습니다.",
    appGroups: [
      ["핵심 사용 흐름", "오늘 화면에서 매일 반복해서 쓰는 설정입니다."],
      ["화면과 섹션", "메뉴 표시, 달력, Money 표시처럼 화면에 보이는 규칙입니다."],
      ["운영과 데이터", "프로젝트, AI, 사용자 승인, 백업을 한곳에서 관리합니다."],
    ],
    profileSummary: {
      eyebrow: "사용자 입력",
      title: "처음에는 5개만 입력합니다",
      items: [
        ["기본", "정체성, 하는 일, 목표, 고민, 코칭 방식"],
        ["선택", "사명, 가치, 역할, 리듬, 건강"],
        ["효과", "긴 설문 없이 오늘 판단부터 좋아집니다"],
      ],
    },
    primaryLanguage: "언어",
    appItems: [
      ["오늘 · 우선업무", "우선업무를 촘촘하게 유지하고, 미완료 이월과 10:00 같은 시간 표기를 자동 반영합니다.", "DB 저장"],
      ["오늘 · 시간별 일정", "30분/1시간 단위와 하루에 보일 시작시간, 종료시간을 설정합니다.", ""],
      ["메인 메뉴", "필요한 섹션만 메인 메뉴에 보이게 합니다. 오늘과 설정은 항상 표시됩니다.", ""],
      ["주간", "위클리 포커스, 역할별 핵심행동, 日 시작 주간, 이월 항목을 관리합니다.", "日 시작"],
      ["월간 · 연간", "日 시작 달력, 한국 공휴일, 음력 표시, 기념일, 연도 이동을 관리합니다.", "년. 월. 일."],
      ["Money", "오늘/주간에 Money 항목이 보일 때 금액 표시 여부를 정합니다.", ""],
      ["날씨", "오늘 날씨를 자동으로 기록하고 이동, 외부 일정, 체력 코칭에 반영합니다.", ""],
      ["프로젝트", "프로젝트 목록, 세부 페이지, 다음 행동, 프로젝트 자금 시뮬레이션을 관리합니다.", "슬라이드 상세"],
      ["검색 · AI", "입력한 목표, 업무, 일정, 사용자 정보를 바탕으로 질문과 섹션별 코칭을 제공합니다.", "허용 계정"],
      ["사용자 승인 관리", "가입한 사용자를 승인, 보류, 정지하고 등급을 조정합니다.", "관리자 전용"],
      ["메일 백업", "상단 내보내기와 같은 Excel 백업을 메일로 받을 주기만 정합니다. 가져오기는 상단 버튼에서 처리합니다.", ""],
    ],
    steps: [
      ["기본 입력", "AI 코칭에 바로 필요한 정보만 먼저 입력합니다."],
    ],
    benefit: "아래 5개만 있어도 오늘의 우선순위, 일정 배치, 코칭 문장이 사용자 상황에 맞게 조정됩니다.",
    profileMap: ["기본 입력", "선택 입력"],
    profileStages: [
      ["기본 입력", "오늘부터 바로 쓰는 정보", "길게 쓰지 않아도 됩니다. 한 줄씩만 적어도 충분합니다."],
      ["선택 입력", "더 정확한 코칭을 원할 때만 열기", "사명, 역할, 실행 리듬, 건강 정보는 필요할 때 천천히 채웁니다."],
    ],
    profileLabels: {
      personaType: "가장 가까운 모습",
      personaTypesSecondary: "다른 모습",
      personaCustom: "지금 하는 일",
      age: "연령대",
      job: "직함/현재 역할",
      roles: "챙겨야 할 사람/일",
      goals: "올해 바꾸고 싶은 것",
      decisionPrinciples: "꼭 지킬 것",
      currentChallenges: "이번 달 가장 신경 쓰이는 일",
      strengths: "일이 잘 풀리는 방식",
      risks: "자주 미루는 상황",
      energyWindow: "집중이 잘 되는 시간",
      coachingStyle: "원하는 코칭 방식",
      openingDirection: "오프닝 방향",
      healthStatus: "몸 상태",
      medications: "관리/투약",
      exerciseLimits: "주의할 점",
      activityLevel: "활동량",
      exerciseGoal: "운동 목표",
      recoveryPattern: "수면/회복",
    },
    placeholders: {
      mission: "나는 무엇을 기준으로 선택할 것인가? 오늘과 미래를 이끄는 원칙을 적어보세요.",
      value: "중요한 가치",
      personaCustom: "예: 부동산 개발과 운영을 챙깁니다",
      age: "예: 40대, 52세",
      job: "예: 대표, 매니저, 트레이너",
      roles: "예: 회사 운영, 가족, 투자, 건강, 팀 관리",
      goals: "예: 현금흐름 안정, 건강 회복, 미뤄둔 프로젝트 끝내기",
      decisionPrinciples: "예: 무리한 약속 금지, 현금 먼저 확인, 가족시간 지키기",
      currentChallenges: "예: 일정이 밀림, 자금 확인, 체력 저하, 가족시간 부족",
      strengths: "예: 혼자 정리할 때, 숫자로 볼 때, 사람을 만나면 빨라짐",
      risks: "예: 일이 너무 크면 미룸, 부탁을 거절 못함, 밤에 몰아서 함",
      energyWindow: "예: 오전 9-11시, 밤 10시 이후",
      coachingStyle: "예: 짧고 단호하게, 따뜻하게, 숫자로",
      openingDirection: "예: 담대하게 결정하도록, 계획을 먼저 세우도록, 성실하게 한 칸씩 채우도록",
      healthStatus: "예: 허리 통증, 혈압 관리, 피로감",
      medications: "복용약, 검진, 관리 루틴",
      exerciseLimits: "피해야 할 운동, 관리 중인 건강 이슈, 검진/투약 메모",
      activityLevel: "예: 앉아 있는 시간이 많음, 주 2회 걷기",
      exerciseGoal: "예: 매일 20분 걷기, 근력 회복",
      recoveryPattern: "예: 6시간 수면, 점심 이후 피곤함",
    },
    roleLabels: ["역할", "목표", "회복"],
  },
};

let selectedDate = todayInPlanner();
let selectedFinanceMonth = monthKey(selectedDate);
let selectedMemoKey = "";
let memoListScroll = 0;
let memoSearchQuery = "";
let activeMoneyDraftId = "";
// Cache migration reads schedule settings, task constants, and merge helpers.
// Bootstrap state first; migrate only after all module bindings are initialized.
let state = loadEmptyState();
let plannerMutationSeq = 0;
let todaySliceRequestSeq = 0;
const todaySliceCache = new Map();
let carryoverTaskCache = { key: "", version: "", items: [] };
const carryoverTaskCacheByDate = new Map();
const carryoverSuppressionCacheByDate = new Map();
let pendingServerStateMerge = null;
let pendingServerStateMergeTimer = 0;
let searchQuery = "";
let aiSearch = { query: "", answer: "", loading: false, error: "" };
let activeCoachSection = "";
let activeCoachTab = "coach";
let coachActionRegistry = [];
let saveStatus = { ready: false, environment: "db", message: "저장 확인 중", saving: false };
let accountSaveReady = false;
let initialServerHydrationFinished = false;
let accountSaveTimer = 0;
let plannerSaveRetryCount = 0;
let plannerSaveInFlight = null;
let passiveRefreshTimer = 0;
let passiveServerPullInFlight = false;
let resumeServerValidationTimer = 0;
let resumeServerValidationPending = false;
let resumeServerValidationRequired = false;
let resumeServerValidationRetryCount = 0;
let plannerHiddenAt = 0;
let lastServerUpdatedAt = "";
let sidebarRenderTimer = 0;
let activeViewRenderTimer = 0;
let activeViewRenderFrame = 0;
let backgroundRenderTimer = 0;
let plannerMaintenanceTimer = 0;
let displayCacheTimer = 0;
let plannerBaseCacheTimer = 0;
let sidebarRenderFrame = 0;
let pendingActiveViewRenderOptions = {};
const AUTH_REFRESH_TIMEOUT_MS = 8000;
const STATE_FETCH_TIMEOUT_MS = 10000;
const STATE_SAVE_TIMEOUT_MS = 15000;
const LONG_SUSPEND_SERVER_FIRST_MS = 60 * 1000;
let bootSlowTimer = 0;
const DEFAULT_WEATHER_COORDS = weatherRegions.ulsan;
const WEATHER_CACHE_KEY = "beyondWork.weather.v1";
let weatherState = { status: "idle", icon: "", temp: null, code: null, label: "", summary: "", advice: "" };
let daySwipeKey = "";
let dayPanelProgrammaticScrollUntil = 0;
let plannerMode = localStorage.getItem("beyondWorkMode") || "";
let settingsTab = "user";
let onboardingDefaultCollapsed = null;
const installationId = getInstallationId();
const dayPanelOrder = ["week", "main", "memo"];
let currentDayPanel = "main";
let dailyHeaderFitFrame = 0;
let classicViewportFitFrame = 0;
let dailyCalendarMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
let dailyCalendarSwipeSuppressClick = false;
let dailyCalendarPickerOpen = false;
let weekCalendarMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
let weekCalendarSwipeSuppressClick = false;
let plannerCalendarMode = "";
let plannerCalendarViewDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
let plannerCalendarYearOpen = false;
let plannerCalendarTriggerId = "";
let activePostponeCalendar = null;
let monthCalendarSwipeSuppressClick = false;
let monthDateTap = { key: "", at: 0 };
let mobileDayFocusResetTimer = 0;
let dailyFieldEditingUntil = 0;
let dailyTextEditingActive = false;
let activeInputEditingUntil = 0;
let activeTextEditingUntil = 0;
let recentDailyTaskMutationUntil = 0;
let dailyTaskRefreshTimer = 0;
let lockTimer = 0;
let privacyTimer = 0;
let isLocked = false;
let isPrivacyBlind = false;
let financeTurnDirection = 0;
let financeSwipeSuppressClick = false;
let projectDetailOpen = false;
let projectSlideOpening = false;
let projectSwipeSuppressClick = false;
let selectedSheetId = state.customSheets.activeId;
let selectedSheetCell = "A1";
let selectedSheetHeader = null;
let sheetDetailOpen = false;
let sheetSlideOpening = false;
let sheetSwipeSuppressClick = false;
let sheetHeaderResizeSuppressClick = false;
let sheetHot = null;
let sheetHotId = "";
let sheetHotRenderLock = false;
let handsontableLoadPromise = null;
let mobileDayFocusMode = "split";
let repeatManagerMode = "list";
let repeatEditingIndex = -1;
let repeatEditingDraft = null;
let pendingUndoAction = null;
let undoNoticeTimer = 0;
let backupEmailCheckTimer = 0;
let approvalUsersLoaded = false;
let approvalUsersLoading = false;
let approvalUsers = [];
let approvalStats = { total: 0, pending: 0, approved: 0, suspended: 0, rejected: 0 };
const TASK_CYCLE_LOCK_MS = 900;
const taskCycleLocks = new Map();
let pendingDailyTaskControlSave = null;
const POSTPONE_PICKER_GUARD_MS = 180;
const postponePickerGuards = new WeakMap();

function el(id) {
  return document.getElementById(id);
}

function confirmDelete(message = "삭제할까요? 이 작업은 되돌리기 어렵습니다.") {
  return window.confirm(message);
}

function markPostponePickerGuard(task) {
  if (!task || typeof task !== "object") return;
  postponePickerGuards.set(task, Date.now() + POSTPONE_PICKER_GUARD_MS);
}

function isPostponePickerGuarded(task) {
  if (!task || typeof task !== "object") return false;
  const guardedUntil = postponePickerGuards.get(task) || 0;
  if (guardedUntil > Date.now()) return true;
  if (guardedUntil) postponePickerGuards.delete(task);
  return false;
}

function clonePlannerState(source = state) {
  return JSON.parse(JSON.stringify(source));
}

function captureUndo(label = "작업") {
  pendingUndoAction = {
    label,
    state: clonePlannerState(state),
    selectedDate: iso(selectedDate),
    selectedFinanceMonth,
    selectedSheetId,
    selectedSheetCell,
    activeView: document.querySelector(".view.active")?.id?.replace("view-", "") || "day",
  };
}

function getUndoNoticeNode() {
  let node = el("undoNotice");
  if (node) return node;
  node = document.createElement("div");
  node.id = "undoNotice";
  node.className = "undo-notice";
  node.hidden = true;
  node.innerHTML = `
    <span class="undo-notice-text"></span>
    <button class="undo-notice-action" type="button">되돌리기</button>
    <button class="undo-notice-close" type="button" aria-label="닫기">×</button>
  `;
  node.querySelector(".undo-notice-action").addEventListener("click", restoreUndoAction);
  node.querySelector(".undo-notice-close").addEventListener("click", hideUndoNotice);
  document.body.appendChild(node);
  return node;
}

function showUndoNotice(message = "작업을 완료했습니다.") {
  if (!pendingUndoAction) return;
  const node = getUndoNoticeNode();
  node.querySelector(".undo-notice-text").textContent = message;
  node.hidden = false;
  node.classList.add("is-visible");
  window.clearTimeout(undoNoticeTimer);
  undoNoticeTimer = window.setTimeout(hideUndoNotice, 9000);
}

function hideUndoNotice() {
  const node = el("undoNotice");
  if (!node) return;
  node.classList.remove("is-visible");
  window.clearTimeout(undoNoticeTimer);
  undoNoticeTimer = window.setTimeout(() => {
    node.hidden = true;
  }, 180);
}

function restoreUndoAction() {
  if (!pendingUndoAction) return;
  if (pendingUndoAction.assistantGuard && !pendingUndoAction.assistantGuard()) {
    pendingUndoAction = null;
    hideUndoNotice();
    window.alert("다른 변경 사항을 보호하기 위해 일괄 실행 취소를 중단했습니다.");
    return;
  }
  const snapshot = pendingUndoAction;
  pendingUndoAction = null;
  state = migrateState(snapshot.state);
  selectedDate = parseDate(snapshot.selectedDate || iso(todayInPlanner()));
  selectedFinanceMonth = snapshot.selectedFinanceMonth || monthKey(selectedDate);
  selectedSheetId = snapshot.selectedSheetId || state.customSheets?.activeId || "";
  selectedSheetCell = snapshot.selectedSheetCell || "A1";
  saveState({ fastSave: true });
  if (snapshot.activeView) showView(snapshot.activeView === "sheets" ? "day" : snapshot.activeView);
  renderAll();
  hideUndoNotice();
}

function requirePlannerAuth() {
  const session = getAuthSession();
  if (session?.email) return;
  const next = encodeURIComponent(`${window.location.pathname}${window.location.search}${window.location.hash}`);
  window.location.replace(`../login/?next=${next}`);
  throw new Error("Beyond Work login required");
}

function getAuthSession() {
  try {
    const session = JSON.parse(localStorage.getItem(AUTH_SESSION_KEY) || "null");
    let users = {};
    try {
      users = JSON.parse(localStorage.getItem(AUTH_USERS_KEY) || "{}") || {};
    } catch {
      // A damaged display cache must not invalidate the separate login session.
    }
    const user = session?.email ? users[session.email] : null;
    if (!session?.email) return null;
    if (session.provider !== "supabase" || !session.accessToken) return null;
    return {
      ...session,
      tier: normalizeAccountTier(user?.tier || session.tier),
      name: user?.name || session.name || "",
      approvalStatus: user?.approvalStatus || session.approvalStatus || "approved",
      isApprovalAdmin: Boolean(user?.isApprovalAdmin || session.isApprovalAdmin || isApprovalAdminEmail(session.email)),
    };
  } catch {
    return null;
  }
}

function isAuthSessionExpired(session, leewaySeconds = 60) {
  const expiresAt = Number(session?.expiresAt || 0);
  return Boolean(expiresAt && expiresAt * 1000 <= Date.now() + leewaySeconds * 1000);
}

async function fetchWithTimeout(resource, options = {}, timeoutMs = STATE_FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(resource, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

function networkErrorMessage(error, fallback = "서버 응답 지연") {
  if (error?.name === "AbortError") return fallback;
  return error?.message || fallback;
}

async function ensureFreshAuthSession(forceRefresh = false) {
  const session = getAuthSession();
  if (!session?.accessToken) return null;
  if (!forceRefresh && !isAuthSessionExpired(session)) return session;
  if (!session.refreshToken) {
    localStorage.removeItem(AUTH_SESSION_KEY);
    return null;
  }
  try {
    const response = await fetchWithTimeout("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "refresh", refreshToken: session.refreshToken }),
    }, AUTH_REFRESH_TIMEOUT_MS);
    let payload = {};
    try {
      payload = await response.json();
    } catch {
      payload = {};
    }
    if (!response.ok || !payload.session?.accessToken) {
      const error = new Error(payload.error || "로그인 세션을 갱신할 수 없습니다.");
      error.transient = ![400,401,403].includes(response.status) || payload.retryable === true;
      throw error;
    }
    const user = payload.user || {};
    const nextSession = {
      ...session,
      email: String(user.email || session.email).toLowerCase(),
      tier: normalizeAccountTier(user.tier || session.tier),
      name: user.name || session.name || "",
      approvalStatus: user.approvalStatus || session.approvalStatus || "approved",
      isApprovalAdmin: Boolean(user.isApprovalAdmin || session.isApprovalAdmin || isApprovalAdminEmail(user.email || session.email)),
      provider: "supabase",
      accessToken: payload.session.accessToken,
      refreshToken: payload.session.refreshToken || session.refreshToken,
      expiresAt: payload.session.expiresAt || session.expiresAt || "",
      refreshedAt: new Date().toISOString(),
    };
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(nextSession));
    cacheAuthUser(nextSession);
    return getAuthSession();
  } catch (error) {
    // A temporary Auth outage must never erase the last usable account session
    // or its account-scoped display cache. PostgREST decides whether the access
    // token is still valid when planner data is requested.
    if (error?.transient !== false) return session;
    localStorage.removeItem(AUTH_SESSION_KEY);
    return null;
  }
}

function cacheAuthUser(session) {
  if (!session?.email) return;
  try {
    const users = JSON.parse(localStorage.getItem(AUTH_USERS_KEY) || "{}");
    users[session.email] = {
      ...(users[session.email] || {}),
      email: session.email,
      name: session.name || users[session.email]?.name || "",
      tier: normalizeAccountTier(session.tier),
      approvalStatus: session.approvalStatus || "approved",
      isApprovalAdmin: Boolean(session.isApprovalAdmin || isApprovalAdminEmail(session.email)),
      provider: "supabase",
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
  } catch {
    // Auth cache is only a display helper; DB access depends on the session token.
  }
}

function logoutPlanner() {
  localStorage.removeItem(AUTH_SESSION_KEY);
  const next = encodeURIComponent(`${window.location.pathname}${window.location.search}${window.location.hash}`);
  window.location.href = `../login/?next=${next}`;
}

async function updateAccountPassword() {
  const message = el("accountPasswordMessage");
  const passwordInput = el("accountNewPassword");
  const confirmInput = el("accountNewPasswordConfirm");
  const button = el("accountPasswordButton");
  const nextPassword = passwordInput?.value || "";
  const confirmPassword = confirmInput?.value || "";
  if (message) message.textContent = "";
  if (nextPassword.length < 6) {
    if (message) message.textContent = "6자리 이상으로 설정하세요.";
    passwordInput?.focus();
    return;
  }
  if (nextPassword !== confirmPassword) {
    if (message) message.textContent = "확인 비밀번호가 일치하지 않습니다.";
    confirmInput?.focus();
    return;
  }
  const session = await ensureFreshAuthSession();
  if (!session?.accessToken) {
    if (message) message.textContent = "다시 로그인 후 변경하세요.";
    return;
  }
  try {
    if (button) button.disabled = true;
    if (message) message.textContent = "변경 중입니다...";
    const response = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_password", accessToken: session.accessToken, password: nextPassword }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || "비밀번호를 변경하지 못했습니다.");
    passwordInput.value = "";
    confirmInput.value = "";
    if (message) message.textContent = "비밀번호가 변경되었습니다.";
  } catch (error) {
    if (message) message.textContent = error.message || "비밀번호 변경 실패";
  } finally {
    if (button) button.disabled = false;
  }
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function iso(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function monthKey(date = selectedDate) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

function weekKey(date = selectedDate) {
  return iso(startOfWeek(date));
}

function parseDate(value) {
  return new Date(`${value}T00:00:00`);
}

function getWeekdayLabels() {
  return getAppLanguage() === "ko" ? weekdayLabelsKo : weekdayLabelsEn;
}

function getWeekdayLabel(dayIndex) {
  return getWeekdayLabels()[Number(dayIndex)] || "";
}

function getWeekdayName(dayIndex) {
  return (getAppLanguage() === "ko" ? weekdayNamesKo : weekdayNamesEn)[Number(dayIndex)] || "";
}

function getWeekdayIndices() {
  return weekdayLabelsKo.map((_, index) => index);
}

function formatDate(date) {
  return `${date.getFullYear()}. ${pad(date.getMonth() + 1)}. ${pad(date.getDate())}. (${getWeekdayLabel(date.getDay())})`;
}

function formatYearMonth(date) {
  return `${date.getFullYear()}. ${pad(date.getMonth() + 1)}.`;
}

function formatDailyTitleDate(date) {
  return formatDate(date);
}

function formatShortDate(date) {
  return `${pad(date.getMonth() + 1)}/${pad(date.getDate())}(${getWeekdayLabel(date.getDay())})`;
}

function formatCompassDate(date) {
  return formatDate(date);
}

function todayInPlanner() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

const DAILY_EDIT_LOCK_HOURS = 48;

function getDayEditBoundary(dayKey = iso(selectedDate)) {
  const date = parseDate(dayKey);
  if (Number.isNaN(date.getTime())) return new Date();
  date.setDate(date.getDate() + 1);
  return date;
}

function isDailyEditLocked(dayKey = iso(selectedDate)) {
  const boundary = getDayEditBoundary(dayKey);
  return Date.now() - boundary.getTime() >= DAILY_EDIT_LOCK_HOURS * 60 * 60 * 1000;
}

function showDailyEditLockNotice(dayKey = iso(selectedDate)) {
  const now = Date.now();
  if (showDailyEditLockNotice.lastShownAt && now - showDailyEditLockNotice.lastShownAt < 5000) return;
  showDailyEditLockNotice.lastShownAt = now;
  window.alert(`${formatDate(parseDate(dayKey))} 기록은 48시간이 지나 보존 모드입니다. 내용은 그대로 보존되고 수정할 수 없습니다.`);
}

function guardDailyEdit(dayKey = iso(selectedDate), event = null) {
  if (!isDailyEditLocked(dayKey)) return false;
  event?.preventDefault?.();
  event?.stopPropagation?.();
  showDailyEditLockNotice(dayKey);
  return true;
}

function startOfWeek(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  d.setDate(d.getDate() - day);
  return d;
}

function daysBetween(a, b) {
  return Math.round((b - a) / 86400000);
}

function getInstallationId() {
  let id = localStorage.getItem(INSTALLATION_KEY);
  if (!id) {
    id = `installation-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    try { localStorage.setItem(INSTALLATION_KEY, id); } catch {
      // A device identifier is optional for reading the authenticated planner.
    }
  }
  return id;
}

function plannerStorageKey() {
  const session = getAuthSession();
  const account = session?.email ? encodeURIComponent(session.email) : "anonymous";
  return `${STORAGE_KEY}.${account}`;
}

function plannerStateMetaKey() {
  const session = getAuthSession();
  const account = session?.email ? encodeURIComponent(session.email) : "anonymous";
  return `${STATE_META_KEY}.${account}`;
}

function plannerStateBaseKey(email = getAuthSession()?.email || "") {
  const account = email ? encodeURIComponent(email) : "anonymous";
  return `${STATE_BASE_KEY}.${account}`;
}

function plannerDisplayCacheKey(email = getAuthSession()?.email || "") {
  const account = email ? encodeURIComponent(email) : "anonymous";
  return `${LAST_DISPLAY_CACHE_KEY}.${account}`;
}

function hasCachedPlannerState() {
  return Boolean(loadCachedPlannerState());
}

const TASK_COMPLETION_ALIAS_KEYS = ["completed", "checked", "complete", "isDone"];
const TASK_NON_COMPLETION_STATUSES = ["위임", "취소", "연기", "진행중"];

function isTaskCompletionTruthyValue(value) {
  if (value === true || value === 1) return true;
  if (typeof value !== "string") return false;
  return ["true", "1", "yes", "y", "done", "complete", "completed", "checked", "완료", "완료됨"].includes(value.trim().toLowerCase());
}

function isTaskCompletionFalsyValue(value) {
  if (value === false || value === 0 || value === null) return true;
  if (typeof value !== "string") return false;
  return ["", "false", "0", "no", "n", "미완료", "진행중", "취소", "연기", "위임"].includes(value.trim().toLowerCase());
}

function isNonCompletionTaskStatus(status = "") {
  return TASK_NON_COMPLETION_STATUSES.includes(String(status || "").trim());
}

function setTaskCompletionState(task = {}, completed = false) {
  task.done = Boolean(completed);
  TASK_COMPLETION_ALIAS_KEYS.forEach((key) => {
    task[key] = Boolean(completed);
  });
  return task;
}

function hasTaskCompletionRecord(task = {}, dayKey = "") {
  if (!task || isNonCompletionTaskStatus(task.status)) return false;
  const completedDate = String(task.completedDate || "").trim();
  if (dayKey && completedDate) return completedDate === dayKey;
  return Boolean(completedDate || task.completedAt || TASK_COMPLETION_ALIAS_KEYS.some((key) => isTaskCompletionTruthyValue(task[key])));
}

function newTaskId() {
  return `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function hasTaskVisibleText(task = {}) {
  return Boolean(String(task?.text || "").trim());
}

function hasTaskSystemIdentity(task = {}) {
  return Boolean(
    task?.repeatId ||
      task?.projectTaskId ||
      task?.financeItemId ||
      task?.postponedFrom ||
      task?.postponeId ||
      task?.weeklyPostponedFrom ||
      task?.carryoverForkFrom ||
      task?.carryoverSourceDate,
  );
}

function isBlankTaskPlaceholder(task = {}) {
  return !hasTaskVisibleText(task) && !String(task?.delegate || "").trim() && !hasTaskSystemIdentity(task);
}

function resetBlankTaskPlaceholder(task = {}) {
  if (!isPlainPlannerObject(task) || !isBlankTaskPlaceholder(task)) return task;
  task.status = "미완료";
  setTaskCompletionState(task, false);
  task.completedDate = "";
  task.completedAt = "";
  task.carryoverDoneDate = "";
  task.postponeDate = "";
  task.postponeMode = "";
  task.deletedFromDate = "";
  task.deletedAt = "";
  task.priorityUnset = true;
  return task;
}

function createDisplayOnlyBlankTask() {
  const task = setTaskCompletionState({
    id: newTaskId(),
    text: "",
    status: "미완료",
    delegate: "",
    priorityUnset: true,
    __displayOnly: true,
  }, false);
  task.order = Number.MAX_SAFE_INTEGER;
  return task;
}

function normalizeTask(task = {}) {
  task.id ||= newTaskId();
  const status = String(task.status || "").trim();
  const completed = isTaskCompleted(task) || hasTaskCompletionRecord(task);
  if (["위임", "취소", "연기"].includes(status)) {
    task.status = status;
    setTaskCompletionState(task, false);
  } else if (completed) {
    task.status = "완료";
    setTaskCompletionState(task, true);
  } else if (status === "진행중") {
    task.status = "진행중";
    setTaskCompletionState(task, false);
  } else {
    task.status = "미완료";
    setTaskCompletionState(task, false);
  }
  task.delegate ||= "";
  task.carryoverDeletedFrom ||= "";
  resetBlankTaskPlaceholder(task);
  if (!task.text?.trim() && task.status === "미완료" && task.priorityUnset === undefined) {
    task.priorityUnset = true;
  }
  return task;
}

function getTaskOrder(task = {}) {
  const order = Number(task.order);
  return Number.isFinite(order) ? order : Number.MAX_SAFE_INTEGER;
}

function hasTaskOrder(task = {}) {
  return Number.isFinite(Number(task.order));
}

function assignTaskOrder(day, task) {
  day.taskOrderCounter = Math.max(1, Number(day.taskOrderCounter || 1));
  const maxOrder = priorities
    .flatMap(([priority]) => day.tasks?.[priority] || [])
    .reduce((max, item) => Math.max(max, Number(item?.order) || 0), 0);
  day.taskOrderCounter = Math.max(day.taskOrderCounter, maxOrder + 1);
  task.order = day.taskOrderCounter++;
  return task.order;
}

function ensureTaskOrder(day, task) {
  if (!task || hasTaskOrder(task)) return;
  assignTaskOrder(day, task);
}

function assignTaskOrderAfterActive(day, task) {
  if (!day || !task) return;
  day.taskOrderCounter = Math.max(1, Number(day.taskOrderCounter || 1));
  const maxActiveOrder = priorities
    .flatMap(([priority]) => day.tasks?.[priority] || [])
    .filter((item) => item !== task && isActiveTaskSlot(item))
    .reduce((max, item) => Math.max(max, Number(item?.order) || 0), 0);
  const nextOrder = Math.max(maxActiveOrder + 1, day.taskOrderCounter);
  task.order = nextOrder;
  day.taskOrderCounter = nextOrder + 1;
}

function findCurrentTaskLocation(day, taskRef, fallbackPriority = "", fallbackIndex = -1, options = {}) {
  if (!day || !taskRef) return null;
  if (options.normalize !== false) normalizeDayTasks(day, options.dayKey || iso(selectedDate));
  if (taskRef.id) {
    for (const [priority] of priorities) {
      const list = day.tasks?.[priority] || [];
      const index = list.findIndex((task) => task.id === taskRef.id);
      if (index >= 0) return { task: list[index], priority, index };
    }
    // A rerender can reorder or replace the list while an old row still has
    // an event handler. Never apply that handler to a different task by index.
    return null;
  }
  for (const [priority] of priorities) {
    const list = day.tasks?.[priority] || [];
    const index = list.indexOf(taskRef);
    if (index >= 0) return { task: list[index], priority, index };
  }
  const fallbackList = day.tasks?.[fallbackPriority] || [];
  const fallback = fallbackList[fallbackIndex];
  return fallback ? { task: fallback, priority: fallbackPriority, index: fallbackIndex } : null;
}

function resolveDailyTaskEditLocation(day, taskRef, fallbackPriority = "A", fallbackIndex = -1) {
  if (!day || !taskRef) return null;
  const existing = findCurrentTaskLocation(day, taskRef, fallbackPriority, fallbackIndex, { normalize: false });
  if (existing?.task) return existing;
  const targetPriority = ["A", "B", "C"].includes(fallbackPriority) ? fallbackPriority : "A";
  delete taskRef.__displayOnly;
  normalizeTask(taskRef);
  day.tasks ||= { A: [], B: [], C: [] };
  day.tasks[targetPriority] ||= [];
  day.tasks[targetPriority].push(taskRef);
  return { task: taskRef, priority: targetPriority, index: day.tasks[targetPriority].length - 1 };
}

function normalizeDayTasks(day, dayKey = iso(selectedDate), tasksById = null) {
  if (!day) return;
  day.tasks ||= { A: emptyTasks(DAILY_EMPTY_TASK_MIN), B: [], C: [] };
  day.taskOrderCounter = Math.max(1, Number(day.taskOrderCounter || 1));
  normalizeDeletedFinanceTaskIds(day);
  normalizeDeletedCarryoverTaskIdentities(day);
  normalizeDeletedTaskIdentities(day);
  priorities.forEach(([priority]) => {
    day.tasks[priority] ||= [];
    day.tasks[priority].forEach((task) => {
      normalizeTask(task);
      if (!hasTaskOrder(task)) assignTaskOrder(day, task);
    });
  });
  dedupeMaterializedCarryoverCopies(day, dayKey, tasksById);
  alignDailyTaskPriorityLocations(day);
  compactEmptyDailyTaskSlots(day);
}

function alignDailyTaskPriorityLocations(day) {
  if (!day?.tasks) return false;
  const moves = [];
  priorities.forEach(([priority]) => {
    const list = day.tasks[priority] || [];
    list.forEach((task) => {
      if (!isActiveTaskSlot(task)) return;
      if (task.priorityUnset === true) return;
      const storedPriority = ["A", "B", "C"].includes(task.priority) ? task.priority : "";
      if (!storedPriority) {
        task.priority = priority;
        return;
      }
      if (storedPriority !== priority) moves.push({ fromPriority: priority, toPriority: storedPriority, task });
    });
  });
  if (!moves.length) return false;
  moves.forEach(({ fromPriority, toPriority, task }) => {
    const fromList = day.tasks[fromPriority] || [];
    const index = fromList.indexOf(task);
    if (index >= 0) fromList.splice(index, 1);
    day.tasks[toPriority] ||= [];
    if (!day.tasks[toPriority].includes(task)) day.tasks[toPriority].push(task);
  });
  return true;
}

function compactEmptyDailyTaskSlots(day) {
  if (!day?.tasks) return;
  const emptyRefs = priorities.flatMap(([priority]) =>
    (day.tasks[priority] || []).map((task, index) => ({ priority, task, index })).filter(({ task }) => !isActiveTaskSlot(task)),
  );
  if (emptyRefs.length > DAILY_EMPTY_TASK_MAX) {
    emptyRefs
      .slice(DAILY_EMPTY_TASK_MAX)
      .sort((a, b) => b.index - a.index)
      .forEach(({ priority, task }) => {
        const list = day.tasks[priority] || [];
        const index = list.indexOf(task);
        if (index >= 0) list.splice(index, 1);
      });
  }
  let emptyCount = priorities.reduce((sum, [priority]) => sum + (day.tasks[priority] || []).filter((task) => !isActiveTaskSlot(task)).length, 0);
  while (emptyCount < DAILY_EMPTY_TASK_MIN) {
    const task = setTaskCompletionState({ id: newTaskId(), text: "", status: "미완료", delegate: "", priorityUnset: true }, false);
    assignTaskOrder(day, task);
    day.tasks.A.push(task);
    emptyCount += 1;
  }
}

function loadState() {
  const cached = loadCachedPlannerState();
  if (cached) return cached;
  return loadEmptyState();
}

function readStoredPlannerState(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "null");
    if (!parsed || typeof parsed !== "object") return null;
    const cachedState = migrateState(parsed);
    return hasPlannerContent(cachedState) ? cachedState : null;
  } catch {
    return null;
  }
}

function readDisplayCachedPlannerState(key, sessionEmail = getAuthSession()?.email || "") {
  try {
    const cached = JSON.parse(localStorage.getItem(key) || "null");
    if (!cached?.state) return null;
    if (sessionEmail && cached.accountEmail !== sessionEmail) return null;
    if (!sessionEmail && cached.accountEmail) return null;
    const cachedState = migrateState(cached.state);
    return hasPlannerContent(cachedState) ? cachedState : null;
  } catch {
    return null;
  }
}

function loadCachedPlannerState() {
  const sessionEmail = getAuthSession()?.email || "";
  const accountCache = readStoredPlannerState(plannerStorageKey());
  if (accountCache) return accountCache;
  const accountDisplayCache = readDisplayCachedPlannerState(plannerDisplayCacheKey(sessionEmail), sessionEmail);
  if (accountDisplayCache) return accountDisplayCache;
  const legacyDisplayCache = readDisplayCachedPlannerState(LAST_DISPLAY_CACHE_KEY, sessionEmail);
  if (legacyDisplayCache) return legacyDisplayCache;
  return null;
}

function persistDisplayCache(nextState = state) {
  try {
    const sessionEmail = getAuthSession()?.email || "";
    // The account snapshot already provides the browser-side recovery copy.
    // Storing two more full copies can exhaust Safari's storage quota.
    if (localStorage.getItem(plannerStorageKey())) return;
    const hasContent = hasPlannerContent(nextState);
    if (!hasContent) {
      const existingCache = readDisplayCachedPlannerState(plannerDisplayCacheKey(sessionEmail), sessionEmail)
        || readDisplayCachedPlannerState(LAST_DISPLAY_CACHE_KEY, sessionEmail);
      if (existingCache) return;
    }
    const payload = {
      accountEmail: getAuthSession()?.email || "",
      updatedAt: new Date().toISOString(),
      state: nextState,
    };
    localStorage.setItem(plannerDisplayCacheKey(sessionEmail), JSON.stringify(payload));
    // Keep one account-scoped fallback preview, not a second global copy.
  } catch {
    // Display cache is only a startup preview; DB saving remains authoritative.
  }
}

function queueDisplayCachePersist(nextState = state, delay = 900) {
  window.clearTimeout(displayCacheTimer);
  displayCacheTimer = window.setTimeout(() => persistDisplayCache(nextState), delay);
}

function readPlannerBaseState() {
  const runtimeBase = runtimePlannerBases.get(plannerStateBaseKey());
  if (runtimeBase) return clonePlannerValue(runtimeBase);
  try {
    const meta = getStateMeta();
    if (Object.hasOwn(meta, "baseSnapshotUpdatedAt") && meta.baseSnapshotUpdatedAt !== getServerBaseUpdatedAt(meta)) return null;
    const parsed = JSON.parse(localStorage.getItem(plannerStateBaseKey()) || "null");
    if (!parsed || typeof parsed !== "object") return null;
    const baseState = migrateState(parsed);
    return baseState;
  } catch {
    return null;
  }
}

function writePlannerBaseState(nextState = state, updatedAt = lastServerUpdatedAt) {
  try {
    const snapshot = clonePlannerValue(nextState);
    runtimePlannerBases.set(plannerStateBaseKey(), snapshot);
    const cached = writePlannerCacheValue(plannerStateBaseKey(), JSON.stringify(snapshot));
    saveStateMeta({ baseSnapshotUpdatedAt: cached ? updatedAt : "" });
  } catch {
    // Base snapshots are only used to merge concurrent edits safely.
  }
}

function queuePlannerBaseStatePersist(nextState = state) {
  // A merge baseline is an acknowledged server revision, not a display cache.
  // Persist it before returning: a deferred closure over live state records
  // later unsaved edits as the baseline and makes restart merges discard them.
  window.clearTimeout(plannerBaseCacheTimer);
  writePlannerBaseState(nextState);
}

function normalizeDeletedFinanceTaskIds(day = {}) {
  if (!Array.isArray(day.deletedFinanceTaskIds)) {
    day.deletedFinanceTaskIds = [];
    return day.deletedFinanceTaskIds;
  }
  day.deletedFinanceTaskIds = Array.from(new Set(day.deletedFinanceTaskIds.map(String).filter(Boolean)));
  return day.deletedFinanceTaskIds;
}

function normalizeDeletedCarryoverTaskIdentities(day = {}) {
  if (!Array.isArray(day.deletedCarryoverTaskIdentities)) {
    day.deletedCarryoverTaskIdentities = [];
    return day.deletedCarryoverTaskIdentities;
  }
  day.deletedCarryoverTaskIdentities = Array.from(new Set(day.deletedCarryoverTaskIdentities.map(String).filter(Boolean)));
  return day.deletedCarryoverTaskIdentities;
}

function normalizeDeletedTaskIdentities(day = {}) {
  if (!Array.isArray(day.deletedTaskIdentities)) {
    day.deletedTaskIdentities = [];
    return day.deletedTaskIdentities;
  }
  day.deletedTaskIdentities = Array.from(new Set(day.deletedTaskIdentities.map(String).filter(Boolean)));
  return day.deletedTaskIdentities;
}

function createPlannerTaskLookup(sourceState = state) {
  const tasksById = new Map();
  Object.values(sourceState.days || {}).forEach((day) => {
    priorities.forEach(([priority]) => {
      (day?.tasks?.[priority] || []).forEach((task) => {
        if (task.id && !tasksById.has(task.id)) tasksById.set(task.id, task);
      });
    });
  });
  return tasksById;
}

function migrateState(nextState) {
  nextState.appSettings = normalizeAppSettings(nextState.appSettings);
  nextState.finance ||= createFinanceState();
  normalizeFinanceState(nextState.finance);
  nextState.projects ||= createProjectState();
  normalizeProjectState(nextState.projects);
  nextState.customSheets ||= createCustomSheetsState();
  normalizeCustomSheetsState(nextState.customSheets);
  nextState.notes ||= { projects: Array.from({ length: 8 }, () => ""), references: Array.from({ length: 8 }, () => ""), freeform: "" };
  nextState.profile = { ...defaultProfileFields, ...(nextState.profile || {}) };
  if (!Array.isArray(nextState.profile.personaTypesSecondary)) nextState.profile.personaTypesSecondary = [];
  nextState.calendar ||= {};
  nextState.calendar.events ||= [];
  nextState.scheduleUnitChanges = normalizeScheduleUnitChanges(nextState.scheduleUnitChanges);
  nextState.repeats ||= {};
  nextState.repeats.priorityTasks ||= emptyRepeatRules(REPEAT_PRIORITY_MIN_ROWS);
  while (nextState.repeats.priorityTasks.length < REPEAT_PRIORITY_MIN_ROWS) nextState.repeats.priorityTasks.push(emptyRepeatRule());
  nextState.repeats.priorityTasks.forEach(normalizeRepeatRule);
  const tasksById = createPlannerTaskLookup(nextState);
  Object.entries(nextState.weeks || {}).forEach(([key, week]) => normalizePlannerWeekRecord(week, key, nextState));
  Object.entries(nextState.days || {}).forEach(([dayKey, day]) => normalizePlannerDayRecord(day, dayKey, tasksById));
  return nextState;
}

function normalizePlannerWeekRecord(week, key, sourceState = state) {
  if (!week || typeof week !== "object") return week;
  week.priorities ||= createWeeklyPriorities(key, sourceState);
  normalizeDeletedWeeklyPriorityCarryovers(week);
  while (week.priorities.length < 5) week.priorities.push(setTaskCompletionState({ text: "", status: "미완료", priorityUnset: true }, false));
  week.priorities.forEach(normalizeWeeklyPriority);
  consolidateWeeklyPriorityCarryovers(week);
  week.compass ||= [];
  week.compass = week.compass.filter((item) => item.role !== "일");
  week.compass.forEach((item) => {
    if (Array.isArray(item.actions)) item.actions = item.actions.slice(0, 2);
  });
  return week;
}

function normalizePlannerDayRecord(day, dayKey, tasksById = null) {
  if (!day || typeof day !== "object") return day;
  day.memo ||= "";
  day.memoTitle ||= "";
  normalizeSelfAssessment(day);
  day.appointmentMerges ||= {};
  day.autoTaskScheduleLinks ||= {};
  normalizeDeletedFinanceTaskIds(day);
  normalizeDeletedCarryoverTaskIdentities(day);
  normalizeDeletedTaskIdentities(day);
  day.scheduleUnit = normalizeScheduleUnit(day.scheduleUnit || "");
  ensureAppointmentSlots(day, day.scheduleUnit);
  normalizeAppointmentMerges(day);
  normalizeDayTasks(day, dayKey, tasksById);
  applyDeletedDailyTaskIdentities(day, dayKey, tasksById);
  dedupeDailyTaskCopies(day, dayKey, tasksById);
  return day;
}

function preparePlannerStateForPersistence(nextState = state) {
  if (!nextState || typeof nextState !== "object") return nextState;
  // Resolve roots against this snapshot, including incoming server records.
  // Rebuild for each pass so removed or replaced parents cannot stay cached.
  const tasksById = createPlannerTaskLookup(nextState);
  Object.entries(nextState.days || {}).forEach(([dayKey, day]) => {
    if (!day) return;
    day.appointmentMerges ||= {};
    day.autoTaskScheduleLinks ||= {};
    normalizeDeletedFinanceTaskIds(day);
    normalizeDeletedCarryoverTaskIdentities(day);
    normalizeDeletedTaskIdentities(day);
    normalizeAppointmentMerges(day);
    normalizeDayTasks(day, dayKey, tasksById);
    applyDeletedDailyTaskIdentities(day, dayKey, tasksById);
    dedupeDailyTaskCopies(day, dayKey, tasksById);
    purgePrematureCarryoverEntries(day, dayKey);
    clearOrphanTaskScheduleLinks(day);
    clearMisdatedDirectTaskScheduleLinks(day, dayKey);
  });
  return nextState;
}

function createCustomSheetsState() {
  const firstSheet = createCustomSheet("새 시트 1", "blank");
  return { activeId: firstSheet.id, items: [firstSheet] };
}

function createCustomSheet(name = "새 시트", template = "blank") {
  const sheet = {
    id: `sheet-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    name,
    rows: 12,
    columns: 6,
    cells: {},
    formats: {},
    columnWidths: [],
    rowHeights: [],
    titleRows: 0,
    titleColumns: 0,
  };
  applySheetTemplate(sheet, template);
  return sheet;
}

function normalizeCustomSheetsState(customSheets) {
  customSheets.items = Array.isArray(customSheets.items) ? customSheets.items : [];
  if (!customSheets.items.length) customSheets.items.push(createCustomSheet("새 시트 1", "blank"));
  customSheets.items.forEach((sheet, index) => {
    sheet.id ||= `sheet-${Date.now()}-${index}-${Math.random().toString(16).slice(2)}`;
    sheet.name = String(sheet.name || `시트 ${index + 1}`).slice(0, 40);
    sheet.rows = Math.max(SHEET_MIN_ROWS, Math.min(SHEET_MAX_ROWS, Number(sheet.rows) || 12));
    sheet.columns = Math.max(SHEET_MIN_COLUMNS, Math.min(SHEET_MAX_COLUMNS, Number(sheet.columns) || 6));
    sheet.cells = sheet.cells && typeof sheet.cells === "object" ? sheet.cells : {};
    sheet.formats = sheet.formats && typeof sheet.formats === "object" ? sheet.formats : {};
    sheet.columnWidths = normalizeSheetSizes(sheet.columnWidths, sheet.columns, SHEET_DEFAULT_COLUMN_WIDTH, SHEET_MIN_COLUMN_WIDTH, SHEET_MAX_COLUMN_WIDTH);
    sheet.rowHeights = normalizeSheetSizes(sheet.rowHeights, sheet.rows, SHEET_DEFAULT_ROW_HEIGHT, SHEET_MIN_ROW_HEIGHT, SHEET_MAX_ROW_HEIGHT);
    sheet.titleRows = clampNumber(sheet.titleRows, 0, 1, 0);
    sheet.titleColumns = clampNumber(sheet.titleColumns, 0, 1, 0);
  });
  if (!customSheets.items.some((sheet) => sheet.id === customSheets.activeId)) {
    customSheets.activeId = customSheets.items[0].id;
  }
}

function normalizeSheetSizes(values, count, fallback, min, max) {
  const next = Array.isArray(values) ? values.slice(0, count) : [];
  while (next.length < count) next.push(fallback);
  return next.map((value) => clampNumber(value, min, max, fallback));
}

function applySheetTemplate(sheet, template) {
  const templates = {
    checklist: {
      columns: 6,
      headers: ["완료", "중요도", "점검 항목", "담당", "확인일", "메모"],
      types: ["checkbox", "general", "general", "general", "date", "general"],
      widths: [70, 76, 220, 110, 118, 220],
      samples: [
        ["FALSE", "A", "오늘 반드시 확인할 점검 항목", "나", "", "기준과 결과를 짧게 기록"],
        ["FALSE", "B", "정기 확인 항목", "", "", ""],
      ],
    },
    finance: {
      columns: 7,
      headers: ["확인", "구분", "내용", "예정일", "수입", "지출", "메모"],
      types: ["checkbox", "general", "general", "date", "currency", "currency", "general"],
      widths: [68, 86, 210, 118, 120, 120, 220],
      samples: [
        ["FALSE", "지출", "카드대금", "", "", "", "우선업무 반영 필요"],
        ["FALSE", "수입", "계약금", "", "", "", "입금 확인"],
      ],
    },
    projectAction: {
      columns: 8,
      headers: ["상태", "프로젝트", "다음 행동", "담당", "시작일", "마감일", "리스크", "메모"],
      types: ["general", "general", "general", "general", "date", "date", "general", "general"],
      widths: [86, 190, 240, 110, 118, 118, 180, 220],
      samples: [
        ["진행", "신규 프로젝트", "이번 주 첫 실행 행동", "나", "", "", "의사결정 지연", "오늘 우선업무로 연결"],
        ["대기", "운영 개선", "자료 확인", "", "", "", "", ""],
      ],
    },
    meeting: {
      columns: 7,
      headers: ["일시", "회의명", "참석자", "결정사항", "후속업무", "담당", "기한"],
      types: ["date", "general", "general", "general", "general", "general", "date"],
      widths: [118, 180, 170, 260, 240, 110, 118],
      samples: [
        ["", "주간 회의", "참석자", "결정된 내용", "다음 행동", "담당자", ""],
      ],
    },
    goalTracker: {
      columns: 8,
      headers: ["Goal", "Area", "Metric", "Now", "Target", "Progress", "Next Action", "Check Date"],
      types: ["general", "general", "general", "number", "number", "number", "general", "date"],
      widths: [210, 130, 130, 92, 92, 92, 240, 118],
      samples: [
        ["Main Goal", "Work", "Done Count", "", "", "", "First action today", ""],
        ["Growth Goal", "Growth", "Study Time", "", "", "", "", ""],
      ],
    },
    client: {
      columns: 8,
      headers: ["구분", "이름/회사", "연락처", "관계", "최근 접촉", "다음 연락", "관심/이슈", "메모"],
      types: ["general", "general", "general", "general", "date", "date", "general", "general"],
      widths: [86, 170, 150, 110, 118, 118, 220, 220],
      samples: [
        ["Client", "Name", "", "Key", "", "", "Need", "Next contact note"],
      ],
    },
    profitSim: {
      columns: 8,
      headers: ["항목", "구분", "예상수입", "예상비용", "확률", "예상손익", "시점", "메모"],
      types: ["general", "general", "currency", "currency", "number", "currency", "date", "general"],
      widths: [180, 90, 120, 120, 80, 130, 118, 220],
      samples: [
        ["프로젝트 A", "수입", "", "", "80", "=C2*E2/100-D2", "", "확률 반영 손익"],
        ["외주 비용", "비용", "", "", "100", "=C3*E3/100-D3", "", ""],
      ],
    },
  };
  templates.project = templates.projectAction;
  const preset = templates[template];
  if (!preset) return;
  sheet.columns = preset.columns;
  sheet.titleRows = 1;
  sheet.titleColumns = 0;
  sheet.columnWidths = normalizeSheetSizes(preset.widths, sheet.columns, SHEET_DEFAULT_COLUMN_WIDTH, SHEET_MIN_COLUMN_WIDTH, SHEET_MAX_COLUMN_WIDTH);
  preset.headers.forEach((header, index) => {
    const reference = `${sheetColumnLabel(index)}1`;
    sheet.cells[reference] = header;
    sheet.formats[reference] = { type: "general", bold: true, fill: "sage", align: "center" };
    for (let row = 2; row <= sheet.rows; row += 1) {
      const cellReference = `${sheetColumnLabel(index)}${row}`;
      if (preset.types[index] !== "general") sheet.formats[cellReference] = { type: preset.types[index] };
    }
  });
  (preset.samples || []).forEach((rowValues, rowIndex) => {
    rowValues.forEach((value, columnIndex) => {
      const reference = `${sheetColumnLabel(columnIndex)}${rowIndex + 2}`;
      sheet.cells[reference] = value;
    });
  });
}

function createFinanceState() {
  return {
    months: createFinanceMonths(),
    fixed: Array.from({ length: 6 }, () => emptyMoneyItem("지출")),
    issueMemo: "",
    decisionMemo: "",
    showAmounts: true,
  };
}

function emptyMoneyItem(type = "지출") {
  return {
    id: `money-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    type,
    title: "",
    amount: "",
    dueDay: "",
    status: "예정",
    memo: "",
    taskDate: "",
    startDate: "",
    repeatEndMode: "none",
    repeatEndDate: "",
  };
}

function financeMonthKeys() {
  const year = Number(String(selectedFinanceMonth || monthKey(selectedDate)).split("-")[0]) || selectedDate.getFullYear();
  return Array.from({ length: 12 }, (_, index) => `${year}-${pad(index + 1)}`);
}

function createFinanceMonths() {
  return Object.fromEntries(financeMonthKeys().map((key) => [key, Array.from({ length: 5 }, () => emptyMoneyItem())]));
}

function normalizeFinanceState(finance) {
  if (!finance.months) {
    finance.months = createFinanceMonths();
    const legacyMonth = monthKey(selectedDate);
    if (Array.isArray(finance.monthly)) finance.months[legacyMonth] = finance.monthly;
  }
  delete finance.monthly;
  finance.fixed ||= [];
  finance.issueMemo ||= "";
  finance.decisionMemo ||= "";
  finance.showAmounts = finance.showAmounts !== false;
  financeMonthKeys().forEach((key) => {
    finance.months[key] ||= Array.from({ length: 5 }, () => emptyMoneyItem());
    while (finance.months[key].length < 5) finance.months[key].push(emptyMoneyItem());
  });
  while (finance.fixed.length < 6) finance.fixed.push(emptyMoneyItem("지출"));
  Object.keys(finance.months).forEach((key) => {
    finance.months[key] = finance.months[key].map((item) => normalizeMoneyItem(item));
  });
  finance.fixed = finance.fixed.map((item) => normalizeMoneyItem(item, "지출"));
  normalizeFixedMoneyStartDates(finance.fixed);
}

function ensureFinanceMonth(key = selectedFinanceMonth) {
  state.finance ||= createFinanceState();
  state.finance.months ||= {};
  state.finance.months[key] ||= Array.from({ length: 5 }, () => emptyMoneyItem());
  while (state.finance.months[key].length < 5) state.finance.months[key].push(emptyMoneyItem());
  state.finance.months[key] = state.finance.months[key].map((item) => normalizeMoneyItem(item));
  return state.finance.months[key];
}

function normalizeMoneyItem(item, fallbackType = "지출") {
  return {
    id: item?.id || `money-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    type: moneyTypes.includes(item?.type) ? item.type : fallbackType,
    title: item?.title || "",
    amount: item?.amount || "",
    dueDay: item?.dueDay || "",
    category: normalizeMoneyCategory(item?.category, item),
    status: moneyStatuses.includes(item?.status) ? item.status : "예정",
    memo: item?.memo || "",
    taskDate: item?.taskDate || "",
    startDate: item?.startDate || "",
    repeatEndMode: item?.repeatEndMode === "date" ? "date" : "none",
    repeatEndDate: item?.repeatEndDate || "",
  };
}

function normalizeMoneyCategory(category = "", item = {}) {
  if (moneyCategories.includes(category)) return category;
  return inferMoneyCategory(item);
}

function inferMoneyCategory(item = {}) {
  const source = `${item.title || ""} ${item.memo || ""} ${item.type || ""}`.toLowerCase();
  if (!source.trim()) return "";
  if (/카드|체크|신용|대금|롯데|삼성|현대|국민|신한|비씨|bc|우리카드|하나카드/.test(source)) return "카드대금";
  if (/적금|예금|이자|대출|원리금|상환/.test(source)) return "적금/이자";
  if (/할부|분납/.test(source)) return "할부금";
  if (/렌탈|리스|구독|임대료/.test(source)) return "렌탈";
  if (/관리비|전기|수도|가스|수선|공과금|통신|인터넷/.test(source)) return "관리비";
  if (/세금|부가세|종소세|소득세|재산세|취득세|원천세|4대보험/.test(source)) return "세금";
  if (/보험/.test(source)) return "보험";
  if (/급여|인건비|임금|상여|퇴직/.test(source)) return "인건비";
  if (/식비|생활|마트|교통|용돈/.test(source)) return "생활비";
  if (/사업|거래처|재료|용역|광고|마케팅|사무|비품/.test(source)) return "사업비";
  return "";
}

function createProjectState() {
  return {
    items: [
      emptyProject("ㅇㅇ현장 공사계획", "construction"),
      emptyProject("ㅇㅇ 행사", "event"),
      emptyProject("새 프로젝트", "custom"),
    ],
  };
}

function emptyProject(title = "", templateType = "custom") {
  const normalizedType = projectTemplates[templateType] ? templateType : "custom";
  const project = {
    id: `project-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    title,
    templateType: normalizedType,
    status: "진행",
    owner: "",
    startDate: "",
    endDate: "",
    goal: "",
    nextAction: "",
    dueDate: "",
    budget: "",
    actual: "",
    notes: "",
    finances: [emptyProjectMoney("수입"), emptyProjectMoney("비용"), emptyProjectMoney("비용")],
  };
  applyProjectTemplateDefaults(project, normalizedType, { fillTitle: !title });
  return project;
}

function emptyProjectMoney(type = "비용") {
  return {
    id: `project-money-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    type,
    title: "",
    amount: "",
    probability: type === "수입" ? "70" : "100",
    timing: "",
    memo: "",
  };
}

function projectMoneyFromTemplate(item = {}) {
  const row = emptyProjectMoney(projectMoneyTypes.includes(item.type) ? item.type : "비용");
  row.title = item.title || "";
  row.amount = item.amount || "";
  row.probability = item.probability || row.probability;
  row.timing = item.timing || "";
  row.memo = item.memo || "";
  return row;
}

function projectTemplateMeta(projectOrType = "custom") {
  const type = typeof projectOrType === "string"
    ? projectOrType
    : normalizeProjectTemplateType(projectOrType);
  return projectTemplates[type] || projectTemplates.custom;
}

function projectHasFilledMoney(project = {}) {
  return (project.finances || []).some((item) => item.title?.trim() || item.amount?.trim() || item.memo?.trim());
}

function applyProjectTemplateDefaults(project, templateType = "custom", options = {}) {
  const type = projectTemplates[templateType] ? templateType : "custom";
  const meta = projectTemplateMeta(type);
  project.templateType = type;
  if (options.fillTitle && !project.title?.trim()) project.title = meta.sampleTitle;
  if (!project.nextAction?.trim()) project.nextAction = meta.nextAction || "";
  if (!project.notes?.trim()) project.notes = meta.notes || "";
  if (!projectHasFilledMoney(project)) {
    project.finances = meta.finances.map((item) => projectMoneyFromTemplate(item));
  }
  return project;
}

function normalizeProjectState(projects) {
  projects.items ||= [];
  if (!projects.items.length) projects.items = createProjectState().items;
  projects.items = projects.items.map((project) => normalizeProject(project));
  if (!projects.selectedId || !projects.items.some((project) => project.id === projects.selectedId)) {
    projects.selectedId = projects.items[0]?.id || "";
  }
}

function normalizeProject(project) {
  const templateType = normalizeProjectTemplateType(project);
  return {
    id: project?.id || `project-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    title: project?.title || "",
    templateType,
    status: projectStatuses.includes(project?.status) ? project.status : "진행",
    owner: project?.owner || "",
    startDate: project?.startDate || "",
    endDate: project?.endDate || "",
    goal: project?.goal || "",
    nextAction: project?.nextAction || "",
    dueDate: project?.dueDate || "",
    decisionText: typeof project?.decisionText === "string" ? project.decisionText : "",
    decisionDueDate: isValidIsoDate(project?.decisionDueDate) ? project.decisionDueDate : "",
    budget: project?.budget || "",
    actual: project?.actual || "",
    notes: project?.notes || "",
    finances: Array.isArray(project?.finances) ? project.finances.map((item) => normalizeProjectMoney(item)) : [emptyProjectMoney("수입"), emptyProjectMoney("비용")],
  };
}

function normalizeProjectTemplateType(project = {}) {
  if (projectTemplates[project?.templateType]) return project.templateType;
  const source = `${project?.title || ""} ${project?.goal || ""} ${project?.notes || ""}`;
  if (/공사|현장|시공|준공|수지|인허가|허가/.test(source)) return "construction";
  if (/행사|세미나|워크숍|모임|회의|체크리스트/.test(source)) return "event";
  return "custom";
}

function normalizeProjectMoney(item) {
  return {
    id: item?.id || `project-money-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    type: projectMoneyTypes.includes(item?.type) ? item.type : "비용",
    title: item?.title || "",
    amount: item?.amount || "",
    probability: item?.probability || (item?.type === "수입" ? "70" : "100"),
    timing: item?.timing || "",
    memo: item?.memo || "",
  };
}

function writePlannerCacheValue(key, value) {
  try { localStorage.setItem(key, value); return true; } catch {}
  // Only redundant display previews are disposable. Preserve the primary
  // pending snapshot, the merge baseline, and all recovery snapshots.
  try { localStorage.removeItem(plannerDisplayCacheKey()); } catch {}
  try {
    const legacy = JSON.parse(localStorage.getItem(LAST_DISPLAY_CACHE_KEY) || "null");
    if (legacy?.accountEmail === (getAuthSession()?.email || "")) localStorage.removeItem(LAST_DISPLAY_CACHE_KEY);
  } catch {}
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}

function saveState(options = {}) {
  // The snapshot includes any daily task controls edited since the last paint.
  pendingDailyTaskControlSave = null;
  captureTaskRecoveryHistory();
  const stateSnapshot = options.raw
    ? clonePlannerValue(state)
    : preparePlannerStateForPersistence(clonePlannerValue(state));
  const cached = writePlannerCacheValue(plannerStorageKey(), JSON.stringify(stateSnapshot));
  queueDisplayCachePersist(stateSnapshot, options.fastSave ? 1200 : 900);
  markLocalStateUpdated({ pendingSnapshotValid: cached });
  scheduleAccountSave(options.fastSave ? 120 : 650);
  if (!cached) {
    saveStatus.message = "기기 임시저장 공간 부족 · DB 저장 완료 전 종료하지 마세요";
    renderSidebarAfterDailyInput();
  }
}

function taskRecoverySnapshot(task = {}, priority = "A") {
  return {
    text: String(task.text || ""), status: String(task.status || (task.done ? "완료" : "미완료")),
    done: Boolean(task.done), priority, priorityUnset: Boolean(task.priorityUnset),
    delegate: String(task.delegate || ""), postponeDate: String(task.postponeDate || ""),
    carryoverStoppedAt: String(task.carryoverDeletedFrom || ""),
  };
}

function collectTaskRecoveryChanges(beforeDay = {}, afterDay = {}, dayKey = "") {
  const index = (day) => {
    const items = new Map();
    for (const priority of ["A", "B", "C"]) {
      for (const task of day.tasks?.[priority] || []) {
        if (task.id && String(task.text || "").trim()) items.set(task.id, taskRecoverySnapshot(task, priority));
      }
    }
    return items;
  };
  const before = index(beforeDay), after = index(afterDay);
  return [...before].flatMap(([taskId, previous]) => {
    const current = after.get(taskId) || null;
    if (JSON.stringify(previous) === JSON.stringify(current)) return [];
    return [{ dayKey, taskId, before: previous, after: current }];
  });
}

function captureTaskRecoveryHistory() {
  if (!getAuthSession()?.email) return;
  // A resumed edit still has a trustworthy before-state even while the save
  // gate waits for the DB. A disk-only startup cache cannot grant that trust.
  if (!accountSaveReady && !(initialServerHydrationFinished && runtimePlannerBases.has(plannerStateBaseKey()))) return;
  let baseline;
  try { baseline = readPlannerBaseState(); } catch { return; }
  if (!baseline) return;
  const changes = Object.keys(baseline.days || {}).flatMap((key) => collectTaskRecoveryChanges(baseline.days[key], state.days?.[key], key));
  if (!changes.length) return;
  state.taskRecoveryHistory ||= [];
  const known = new Set(state.taskRecoveryHistory.map((item) => JSON.stringify([item.dayKey, item.taskId, item.before, item.after])));
  changes.forEach((change) => {
    const signature = JSON.stringify([change.dayKey, change.taskId, change.before, change.after]);
    if (known.has(signature)) return;
    known.add(signature);
    const pending = state.taskRecoveryHistory.findLast((item) => item.dayKey === change.dayKey && item.taskId === change.taskId && !item.restoredAt && JSON.stringify(item.before) === JSON.stringify(change.before) && Date.now() - Date.parse(item.at) < 60000);
    if (pending) {
      pending.after = change.after;
      pending.at = new Date().toISOString();
      return;
    }
    state.taskRecoveryHistory.push({ id: newTaskId(), at: new Date().toISOString(), ...change });
  });
  state.taskRecoveryHistory = state.taskRecoveryHistory.sort((a, b) => String(a.at).localeCompare(String(b.at))).slice(-200);
}

function restoreTaskRecoveryCopy(entry) {
  if (!accountSaveReady || !getAuthSession()?.email || !entry?.id || !entry?.before?.text?.trim()) return false;
  const day = ensureDay(iso(todayInPlanner()));
  const id = `recovered:${entry.id}`;
  if (Object.values(day.tasks).flat().some((task) => task.id === id)) return false;
  const priority = ["A", "B", "C"].includes(entry.before.priority) ? entry.before.priority : "A";
  const task = setTaskCompletionState({ id, text: entry.before.text, priority, priorityUnset: entry.before.priorityUnset, status: "미완료", delegate: "", postponeDate: "", recoveryCopy: true }, false);
  assignTaskOrder(day, task);
  day.tasks[priority].push(task);
  entry.restoredAt = new Date().toISOString();
  const storedEntry = state.taskRecoveryHistory?.find((item) => item.id === entry.id);
  if (storedEntry) storedEntry.restoredAt = entry.restoredAt;
  selectedDate = todayInPlanner();
  saveCriticalPlannerAction("업무 복원본 저장 중");
  renderDay({ forceLists: true });
  return true;
}

function openTaskRecoveryHistory() {
  const korean = getAppLanguage() === "ko";
  let dialog = el("taskRecoveryDialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "taskRecoveryDialog";
    dialog.className = "task-recovery-dialog";
    dialog.setAttribute("aria-labelledby", "taskRecoveryTitle");
    document.body.append(dialog);
  }
  if (!accountSaveReady) {
    dialog.innerHTML = `<form method="dialog"><button class="recovery-close" aria-label="${korean ? "닫기" : "Close"}">×</button></form><h2 id="taskRecoveryTitle">${korean ? "변경 이력 · 되찾기" : "Task history & recovery"}</h2><p role="status">${korean ? "계정의 DB 기록을 확인하고 있습니다. 확인 후 이력을 표시합니다." : "Loading your account history from the database…"}</p>`;
    if (!dialog.open) dialog.showModal();
    window.setTimeout(() => { if (dialog.open) openTaskRecoveryHistory(); }, 400);
    return;
  }
  const records = [...(state.taskRecoveryHistory || [])].sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 200);
  const dates = [...new Set(records.map((entry) => entry.dayKey))].sort().reverse();
  dialog.innerHTML = `<form method="dialog"><button class="recovery-close" aria-label="${korean ? "닫기" : "Close"}">×</button></form>
    <h2 id="taskRecoveryTitle">${korean ? "변경 이력 · 되찾기" : "Task history & recovery"}</h2>
    <p>${korean ? "기능 적용 이후 저장한 우선업무의 이전 내용 · 최근 200건. 복원은 오늘에 미완료 복사본을 추가합니다." : "Previous task versions recorded after this feature was enabled. Latest 200 changes. Restore adds an open copy to today."}</p>
    <label>${korean ? "날짜" : "Date"} <select class="recovery-date"><option value="">${korean ? "모든 날짜" : "All dates"}</option>${dates.map((date) => `<option value="${escapeAttr(date)}">${escapeHtml(date)}</option>`).join("")}</select></label>
    <div class="recovery-records"></div>`;
  const list = dialog.querySelector(".recovery-records");
  const render = () => {
    const date = dialog.querySelector(".recovery-date").value;
    const filtered = records.filter((entry) => !date || entry.dayKey === date);
    list.innerHTML = filtered.length ? "" : `<p>${korean ? "아직 기록된 변경이 없습니다. 우선업무를 수정·완료·삭제하면 이전 내용이 남습니다." : "No recorded changes yet. Editing, completing or deleting a task records its previous version."}</p>`;
    filtered.forEach((entry) => {
      const row = document.createElement("article");
      row.className = "recovery-record";
      const label = entry.after ? (korean ? "변경" : "Changed") : (korean ? "삭제" : "Deleted");
      const at = new Date(entry.at).toLocaleString(korean ? "ko-KR" : "en-US");
      row.innerHTML = `<small>${escapeHtml(entry.dayKey)} · ${label} · ${escapeHtml(at)}</small><h3>${escapeHtml(entry.before.text)}</h3>
        <p>${korean ? "이전" : "Before"}: ${escapeHtml([entry.before.status, entry.before.priorityUnset ? "?" : entry.before.priority, entry.before.delegate, entry.before.postponeDate].filter(Boolean).join(" · "))}</p>
        ${entry.after ? `<p>${korean ? "이후" : "After"}: ${escapeHtml([entry.after.text, entry.after.status, entry.after.priorityUnset ? "?" : entry.after.priority, entry.after.delegate, entry.after.postponeDate].filter(Boolean).join(" · "))}</p>` : ""}
        <button type="button" class="recovery-restore">${entry.restoredAt ? (korean ? "복원본 추가됨" : "Copy added") : (korean ? "오늘에 미완료 복원본 추가" : "Add open copy to today")}</button>`;
      const button = row.querySelector("button");
      button.disabled = Boolean(entry.restoredAt) || !accountSaveReady;
      button.onclick = () => {
        if (button.dataset.confirm !== "yes") {
          button.dataset.confirm = "yes";
          button.textContent = korean ? "확인 · 현재 내용을 유지하고 복원본 추가" : "Confirm: keep current tasks and add a copy";
          return;
        }
        if (!restoreTaskRecoveryCopy(entry)) {
          button.dataset.confirm = "";
          button.textContent = korean ? "계정 연결을 확인한 후 다시 눌러주세요" : "Check your account connection and try again";
          return;
        }
        button.disabled = true;
        button.textContent = korean ? "복원본 추가됨 · 저장 상태를 확인하세요" : "Copy added · check save status";
      };
      list.append(row);
    });
  };
  dialog.querySelector("select").onchange = render;
  render();
  if (!dialog.open) dialog.showModal();
}

function saveCriticalPlannerAction(reason = "중요 변경 저장 중") {
  markDailyTaskMutation(2200);
  markPlannerInputEditing(900);
  markDailyFieldEditing(900);
  // Count the committed in-memory edit before serializing the full planner.
  // Invalidate first: carryover suppression changes as soon as a fork is edited.
  invalidateCarryoverTaskCache();
  refreshDailyStatusViews();
  saveState({ fastSave: true });
  if (accountSaveReady) window.setTimeout(() => flushPlannerSave(reason), 0);
  else scheduleAccountSave(120);
}

function saveDailyTaskControlAction(reason) {
  // Protect the in-memory edit from older server responses immediately.
  markDailyTaskMutation(2200);
  markLocalStateUpdated();
  saveStatus.saving = true;
  saveStatus.message = reason;
  renderPlannerSaveStatus();

  if (pendingDailyTaskControlSave) {
    pendingDailyTaskControlSave.reason = reason;
  } else {
    const pending = { reason, accountEmail: getAuthSession()?.email };
    pendingDailyTaskControlSave = pending;
    const save = () => {
      if (pendingDailyTaskControlSave !== pending) return;
      if (pending.accountEmail !== getAuthSession()?.email) {
        pendingDailyTaskControlSave = null;
        return;
      }
      if (accountSaveReady) flushPlannerSave(pending.reason);
      else saveState({ fastSave: true });
    };
    // Leave a frame for the row to paint before preparing the full snapshot.
    // The timer also runs when animation frames are paused.
    window.setTimeout(save, 100);
    window.requestAnimationFrame(() => window.requestAnimationFrame(save));
  }
  renderDayAfterTaskMutation({ deferRender: true });
}

function refreshDailyTaskRelatedViews() {
  renderSidebar();
  // Hidden grids are rendered from current state when opened. Rebuilding them
  // on Enter/blur also repeats their task and calendar analysis while typing.
  const activeView = getActiveViewName();
  if (activeView === "month") renderMonthCalendar();
  if (activeView === "week") renderWeek();
}

function scheduleDailyTaskRelatedRefresh(delay = 180) {
  window.clearTimeout(dailyTaskRefreshTimer);
  dailyTaskRefreshTimer = window.setTimeout(() => {
    if (dailyTextEditingActive || isDailyFieldEditingRecent()) {
      scheduleDailyTaskRelatedRefresh(700);
      return;
    }
    refreshDailyTaskRelatedViews();
  }, delay);
}

function flushDailyTaskRelatedRefresh() {
  window.clearTimeout(dailyTaskRefreshTimer);
  refreshDailyTaskRelatedViews();
}

function queueSidebarRender(delay = 90) {
  window.clearTimeout(sidebarRenderTimer);
  if (sidebarRenderFrame && typeof window.cancelAnimationFrame === "function") {
    window.cancelAnimationFrame(sidebarRenderFrame);
    sidebarRenderFrame = 0;
  }
  sidebarRenderTimer = window.setTimeout(() => {
    const run = () => {
      sidebarRenderFrame = 0;
      renderSidebar();
    };
    if (typeof window.requestAnimationFrame === "function") {
      sidebarRenderFrame = window.requestAnimationFrame(run);
    } else {
      run();
    }
  }, delay);
}

function renderSidebarAfterDailyInput() {
  // Never hide a pending/failed DB save behind the text-input render guard.
  renderPlannerSaveStatus();
  if (isAnyPlannerInputEditing()) {
    scheduleDailyTaskRelatedRefresh(700);
    return;
  }
  queueSidebarRender();
}

function canPersistDerivedState() {
  if (!getAuthSession()?.accessToken) return false;
  return Boolean(accountSaveReady && initialServerHydrationFinished && !resumeServerValidationRequired && !resumeServerValidationPending);
}

function knownServerStateUpdatedAt(meta = getStateMeta()) {
  if (lastServerUpdatedAt) return lastServerUpdatedAt;
  if (meta?.baseUpdatedAt) return meta.baseUpdatedAt;
  if (meta?.lastSavedAt) return meta.lastSavedAt;
  return meta?.dirty ? "" : meta?.updatedAt || "";
}

function plannerStateFetchUrl(options = {}) {
  if (options.forceFull) return "/api/state";
  const since = String(options.since ?? knownServerStateUpdatedAt()).trim();
  return since ? `/api/state?since=${encodeURIComponent(since)}` : "/api/state";
}

function applyServerNotModifiedPayload(payload = {}, message = "저장됨") {
  const updatedAt = payload.updatedAt || knownServerStateUpdatedAt();
  if (lastServerUpdatedAt && updatedAt && isTimestampNewer(lastServerUpdatedAt, updatedAt)) return;
  const localMeta = getStateMeta();
  accountSaveReady = true;
  saveStatus.ready = true;
  if (updatedAt) {
    lastServerUpdatedAt = updatedAt;
    if (hasCurrentRuntimeDirtyEdit(localMeta) || hasRuntimeLocalEditSince()) {
      saveStateMeta({ baseUpdatedAt: updatedAt, lastSavedAt: updatedAt, accountEmail: getAuthSession()?.email || "" });
      saveStatus.saving = true;
      saveStatus.message = "변경 저장 중";
      scheduleAccountSave(120);
      return;
    }
    saveStateMeta({
      updatedAt,
      lastSavedAt: updatedAt,
      baseUpdatedAt: updatedAt,
      dirty: false,
      accountEmail: getAuthSession()?.email || "",
    });
  }
  saveStatus.saving = false;
  saveStatus.message = message;
}

async function hydrateServerState(options = {}) {
  const hydrationStartedSeq = plannerMutationSeq;
  const hydrationBaseState = clonePlannerValue(state);
  try {
    hydrateServerConfig();
    const session = await ensureFreshAuthSession();
    if (!session?.accessToken) {
      accountSaveReady = false;
      saveStatus.ready = false;
      saveStatus.message = "다시 로그인 필요";
      logoutPlanner();
      return;
    }
    // A browser preview and its separate metadata can be out of sync after
    // quota failures. Never use that timestamp to skip the canonical boot read.
    const forceFull = true;
    const readState = () => fetchWithTimeout(plannerStateFetchUrl({ forceFull }), { cache: "no-store", headers: authStateHeaders() }, STATE_FETCH_TIMEOUT_MS);
    let response = await readState();
    if (response.status === 401 && !initialServerHydrationFinished && getAuthSession()?.accessToken === session.accessToken) {
      const renewed = await ensureFreshAuthSession(true);
      if (!renewed) {
        logoutPlanner();
        return;
      }
      if (renewed.email === session.email && renewed.accessToken !== session.accessToken) response = await readState();
    }
    if (!response.ok) throw new Error(await extractSaveError(response));
    const payload = await response.json();
    if (payload.updatedAt && lastServerUpdatedAt && isTimestampNewer(lastServerUpdatedAt, payload.updatedAt)) return;
    if (payload.notModified || (payload.exists !== false && !(payload.exists === true && isPlainPlannerObject(payload.state)))) {
      throw new Error("자료 전체를 불러오지 못했습니다. 다시 연결해주세요.");
    }
    accountSaveReady = true;
    saveStatus.ready = true;
    if (options.resumeValidation === true && payload.exists === true && initialServerHydrationFinished
        && payload.updatedAt && payload.updatedAt === lastServerUpdatedAt
        && runtimePlannerBases.has(plannerStateBaseKey())) {
      // A full DB read confirmed the acknowledged runtime revision. Keep live
      // controls attached so focus/input/click cannot race a redundant repaint.
      // A startup cache or an unvalidated disk baseline cannot take this path.
      applyServerNotModifiedPayload({ updatedAt: payload.updatedAt });
      renderSidebarAfterDailyInput();
      return { unchanged: true };
    }
    if (payload.exists && payload.state) {
      // The DB supplies the first visible list. The browser snapshot is held
      // in memory for recovery, and only validated pending edits may merge.
      const localMeta = getStateMeta();
      const hasRuntimeDirtyEdit = hasCurrentRuntimeDirtyEdit(localMeta);
      if (hasRuntimeDirtyEdit && !initialServerHydrationFinished) {
        preserveSuspendedPlannerSnapshot("재실행 전 미저장 상태");
      }
      if (!hasRuntimeDirtyEdit && localMeta.dirty) {
        preserveSuspendedPlannerSnapshot("이전 미저장 상태 · DB 확인 전 보존");
        const sessionEmail = getAuthSession()?.email || "";
        saveStateMeta({ dirty: false, accountEmail: sessionEmail });
      }
      if (
        (hasRuntimeDirtyEdit || hasRuntimeLocalEditSince(hydrationStartedSeq)) &&
        queueIncomingServerStateMerge({ ...payload, preferRemoteConflicts: options.resumeValidation === true || !initialServerHydrationFinished }, readPlannerBaseState() || hydrationBaseState, "입력 완료 후 최신 데이터 병합")
      ) {
        return;
      }
      setBootMessage("오늘의 화면을 최신 기준으로 맞추는 중");
      storeStateFromServer(payload, "저장됨");
    } else {
      const localMeta = getStateMeta();
      const localHasContent = hasPlannerContent(state);
      if (hasPendingPlannerSave(localMeta, "") && localHasContent) {
        lastServerUpdatedAt = "";
        saveStatus.message = "새 변경 저장 중";
        scheduleAccountSave(120);
        return;
      }
      // A missing DB row means a new account state. Never auto-upload leftover device/browser cache.
      state = loadEmptyState();
      selectedSheetId = state.customSheets.activeId;
      writePlannerCacheValue(plannerStorageKey(), JSON.stringify(state));
      persistDisplayCache();
      saveStateMeta({ updatedAt: "", lastSavedAt: "", baseUpdatedAt: "", dirty: false, accountEmail: getAuthSession()?.email || "" });
      saveStatus.message = "새 플래너 준비됨";
    }
  } catch (error) {
    accountSaveReady = false;
    saveStatus.ready = false;
    saveStatus.environment = "db";
    saveStatus.message = networkErrorMessage(error, "저장 연결 지연");
  }
}

function mergeTodaySlicePayload(payload, dayKey) {
  if (!payload?.ready || !payload?.exists || !payload.day || typeof payload.day !== "object") return false;
  // A date preview is never allowed to replace an unsaved checkbox edit or
  // a newer canonical server state, even when navigating back to a cached day.
  if (getStateMeta().dirty) return false;
  if (lastServerUpdatedAt && (!payload.updatedAt || isTimestampNewer(lastServerUpdatedAt, payload.updatedAt))) return false;
  const preferences = clonePlannerValue(payload.preferences || {});
  ["days", "weeks", "finance", "projects"].forEach((key) => delete preferences[key]);
  Object.assign(state, preferences);
  state.days ||= {};
  state.weeks ||= {};
  state.days[dayKey] = normalizePlannerDayRecord(clonePlannerValue(payload.day), dayKey);
  const targetWeek = weekKey(parseDate(dayKey));
  if (payload.week && typeof payload.week === "object" && Object.keys(payload.week).length) {
    state.weeks[targetWeek] = normalizePlannerWeekRecord(clonePlannerValue(payload.week), targetWeek, state);
  }
  invalidateCarryoverTaskCache();
  return true;
}

function showCachedTodaySlice(targetDate = selectedDate) {
  const dayKey = iso(targetDate);
  const payload = todaySliceCache.get(dayKey);
  if (!payload || !mergeTodaySlicePayload(payload, dayKey)) return false;
  renderActiveViewSections({ forceLists: true, dateShift: true });
  return true;
}

async function hydrateTodaySlice(targetDate = selectedDate, options = {}) {
  const session = getAuthSession();
  if (!session?.accessToken) return false;
  const dayKey = iso(targetDate);
  const requestSeq = ++todaySliceRequestSeq;
  const mutationSeq = plannerMutationSeq;
  try {
    const response = await fetchWithTimeout(
      `/api/today?date=${encodeURIComponent(dayKey)}`,
      { cache: "no-store", headers: authStateHeaders() },
      Math.min(STATE_FETCH_TIMEOUT_MS, 8000),
    );
    if (!response.ok) return false;
    const payload = await response.json().catch(() => null);
    if (!payload?.ready || !payload?.exists) return false;
    if (requestSeq !== todaySliceRequestSeq || plannerMutationSeq !== mutationSeq) return false;
    if (lastServerUpdatedAt && payload.updatedAt && isTimestampNewer(lastServerUpdatedAt, payload.updatedAt)) return false;
    if (!mergeTodaySlicePayload(payload, dayKey)) return false;
    todaySliceCache.set(dayKey, payload);
    if (iso(selectedDate) === dayKey && options.render !== false) {
      renderStartupFrame({ forceLists: true, skipWeather: true });
    }
    return true;
  } catch {
    return false;
  }
}

function loadEmptyState() {
  return {
    foundation: {
      mission: "",
      values: Array.from({ length: 6 }, () => ""),
      roles: defaultRoles.map((role) => ({ role, goal: "", renewal: "" })),
    },
    year: {
      goals: Array.from({ length: 8 }, () => ""),
      future: Array.from({ length: 8 }, () => ""),
    },
    months: {},
    weeks: {},
    days: {},
    repeats: {
      priorityTasks: emptyRepeatRules(REPEAT_PRIORITY_MIN_ROWS),
    },
    scheduleUnitChanges: [],
    appSettings: normalizeAppSettings(),
    profile: { ...defaultProfileFields },
    notes: {
      projects: Array.from({ length: 8 }, () => ""),
      references: Array.from({ length: 8 }, () => ""),
      freeform: "",
    },
    finance: createFinanceState(),
    projects: createProjectState(),
    customSheets: createCustomSheetsState(),
    calendar: {
      events: [],
    },
  };
}

function normalizeAppSettings(settings = {}) {
  const schedule = settings.schedule || {};
  const startTime = normalizeTimeValue(schedule.startTime, defaultAppSettings.schedule.startTime);
  const endTime = normalizeTimeValue(schedule.endTime, defaultAppSettings.schedule.endTime);
  const backupEmail = settings.sections?.backup?.email || settings.backupEmail || {};
  const weather = settings.sections?.weather || settings.weather || {};
  return {
    ...defaultAppSettings,
    ...settings,
    language: normalizeLanguage(settings.language),
    schedule: {
      ...defaultAppSettings.schedule,
      ...schedule,
      startTime,
      endTime: timeToMinutes(endTime) > timeToMinutes(startTime) ? endTime : defaultAppSettings.schedule.endTime,
    },
    sections: {
      ...defaultAppSettings.sections,
      ...(settings.sections || {}),
      menu: {
        ...defaultAppSettings.sections.menu,
        ...(settings.sections?.menu || {}),
      },
      money: {
        ...defaultAppSettings.sections.money,
        ...(settings.sections?.money || {}),
        showAmounts: settings.sections?.money?.showAmounts ?? settings.finance?.showAmounts ?? true,
      },
      weather: {
        ...defaultAppSettings.sections.weather,
        ...weather,
        enabled: weather.enabled !== false,
        locationMode: weather.locationMode === "device" ? "device" : "default",
        region: weatherRegions[weather.region] ? weather.region : defaultAppSettings.sections.weather.region,
      },
      backup: {
        ...defaultAppSettings.sections.backup,
        ...(settings.sections?.backup || {}),
        email: {
          ...defaultAppSettings.sections.backup.email,
          ...backupEmail,
          frequency: normalizeBackupEmailFrequency(backupEmail.frequency),
          recipient: String(backupEmail.recipient || "").trim(),
          lastSentAt: String(backupEmail.lastSentAt || ""),
        },
      },
    },
  };
}

function normalizeBackupEmailFrequency(value) {
  return ["off", "weekly", "monthly"].includes(value) ? value : "off";
}

async function hydrateServerConfig() {
  try {
    const response = await fetchWithTimeout("/api/config", { cache: "no-store" }, AUTH_REFRESH_TIMEOUT_MS);
    if (!response.ok) return;
    const payload = await response.json();
    saveStatus.environment = payload.storage === "supabase-db" ? "db" : payload.environment || "server";
  } catch {
    saveStatus.environment = "db";
  }
}

function scheduleAccountSave(delay = 650) {
  if (resumeServerValidationPending || resumeServerValidationRequired) {
    saveStatus.saving = true;
    saveStatus.message = "최신 데이터 확인 후 저장";
    renderSidebarAfterDailyInput();
    return;
  }
  if (!accountSaveReady) {
    const hasSession = Boolean(getAuthSession()?.accessToken);
    saveStatus.saving = hasSession;
    saveStatus.message = hasSession ? "저장 연결 확인 중" : "로그인이 필요합니다";
    renderSidebarAfterDailyInput();
    if (hasSession) {
      window.clearTimeout(accountSaveTimer);
      accountSaveTimer = window.setTimeout(async () => {
        await hydrateServerState();
        if (accountSaveReady && hasPendingPlannerSave()) {
          persistStateToServer();
        } else {
          saveStatus.saving = false;
          renderSidebarAfterDailyInput();
        }
      }, Math.max(delay, 900));
    }
    return;
  }
  window.clearTimeout(accountSaveTimer);
  saveStatus.saving = true;
  saveStatus.message = "저장 중";
  renderSidebarAfterDailyInput();
  accountSaveTimer = window.setTimeout(() => {
    persistStateToServer();
  }, delay);
}

function flushPlannerSave(reason = "즉시 저장", options = {}) {
  if (pendingDailyTaskControlSave && pendingDailyTaskControlSave.accountEmail === getAuthSession()?.email) {
    saveState({ fastSave: true });
  }
  window.clearTimeout(accountSaveTimer);
  const meta = getStateMeta();
  const hasPendingSave = hasPendingPlannerSave(meta);
  if (!hasPendingSave) {
    if (meta.dirty) {
      saveStateMeta({ dirty: false, accountEmail: getAuthSession()?.email || "" });
      saveStatus.saving = false;
      saveStatus.message = "최신 데이터 확인 중";
      renderSidebarAfterDailyInput();
      pullServerStateIfNewer({ force: true });
      return;
    }
    if (!saveStatus.saving) {
      saveStatus.message = "저장됨";
      renderSidebarAfterDailyInput();
      return;
    }
    saveStatus.saving = false;
    saveStatus.message = "최신 데이터 확인 중";
    renderSidebarAfterDailyInput();
    pullServerStateIfNewer({ force: true });
    return;
  }
  saveStatus.saving = true;
  saveStatus.message = reason;
  renderSidebarAfterDailyInput();
  persistStateToServer(options);
}

async function persistStateToServer(options = {}) {
  // Autosave, page exit and manual verification can all arrive together.
  // Share one transaction so this runtime cannot conflict with its own save.
  if (plannerSaveInFlight) return plannerSaveInFlight;
  const transaction = persistStateToServerAttempt(options);
  plannerSaveInFlight = transaction;
  try {
    return await transaction;
  } finally {
    if (plannerSaveInFlight === transaction) plannerSaveInFlight = null;
  }
}

async function persistStateToServerAttempt(options = {}) {
  if (resumeServerValidationPending || resumeServerValidationRequired) {
    saveStatus.saving = true;
    saveStatus.message = "최신 데이터 확인 후 저장";
    renderSidebarAfterDailyInput();
    return;
  }
  if (!accountSaveReady) {
    saveStatus.saving = false;
    saveStatus.message = getAuthSession()?.accessToken ? "저장 대기" : "로그인이 필요합니다";
    renderSidebarAfterDailyInput();
    return;
  }
  const session = await ensureFreshAuthSession();
  // A focus/visibility event may have started validation during token refresh.
  if (resumeServerValidationPending || resumeServerValidationRequired || !accountSaveReady) return;
  if (!session?.accessToken) {
    accountSaveReady = false;
    saveStatus.saving = false;
    saveStatus.message = "다시 로그인 필요";
    renderSidebarAfterDailyInput();
    logoutPlanner();
    return;
  }
  const preparedStateSnapshot = preparePlannerStateForPersistence(clonePlannerValue(state));
  if (!hasPlannerContent(preparedStateSnapshot)) {
    saveStatus.saving = false;
    saveStatus.message = "저장됨";
    renderSidebarAfterDailyInput();
    return;
  }
  let meta = getStateMeta();
  if (!meta.dirty && !options.bumpUpdatedAt) {
    saveStatus.saving = false;
    saveStatus.message = "저장됨";
    renderSidebarAfterDailyInput();
    return;
  }
  if (meta.dirty && !hasPendingPlannerSave(meta)) {
    saveStateMeta({ dirty: false, accountEmail: getAuthSession()?.email || "" });
    saveStatus.saving = false;
    saveStatus.message = "최신 데이터 확인 중";
    renderSidebarAfterDailyInput();
    await pullServerStateIfNewer({ force: true });
    return;
  }
  const updatedAt = options.bumpUpdatedAt ? markLocalStateUpdated() : meta.updatedAt || markLocalStateUpdated();
  meta = getStateMeta();
  const baseUpdatedAt = getServerBaseUpdatedAt(meta);
  const stateSnapshot = preparedStateSnapshot;
  const saveStartedMutationSeq = plannerMutationSeq;
  const requestBody = JSON.stringify({
    state: stateSnapshot,
    updatedAt,
    baseUpdatedAt,
    activeDate: iso(selectedDate),
    activeWeek: weekKey(selectedDate),
  });
  const requestOptions = {
    method: "POST",
    cache: "no-store",
    headers: authStateHeaders({ "Content-Type": "application/json" }),
    body: requestBody,
    ...(options.keepalive ? { keepalive: true } : {}),
  };
  try {
    const response = options.keepalive
      ? await fetch("/api/state", requestOptions)
      : await fetchWithTimeout("/api/state", requestOptions, STATE_SAVE_TIMEOUT_MS);
    if (!response.ok) {
      const error = new Error(await extractSaveError(response));
      error.retryable = response.status >= 500 || [408, 429].includes(response.status);
      throw error;
    }
    const payload = await response.json().catch(() => ({}));
    if (payload.ok !== true || !timestampMs(payload.updatedAt)) {
      throw new Error("DB 저장 확인 응답이 없어 변경 내용을 유지합니다.");
    }
    if (payload.updatedAt && lastServerUpdatedAt && isTimestampNewer(lastServerUpdatedAt, payload.updatedAt)) {
      if (hasPendingPlannerSave()) scheduleAccountSave(120);
      return;
    }
    if (payload.stale) {
      const serverUpdatedAt = payload.updatedAt || lastServerUpdatedAt;
      saveStatus.ready = true;
      const retryCount = Number(options.staleRetry || 0);
      const localMeta = getStateMeta();
      const retryUpdatedAt = isTimestampNewer(localMeta.updatedAt, updatedAt) ? localMeta.updatedAt : updatedAt;
      const retryMs = timestampMs(retryUpdatedAt);
      const serverMs = timestampMs(serverUpdatedAt);
      const hasUnflushedLocalEdit = Boolean(
        localMeta.dirty &&
          retryMs &&
          hasPlannerContent(state) &&
          (hasCurrentRuntimeDirtyEdit(localMeta) || !serverMs || retryMs > serverMs)
      );
      const remoteState = getPayloadPlannerState(payload);
      if (remoteState && hasUnflushedLocalEdit && retryCount < 4) {
        const baseState = readPlannerBaseState() || remoteState;
        if (isAnyPlannerInputEditing()) {
          queueIncomingServerStateMerge({ state: remoteState, updatedAt: serverUpdatedAt }, baseState, "입력 완료 후 최신 데이터 병합");
          return;
        }
        const localState = plannerMutationSeq > saveStartedMutationSeq || isTimestampNewer(localMeta.updatedAt, updatedAt)
          ? preparePlannerStateForPersistence(clonePlannerValue(state))
          : stateSnapshot;
        const mergedState = mergePlannerStates(baseState, localState, remoteState, {
          preferRemoteConflicts: resumeServerValidationRequired || resumeServerValidationPending,
        });
        writePlannerBaseState(remoteState, serverUpdatedAt);
        lastServerUpdatedAt = serverUpdatedAt || lastServerUpdatedAt;
        state = mergedState;
        selectedSheetId = state.customSheets.activeId;
        const cached = writePlannerCacheValue(plannerStorageKey(), JSON.stringify(state));
        persistDisplayCache();
        markLocalStateUpdated({
          pendingSnapshotValid: cached,
          updatedAt: nextPlannerMutationTimestamp(serverUpdatedAt, localMeta.updatedAt, updatedAt),
          baseUpdatedAt: serverUpdatedAt,
          lastSavedAt: serverUpdatedAt,
        });
        saveStatus.saving = true;
        saveStatus.message = "최신 데이터와 병합 저장 중";
        renderSidebarAfterDailyInput();
        await persistStateToServerAttempt({ ...options, staleRetry: retryCount + 1, bumpUpdatedAt: false });
        return;
      }
      saveStatus.saving = false;
      saveStatus.message = payload.conflict ? "다른 기기 최신 데이터 불러오는 중" : "최신 데이터 불러오는 중";
      if (remoteState) {
        const latestMeta = getStateMeta();
        if (hasPendingPlannerSave(latestMeta, serverUpdatedAt)) {
          saveStatus.saving = true;
          saveStatus.message = "저장 재시도 중";
          renderSidebarAfterDailyInput();
          scheduleAccountSave(1200);
          return;
        }
        if (latestMeta.dirty) {
          saveStateMeta({ dirty: false, accountEmail: getAuthSession()?.email || "" });
        }
        storeStateFromServer({ state: remoteState, updatedAt: serverUpdatedAt }, "저장됨");
        renderActiveViewSections({ forceLists: true });
      } else {
        await pullServerStateIfNewer({ force: true });
      }
      return;
    }
    plannerSaveRetryCount = 0;
    lastServerUpdatedAt = payload.updatedAt || updatedAt;
    writePlannerBaseState(stateSnapshot);
    const latestMeta = getStateMeta();
    const hasNewerLocalEdit = Boolean(
      latestMeta.dirty &&
        (plannerMutationSeq > saveStartedMutationSeq || isTimestampNewer(latestMeta.updatedAt, updatedAt))
    );
    if (hasNewerLocalEdit) {
      saveStateMeta({
        baseUpdatedAt: lastServerUpdatedAt,
        lastSavedAt: lastServerUpdatedAt,
        dirty: true,
        accountEmail: getAuthSession()?.email || "",
      });
      saveStatus.ready = true;
      saveStatus.saving = true;
      saveStatus.message = "추가 변경 저장 중";
      renderSidebarAfterDailyInput();
      scheduleAccountSave(250);
      return;
    }
    saveStateMeta({ updatedAt: lastServerUpdatedAt, lastSavedAt: lastServerUpdatedAt, baseUpdatedAt: lastServerUpdatedAt, dirty: false, accountEmail: getAuthSession()?.email || "" });
    saveStatus.ready = true;
    saveStatus.saving = false;
    saveStatus.message = "저장됨";
    renderSidebarAfterDailyInput();
  } catch (error) {
    saveStatus.saving = false;
    saveStatus.message = error.message || "저장 실패";
    if (error.retryable !== false && hasPendingPlannerSave() && !document.hidden) {
      const delay = Math.min(30000, 1000 * (2 ** Math.min(plannerSaveRetryCount++, 5)));
      scheduleAccountSave(delay);
      saveStatus.message = "변경 유지 · DB 저장 자동 재시도 중";
    }
    renderSidebarAfterDailyInput();
  }
}

async function pullServerStateIfNewer(options = {}) {
  if (!accountSaveReady || (!options.force && saveStatus.saving)) return;
  const fetchBaseState = readPlannerBaseState() || clonePlannerValue(state);
  const fetchStartedMutationSeq = plannerMutationSeq;
  const session = await ensureFreshAuthSession();
  if (!session?.accessToken) {
    accountSaveReady = false;
    saveStatus.message = "다시 로그인 필요";
    renderSidebarAfterDailyInput();
    logoutPlanner();
    return;
  }
  const localMeta = getStateMeta();
  const hasPendingLocalSave = hasPendingPlannerSave(localMeta);
  if (localMeta.dirty && hasPendingLocalSave) {
    saveStatus.message = "저장 중";
    renderSidebarAfterDailyInput();
    scheduleAccountSave(options.force ? 120 : 250);
    return;
  }
  if (localMeta.dirty && !hasPendingLocalSave) {
    saveStateMeta({ dirty: false, accountEmail: getAuthSession()?.email || "" });
  }
  if (hasRecentDailyTaskMutation()) {
    saveStatus.message = "입력 반영 중";
    renderSidebarAfterDailyInput();
    if (hasPendingPlannerSave()) scheduleAccountSave(250);
    return;
  }
  if (isAnyPlannerInputEditing() && !options.allowDuringInput) {
    saveStatus.message = "입력 완료 후 최신 확인";
    renderSidebarAfterDailyInput();
    return;
  }
  try {
    const response = await fetchWithTimeout(plannerStateFetchUrl(), { cache: "no-store", headers: authStateHeaders() }, STATE_FETCH_TIMEOUT_MS);
    if (!response.ok) throw new Error(await extractSaveError(response));
    const payload = await response.json();
    if (payload.notModified) {
      applyServerNotModifiedPayload(payload, "저장됨");
      renderSidebarAfterDailyInput();
      return;
    }
    if (!payload.exists || !payload.state || !payload.updatedAt) return;
    if (lastServerUpdatedAt && isTimestampNewer(lastServerUpdatedAt, payload.updatedAt)) return;
    if (!options.force && lastServerUpdatedAt && !isTimestampNewer(payload.updatedAt, lastServerUpdatedAt)) return;
    const latestMeta = getStateMeta();
    const hasUnsavedEditing = Boolean(latestMeta.dirty && isAnyPlannerInputEditing());
    if (
      hasPendingPlannerSave(latestMeta, payload.updatedAt) ||
      hasRuntimeLocalEditSince(fetchStartedMutationSeq) ||
      hasRecentDailyTaskMutation() ||
      hasUnsavedEditing
    ) {
      queueIncomingServerStateMerge(payload, fetchBaseState, "입력 완료 후 최신 데이터 병합");
      return;
    }
    storeStateFromServer(payload, "저장됨");
    renderActiveViewSections({ forceLists: true });
  } catch (error) {
    saveStatus.message = error.message || "저장 확인 실패";
    renderSidebarAfterDailyInput();
  }
}

function authStateHeaders(extra = {}) {
  const session = getAuthSession();
  return {
    ...extra,
    ...(session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {}),
  };
}

function getStateMeta() {
  const fallback = volatilePlannerMeta.get(plannerStateMetaKey());
  if (fallback) return fallback;
  try {
    const accountMeta = JSON.parse(localStorage.getItem(plannerStateMetaKey()) || "null");
    if (accountMeta && typeof accountMeta === "object") return accountMeta;
  } catch {
    // Fall through to the one-time legacy meta migration.
  }
  try {
    const legacyMeta = JSON.parse(localStorage.getItem(STATE_META_KEY) || "{}");
    const sessionEmail = getAuthSession()?.email || "";
    if (legacyMeta?.accountEmail && legacyMeta.accountEmail === sessionEmail) return legacyMeta;
    return {};
  } catch {
    return {};
  }
}

function saveStateMeta(meta) {
  const key = plannerStateMetaKey();
  const next = { ...getStateMeta(), ...meta };
  if (writePlannerCacheValue(key, JSON.stringify(next))) volatilePlannerMeta.delete(key);
  else volatilePlannerMeta.set(key, next);
  try { localStorage.removeItem(STATE_META_KEY); } catch {}
}

function nextPlannerMutationTimestamp(...candidates) {
  const floorMs = candidates.reduce((max, value) => Math.max(max, timestampMs(value)), 0);
  return new Date(Math.max(Date.now(), floorMs + 1)).toISOString();
}

function markLocalStateUpdated(extra = {}) {
  plannerMutationSeq += 1;
  todaySliceCache.clear();
  invalidateCarryoverTaskCache();
  const meta = getStateMeta();
  const { updatedAt: explicitUpdatedAt, ...rest } = extra || {};
  const updatedAt = explicitUpdatedAt || nextPlannerMutationTimestamp(lastServerUpdatedAt, meta.updatedAt);
  saveStateMeta({ updatedAt, dirty: true, mutationSeq: plannerMutationSeq, pendingEditVersion: 1, pendingSnapshotValid: false, accountEmail: getAuthSession()?.email || "", ...rest });
  return updatedAt;
}

function resumePendingPlannerSave() {
  const meta = getStateMeta();
  const email = getAuthSession()?.email || "";
  // Only edits explicitly marked by this version may survive a new runtime.
  // Old boot caches never acquire edit authority merely by being newer.
  if (!email || meta.accountEmail !== email || meta.pendingEditVersion !== 1
      || meta.pendingSnapshotValid === false
      || !meta.dirty || !Number.isSafeInteger(meta.mutationSeq) || meta.mutationSeq <= 0
      || !timestampMs(meta.updatedAt) || !readPlannerBaseState()) return false;
  plannerMutationSeq = Math.max(plannerMutationSeq, meta.mutationSeq);
  return true;
}

function stampTaskLifecycleMutation(task = {}) {
  if (!isPlainPlannerObject(task)) return task;
  const meta = getStateMeta();
  task.lifecycleUpdatedAt = nextPlannerMutationTimestamp(lastServerUpdatedAt, meta.updatedAt, task.lifecycleUpdatedAt);
  return task;
}

function clearTaskCompletionRecord(task = {}) {
  if (!isPlainPlannerObject(task)) return task;
  setTaskCompletionState(task, false);
  task.completedDate = "";
  task.completedAt = "";
  return task;
}

function markTaskCompletedForDate(task = {}, dayKey = iso(selectedDate)) {
  if (!isPlainPlannerObject(task)) return task;
  setTaskCompletionState(task, true);
  task.status = "완료";
  task.completedDate = isValidIsoDate(dayKey) ? dayKey : iso(selectedDate);
  task.completedAt = nextPlannerMutationTimestamp(
    lastServerUpdatedAt,
    getStateMeta().updatedAt,
    task.lifecycleUpdatedAt,
    task.completedAt,
  );
  stampTaskLifecycleMutation(task);
  if (task.postponeId) removeFuturePostponedTaskOccurrences(task.postponeId, task.completedDate);
  return task;
}

function markTaskDeletedForDate(task = {}, dayKey = iso(selectedDate)) {
  if (!isPlainPlannerObject(task)) return task;
  task.deletedFromDate = isValidIsoDate(dayKey) ? dayKey : iso(selectedDate);
  task.deletedAt = nextPlannerMutationTimestamp(
    lastServerUpdatedAt,
    getStateMeta().updatedAt,
    task.lifecycleUpdatedAt,
    task.deletedAt,
  );
  stampTaskLifecycleMutation(task);
  return task;
}

function isTaskDeletedFromDate(task = {}, dayKey = iso(selectedDate)) {
  const deletedFrom = task?.deletedFromDate || task?.carryoverDeletedFrom || "";
  if (!deletedFrom || !isValidIsoDate(deletedFrom)) return false;
  if (!isValidIsoDate(dayKey)) return true;
  return deletedFrom <= dayKey;
}

function isTaskResolvedForDate(task = {}, dayKey = iso(selectedDate)) {
  if (!isPlainPlannerObject(task)) return false;
  if (isTaskDeletedFromDate(task, dayKey)) return true;
  if (isCarryoverCompletedOn(task, dayKey)) return true;
  if (isTaskCompleted(task) || hasTaskCompletionRecord(task, dayKey)) return true;
  return ["취소", "연기", "위임"].includes(String(task.status || "").trim());
}

function hasCurrentRuntimeDirtyEdit(meta = getStateMeta()) {
  return Boolean(meta?.dirty && plannerMutationSeq > 0 && Number(meta.mutationSeq || 0) > 0);
}

function hasPendingPlannerSave(meta = getStateMeta()) {
  if (!meta?.dirty || !hasPlannerContent(state)) return false;
  return hasCurrentRuntimeDirtyEdit(meta);
}

function storeStateFromServer(payload, message) {
  if (payload.updatedAt && lastServerUpdatedAt && isTimestampNewer(lastServerUpdatedAt, payload.updatedAt)) return;
  state = getPayloadPlannerState(payload) || preparePlannerStateForPersistence(migrateState(payload.state));
  selectedSheetId = state.customSheets.activeId;
  lastServerUpdatedAt = payload.updatedAt || "";
  todaySliceCache.clear();
  invalidateCarryoverTaskCache();
  writePlannerCacheValue(plannerStorageKey(), JSON.stringify(state));
  queueDisplayCachePersist(state, 1200);
  queuePlannerBaseStatePersist(state, 900);
  saveStateMeta({ updatedAt: lastServerUpdatedAt, lastSavedAt: lastServerUpdatedAt, baseUpdatedAt: lastServerUpdatedAt, dirty: false, accountEmail: getAuthSession()?.email || "" });
  saveStatus.message = message;
}

function hasRuntimeLocalEditSince(sequence = plannerMutationSeq) {
  return plannerMutationSeq > sequence && Boolean(getStateMeta().dirty);
}

function queueIncomingServerStateMerge(payload, baseState, message = "입력 완료 후 최신 데이터 병합") {
  if (payload.updatedAt && lastServerUpdatedAt && isTimestampNewer(lastServerUpdatedAt, payload.updatedAt)) return true;
  if (pendingServerStateMerge?.payload?.updatedAt && payload.updatedAt
      && isTimestampNewer(pendingServerStateMerge.payload.updatedAt, payload.updatedAt)) return true;
  const remoteState = getPayloadPlannerState(payload);
  if (!remoteState) return false;
  const preferRemoteConflicts = payload.preferRemoteConflicts === true
    || pendingServerStateMerge?.payload?.preferRemoteConflicts === true
    || resumeServerValidationRequired || resumeServerValidationPending;
  if (!isAnyPlannerInputEditing()) {
    return mergeIncomingServerStateNow({ state: remoteState, updatedAt: payload.updatedAt || "", preferRemoteConflicts }, baseState, message);
  }
  pendingServerStateMerge = {
    payload: { state: remoteState, updatedAt: payload.updatedAt || "", preferRemoteConflicts },
    baseState,
    message,
  };
  saveStatus.saving = true;
  saveStatus.message = message;
  renderSidebarAfterDailyInput();
  schedulePendingServerStateMerge();
  return true;
}

function schedulePendingServerStateMerge(delay = 700) {
  window.clearTimeout(pendingServerStateMergeTimer);
  pendingServerStateMergeTimer = window.setTimeout(applyPendingServerStateMerge, delay);
}

function applyPendingServerStateMerge() {
  if (!pendingServerStateMerge) return;
  if (isAnyPlannerInputEditing()) {
    schedulePendingServerStateMerge(700);
    return;
  }
  const pending = pendingServerStateMerge;
  pendingServerStateMerge = null;
  mergeIncomingServerStateNow(pending.payload, pending.baseState, pending.message);
}

function mergeIncomingServerStateNow(payload, baseState, message = "최신 데이터 병합 저장 중") {
  if (payload.updatedAt && lastServerUpdatedAt && isTimestampNewer(lastServerUpdatedAt, payload.updatedAt)) return false;
  const remoteState = getPayloadPlannerState(payload);
  if (!remoteState) return false;
  const serverUpdatedAt = payload.updatedAt || lastServerUpdatedAt || "";
  const localMeta = getStateMeta();
  if (localMeta.dirty && !hasPendingPlannerSave(localMeta, serverUpdatedAt)) {
    saveStateMeta({ dirty: false, accountEmail: getAuthSession()?.email || "" });
    storeStateFromServer({ state: remoteState, updatedAt: serverUpdatedAt }, "저장됨");
    renderActiveViewSections({ forceLists: true });
    return true;
  }
  if (!localMeta.dirty) {
    storeStateFromServer({ state: remoteState, updatedAt: serverUpdatedAt }, "저장됨");
    renderActiveViewSections({ forceLists: true });
    return true;
  }
  const mergedState = mergePlannerStates(readPlannerBaseState() || baseState || remoteState, state, remoteState, { preferRemoteConflicts: payload.preferRemoteConflicts === true });
  writePlannerBaseState(remoteState, serverUpdatedAt);
  state = mergedState;
  selectedSheetId = state.customSheets.activeId;
  const cached = writePlannerCacheValue(plannerStorageKey(), JSON.stringify(state));
  persistDisplayCache();
  lastServerUpdatedAt = serverUpdatedAt || lastServerUpdatedAt;
  markLocalStateUpdated({
    pendingSnapshotValid: cached,
    updatedAt: nextPlannerMutationTimestamp(lastServerUpdatedAt, localMeta.updatedAt),
    baseUpdatedAt: lastServerUpdatedAt,
    lastSavedAt: lastServerUpdatedAt,
  });
  saveStatus.ready = true;
  saveStatus.saving = true;
  saveStatus.message = message;
  renderActiveViewSections({ forceLists: true });
  scheduleAccountSave(120);
  return true;
}

function isTimestampNewer(left, right) {
  return timestampMs(left) > timestampMs(right);
}

function timestampMs(value) {
  const ms = Date.parse(value || "");
  return Number.isFinite(ms) ? ms : 0;
}

function getServerBaseUpdatedAt(meta = getStateMeta(), includeRuntime = true) {
  const explicitBase = meta.baseUpdatedAt || meta.lastSavedAt || "";
  if (explicitBase) return explicitBase;
  if (meta.dirty) return "";
  return includeRuntime ? lastServerUpdatedAt || "" : "";
}

function clonePlannerValue(value) {
  if (value === undefined) return undefined;
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return value;
  }
}

function plannerValuesEqual(left, right) {
  try {
    return JSON.stringify(left) === JSON.stringify(right);
  } catch {
    return left === right;
  }
}

function isPlainPlannerObject(value) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

const TASK_LIFECYCLE_MERGE_KEYS = [
  "lifecycleUpdatedAt",
  "status",
  "priority",
  "priorityUnset",
  "originalPriority",
  "done",
  ...TASK_COMPLETION_ALIAS_KEYS,
  "completedDate",
  "completedAt",
  "deletedFromDate",
  "deletedAt",
  "delegate",
  "postponeMode",
  "postponeDate",
  "postponeId",
  "postponePriority",
  "postponePriorityUnset",
  "carryoverDoneDate",
  "carryoverDeletedFrom",
];

function taskLifecycleChanged(baseTask = {}, candidateTask = {}) {
  return TASK_LIFECYCLE_MERGE_KEYS.some((key) => !plannerValuesEqual(baseTask?.[key], candidateTask?.[key]));
}

function copyTaskLifecycleFields(target = {}, source = {}) {
  TASK_LIFECYCLE_MERGE_KEYS.forEach((key) => {
    if (source[key] !== undefined) target[key] = clonePlannerValue(source[key]);
  });
  if (isTaskCompleted(source)) {
    setTaskCompletionState(target, true);
    target.status = "완료";
  } else if (["취소", "연기", "위임"].includes(source.status)) {
    setTaskCompletionState(target, false);
    target.status = source.status;
  } else if (source.status === "진행중") {
    setTaskCompletionState(target, false);
    target.status = "진행중";
  } else if (source.done === false) {
    setTaskCompletionState(target, false);
    target.status = source.status && source.status !== "완료" ? source.status : "미완료";
  }
  return target;
}

function getPlannerArrayCarryoverMergeKey(item = {}) {
  if (!isPlainPlannerObject(item)) return "";
  if (item.carryoverForkFrom) return `carryoverForkFrom:${String(item.carryoverForkFrom)}`;
  if (item.postponedFrom) return `postponedFrom:${String(item.postponedFrom)}`;
  const sourceDate = item.carryoverSourceDate || item.postponedSourceDate || "";
  const sourceId =
    item.sourceId ||
    item.postponeId ||
    item.repeatId ||
    item.financeItemId ||
    item.projectTaskId ||
    "";
  if (sourceDate && sourceId) return `carryover:${String(sourceDate)}:${String(sourceId)}`;
  return "";
}

function getPlannerArrayItemKey(item, index) {
  if (!isPlainPlannerObject(item)) return "";
  if (item.carryoverFromWeek && item.carryoverSourceId) {
    return `weekly:${item.carryoverFromWeek}:${item.carryoverSourceId}${item.weeklyCarryoverVariant ? `:variant:${item.weeklyCarryoverVariant}` : ""}`;
  }
  const carryoverKey = getPlannerArrayCarryoverMergeKey(item);
  if (carryoverKey) return carryoverKey;
  const identityFields = [
    "id",
    "taskId",
    "appointmentId",
    "repeatId",
    "financeItemId",
    "projectTaskId",
    "projectQuickTaskId",
    "sheetId",
    "memoId",
    "eventId",
    "postponedFrom",
    "sourceId",
  ];
  for (const field of identityFields) {
    const value = item[field];
    if (value !== undefined && value !== null && String(value).trim()) return `${field}:${String(value)}`;
  }
  if (item.role) return `role:${String(item.role)}`;
  if (item.date && (item.title || item.text || item.name)) {
    return `date:${item.date}:${item.title || item.text || item.name}`;
  }
  if (item.month && item.day && (item.title || item.text || item.name)) {
    return `annual:${item.month}:${item.day}:${item.title || item.text || item.name}`;
  }
  return `index:${index}`;
}

function isPlannerTaskRecord(value) {
  if (!isPlainPlannerObject(value)) return false;
  const hasTaskIdentity = Boolean(
    value.id ||
      value.taskId ||
      value.carryoverForkFrom ||
      value.carryoverSourceDate ||
      value.repeatId ||
      value.financeItemId ||
      value.projectTaskId ||
      value.postponedFrom ||
      value.postponeId,
  );
  const hasTaskShape =
    "text" in value ||
    "status" in value ||
    "done" in value ||
    "priority" in value ||
    "priorityUnset" in value ||
    "delegate" in value ||
    "postponeDate" in value;
  return hasTaskIdentity && hasTaskShape;
}

function mergePlannerTaskRecord(baseTask = {}, localTask = {}, remoteTask = {}, options = {}) {
  const keys = new Set([
    ...Object.keys(isPlainPlannerObject(baseTask) ? baseTask : {}),
    ...Object.keys(isPlainPlannerObject(localTask) ? localTask : {}),
    ...Object.keys(isPlainPlannerObject(remoteTask) ? remoteTask : {}),
  ]);
  const merged = {};
  keys.forEach((key) => {
    const value = mergePlannerValue(baseTask?.[key], localTask?.[key], remoteTask?.[key], options);
    if (value !== undefined) merged[key] = value;
  });

  const localRank = getTaskResolutionRank(localTask || {});
  const remoteRank = getTaskResolutionRank(remoteTask || {});
  const baseRank = getTaskResolutionRank(baseTask || {});
  const winner = localRank >= remoteRank ? localTask : remoteTask;
  const winnerRank = Math.max(localRank, remoteRank);
  const localLifecycleChanged = taskLifecycleChanged(baseTask || {}, localTask || {});
  const remoteLifecycleChanged = taskLifecycleChanged(baseTask || {}, remoteTask || {});
  let lifecycleWinner = winner;
  if (localLifecycleChanged && !remoteLifecycleChanged) lifecycleWinner = localTask;
  if (remoteLifecycleChanged && !localLifecycleChanged) lifecycleWinner = remoteTask;
  if (localLifecycleChanged && remoteLifecycleChanged) {
    const localLifecycleMs = timestampMs(localTask?.lifecycleUpdatedAt);
    const remoteLifecycleMs = timestampMs(remoteTask?.lifecycleUpdatedAt);
    if (localLifecycleMs || remoteLifecycleMs) {
      lifecycleWinner = localLifecycleMs >= remoteLifecycleMs ? localTask : remoteTask;
    }
  }
  if ((winnerRank > baseRank || localLifecycleChanged || remoteLifecycleChanged) && isPlainPlannerObject(lifecycleWinner)) {
    copyTaskLifecycleFields(merged, lifecycleWinner);
  }

  return merged;
}

function canMergePlannerArrayByKey(...arrays) {
  const items = arrays.flat().filter((item) => item !== undefined && item !== null);
  return Boolean(items.length && items.every((item) => isPlainPlannerObject(item)));
}

function mapPlannerArrayByKey(array = []) {
  const map = new Map();
  array.forEach((item, index) => {
    const key = getPlannerArrayItemKey(item, index);
    if (!key) return;
    if (!map.has(key)) map.set(key, { item, index });
  });
  return map;
}

function mergePlannerArrays(baseArray = [], localArray = [], remoteArray = [], options = {}) {
  if (!canMergePlannerArrayByKey(baseArray, localArray, remoteArray)) {
    if (plannerValuesEqual(localArray, baseArray)) return clonePlannerValue(remoteArray);
    if (plannerValuesEqual(remoteArray, baseArray)) return clonePlannerValue(localArray);
    return clonePlannerValue(options.preferRemoteConflicts ? remoteArray : localArray);
  }

  const baseMap = mapPlannerArrayByKey(baseArray);
  const localMap = mapPlannerArrayByKey(localArray);
  const remoteMap = mapPlannerArrayByKey(remoteArray);
  const order = [];
  const seen = new Set();
  [...remoteMap.keys(), ...localMap.keys(), ...baseMap.keys()].forEach((key) => {
    if (!seen.has(key)) {
      seen.add(key);
      order.push(key);
    }
  });

  return order.reduce((items, key) => {
    const baseHit = baseMap.get(key);
    const localHit = localMap.get(key);
    const remoteHit = remoteMap.get(key);
    const baseItem = baseHit?.item;
    const localItem = localHit?.item;
    const remoteItem = remoteHit?.item;
    const hasBase = Boolean(baseHit);
    const hasLocal = Boolean(localHit);
    const hasRemote = Boolean(remoteHit);

    if (!hasLocal && !hasRemote) return items;
    if (!hasBase) {
      // Both devices can create the same weekly occurrence or project
      // decision before either saves it. Keep its completion history.
      const sameTask = key.startsWith("weekly:") || key.startsWith("id:project-decision:");
      items.push(hasLocal && hasRemote && sameTask
        ? mergePlannerTaskRecord(undefined, localItem, remoteItem, options)
        : clonePlannerValue(hasRemote && options.preferRemoteConflicts ? remoteItem : hasLocal ? localItem : remoteItem));
      return items;
    }
    if (!hasLocal) {
      if (plannerValuesEqual(remoteItem, baseItem)) return items;
      items.push(clonePlannerValue(remoteItem));
      return items;
    }
    if (!hasRemote) {
      if (options.preferRemoteConflicts) return items;
      if (plannerValuesEqual(localItem, baseItem)) return items;
      items.push(clonePlannerValue(localItem));
      return items;
    }
    items.push(mergePlannerValue(baseItem, localItem, remoteItem, options));
    return items;
  }, []);
}

function mergePlannerValue(baseValue, localValue, remoteValue, options = {}) {
  if (plannerValuesEqual(localValue, baseValue)) return clonePlannerValue(remoteValue);
  if (plannerValuesEqual(remoteValue, baseValue)) return clonePlannerValue(localValue);
  if (Array.isArray(localValue) || Array.isArray(remoteValue) || Array.isArray(baseValue)) {
    return mergePlannerArrays(
      Array.isArray(baseValue) ? baseValue : [],
      Array.isArray(localValue) ? localValue : [],
      Array.isArray(remoteValue) ? remoteValue : [],
      options,
    );
  }
  if (isPlannerTaskRecord(localValue) || isPlannerTaskRecord(remoteValue) || isPlannerTaskRecord(baseValue)) {
    return mergePlannerTaskRecord(baseValue, localValue, remoteValue, options);
  }
  if (isPlainPlannerObject(localValue) && isPlainPlannerObject(remoteValue)) {
    const keys = new Set([
      ...Object.keys(baseValue || {}),
      ...Object.keys(localValue || {}),
      ...Object.keys(remoteValue || {}),
    ]);
    const merged = {};
    keys.forEach((key) => {
      const value = mergePlannerValue(baseValue?.[key], localValue?.[key], remoteValue?.[key], options);
      if (value !== undefined) merged[key] = value;
    });
    return merged;
  }
  // On wake, an older unacknowledged edit cannot replace a conflicting value
  // already committed to the DB. Non-conflicting local edits still survive.
  return clonePlannerValue(options.preferRemoteConflicts ? remoteValue : localValue);
}

function getPayloadPlannerState(payload) {
  if (!payload?.state || typeof payload.state !== "object") return null;
  try {
    return preparePlannerStateForPersistence(migrateState(clonePlannerValue(payload.state)));
  } catch {
    return null;
  }
}

function mergePlannerStates(baseState, localState, remoteState, options = {}) {
  const merged = mergePlannerValue(baseState || {}, localState || {}, remoteState || {}, options);
  mergePlannerDeletionMarkers(merged, localState, remoteState);
  return preparePlannerStateForPersistence(migrateState(merged || {}));
}

function mergePlannerDeletionMarkers(targetState = {}, localState = {}, remoteState = {}) {
  targetState.days ||= {};
  const dayKeys = new Set([
    ...Object.keys(localState?.days || {}),
    ...Object.keys(remoteState?.days || {}),
  ]);
  const deletionKeys = ["deletedTaskIdentities", "deletedCarryoverTaskIdentities", "deletedFinanceTaskIds", "deletedRepeatIds"];
  dayKeys.forEach((dayKey) => {
    const targetDay = targetState.days?.[dayKey];
    if (!targetDay) return;
    deletionKeys.forEach((key) => {
      const values = [
        ...(Array.isArray(localState?.days?.[dayKey]?.[key]) ? localState.days[dayKey][key] : []),
        ...(Array.isArray(remoteState?.days?.[dayKey]?.[key]) ? remoteState.days[dayKey][key] : []),
      ].map(String).filter(Boolean);
      if (values.length) targetDay[key] = Array.from(new Set([...(targetDay[key] || []), ...values]));
    });
  });
}

async function extractSaveError(response) {
  try {
    const payload = await response.json();
    return payload.error || payload.message || "저장 실패";
  } catch {
    return "저장 실패";
  }
}

async function refreshServerStateInBackground() {
  if (passiveServerPullInFlight || document.hidden || resumeServerValidationPending || resumeServerValidationRequired) return;
  passiveServerPullInFlight = true;
  try {
    if (!accountSaveReady) {
      await hydrateServerState({ forceFull: false });
      if (accountSaveReady) renderActiveViewSections({ forceLists: true });
      return;
    }
    await pullServerStateIfNewer({ force: true, allowDuringInput: true });
  } finally {
    passiveServerPullInFlight = false;
  }
}

function queuePassiveServerPull() {
  if (document.hidden) return;
  window.clearTimeout(passiveRefreshTimer);
  passiveRefreshTimer = window.setTimeout(() => {
    refreshServerStateInBackground();
  }, 420);
}

function preserveSuspendedPlannerSnapshot(reason = "장기 대기 후 서버 확인") {
  try {
    localStorage.setItem(`${plannerStorageKey()}.suspendedRecovery`, JSON.stringify({
      capturedAt: new Date().toISOString(),
      reason,
      accountEmail: getAuthSession()?.email || "",
      meta: getStateMeta(),
      state: preparePlannerStateForPersistence(clonePlannerValue(state)),
    }));
  } catch {
    // Recovery snapshot is best effort and must never block the server refresh.
  }
}

async function refreshServerStateAfterResume() {
  if (document.hidden || resumeServerValidationPending || !initialServerHydrationFinished) return;
  const suspendedMs = plannerHiddenAt ? Math.max(0, Date.now() - plannerHiddenAt) : 0;
  const longSuspend = suspendedMs >= LONG_SUSPEND_SERVER_FIRST_MS;
  const meta = getStateMeta();

  window.clearTimeout(accountSaveTimer);
  if (meta.dirty) {
    preserveSuspendedPlannerSnapshot(longSuspend ? "잠자기 해제 전 로컬 상태" : "화면 복귀 전 미저장 상태");
    // Edits made by this live session remain pending across sleep. Only an
    // untouched cache from a previous session yields to the canonical DB row.
    if (!hasCurrentRuntimeDirtyEdit(meta)) {
      saveStateMeta({ dirty: false, accountEmail: getAuthSession()?.email || "" });
    }
  }

  resumeServerValidationPending = true;
  accountSaveReady = false;
  saveStatus.saving = false;
  saveStatus.message = "최신 데이터 확인 중";
  renderSidebarAfterDailyInput();
  try {
    const result = await hydrateServerState({ forceFull: true, resumeValidation: true });
    if (saveStatus.ready && !pendingServerStateMerge && !result?.unchanged) renderActiveViewSections({ forceLists: true });
  } finally {
    resumeServerValidationPending = false;
    resumeServerValidationRequired = !saveStatus.ready;
    plannerHiddenAt = 0;
    accountSaveReady = Boolean(getAuthSession()?.accessToken && saveStatus.ready);
    if (accountSaveReady) resumeServerValidationRetryCount = 0;
    else if (!document.hidden && getAuthSession()?.accessToken) {
      const delay = Math.min(30000, 1000 * (2 ** Math.min(resumeServerValidationRetryCount++, 5)));
      window.clearTimeout(resumeServerValidationTimer);
      resumeServerValidationTimer = window.setTimeout(refreshServerStateAfterResume, delay);
    }
    if (accountSaveReady && hasCurrentRuntimeDirtyEdit()) scheduleAccountSave(120);
  }
}

function queueResumeServerValidation() {
  if (document.hidden || !initialServerHydrationFinished) return;
  // Close the save gate synchronously, before an expired autosave timer or a
  // token refresh can send the sleeping device's snapshot.
  resumeServerValidationRequired = true;
  resumeServerValidationRetryCount = 0;
  accountSaveReady = false;
  window.clearTimeout(accountSaveTimer);
  window.clearTimeout(passiveRefreshTimer);
  window.clearTimeout(resumeServerValidationTimer);
  resumeServerValidationTimer = window.setTimeout(() => {
    refreshServerStateAfterResume();
  }, 120);
}

function hasPlannerContent(source = state) {
  const hasText = (value) => String(value || "").trim().length > 0;
  if ((source.taskRecoveryHistory || []).some((item) => hasText(item.before?.text))) return true;
  if (hasText(source.foundation?.mission)) return true;
  if ((source.foundation?.values || []).some(hasText)) return true;
  if ((source.foundation?.roles || []).some((role) => hasText(role.goal) || hasText(role.renewal))) return true;
  if ((source.year?.goals || []).some(hasText) || (source.year?.future || []).some(hasText)) return true;
  if (Object.values(source.months || {}).some((month) => hasText(month.focus) || (month.projects || []).some(hasText))) return true;
  if (Object.values(source.weeks || {}).some(weekHasContent)) return true;
  if (Object.values(source.days || {}).some(dayHasContent)) return true;
  if ((source.repeats?.priorityTasks || []).some((rule) => hasText(rule.text))) return true;
  if (Object.values(source.profile || {}).some(hasText)) return true;
  if ((source.notes?.projects || []).some(hasText) || (source.notes?.references || []).some(hasText) || hasText(source.notes?.freeform)) return true;
  if (financeHasContent(source.finance)) return true;
  if ((source.customSheets?.items || []).some((sheet) => Object.values(sheet.cells || {}).some(hasText))) return true;
  if ((source.calendar?.events || []).some((event) => hasText(event.title))) return true;
  return (source.projects?.items || []).some(projectHasUserContent);
}

function plannerContentScore(source = state) {
  if (!source || typeof source !== "object") return 0;
  const hasText = (value) => String(value || "").trim().length > 0;
  const countValues = (values = []) => values.reduce((total, value) => total + (hasText(value) ? 1 : 0), 0);
  let score = 0;
  score += hasText(source.foundation?.mission) ? 1 : 0;
  score += countValues(source.foundation?.values || []);
  (source.foundation?.roles || []).forEach((role) => {
    score += countValues([role.goal, role.renewal]);
  });
  score += countValues(source.year?.goals || []);
  score += countValues(source.year?.future || []);
  Object.values(source.months || {}).forEach((month) => {
    score += countValues([month.focus, ...(month.projects || [])]);
  });
  Object.values(source.weeks || {}).forEach((week) => {
    (week.priorities || []).forEach((item) => {
      score += hasText(item.text) || item.done ? 1 : 0;
    });
    (week.compass || []).forEach((item) => {
      score += countValues([item.goal, item.action, ...(item.actions || [])]);
    });
  });
  Object.values(source.days || {}).forEach((day) => {
    Object.values(day.tasks || {}).flat().forEach((task) => {
      score += hasText(task.text) || isTaskCompleted(task) || task.status !== "미완료" || hasText(task.delegate) ? 1 : 0;
    });
    score += countValues(Object.values(day.appointments || {}));
    score += Object.keys(day.appointmentMerges || {}).length;
    score += (day.deletedTaskIdentities || []).length;
    score += (day.deletedCarryoverTaskIdentities || []).length;
    score += (day.deletedFinanceTaskIds || []).length;
    score += (day.deletedRepeatIds || []).length;
    score += countValues(["memo", "record", "wins", "carry", "lesson"].map((field) => day[field]));
  });
  score += (source.repeats?.priorityTasks || []).filter((rule) => hasText(rule.text)).length;
  Object.values(source.profile || {}).forEach((value) => {
    score += Array.isArray(value) ? countValues(value) : hasText(value) ? 1 : 0;
  });
  score += countValues([...(source.notes?.projects || []), ...(source.notes?.references || []), source.notes?.freeform]);
  (source.finance?.fixed || []).forEach((item) => {
    score += countValues([item.title, item.amount, item.dueDay, item.category, item.memo, item.taskDate, item.repeatEndDate]) ? 1 : 0;
  });
  Object.values(source.finance?.months || {}).flat().forEach((item) => {
    score += countValues([item.title, item.amount, item.dueDay, item.category, item.memo, item.taskDate]) ? 1 : 0;
  });
  score += countValues([source.finance?.issueMemo, source.finance?.decisionMemo]);
  (source.customSheets?.items || []).forEach((sheet) => {
    score += countValues(Object.values(sheet.cells || {}));
  });
  score += (source.calendar?.events || []).filter((event) => hasText(event.title)).length;
  (source.projects?.items || []).forEach((project) => {
    score += projectHasUserContent(project) ? 1 : 0;
  });
  return score;
}

function isDangerousPlannerImport(incomingState) {
  const currentScore = plannerContentScore(state);
  const incomingScore = plannerContentScore(incomingState);
  if (currentScore < 5) return false;
  if (incomingScore === 0) return true;
  return currentScore - incomingScore >= 10 && incomingScore < currentScore * 0.2;
}

function weekHasContent(week) {
  const hasText = (value) => String(value || "").trim().length > 0;
  return (week.priorities || []).some((item) => hasText(item.text) || item.done) ||
    (week.compass || []).some((item) => hasText(item.goal) || hasText(item.action) || (item.actions || []).some(hasText));
}

function dayHasContent(day) {
  const hasText = (value) => String(value || "").trim().length > 0;
  const hasTask = Object.values(day.tasks || {}).flat().some((task) => hasText(task.text) || isTaskCompleted(task) || task.status !== "미완료" || hasText(task.delegate));
  const hasAppointment = Object.values(day.appointments || {}).some(hasText) || Object.keys(day.appointmentMerges || {}).length > 0;
  const hasDeletionState = Boolean(
    (day.deletedTaskIdentities || []).length ||
      (day.deletedCarryoverTaskIdentities || []).length ||
      (day.deletedFinanceTaskIds || []).length ||
      (day.deletedRepeatIds || []).length
  );
  return hasTask || hasAppointment || hasDeletionState || ["memo", "record", "wins", "carry", "lesson"].some((field) => hasText(day[field]));
}

function financeHasContent(finance) {
  if (!finance) return false;
  const moneyHasContent = (item) => ["title", "amount", "dueDay", "category", "memo", "taskDate", "repeatEndDate"].some((field) => String(item?.[field] || "").trim());
  return (finance.fixed || []).some(moneyHasContent) ||
    Object.values(finance.months || {}).flat().some(moneyHasContent) ||
    ["issueMemo", "decisionMemo"].some((field) => String(finance[field] || "").trim());
}

function projectHasUserContent(project) {
  const hasText = (value) => String(value || "").trim().length > 0;
  const templateTitles = new Set(["신규 프로젝트", "운영 개선", "매출 프로젝트", "새 프로젝트"]);
  return (hasText(project.title) && !templateTitles.has(project.title.trim())) ||
    ["owner", "startDate", "endDate", "goal", "nextAction", "dueDate", "budget", "actual", "notes"].some((field) => hasText(project[field])) ||
    (project.finances || []).some((item) => ["title", "amount", "timing", "memo"].some((field) => hasText(item[field])));
}

function ensureMonth(key = monthKey()) {
  state.months[key] ||= {
    focus: "",
    projects: Array.from({ length: 8 }, () => ""),
  };
  return state.months[key];
}

function ensureWeek(key = weekKey()) {
  state.weeks[key] ||= {
    priorities: createWeeklyPriorities(key, state),
    compass: createWeeklyCompass(key, state),
  };
  state.weeks[key].priorities ||= createWeeklyPriorities(key, state);
  normalizeDeletedWeeklyPriorityCarryovers(state.weeks[key]);
  carryWeeklyPrioritiesIntoWeek(key, state.weeks[key], state);
  while (state.weeks[key].priorities.length < 5) state.weeks[key].priorities.push(setTaskCompletionState({ text: "", status: "미완료", priorityUnset: true }, false));
  state.weeks[key].priorities.forEach(normalizeWeeklyPriority);
  consolidateWeeklyPriorityCarryovers(state.weeks[key]);
  state.weeks[key].compass ||= [];
  carryWeeklyCompassIntoWeek(key, state.weeks[key], state);
  const roles = compassRoleNames();
  state.weeks[key].compass = roles.map((role, index) => {
    const existing = state.weeks[key].compass.find((item) => item.role === role) || state.weeks[key].compass[index] || {};
    existing.role = role;
    return existing;
  });
  return state.weeks[key];
}

function ensureDay(key = iso(selectedDate)) {
  const scheduleUnit = getEffectiveScheduleUnit(key);
  state.days[key] ||= {
    tasks: { A: emptyTasks(DAILY_EMPTY_TASK_MIN), B: [], C: [] },
    appointments: Object.fromEntries(getScheduleSlotsForUnit(scheduleUnit).map((slot) => [slot, ""])),
    appointmentMerges: {},
    autoTaskScheduleLinks: {},
    scheduleUnit,
    deletedRepeatIds: [],
    deletedFinanceTaskIds: [],
    deletedCarryoverTaskIdentities: [],
    deletedTaskIdentities: [],
    memo: "",
    memoTitle: "",
    record: "",
    wins: "",
    carry: "",
    lesson: "",
    selfAssessment: {},
    weather: null,
  };
  state.days[key].memo ||= "";
  state.days[key].memoTitle ||= "";
  state.days[key].weather ||= null;
  normalizeSelfAssessment(state.days[key]);
  state.days[key].scheduleUnit = normalizeScheduleUnit(state.days[key].scheduleUnit || scheduleUnit);
  state.days[key].appointmentMerges ||= {};
  state.days[key].autoTaskScheduleLinks ||= {};
  state.days[key].deletedRepeatIds ||= [];
  normalizeDeletedFinanceTaskIds(state.days[key]);
  normalizeDeletedCarryoverTaskIdentities(state.days[key]);
  normalizeDeletedTaskIdentities(state.days[key]);
  ensureAppointmentSlots(state.days[key]);
  normalizeAppointmentMerges(state.days[key]);
  normalizeDayTasks(state.days[key], key);
  applyDeletedDailyTaskIdentities(state.days[key], key);
  dedupeDailyTaskCopies(state.days[key], key);
  applyRepeatingPriorityTasks(key);
  dedupeDailyTaskCopies(state.days[key], key);
  return state.days[key];
}

function normalizeScheduleUnit(value) {
  return value === "60" ? "60" : "30";
}

function normalizeTimeValue(value, fallback = "08:00") {
  const match = String(value || "").match(/^(\d{1,2}):([0-5]\d)$/);
  if (!match) return fallback;
  const hour = Math.max(0, Math.min(23, Number(match[1])));
  const minute = Number(match[2]) >= 30 ? 30 : 0;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function timeToMinutes(value) {
  const [hour, minute] = normalizeTimeValue(value, "00:00").split(":").map(Number);
  return hour * 60 + minute;
}

function minutesToTime(minutes) {
  const clamped = Math.max(0, Math.min(24 * 60, Number(minutes) || 0));
  const hour = Math.floor(clamped / 60);
  const minute = clamped % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function normalizeScheduleUnitChanges(changes = []) {
  if (!Array.isArray(changes)) return [];
  return changes
    .filter((change) => isValidIsoDate(change?.date))
    .map((change) => ({ date: change.date, unit: normalizeScheduleUnit(change.unit) }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function getEffectiveScheduleUnit(key = iso(selectedDate)) {
  state.scheduleUnitChanges = normalizeScheduleUnitChanges(state.scheduleUnitChanges);
  const change = [...state.scheduleUnitChanges].reverse().find((item) => item.date <= key);
  return normalizeScheduleUnit(change?.unit || "30");
}

function setScheduleUnitFromDate(unit, key = iso(selectedDate)) {
  const nextUnit = normalizeScheduleUnit(unit);
  state.scheduleUnitChanges = normalizeScheduleUnitChanges(state.scheduleUnitChanges).filter((change) => change.date !== key);
  const previousUnit = getEffectiveScheduleUnit(previousDayKey(key));
  if (nextUnit !== previousUnit) state.scheduleUnitChanges.push({ date: key, unit: nextUnit });
  state.scheduleUnitChanges = normalizeScheduleUnitChanges(state.scheduleUnitChanges);
  const nextChangeDate = state.scheduleUnitChanges.find((change) => change.date > key)?.date || "";
  Object.entries(state.days || {}).forEach(([dayKey, day]) => {
    if (dayKey < key) return;
    if (nextChangeDate && dayKey >= nextChangeDate) return;
    convertAppointmentUnit(day, day.scheduleUnit || getEffectiveScheduleUnit(dayKey), nextUnit);
    day.scheduleUnit = nextUnit;
    ensureAppointmentSlots(day, nextUnit);
  });
  const day = ensureDay(key);
  convertAppointmentUnit(day, day.scheduleUnit || getEffectiveScheduleUnit(key), nextUnit);
  day.scheduleUnit = nextUnit;
  ensureAppointmentSlots(day, nextUnit);
  saveState();
  renderDay();
}

function previousDayKey(key) {
  const date = parseDate(key);
  if (Number.isNaN(date.getTime())) return "";
  date.setDate(date.getDate() - 1);
  return iso(date);
}

function getScheduleSettingsRange() {
  state.appSettings = normalizeAppSettings(state.appSettings);
  const start = normalizeTimeValue(state.appSettings.schedule.startTime, defaultAppSettings.schedule.startTime);
  let end = normalizeTimeValue(state.appSettings.schedule.endTime, defaultAppSettings.schedule.endTime);
  if (timeToMinutes(end) <= timeToMinutes(start)) end = defaultAppSettings.schedule.endTime;
  return { start, end };
}

function generateScheduleSlots(unit = "30", range = getScheduleSettingsRange()) {
  const step = normalizeScheduleUnit(unit) === "60" ? 60 : 30;
  const start = timeToMinutes(range.start);
  const end = timeToMinutes(range.end);
  const slots = [];
  for (let minutes = start; minutes < end; minutes += step) {
    slots.push(minutesToTime(minutes));
  }
  return slots.length ? slots : (normalizeScheduleUnit(unit) === "60" ? hourlyTimeSlots : timeSlots);
}

function getScheduleSlotsForUnit(unit = "30") {
  return generateScheduleSlots(unit);
}

function getScheduleSlotsForDay(day = ensureDay()) {
  const unit = day.scheduleUnit || getEffectiveScheduleUnit(iso(selectedDate));
  const range = getScheduleRangeForDay(day, unit);
  return generateScheduleSlots(unit, range);
}

function ensureAppointmentSlots(day, unit = day?.scheduleUnit || "30") {
  if (!day) return;
  day.appointments ||= {};
  getScheduleSlotsForDay(day).forEach((slot) => {
    if (day.appointments[slot] === undefined) day.appointments[slot] = "";
  });
}

function getScheduleRangeForDay(day = ensureDay(), unit = day?.scheduleUnit || "30") {
  const base = getScheduleSettingsRange();
  const step = normalizeScheduleUnit(unit) === "60" ? 60 : 30;
  let start = timeToMinutes(base.start);
  let end = timeToMinutes(base.end);
  collectDayScheduleTimes(day).forEach((slot) => {
    const minutes = timeToMinutes(slot);
    if (!Number.isFinite(minutes)) return;
    start = Math.min(start, floorToStep(minutes, step));
    end = Math.max(end, floorToStep(minutes, step) + step);
  });
  end = Math.min(24 * 60, Math.max(end, start + step));
  return { start: minutesToTime(start), end: minutesToTime(end) };
}

function collectDayScheduleTimes(day = ensureDay()) {
  const times = new Set();
  Object.entries(day?.appointments || {}).forEach(([slot, value]) => {
    if (String(value || "").trim() && /^([01]\d|2[0-3]):[0-5]\d$/.test(slot)) times.add(slot);
  });
  getTaskRefs(day).forEach(({ task }) => {
    if (shouldRemoveTaskScheduleLink(task)) return;
    const hint = extractTaskTimeHint(task.text);
    if (hint?.slot) times.add(hint.slot);
  });
  return times;
}

function floorToStep(minutes, step = 30) {
  return Math.max(0, Math.floor(minutes / step) * step);
}

function normalizeAppointmentMerges(day) {
  if (!day) return;
  day.appointmentMerges ||= {};
  day.appointments ||= {};
  const slots = getScheduleSlotsForDay(day);
  const entries = Object.entries(day.appointmentMerges || {})
    .map(([slot, span]) => {
      const index = slots.indexOf(slot);
      const nextSpan = Math.max(1, Math.floor(Number(span) || 1));
      return {
        slot,
        index,
        span: index >= 0 ? Math.min(nextSpan, slots.length - index) : nextSpan,
      };
    })
    .filter((entry) => entry.index >= 0 && entry.span > 1)
    .sort((a, b) => a.index - b.index);
  const normalized = {};
  let active = null;
  entries.forEach((entry) => {
    const entryEnd = Math.min(slots.length, entry.index + entry.span);
    if (active && entry.index < active.end) {
      const overlappedSlots = slots.slice(entry.index, entryEnd);
      const texts = [day.appointments[active.slot], ...overlappedSlots.map((coveredSlot) => day.appointments[coveredSlot])]
        .map((value) => String(value || "").trim())
        .filter(Boolean);
      if (texts.length) day.appointments[active.slot] = [...new Set(texts)].join(" ");
      overlappedSlots.forEach((coveredSlot) => {
        if (coveredSlot !== active.slot && day.appointments[coveredSlot]) day.appointments[coveredSlot] = "";
      });
      active.end = Math.max(active.end, entryEnd);
      normalized[active.slot] = Math.max(normalized[active.slot] || 1, active.end - active.index);
      return;
    }
    normalized[entry.slot] = entryEnd - entry.index;
    active = { slot: entry.slot, index: entry.index, end: entryEnd };
  });
  day.appointmentMerges = normalized;
  Object.entries(day.appointmentMerges).forEach(([startSlot, span]) => {
    const startIndex = slots.indexOf(startSlot);
    if (startIndex < 0) return;
    const covered = slots.slice(startIndex + 1, startIndex + span);
    const texts = [day.appointments[startSlot], ...covered.map((slot) => day.appointments[slot])]
      .map((value) => String(value || "").trim())
      .filter(Boolean);
    if (texts.length) day.appointments[startSlot] = [...new Set(texts)].join(" ");
    covered.forEach((slot) => {
      if (day.appointments[slot]) day.appointments[slot] = "";
    });
  });
}

function convertAppointmentUnit(day, fromUnit, toUnit) {
  const previousUnit = normalizeScheduleUnit(fromUnit);
  const nextUnit = normalizeScheduleUnit(toUnit);
  if (!day?.appointments || previousUnit === nextUnit) return;
  if (previousUnit === "30" && nextUnit === "60") {
    hourlyTimeSlots.forEach((slot) => {
      const halfSlot = `${slot.slice(0, 3)}30`;
      const texts = [day.appointments[slot], day.appointments[halfSlot]].map((value) => String(value || "").trim()).filter(Boolean);
      if (texts.length) day.appointments[slot] = [...new Set(texts)].join(" ");
    });
  }
  day.appointmentMerges = {};
}

function createWeeklyPriorities(key, sourceState = null) {
  const previousKey = previousWeekKey(key);
  const previous = previousKey ? sourceState?.weeks?.[previousKey]?.priorities || [] : [];
  const carried = previous
    .map(normalizeWeeklyPriority)
    .filter((item) => weeklyPriorityShouldCarry(item))
    .map((item) => cloneWeeklyPriorityForCarry(item, previousKey));
  while (carried.length < 5) carried.push(setTaskCompletionState({ text: "", status: "미완료", priorityUnset: true }, false));
  return carried;
}

function carryWeeklyPrioritiesIntoWeek(key, week, sourceState = state) {
  if (!week || !key) return;
  const previousKey = previousWeekKey(key);
  const previous = previousKey ? sourceState?.weeks?.[previousKey]?.priorities || [] : [];
  removeCheckedWeeklyPriorityCarryovers(key, week, previousKey, previous);
  const carriedSources = previous
    .map(normalizeWeeklyPriority)
    .filter((item) => weeklyPriorityShouldCarry(item))
    .filter((item) => !isWeeklyPriorityDeletedForWeek(week, item));
  if (!carriedSources.length) return;
  week.priorities ||= [];
  while (week.priorities.length < 5) week.priorities.push(setTaskCompletionState({ text: "", status: "미완료", priorityUnset: true }, false));
  const existingTexts = new Set(week.priorities.map((item) => String(item?.text || "").trim()).filter(Boolean));
  const existingOrigins = new Set(week.priorities.map(getWeeklyPriorityOriginId).filter(Boolean));
  carriedSources.forEach((source) => {
    const text = String(source?.text || "").trim();
    const originId = getWeeklyPriorityOriginId(source);
    if (!text || existingTexts.has(text) || (originId && existingOrigins.has(originId))) return;
    const empty = week.priorities.find((item) => !String(item?.text || "").trim());
    const target = empty || cloneWeeklyPriorityForCarry(source, previousKey);
    Object.assign(target, cloneWeeklyPriorityForCarry(source || { text }, previousKey));
    if (!empty) week.priorities.push(target);
    existingTexts.add(text);
    if (originId) existingOrigins.add(originId);
  });
}

function removeCheckedWeeklyPriorityCarryovers(key, week, previousKey, previous = []) {
  if (!week?.priorities?.length || !previousKey) return false;
  const checkedTexts = new Set(previous
    .map(normalizeWeeklyPriority)
    .filter((item) => item?.text && !weeklyPriorityShouldCarry(item))
    .map((item) => String(item.text).trim())
    .filter(Boolean));
  if (!checkedTexts.size) return false;
  let changed = false;
  week.priorities = week.priorities.map((item) => {
    const text = String(item?.text || "").trim();
    const isCarried = !item?.carryoverFromWeek || item.carryoverFromWeek === previousKey;
    if (text && checkedTexts.has(text) && !item.done && isCarried) {
      changed = true;
      return setTaskCompletionState({ text: "", status: "미완료", priorityUnset: true }, false);
    }
    return item;
  });
  if (changed) compactWeeklyPriorities(week);
  return changed;
}

function normalizeDeletedWeeklyPriorityCarryovers(week) {
  if (!week || typeof week !== "object") return [];
  week.deletedPriorityCarryovers = Array.from(new Set(
    (Array.isArray(week.deletedPriorityCarryovers) ? week.deletedPriorityCarryovers : [])
      .map((text) => String(text || "").trim())
      .filter(Boolean),
  ));
  return week.deletedPriorityCarryovers;
}

function getWeeklyPriorityOriginId(item = {}) {
  if (!item || typeof item !== "object") return "";
  return String(item.carryoverSourceId || item.id || "").trim();
}

function weeklyPriorityDeleteKeys(item = {}) {
  if (typeof item === "string") {
    const text = item.trim();
    return text ? [text, `text:${text}`] : [];
  }
  normalizeWeeklyPriority(item);
  const keys = [];
  const text = String(item.text || "").trim();
  const originId = getWeeklyPriorityOriginId(item);
  if (text) keys.push(text, `text:${text}`);
  if (originId) keys.push(`id:${originId}`);
  return Array.from(new Set(keys));
}

function isWeeklyPriorityDeletedForWeek(week, item = {}) {
  const deleted = new Set(normalizeDeletedWeeklyPriorityCarryovers(week));
  return weeklyPriorityDeleteKeys(item).some((key) => deleted.has(key));
}

function markWeeklyPriorityDeletedForWeek(week, item = {}) {
  if (!week || typeof week !== "object") return [];
  const deleted = normalizeDeletedWeeklyPriorityCarryovers(week);
  weeklyPriorityDeleteKeys(item).forEach((key) => {
    if (key && !deleted.includes(key)) deleted.push(key);
  });
  week.deletedPriorityCarryovers = Array.from(new Set(deleted));
  return week.deletedPriorityCarryovers;
}

function normalizeWeeklyPriority(item = {}) {
  if (!item || typeof item !== "object") item = { text: String(item || "") };
  const hadPriority = ["A", "B", "C"].includes(item.priority);
  item.id ||= newTaskId();
  if (item.carryoverFromWeek && !item.carryoverSourceId) item.carryoverSourceId = item.id;
  item.text ||= "";
  const completed = isTaskCompleted(item) || hasTaskCompletionRecord(item);
  item.status ||= completed ? "완료" : "미완료";
  if (completed) {
    item.status = "완료";
    setTaskCompletionState(item, true);
  } else {
    setTaskCompletionState(item, false);
  }
  item.delegate ||= "";
  item.postponeDate ||= "";
  item.priority = hadPriority ? item.priority : "A";
  if (!item.text?.trim() && item.status === "미완료" && item.priorityUnset === undefined) item.priorityUnset = true;
  if (item.priorityUnset === undefined && !hadPriority) item.priorityUnset = true;
  return item;
}

function weeklyPriorityShouldCarry(item = {}) {
  normalizeWeeklyPriority(item);
  return Boolean(String(item.text || "").trim() && !shouldStrikeTask(item));
}

function cloneWeeklyPriorityForCarry(item = {}, sourceWeekKey = "") {
  normalizeWeeklyPriority(item);
  return setTaskCompletionState({
    id: `weekly:${sourceWeekKey}:${item.carryoverSourceId || item.id}`,
    carryoverSourceId: item.carryoverSourceId || item.id || "",
    text: item.text || "",
    status: item.status === "진행중" ? "진행중" : "미완료",
    delegate: "",
    postponeDate: "",
    priority: ["A", "B", "C"].includes(item.priority) ? item.priority : "A",
    priorityUnset: item.priorityUnset !== false,
    carryoverFromWeek: sourceWeekKey,
  }, false);
}

function consolidateWeeklyPriorityCarryovers(week) {
  const seen = new Map();
  const origins = new Set();
  const duplicates = [];
  const completionFields = new Set([
    "id", "weeklyCarryoverVariant", "status", "done", ...TASK_COMPLETION_ALIAS_KEYS,
    "completedDate", "completedAt", "lifecycleUpdatedAt",
  ]);
  week.priorities = (week.priorities || []).reduce((rows, item) => {
    if (!item.carryoverFromWeek || !item.carryoverSourceId || !String(item.text || "").trim()) {
      rows.push(item);
      return rows;
    }
    // Match the same origin and content, ignoring only its completion state.
    // Independent entries and other edits still remain separate.
    const content = Object.fromEntries(Object.entries(item)
      .filter(([key, value]) => !completionFields.has(key) && (key !== "postponeMode" || value))
      .sort(([a], [b]) => a.localeCompare(b)));
    const fingerprint = JSON.stringify(content);
    if (!seen.has(fingerprint)) {
      seen.set(fingerprint, rows.length);
      const origin = `${item.carryoverFromWeek}:${item.carryoverSourceId}`;
      if (origins.has(origin)) item.weeklyCarryoverVariant ||= item.id;
      origins.add(origin);
      rows.push(item);
      return rows;
    }
    const index = seen.get(fingerprint);
    const current = rows[index];
    const currentTime = Math.max(timestampMs(current.lifecycleUpdatedAt), timestampMs(current.completedAt));
    const itemTime = Math.max(timestampMs(item.lifecycleUpdatedAt), timestampMs(item.completedAt));
    if (itemTime > currentTime || (itemTime === currentTime && getTaskResolutionRank(item) > getTaskResolutionRank(current))) {
      // Preserve the row's existing merge identity when replacing its state.
      duplicates.push(clonePlannerValue(current));
      const winner = { ...item, id: current.id };
      if (current.weeklyCarryoverVariant) winner.weeklyCarryoverVariant = current.weeklyCarryoverVariant;
      else delete winner.weeklyCarryoverVariant;
      rows[index] = winner;
    } else {
      duplicates.push(clonePlannerValue(item));
    }
    return rows;
  }, []);
  if (!duplicates.length) return;
  week.priorityDuplicateArchive ||= [];
  const archived = new Set(week.priorityDuplicateArchive.map((item) => JSON.stringify(item)));
  duplicates.forEach((item) => {
    if (!archived.has(JSON.stringify(item))) week.priorityDuplicateArchive.push(item);
  });
  // Discard only surplus pristine placeholders produced by the duplicate block.
  const blank = (item) => !String(item.text || "").trim() && !item.done && item.status === "미완료" && !item.delegate && !item.postponeDate;
  let remaining = Math.max(0, 5 - week.priorities.filter((item) => !blank(item)).length);
  week.priorities = week.priorities.filter((item) => !blank(item) || remaining-- > 0);
}

function compactWeeklyPriorities(week) {
  if (!week?.priorities) return;
  const filled = week.priorities.filter((item) => String(item?.text || "").trim() || item?.done);
  week.priorities = filled;
  while (week.priorities.length < 5) week.priorities.push(setTaskCompletionState({ text: "", status: "미완료", priorityUnset: true }, false));
}

function removeWeeklyPriorityCarryoversAfterWeek(sourceWeekKey, text) {
  const deleteProbe = typeof text === "string" ? { text } : text || {};
  const deleteKeys = new Set(weeklyPriorityDeleteKeys(deleteProbe));
  const normalizedText = String(deleteProbe.text || "").trim();
  if (!sourceWeekKey || (!normalizedText && !deleteKeys.size)) return false;
  let changed = false;
  Object.keys(state.weeks || {}).sort().forEach((key) => {
    if (key <= sourceWeekKey) return;
    const week = state.weeks[key];
    if (!week?.priorities?.length) return;
    markWeeklyPriorityDeletedForWeek(week, deleteProbe);
    const before = JSON.stringify(week.priorities);
    week.priorities = week.priorities.map((item) => {
      const itemText = String(item?.text || "").trim();
      const isCarried = !item?.carryoverFromWeek || item.carryoverFromWeek >= sourceWeekKey;
      const matchesDeletedItem = (normalizedText && itemText === normalizedText) || weeklyPriorityDeleteKeys(item).some((candidate) => deleteKeys.has(candidate));
      if (matchesDeletedItem && !item.done && isCarried) return setTaskCompletionState({ text: "", status: "미완료", priorityUnset: true }, false);
      return item;
    });
    compactWeeklyPriorities(week);
    if (JSON.stringify(week.priorities) !== before) changed = true;
  });
  return changed;
}

function createWeeklyCompass(key, sourceState = state) {
  const roles = compassRoleNames();
  const week = { compass: roles.map((role) => ({ role, goal: "", action: "", actions: ["", ""] })) };
  carryWeeklyCompassIntoWeek(key, week, sourceState);
  return week.compass;
}

function carryWeeklyCompassIntoWeek(key, week, sourceState = state) {
  if (!week || !key) return;
  const previousKey = previousWeekKey(key);
  const previousCompass = previousKey ? sourceState?.weeks?.[previousKey]?.compass || [] : [];
  if (!previousCompass.length) return;
  const roles = compassRoleNames();
  week.compass ||= [];
  roles.forEach((role, index) => {
    const current = week.compass.find((item) => item.role === role) || week.compass[index] || { role, goal: "", action: "", actions: ["", ""] };
    const previous = previousCompass.find((item) => item.role === role) || previousCompass[index] || {};
    normalizeCompassItem(current);
    normalizeCompassItem(previous);
    current.role = role;
    if (!String(current.goal || "").trim() && String(previous.goal || "").trim()) current.goal = previous.goal;
    current.actions = current.actions.slice(0, 2).map((value, actionIndex) => {
      const currentValue = String(value || "").trim();
      const previousValue = String(previous.actions?.[actionIndex] || "").trim();
      return currentValue || previousValue || "";
    });
    current.action = current.actions[0] || "";
    week.compass[index] = current;
  });
}

function previousWeekKey(key) {
  if (!key) return "";
  const date = parseDate(key);
  if (Number.isNaN(date.getTime())) return "";
  date.setDate(date.getDate() - 7);
  return iso(date);
}

function compassRoleNames() {
  return getAppLanguage() === "ko"
    ? ["개인", "가족", "성장", "공헌"]
    : ["Personal", "Family", "Growth", "Contribution"];
}

function emptyTasks(count) {
  return Array.from({ length: count }, () =>
    setTaskCompletionState({ id: newTaskId(), text: "", status: "미완료", priorityUnset: true }, false),
  );
}

function emptyRepeatRule() {
  const baseDate = selectedDate || todayInPlanner();
  return {
    text: "",
    priority: "A",
    frequency: "daily",
    weeklyMode: "every",
    weekOfMonth: "every",
    weekday: baseDate.getDay(),
    weekdays: getWeekdayIndices(),
    monthday: baseDate.getDate(),
    month: baseDate.getMonth() + 1,
    startDate: iso(baseDate),
    endMode: "none",
    endDate: "",
    carryMode: "auto",
    active: true,
  };
}

function emptyRepeatRules(count) {
  return Array.from({ length: count }, () => emptyRepeatRule());
}

function ensureRepeatPriorityRows(minRows = REPEAT_PRIORITY_MIN_ROWS) {
  state.repeats ||= { priorityTasks: [] };
  state.repeats.priorityTasks ||= [];
  while (state.repeats.priorityTasks.length < minRows) state.repeats.priorityTasks.push(emptyRepeatRule());
  state.repeats.priorityTasks.forEach(normalizeRepeatRule);
}

function normalizeRepeatRule(rule = {}) {
  const baseDate = selectedDate || todayInPlanner();
  const frequencyValues = repeatFrequencies.map(([value]) => value);
  rule.text ||= "";
  rule.priority = ["A", "B", "C"].includes(rule.priority) ? rule.priority : "A";
  rule.frequency = frequencyValues.includes(rule.frequency) ? rule.frequency : "daily";
  rule.weekOfMonth = ["every", "1", "2", "3", "4", "5"].includes(String(rule.weekOfMonth)) ? String(rule.weekOfMonth) : "every";
  rule.weeklyMode = rule.weeklyMode === "nth" || rule.weekOfMonth !== "every" ? "nth" : "every";
  if (rule.weeklyMode === "every") rule.weekOfMonth = "every";
  rule.weekday = clampNumber(rule.weekday, 0, 6, baseDate.getDay());
  rule.weekdays = Array.isArray(rule.weekdays) ? rule.weekdays.map(Number).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6) : [];
  if (!rule.weekdays.length) rule.weekdays = rule.frequency === "daily" ? getWeekdayIndices() : [rule.weekday];
  rule.weekdays = [...new Set(rule.weekdays)].sort((a, b) => a - b);
  rule.monthday = clampNumber(rule.monthday, 1, 31, baseDate.getDate());
  rule.month = clampNumber(rule.month, 1, 12, baseDate.getMonth() + 1);
  rule.startDate = isValidIsoDate(rule.startDate) ? rule.startDate : iso(baseDate);
  rule.endMode = rule.endMode === "date" ? "date" : "none";
  rule.endDate = isValidIsoDate(rule.endDate) ? rule.endDate : "";
  if (rule.endMode !== "date") rule.endDate = "";
  rule.carryMode = ["auto", "carry", "none"].includes(rule.carryMode) ? rule.carryMode : "auto";
  rule.deletedFrom = isValidIsoDate(rule.deletedFrom) ? rule.deletedFrom : "";
  rule.removed = rule.removed === true;
  rule.active = rule.active !== false;
  return rule;
}

function isValidIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
  return !Number.isNaN(parseDate(value).getTime());
}

function earliestIsoDate(...values) {
  return values.filter(isValidIsoDate).sort()[0] || iso(selectedDate || todayInPlanner());
}

function clampNumber(value, min, max, fallback) {
  const next = Number(value);
  if (!Number.isFinite(next)) return fallback;
  return Math.max(min, Math.min(max, Math.round(next)));
}

function setPath(path, value) {
  const parts = path.split(".");
  let target = state;
  while (parts.length > 1) {
    const part = parts.shift();
    target = target[part];
  }
  target[parts[0]] = value;
  saveState();
  if (path === "foundation.mission") renderCoachingIdentityCard();
}

function getPath(path) {
  return path.split(".").reduce((target, part) => target?.[part], state);
}

function bindStoredTextareas() {
  document.querySelectorAll("[data-store]").forEach((field) => {
    field.value = getPath(field.dataset.store) || "";
    field.oninput = () => setPath(field.dataset.store, field.value);
  });
}

function shouldPreserveFocusedTextField(field) {
  return Boolean(field && document.activeElement === field && isTextEntryPlannerTarget(field));
}

function hydrateFieldValueUnlessEditing(field, value = "") {
  if (!field || shouldPreserveFocusedTextField(field)) return;
  if (field.value !== value) field.value = value;
}

function bindDayTextFields(day = ensureDay(), dayKey = iso(selectedDate)) {
  document.querySelectorAll("[data-day-field]").forEach((field) => {
    const fieldName = field.dataset.dayField;
    if (!fieldName) return;
    const targetDay = ensureDay(dayKey);
    const locked = isDailyEditLocked(dayKey);
    hydrateFieldValueUnlessEditing(field, targetDay[fieldName] || "");
    field.readOnly = locked;
    field.classList.toggle("is-edit-locked", locked);
    field.title = locked ? "48시간이 지난 기록은 보존 모드입니다." : "";
    const persistField = (duration = 2500) => {
      if (isDailyEditLocked(dayKey)) {
        hydrateFieldValueUnlessEditing(field, ensureDay(dayKey)[fieldName] || "");
        return;
      }
      markPlannerTextEditing(duration);
      markDailyFieldEditing(duration);
      ensureDay(dayKey)[fieldName] = field.value;
      saveState({ fastSave: true });
    };
    field.onfocus = () => {
      if (isDailyEditLocked(dayKey)) return;
      markPlannerTextEditing(10 * 60 * 1000);
      markDailyFieldEditing(10 * 60 * 1000);
    };
    field.oncompositionstart = () => {
      if (isDailyEditLocked(dayKey)) return;
      markPlannerTextEditing(10 * 60 * 1000);
      markDailyFieldEditing(10 * 60 * 1000);
    };
    field.oncompositionend = () => persistField();
    field.oninput = () => persistField();
    field.onblur = () => persistField(500);
  });
}

function setupSelectors() {
  el("dailyPrevDay").onclick = () => shiftDay(-1);
  el("dailyNextDay").onclick = () => shiftDay(1);
  el("dailyCalendarToggle").onclick = () => {
    if (dailyCalendarSwipeSuppressClick) {
      dailyCalendarSwipeSuppressClick = false;
      return;
    }
    toggleDailyCalendar();
  };
  el("dailyCalendarPrevMonth").onclick = () => shiftDailyCalendarMonth(-1);
  el("dailyCalendarNextMonth").onclick = () => shiftDailyCalendarMonth(1);
  el("dailyCalendarPrevYear").onclick = () => shiftDailyCalendarYear(-1);
  el("dailyCalendarNextYear").onclick = () => shiftDailyCalendarYear(1);
  el("dailyCalendarMonthTitle").onclick = toggleDailyCalendarPicker;
  el("dailyCalendarClose").onclick = () => closeDailyCalendar(true);
  el("dailyCalendarToday").onclick = () => selectDailyCalendarDate(todayInPlanner());
  el("weekCalendarToggle").onclick = () => {
    if (weekCalendarSwipeSuppressClick) {
      weekCalendarSwipeSuppressClick = false;
      return;
    }
    toggleWeekCalendar();
  };
  el("weekCalendarPrevMonth").onclick = () => shiftWeekCalendarMonth(-1);
  el("weekCalendarNextMonth").onclick = () => shiftWeekCalendarMonth(1);
  el("weekCalendarPrevYear").onclick = () => shiftWeekCalendarYear(-1);
  el("weekCalendarNextYear").onclick = () => shiftWeekCalendarYear(1);
  el("weekCalendarClose").onclick = () => closeWeekCalendar(true);
  el("monthPrevButton").onclick = () => shiftMonth(-1);
  el("monthNextButton").onclick = () => shiftMonth(1);
  el("weekPrev").onclick = () => shiftWeek(-1);
  el("weekNext").onclick = () => shiftWeek(1);
  el("yearPrev").onclick = () => moveToYear(selectedDate.getFullYear() - 1);
  el("yearNext").onclick = () => moveToYear(selectedDate.getFullYear() + 1);
  el("yearLabel").onchange = event => moveToYear(Number(event.target.value));
  el("yearCurrent").onclick = () => moveToYear(todayInPlanner().getFullYear());
  el("monthPickerToggle").onclick = () => toggleMonthPicker();
  el("dailyTodayButton").onclick = () => {
    closeDailyCalendar();
    closeWeekCalendar();
    selectedDate = todayInPlanner();
    showView("day");
    renderAll();
  };
  el("printButton").onclick = () => openPlannerOutput();
  el("exportButton").onclick = exportPlannerWorkbook;
  el("importButton").onclick = () => el("importFile").click();
  el("topPrintButton").onclick = () => openPlannerOutput();
  document.querySelectorAll("[data-output-context]").forEach(button => {
    button.onclick = () => openPlannerOutput(button.dataset.outputContext);
  });
  el("saveNowButton").onclick = () => flushPlannerSave("지금 저장 중");
  el("topExportButton").onclick = exportPlannerWorkbook;
  el("topImportButton").onclick = () => el("importFile").click();
  el("lockNowButton").onclick = () => lockPlanner("수동 잠금");
  el("logoutButton").onclick = logoutPlanner;
  el("accountPasswordButton").onclick = updateAccountPassword;
  if (el("openRepeatManagerButton")) el("openRepeatManagerButton").onclick = openRepeatManager;
  el("closeRepeatManagerButton").onclick = closeRepeatManager;
  el("repeatManagerDialog").addEventListener("click", (event) => {
    if (event.target.id === "repeatManagerDialog") closeRepeatManager();
  });
  document.querySelectorAll("[data-day-panel-jump]").forEach((button) => {
    button.onclick = () => scrollDayPanel(button.dataset.dayPanelJump);
  });
  document.querySelectorAll("[data-settings-tab]").forEach((button) => {
    button.onclick = () => setSettingsTab(button.dataset.settingsTab || "user");
  });
  document.querySelectorAll("[data-section-ai]").forEach((button) => {
    button.setAttribute("aria-label", "AI 코칭");
    button.setAttribute("title", "AI 코칭");
    if (!button.querySelector(".compass-spark-icon")) {
      button.innerHTML = `<span class="compass-spark-icon" aria-hidden="true"></span><span class="visually-hidden">AI 코칭</span>`;
    }
    button.onclick = () => openSectionCoach(button.dataset.sectionAi || "day");
  });
  el("dailyPulseToggle")?.addEventListener("click", toggleDailyPulseDetails);
  setupPulsePanelSwipe();
  if (el("quickLogoutButton")) el("quickLogoutButton").onclick = logoutPlanner;
  if (el("settingsLogoutButton")) el("settingsLogoutButton").onclick = logoutPlanner;
  if (el("settingsExportButton")) el("settingsExportButton").onclick = exportPlannerWorkbook;
  el("settingsTaskRecoveryButton")?.addEventListener("click", openTaskRecoveryHistory);
  if (el("settingsImportButton")) el("settingsImportButton").onclick = () => el("importFile").click();
  if (el("approvalRefreshUsers")) el("approvalRefreshUsers").onclick = () => loadApprovalUsers({ force: true });
  el("privacyNowButton").onclick = () => activatePrivacyBlind("수동 보안모드가 실행되었습니다.");
  el("privacyTimeoutSelect").onchange = (event) => savePrivacyTimeout(Number(event.target.value));
  el("revealPrivacyButton").onclick = deactivatePrivacyBlind;
  el("lockFromPrivacyButton").onclick = () => lockPlanner("보안모드에서 완전 잠금으로 전환되었습니다.");
  el("dailyOpeningClose").onclick = closeDailyOpeningMessage;
  el("dailyOpeningStart").onclick = closeDailyOpeningMessage;
  el("dailyOpeningCoach").onclick = () => {
    closeDailyOpeningMessage();
    showView("coach");
    renderAll();
  };
  el("financePrevMonth").onclick = () => shiftFinanceMonth(-1);
  el("financeNextMonth").onclick = () => shiftFinanceMonth(1);
  el("financeMonthTitle").onclick = () => {
    if (financeSwipeSuppressClick) return;
    renderFinanceMonthTabs(true);
  };
  el("fixedMoneyAdd").onclick = () => addMoneyRow(state.finance.fixed, { fixed: true });
  el("addProjectButton").onclick = () => addProject("custom");
  el("addSheetButton").onclick = () => addCustomSheet(el("sheetTemplateSelect").value);
  el("closeSheetDetailButton").onclick = closeSheetDetail;
  el("duplicateSheetButton").onclick = duplicateCurrentSheet;
  el("deleteSheetButton").onclick = deleteCurrentSheet;
  el("exportSheetCsvButton").onclick = exportCurrentSheetCsv;
  el("addSheetRowButton").onclick = () => resizeCurrentSheet("row", 1);
  el("removeSheetRowButton").onclick = () => resizeCurrentSheet("row", -1);
  el("addSheetColumnButton").onclick = () => resizeCurrentSheet("column", 1);
  el("removeSheetColumnButton").onclick = () => resizeCurrentSheet("column", -1);
  el("sheetAutoFitButton").onclick = autoFitSelectedSheetCell;
  el("sheetTitleRowButton").onclick = () => toggleSheetTitleAxis("row");
  el("sheetTitleColumnButton").onclick = () => toggleSheetTitleAxis("column");
  el("sheetToTaskButton").onclick = createTaskFromCurrentSheet;
  el("sheetSummaryButton").onclick = summarizeCurrentSheet;
  el("sheetNameInput").oninput = (event) => renameCurrentSheet(event.target.value);
  el("sheetCellType").onchange = (event) => updateSelectedSheetCellFormat("type", event.target.value);
  el("sheetCellAlign").onchange = (event) => updateSelectedSheetCellFormat("align", event.target.value);
  el("sheetBoldButton").onclick = () => toggleSelectedSheetCellBold();
  el("sheetFormulaInput").onchange = (event) => updateSelectedSheetCellValue(event.target.value);
  el("sheetFormulaInput").onkeydown = (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    updateSelectedSheetCellValue(event.target.value);
    moveSheetSelection(1, 0);
  };
  document.querySelectorAll("[data-sheet-fill]").forEach((button) => {
    button.onclick = () => updateSelectedSheetCellFormat("fill", button.dataset.sheetFill);
  });
  el("topSearchToggle").onclick = toggleTopSearch;
  el("topSearchSubmit").onclick = runHeaderSearch;
  el("topSearchClose").onclick = closeTopSearch;
  el("coachBubble").onclick = () => {
    activeCoachSection = "";
    activeCoachTab = "coach";
    showView("coach");
    renderAll();
  };
  if (el("weatherChip")) {
    el("weatherChip").onclick = () => {
      activeCoachSection = "weather";
      activeCoachTab = "coach";
      showView("coach");
      renderAll();
    };
  }
  el("modeToggle").onclick = () => {
    togglePlannerMode();
  };
  el("refreshCoach").onclick = () => renderCoach();
  document.querySelectorAll("[data-coach-tab]").forEach((button) => {
    button.onclick = () => {
      activeCoachTab = button.dataset.coachTab === "coach" ? "coach" : "guide";
      renderCoach();
    };
  });
  el("aiTaskSuggest").onclick = () => openSectionCoach("tasks");
  el("aiCompassSuggest").onclick = () => openSectionCoach("week");
  el("aiScheduleSuggest").onclick = () => openSectionCoach("schedule");
  document.querySelectorAll("[data-schedule-range]").forEach((button) => {
    button.onclick = (event) => {
      event.preventDefault();
      event.stopPropagation();
      mergeAppointmentRange(ensureDay(), button.dataset.scheduleRange);
    };
  });
  el("scheduleUnit30").onclick = () => setScheduleUnitFromDate("30");
  el("scheduleUnit60").onclick = () => setScheduleUnitFromDate("60");
  el("scheduleStartTime").onchange = updateScheduleRangeSetting;
  el("scheduleEndTime").onchange = updateScheduleRangeSetting;
  if (el("weatherAutoToggle")) el("weatherAutoToggle").onchange = updateWeatherSettings;
  if (el("weatherLocationMode")) el("weatherLocationMode").onchange = updateWeatherSettings;
  if (el("weatherDefaultRegion")) el("weatherDefaultRegion").onchange = updateWeatherSettings;
  el("backupEmailFrequency").onchange = updateBackupEmailSettings;
  el("backupEmailRecipient").onchange = updateBackupEmailSettings;
  el("sendBackupEmailButton").onclick = () => sendBackupEmailNow();
  el("financeAmountVisibilityToggle").onchange = () => {
    state.finance ||= createFinanceState();
    normalizeFinanceState(state.finance);
    state.finance.showAmounts = el("financeAmountVisibilityToggle").checked;
    relinkAllMoneyTasks();
    saveState();
    renderAll();
  };
  el("aiMemoSuggest").onclick = () => openSectionCoach("memo");
  el("closeSearchButton").onclick = closeSearch;
  el("closeCoachButton").onclick = closeCoach;
  el("unlockPasscodeButton").onclick = unlockWithPasscode;
  el("unlockBiometricButton").onclick = unlockWithBiometric;
  el("savePasscodeButton").onclick = saveLockPasscode;
  el("registerBiometricButton").onclick = registerBiometric;
  el("clearSecurityButton").onclick = clearSecuritySettings;
  el("lockPasscode").onkeydown = (event) => {
    if (event.key === "Enter") unlockWithPasscode();
  };
  el("addAnniversaryButton").onclick = addAnniversaryEvent;
  el("anniversaryTitle").onkeydown = (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    addAnniversaryEvent();
  };
  document.querySelectorAll("[data-settings-view]").forEach((button) => {
    button.onclick = () => {
      showView(button.dataset.settingsView);
      renderAll();
    };
  });
  document.querySelectorAll("[data-onboarding-action]").forEach((button) => {
    button.onclick = () => handleOnboardingAction(button.dataset.onboardingAction);
  });
  document.querySelector("[data-onboarding-toggle]")?.addEventListener("click", toggleOnboardingPanel);
  el("importFile").onchange = importPlanner;
  el("plannerSearch").oninput = (event) => {
    updateSearch(event.target.value);
  };
  el("searchPageInput").oninput = (event) => {
    updateSearch(event.target.value);
  };
  el("searchPageInput").onkeydown = (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    runPageSearch();
  };
  el("searchPageSubmit").onclick = runPageSearch;
  el("headerSearch").onkeydown = (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    runHeaderSearch();
  };
  setupQuickStrip();
  setupDailyCalendarDismissal();
  setupGlobalSundayDatePicker();
  setupTopViews();
  setupDailyDateSwipe();
  setupWeekDateSwipe();
  setupMonthDateSwipe();
  setupCalendarMonthSwipe();
  setupDailyPageSwipe();
  setupDaySwipePager();
  setupMobileDayFocus();
  setupWheelDayNavigation();
  setupFinanceMonthSwipe();
  setupSheetPageSwipe();
  setupAutoLock();
  applyPlannerMode();
  updateStickyPanelTop();
  window.addEventListener("resize", () => {
    applyPlannerMode();
    applyMobileDayFocusMode();
    updateStickyPanelTop();
    renderDailyDateTitle();
    renderDailyTodayButton();
    positionDaySwipe("main", true);
    scheduleDailyHeaderFit();
    scheduleClassicViewportFit();
  });
  window.addEventListener("focus", queueResumeServerValidation);
  window.addEventListener("online", queueResumeServerValidation);
  window.addEventListener("pageshow", queueResumeServerValidation);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      plannerHiddenAt = Date.now();
      if (hasCurrentRuntimeDirtyEdit()) {
        flushPlannerSave("백그라운드 전 저장", { keepalive: true });
      }
      return;
    }
    queueResumeServerValidation();
  });
  window.addEventListener("pagehide", () => {
    plannerHiddenAt = Date.now();
    if (hasCurrentRuntimeDirtyEdit()) {
      flushPlannerSave("앱 닫기 전 저장", { keepalive: true });
    }
  });
  window.addEventListener("beforeunload", (event) => {
    if (!hasCurrentRuntimeDirtyEdit()) return;
    flushPlannerSave("나가기 전 저장", { keepalive: true });
    event.preventDefault();
    event.returnValue = "";
  });
  window.addEventListener("orientationchange", () => {
    window.setTimeout(() => {
      updateStickyPanelTop();
      renderDailyDateTitle();
      renderDailyTodayButton();
      positionDaySwipe("main", true);
      scheduleDailyHeaderFit();
      scheduleClassicViewportFit();
    }, 250);
  });
  document.fonts?.ready?.then(() => {
    scheduleDailyHeaderFit();
    scheduleClassicViewportFit();
  }).catch(() => {});
}

function toggleTopSearch() {
  const popover = el("topSearchPopover");
  const input = el("headerSearch");
  if (!popover || !input) return;
  popover.hidden = !popover.hidden;
  el("topSearchToggle")?.classList.toggle("is-active", !popover.hidden);
  if (!popover.hidden) {
    showView("search");
    renderSearch();
    window.requestAnimationFrame(() => input.focus());
  }
}

function closeTopSearch() {
  const popover = el("topSearchPopover");
  if (popover) popover.hidden = true;
  el("topSearchToggle")?.classList.remove("is-active");
}

function runHeaderSearch() {
  const input = el("headerSearch");
  const popover = el("topSearchPopover");
  if (!input) return;
  updateSearch(input.value);
  if (popover && input.value.trim()) closeTopSearch();
  requestAiSearchAnswer(input.value);
}

function runPageSearch() {
  const input = el("searchPageInput");
  if (!input) return;
  updateSearch(input.value);
  requestAiSearchAnswer(input.value);
}

function updateStickyPanelTop() {
  const header = document.querySelector(".app-header");
  if (!header) return;
  const height = Math.ceil(header.getBoundingClientRect().height);
  document.documentElement.style.setProperty("--app-header-height", `${height}px`);
  document.documentElement.style.setProperty("--sticky-panel-top", `${height}px`);
  const dailyTitle = document.querySelector("#view-day .daily-title");
  if (dailyTitle) {
    const fixedMobileHeight = window.matchMedia?.("(max-width: 640px)")?.matches;
    document.documentElement.style.setProperty("--daily-title-height", fixedMobileHeight ? "58px" : `${Math.ceil(dailyTitle.getBoundingClientRect().height)}px`);
    document.documentElement.style.setProperty("--daily-pulse-height", fixedMobileHeight ? "48px" : "44px");
  }
}

function updateSearch(value) {
  searchQuery = value.trim();
  if (el("plannerSearch").value !== value) el("plannerSearch").value = value;
  if (el("headerSearch").value !== value) el("headerSearch").value = value;
  if (el("searchPageInput").value !== value) el("searchPageInput").value = value;
  renderSearch();
  if (searchQuery) showView("search");
}

function closeSearch() {
  searchQuery = "";
  aiSearch = { query: "", answer: "", loading: false, error: "" };
  el("plannerSearch").value = "";
  el("headerSearch").value = "";
  el("searchPageInput").value = "";
  closeToDailyPage();
}

function closeCoach() {
  activeCoachSection = "";
  activeCoachTab = "coach";
  closeToDailyPage();
}

function isPastSelectedDate() {
  return iso(selectedDate) < iso(todayInPlanner());
}

function isPastOnlyDailyAiSection(section) {
  return isPastSelectedDate() && (section === "tasks" || section === "schedule");
}

function updateDailyActionAiAvailability() {
  const isPast = isPastSelectedDate();
  ["aiCompassSuggest", "aiTaskSuggest", "aiScheduleSuggest", "aiMemoSuggest"].forEach((id) => {
    const button = el(id);
    if (!button) return;
    button.hidden = isPast;
    button.disabled = isPast;
    button.classList.toggle("is-past-date-hidden", isPast);
    button.setAttribute("aria-hidden", isPast ? "true" : "false");
  });
}

function openSectionCoach(section = "day") {
  if (isPastOnlyDailyAiSection(section)) return;
  activeCoachSection = section;
  activeCoachTab = "coach";
  showView("coach");
  renderAll();
  document.querySelector(".workspace")?.scrollTo({top: 0, behavior: "instant"});
  el("view-coach")?.scrollTo({top: 0, behavior: "instant"});
}

function closeToDailyPage() {
  showView("day");
  renderAll();
  positionDaySwipe(currentDayPanel || "main");
}

function setupAutoLock() {
  updateLockUi();
  updatePrivacyUi();
}

function hasSecuritySettings() {
  return Boolean(getLockConfig()?.passcodeHash || getBiometricCredential());
}

function resetLockTimer() {
  if (isLocked || isPrivacyBlind) return;
  window.clearTimeout(lockTimer);
  window.clearTimeout(privacyTimer);
  // 자동 보안 블라인드/자동 잠금은 장시간 모니터링 업무 흐름을 끊기 때문에 사용하지 않는다.
  // 수동 보안모드와 수동 잠금 버튼은 그대로 유지한다.
}

function lockPlanner(message = "플래너가 잠겼습니다.") {
  el("memoShareDialog")?.close();
  el("assistant")?.close();
  isLocked = true;
  deactivatePrivacyBlind(false);
  window.clearTimeout(lockTimer);
  window.clearTimeout(privacyTimer);
  document.body.classList.add("is-locked");
  const screen = el("lockScreen");
  screen.hidden = false;
  el("lockMessage").textContent = hasSecuritySettings()
    ? message
    : "먼저 비밀번호를 설정하면 자동 잠금이 활성화됩니다. 지원 기기에서는 생체인증도 등록할 수 있습니다.";
  el("lockPasscode").value = "";
  updateLockUi();
  window.setTimeout(() => el("lockPasscode")?.focus(), 80);
}

function unlockPlanner(message = "잠금 해제됨") {
  isLocked = false;
  document.body.classList.remove("is-locked");
  el("lockScreen").hidden = true;
  el("lockMessage").textContent = message;
  resetLockTimer();
}

function activatePrivacyBlind(message = "플래너 내용이 블라인드 처리되었습니다.") {
  if (isLocked || isSmartphoneDevice()) return;
  el("memoShareDialog")?.close();
  el("assistant")?.close();
  isPrivacyBlind = true;
  window.clearTimeout(lockTimer);
  window.clearTimeout(privacyTimer);
  document.body.classList.add("is-privacy-blind");
  const screen = el("privacyBlindScreen");
  if (screen) screen.hidden = false;
  if (el("privacyBlindMessage")) el("privacyBlindMessage").textContent = message;
  updatePrivacyUi();
}

function deactivatePrivacyBlind(resetTimer = true) {
  isPrivacyBlind = false;
  document.body.classList.remove("is-privacy-blind");
  const screen = el("privacyBlindScreen");
  if (screen) screen.hidden = true;
  updatePrivacyUi();
  if (resetTimer) resetLockTimer();
}

function updateLockUi() {
  const passcodeReady = Boolean(getLockConfig()?.passcodeHash);
  const biometricReady = Boolean(getBiometricCredential());
  if (el("unlockPasscodeButton")) el("unlockPasscodeButton").disabled = !passcodeReady;
  if (el("unlockBiometricButton")) el("unlockBiometricButton").disabled = !biometricReady || !canUseWebAuthn();
  if (el("registerBiometricButton")) el("registerBiometricButton").disabled = !canUseWebAuthn();
}

function getPrivacyConfig() {
  return { timeoutSeconds: DEFAULT_PRIVACY_TIMEOUT_SECONDS };
}

function savePrivacyTimeout(timeoutSeconds) {
  const normalized = 0;
  localStorage.setItem(PRIVACY_CONFIG_KEY, JSON.stringify({ timeoutSeconds: normalized, updatedAt: new Date().toISOString() }));
  updatePrivacyUi();
  resetLockTimer();
}

function updatePrivacyUi() {
  const config = getPrivacyConfig();
  const select = el("privacyTimeoutSelect");
  if (select && select.value !== String(config.timeoutSeconds)) select.value = String(config.timeoutSeconds);
  if (select) {
    select.disabled = true;
    select.title = "자동 보안모드는 사용하지 않습니다. 필요할 때 수동 보안모드 또는 잠금을 사용하세요.";
  }
  const button = el("privacyNowButton");
  if (button) button.textContent = isPrivacyBlind ? "보안중" : "보안모드";
}

function formatPrivacyTimeout(seconds) {
  if (seconds < 60) return `${seconds}초`;
  return `${Math.round(seconds / 60)}분`;
}

function getLockConfig() {
  try {
    return JSON.parse(localStorage.getItem(LOCK_CONFIG_KEY) || "null");
  } catch {
    return null;
  }
}

function getBiometricCredential() {
  try {
    return JSON.parse(localStorage.getItem(BIOMETRIC_KEY) || "null");
  } catch {
    return null;
  }
}

async function saveLockPasscode() {
  const passcode = el("newPasscode").value.trim();
  if (passcode.length < 4) {
    el("lockMessage").textContent = "비밀번호는 4자리 이상으로 설정하세요.";
    return;
  }
  const salt = randomBase64Url(16);
  const passcodeHash = await digestPasscode(passcode, salt);
  localStorage.setItem(LOCK_CONFIG_KEY, JSON.stringify({ salt, passcodeHash, updatedAt: new Date().toISOString() }));
  el("newPasscode").value = "";
  el("lockMessage").textContent = "비밀번호가 저장되었습니다. 필요할 때 잠금 버튼으로 완전 잠금을 사용할 수 있습니다.";
  updateLockUi();
  resetLockTimer();
}

async function unlockWithPasscode() {
  const config = getLockConfig();
  if (!config?.passcodeHash) return;
  const passcode = el("lockPasscode").value.trim();
  const hash = await digestPasscode(passcode, config.salt);
  if (hash !== config.passcodeHash) {
    el("lockMessage").textContent = "비밀번호가 맞지 않습니다.";
    return;
  }
  unlockPlanner("비밀번호로 잠금 해제됨");
}

async function registerBiometric() {
  if (!canUseWebAuthn()) {
    el("lockMessage").textContent = "이 브라우저에서는 생체인증을 사용할 수 없습니다. HTTPS 또는 localhost에서 지원됩니다.";
    return;
  }
  try {
    const credential = await navigator.credentials.create({
      publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        rp: { name: "Beyond Work" },
        user: {
          id: textToBytes(installationId).slice(0, 64),
          name: "Beyond Work 사용자",
          displayName: "Beyond Work",
        },
        pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required" },
        timeout: 60000,
        attestation: "none",
      },
    });
    localStorage.setItem(BIOMETRIC_KEY, JSON.stringify({ id: bufferToBase64Url(credential.rawId), updatedAt: new Date().toISOString() }));
    el("lockMessage").textContent = "생체인증이 등록되었습니다.";
    updateLockUi();
    resetLockTimer();
  } catch {
    el("lockMessage").textContent = "생체인증 등록이 취소되었거나 실패했습니다.";
  }
}

async function unlockWithBiometric() {
  const stored = getBiometricCredential();
  if (!stored?.id || !canUseWebAuthn()) return;
  try {
    await navigator.credentials.get({
      publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        allowCredentials: [{ type: "public-key", id: base64UrlToBuffer(stored.id) }],
        userVerification: "required",
        timeout: 60000,
      },
    });
    unlockPlanner("생체인증으로 잠금 해제됨");
  } catch {
    el("lockMessage").textContent = "생체인증이 취소되었거나 실패했습니다.";
  }
}

function clearSecuritySettings() {
  if (!confirm("비밀번호와 생체인증 설정을 해제할까요?")) return;
  localStorage.removeItem(LOCK_CONFIG_KEY);
  localStorage.removeItem(BIOMETRIC_KEY);
  el("lockMessage").textContent = "보안 설정이 해제되었습니다.";
  updateLockUi();
  unlockPlanner("보안 설정 해제됨");
}

function canUseWebAuthn() {
  return Boolean(window.isSecureContext && window.PublicKeyCredential && navigator.credentials && crypto?.subtle);
}

async function digestPasscode(passcode, salt) {
  const bytes = textToBytes(`${salt}:${passcode}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return bufferToBase64Url(digest);
}

function textToBytes(value) {
  return new TextEncoder().encode(value);
}

function randomBase64Url(length) {
  return bufferToBase64Url(crypto.getRandomValues(new Uint8Array(length)));
}

function bufferToBase64Url(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBuffer(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function shiftDay(delta) {
  closeDailyCalendar();
  const next = new Date(selectedDate);
  next.setDate(next.getDate() + delta);
  displayDailyDate(next);
}

function toggleDailyCalendar() {
  if (isPlannerCalendarOpen("daily")) {
    closePlannerCalendar(true);
    return;
  }
  openPlannerCalendar("daily", parseDate(iso(selectedDate)));
}

function closeDailyCalendar(restoreFocus = false) {
  const popover = el("dailyCalendarPopover");
  if (isPlannerCalendarOpen("daily")) {
    closePlannerCalendar(restoreFocus);
    return;
  }
  if (!popover || popover.hidden) return;
  closeDailyCalendarPicker();
  popover.hidden = true;
  el("dailyCalendarToggle")?.setAttribute("aria-expanded", "false");
  if (restoreFocus) el("dailyCalendarToggle")?.focus();
}

function shiftDailyCalendarMonth(delta) {
  if (isPlannerCalendarOpen("daily")) {
    shiftPlannerCalendarMonth(delta);
    return;
  }
  const next = new Date(dailyCalendarMonth.getFullYear(), dailyCalendarMonth.getMonth() + delta, 1);
  dailyCalendarMonth = next;
  renderDailyCalendar();
}

function shiftDailyCalendarYear(delta) {
  if (isPlannerCalendarOpen("daily")) {
    shiftPlannerCalendarYear(delta);
    return;
  }
  const next = new Date(dailyCalendarMonth.getFullYear() + delta, dailyCalendarMonth.getMonth(), 1);
  dailyCalendarMonth = next;
  renderDailyCalendar();
}

function toggleDailyCalendarPicker() {
  dailyCalendarPickerOpen = !dailyCalendarPickerOpen;
  renderDailyCalendar();
}

function closeDailyCalendarPicker() {
  dailyCalendarPickerOpen = false;
  const picker = el("dailyCalendarPicker");
  const title = el("dailyCalendarMonthTitle");
  if (picker) picker.hidden = true;
  title?.setAttribute("aria-expanded", "false");
}

function isDailyCalendarOpen() {
  const popover = el("dailyCalendarPopover");
  return isPlannerCalendarOpen("daily") || Boolean(popover && !popover.hidden);
}

function selectDailyCalendarDate(date) {
  closeDailyCalendar();
  const delta = daysBetween(selectedDate, date);
  if (!delta) {
    renderAll();
    return;
  }
  displayDailyDate(date);
}

function openDailyPageForDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return;
  closeDailyCalendar();
  closeWeekCalendar();
  closeMonthPicker();
  selectedDate = new Date(date);
  showView("day");
  renderAll();
}

function toggleWeekCalendar() {
  if (isPlannerCalendarOpen("week")) {
    closePlannerCalendar(true);
    return;
  }
  openPlannerCalendar("week", parseDate(iso(selectedDate)));
}

function closeWeekCalendar(restoreFocus = false) {
  const popover = el("weekCalendarPopover");
  if (isPlannerCalendarOpen("week")) {
    closePlannerCalendar(restoreFocus);
    return;
  }
  if (!popover || popover.hidden) return;
  popover.hidden = true;
  el("weekCalendarToggle")?.setAttribute("aria-expanded", "false");
  if (restoreFocus) el("weekCalendarToggle")?.focus();
}

function shiftWeekCalendarMonth(delta) {
  if (isPlannerCalendarOpen("week")) {
    shiftPlannerCalendarMonth(delta);
    return;
  }
  const next = new Date(weekCalendarMonth.getFullYear(), weekCalendarMonth.getMonth() + delta, 1);
  weekCalendarMonth = next;
  renderWeekCalendar();
}

function shiftWeekCalendarYear(delta) {
  if (isPlannerCalendarOpen("week")) {
    shiftPlannerCalendarYear(delta);
    return;
  }
  const next = new Date(weekCalendarMonth.getFullYear() + delta, weekCalendarMonth.getMonth(), 1);
  weekCalendarMonth = next;
  renderWeekCalendar();
}

function isWeekCalendarOpen() {
  const popover = el("weekCalendarPopover");
  return isPlannerCalendarOpen("week") || Boolean(popover && !popover.hidden);
}

function selectWeekCalendarDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return;
  selectedDate = new Date(date);
  closeWeekCalendar();
  showView("week");
  renderAll();
}

function ensurePlannerCalendarSheet() {
  let backdrop = el("plannerCalendarBackdrop");
  let sheet = el("plannerCalendarSheet");
  if (backdrop && sheet) return { backdrop, sheet };

  backdrop = document.createElement("div");
  backdrop.id = "plannerCalendarBackdrop";
  backdrop.className = "planner-calendar-backdrop";
  backdrop.hidden = true;

  sheet = document.createElement("section");
  sheet.id = "plannerCalendarSheet";
  sheet.className = "planner-calendar-sheet";
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  sheet.setAttribute("aria-label", "날짜 선택");
  sheet.hidden = true;
  sheet.innerHTML = `
    <div class="calendar-grabber" aria-hidden="true"></div>
    <div class="calendar-topline">
      <div>
        <strong id="plannerCalendarHeading">날짜 선택</strong>
        <span id="plannerCalendarSelectedLabel"></span>
      </div>
      <button type="button" id="plannerCalendarClose">닫기</button>
    </div>
    <div class="calendar-header">
      <button type="button" id="plannerCalendarPrevYear" class="calendar-year-step" aria-label="이전 연도">«</button>
      <button type="button" id="plannerCalendarPrevMonth" aria-label="이전 달">‹</button>
      <div class="calendar-year-control" id="plannerCalendarYearControl">
        <button type="button" id="plannerCalendarMonthTitle" aria-expanded="false">2026년</button>
        <div class="calendar-year-wheel" id="plannerCalendarYearGrid" role="listbox" aria-label="연도 선택" hidden></div>
      </div>
      <button type="button" id="plannerCalendarNextMonth" aria-label="다음 달">›</button>
      <button type="button" id="plannerCalendarNextYear" class="calendar-year-step" aria-label="다음 연도">»</button>
    </div>
    <div class="calendar-month-grid" id="plannerCalendarMonthGrid" aria-label="월 선택"></div>
    <div class="calendar-weekdays" id="plannerCalendarWeekdays" aria-hidden="true"></div>
    <div class="calendar-day-grid" id="plannerCalendarDayGrid" role="grid" aria-label="날짜"></div>
    <div class="calendar-footer">
      <button type="button" id="plannerCalendarToday">오늘로 이동</button>
    </div>
  `;
  document.body.append(backdrop, sheet);

  backdrop.onclick = () => closePlannerCalendar();
  sheet.querySelector("#plannerCalendarClose").onclick = () => closePlannerCalendar(true);
  sheet.querySelector("#plannerCalendarPrevYear").onclick = () => shiftPlannerCalendarYear(-1);
  sheet.querySelector("#plannerCalendarNextYear").onclick = () => shiftPlannerCalendarYear(1);
  sheet.querySelector("#plannerCalendarPrevMonth").onclick = () => shiftPlannerCalendarMonth(-1);
  sheet.querySelector("#plannerCalendarNextMonth").onclick = () => shiftPlannerCalendarMonth(1);
  sheet.querySelector("#plannerCalendarMonthTitle").onclick = () => {
    plannerCalendarYearOpen = !plannerCalendarYearOpen;
    renderPlannerCalendarSheet();
  };
  sheet.querySelector("#plannerCalendarToday").onclick = () => selectPlannerCalendarDate(todayInPlanner());
  bindPlannerCalendarSwipe(sheet);
  return { backdrop, sheet };
}

function isPlannerCalendarOpen(mode = "") {
  const sheet = el("plannerCalendarSheet");
  return Boolean(sheet && !sheet.hidden && (!mode || plannerCalendarMode === mode));
}

function openPlannerCalendar(mode, viewDate = selectedDate) {
  const { backdrop, sheet } = ensurePlannerCalendarSheet();
  closeDailyCalendarPicker();
  closePostponeDatePicker();
  plannerCalendarMode = mode;
  plannerCalendarTriggerId = mode === "week" ? "weekCalendarToggle" : "dailyCalendarToggle";
  plannerCalendarYearOpen = false;
  plannerCalendarViewDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
  sheet.hidden = false;
  backdrop.hidden = false;
  sheet.setAttribute("aria-label", mode === "week" ? "주간 날짜 선택" : "일간 날짜 선택");
  el(plannerCalendarTriggerId)?.setAttribute("aria-expanded", "true");
  renderPlannerCalendarSheet();
  window.requestAnimationFrame(() => {
    sheet.classList.add("is-open");
    backdrop.classList.add("is-open");
  });
}

function closePlannerCalendar(restoreFocus = false) {
  const sheet = el("plannerCalendarSheet");
  const backdrop = el("plannerCalendarBackdrop");
  if (!sheet || sheet.hidden) return;
  const triggerId = plannerCalendarTriggerId;
  sheet.classList.remove("is-open");
  backdrop?.classList.remove("is-open");
  el(triggerId)?.setAttribute("aria-expanded", "false");
  window.setTimeout(() => {
    sheet.hidden = true;
    if (backdrop) backdrop.hidden = true;
    plannerCalendarMode = "";
    plannerCalendarTriggerId = "";
    plannerCalendarYearOpen = false;
    if (restoreFocus && triggerId) el(triggerId)?.focus();
  }, 170);
}

function shiftPlannerCalendarMonth(delta) {
  plannerCalendarViewDate = new Date(
    plannerCalendarViewDate.getFullYear(),
    plannerCalendarViewDate.getMonth() + delta,
    1,
  );
  plannerCalendarYearOpen = false;
  renderPlannerCalendarSheet();
}

function shiftPlannerCalendarYear(delta) {
  plannerCalendarViewDate = new Date(
    plannerCalendarViewDate.getFullYear() + delta,
    plannerCalendarViewDate.getMonth(),
    1,
  );
  renderPlannerCalendarSheet();
}

function renderPlannerCalendarSheet() {
  const sheet = el("plannerCalendarSheet");
  if (!sheet || sheet.hidden) return;
  const heading = sheet.querySelector("#plannerCalendarHeading");
  const selectedLabel = sheet.querySelector("#plannerCalendarSelectedLabel");
  const monthTitle = sheet.querySelector("#plannerCalendarMonthTitle");
  const yearControl = sheet.querySelector("#plannerCalendarYearControl");
  const yearGrid = sheet.querySelector("#plannerCalendarYearGrid");
  const monthGrid = sheet.querySelector("#plannerCalendarMonthGrid");
  const weekdayGrid = sheet.querySelector("#plannerCalendarWeekdays");
  const dayGrid = sheet.querySelector("#plannerCalendarDayGrid");
  const todayButton = sheet.querySelector("#plannerCalendarToday");
  const year = plannerCalendarViewDate.getFullYear();
  const month = plannerCalendarViewDate.getMonth();
  const monthStart = new Date(year, month, 1);
  const gridStart = new Date(monthStart);
  gridStart.setDate(monthStart.getDate() - monthStart.getDay());
  const selectedKey = iso(selectedDate);
  const todayKey = iso(todayInPlanner());
  const selectedWeekStart = startOfWeek(selectedDate);
  const selectedWeekEnd = new Date(selectedWeekStart);
  selectedWeekEnd.setDate(selectedWeekStart.getDate() + 6);

  heading.textContent = plannerCalendarMode === "week" ? "주간 선택" : "날짜 선택";
  selectedLabel.textContent = plannerCalendarMode === "week"
    ? `현재 주간 ${formatShortDate(selectedWeekStart)} ~ ${formatShortDate(selectedWeekEnd)}`
    : formatDate(selectedDate);
  monthTitle.textContent = `${year}년`;
  monthTitle.setAttribute("aria-expanded", String(plannerCalendarYearOpen));
  yearControl.classList.toggle("is-wheel-open", plannerCalendarYearOpen);
  yearGrid.hidden = !plannerCalendarYearOpen;
  todayButton.textContent = "오늘로 이동";

  monthGrid.innerHTML = Array.from({ length: 12 }, (_, index) => `
    <button type="button" class="${index === month ? "is-selected" : ""}" data-planner-calendar-month="${index}">
      ${index + 1}월
    </button>
  `).join("");
  monthGrid.querySelectorAll("[data-planner-calendar-month]").forEach((button) => {
    button.onclick = () => {
      plannerCalendarViewDate = new Date(year, Number(button.dataset.plannerCalendarMonth), 1);
      plannerCalendarYearOpen = false;
      renderPlannerCalendarSheet();
    };
  });

  yearGrid.innerHTML = Array.from({ length: 21 }, (_, index) => {
    const value = year - 10 + index;
    return `<button type="button" role="option" aria-selected="${value === year}" class="${value === year ? "is-selected" : ""}" data-planner-calendar-year="${value}">${value}</button>`;
  }).join("");
  yearGrid.querySelectorAll("[data-planner-calendar-year]").forEach((button) => {
    button.onclick = () => {
      plannerCalendarViewDate = new Date(Number(button.dataset.plannerCalendarYear), month, 1);
      plannerCalendarYearOpen = false;
      renderPlannerCalendarSheet();
    };
  });
  if (plannerCalendarYearOpen) {
    window.requestAnimationFrame(() => yearGrid.querySelector(".is-selected")?.scrollIntoView({ block: "center" }));
  }

  weekdayGrid.innerHTML = getWeekdayLabels()
    .map((weekday, index) => `<span class="${index === 0 ? "is-sunday" : ""} ${index === 6 ? "is-saturday" : ""}">${escapeHtml(weekday)}</span>`)
    .join("");
  dayGrid.innerHTML = "";
  for (let index = 0; index < 42; index += 1) {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + index);
    const key = iso(date);
    const hasPlans = Boolean(state.days[key] && dayHasContent(state.days[key]));
    const annotation = getCalendarAnnotation(date);
    const isSelectedWeek = plannerCalendarMode === "week" && date >= selectedWeekStart && date <= selectedWeekEnd;
    const button = document.createElement("button");
    button.type = "button";
    button.className = [
      date.getMonth() !== month ? "is-outside" : "",
      key === selectedKey ? "is-selected" : "",
      key === todayKey ? "is-today" : "",
      isSelectedWeek ? "is-selected-week" : "",
      hasPlans ? "has-plans" : "",
      annotation.hasHoliday ? "has-holiday" : "",
      annotation.lunarLabel ? "has-lunar" : "",
    ].filter(Boolean).join(" ");
    button.setAttribute("role", "gridcell");
    button.setAttribute("aria-selected", String(plannerCalendarMode === "week" ? isSelectedWeek : key === selectedKey));
    button.setAttribute("aria-label", calendarAriaLabel(date, annotation.events, annotation.lunarLabel, hasPlans));
    button.innerHTML = `
      <span class="daily-calendar-date-number">${date.getDate()}</span>
      ${renderCalendarAnnotationMarkup(annotation.events, annotation.lunarLabel, { compact: true })}
      ${hasPlans ? '<i aria-hidden="true"></i>' : ""}
    `;
    button.onclick = () => selectPlannerCalendarDate(date);
    dayGrid.appendChild(button);
  }
}

function selectPlannerCalendarDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return;
  const mode = plannerCalendarMode;
  closePlannerCalendar();
  if (mode === "week") {
    selectedDate = new Date(date);
    showView("week");
    renderAll();
    return;
  }
  selectDailyCalendarDate(new Date(date));
}

function bindPlannerCalendarSwipe(sheet) {
  let startX = 0;
  let startY = 0;
  sheet.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) return;
    startX = event.clientX;
    startY = event.clientY;
  }, { passive: true });
  sheet.addEventListener("pointerup", (event) => {
    if (!startX) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    startX = 0;
    startY = 0;
    if (Math.abs(dx) < 54 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    event.preventDefault();
    shiftPlannerCalendarMonth(dx < 0 ? 1 : -1);
  });
}

function shiftWeek(delta) {
  closeWeekCalendar();
  const next = new Date(selectedDate);
  next.setDate(next.getDate() + delta * 7);
  selectedDate = next;
  renderAll();
}

function shiftMonth(delta) {
  closeMonthPicker();
  selectedDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + delta, 1);
  renderAll();
}

function toggleMonthPicker() {
  const popover = el("monthPickerPopover");
  if (!popover) return;
  if (!popover.hidden) {
    closeMonthPicker(true);
    return;
  }
  renderMonthPicker();
  popover.hidden = false;
  el("monthPickerToggle")?.setAttribute("aria-expanded", "true");
}

function closeMonthPicker(restoreFocus = false) {
  const popover = el("monthPickerPopover");
  if (!popover || popover.hidden) return;
  popover.hidden = true;
  el("monthPickerToggle")?.setAttribute("aria-expanded", "false");
  if (restoreFocus) el("monthPickerToggle")?.focus();
}

function renderMonthPicker() {
  const grid = el("monthPickerGrid");
  if (!grid) return;
  const currentYear = selectedDate.getFullYear();
  const currentMonth = selectedDate.getMonth();
  grid.innerHTML = `
    <div class="month-picker-year-row">
      <button type="button" data-month-year-delta="-1" aria-label="이전 연도">‹</button>
      <strong>${currentYear}</strong>
      <button type="button" data-month-year-delta="1" aria-label="다음 연도">›</button>
    </div>
    <div class="month-picker-months">
      ${monthNames.map((name, index) => `
        <button type="button" data-month-index="${index}" class="${index === currentMonth ? "is-active" : ""}">
          ${name}
        </button>
      `).join("")}
    </div>
  `;
  grid.querySelectorAll("[data-month-year-delta]").forEach((button) => {
    button.onclick = () => shiftMonthYear(Number(button.dataset.monthYearDelta));
  });
  grid.querySelectorAll("[data-month-index]").forEach((button) => {
    button.onclick = () => selectMonth(Number(button.dataset.monthIndex));
  });
}

function moveToYear(year) {
  const month = selectedDate.getMonth();
  const lastDay = new Date(year, month + 1, 0).getDate();
  selectedDate = new Date(year, month, Math.min(selectedDate.getDate(), lastDay));
  renderAll();
}

function shiftMonthYear(delta) {
  if (!Number.isInteger(delta) || !delta) return;
  moveToYear(selectedDate.getFullYear() + delta);
  renderMonthPicker();
}

function selectMonth(monthIndex) {
  if (!Number.isInteger(monthIndex) || monthIndex < 0 || monthIndex > 11) return;
  const current = selectedDate.getMonth();
  if (monthIndex === current) {
    closeMonthPicker(true);
    return;
  }
  shiftMonth(monthIndex - current);
}

function setupMonthDateSwipe() {
  const zones = [el("monthSwipeZone"), el("monthCalendar")].filter(Boolean);
  zones.forEach((zone) => {
    let startX = 0;
    let startY = 0;
    zone.addEventListener("pointerdown", (event) => {
      startX = event.clientX;
      startY = event.clientY;
    }, { passive: true });
    zone.addEventListener("pointerup", (event) => {
      if (!startX) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      startX = 0;
      startY = 0;
      if (Math.abs(dx) < 54 || Math.abs(dx) < Math.abs(dy) * 1.18) return;
      event.preventDefault();
      monthCalendarSwipeSuppressClick = true;
      shiftMonth(dx < 0 ? 1 : -1);
      window.setTimeout(() => {
        monthCalendarSwipeSuppressClick = false;
      }, 260);
    });
  });
}


function getCalendarAnnotation(date) {
  const key = iso(date);
  const events = getCalendarEvents(key);
  const lunarLabel = getLunarDecadeLabel(date);
  const hasHoliday = events.some((event) => event.type === "holiday" || event.type === "national");
  return { key, events, lunarLabel, hasHoliday };
}

function renderCalendarAnnotationMarkup(events, lunarLabel, options = {}) {
  const limit = options.compact ? 1 : events.length;
  const visibleEvents = events.slice(0, limit);
  if (options.compact) {
    return [
      ...visibleEvents.map((event) => `<small class="calendar-event event-${event.type}">${escapeHtml(event.label)}</small>`),
      lunarLabel ? `<em class="lunar-mark">음 ${escapeHtml(lunarLabel)}</em>` : "",
    ].join("");
  }
  return [
    lunarLabel ? `<em class="lunar-mark">음 ${escapeHtml(lunarLabel)}</em>` : "",
    ...visibleEvents.map((event) => `<small class="calendar-event event-${event.type}">${escapeHtml(event.label)}</small>`),
  ].join("");
}

function calendarAriaLabel(date, events, lunarLabel, hasPlans = false) {
  return [
    formatDate(date),
    ...events.map((event) => event.label),
    lunarLabel ? `음력 ${lunarLabel}` : "",
    hasPlans ? "기록 있음" : "",
  ].filter(Boolean).join(", ");
}

function renderDailyCalendar() {
  const grid = el("dailyCalendarGrid");
  if (!grid) return;
  const year = dailyCalendarMonth.getFullYear();
  const month = dailyCalendarMonth.getMonth();
  const monthStart = new Date(year, month, 1);
  const gridStart = new Date(monthStart);
  gridStart.setDate(monthStart.getDate() - monthStart.getDay());
  const todayKey = iso(todayInPlanner());
  const selectedKey = iso(selectedDate);

  const titleButton = el("dailyCalendarMonthTitle");
  if (titleButton) {
    titleButton.textContent = formatYearMonth(new Date(year, month, 1));
    titleButton.setAttribute("aria-expanded", String(dailyCalendarPickerOpen));
  }
  el("dailyCalendarPrevMonth").disabled = false;
  el("dailyCalendarNextMonth").disabled = false;
  renderDailyCalendarPicker(year, month);
  grid.innerHTML = "";

  getWeekdayLabels().forEach((weekday, index) => {
    const label = document.createElement("span");
    label.className = `daily-calendar-weekday ${index === 0 ? "is-sunday" : ""} ${index === 6 ? "is-saturday" : ""}`;
    label.textContent = weekday;
    label.setAttribute("aria-hidden", "true");
    grid.appendChild(label);
  });

  for (let index = 0; index < 42; index += 1) {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + index);
    const key = iso(date);
    const button = document.createElement("button");
    const hasPlans = Boolean(state.days[key] && dayHasContent(state.days[key]));
    const annotation = getCalendarAnnotation(date);
    button.type = "button";
    button.className = [
      "daily-calendar-day",
      date.getMonth() !== month ? "is-outside" : "",
      key === selectedKey ? "is-selected" : "",
      key === todayKey ? "is-today" : "",
      hasPlans ? "has-plans" : "",
      annotation.hasHoliday ? "has-holiday" : "",
      annotation.lunarLabel ? "has-lunar" : "",
    ].filter(Boolean).join(" ");
    button.disabled = false;
    button.setAttribute("role", "gridcell");
    button.setAttribute("aria-label", calendarAriaLabel(date, annotation.events, annotation.lunarLabel, hasPlans));
    button.setAttribute("aria-selected", String(key === selectedKey));
    button.innerHTML = `
      <span class="daily-calendar-date-number">${date.getDate()}</span>
      ${renderCalendarAnnotationMarkup(annotation.events, annotation.lunarLabel, { compact: true })}
      ${hasPlans ? '<i aria-hidden="true"></i>' : ""}
    `;
    button.onclick = () => {
      if (dailyCalendarSwipeSuppressClick) return;
      selectDailyCalendarDate(date);
    };
    grid.appendChild(button);
  }
}

function renderDailyCalendarPicker(year, month) {
  const picker = el("dailyCalendarPicker");
  const monthGrid = el("dailyCalendarMonthGrid");
  const yearWheel = el("dailyCalendarYearWheel");
  if (!picker || !monthGrid || !yearWheel) return;
  picker.hidden = !dailyCalendarPickerOpen;
  yearWheel.hidden = !dailyCalendarPickerOpen;
  if (!dailyCalendarPickerOpen) {
    monthGrid.innerHTML = "";
    yearWheel.innerHTML = "";
    return;
  }
  monthGrid.innerHTML = "";
  Array.from({ length: 12 }, (_, index) => index).forEach((monthIndex) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = monthIndex === month ? "is-active" : "";
    button.textContent = `${monthIndex + 1}월`;
    button.onclick = () => {
      dailyCalendarMonth = new Date(year, monthIndex, 1);
      dailyCalendarPickerOpen = false;
      renderDailyCalendar();
    };
    monthGrid.appendChild(button);
  });

  yearWheel.innerHTML = "";
  for (let nextYear = year - 6; nextYear <= year + 6; nextYear += 1) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = nextYear === year ? "is-active" : "";
    button.textContent = String(nextYear);
    button.onclick = () => {
      dailyCalendarMonth = new Date(nextYear, month, 1);
      dailyCalendarPickerOpen = false;
      renderDailyCalendar();
    };
    yearWheel.appendChild(button);
  }
  window.requestAnimationFrame(() => {
    yearWheel.querySelector(".is-active")?.scrollIntoView({ block: "center", inline: "nearest" });
  });
}

function renderWeekCalendar() {
  const grid = el("weekCalendarGrid");
  if (!grid) return;
  const year = weekCalendarMonth.getFullYear();
  const month = weekCalendarMonth.getMonth();
  const monthStart = new Date(year, month, 1);
  const gridStart = new Date(monthStart);
  gridStart.setDate(monthStart.getDate() - monthStart.getDay());
  const todayKey = iso(todayInPlanner());
  const weekStart = startOfWeek(selectedDate);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);

  el("weekCalendarMonthTitle").textContent = formatYearMonth(new Date(year, month, 1));
  el("weekCalendarPrevMonth").disabled = false;
  el("weekCalendarNextMonth").disabled = false;
  grid.innerHTML = "";

  getWeekdayLabels().forEach((weekday, index) => {
    const label = document.createElement("span");
    label.className = `daily-calendar-weekday ${index === 0 ? "is-sunday" : ""} ${index === 6 ? "is-saturday" : ""}`;
    label.textContent = weekday;
    label.setAttribute("aria-hidden", "true");
    grid.appendChild(label);
  });

  for (let index = 0; index < 42; index += 1) {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + index);
    const key = iso(date);
    const hasPlans = Boolean(state.days[key] && dayHasContent(state.days[key]));
    const annotation = getCalendarAnnotation(date);
    const isSelectedWeek = date >= weekStart && date <= weekEnd;
    const button = document.createElement("button");
    button.type = "button";
    button.className = [
      "daily-calendar-day",
      "week-calendar-day",
      date.getMonth() !== month ? "is-outside" : "",
      isSelectedWeek ? "is-selected-week" : "",
      key === iso(selectedDate) ? "is-selected" : "",
      key === todayKey ? "is-today" : "",
      hasPlans ? "has-plans" : "",
      annotation.hasHoliday ? "has-holiday" : "",
      annotation.lunarLabel ? "has-lunar" : "",
    ].filter(Boolean).join(" ");
    button.disabled = false;
    button.setAttribute("role", "gridcell");
    button.setAttribute("aria-label", `${calendarAriaLabel(date, annotation.events, annotation.lunarLabel, hasPlans)}, 이 주간 선택`);
    button.setAttribute("aria-selected", String(isSelectedWeek));
    button.innerHTML = `
      <span class="daily-calendar-date-number">${date.getDate()}</span>
      ${renderCalendarAnnotationMarkup(annotation.events, annotation.lunarLabel, { compact: true })}
      ${hasPlans ? '<i aria-hidden="true"></i>' : ""}
    `;
    button.onclick = () => {
      if (weekCalendarSwipeSuppressClick) return;
      selectWeekCalendarDate(date);
    };
    grid.appendChild(button);
  }
}

function closePostponeDatePicker() {
  if (!activePostponeCalendar) return;
  const anchor = activePostponeCalendar.anchor;
  activePostponeCalendar.cleanup?.();
  activePostponeCalendar.node?.remove();
  activePostponeCalendar = null;
  anchor?.setAttribute("aria-expanded", "false");
  if (anchor?.isConnected) anchor.focus({ preventScroll: true });
}

function openPostponeDatePicker(anchor, initialValue, onSelect) {
  openSundayDatePicker(anchor, initialValue, onSelect, { label: "연기 날짜 선택" });
}

function bindPostponeDateControl(button, openPicker, options = {}) {
  if (!button || typeof openPicker !== "function") return;
  const statusCell = button.closest(".task-status-cell");
  const open = (event) => {
    event?.preventDefault?.();
    event?.stopPropagation?.();
    if (isPostponePickerGuarded(options.task)) return;
    markPlannerInputEditing(1600);
    openPicker();
  };
  button.addEventListener("pointerdown", (event) => {
    event.stopPropagation();
    markPlannerInputEditing(1600);
  });
  button.addEventListener("click", open);
  if (statusCell) {
    statusCell.addEventListener("pointerdown", (event) => {
      if (event.target === button) return;
      event.stopPropagation();
      markPlannerInputEditing(1600);
    });
    statusCell.addEventListener("click", (event) => {
      if (event.target === button) return;
      open(event);
    });
  }
}

function positionSundayDatePicker(popover, anchor) {
  if (!popover || !anchor) return;
  const viewport = window.visualViewport;
  const viewportWidth = viewport?.width || document.documentElement.clientWidth || window.innerWidth;
  const viewportHeight = viewport?.height || document.documentElement.clientHeight || window.innerHeight;
  const viewportLeft = viewport?.offsetLeft || 0;
  const viewportTop = viewport?.offsetTop || 0;
  const margin = viewportWidth <= 640 ? 8 : 12;
  const gap = viewportWidth <= 640 ? 6 : 8;
  const maxWidth = Math.max(220, viewportWidth - margin * 2);
  const desiredWidth = Math.min(viewportWidth <= 640 ? 340 : 360, maxWidth);
  const anchorRect = anchor.getBoundingClientRect();

  popover.style.setProperty("position", "fixed", "important");
  popover.style.setProperty("width", `${desiredWidth}px`, "important");
  popover.style.setProperty("max-width", `${maxWidth}px`, "important");
  popover.style.setProperty("max-height", `${Math.max(260, viewportHeight - margin * 2)}px`, "important");
  popover.style.setProperty("right", "auto", "important");
  popover.style.setProperty("bottom", "auto", "important");
  popover.style.setProperty("overflow-y", "auto", "important");

  const measuredHeight = Math.min(popover.getBoundingClientRect().height || 360, viewportHeight - margin * 2);
  const minLeft = viewportLeft + margin;
  const maxLeft = viewportLeft + viewportWidth - desiredWidth - margin;
  const left = clampNumber(anchorRect.left + anchorRect.width / 2 - desiredWidth / 2, minLeft, maxLeft, minLeft);
  const belowTop = anchorRect.bottom + gap;
  const aboveTop = anchorRect.top - measuredHeight - gap;
  const canOpenBelow = belowTop + measuredHeight <= viewportTop + viewportHeight - margin;
  let top = canOpenBelow ? belowTop : aboveTop;

  top = clampNumber(
    top,
    viewportTop + margin,
    Math.max(viewportTop + margin, viewportTop + viewportHeight - measuredHeight - margin),
    viewportTop + margin
  );

  popover.classList.toggle("is-above-anchor", !canOpenBelow);
  popover.style.setProperty("left", `${left}px`, "important");
  popover.style.setProperty("top", `${top}px`, "important");
}

function openSundayDatePicker(anchor, initialValue, onSelect, options = {}) {
  if (!anchor) return;
  closePostponeDatePicker();
  const parsed = parseDate(initialValue);
  const initialDate = Number.isNaN(parsed.getTime()) ? new Date(selectedDate) : parsed;
  let pickerMonth = new Date(initialDate.getFullYear(), initialDate.getMonth(), 1);
  const popover = document.createElement("section");
  popover.className = "daily-calendar-popover sunday-date-popover";
  popover.setAttribute("role", "dialog");
  popover.setAttribute("aria-label", options.label || "날짜 선택");
  anchor.setAttribute("aria-expanded", "true");
  document.body.appendChild(popover);

  const render = () => {
    const year = pickerMonth.getFullYear();
    const month = pickerMonth.getMonth();
    const monthStart = new Date(year, month, 1);
    const gridStart = new Date(monthStart);
    gridStart.setDate(monthStart.getDate() - monthStart.getDay());
    const todayKey = iso(todayInPlanner());
	    const selectedKey = iso(initialDate);
	    popover.innerHTML = `
	      <div class="daily-calendar-toolbar">
	        <button class="daily-calendar-nav daily-calendar-year-nav" data-postpone-prev-year type="button" aria-label="이전 연도">«</button>
	        <button class="daily-calendar-nav" data-postpone-prev type="button" aria-label="이전 달">‹</button>
	        <strong>${escapeHtml(formatYearMonth(new Date(year, month, 1)))}</strong>
	        <button class="daily-calendar-nav" data-postpone-next type="button" aria-label="다음 달">›</button>
	        <button class="daily-calendar-nav daily-calendar-year-nav" data-postpone-next-year type="button" aria-label="다음 연도">»</button>
	        <button class="icon-close daily-calendar-close" data-postpone-close type="button" aria-label="달력 닫기">×</button>
	      </div>
	      <div class="daily-calendar-grid" role="grid" aria-label="연기 날짜"></div>
	    `;
    const grid = popover.querySelector(".daily-calendar-grid");
    getWeekdayLabels().forEach((weekday, index) => {
      const label = document.createElement("span");
      label.className = `daily-calendar-weekday ${index === 0 ? "is-sunday" : ""} ${index === 6 ? "is-saturday" : ""}`;
      label.textContent = weekday;
      label.setAttribute("aria-hidden", "true");
      grid.appendChild(label);
    });
    for (let index = 0; index < 42; index += 1) {
      const date = new Date(gridStart);
      date.setDate(gridStart.getDate() + index);
      const key = iso(date);
      const annotation = getCalendarAnnotation(date);
      const button = document.createElement("button");
      button.type = "button";
      button.className = [
        "daily-calendar-day",
        date.getMonth() !== month ? "is-outside" : "",
        key === selectedKey ? "is-selected" : "",
        key === todayKey ? "is-today" : "",
        annotation.hasHoliday ? "has-holiday" : "",
        annotation.lunarLabel ? "has-lunar" : "",
      ].filter(Boolean).join(" ");
      button.setAttribute("role", "gridcell");
      button.setAttribute("aria-label", calendarAriaLabel(date, annotation.events, annotation.lunarLabel, false));
      button.setAttribute("aria-selected", String(key === selectedKey));
      button.innerHTML = `
        <span class="daily-calendar-date-number">${date.getDate()}</span>
        ${renderCalendarAnnotationMarkup(annotation.events, annotation.lunarLabel, { compact: true })}
      `;
      button.onclick = () => {
        onSelect?.(key);
        closePostponeDatePicker();
      };
      grid.appendChild(button);
    }
	    popover.querySelector("[data-postpone-prev]").onclick = () => {
	      pickerMonth = new Date(pickerMonth.getFullYear(), pickerMonth.getMonth() - 1, 1);
	      render();
	    };
	    popover.querySelector("[data-postpone-next]").onclick = () => {
	      pickerMonth = new Date(pickerMonth.getFullYear(), pickerMonth.getMonth() + 1, 1);
	      render();
	    };
	    popover.querySelector("[data-postpone-prev-year]").onclick = () => {
	      pickerMonth = new Date(pickerMonth.getFullYear() - 1, pickerMonth.getMonth(), 1);
	      render();
	    };
	    popover.querySelector("[data-postpone-next-year]").onclick = () => {
	      pickerMonth = new Date(pickerMonth.getFullYear() + 1, pickerMonth.getMonth(), 1);
	      render();
	    };
    popover.querySelector("[data-postpone-close]").onclick = closePostponeDatePicker;
    requestAnimationFrame(() => position());
  };

  const position = () => {
    positionSundayDatePicker(popover, anchor);
  };
  render();
  position();
  const handleOutside = (event) => {
    if (popover.contains(event.target) || anchor.contains(event.target)) return;
    closePostponeDatePicker();
  };
  const handleKeydown = (event) => {
    if (event.key === "Escape") closePostponeDatePicker();
  };
  const handleResize = () => position();
  const handleScroll = () => position();
  setTimeout(() => document.addEventListener("pointerdown", handleOutside), 0);
  document.addEventListener("keydown", handleKeydown);
  window.addEventListener("resize", handleResize);
  window.addEventListener("scroll", handleScroll, true);
  window.visualViewport?.addEventListener("resize", handleResize);
  window.visualViewport?.addEventListener("scroll", handleScroll);
  activePostponeCalendar = {
    anchor,
    node: popover,
    cleanup: () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleKeydown);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleScroll, true);
      window.visualViewport?.removeEventListener("resize", handleResize);
      window.visualViewport?.removeEventListener("scroll", handleScroll);
    },
  };
  popover.querySelector(".daily-calendar-day.is-selected")?.focus({ preventScroll: true });
}

function setupGlobalSundayDatePicker() {
  const openForInput = (input, event) => {
    if (!input || input.disabled || input.readOnly) return false;
    event.preventDefault();
    event.stopPropagation();
    input.focus({ preventScroll: true });
    openSundayDatePicker(
      input,
      input.value || iso(selectedDate),
      (dateKey) => {
        input.value = dateKey;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      },
      { label: input.getAttribute("aria-label") || "날짜 선택" },
    );
    return true;
  };
  document.addEventListener("pointerdown", (event) => {
    const input = event.target.closest?.("input[type='date']");
    if (input) openForInput(input, event);
  }, { capture: true });
  document.addEventListener("keydown", (event) => {
    const input = event.target.closest?.("input[type='date']");
    if (!input || !["Enter", " ", "ArrowDown"].includes(event.key)) return;
    openForInput(input, event);
  }, { capture: true });
}

function setupDailyCalendarDismissal() {
  document.addEventListener("pointerdown", (event) => {
    const plannerSheet = el("plannerCalendarSheet");
    if (plannerSheet && !plannerSheet.hidden) {
      if (event.target.closest("#plannerCalendarSheet") || event.target.closest("#dailyCalendarToggle") || event.target.closest("#weekCalendarToggle")) return;
      closePlannerCalendar();
      return;
    }
    const popover = el("dailyCalendarPopover");
    if (!popover || popover.hidden) return;
    if (event.target.closest("#dailyCalendarPopover") || event.target.closest("#dailyCalendarToggle")) return;
    closeDailyCalendar();
  });
  document.addEventListener("pointerdown", (event) => {
    const popover = el("weekCalendarPopover");
    if (!popover || popover.hidden) return;
    if (event.target.closest("#weekCalendarPopover") || event.target.closest("#weekCalendarToggle")) return;
    closeWeekCalendar();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closePlannerCalendar(true);
      closeDailyCalendar(true);
      closeWeekCalendar(true);
      closeRepeatManager();
    }
  });
}

function displayDailyDate(nextDate) {
  selectedDate = nextDate;
  currentDayPanel = "main";
  daySwipeKey = "";
  if (!showCachedTodaySlice(nextDate)) renderActiveViewSections({ forceLists: true, dateShift: true });
  void hydrateTodaySlice(nextDate);
}

function fitTextByCssVariable(node, container, cssVariable, minSize, maxSize, padding = 0) {
  if (!node || !container) return;
  const styles = window.getComputedStyle(container);
  const availableWidth = Math.max(
    0,
    container.clientWidth
      - Number.parseFloat(styles.paddingLeft || "0")
      - Number.parseFloat(styles.paddingRight || "0")
      - padding
  );
  if (!availableWidth) return;

  node.style.setProperty(cssVariable, `${maxSize}px`);
  if (node.scrollWidth <= availableWidth) return;

  let low = minSize;
  let high = maxSize;
  for (let index = 0; index < 10; index += 1) {
    const middle = (low + high) / 2;
    node.style.setProperty(cssVariable, `${middle}px`);
    if (node.scrollWidth <= availableWidth) {
      low = middle;
    } else {
      high = middle;
    }
  }
  node.style.setProperty(cssVariable, `${Math.max(minSize, Math.floor(low * 10) / 10)}px`);
}

function fitDailyHeaderText() {
  const title = el("dayTitle");
  const dateButton = el("dailyCalendarToggle");
  const score = el("dailyCompletion");
  const scoreBox = score?.closest(".daily-score");
  const viewport = window.innerWidth || document.documentElement.clientWidth || 390;
  const compactPhone = viewport <= 390;
  const phone = viewport <= 640;
  const tablet = viewport <= 1180;

  fitTextByCssVariable(
    title,
    dateButton,
    "--daily-date-font",
    compactPhone ? 13 : phone ? 14 : 18,
    compactPhone ? 20 : phone ? 23 : tablet ? 30 : 36,
    2
  );
  fitTextByCssVariable(
    score,
    scoreBox,
    "--daily-score-font",
    compactPhone ? 12 : phone ? 14 : 18,
    compactPhone ? 26 : phone ? 28 : tablet ? 30 : 34,
    4
  );
}

function scheduleDailyHeaderFit() {
  window.cancelAnimationFrame(dailyHeaderFitFrame);
  dailyHeaderFitFrame = window.requestAnimationFrame(fitDailyHeaderText);
}

function renderDailyDateTitle() {
  const dayTitle = el("dayTitle");
  if (!dayTitle) return;
  const key = iso(selectedDate);
  const formattedDate = formatDate(selectedDate);
  const weatherMarkup = getDailyDateWeatherMarkup(key);
  dayTitle.innerHTML = `<span class="day-title-date">${escapeHtml(formattedDate)}</span>${weatherMarkup}`;
  dayTitle.classList.toggle("has-date-weather", Boolean(weatherMarkup));
  dayTitle.setAttribute("data-full-date", formattedDate);
  el("dailyCalendarToggle")?.setAttribute("aria-label", `${formattedDate}, 달력에서 날짜 선택`);
  renderWeatherChip();
}

function shouldFitDesktopClassicWorkspace() {
  return document.body.classList.contains("classic-mode")
    && document.body.classList.contains("day-view-active")
    && !document.body.classList.contains("is-locked")
    && window.matchMedia?.("(hover: hover) and (pointer: fine) and (min-width: 761px)")?.matches;
}

function updateClassicViewportFit() {
  const root = document.documentElement;
  if (!shouldFitDesktopClassicWorkspace()) {
    document.body.classList.remove("desktop-classic-fit");
    root.style.removeProperty("--classic-fit-scale");
    root.style.removeProperty("--classic-fit-inverse");
    root.style.removeProperty("--classic-fit-header-height");
    root.style.removeProperty("--classic-fit-width");
    root.style.removeProperty("--classic-fit-shell-height");
    return;
  }

  const viewportWidth = Math.max(1, window.innerWidth || root.clientWidth || CLASSIC_FIT_IDEAL_WIDTH);
  const viewportHeight = Math.max(1, window.innerHeight || root.clientHeight || CLASSIC_FIT_IDEAL_HEIGHT);
  const widthScale = viewportWidth / CLASSIC_FIT_IDEAL_WIDTH;
  const heightScale = viewportHeight / CLASSIC_FIT_IDEAL_HEIGHT;
  const scale = Math.max(CLASSIC_FIT_MIN_SCALE, Math.min(1, widthScale, heightScale));
  const rounded = Math.round(scale * 1000) / 1000;
  const header = document.querySelector(".app-header");
  const headerHeight = Math.max(
    58,
    Math.ceil(header?.scrollHeight || parseFloat(getComputedStyle(root).getPropertyValue("--app-header-height")) || 78)
  );

  document.body.classList.toggle("desktop-classic-fit", rounded < 0.995);
  const inverse = Math.round((1 / rounded) * 1000) / 1000;
  const scaledHeaderHeight = Math.ceil(headerHeight * rounded);
  const shellHeight = Math.max(1, Math.floor((viewportHeight - scaledHeaderHeight) * inverse));

  root.style.setProperty("--classic-fit-scale", String(rounded));
  root.style.setProperty("--classic-fit-inverse", String(inverse));
  root.style.setProperty("--classic-fit-header-height", `${scaledHeaderHeight}px`);
  root.style.setProperty("--classic-fit-width", `${Math.ceil(viewportWidth * inverse)}px`);
  root.style.setProperty("--classic-fit-shell-height", `${shellHeight}px`);
}

function scheduleClassicViewportFit() {
  window.cancelAnimationFrame(classicViewportFitFrame);
  classicViewportFitFrame = window.requestAnimationFrame(updateClassicViewportFit);
}

function setupQuickStrip() {
  document.querySelectorAll("[data-quick-view]").forEach((button) => {
    button.onclick = () => {
      const view = button.dataset.quickView;
      if (view === "search") {
        showView("search");
        (el("headerSearch") || el("plannerSearch"))?.focus();
        return;
      }
      showView(view);
      renderAll();
      const panel = button.dataset.mobilePanel;
      if (panel) {
        scrollDayPanel(panel);
        return;
      }
      const target = button.dataset.scrollTarget ? el(button.dataset.scrollTarget) : null;
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
  });
}

function setupTopViews() {
  document.querySelectorAll("[data-top-view]").forEach((button) => {
    button.onclick = () => {
      showView(button.dataset.topView);
      if (button.dataset.settingsDestination) setSettingsTab(button.dataset.settingsDestination);
      button.closest("details")?.removeAttribute("open");
      renderAll();
      if (button.dataset.settingsDestination === "app") el("settingsAppTab")?.focus({ preventScroll: true });
    };
  });
  const moreMenu = document.querySelector(".top-more-menu");
  if (moreMenu && moreMenu.dataset.navigationBound !== "true") {
    moreMenu.dataset.navigationBound = "true";
    const summary = moreMenu.querySelector("summary");
    const panel = moreMenu.querySelector(".top-more-panel");
    panel.querySelectorAll("[data-menu-action]").forEach((button) => {
      button.onclick = () => {
        moreMenu.open = false;
        const action = button.dataset.menuAction;
        if (action === "repeat") openRepeatManager("list");
        if (action === "projects") showView("projects");
        if (action === "history") openTaskRecoveryHistory();
      };
    });
    const dismiss = () => {
      moreMenu.open = false;
      summary.focus({ preventScroll: true });
    };
    el("closeMoreMenu").addEventListener("click", dismiss);
    const positionPanel = () => {
      if (!moreMenu.open) return;
      if (!window.matchMedia("(min-width: 641px)").matches) {
        panel.style.removeProperty("--menu-inline-shift");
        return;
      }
      const width = panel.getBoundingClientRect().width;
      const left = summary.getBoundingClientRect().right - width;
      const visibleLeft = Math.max(12, Math.min(left, window.innerWidth - width - 12));
      panel.style.setProperty("--menu-inline-shift", `${visibleLeft - left}px`);
    };
    const syncExpandedState = () => {
      if (moreMenu.open) { panel.scrollTop = 0; positionPanel(); }
      summary?.setAttribute("aria-expanded", String(moreMenu.open));
      if (!moreMenu.open) moreMenu.querySelectorAll("[data-menu-tools], [data-menu-reset]").forEach(group => group.removeAttribute("open"));
    };
    moreMenu.addEventListener("toggle", syncExpandedState);
    window.addEventListener("resize", positionPanel);
    const shortcuts = () => [...panel.querySelectorAll(".top-menu-nav button")]
      .filter(button => !button.disabled && button.getClientRects().length);
    summary.addEventListener("keydown", (event) => {
      if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
      event.preventDefault();
      moreMenu.open = true;
      const items = shortcuts();
      (event.key === "ArrowDown" ? items[0] : items.at(-1))?.focus({ preventScroll: true });
    });
    panel.addEventListener("keydown", (event) => {
      if (!event.target.matches(".top-menu-nav button") || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const items = shortcuts();
      const index = items.indexOf(event.target);
      const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
        : (index + (event.key === "ArrowRight" ? 1 : -1) + items.length) % items.length;
      items[next]?.focus({ preventScroll: true });
    });
    document.addEventListener("pointerdown", (event) => {
      if (moreMenu.open && !moreMenu.contains(event.target)) moreMenu.removeAttribute("open");
    });
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !moreMenu.open) return;
      dismiss();
    });
    syncExpandedState();
  }
}

function handleOnboardingAction(action) {
  if (action === "task") {
    const day = ensureDay();
    const hasEmptySlot = day.tasks.A.some((task) => !task.text?.trim());
    if (!hasEmptySlot) {
      const task = setTaskCompletionState({ text: "", status: "미완료", delegate: "", priorityUnset: true }, false);
      assignTaskOrder(day, task);
      day.tasks.A.push(task);
    }
    showView("day");
    renderAll();
    window.requestAnimationFrame(() => document.querySelector(".day-task-panel .task-text-input")?.focus());
    return;
  }
  if (action === "week") {
    showView("week");
    renderAll();
    return;
  }
  if (action === "schedule") {
    showView("day");
    scrollDayPanel("main");
    setMobileDayFocusMode("schedule");
    renderAll();
    window.requestAnimationFrame(() => document.querySelector(".day-schedule-panel input[type='text']")?.focus());
    return;
  }
  if (action === "review") {
    showView("day");
    scrollDayPanel("memo");
    renderAll();
    window.requestAnimationFrame(() => document.querySelector("[data-day-field='wins']")?.focus());
    return;
  }
  if (action === "self") {
    showView("day");
    renderAll();
    window.requestAnimationFrame(() => {
      const card = document.querySelector("[data-daily-self-check]");
      if (card) card.open = true;
      card?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    return;
  }
  if (action === "foundation") {
    showView("foundation");
    renderAll();
  }
}

function setupDailyDateSwipe() {
  const zone = el("dailyDateSwipeZone");
  if (!zone) return;
  let startX = 0;
  let startY = 0;
  zone.addEventListener("pointerdown", (event) => {
    dailyCalendarSwipeSuppressClick = false;
    startX = event.clientX;
    startY = event.clientY;
  });
  zone.addEventListener("pointerup", (event) => {
    if (!startX) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    startX = 0;
    startY = 0;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
    event.preventDefault();
    dailyCalendarSwipeSuppressClick = true;
    if (isDailyCalendarOpen()) {
      shiftDailyCalendarMonth(dx < 0 ? 1 : -1);
      window.setTimeout(() => {
        dailyCalendarSwipeSuppressClick = false;
      }, 260);
      return;
    }
    shiftDay(dx < 0 ? 1 : -1);
  });
}

function setupWeekDateSwipe() {
  const zone = el("weekCalendarToggle");
  if (!zone) return;
  let startX = 0;
  let startY = 0;
  zone.addEventListener("pointerdown", (event) => {
    weekCalendarSwipeSuppressClick = false;
    startX = event.clientX;
    startY = event.clientY;
  });
  zone.addEventListener("pointerup", (event) => {
    if (!startX) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    startX = 0;
    startY = 0;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
    event.preventDefault();
    weekCalendarSwipeSuppressClick = true;
    if (isWeekCalendarOpen()) {
      shiftWeekCalendarMonth(dx < 0 ? 1 : -1);
      window.setTimeout(() => {
        weekCalendarSwipeSuppressClick = false;
      }, 260);
      return;
    }
    shiftWeek(dx < 0 ? 1 : -1);
  });
}


function setupCalendarMonthSwipe() {
  const bind = (node, shift, suppressClick) => {
    if (!node) return;
    let startX = 0;
    let startY = 0;
    node.addEventListener("pointerdown", (event) => {
      startX = event.clientX;
      startY = event.clientY;
    }, { passive: true });
    node.addEventListener("pointerup", (event) => {
      if (!startX) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      startX = 0;
      startY = 0;
      if (Math.abs(dx) < 54 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      event.preventDefault();
      suppressClick();
      shift(dx < 0 ? 1 : -1);
    });
  };
  bind(el("dailyCalendarPopover"), shiftDailyCalendarMonth, () => {
    dailyCalendarSwipeSuppressClick = true;
    window.setTimeout(() => {
      dailyCalendarSwipeSuppressClick = false;
    }, 260);
  });
  bind(el("weekCalendarPopover"), shiftWeekCalendarMonth, () => {
    weekCalendarSwipeSuppressClick = true;
    window.setTimeout(() => {
      weekCalendarSwipeSuppressClick = false;
    }, 260);
  });
}

function setupDailyPageSwipe() {
  const zone = document.querySelector("#view-day .daily-title");
  if (!zone) return;
  let startX = 0;
  let startY = 0;
  zone.addEventListener("pointerdown", (event) => {
    if (event.target.closest("#dailyDateSwipeZone") || event.target.closest("#dailyCalendarPopover")) return;
    startX = event.clientX;
    startY = event.clientY;
  });
  zone.addEventListener("pointerup", (event) => {
    if (event.target.closest("#dailyDateSwipeZone") || event.target.closest("#dailyCalendarPopover")) return;
    if (!startX) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    startX = 0;
    startY = 0;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.35) return;
    event.preventDefault();
    shiftDay(dx < 0 ? 1 : -1);
  });
}

function setupDaySwipePager() {
  const node = el("daySwipe");
  if (!node) return;
  let startX = 0;
  let startY = 0;
  let startTime = 0;
  let startPanel = currentDayPanel;
  let startScrollLeft = 0;
  let horizontalSwipeActive = false;
  let lastTouchSwipeAt = 0;
  let wheelLock = false;
  let scrollTimer = 0;
  const clearPointerStart = () => {
    startX = 0;
    startY = 0;
    startTime = 0;
    horizontalSwipeActive = false;
  };

  node.addEventListener("pointerdown", (event) => {
    if (!isPagedDaySwipe()) return;
    if (Date.now() - lastTouchSwipeAt < 420) return;
    if (isMobileDayFocusActive()) return;
    const mobileEdgeSwipe = isMobilePhoneFocusLayout() && isDaySwipeEdgeStart(event.clientX);
    if (isMobilePhoneFocusLayout() && !mobileEdgeSwipe) return;
    if (!mobileEdgeSwipe && isDaySwipeBlockedTarget(event.target)) return;
    startX = event.clientX;
    startY = event.clientY;
    startTime = Date.now();
    startPanel = closestDayPanel();
    startScrollLeft = node.scrollLeft;
  }, { capture: true });

  node.addEventListener("pointermove", (event) => {
    if (!startX || horizontalSwipeActive) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (Math.abs(dx) > 22 && Math.abs(dx) > Math.abs(dy) * 1.45) {
      horizontalSwipeActive = true;
      event.preventDefault();
    }
  }, { capture: true, passive: false });

  node.addEventListener("pointerup", (event) => {
    if (!startX) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    const elapsed = Date.now() - startTime;
    clearPointerStart();
    if (!isPagedDaySwipe() || isMobileDayFocusActive()) return;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const distanceThreshold = Math.min(104, Math.max(58, node.clientWidth * 0.16));
    const fastSwipe = elapsed < 260 && absX > 54;
    const movedScroll = Math.abs(node.scrollLeft - startScrollLeft);
    if ((absX < distanceThreshold && !fastSwipe) || absX < absY * 1.35 || movedScroll > node.clientWidth * 0.72) {
      settleDayPanelScroll();
      return;
    }
    event.preventDefault();
    stepDayPanel(dx < 0 ? 1 : -1, startPanel);
  }, { capture: true });

  node.addEventListener("pointercancel", clearPointerStart, { capture: true, passive: true });

  node.addEventListener("touchstart", (event) => {
    if (!isPagedDaySwipe()) return;
    if (isMobileDayFocusActive()) return;
    const touch = event.touches?.[0];
    if (!touch) return;
    const mobileEdgeSwipe = isMobilePhoneFocusLayout() && isDaySwipeEdgeStart(touch.clientX);
    if (isMobilePhoneFocusLayout() && !mobileEdgeSwipe) return;
    if (!mobileEdgeSwipe && isDaySwipeBlockedTarget(event.target)) return;
    startX = touch.clientX;
    startY = touch.clientY;
    startTime = Date.now();
    startPanel = closestDayPanel();
    startScrollLeft = node.scrollLeft;
  }, { capture: true, passive: true });

  node.addEventListener("touchmove", (event) => {
    if (!startX || horizontalSwipeActive) return;
    const touch = event.touches?.[0];
    if (!touch) return;
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    if (Math.abs(dx) > 22 && Math.abs(dx) > Math.abs(dy) * 1.45) {
      horizontalSwipeActive = true;
      event.preventDefault();
    }
  }, { capture: true, passive: false });

  node.addEventListener("touchend", (event) => {
    if (!startX) return;
    const touch = event.changedTouches?.[0];
    if (!touch) {
      clearPointerStart();
      return;
    }
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    const elapsed = Date.now() - startTime;
    const fromPanel = startPanel;
    const scrollLeftAtStart = startScrollLeft;
    clearPointerStart();
    if (!isPagedDaySwipe() || isMobileDayFocusActive()) return;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const distanceThreshold = Math.min(104, Math.max(58, node.clientWidth * 0.16));
    const fastSwipe = elapsed < 260 && absX > 54;
    const movedScroll = Math.abs(node.scrollLeft - scrollLeftAtStart);
    if ((absX < distanceThreshold && !fastSwipe) || absX < absY * 1.35 || movedScroll > node.clientWidth * 0.72) {
      settleDayPanelScroll();
      return;
    }
    event.preventDefault();
    lastTouchSwipeAt = Date.now();
    stepDayPanel(dx < 0 ? 1 : -1, fromPanel);
  }, { capture: true, passive: false });

  node.addEventListener("touchcancel", clearPointerStart, { capture: true, passive: true });

  node.addEventListener("wheel", (event) => {
    if (!isPagedDaySwipe() || wheelLock) return;
    if (isMobileDayFocusActive()) return;
    if (Math.abs(event.deltaX) < 34 || Math.abs(event.deltaX) < Math.abs(event.deltaY) * 1.15) return;
    event.preventDefault();
    wheelLock = true;
    stepDayPanel(event.deltaX > 0 ? 1 : -1);
    window.setTimeout(() => {
      wheelLock = false;
    }, 520);
  }, { passive: false });

  node.addEventListener("scroll", () => {
    if (!isPagedDaySwipe()) return;
    if (isMobileDayFocusActive()) {
      window.clearTimeout(scrollTimer);
      currentDayPanel = "main";
      return;
    }
    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(() => {
      if (isMobileDayFocusActive()) return;
      settleDayPanelScroll();
    }, 90);
  }, { passive: true });
}

function isPagedDaySwipe() {
  if (document.body.classList.contains("classic-mode") && window.matchMedia("(min-width: 1025px)").matches) return false;
  return document.body.classList.contains("ceo-mode") || window.matchMedia("(max-width: 1320px)").matches;
}

function isSmartphoneLayout() {
  return window.matchMedia("(max-width: 640px)").matches;
}

function isSmartphoneDevice() {
  return /iPhone|iPod|Windows Phone|Android.+Mobile/i.test(navigator.userAgent || "");
}

function isMobilePhoneFocusLayout() {
  return isSmartphoneDevice() && isSmartphoneLayout();
}

function isMobileDayFocusActive() {
  const panel = document.querySelector(".day-main-panel");
  const classActive = Boolean(panel?.classList.contains("is-focus-tasks") || panel?.classList.contains("is-focus-schedule"));
  return isMobilePhoneFocusLayout() && (mobileDayFocusMode !== "split" || classActive);
}

function isDaySwipeEdgeStart(clientX) {
  const width = window.innerWidth || document.documentElement.clientWidth || 0;
  const edgeSize = Math.min(46, Math.max(32, width * 0.11));
  return clientX <= edgeSize || clientX >= width - edgeSize;
}

function markDailyFieldEditing(duration = 900) {
  dailyFieldEditingUntil = Date.now() + duration;
}

function isDailyFieldEditingRecent() {
  return Date.now() < dailyFieldEditingUntil;
}

function markDailyTaskMutation(duration = 5000) {
  recentDailyTaskMutationUntil = Math.max(recentDailyTaskMutationUntil, Date.now() + duration);
  markPlannerInputEditing(duration);
}

function hasRecentDailyTaskMutation() {
  return Date.now() < recentDailyTaskMutationUntil;
}

function markPlannerInputEditing(duration = 1200) {
  activeInputEditingUntil = Date.now() + duration;
}

function markPlannerTextEditing(duration = 1200) {
  activeTextEditingUntil = Date.now() + duration;
  markPlannerInputEditing(duration);
}

function isEditablePlannerTarget(target = document.activeElement) {
  return Boolean(target?.matches?.("input, textarea, select, [contenteditable='true']"));
}

function isTextEntryPlannerTarget(target = document.activeElement) {
  return Boolean(target?.matches?.("input:not([type='checkbox']):not([type='radio']):not([type='button']):not([type='submit']), textarea, [contenteditable='true']"));
}

function isAnyPlannerInputEditing() {
  return dailyTextEditingActive || isDailyFieldEditingRecent() || hasRecentDailyTaskMutation() || Date.now() < activeInputEditingUntil || isEditablePlannerTarget();
}

function isAnyPlannerTextEditing() {
  return dailyTextEditingActive || isDailyFieldEditingRecent() || Date.now() < activeTextEditingUntil || isTextEntryPlannerTarget();
}

function setupGlobalInputEditingGuard() {
  const mark = (target, duration = 2500) => {
    if (isTextEntryPlannerTarget(target)) markPlannerTextEditing(duration);
    else markPlannerInputEditing(duration);
  };
  document.addEventListener("focusin", (event) => {
    if (isEditablePlannerTarget(event.target)) mark(event.target, 10 * 60 * 1000);
  }, true);
  document.addEventListener("input", (event) => {
    if (isEditablePlannerTarget(event.target)) mark(event.target);
  }, true);
  document.addEventListener("compositionstart", (event) => {
    if (isEditablePlannerTarget(event.target)) mark(event.target, 10 * 60 * 1000);
  }, true);
  document.addEventListener("compositionend", (event) => {
    if (isEditablePlannerTarget(event.target)) mark(event.target);
  }, true);
  document.addEventListener("keydown", (event) => {
    if (isEditablePlannerTarget(event.target)) mark(event.target, 10 * 60 * 1000);
  }, true);
  document.addEventListener("focusout", (event) => {
    if (isEditablePlannerTarget(event.target)) mark(event.target, 500);
  }, true);
}

function isEditingDailyField() {
  const active = document.activeElement;
  return dailyTextEditingActive || isDailyFieldEditingRecent() || Boolean(
    active?.matches?.("input, select, textarea") &&
    active.closest(".day-task-panel, .day-schedule-panel")
  );
}

function resetMobileDayFocusToSplit(options = {}) {
  if (!isMobilePhoneFocusLayout() || mobileDayFocusMode === "split") return;
  dailyTextEditingActive = false;
  if (options.blur && isEditingDailyField()) document.activeElement.blur();
  const panel = document.querySelector(".day-main-panel");
  panel?.classList.add("is-focus-restoring");
  window.clearTimeout(mobileDayFocusResetTimer);
  mobileDayFocusResetTimer = window.setTimeout(() => {
    panel?.classList.remove("is-focus-restoring");
  }, 240);
  setMobileDayFocusMode("split");
}

function setupMobileDayFocus() {
  const panel = document.querySelector(".day-main-panel");
  const taskPanel = panel?.querySelector(".day-task-panel");
  const schedulePanel = panel?.querySelector(".day-schedule-panel");
  if (!panel || !taskPanel || !schedulePanel) return;
  setupPressFocusGesture(taskPanel, "tasks");
  setupPressFocusGesture(schedulePanel, "schedule");
  setupSplitEditGate(taskPanel, "tasks");
  setupSplitEditGate(schedulePanel, "schedule");
  setupMobileFocusOpenButtons(panel);
  setupMobileFocusCloseButtons(panel);
  applyMobileDayFocusMode();
}

function isEditableDayControl(target) {
  return Boolean(target.closest("input, textarea, select, [contenteditable='true']"));
}

function setupSplitEditGate(node, mode) {
  let suppressClick = false;
  let touchStartX = 0;
  let touchStartY = 0;
  let touchStartTarget = null;
  const clearTouchStart = () => {
    touchStartX = 0;
    touchStartY = 0;
    touchStartTarget = null;
  };
  node.addEventListener("touchstart", (event) => {
    if (!isMobilePhoneFocusLayout() || mobileDayFocusMode !== "split" || !isFocusHeaderTarget(event.target)) return;
    if (isFocusTapBlockedTarget(event.target)) return;
    const touch = event.touches?.[0];
    if (!touch) return;
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
    touchStartTarget = event.target;
  }, { capture: true, passive: true });
  node.addEventListener("touchend", (event) => {
    if (!touchStartTarget) return;
    const touch = event.changedTouches?.[0];
    if (!touch) {
      clearTouchStart();
      return;
    }
    const dx = touch.clientX - touchStartX;
    const dy = touch.clientY - touchStartY;
    const moved = Math.abs(dx) > 14 || Math.abs(dy) > 14;
    const horizontalSwipe = Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.35;
    const target = touchStartTarget;
    clearTouchStart();
    if (horizontalSwipe || moved) return;
    if (!isMobilePhoneFocusLayout() || mobileDayFocusMode !== "split" || !isFocusHeaderTarget(target) || isFocusTapBlockedTarget(target)) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClick = true;
    setMobileDayFocusMode(mode);
  }, { capture: true, passive: false });
  node.addEventListener("touchcancel", clearTouchStart, { capture: true, passive: true });
  node.addEventListener("click", (event) => {
    if (suppressClick) {
      event.preventDefault();
      event.stopPropagation();
      suppressClick = false;
      return;
    }
    if (!isMobilePhoneFocusLayout() || mobileDayFocusMode !== "split") return;
    if (!isFocusHeaderTarget(event.target)) return;
    if (isFocusTapBlockedTarget(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    setMobileDayFocusMode(mode);
  }, { capture: true });
}

function isFocusTapBlockedTarget(target) {
  return Boolean(target?.closest?.("button, a, select, textarea, summary, [data-section-ai], [data-mobile-focus-close], [contenteditable='true']"));
}

function isFocusHeaderTarget(target) {
  return Boolean(target?.closest?.(".day-task-panel > .panel-title-row, .day-schedule-panel > .panel-title-row"));
}

function setupMobileFocusOpenButtons(panel) {
  if (!document.body.dataset.mobileFocusOpenBound) {
    document.body.dataset.mobileFocusOpenBound = "true";
    document.addEventListener("click", (event) => {
      const button = event.target?.closest?.("[data-mobile-focus-open]");
      if (!button) return;
      const mode = button.dataset.mobileFocusOpen;
      if (!["tasks", "schedule"].includes(mode)) return;
      event.preventDefault();
      event.stopPropagation();
      if (isMobilePhoneFocusLayout()) setMobileDayFocusMode(mode);
    }, true);
  }
  panel.querySelectorAll("[data-mobile-focus-open]").forEach((button) => {
    button.onclick = (event) => {
      event.preventDefault();
      event.stopPropagation();
      const mode = button.dataset.mobileFocusOpen;
      if (["tasks", "schedule"].includes(mode)) setMobileDayFocusMode(mode);
    };
  });
}

function setupMobileFocusCloseButtons(panel) {
  if (!document.body.dataset.mobileFocusCloseBound) {
    document.body.dataset.mobileFocusCloseBound = "true";
    document.addEventListener("click", (event) => {
      const button = event.target?.closest?.("[data-mobile-focus-close]");
      if (!button) return;
      event.preventDefault();
      event.stopPropagation();
      resetMobileDayFocusToSplit({ blur: true });
    }, true);
  }
  panel.querySelectorAll("[data-mobile-focus-close]").forEach((button) => {
    button.onclick = (event) => {
      event.preventDefault();
      event.stopPropagation();
      resetMobileDayFocusToSplit({ blur: true });
    };
  });
}

function setupPressFocusGesture(node, mode) {
  if (!node) return;
  let startX = 0;
  let startY = 0;
  let longPressTimer = 0;
  let lastTapAt = 0;
  let longPressFired = false;
  const clearLongPress = () => {
    window.clearTimeout(longPressTimer);
    longPressTimer = 0;
  };
  const toggle = () => {
    if (!isMobilePhoneFocusLayout() || mobileDayFocusMode === mode) return;
    setMobileDayFocusMode(mode);
  };
  node.addEventListener("pointerdown", (event) => {
    if (!isMobilePhoneFocusLayout() || !isFocusHeaderTarget(event.target) || isSwipeInteractiveTarget(event.target)) return;
    startX = event.clientX;
    startY = event.clientY;
    longPressFired = false;
    clearLongPress();
    longPressTimer = window.setTimeout(() => {
      longPressTimer = 0;
      longPressFired = true;
      toggle();
    }, 520);
  }, { passive: true });
  node.addEventListener("pointermove", (event) => {
    if (!longPressTimer) return;
    if (Math.abs(event.clientX - startX) > 12 || Math.abs(event.clientY - startY) > 12) clearLongPress();
  }, { passive: true });
  node.addEventListener("pointerup", (event) => {
    clearLongPress();
    if (longPressFired) {
      longPressFired = false;
      lastTapAt = 0;
      return;
    }
    if (!isMobilePhoneFocusLayout() || !isFocusHeaderTarget(event.target) || isSwipeInteractiveTarget(event.target)) return;
    const moved = Math.abs(event.clientX - startX) > 12 || Math.abs(event.clientY - startY) > 12;
    if (moved) return;
    const now = Date.now();
    if (now - lastTapAt < 320) {
      lastTapAt = 0;
      toggle();
      return;
    }
    lastTapAt = now;
  }, { passive: true });
  node.addEventListener("pointercancel", clearLongPress, { passive: true });
  node.addEventListener("contextmenu", (event) => {
    if (!isMobilePhoneFocusLayout() || !isFocusHeaderTarget(event.target) || isSwipeInteractiveTarget(event.target)) return;
    event.preventDefault();
  });
}

function setMobileDayFocusMode(mode) {
  if (!["split", "tasks", "schedule"].includes(mode)) return;
  mobileDayFocusMode = mode;
  applyMobileDayFocusMode();
}

function applyMobileDayFocusMode() {
  const panel = document.querySelector(".day-main-panel");
  if (!panel) return;
  const activeMode = isMobilePhoneFocusLayout() ? mobileDayFocusMode : "split";
  const swipe = el("daySwipe");
  panel.classList.toggle("is-focus-tasks", activeMode === "tasks");
  panel.classList.toggle("is-focus-schedule", activeMode === "schedule");
  swipe?.classList.toggle("is-mobile-focus-active", activeMode !== "split");
  if (activeMode !== "split") scrollDayPanel("main", "auto");
}

function isSwipeInteractiveTarget(target) {
  return Boolean(target.closest("input, textarea, select, button, summary, [contenteditable='true']"));
}

function isDaySwipeBlockedTarget(target) {
  if (!target) return false;
  if (target.closest("button, select, summary, textarea, [contenteditable='true']")) return true;
  const input = target.closest("input");
  if (!input) return false;
  if (input.closest(".day-main-panel") && isMobilePhoneFocusLayout() && mobileDayFocusMode === "split") return false;
  return Boolean(input.closest(".day-main-panel"));
}

function closestDayPanel() {
  const node = el("daySwipe");
  if (!node) return currentDayPanel;
  return dayPanelOrder.reduce((closest, panel) => {
    const target = node.querySelector(`[data-panel="${panel}"]`);
    if (!target) return closest;
    const distance = Math.abs(target.offsetLeft - node.scrollLeft);
    return distance < closest.distance ? { panel, distance } : closest;
  }, { panel: currentDayPanel, distance: Number.POSITIVE_INFINITY }).panel;
}

function stepDayPanel(delta, fromPanel = currentDayPanel) {
  if (isMobileDayFocusActive()) resetMobileDayFocusToSplit({ blur: true });
  const index = dayPanelOrder.indexOf(fromPanel);
  const nextIndex = Math.max(0, Math.min(dayPanelOrder.length - 1, index + delta));
  scrollDayPanel(dayPanelOrder[nextIndex], "smooth");
}

function settleDayPanelScroll() {
  if (Date.now() < dayPanelProgrammaticScrollUntil) return;
  const closest = closestDayPanel();
  const currentIndex = dayPanelOrder.indexOf(currentDayPanel);
  const closestIndex = dayPanelOrder.indexOf(closest);
  if (currentIndex < 0 || closestIndex < 0) {
    currentDayPanel = closest;
    updateDayGuideState();
    return;
  }
  const jump = closestIndex - currentIndex;
  if (Math.abs(jump) > 1) {
    scrollDayPanel(dayPanelOrder[currentIndex + Math.sign(jump)], "smooth");
    return;
  }
  currentDayPanel = closest;
  updateDayGuideState();
}

function setupWheelDayNavigation() {
  const zone = document.querySelector("#view-day .daily-title");
  if (!zone) return;
  let wheelLock = false;
  zone.addEventListener("wheel", (event) => {
    if (Math.abs(event.deltaX) < 36 || Math.abs(event.deltaX) < Math.abs(event.deltaY) * 1.15 || wheelLock) return;
    event.preventDefault();
    wheelLock = true;
    shiftDay(event.deltaX > 0 ? 1 : -1);
    window.setTimeout(() => {
      wheelLock = false;
    }, 420);
  }, { passive: false });
}

function applyPlannerMode() {
  const isPhoneMode = isSmartphoneLayout();
  const isPhoneDevice = isSmartphoneDevice();
  const isAutoCeo = isPhoneMode;
  const isCeo = plannerMode === "ceo" || isAutoCeo;
  document.body.classList.toggle("mac-mode", isMacEnvironment);
  document.body.classList.toggle("phone-mode", isPhoneMode);
  document.body.classList.toggle("smartphone-device", isPhoneDevice);
  document.body.classList.toggle("ceo-mode", isCeo);
  document.body.classList.toggle("classic-mode", !isCeo);
  const button = el("modeToggle");
  if (button) button.textContent = isCeo ? "Classic mode" : "CEO mode";
  if (isPhoneDevice) {
    window.clearTimeout(privacyTimer);
    if (isPrivacyBlind) deactivatePrivacyBlind(false);
  }
  applyMobileDayFocusMode();
  updateStickyPanelTop();
  scheduleClassicViewportFit();
}

function togglePlannerMode() {
  if (document.body.classList.contains("phone-mode")) return;
  plannerMode = document.body.classList.contains("ceo-mode") ? "classic" : "ceo";
  localStorage.setItem("beyondWorkMode", plannerMode);
  applyPlannerMode();
  updateStickyPanelTop();
  if (plannerMode === "classic") {
    if (isPagedDaySwipe()) {
      positionDaySwipe("main", true);
    } else {
      el("daySwipe")?.scrollTo({ left: 0, behavior: "auto" });
    }
  } else {
    positionDaySwipe("main", true);
  }
}

function normalizeCompassItem(item) {
  item.goal ||= "";
  if (!Array.isArray(item.actions)) {
    item.actions = [item.action || "", "", ""];
  }
  item.actions = item.actions.slice(0, 2);
  while (item.actions.length < 2) item.actions.push("");
  item.action = item.actions[0] || "";
  return item;
}

function setupTabs() {
  document.querySelectorAll(".tab").forEach((button) => {
    button.onclick = () => {
      showView(button.dataset.view);
      if (button.dataset.settingsDestination) setSettingsTab(button.dataset.settingsDestination);
    };
  });
}

function renderSidebar() {
  const language = getAppLanguage();
  const isKorean = language === "ko";
  const common = commonUiLabels[language] || commonUiLabels.en;
  const activeYear = selectedDate.getFullYear();
  const yearStart = new Date(`${activeYear}-01-01T00:00:00`);
  const yearEnd = new Date(`${activeYear}-12-31T00:00:00`);
  const totalDays = daysBetween(yearStart, yearEnd) + 1;
  const elapsed = Math.max(0, Math.min(totalDays, daysBetween(yearStart, selectedDate) + 1));
  const carryoverCount = getCarryoverTasks(selectedDate).length;
  setText("#selectedDatePanelLabel", isKorean ? "선택 날짜" : "Selected");
  setText("#yearProgressPanelLabel", isKorean ? "연간 진행" : "Year Progress");
  setText("#carryoverPanelLabel", isKorean ? "열린 이월" : "Open Carryover");
  setText("#searchPanelLabel", isKorean ? "검색 결과" : "Search Results");
  el("selectedDateLabel").textContent = formatDate(selectedDate);
  const weekStart = startOfWeek(selectedDate);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const weekRange = `${formatShortDate(weekStart)} ~ ${formatShortDate(weekEnd)}`;
  el("selectedWeekLabel").textContent = weekRange;
  el("yearProgress").textContent = `${Math.round((elapsed / totalDays) * 100)}%`;
  el("yearProgressText").textContent = `${elapsed} / ${totalDays}`;
  el("carryoverCount").textContent = carryoverCount;
  const results = searchQuery ? collectSearchResults(searchQuery) : [];
  el("searchCount").textContent = results.length;
  el("searchHint").textContent = searchQuery ? `${searchQuery}` : (isKorean ? "검색어를 입력하세요" : "Enter a search term");
  if (el("plannerSearch").value !== searchQuery) el("plannerSearch").value = searchQuery;
  if (el("headerSearch").value !== searchQuery) el("headerSearch").value = searchQuery;
  if (el("searchPageInput").value !== searchQuery) el("searchPageInput").value = searchQuery;
  el("topYearProgress").textContent = `${isKorean ? "연간" : "Year"} ${Math.round((elapsed / totalDays) * 100)}%`;
  el("topCarryover").textContent = `${common.topCarryover} ${carryoverCount}`;
  el("topSearchCount").textContent = `${common.topSearchCount} ${results.length}`;
  renderPlannerSaveStatus();
  const auth = getAuthSession();
  el("topAccountStatus").textContent = auth ? `${auth.email} · ${formatTierName(auth.tier)}` : common.loginNeeded;
  renderDailyTodayButton();
  updateCoachBubble();
}

function renderPlannerSaveStatus() {
  const saveStatusNode = el("topSaveStatus");
  if (saveStatusNode) {
    const fullStatusText = saveStatus.message || "저장 상태 확인 중";
    const dirty = Boolean(getStateMeta().dirty);
    const saveState = saveStatus.saving ? "saving"
      : /실패|오류|필요|로그인|차단|부족/.test(fullStatusText) ? "alert"
      : fullStatusText === "저장됨" && !dirty ? "saved" : "waiting";
    const connectionStatus = el("plannerConnectionStatus");
    const headerClock = el("headerSaveClock");
    if (headerClock) {
      headerClock.dataset.saveState = saveState;
      headerClock.title = fullStatusText;
      headerClock.setAttribute("aria-label", `저장 상태: ${fullStatusText}`);
    }
    if (connectionStatus) {
      connectionStatus.dataset.saveState = saveState;
      connectionStatus.hidden = saveState === "saved";
      connectionStatus.textContent = fullStatusText;
    }
    saveStatusNode.dataset.saveState = saveState;
    saveStatusNode.textContent = compactSaveStatusLabel(saveState);
    saveStatusNode.title = fullStatusText || "저장 상태";
    saveStatusNode.setAttribute("aria-label", `저장 상태: ${fullStatusText || "확인 중"}`);
    saveStatusNode.classList.toggle("is-warning", saveStatusNode.dataset.saveState === "alert" || saveStatusNode.dataset.saveState === "waiting");
  }
}

function compactSaveStatusLabel(stateName = "waiting") {
  if (stateName === "saving") return "저장중";
  if (stateName === "alert") return "주의";
  if (stateName === "saved") return "저장됨";
  return "확인";
}

function normalizeAccountTier(tier = "staff") {
  const legacyMap = { basic: "staff", pro: "manager", executive: "director" };
  const normalized = legacyMap[tier] || tier;
  return ["ceo", "director", "manager", "staff"].includes(normalized) ? normalized : "staff";
}

function formatTierName(tier = "staff") {
  const names = { ceo: "CEO", director: "Director", manager: "Manager", staff: "Staff" };
  return names[normalizeAccountTier(tier)] || "Staff";
}

function isApprovalAdminEmail(email = "") {
  return String(email || "").trim().toLowerCase() === "j3010@ymail.com";
}

function isApprovalAdminSession() {
  const session = getAuthSession();
  return Boolean(session?.isApprovalAdmin || isApprovalAdminEmail(session?.email));
}

function renderFoundation() {
  bindStoredTextareas();
  bindProfileFields();
  renderCoachingIdentityCard();
  renderAppSettings();
  const values = el("valuesList");
  values.innerHTML = "";
  const settingsLabels = settingsLanguageLabels[getAppLanguage()] || settingsLanguageLabels.en;
  state.foundation.values.forEach((value, index) => {
    const row = document.createElement("div");
    row.className = "value-item";
    row.innerHTML = `<span class="row-label">${escapeHtml(getAppLanguage() === "ko" ? `가치 ${index + 1}` : `Value ${index + 1}`)}</span><input type="text" value="${escapeAttr(value)}" placeholder="${escapeAttr(settingsLabels.placeholders?.value || "What matters")}" />`;
    row.querySelector("input").oninput = (event) => {
      state.foundation.values[index] = event.target.value;
      saveState();
      renderCoachingIdentityCard();
    };
    values.appendChild(row);
  });

  const roles = el("roleGoalTable");
  roles.innerHTML = "";
  const roleLabels = (settingsLanguageLabels[getAppLanguage()] || settingsLanguageLabels.en).roleLabels;
  state.foundation.roles.forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "role-row";
    row.innerHTML = `
      <label><span class="row-label">${escapeHtml(roleLabels[0])}</span><input type="text" value="${escapeAttr(item.role)}" /></label>
      <label><span class="row-label">${escapeHtml(roleLabels[1])}</span><input type="text" value="${escapeAttr(item.goal)}" /></label>
      <label><span class="row-label">${escapeHtml(roleLabels[2])}</span><input type="text" value="${escapeAttr(item.renewal)}" /></label>
    `;
    const inputs = row.querySelectorAll("input");
    inputs[0].oninput = (event) => updateRole(index, "role", event.target.value);
    inputs[1].oninput = (event) => updateRole(index, "goal", event.target.value);
    inputs[2].oninput = (event) => updateRole(index, "renewal", event.target.value);
    roles.appendChild(row);
  });
}

function renderAppSettings() {
  state.appSettings = normalizeAppSettings(state.appSettings);
  bindLanguageSetting();
  const range = getScheduleSettingsRange();
  const startInput = el("scheduleStartTime");
  const endInput = el("scheduleEndTime");
  const rangeLabel = el("scheduleRangeLabel");
  if (startInput) startInput.value = range.start;
  if (endInput) endInput.value = range.end;
  if (rangeLabel) rangeLabel.textContent = `${range.start} ~ ${range.end}`;
  const amountToggle = el("financeAmountVisibilityToggle");
  if (amountToggle) amountToggle.checked = moneyAmountsVisible();
  renderWeatherSettings();
  renderBackupEmailSettings();
  bindMenuVisibilityControls();
  applyMenuVisibility();
  renderScheduleUnitControls(ensureDay());
  renderApprovalAdminSettings();
}

function getWeatherSettings() {
  state.appSettings = normalizeAppSettings(state.appSettings);
  return state.appSettings.sections.weather || defaultAppSettings.sections.weather;
}

function renderWeatherSettings(message = "") {
  const settings = getWeatherSettings();
  const enabled = el("weatherAutoToggle");
  const locationMode = el("weatherLocationMode");
  const region = el("weatherDefaultRegion");
  const status = el("weatherSettingStatus");
  if (enabled) enabled.checked = settings.enabled !== false;
  if (locationMode) locationMode.value = settings.locationMode || "default";
  if (region) {
    region.value = weatherRegions[settings.region] ? settings.region : "ulsan";
    region.disabled = settings.locationMode === "device";
  }
  if (!status) return;
  if (message) {
    status.textContent = message;
    return;
  }
  if (settings.enabled === false) {
    status.textContent = "날씨 자동 입력이 꺼져 있습니다.";
    return;
  }
  const stored = getStoredWeatherForToday();
  if (stored?.summary) {
    const temp = Number.isFinite(Number(stored.temp)) ? ` ${Math.round(Number(stored.temp))}도` : "";
    status.textContent = `${stored.label || "기준 지역"} ${stored.summary}${temp} · 오늘 데이터에 기록됨`;
    return;
  }
  status.textContent = "오늘 날씨를 자동으로 기록하고 AI 코칭에 반영합니다.";
}

function updateWeatherSettings() {
  state.appSettings = normalizeAppSettings(state.appSettings);
  const settings = state.appSettings.sections.weather;
  settings.enabled = el("weatherAutoToggle")?.checked !== false;
  settings.locationMode = el("weatherLocationMode")?.value === "device" ? "device" : "default";
  const region = el("weatherDefaultRegion")?.value || settings.region || "ulsan";
  settings.region = weatherRegions[region] ? region : "ulsan";
  try {
    localStorage.removeItem(WEATHER_CACHE_KEY);
  } catch {
    // Weather cache is optional.
  }
  saveState({ fastSave: true });
  renderWeatherSettings(settings.enabled ? "날씨 설정을 저장했습니다. 오늘 날씨를 다시 확인합니다." : "날씨 자동 입력을 껐습니다.");
  setupWeather({ persist: true, force: true });
}

function renderApprovalAdminSettings(message = "") {
  const option = el("approvalAdminOption");
  if (!option) return;
  const isAdmin = isApprovalAdminSession();
  option.hidden = !isAdmin;
  if (!isAdmin) return;
  const status = el("approvalAdminStatus");
  if (message && status) status.textContent = message;
  renderApprovalUserList();
  if (!approvalUsersLoaded && !approvalUsersLoading) loadApprovalUsers();
}

async function loadApprovalUsers(options = {}) {
  if (!isApprovalAdminSession()) return;
  if (approvalUsersLoading && !options.force) return;
  approvalUsersLoading = true;
  renderApprovalAdminSettings("승인 목록을 불러오는 중입니다.");
  try {
    const session = await ensureFreshAuthSession();
    if (!session?.accessToken) throw new Error("로그인 세션이 필요합니다.");
    const response = await fetch("/api/admin-users", { cache: "no-store", headers: authStateHeaders() });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || payload.detail || "승인 목록을 불러오지 못했습니다.");
    approvalUsers = Array.isArray(payload.users) ? payload.users : [];
    approvalStats = normalizeApprovalStats(payload.stats, approvalUsers);
    approvalUsersLoaded = true;
    renderApprovalAdminSettings(`누적 ${approvalStats.total}명 · 대기 ${approvalStats.pending}명 · 승인 ${approvalStats.approved}명`);
  } catch (error) {
    approvalUsersLoaded = false;
    renderApprovalAdminSettings(error.message || "승인 목록을 불러오지 못했습니다.");
  } finally {
    approvalUsersLoading = false;
  }
}

function renderApprovalUserList() {
  const list = el("approvalUserList");
  if (!list) return;
  renderApprovalStats();
  if (!approvalUsers.length) {
    list.innerHTML = `<div class="approval-empty">표시할 사용자 목록이 없습니다.</div>`;
    return;
  }
  list.innerHTML = approvalUsers.map((user) => {
    const status = normalizeApprovalStatus(user.approval_status || user.approvalStatus);
    const tier = normalizeAccountTier(user.tier);
    return `
      <article class="approval-user-card" data-user-id="${escapeAttr(user.user_id || user.userId || "")}">
        <div class="approval-user-main">
          <strong>${escapeHtml(user.email || "-")}</strong>
          <small>${escapeHtml(user.name || "이름 없음")} · ${escapeHtml(formatApprovalStatus(status))} · 가입 ${escapeHtml(formatDateTimeShort(user.created_at || user.createdAt || ""))}${user.approved_at ? ` · 승인 ${escapeHtml(formatDateTimeShort(user.approved_at))}` : ""}</small>
        </div>
        <label>
          <span>등급</span>
          <select data-approval-tier>
            ${["ceo", "director", "manager", "staff"].map((value) => `<option value="${value}" ${tier === value ? "selected" : ""}>${formatTierName(value)}</option>`).join("")}
          </select>
        </label>
        <label>
          <span>상태</span>
          <select data-approval-status>
            ${["pending", "approved", "suspended", "rejected"].map((value) => `<option value="${value}" ${status === value ? "selected" : ""}>${formatApprovalStatus(value)}</option>`).join("")}
          </select>
        </label>
        <button class="mini-action" type="button" data-approval-save>적용</button>
      </article>
    `;
  }).join("");
  list.querySelectorAll("[data-approval-save]").forEach((button) => {
    button.onclick = () => saveApprovalUser(button.closest(".approval-user-card"));
  });
}

function normalizeApprovalStats(stats = {}, users = approvalUsers) {
  const next = { total: 0, pending: 0, approved: 0, suspended: 0, rejected: 0 };
  if (stats && typeof stats === "object") {
    Object.keys(next).forEach((key) => {
      next[key] = Number.isFinite(Number(stats[key])) ? Number(stats[key]) : 0;
    });
  }
  if (!next.total && Array.isArray(users)) {
    next.total = users.length;
    users.forEach((user) => {
      const status = normalizeApprovalStatus(user.approval_status || user.approvalStatus);
      next[status] += 1;
    });
  }
  return next;
}

function renderApprovalStats() {
  const stats = normalizeApprovalStats(approvalStats, approvalUsers);
  approvalStats = stats;
  const blocked = stats.suspended + stats.rejected;
  if (el("approvalTotalCount")) el("approvalTotalCount").textContent = String(stats.total);
  if (el("approvalPendingCount")) el("approvalPendingCount").textContent = String(stats.pending);
  if (el("approvalApprovedCount")) el("approvalApprovedCount").textContent = String(stats.approved);
  if (el("approvalBlockedCount")) el("approvalBlockedCount").textContent = String(blocked);
}

async function saveApprovalUser(card) {
  if (!card) return;
  const userId = card.dataset.userId || "";
  const tier = card.querySelector("[data-approval-tier]")?.value || "staff";
  const approvalStatus = card.querySelector("[data-approval-status]")?.value || "pending";
  if (!userId) return renderApprovalAdminSettings("사용자 ID를 확인할 수 없습니다.");
  renderApprovalAdminSettings("승인 상태를 저장하는 중입니다.");
  try {
    const session = await ensureFreshAuthSession();
    if (!session?.accessToken) throw new Error("로그인 세션이 필요합니다.");
    const response = await fetch("/api/admin-users", {
      method: "POST",
      headers: authStateHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ userId, tier, approvalStatus }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || payload.detail || "승인 상태를 저장하지 못했습니다.");
    approvalUsersLoaded = false;
    await loadApprovalUsers({ force: true });
  } catch (error) {
    renderApprovalAdminSettings(error.message || "승인 상태를 저장하지 못했습니다.");
  }
}

function normalizeApprovalStatus(status = "pending") {
  return ["pending", "approved", "rejected", "suspended"].includes(status) ? status : "pending";
}

function formatApprovalStatus(status = "pending") {
  return {
    pending: "승인 대기",
    approved: "승인됨",
    rejected: "거절",
    suspended: "정지",
  }[normalizeApprovalStatus(status)] || "승인 대기";
}

function formatDateTimeShort(value = "") {
  if (!value) return "가입일 없음";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "가입일 없음";
  return date.toLocaleDateString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" });
}

function normalizeLanguage(value = defaultAppSettings.language) {
  return ["en", "ko"].includes(value) ? value : defaultAppSettings.language;
}

function getAppLanguage() {
  state.appSettings = normalizeAppSettings(state.appSettings);
  return normalizeLanguage(state.appSettings.language);
}

function bindLanguageSetting() {
  const select = el("languageSelect");
  if (!select) return;
  select.value = getAppLanguage();
  select.onchange = () => {
    state.appSettings = normalizeAppSettings(state.appSettings);
    state.appSettings.language = normalizeLanguage(select.value);
    saveState({ fastSave: true });
    applyLanguagePreference();
  };
  applyLanguagePreference();
}

function applyLanguagePreference() {
  const language = getAppLanguage();
  const labels = languageLabels[language] || languageLabels.en;
  document.documentElement.lang = language === "ko" ? "ko" : "en";
  document.querySelectorAll("[data-view], [data-top-view]").forEach((item) => {
    const view = item.dataset.view || item.dataset.topView || "";
    if (!view || view === "foundation") return;
    if (labels[view]) item.textContent = labels[view];
  });
  document.querySelectorAll("[data-menu-visibility]").forEach((checkbox) => {
    const label = checkbox.closest("label")?.querySelector("span");
    const view = checkbox.dataset.menuVisibility;
    if (label && labels[view]) label.textContent = labels[view];
  });
  const common = commonUiLabels[language] || commonUiLabels.en;
  setText("#topSearchToggle", common.searchToggle);
  setText("#topSearchSubmit", common.run);
  setText("#searchPageSubmit", common.run);
  setText("#view-search .page-title .eyebrow", common.searchEyebrow);
  setText("#topSearchPopover > span", common.quickSearch);
  setText(".side-search label", common.quickSearch);
  setAttr("#headerSearch", "placeholder", common.searchPlaceholder);
  setAttr("#plannerSearch", "placeholder", common.searchPlaceholder);
  setAttr("#searchPageInput", "placeholder", language === "ko" ? "검색어 또는 질문을 입력하세요. 예: 소풍간 날이 언제이지?" : "Type a search term or question. Example: When was the picnic?");
  setText("#settingsDataTools > summary", language === "ko" ? "자료 관리" : "Manage records");
  applySettingsLanguagePreference(language);
  normalizePrimaryNavigationLabels(language);
}

function normalizePrimaryNavigationLabels(language = getAppLanguage()) {
  const labels = languageLabels[language] || languageLabels.en;
  const moreMenu = document.querySelector(".top-more-menu");
  if (moreMenu && moreMenu.dataset.language !== language) {
    moreMenu.dataset.language = language;
    const menuLabel = language === "ko" ? "전체 메뉴" : "All features";
    setText(".manage-menu-label", language === "ko" ? "더보기" : "More");
    setAttr(".manage-menu-button", "aria-label", menuLabel);
    setAttr(".manage-menu-button", "title", menuLabel);
    setText(".top-more-heading strong", menuLabel);
    setText("#topMenuTools > summary", language === "ko" ? "자료 · 백업" : "Records & backup");
    setText("#topSecurityTools > summary", language === "ko" ? "보안 · 계정" : "Security & account");
    setText("#accountPasswordDetails > summary", language === "ko" ? "비밀번호 변경" : "Change password");
    setText("[data-menu-action='repeat'] > span", language === "ko" ? "반복업무" : "Repeats");
    setText("[data-menu-action='projects'] > span", language === "ko" ? "프로젝트" : "Projects");
    setAttr("#closeMoreMenu", "aria-label", language === "ko" ? "메뉴 닫기" : "Close menu");
  }
  const topLabels = {
    day: labels.day,
    week: labels.week,
    month: labels.month,
    projects: labels.projects,
    notes: labels.notes,
    memos: labels.memos,
    sheets: labels.sheets,
    year: labels.year,
  };
  Object.entries(topLabels).forEach(([view, label]) => {
    document.querySelectorAll(`button[data-top-view="${view}"], .tab[data-view="${view}"]`).forEach((item) => {
      if (!label) return;
      item.textContent = label;
      item.setAttribute("aria-label", label);
      item.title = label;
    });
  });
  document.querySelectorAll("[data-top-view='foundation'], [data-view='foundation']").forEach((item) => {
    const settingsLabel = item.dataset.settingsDestination === "app"
      ? (language === "ko" ? "앱 설정" : "App settings") : (language === "ko" ? "내 정보" : "My profile");
    if (item.matches("button[data-top-view='foundation']") && !item.classList.contains("utility-icon")) item.textContent = settingsLabel;
    item.setAttribute("aria-label", settingsLabel);
    item.title = item.dataset.settingsDestination === "app"
      ? (language === "ko" ? "화면 및 동작 설정" : "Display and behavior settings") : settingsLabel;
  });
  ["exportButton", "topExportButton", "settingsExportButton"].forEach(id => setNodeText(el(id), language === "ko" ? "Excel 백업" : "Excel backup"));
  ["importButton", "topImportButton", "settingsImportButton"].forEach(id => setNodeText(el(id), language === "ko" ? "백업 가져오기" : "Restore backup"));
  setText("#topTaskRecoveryButton", language === "ko" ? "변경 이력 · 되찾기" : "History & recovery");
}

function applySettingsLanguagePreference(language = getAppLanguage()) {
  const labels = settingsLanguageLabels[language] || settingsLanguageLabels.en;
  setText("#view-foundation .page-title .eyebrow", labels.titleEyebrow);
  setText("#view-foundation .page-title h2", labels.title);
  setText(".settings-primary-actions .settings-select > span", labels.primaryLanguage);
  setText("[data-settings-view='year']", labels.shortcuts.year);
  setText("[data-settings-view='day']", labels.shortcuts.day);
  setText("[data-settings-view='search']", labels.shortcuts.search);
  setText("[data-settings-tab='user']", labels.tabs.user);
  setText("[data-settings-tab='app']", labels.tabs.app);
  setText("#settingsAppPanel .settings-panel-head h3", labels.appTitle);
  setText("#settingsAppPanel .settings-panel-head .eyebrow", labels.appEyebrow);
  setText("#settingsAppPanel .settings-panel-head > small", labels.appIntro);
  document.querySelectorAll("#settingsAppPanel .settings-group-card > header").forEach((heading, index) => {
    const [title, description] = labels.appGroups?.[index] || [];
    if (title) setNodeText(heading.querySelector("strong"), title);
    if (description) setNodeText(heading.querySelector("small"), description);
  });
  setText(".settings-profile-summary .eyebrow", labels.profileSummary?.eyebrow);
  setText(".settings-profile-summary h3", labels.profileSummary?.title);
  document.querySelectorAll(".settings-profile-summary-grid span").forEach((item, index) => {
    const [title, description] = labels.profileSummary?.items?.[index] || [];
    if (!title || !description) return;
    item.innerHTML = `<strong>${escapeHtml(title)}</strong>${escapeHtml(description)}`;
  });
  document.querySelectorAll("#settingsAppPanel .planner-option-item").forEach((item, index) => {
    const [title, description, pill] = labels.appItems[index] || [];
    if (title) setNodeText(item.querySelector("strong"), title);
    const small = item.querySelector("small");
    if (small && description) {
      const range = small.querySelector("#scheduleRangeLabel")?.outerHTML || "";
      small.innerHTML = `${escapeHtml(description)}${range ? ` ${range}` : ""}`;
    }
    const status = item.querySelector(".setting-status-pill");
    if (status && pill !== undefined) status.textContent = pill;
  });
  document.querySelectorAll("[data-settings-panel='user'] .settings-step-heading").forEach((heading, index) => {
    const [title, description] = labels.steps[index] || [];
    if (title) setNodeText(heading.querySelector("h3"), title);
    if (description) setNodeText(heading.querySelector("p"), description);
  });
  setText(".profile-benefit-note", labels.benefit);
  document.querySelectorAll(".profile-interview-map span").forEach((item, index) => {
    const label = labels.profileMap?.[index];
    if (!label) return;
    const number = item.querySelector("strong")?.textContent || `${index + 1}`;
    item.innerHTML = `<strong>${escapeHtml(number)}</strong> ${escapeHtml(label)}`;
  });
  document.querySelectorAll(".profile-stage-title, .profile-stage > summary").forEach((heading, index) => {
    const [step, title, description] = labels.profileStages?.[index] || [];
    if (step) setNodeText(heading.querySelector("span"), step);
    if (title) setNodeText(heading.querySelector("strong"), title);
    if (description) setNodeText(heading.querySelector("small"), description);
  });
  const placeholders = labels.placeholders || {};
  const missionField = document.querySelector('[data-store="foundation.mission"]');
  if (missionField && placeholders.mission) missionField.placeholder = placeholders.mission;
  document.querySelectorAll("#valuesList input").forEach((input) => {
    if (placeholders.value) input.placeholder = placeholders.value;
  });
  Object.entries(labels.profileLabels).forEach(([key, text]) => {
    if (key === "personaTypesSecondary") {
      setText(`[data-profile-multi="${key}"] > .row-label`, text);
      return;
    }
    const field = document.querySelector(`[data-profile-field="${key}"]`);
    const label = field?.closest("label")?.querySelector(".row-label");
    if (label) label.textContent = text;
    if (field && placeholders[key]) field.placeholder = placeholders[key];
  });
}

function setText(selector, text) {
  const node = document.querySelector(selector);
  if (node) node.textContent = text;
  return node;
}

function setAttr(selector, name, value) {
  const node = document.querySelector(selector);
  if (node) node.setAttribute(name, value);
  return node;
}

function setNodeText(node, text) {
  if (node) node.textContent = text;
}

function bindMenuVisibilityControls() {
  const menu = getMenuVisibilitySettings();
  document.querySelectorAll("[data-menu-visibility]").forEach((checkbox) => {
    const view = checkbox.dataset.menuVisibility;
    if (view === "memos") {
      checkbox.checked = true;
      state.appSettings.sections.menu.memos = true;
      return;
    }
    if (view === "sheets" || view === "projects") {
      checkbox.checked = false;
      checkbox.closest("label")?.setAttribute("hidden", "");
      return;
    }
    checkbox.checked = menu[view] !== false;
    checkbox.onchange = () => {
      state.appSettings = normalizeAppSettings(state.appSettings);
      state.appSettings.sections.menu[view] = checkbox.checked;
      saveState({ fastSave: true });
      applyMenuVisibility();
    };
  });
}

function getMenuVisibilitySettings() {
  state.appSettings = normalizeAppSettings(state.appSettings);
  return state.appSettings.sections.menu || defaultAppSettings.sections.menu;
}

function isMainMenuViewVisible(view) {
  if (view === "sheets") return false;
  if (view === "projects") return false;
  if (view === "day" || view === "foundation" || view === "memos") return true;
  return getMenuVisibilitySettings()[view] !== false;
}

function applyMenuVisibility() {
  document.querySelectorAll("[data-view], [data-top-view]").forEach((item) => {
    const view = item.dataset.view || item.dataset.topView || "";
    if (!view) return;
    const visible = isMainMenuViewVisible(view);
    item.hidden = !visible;
    item.setAttribute("aria-hidden", String(!visible));
    item.tabIndex = visible ? 0 : -1;
  });
  normalizePrimaryNavigationLabels();
}

function updateScheduleRangeSetting() {
  state.appSettings = normalizeAppSettings(state.appSettings);
  const start = normalizeTimeValue(el("scheduleStartTime")?.value, defaultAppSettings.schedule.startTime);
  const end = normalizeTimeValue(el("scheduleEndTime")?.value, defaultAppSettings.schedule.endTime);
  if (timeToMinutes(end) <= timeToMinutes(start)) {
    alert("종료시간은 시작시간보다 늦어야 합니다.");
    renderAppSettings();
    return;
  }
  state.appSettings.schedule.startTime = start;
  state.appSettings.schedule.endTime = end;
  Object.values(state.days || {}).forEach((day) => ensureAppointmentSlots(day, day.scheduleUnit));
  saveState();
  renderAll();
}

function getBackupEmailSettings() {
  state.appSettings = normalizeAppSettings(state.appSettings);
  return state.appSettings.sections.backup.email;
}

function updateBackupEmailSettings() {
  state.appSettings = normalizeAppSettings(state.appSettings);
  const email = state.appSettings.sections.backup.email;
  email.frequency = normalizeBackupEmailFrequency(el("backupEmailFrequency")?.value || "off");
  email.recipient = String(el("backupEmailRecipient")?.value || "").trim();
  saveState({ fastSave: true });
  renderBackupEmailSettings();
}

function renderBackupEmailSettings(message = "") {
  const email = getBackupEmailSettings();
  const sessionEmail = getAuthSession()?.email || "";
  const frequency = el("backupEmailFrequency");
  const recipient = el("backupEmailRecipient");
  const status = el("backupEmailStatus");
  if (frequency) frequency.value = email.frequency || "off";
  if (recipient && document.activeElement !== recipient) recipient.value = email.recipient || sessionEmail || "";
  if (!status) return;
  if (message) {
    status.textContent = message;
    return;
  }
  if (email.frequency === "off") {
    status.textContent = "메일 백업 예약은 꺼져 있습니다. 파일 내보내기/가져오기는 설정 상단 버튼을 사용합니다.";
  } else if (email.lastSentAt) {
    status.textContent = `최근 발송: ${new Date(email.lastSentAt).toLocaleString("ko-KR")} · 앱 실행 시 주기를 확인합니다.`;
  } else {
    status.textContent = "아직 발송 기록이 없습니다. 앱 실행 시 주기를 확인합니다.";
  }
}

async function sendBackupEmailNow(options = {}) {
  const silent = Boolean(options.silent);
  state.appSettings = normalizeAppSettings(state.appSettings);
  const email = state.appSettings.sections.backup.email;
  const recipientBeforeSend = email.recipient;
  const recipient = String(options.recipient || el("backupEmailRecipient")?.value || email.recipient || getAuthSession()?.email || "").trim();
  if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    if (!silent) alert("백업을 받을 이메일 주소를 입력하세요.");
    renderBackupEmailSettings("백업을 받을 이메일 주소가 필요합니다.");
    return false;
  }
  const session = await ensureFreshAuthSession();
  if (!session?.accessToken) {
    if (!silent) alert("메일 백업을 보내려면 로그인이 필요합니다.");
    renderBackupEmailSettings("로그인 세션이 필요합니다.");
    return false;
  }
  renderBackupEmailSettings("백업 메일을 준비하는 중입니다.");
  try {
    const file = await createPlannerWorkbookFile();
    const response = await fetch("/api/email-backup", {
      method: "POST",
      headers: authStateHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        recipient,
        filename: file.filename,
        contentType: file.contentType,
        content: file.content,
        exportedAt: new Date().toISOString(),
      }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || payload.hint || "메일 백업 발송 실패");
    // Settings rendering/normalization can replace the object while loading
    // the module or awaiting the response. Record success on current settings.
    const currentEmail = getBackupEmailSettings();
    if (currentEmail.recipient === recipientBeforeSend) currentEmail.recipient = recipient;
    currentEmail.lastSentAt = new Date().toISOString();
    saveState({ fastSave: true });
    renderBackupEmailSettings("백업 메일을 발송했습니다.");
    if (!silent) alert("백업 메일을 발송했습니다.");
    return true;
  } catch (error) {
    const message = error?.message || "메일 백업을 보낼 수 없습니다.";
    renderBackupEmailSettings(message);
    if (!silent) alert(message);
    return false;
  }
}

function checkScheduledBackupEmail() {
  window.clearTimeout(backupEmailCheckTimer);
  backupEmailCheckTimer = window.setTimeout(() => {
    const email = getBackupEmailSettings();
    if (email.frequency === "off") return;
    const recipient = email.recipient || getAuthSession()?.email || "";
    if (!recipient) return;
    const sessionKey = `beyondWorkBackupEmailAttempt.${email.frequency}.${iso(todayInPlanner())}`;
    if (sessionStorage.getItem(sessionKey)) return;
    if (!isBackupEmailDue(email)) return;
    sessionStorage.setItem(sessionKey, "1");
    sendBackupEmailNow({ silent: true, recipient });
  }, 1800);
}

function isBackupEmailDue(email) {
  const last = timestampMs(email.lastSentAt);
  if (!last) return true;
  const days = (Date.now() - last) / 86400000;
  return email.frequency === "weekly" ? days >= 7 : email.frequency === "monthly" ? days >= 28 : false;
}

function updateRole(index, field, value) {
  state.foundation.roles[index][field] = value;
  saveState();
  renderCoachingIdentityCard();
  renderWeek();
}

function renderYear() {
  const grid = el("yearGrid");
  grid.innerHTML = "";
  const activeYear = selectedDate.getFullYear();
  const ko = getAppLanguage() === "ko";
  el("yearPageTitle").textContent = ko ? "연간 계획" : "Year Plan";
  const picker = el("yearLabel");
  const rangeKey = activeYear + getAppLanguage();
  if (picker.dataset.rangeKey !== rangeKey) {
    picker.dataset.rangeKey = rangeKey;
    picker.setAttribute("aria-label", ko ? "연도 선택" : "Select year");
    picker.replaceChildren(...Array.from({ length: 21 }, (_, index) => {
      const year = activeYear - 10 + index;
      return new Option(ko ? year + "년" : String(year), String(year), false, year === activeYear);
    }));
  }
  el("yearCurrent").textContent = ko ? "올해" : "This year";
  el("yearPrev").setAttribute("aria-label", ko ? "이전 연도" : "Previous year");
  el("yearNext").setAttribute("aria-label", ko ? "다음 연도" : "Next year");
  for (let month = 0; month < 12; month += 1) {
    const box = document.createElement("section");
    box.className = "mini-month";
    box.innerHTML = `<h4>${monthNames[month]}</h4><div class="mini-days"></div>`;
    const days = box.querySelector(".mini-days");
    const first = new Date(activeYear, month, 1);
    const offset = first.getDay();
    for (let i = 0; i < offset; i += 1) days.appendChild(document.createElement("span"));
    for (let day = 1; day <= new Date(activeYear, month + 1, 0).getDate(); day += 1) {
      const cell = document.createElement("span");
      const date = new Date(activeYear, month, day);
      const key = iso(date);
      const count = countTasksForDay(key);
      const events = getCalendarEvents(key);
      const lunarLabel = getLunarDecadeLabel(date);
      const hasHoliday = events.some((event) => event.type === "holiday" || event.type === "national");
      cell.className = `${hasHoliday ? "has-holiday" : ""} ${lunarLabel ? "has-lunar" : ""}`.trim();
      cell.innerHTML = `
        <b class="mini-day-number">${day}</b>
        ${lunarLabel ? `<em class="lunar-mark">음 ${lunarLabel}</em>` : ""}
        ${events.map((event) => `<small class="calendar-event event-${event.type}">${escapeHtml(event.label)}</small>`).join("")}
        ${count ? `<span class="count-pill mini-count">${count}</span>` : ""}
      `;
      const title = [
        ...events.map((event) => event.label),
        lunarLabel ? `음력 ${lunarLabel}` : "",
        count ? (getAppLanguage() === "ko" ? `${count}개 업무` : `${count} tasks`) : "",
      ].filter(Boolean).join(" · ");
      if (title) cell.title = title;
      cell.onclick = () => {
        selectedDate = date;
        showView("day");
        renderAll();
      };
      days.appendChild(cell);
    }
    grid.appendChild(box);
  }
  const isKorean = getAppLanguage() === "ko";
  renderEditableList(el("yearGoals"), state.year.goals, isKorean ? "연간 목표" : "Year Goal", () => saveState());
  renderEditableList(el("futureLog"), state.year.future, isKorean ? "나중에 볼 일" : "Later / Waiting", () => saveState());
}

function getCalendarEvents(key) {
  const date = parseDate(key);
  const fixedEvents = Number.isNaN(date.getTime()) ? [] : getGeneratedKoreanCalendarEvents(key);
  const datedEvents = koreanCalendarEvents[key] || [];
  const customEvents = (state.calendar?.events || [])
    .filter((event) => event.date === key && event.title?.trim())
    .map((event) => ({ label: event.title.trim(), type: "anniversary", id: event.id }));
  return dedupeCalendarEvents([...fixedEvents, ...datedEvents, ...customEvents]);
}

function dedupeCalendarEvents(events) {
  const seen = new Set();
  return events.filter((event) => {
    const key = `${event.type || ""}:${event.label || ""}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function getGeneratedKoreanCalendarEvents(dateKey) {
  const date = parseDate(dateKey);
  if (Number.isNaN(date.getTime())) return [];
  const year = date.getFullYear();
  const eventsByDate = getKoreanHolidayEventsForYear(year);
  return eventsByDate.get(dateKey) || [];
}

function getKoreanHolidayEventsForYear(year) {
  if (koreanHolidayYearCache.has(year)) return koreanHolidayYearCache.get(year);
  const eventsByDate = new Map();
  const substituteCandidates = [];
  const addEvent = (date, event) => {
    const key = iso(date);
    const list = eventsByDate.get(key) || [];
    list.push({ label: event.label, type: event.type });
    eventsByDate.set(key, dedupeCalendarEvents(list));
    if (event.substitute) {
      substituteCandidates.push({
        date: new Date(date),
        label: event.label,
        type: event.type,
        mode: event.substituteMode || "weekendOrOverlap",
      });
    }
  };

  solarCalendarEventRules.forEach((rule) => {
    addEvent(new Date(year, rule.month - 1, rule.day), rule);
  });

  for (let month = 0; month < 12; month += 1) {
    const lastDate = new Date(year, month + 1, 0).getDate();
    for (let day = 1; day <= lastDate; day += 1) {
      const date = new Date(year, month, day);
      getKoreanLunarHolidayEvents(date).forEach((event) => addEvent(date, event));
    }
  }

  const occupied = new Set(eventsByDate.keys());
  substituteCandidates
    .filter((candidate) => isSubstituteHolidayRequired(candidate, eventsByDate))
    .sort((a, b) => a.date - b.date)
    .forEach(({ date, label, type }) => {
      let substitute = new Date(date);
      do {
        substitute.setDate(substitute.getDate() + 1);
      } while (substitute.getFullYear() === year && (substitute.getDay() === 0 || substitute.getDay() === 6 || occupied.has(iso(substitute))));
      if (substitute.getFullYear() === year) {
        const key = iso(substitute);
        const list = eventsByDate.get(key) || [];
        const substituteLabel = label === "부처님오신날" ? "부처님 대체" : `${label} 대체`;
        list.push({ label: substituteLabel, type: type === "national" ? "holiday" : type });
        eventsByDate.set(key, dedupeCalendarEvents(list));
        occupied.add(key);
      }
    });

  koreanHolidayYearCache.set(year, eventsByDate);
  return eventsByDate;
}

function isSubstituteHolidayRequired(candidate, eventsByDate) {
  const day = candidate.date.getDay();
  const overlapsHoliday = (eventsByDate.get(iso(candidate.date)) || []).length > 1;
  if (overlapsHoliday) return true;
  if (candidate.mode === "sundayOrOverlap") return day === 0;
  return day === 0 || day === 6;
}

function getKoreanLunarHolidayEvents(date) {
  const { month, day } = getLunarDateParts(date);
  const tomorrow = new Date(date);
  tomorrow.setDate(date.getDate() + 1);
  const tomorrowLunar = getLunarDateParts(tomorrow);
  const events = [];
  if (tomorrowLunar.month === 1 && tomorrowLunar.day === 1) {
    events.push({ label: "설 연휴", type: "holiday", substitute: true, substituteMode: "sundayOrOverlap" });
  }
  if (month === 1 && day === 1) events.push({ label: "설날", type: "holiday", substitute: true, substituteMode: "sundayOrOverlap" });
  if (month === 1 && day === 2) events.push({ label: "설 연휴", type: "holiday", substitute: true, substituteMode: "sundayOrOverlap" });
  if (month === 4 && day === 8) events.push({ label: "부처님오신날", type: "holiday", substitute: true, substituteMode: "weekendOrOverlap" });
  if (month === 8 && day === 14) events.push({ label: "추석 연휴", type: "holiday", substitute: true, substituteMode: "sundayOrOverlap" });
  if (month === 8 && day === 15) events.push({ label: "추석", type: "holiday", substitute: true, substituteMode: "sundayOrOverlap" });
  if (month === 8 && day === 16) events.push({ label: "추석 연휴", type: "holiday", substitute: true, substituteMode: "sundayOrOverlap" });
  return events;
}

function getLunarDateParts(date) {
  try {
    const parts = lunarDateFormatter.formatToParts(date);
    const monthPart = parts.find((part) => part.type === "month");
    const dayPart = parts.find((part) => part.type === "day");
    const month = Number(String(monthPart?.value || "").replace(/\D/g, ""));
    const day = Number(String(dayPart?.value || "").replace(/\D/g, ""));
    return { month, day };
  } catch {
    return { month: 0, day: 0 };
  }
}

function getLunarDecadeLabel(date) {
  const { month, day } = getLunarDateParts(date);
  if (!month || ![1, 10, 20, 30].includes(day)) return "";
  return `${month}/${day}`;
}

function renderMonth() {
  const current = ensureMonth();
  el("monthTitle").textContent = `${formatYearMonth(selectedDate)} Month Plan`;
  if (!el("monthPickerPopover")?.hidden) renderMonthPicker();
  document.querySelector("[data-month-field='focus']").value = current.focus || "";
  document.querySelector("[data-month-field='focus']").oninput = (event) => {
    current.focus = event.target.value;
    saveState();
  };
  renderEditableList(el("monthProjects"), current.projects, "Month Project", () => saveState());
  renderAnniversaryList();
  renderMonthCalendar();
}

function renderMonthCalendar() {
  const node = el("monthCalendar");
  node.innerHTML = "";
  getWeekdayLabels().forEach((day) => {
    const cell = document.createElement("div");
    cell.className = "weekday";
    cell.textContent = day;
    node.appendChild(cell);
  });
  const year = selectedDate.getFullYear();
  const month = selectedDate.getMonth();
  const first = new Date(year, month, 1);
  const start = new Date(first);
  start.setDate(first.getDate() - first.getDay());
  for (let i = 0; i < 42; i += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const key = iso(date);
    const count = countTasksForDay(key);
    const annotation = getCalendarAnnotation(date);
    const cell = document.createElement("div");
    cell.className = [
      "month-cell",
      date.getMonth() !== month ? "is-muted" : "",
      key === iso(selectedDate) ? "is-selected" : "",
      annotation.hasHoliday ? "has-holiday" : "",
      annotation.lunarLabel ? "has-lunar" : "",
    ].filter(Boolean).join(" ");
    cell.innerHTML = `
      <strong>${date.getDate()}</strong>
      ${renderCalendarAnnotationMarkup(annotation.events, annotation.lunarLabel)}
      ${count ? `<span class="count-pill">${getAppLanguage() === "ko" ? `${count}개 업무` : `${count} tasks`}</span>` : ""}
    `;
    cell.title = calendarAriaLabel(date, annotation.events, annotation.lunarLabel, Boolean(count));
    cell.onclick = () => {
      if (monthCalendarSwipeSuppressClick) return;
      monthDateTap = { key: "", at: 0 };
      openDailyPageForDate(date);
    };
    cell.ondblclick = () => {
      if (monthCalendarSwipeSuppressClick) return;
      openDailyPageForDate(date);
    };
    node.appendChild(cell);
  }
}

function addAnniversaryEvent() {
  const dateInput = el("anniversaryDate");
  const titleInput = el("anniversaryTitle");
  const date = dateInput?.value || iso(selectedDate);
  const title = titleInput?.value.trim() || "";
  if (!date || Number.isNaN(parseDate(date).getTime()) || !title) return;
  state.calendar ||= { events: [] };
  state.calendar.events ||= [];
  state.calendar.events.push({
    id: `anniversary-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    date,
    title,
  });
  if (titleInput) titleInput.value = "";
  if (dateInput) dateInput.value = date;
  saveState({ fastSave: true });
  renderAll();
}

function prepareAnniversaryFromRepeatRule(rule = {}) {
  const baseYear = selectedDate.getFullYear();
  const month = clampNumber(rule.month, 1, 12, selectedDate.getMonth() + 1);
  const day = clampNumber(rule.monthday, 1, daysInMonth(baseYear, month - 1), selectedDate.getDate());
  showView("year");
  renderAll();
  const dateInput = el("anniversaryDate");
  const titleInput = el("anniversaryTitle");
  if (dateInput) dateInput.value = `${baseYear}-${pad(month)}-${pad(day)}`;
  if (titleInput) {
    titleInput.value = rule.text?.trim() || "";
    titleInput.focus();
  }
}

function renderAnniversaryList() {
  const node = el("anniversaryList");
  const dateInput = el("anniversaryDate");
  if (!node) return;
  state.calendar ||= { events: [] };
  state.calendar.events ||= [];
  if (dateInput && !dateInput.value) dateInput.value = iso(selectedDate);
  const month = selectedDate.getMonth();
  const events = state.calendar.events
    .filter((event) => parseDate(event.date).getMonth() === month)
    .sort((a, b) => a.date.localeCompare(b.date));
  node.innerHTML = events.length
    ? events.map((event) => `
      <div class="anniversary-item">
        <span>${formatCompactMonthDay(event.date)}</span>
        <strong>${escapeHtml(event.title)}</strong>
        <button type="button" data-anniversary-delete="${escapeAttr(event.id)}" aria-label="기념일 삭제">×</button>
      </div>
    `).join("")
    : `<p class="empty-hint">이 달의 기념일을 추가하세요.</p>`;
  node.querySelectorAll("[data-anniversary-delete]").forEach((button) => {
    button.onclick = () => {
      if (!confirmDelete("이 기념일을 삭제할까요? 일간·주간·월간 달력 반영도 함께 사라집니다.")) return;
      state.calendar.events = state.calendar.events.filter((event) => event.id !== button.dataset.anniversaryDelete);
      saveState({ fastSave: true });
      renderAll();
    };
  });
}

function renderWeek() {
  const weekStart = startOfWeek(selectedDate);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  const weekRange = `${formatShortDate(weekStart)} ~ ${formatShortDate(weekEnd)}`;
  const isKorean = getAppLanguage() === "ko";
  const sameYear = weekStart.getFullYear() === weekEnd.getFullYear();
  const monthLabel = (date, year) => isKorean
    ? (year ? date.getFullYear() + "년 " : "") + (date.getMonth() + 1) + "월"
    : date.toLocaleDateString("en-US", { month: "short", ...(year && { year: "numeric" }) });
  const endLabel = weekStart.getMonth() === weekEnd.getMonth() ? "" : " – " + monthLabel(weekEnd, !sameYear);
  el("weekTitle").textContent = monthLabel(weekStart, true) + endLabel;
  el("weekPrev").setAttribute("aria-label", isKorean ? "이전 주" : "Previous week");
  el("weekNext").setAttribute("aria-label", isKorean ? "다음 주" : "Next week");
  el("weekCalendarToggle").setAttribute("aria-label", isKorean ? `주간 계획 ${weekRange}, 달력에서 주 선택` : `Week Plan ${weekRange}, choose a week from calendar`);

  const days = el("weekDays");
  days.innerHTML = "";
  for (let i = 0; i < 7; i += 1) {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + i);
    const key = iso(date);
    const day = ensureDay(key);
    const tasks = getDayTasks(key).filter(task => task.text?.trim());
    const annotation = getCalendarAnnotation(date);
    const appointments = Object.entries(day.appointments)
      .filter(([, text]) => String(text || "").trim())
      .sort(([a], [b]) => slotToMinutes(a) - slotToMinutes(b));
    const entries = [
      ...appointments.map(([time, text]) => [time, text]),
      ...annotation.events.map(event => [isKorean ? "종일" : "Day", event.label]),
      ...tasks.map(task => [task.priority, task.text]),
    ];
    const card = document.createElement("button");
    card.type = "button";
    card.className = "week-day";
    card.dataset.date = key;
    card.classList.toggle("has-holiday", annotation.hasHoliday);
    if (key === iso(todayInPlanner())) card.setAttribute("aria-current", "date");
    const lines = entries.slice(0, 2).map(([label, text]) =>
      `<span class="agenda-line"><b>${escapeHtml(label)}</b><span>${escapeHtml(text)}</span></span>`
    ).join("");
    card.innerHTML = `
      <time datetime="${key}" aria-label="${formatDate(date)}">
        <span>${isKorean ? "일월화수목금토"[i] : getWeekdayLabel(i)}</span><strong>${date.getDate()}</strong>
      </time>
      <span class="agenda-items">${lines || '<span class="agenda-empty">—</span>'}</span>
      ${entries.length > 2 ? `<span class="agenda-count">+${entries.length - 2}</span>` : ""}
    `;
    card.title = [formatDate(date), annotation.lunarLabel && "음 " + annotation.lunarLabel,
      ...entries.map(([label, text]) => label + " " + text)].filter(Boolean).join("\n");
    card.onclick = () => openDailyPageForDate(date);
    days.appendChild(card);
  }
  if (!el("weekCalendarPopover").hidden) renderWeekCalendar();
  if (isPlannerCalendarOpen("week")) renderPlannerCalendarSheet();
  renderWeeklyDiagnosis();
}

function renderDay(options = {}) {
  const day = ensureDay();
  const editing = (options.preserveFocusedText && isTextEntryPlannerTarget())
    || (!options.forceLists && isAnyPlannerTextEditing());
  const key = iso(selectedDate);
  const dayTitle = el("dayTitle");
  if (dayTitle) {
    dayTitle.classList.remove("slide-out-next", "slide-out-prev");
    renderDailyDateTitle();
  }
  renderDailyTodayButton();
  updateDailyActionAiAvailability();
  if (!editing && purgeMisdatedTaskScheduleArtifacts(day, key) && canPersistDerivedState()) saveState({ fastSave: true });
  if (!editing) renderDayCompass();
  const allTasks = getDayTasks(key);
  const carryovers = getCarryoverTasks(parseDate(key));
  const displayItems = getTaskDisplayItems(day, carryovers);
  const { done, total } = getDailyCompletionSummary(day, key, carryovers, displayItems);
  el("dailyCompletion").textContent = `${done}/${total}`;
  renderDailyPulse(day, allTasks, carryovers, { done, total });
  renderOnboarding(day);
  if (!editing) {
    renderTaskBoard(day, key, displayItems);
    syncVisibleTaskTimeHints(day, carryovers, { dayKey: key });
    renderRepeatPriorityList();
  }
  renderScheduleUnitControls(day);
  if (!editing) renderAppointments(day, key);
  if (getActiveViewName() === "coach") renderCoach();
  bindDayTextFields(day, key);
  if (!el("dailyCalendarPopover").hidden) renderDailyCalendar();
  if (isPlannerCalendarOpen("daily")) renderPlannerCalendarSheet();
  applyDailyEditLock(key);
  scheduleDailyHeaderFit();
  positionDaySwipe();
}

function applyDailyEditLock(dayKey = iso(selectedDate)) {
  const view = el("view-day");
  if (!view) return;
  const locked = isDailyEditLocked(dayKey);
  view.classList.toggle("is-daily-edit-locked", locked);
  view.setAttribute("data-edit-lock", locked ? "locked" : "open");
  view.querySelectorAll([
    "#taskBoard .completion-cycle",
    "#taskBoard .priority-select",
    "#taskBoard .delegate-input",
    "#taskBoard .postpone-date-button",
    "#taskBoard .task-text-input",
    "#taskBoard .delete-row",
    "#taskBoard .task-add-primary",
    "#taskBoard .task-add-repeat",
    "#appointmentList input",
    "#appointmentList textarea",
    "#appointmentList button",
    "[data-day-field]",
    "#memoPage input",
    "#memoPage textarea",
    "#memoPage button",
  ].join(",")).forEach((control) => {
    const isField = control.matches("input, textarea");
    const isCommand = control.matches("button, select");
    if (isField) control.readOnly = locked;
    if (isCommand) control.disabled = locked;
    control.classList.toggle("is-edit-locked", locked);
    if (locked) control.title = "48시간이 지난 기록은 보존 모드입니다.";
    else control.removeAttribute("title");
  });
}

function renderScheduleUnitControls(day = ensureDay()) {
  const unit = normalizeScheduleUnit(day.scheduleUnit || getEffectiveScheduleUnit(iso(selectedDate)));
  el("scheduleUnit30")?.classList.toggle("is-active", unit === "30");
  el("scheduleUnit60")?.classList.toggle("is-active", unit === "60");
  el("scheduleUnit30")?.setAttribute("aria-pressed", String(unit === "30"));
  el("scheduleUnit60")?.setAttribute("aria-pressed", String(unit === "60"));
  const range = el("scheduleRangeLabel");
  if (range) range.textContent = getScheduleRangeLabel(day);
}

function getScheduleRangeLabel(day = ensureDay()) {
  const slots = getScheduleSlotsForDay(day);
  if (!slots.length) return "시작시간 ~ 종료시간";
  const start = slots[0];
  const end = getAppointmentEndLabel(slots.length - 1, 1, slots);
  return `${start} ~ ${end}`;
}

function renderDailyPulse(day, tasks, carryovers, completion) {
  const node = el("dailyPulse");
  if (!node) return;
  const centerButton = node.closest(".daily-pulse-center");
  centerButton?.classList.remove("is-empty");
  const selectedKey = iso(selectedDate);
  const todayKey = iso(todayInPlanner());
  const isPastDate = selectedKey < todayKey;
  const selectedWeather = selectedKey !== todayKey ? getWeatherRecordForDate(selectedKey) : null;
  const weatherRange = selectedWeather ? formatWeatherTemperatureRange(selectedWeather) : "";
  if (isPastDate) {
    centerButton?.setAttribute("aria-label", "선택한 날짜의 날씨 기록 보기");
    const icon = selectedWeather ? getWeatherConditionIcon(selectedWeather) : "◇";
    const summary = selectedWeather?.summary || "날씨 기록 없음";
    const range = weatherRange || selectedWeather?.label || "";
    const label = selectedWeather?.label || "기록";
    node.innerHTML = `
      <div class="pulse-weather-static" role="status" aria-label="선택한 날짜의 날씨">
        <span class="pulse-weather-static-icon" aria-hidden="true">${escapeHtml(icon)}</span>
        <span class="pulse-weather-static-main">${escapeHtml(summary)}</span>
        ${range ? `<small>${escapeHtml(range)}</small>` : ""}
        <em>${escapeHtml(label)}</em>
      </div>
    `;
    renderDailyPulseDetails([
      ["날씨", `${icon} ${summary}`, `${weatherRange ? `최저/최고 ${weatherRange}` : selectedWeather?.label || "저장된 날씨 기록이 없습니다."}`],
    ]);
    return;
  }
  const showDecisions = selectedKey === todayKey;
  centerButton?.classList.toggle("is-empty", !showDecisions);
  centerButton?.setAttribute("aria-label", showDecisions ? "오늘의 대표 결정" : "오늘 실행 요약");
  const labelMarkup = showDecisions
    ? `<span class="daily-decision-label">대표 결정 <span aria-hidden="true">⌄</span></span>`
    : `<span class="pulse-empty" aria-hidden="true"></span>`;
  // Keep a pressed label attached while a background refresh updates Today.
  if (node.innerHTML !== labelMarkup) node.innerHTML = labelMarkup;
  const details = el("dailyPulseDetails");
  if (details?.hidden) {
    details.dataset.projectDecisions = String(showDecisions);
    return;
  }
  const activeTasks = tasks.filter((task) => task.text);
  const carryoverOpen = carryovers.filter((task) => !isCarryoverCompletedOn(task, selectedKey));
  const openTasks = activeTasks.filter((task) => !shouldStrikeTask(task)).length + carryoverOpen.length;
  const nextAppointment = getNextAppointmentSummary(day);
  const coach = buildCoachAnalysis();
  const completionRate = completion.total ? Math.round((completion.done / completion.total) * 100) : 0;
  const coachLabel = coach.severity === "alert" ? "주의" : coach.severity === "warm" ? "조정" : "안정";
  const nextText = nextAppointment.text === "비어 있음" ? "없음" : nextAppointment.text;
  const execution = buildDailyExecutionSignal(day, tasks, carryovers, completion);
  const intelligence = buildDailyIntelligence(buildPlannerContext(selectedKey));
  const pattern = buildPatternSignal(selectedDate);
  const alignment = buildGoalProjectAlignmentSignal(tasks);
  const review = buildDailyReviewSignal(day);
  renderDailyPulseDetails([
    ["오늘 실행", `${completion.done}/${completion.total}`, `${completionRate}% 완료 · 남은 업무 ${openTasks}`],
    ...(selectedWeather ? [["날씨", `${getWeatherConditionIcon(selectedWeather)} ${selectedWeather.summary || "기록"}`, `${weatherRange ? `최저/최고 ${weatherRange}` : selectedWeather.label || "선택 날짜 날씨 기록"}`]] : []),
    ["다음 일정", nextAppointment.time, nextText],
    ["AI 하루 설계", intelligence.blueprint.value, intelligence.blueprint.detail],
    ["시간 부채", intelligence.timeDebt.value, intelligence.timeDebt.detail],
    ["리스크 레이더", intelligence.riskRadar.value, intelligence.riskRadar.detail],
    ["역할 밸런스", intelligence.roleBalance.value, intelligence.roleBalance.detail],
    ["이월 관리", `${carryoverOpen.length}건`, carryoverOpen.length ? "오늘 판단이 필요합니다." : "열린 이월 업무가 없습니다."],
    ["실행 추천", execution.value, execution.detail],
    ["패턴 분석", pattern.value, pattern.detail],
    ["목표 연결", alignment.value, alignment.detail],
    ["하루 회고", review.value, review.detail],
    ["AI 신호", coachLabel, coach.title],
  ], showDecisions);
}

function buildDailyExecutionSignal(day, tasks, carryovers, completion) {
  const context = buildPlannerContext();
  const openA = context.openTasks.filter((task) => task.priority === "A");
  const scheduledTexts = context.appointmentEntries.map((entry) => entry.text).join(" ");
  const unscheduledA = openA.find((task) => task.text && !scheduledTexts.includes(task.text.slice(0, 8)));
  if (unscheduledA) return { value: "A고정", detail: `${unscheduledA.text.slice(0, 16)} 시간 배치` };
  if (carryovers.length >= 3) return { value: "이월정리", detail: `${carryovers.length}건 판단` };
  if (!context.appointmentEntries.length && context.openTasks.length) return { value: "시간배치", detail: "중요업무 1개 배치" };
  if (completion.total && completion.done === completion.total) return { value: "마감", detail: "기록/회고 정리" };
  return { value: "유지", detail: "현재 흐름 유지" };
}

function buildPatternSignal(date = selectedDate) {
  const trend = getRecentTaskTrend(date);
  const weekdayStats = getRecentWeekdayCompletionStats(date);
  if (!trend.total) return { value: "대기", detail: "기록 축적 필요" };
  const best = weekdayStats.find((item) => item.total >= 1);
  if (best) return { value: `${trend.completionRate}%`, detail: `${getWeekdayName(best.day)} 완료율 ${best.rate}%` };
  return { value: `${trend.completionRate}%`, detail: `최근 7일 ${trend.done}/${trend.total}` };
}

function getRecentWeekdayCompletionStats(anchorDate) {
  const stats = getWeekdayIndices().map((day) => ({ day, total: 0, done: 0, rate: 0 }));
  for (let offset = 0; offset < 28; offset += 1) {
    const date = new Date(anchorDate);
    date.setDate(anchorDate.getDate() - offset);
    const tasks = getDayTasks(iso(date)).filter((task) => task.text?.trim());
    const stat = stats[date.getDay()];
    stat.total += tasks.length;
    stat.done += tasks.filter((task) => taskCountsAsCompletedForDay(task, "day", iso(date))).length;
  }
  stats.forEach((item) => {
    item.rate = item.total ? Math.round((item.done / item.total) * 100) : 0;
  });
  return stats.sort((a, b) => b.rate - a.rate || b.total - a.total);
}

function buildGoalProjectAlignmentSignal(tasks = []) {
  const yearGoals = (state.year?.goals || []).filter(Boolean);
  const monthProjects = (ensureMonth().projects || []).filter(Boolean);
  const activeProjects = (state.projects?.items || []).filter((project) => project.status !== "완료");
  const taskText = tasks.map((task) => task.text || "").join(" ");
  const goalHit = yearGoals.find((goal) => tokenOverlap(taskText, goal));
  const projectHit = [...monthProjects, ...activeProjects.map((project) => `${project.name} ${project.nextAction} ${project.goal}`)].find((project) => tokenOverlap(taskText, project));
  if (goalHit && projectHit) return { value: "목표+프로젝트", detail: "오늘 업무와 연결됨" };
  if (goalHit) return { value: "목표", detail: goalHit.slice(0, 18) };
  if (projectHit) return { value: "프로젝트", detail: projectHit.slice(0, 18) };
  if (yearGoals.length || monthProjects.length || activeProjects.length) return { value: "미연결", detail: "A업무와 목표 연결 필요" };
  return { value: "설정필요", detail: "목표/프로젝트 입력" };
}

function buildDailyReviewSignal(day = ensureDay()) {
  const wins = String(day.wins || "").trim();
  const carry = String(day.carry || "").trim();
  const lesson = String(day.lesson || "").trim();
  const count = [wins, carry, lesson].filter(Boolean).length;
  if (count >= 3) return { value: "완료", detail: "성과·이월·개선 기록" };
  if (wins) return { value: `${count}/3`, detail: `성과 기록: ${wins.slice(0, 16)}` };
  if (carry) return { value: `${count}/3`, detail: `내일 첫 행동: ${carry.slice(0, 16)}` };
  if (lesson) return { value: `${count}/3`, detail: `개선점: ${lesson.slice(0, 16)}` };
  return { value: "대기", detail: "마감 전 3줄 회고" };
}

function buildDailyIntelligence(context = buildPlannerContext()) {
  const unscheduledA = getUnscheduledPriorityTasks(context, "A");
  const highImpactTask = unscheduledA[0] || context.openTasks.find((task) => task.priority === "A") || context.openTasks[0] || null;
  const preferredSlot = pickIntelligenceFocusSlot(context);
  const timeDebt = buildTimeDebtSignal(context, unscheduledA);
  const riskRadar = buildRiskRadarSignal(context);
  const roleBalance = buildRoleBalanceSignal(context);
  const priorityShield = buildPriorityShieldSignal(context, unscheduledA);
  const severity = [timeDebt, riskRadar, priorityShield].some((item) => item.severity === "alert")
    ? "alert"
    : [timeDebt, riskRadar, roleBalance, priorityShield].some((item) => item.severity === "warm")
      ? "warm"
      : "calm";
  const blueprint = {
    value: highImpactTask ? `${preferredSlot} 고정` : "정리",
    detail: highImpactTask ? `${stripTaskTimeText(highImpactTask.text).slice(0, 22)}` : "목표 1개를 업무로 내리기",
    task: highImpactTask,
    slot: preferredSlot,
    severity,
  };
  const suggestions = [
    highImpactTask ? `${preferredSlot}에 '${stripTaskTimeText(highImpactTask.text).slice(0, 20)}' 실행 블록 만들기` : "오늘의 핵심 결과 1개를 우선업무로 만들기",
    ...priorityShield.suggestions,
    ...timeDebt.suggestions,
    ...riskRadar.suggestions,
    ...roleBalance.suggestions,
  ].filter(Boolean);
  return {
    severity,
    blueprint,
    timeDebt,
    riskRadar,
    roleBalance,
    priorityShield,
    suggestions: [...new Set(suggestions)].slice(0, 6),
    summary: `설계 ${blueprint.value} · 시간부채 ${timeDebt.value} · 리스크 ${riskRadar.value} · 밸런스 ${roleBalance.value}`,
  };
}

function getUnscheduledPriorityTasks(context, priority = "A") {
  const scheduledTexts = context.appointmentEntries.map((entry) => normalizeSearchText(entry.text)).join(" ");
  return context.openTasks.filter((task) => {
    if (task.priority !== priority || !task.text?.trim()) return false;
    const taskText = normalizeSearchText(stripTaskTimeText(task.text));
    const compact = taskText.slice(0, Math.min(8, taskText.length));
    return compact && !scheduledTexts.includes(compact);
  });
}

function pickIntelligenceFocusSlot(context) {
  const hints = [state.profile?.energyWindow, context.energyWindow].filter(Boolean).join(" ");
  const preferred = /오후/.test(hints)
    ? ["13:30", "14:00", "15:00", "16:00"]
    : /저녁|밤/.test(hints)
      ? ["17:00", "18:00", "19:00"]
      : ["09:00", "09:30", "10:00", "08:30"];
  return preferred.find((slot) => context.freeSlots.includes(slot)) || context.freeSlots.find((slot) => slot >= "09:00") || context.freeSlots[0] || "09:00";
}

function buildTimeDebtSignal(context, unscheduledA = getUnscheduledPriorityTasks(context, "A")) {
  const oldCarryovers = context.carryovers.filter((task) => task.date && dayDistance(parseDate(task.date), context.date) >= 2);
  const unscheduledCount = unscheduledA.length;
  if (oldCarryovers.length >= 2 || unscheduledCount >= 2) {
    return {
      value: `${oldCarryovers.length + unscheduledCount}건`,
      detail: oldCarryovers.length ? `${oldCarryovers[0].text.slice(0, 16)} 재판단` : "A업무 시간 배정 필요",
      severity: "alert",
      suggestions: [
        oldCarryovers[0] ? `시간 부채 정리: '${oldCarryovers[0].text.slice(0, 18)}'을 완료·연기·위임 중 하나로 결정하기` : "",
        unscheduledA[0] ? `A업무 보호: '${stripTaskTimeText(unscheduledA[0].text).slice(0, 18)}'을 시간표에 배치하기` : "",
      ],
    };
  }
  if (context.carryovers.length || unscheduledCount) {
    return {
      value: `${context.carryovers.length + unscheduledCount}건`,
      detail: context.carryovers.length ? "오늘 안에 정리 가능" : "A업무 1개 시간 배치",
      severity: "warm",
      suggestions: [unscheduledA[0] ? `${stripTaskTimeText(unscheduledA[0].text).slice(0, 18)} 시간 배정하기` : "이월 업무 1개만 먼저 정리하기"],
    };
  }
  return { value: "낮음", detail: "업무와 시간 흐름 안정", severity: "calm", suggestions: [] };
}

function buildRiskRadarSignal(context) {
  const moneyRisks = getUpcomingMoneyRisks(context.date, 7);
  const projectRisks = getUpcomingProjectRisks(context.date, 7);
  const denseSchedule = context.appointmentEntries.length >= 5;
  const riskCount = moneyRisks.length + projectRisks.length + (denseSchedule ? 1 : 0);
  if (riskCount >= 3) {
    return {
      value: `${riskCount}개`,
      detail: moneyRisks[0]?.title || projectRisks[0]?.title || "일정 과밀",
      severity: "alert",
      suggestions: [
        moneyRisks[0] ? `Money 리스크: ${moneyRisks[0].title.slice(0, 18)} 확인하기` : "",
        projectRisks[0] ? `프로젝트 리스크: ${projectRisks[0].title.slice(0, 18)} 다음 행동 지정하기` : "",
        denseSchedule ? "일정 과밀: 회의 사이 10분 완충시간 만들기" : "",
      ],
    };
  }
  if (riskCount) {
    return {
      value: `${riskCount}개`,
      detail: moneyRisks[0]?.title || projectRisks[0]?.title || "일정 점검",
      severity: "warm",
      suggestions: [moneyRisks[0] ? `${moneyRisks[0].date.slice(5)} Money 확인` : projectRisks[0] ? `${projectRisks[0].date.slice(5)} 프로젝트 마감 점검` : "일정 완충시간 확보"],
    };
  }
  return { value: "안정", detail: "7일 내 큰 신호 없음", severity: "calm", suggestions: [] };
}

function buildRoleBalanceSignal(context) {
  const text = context.openTasks.map((task) => `${task.text} ${task.priority || ""}`).join(" ");
  const buckets = [
    ["money", "Money", /자금|대금|입금|지출|수입|세금|송금|카드|이자|money/i],
    ["project", "프로젝트", /프로젝트|공사|현장|미팅|계약|개발|관리|보고/i],
    ["health", "건강", /건강|운동|병원|검진|걷기|수면|회복|기도|예배/i],
    ["growth", "성장", /독서|공부|학습|정리|회고|목표|훈련/i],
  ];
  const hits = buckets
    .map(([key, label, pattern]) => ({ key, label, count: (text.match(new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`)) || []).length }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count);
  if (!context.openTasks.length) return { value: "대기", detail: "업무 입력 후 분석", severity: "calm", suggestions: [] };
  if (!hits.length) return { value: "미분류", detail: "태그 연결 약함", severity: "warm", suggestions: ["업무 하나를 목표·Money·프로젝트 중 하나와 연결하기"] };
  const top = hits[0];
  const severity = top.count >= Math.max(4, context.openTasks.length * 0.55) ? "warm" : "calm";
  return {
    value: top.label,
    detail: hits.slice(0, 3).map((item) => `${item.label} ${item.count}`).join(" · "),
    severity,
    suggestions: severity === "warm" ? [`${top.label}에 치우친 하루입니다. 건강·회고·관계 중 1개 균형 행동을 넣기`] : [],
  };
}

function buildPriorityShieldSignal(context, unscheduledA = getUnscheduledPriorityTasks(context, "A")) {
  const aTasks = context.openTasks.filter((task) => task.priority === "A");
  if (aTasks.length >= 4) {
    return {
      value: "과다",
      detail: `A업무 ${aTasks.length}개`,
      severity: "alert",
      suggestions: ["A업무를 2개 이하로 줄이고 나머지는 B 또는 날짜 지정으로 조정하기"],
    };
  }
  if (unscheduledA.length) {
    return {
      value: "미배치",
      detail: `${unscheduledA.length}개 시간표 필요`,
      severity: "warm",
      suggestions: [`${stripTaskTimeText(unscheduledA[0].text).slice(0, 18)}을 시간별 일정에 고정하기`],
    };
  }
  if (aTasks.length) return { value: "보호됨", detail: "A업무 흐름 양호", severity: "calm", suggestions: [] };
  return { value: "없음", detail: "A업무 지정 필요", severity: "warm", suggestions: ["목표와 직접 연결되는 A업무 1개 지정하기"] };
}

function getUpcomingMoneyRisks(anchorDate = selectedDate, days = 7) {
  state.finance ||= createFinanceState();
  normalizeFinanceState(state.finance);
  const start = iso(anchorDate);
  const endDate = new Date(anchorDate);
  endDate.setDate(endDate.getDate() + days);
  const end = iso(endDate);
  const risks = [];
  Object.entries(state.finance.months || {}).forEach(([key, rows]) => {
    rows.forEach((item) => {
      const date = getMoneyItemDate(item, key);
      if (!item.title?.trim() || !date || date < start || date > end || isTaskCompleted(item)) return;
      risks.push({ date, title: item.title, amount: item.amount, source: "month" });
    });
  });
  (state.finance.fixed || []).forEach((item) => {
    if (!item.title?.trim() || !Number(item.dueDay)) return;
    fixedMoneyTaskMonthKeys().forEach((key) => {
      const date = getMoneyItemDate(item, key);
      if (!date || date < start || date > end || !isFixedMoneyActiveForMonth(item, key) || isTaskCompleted(item)) return;
      risks.push({ date, title: item.title, amount: item.amount, source: "fixed" });
    });
  });
  return risks.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
}

function getUpcomingProjectRisks(anchorDate = selectedDate, days = 7) {
  const start = iso(anchorDate);
  const endDate = new Date(anchorDate);
  endDate.setDate(endDate.getDate() + days);
  const end = iso(endDate);
  return (state.projects?.items || [])
    .filter((project) => project.status !== "완료" && project.dueDate && project.dueDate >= start && project.dueDate <= end)
    .map((project) => ({ date: project.dueDate, title: project.title || project.nextAction || "프로젝트", source: "project" }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);
}

function dayDistance(fromDate, toDate) {
  if (Number.isNaN(fromDate?.getTime?.()) || Number.isNaN(toDate?.getTime?.())) return 0;
  const oneDay = 24 * 60 * 60 * 1000;
  const from = new Date(fromDate);
  const to = new Date(toDate);
  from.setHours(0, 0, 0, 0);
  to.setHours(0, 0, 0, 0);
  return Math.max(0, Math.floor((to.getTime() - from.getTime()) / oneDay));
}

function tokenOverlap(source = "", target = "") {
  const sourceText = normalizeSearchText(source);
  const tokens = normalizeSearchText(target)
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2);
  return tokens.some((token) => sourceText.includes(token));
}

function renderDailyPulseDetails(items, showDecisions = false) {
  const node = el("dailyPulseDetails");
  if (!node) return;
  if (!showDecisions && node.dataset.projectDecisions === "true" && !node.hidden) toggleDailyPulseDetails();
  node.dataset.projectDecisions = String(showDecisions);
  node.innerHTML = items.map(([label, value, detail]) => `
    <div class="daily-pulse-detail-item">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value)}</strong>
      <small>${escapeHtml(detail)}</small>
    </div>
  `).join("");
  if (showDecisions && !node.hidden) renderProjectDecisions(node);
}

function toggleDailyPulseDetails() {
  const node = el("dailyPulseDetails");
  const toggle = el("dailyPulseToggle");
  if (!node || !toggle) return;
  const nextHidden = !node.hidden ? true : false;
  node.hidden = nextHidden;
  toggle.setAttribute("aria-expanded", String(!nextHidden));
  if (!nextHidden) {
    const key = iso(selectedDate);
    const day = ensureDay(key);
    const carryovers = getCarryoverTasks(selectedDate);
    renderDailyPulse(day, getDayTasks(key), carryovers, getDailyCompletionSummary(day, key, carryovers));
  }
}

function projectDecisionKey(project) {
  return `project-decision:${encodeURIComponent(project.id)}:${project.decisionText.trim()}`;
}

function renderProjectDecisions(container) {
  container.querySelector(".project-decisions")?.remove();
  const today = todayInPlanner();
  const todayKey = iso(today);
  const lastDay = new Date(today);
  lastDay.setDate(lastDay.getDate() + 6);
  const lastKey = iso(lastDay);
  const decisions = (state.projects?.items || [])
    .filter((project) => project.status !== "완료" && project.decisionText?.trim())
    .map((project) => ({ project, key: projectDecisionKey(project), dueDate: project.decisionDueDate || project.dueDate }))
    .filter(({ dueDate }) => !isValidIsoDate(dueDate) || dueDate <= lastKey)
    .sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"));
  const decisionKeys = new Set(decisions.map(({ key }) => key));
  const registered = new Map();
  const completed = new Set();
  if (decisionKeys.size) {
    for (const [dayKey, day] of Object.entries(state.days || {})) {
      for (const [priority] of priorities) {
        for (const task of day.tasks?.[priority] || []) {
          if (!decisionKeys.has(task.projectTaskId)) continue;
          const previous = registered.get(task.projectTaskId);
          const active = canUpdateProjectLinkedTask({ task });
          if (!previous || (active && !previous.active)
              || (active === previous.active && (dayKey === todayKey || (previous.dayKey !== todayKey && dayKey > previous.dayKey)))) {
            registered.set(task.projectTaskId, { dayKey, taskId: task.id, active });
          }
          if (isTaskCompleted(task)) completed.add(task.projectTaskId);
        }
      }
    }
  }
  const visible = decisions.filter(({ key }) => !completed.has(key));
  const section = document.createElement("section");
  section.className = "project-decisions";
  section.setAttribute("aria-label", "향후 7일 대표 결정");
  section.innerHTML = `
    <div class="project-decisions-heading">
      <h3>대표 결정</h3>
      <small>${formatShortDate(today)}–${formatShortDate(lastDay)} · 기한 경과 및 미정 포함</small>
    </div>
    <small>개인 계획 · 완료 체크는 계약·입금 등 사업 실적을 확인하지 않습니다.</small>
    ${visible.length ? `<ul>${visible.map(({ project, key, dueDate }) => {
      const deadline = isValidIsoDate(dueDate) ? formatShortDate(parseDate(dueDate)) : "미정";
      const overdue = isValidIsoDate(dueDate) && dueDate < todayKey;
      return `<li>
        <div>
          <button class="decision-project-link" type="button" data-decision-project="${escapeAttr(project.id)}">${escapeHtml(projectTitle(project))}</button>
          <strong>${escapeHtml(project.decisionText.trim())}</strong>
          ${project.nextAction?.trim() ? `<small>다음 행동 ${escapeHtml(project.nextAction.trim())}</small>` : ""}
          <small>담당 ${escapeHtml(project.owner?.trim() || "미정")} · 기한 ${escapeHtml(deadline)}${overdue ? " (경과)" : ""}</small>
        </div>
        ${registered.has(key)
          ? `<button class="mini-action project-decision-registered" type="button" data-open-decision="${escapeAttr(project.id)}"
              aria-label="${escapeAttr(projectTitle(project))} 등록한 업무 보기">업무 등록됨 · 바로 보기</button>`
          : `<button class="mini-action decision-add-task" type="button" data-add-decision="${escapeAttr(project.id)}"
              aria-label="${escapeAttr(projectTitle(project))} 대표 결정 A 업무로 올리기">A 업무로 올리기</button>`}
      </li>`;
    }).join("")}</ul>` : `<p>검토할 결정이 없습니다.</p><button class="mini-action decision-project-link" type="button" data-decision-project="">프로젝트에서 등록</button>`}
  `;
  section.querySelectorAll("[data-decision-project]").forEach((button) => {
    button.onclick = () => {
      toggleDailyPulseDetails();
      showView("projects", { render: false });
      if (button.dataset.decisionProject) selectProject(button.dataset.decisionProject, { openDetail: true });
      else renderProjects();
    };
  });
  section.querySelectorAll("[data-add-decision]").forEach((button) => {
    button.onclick = () => {
      const project = state.projects?.items?.find((item) => item.id === button.dataset.addDecision);
      if (!project?.decisionText?.trim() || project.status === "완료" || iso(selectedDate) !== todayKey || guardDailyEdit(todayKey)) return;
      const key = projectDecisionKey(project);
      if (findTaskRecordById(key)) return;
      captureUndo("대표 결정 업무 추가");
      const task = addTaskToDate(todayKey, `대표 결정: ${projectTitle(project)} - ${project.decisionText.trim()}`, "A");
      task.id = key;
      task.projectTaskId = key;
      task.priority = "A";
      saveDailyTaskControlAction("대표 결정 업무 저장 중");
      renderProjectDecisions(container);
      showUndoNotice("대표 결정을 오늘의 A 업무에 올렸습니다.");
    };
  });
  section.querySelectorAll("[data-open-decision]").forEach((button) => {
    button.onclick = () => {
      if (!accountSaveReady || resumeServerValidationRequired || resumeServerValidationPending) {
        let status = section.querySelector("[data-decision-navigation-status]");
        if (!status) {
          status = document.createElement("small");
          status.dataset.decisionNavigationStatus = "true";
          status.setAttribute("role", "status");
          section.appendChild(status);
        }
        status.textContent = "최신 기록 확인 후 다시 열어주세요.";
        return;
      }
      const project = state.projects?.items?.find((item) => item.id === button.dataset.openDecision);
      if (!project?.decisionText?.trim()) return renderProjectDecisions(container);
      const key = projectDecisionKey(project);
      const record = registered.get(key);
      const task = Object.values(state.days[record?.dayKey]?.tasks || {}).flat()
        .find((item) => item.id === record?.taskId && item.projectTaskId === key);
      if (!task || canUpdateProjectLinkedTask({ task }) !== record.active) return renderProjectDecisions(container);
      const findRow = () => Array.from(el("taskBoard")?.querySelectorAll("[data-project-decision-key]") || [])
        .find((row) => row.dataset.projectDecisionKey === key && row.dataset.projectDecisionTaskId === String(record.taskId));
      let row = findRow();
      if (!row && record && isValidIsoDate(record.dayKey)) {
        openDailyPageForDate(parseDate(record.dayKey));
        row = findRow();
      }
      if (!row) return renderProjectDecisions(container);
      if (!container.hidden) toggleDailyPulseDetails();
      if (isMobilePhoneFocusLayout()) setMobileDayFocusMode("tasks");
      scrollDayPanel("main", "auto");
      row.tabIndex = -1;
      row.focus({ preventScroll: true });
      row.scrollIntoView({ block: "center", inline: "nearest", behavior: "auto" });
    };
  });
  container.prepend(section);
}

function getNextAppointmentSummary(day) {
  const slots = getScheduleSlotsForDay(day);
  const entries = slots
    .map((slot, index) => ({ slot, index, text: String(day.appointments?.[slot] || "").trim() }))
    .filter((entry) => entry.text);
  if (!entries.length) return { time: "비어 있음", text: "중요업무를 시간별 일정에 배치하세요" };
  const selectedKey = iso(selectedDate);
  const todayKey = iso(todayInPlanner());
  const now = new Date();
  const anchorMinutes = selectedKey === todayKey ? now.getHours() * 60 + now.getMinutes() : 0;
  const next = entries.find((entry) => {
    const span = getAppointmentSpan(day, entry.slot);
    const endMinutes = slotToMinutes(entry.slot) + span * getScheduleSlotIntervalMinutes(slots);
    return selectedKey === todayKey ? endMinutes > anchorMinutes : slotToMinutes(entry.slot) >= anchorMinutes;
  });
  if (!next) {
    return selectedKey === todayKey
      ? { time: "완료", text: "남은 시간별 일정이 없습니다" }
      : { time: "비어 있음", text: "이 날짜의 다음 일정을 선택하세요" };
  }
  const span = getAppointmentSpan(day, next.slot);
  const end = span > 1 ? `~${getAppointmentEndLabel(next.index, span, slots)}` : "";
  return { time: `${next.slot}${end}`, text: next.text };
}

function slotToMinutes(slot) {
  const [hours, minutes] = String(slot).split(":").map(Number);
  return hours * 60 + minutes;
}

function normalizeSelfAssessment(day = {}) {
  day.selfAssessment ||= {};
  selfAssessmentAxes.forEach((axis) => {
    const score = Number(day.selfAssessment[axis.key]);
    day.selfAssessment[axis.key] = Number.isFinite(score) && score >= 1 && score <= 5 ? score : 0;
  });
  day.selfAssessment.note = String(day.selfAssessment.note || "");
  day.selfAssessment.updatedAt = String(day.selfAssessment.updatedAt || "");
  return day.selfAssessment;
}

function getSelfAssessmentAverage(assessment = {}) {
  const scores = selfAssessmentAxes
    .map((axis) => Number(assessment[axis.key]) || 0)
    .filter((score) => score > 0);
  if (!scores.length) return 0;
  return Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) * 10) / 10;
}

function getSelfAssessmentLabel(axis) {
  return getAppLanguage() === "ko" ? axis.ko : axis.en;
}

function getSelfAssessmentHint(axis) {
  return getAppLanguage() === "ko" ? axis.hintKo : axis.hintEn;
}

function buildDailySelfDiagnosis(day = ensureDay()) {
  const assessment = normalizeSelfAssessment(day);
  const average = getSelfAssessmentAverage(assessment);
  const key = iso(selectedDate);
  const tasks = getDayTasks(key).filter((task) => task.text?.trim());
  const done = tasks.filter((task) => isTaskCompleted(task)).length;
  const scheduleCount = Object.values(day.appointments || {}).filter((value) => String(value || "").trim()).length;
  const scoredAxes = selfAssessmentAxes
    .map((axis) => ({ ...axis, score: Number(assessment[axis.key]) || 0 }))
    .filter((axis) => axis.score > 0);
  const low = [...scoredAxes].sort((a, b) => a.score - b.score)[0];
  const high = [...scoredAxes].sort((a, b) => b.score - a.score)[0];
  const isKorean = getAppLanguage() === "ko";
  if (!scoredAxes.length) {
    return {
      scoreText: isKorean ? "미평가" : "Open",
      summary: isKorean
        ? "오늘을 마칠 때 5개 항목만 빠르게 점검하면 내일의 코칭 정확도가 올라갑니다."
        : "Score five quick signals at the end of the day to improve tomorrow's coaching.",
    };
  }
  const scoreText = `${average}/5`;
  const summary = isKorean
    ? `${high ? getSelfAssessmentLabel(high) : "실행"}이 가장 안정적입니다. ${low && low.score <= 3 ? `${getSelfAssessmentLabel(low)}은 내일 한 단계만 좁혀서 개선하세요.` : "내일은 같은 리듬을 유지하세요."} 완료 ${done}/${tasks.length || 0}, 일정 ${scheduleCount}건입니다.`
    : `${high ? getSelfAssessmentLabel(high) : "Execution"} is strongest. ${low && low.score <= 3 ? `Tighten ${getSelfAssessmentLabel(low)} by one step tomorrow.` : "Keep the rhythm tomorrow."} Completed ${done}/${tasks.length || 0}, ${scheduleCount} scheduled items.`;
  return { scoreText, summary };
}

function renderDailySelfAssessment(day = ensureDay()) {
  const assessment = normalizeSelfAssessment(day);
  const diagnosis = buildDailySelfDiagnosis(day);
  const isKorean = getAppLanguage() === "ko";
  return `
    <details class="daily-self-check" data-daily-self-check>
      <summary class="daily-self-check-head">
        <span>${escapeHtml(isKorean ? "오늘 평가" : "Daily Score")}</span>
        <strong>${escapeHtml(diagnosis.scoreText)}</strong>
      </summary>
      <div class="daily-self-body">
        <div class="daily-self-axis-list">
          ${selfAssessmentAxes.map((axis) => {
            const value = Number(assessment[axis.key]) || 0;
            return `
              <div class="daily-self-axis">
                <div>
                  <b>${escapeHtml(getSelfAssessmentLabel(axis))}</b>
                  <small>${escapeHtml(getSelfAssessmentHint(axis))}</small>
                </div>
                <div class="daily-self-score-buttons" role="group" aria-label="${escapeAttr(getSelfAssessmentLabel(axis))}">
                  ${[1, 2, 3, 4, 5].map((score) => `
                    <button type="button" class="${score === value ? "is-selected" : ""}" data-self-axis="${escapeAttr(axis.key)}" data-self-score="${score}">${score}</button>
                  `).join("")}
                </div>
              </div>
            `;
          }).join("")}
        </div>
        <input class="daily-self-note" type="text" value="${escapeAttr(assessment.note)}" placeholder="${escapeAttr(isKorean ? "오늘 나에게 남길 한 줄" : "One note to yourself")}" data-self-note />
        <p class="daily-self-diagnosis">${escapeHtml(diagnosis.summary)}</p>
      </div>
    </details>
  `;
}

function attachDailySelfAssessmentHandlers(day = ensureDay()) {
  const node = el("onboardingPanel");
  node.querySelectorAll("[data-self-axis]").forEach((button) => {
    button.onclick = () => {
      const assessment = normalizeSelfAssessment(day);
      assessment[button.dataset.selfAxis] = Number(button.dataset.selfScore) || 0;
      assessment.updatedAt = new Date().toISOString();
      saveState({ fastSave: true });
      renderOnboarding(day);
      const card = document.querySelector("[data-daily-self-check]");
      if (card) card.open = true;
    };
  });
  const note = node.querySelector("[data-self-note]");
  if (note) {
    note.onchange = () => {
      const assessment = normalizeSelfAssessment(day);
      assessment.note = note.value;
      assessment.updatedAt = new Date().toISOString();
      saveState({ fastSave: true });
      renderOnboarding(day);
      const card = document.querySelector("[data-daily-self-check]");
      if (card) card.open = true;
    };
  }
}

function buildWeeklyDiagnosis(weekStart = startOfWeek(selectedDate)) {
  const rows = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    const key = iso(date);
    const day = ensureDay(key);
    const tasks = getDayTasks(key).filter((task) => task.text?.trim());
    const completed = tasks.filter((task) => isTaskCompleted(task)).length;
    const important = tasks.filter((task) => task.priority === "A");
    const appointments = Object.values(day.appointments || {}).filter((value) => String(value || "").trim()).length;
    const assessment = normalizeSelfAssessment(day);
    return {
      key,
      date,
      tasks: tasks.length,
      completed,
      important: important.length,
      openImportant: important.filter((task) => !isTaskCompleted(task)).length,
      appointments,
      selfAverage: getSelfAssessmentAverage(assessment),
    };
  });
  const totals = rows.reduce((acc, row) => {
    acc.tasks += row.tasks;
    acc.completed += row.completed;
    acc.important += row.important;
    acc.openImportant += row.openImportant;
    acc.appointments += row.appointments;
    if (row.selfAverage) {
      acc.selfSum += row.selfAverage;
      acc.selfCount += 1;
    }
    return acc;
  }, { tasks: 0, completed: 0, important: 0, openImportant: 0, appointments: 0, selfSum: 0, selfCount: 0 });
  const completionRate = totals.tasks ? Math.round((totals.completed / totals.tasks) * 100) : 0;
  const selfScore = totals.selfCount ? Math.round((totals.selfSum / totals.selfCount) * 10) / 10 : 0;
  const busiest = [...rows].sort((a, b) => b.appointments - a.appointments)[0];
  const weakest = rows.filter((row) => row.tasks).sort((a, b) => (a.completed / a.tasks) - (b.completed / b.tasks))[0];
  const isKorean = getAppLanguage() === "ko";
  const coach = isKorean
    ? `${completionRate < 60 ? "완료율보다 중요한 것은 A업무를 시간표에 먼저 고정하는 것입니다." : "이번 주 실행 흐름은 유지할 만합니다."} ${totals.openImportant ? `미완료 A업무 ${totals.openImportant}건을 다음 주 첫 시간대에 배치하세요.` : "중요 업무의 잔여 부담은 낮습니다."}`
    : `${completionRate < 60 ? "Protect A tasks by placing them on the schedule first." : "The week's execution rhythm is usable."} ${totals.openImportant ? `Place ${totals.openImportant} open A tasks into early time blocks next week.` : "Important-task drag is low."}`;
  const basis = buildCoachingIdentity().criteria.find(item => ["principles", "goals", "mission"].includes(item.id));
  return { rows, totals, completionRate, selfScore, busiest, weakest,
    coach: basis ? `${coach} 등록한 ${basis.label} ‘${basis.text.slice(0, 100)}’와 연결할 다음 행동을 확인하세요.` : coach };
}

function renderWeeklyDiagnosis() {
  const node = el("weeklyDiagnosisPanel");
  if (!node) return;
  const diagnosis = buildWeeklyDiagnosis(startOfWeek(selectedDate));
  const isKorean = getAppLanguage() === "ko";
  const busiestLabel = diagnosis.busiest ? `${formatShortDate(diagnosis.busiest.date)} · ${diagnosis.busiest.appointments}건` : "-";
  const weakestLabel = diagnosis.weakest ? `${formatShortDate(diagnosis.weakest.date)} · ${diagnosis.weakest.completed}/${diagnosis.weakest.tasks}` : "-";
  node.innerHTML = `
    <h3 class="panel-title-row">
      <span>${escapeHtml(isKorean ? "주간 진단" : "Weekly Diagnosis")}</span>
      <strong class="weekly-diagnosis-score">${diagnosis.completionRate}%</strong>
    </h3>
    <div class="weekly-diagnosis-grid">
      <div><small>${escapeHtml(isKorean ? "완료" : "Done")}</small><b>${diagnosis.totals.completed}/${diagnosis.totals.tasks}</b></div>
      <div><small>${escapeHtml(isKorean ? "A 잔여" : "Open A")}</small><b>${diagnosis.totals.openImportant}</b></div>
      <div><small>${escapeHtml(isKorean ? "시간표" : "Schedule")}</small><b>${diagnosis.totals.appointments}</b></div>
      <div><small>${escapeHtml(isKorean ? "자가평가" : "Self")}</small><b>${diagnosis.selfScore ? `${diagnosis.selfScore}/5` : "-"}</b></div>
    </div>
    <div class="weekly-diagnosis-signals">
      <span>${escapeHtml(isKorean ? "가장 바쁜 날" : "Busiest")}: <b>${escapeHtml(busiestLabel)}</b></span>
      <span>${escapeHtml(isKorean ? "조정이 필요한 날" : "Needs adjustment")}: <b>${escapeHtml(weakestLabel)}</b></span>
    </div>
    <p class="weekly-diagnosis-coach">${escapeHtml(diagnosis.coach)}</p>
  `;
}

function renderOnboarding(day) {
  const node = el("onboardingPanel");
  if (!node) return;
  const isToday = iso(selectedDate) === iso(todayInPlanner());
  const steps = getOnboardingSteps(day);
  const preference = localStorage.getItem(ONBOARDING_COLLAPSED_KEY);
  const hasWork = steps.some((step) => ["task", "schedule"].includes(step.action) && step.done);
  node.hidden = !isToday;
  if (node.hidden) return;
  // Choose the automatic layout once per session, not during a first task edit.
  onboardingDefaultCollapsed ??= hasWork;
  const collapsed = preference === "1" || (preference !== "0" && onboardingDefaultCollapsed);
  node.classList.toggle("is-collapsed", collapsed);
  if (collapsed) {
    node.innerHTML = `
      <button class="onboarding-restore" type="button" data-onboarding-toggle aria-expanded="false">
        <span>${escapeHtml(getAppLanguage() === "ko" ? "계획 · 오늘 평가" : "Plan & daily score")}</span>
        <b>${escapeHtml(getAppLanguage() === "ko" ? "열기" : "Open")}</b>
      </button>
    `;
    node.querySelector("[data-onboarding-toggle]")?.addEventListener("click", toggleOnboardingPanel);
    return;
  }
  node.innerHTML = `
    <div>
      <p class="eyebrow">${escapeHtml(getAppLanguage() === "ko" ? "시작" : "Start")}</p>
      <h3>${escapeHtml(getAppLanguage() === "ko" ? "오늘 실행흐름 만들기" : "Build Today")}</h3>
      <p>${escapeHtml(getOnboardingSummary(steps))}</p>
      <div class="onboarding-step-list">
        ${steps.map((step) => `
          <button class="${step.done ? "is-done" : ""}" type="button" data-onboarding-action="${escapeAttr(step.action)}">
            <span>${step.done ? "✓" : "·"}</span>
            <b>${escapeHtml(step.title)}</b>
            <small>${escapeHtml(step.caption)}</small>
          </button>
        `).join("")}
      </div>
      ${renderDailySelfAssessment(day)}
    </div>
    <div class="onboarding-actions">
      <button type="button" data-onboarding-action="${escapeAttr(steps.find((step) => !step.done)?.action || "task")}">다음 단계</button>
      <button type="button" data-onboarding-toggle aria-expanded="true">${escapeHtml(getAppLanguage() === "ko" ? "접기" : "Collapse")}</button>
    </div>
  `;
  node.querySelectorAll("[data-onboarding-action]").forEach((button) => {
    button.onclick = () => handleOnboardingAction(button.dataset.onboardingAction);
  });
  attachDailySelfAssessmentHandlers(day);
  node.querySelector("[data-onboarding-toggle]")?.addEventListener("click", toggleOnboardingPanel);
}

function toggleOnboardingPanel() {
  const collapsed = el("onboardingPanel")?.classList.contains("is-collapsed");
  localStorage.setItem(ONBOARDING_COLLAPSED_KEY, collapsed ? "0" : "1");
  renderOnboarding(ensureDay());
  el("onboardingPanel")?.querySelector(collapsed ? "[data-onboarding-action]" : "[data-onboarding-toggle]")?.focus({ preventScroll: true });
}

function getOnboardingSteps(day = ensureDay()) {
  const week = ensureWeek();
  const isKorean = getAppLanguage() === "ko";
  const hasIdentity = Boolean(state.profile?.personaType || state.profile?.goals || state.foundation?.mission);
  const hasWeek = (week.priorities || []).some((item) => item.text?.trim());
  const hasTasks = getDayTasks(iso(selectedDate)).some((task) => task.text?.trim());
  const hasSchedule = Object.values(day.appointments || {}).some((value) => String(value || "").trim());
  const hasReview = ["wins", "carry", "lesson"].some((field) => String(day[field] || "").trim());
  const hasSelfAssessment = getSelfAssessmentAverage(normalizeSelfAssessment(day)) > 0;
  return isKorean
    ? [
        { action: "foundation", done: hasIdentity, title: "나의 정보", caption: "AI 코칭의 기준" },
        { action: "week", done: hasWeek, title: "주간 초점", caption: "이번 주 핵심" },
        { action: "task", done: hasTasks, title: "우선업무", caption: "오늘 끝낼 일" },
        { action: "schedule", done: hasSchedule, title: "시간별 일정", caption: "언제 할지 배치" },
        { action: "self", done: hasSelfAssessment, title: "오늘 평가", caption: "5가지 30초 점검" },
        { action: "review", done: hasReview, title: "하루 회고", caption: "배운 점 축적" },
      ]
    : [
        { action: "foundation", done: hasIdentity, title: "About Me", caption: "AI's context" },
        { action: "week", done: hasWeek, title: "Week Focus", caption: "This week's key items" },
        { action: "task", done: hasTasks, title: "Top Tasks", caption: "What to finish today" },
        { action: "schedule", done: hasSchedule, title: "Schedule", caption: "When to do it" },
        { action: "self", done: hasSelfAssessment, title: "Daily Score", caption: "Five quick checks" },
        { action: "review", done: hasReview, title: "Daily Review", caption: "Lessons retained" },
      ];
}

function getOnboardingSummary(steps = []) {
  const remain = steps.filter((step) => !step.done);
  if (getAppLanguage() !== "ko") {
    if (!remain.length) return "Your core workflow is ready. Execute and close the day well.";
    return `${remain.length} steps left to connect goals, week focus, today, and review.`;
  }
  if (!remain.length) return "핵심 흐름이 준비되었습니다. 오늘은 실행과 회고만 남기면 됩니다.";
  return `${remain.length}단계만 채우면 목표, 주간 계획, 오늘 실행, 회고가 하나로 연결됩니다.`;
}

function maybeShowDailyOpeningMessage() {
  const node = el("dailyOpeningScreen");
  if (!node || isLocked || isPrivacyBlind) return;
  const todayKey = iso(todayInPlanner());
  if (localStorage.getItem(DAILY_OPENING_SEEN_KEY) === todayKey) return;
  const note = buildDailyOpeningNote(todayKey);
  el("dailyOpeningTitle").textContent = note.title;
  el("dailyOpeningMessage").textContent = note.message;
  el("dailyOpeningSignals").innerHTML = note.signals.map((signal) => `<li>${escapeHtml(signal)}</li>`).join("");
  node.hidden = false;
}

function closeDailyOpeningMessage() {
  const node = el("dailyOpeningScreen");
  if (node) node.hidden = true;
  localStorage.setItem(DAILY_OPENING_SEEN_KEY, iso(todayInPlanner()));
}

function buildDailyOpeningNote(key = iso(todayInPlanner())) {
  const date = parseDate(key);
  const day = ensureDay(key);
  const tasks = getDayTasks(key).filter((task) => task.text?.trim());
  const openTasks = tasks.filter((task) => !shouldStrikeTask(task));
  const highPriorityTasks = openTasks.filter((task) => task.priority === "A");
  const carryovers = getCarryoverTasks(date).filter((task) => !isCarryoverCompletedOn(task, key));
  const appointmentSummary = getNextAppointmentSummary(day);
  const appointments = Object.values(day.appointments || {}).filter((value) => String(value || "").trim());
  const season = getSeasonalContext(date);
  const weekday = getWeekdayName(date.getDay());
  const personaLabel = getPersonaLabel(state.profile);
  const identity = summarizeProfileIdentity(state.profile);
  const topTask = highPriorityTasks[0] || openTasks[0] || null;
  const goals = [state.profile?.goals, state.foundation?.mission, ...(state.year?.goals || [])]
    .filter(Boolean)
    .join(" ")
    .trim();
  const profileSeed = [
    personaLabel,
    identity,
    state.profile?.goals,
    state.profile?.currentChallenges,
    state.profile?.energyWindow,
    state.profile?.healthStatus,
    state.profile?.openingDirection,
  ].filter(Boolean).join("|");
  const hash = hashString(`${key}:${weekday}:${tasks.length}:${carryovers.length}:${appointments.length}:${goals.slice(0, 80)}:${profileSeed}:${topTask?.text || ""}`);
  const praise = buildDailyOpeningPraise({
    hash,
    personaLabel,
    carryovers,
    appointments,
    openTasks,
    goals,
    openingDirection: state.profile?.openingDirection,
  });
  const challenge = dailyChallengeText(openTasks, carryovers, appointments, goals, hash, { topTask, appointmentSummary, personaLabel });
  const firstMove = buildDailyFirstMove({ topTask, appointmentSummary, carryovers, openTasks, goals, hash });
  return {
    title: `${formatCompactOpeningDate(date)} ${season.label} 코칭`,
    message: `${praise} ${season.shortTone} ${firstMove} ${challenge}`,
    signals: [
      `${weekday} 리듬: ${getWeekdayOpeningSignal(date, hash)}`,
      personaLabel ? `사용자 유형: ${personaLabel} 관점으로 오늘의 선택을 좁힙니다.` : "사용자 정보를 채우면 내일의 코칭이 더 정확해집니다.",
      appointments.length
        ? `다음 일정: ${appointmentSummary.time} ${appointmentSummary.text}`
        : "시간별 일정이 비어 있습니다. 중요한 일 하나를 실제 시간에 고정하세요.",
      carryovers.length
        ? `이월 ${carryovers.length}개: 탓할 짐이 아니라 오늘 결정할 재료입니다.`
        : "이월 부담이 낮습니다. 오늘은 새 추진력을 만들기 좋습니다.",
      topTask?.text ? `첫 실행 후보: ${stripTaskTimeText(topTask.text).slice(0, 42)}` : season.signal,
    ],
  };
}

function formatCompactOpeningDate(date) {
  return `${pad(date.getMonth() + 1)}/${pad(date.getDate())}(${getWeekdayLabel(date.getDay())})`;
}

function buildDailyOpeningPraise({ hash, personaLabel, carryovers, appointments, openTasks, goals, openingDirection }) {
  const direction = String(openingDirection || "").trim();
  const firstTaskText = openTasks[0]?.text ? stripTaskTimeText(openTasks[0].text).slice(0, 24) : "";
  const workCue = firstTaskText
    ? `'${firstTaskText}'부터 실제 행동으로 옮기세요.`
    : appointments.length
      ? "가장 가까운 일정을 기준으로 오늘의 흐름을 먼저 잡으세요."
      : "중요한 일 하나를 시간표에 먼저 고정하세요.";
  if (direction) {
    return pickByHash(
      [
        `오늘의 오프닝 방향은 '${direction.slice(0, 36)}'입니다. ${workCue}`,
        `${direction.slice(0, 36)} 이 기준으로 오늘의 선택을 좁히세요. ${workCue}`,
        `사용자가 정한 방향을 먼저 적용합니다. ${direction.slice(0, 36)} ${workCue}`,
      ],
      hash,
    );
  }
  if (carryovers.length >= 5) return "많이 밀린 날일수록 대표님의 판단력은 더 선명해야 합니다.";
  if (appointments.length >= 4) return "일정이 많은 날에도 하루의 주도권은 첫 선택에서 시작됩니다.";
  if (openTasks.length && goals) return `${personaLabel ? `${personaLabel}로서 ` : ""}목표와 오늘의 실행을 연결하려는 태도는 이미 좋은 출발입니다.`;
  return pickByHash(
    [
      `꿈은 막연한 생각이 아니라 오늘의 한 칸에서 검증됩니다. ${workCue}`,
      `계획은 불안을 줄이는 기술입니다. ${workCue}`,
      `근면은 큰 결심보다 반복되는 작은 실행에서 증명됩니다. ${workCue}`,
      `성실은 보이지 않는 시간을 지키는 힘입니다. ${workCue}`,
      `오늘을 기록으로 시작한 것만으로도 이미 방향을 붙든 것입니다. ${workCue}`,
    ],
    hash,
  );
}

function buildDailyFirstMove({ topTask, appointmentSummary, carryovers, openTasks, goals, hash }) {
  if (topTask?.text) return `첫 승부는 '${stripTaskTimeText(topTask.text).slice(0, 28)}'에서 시작하세요.`;
  if (appointmentSummary?.time && appointmentSummary.time !== "비어 있음") return `${appointmentSummary.time} 일정을 기준으로 오전의 여백을 지키세요.`;
  if (carryovers.length) return "먼저 이월된 일 중 버릴 것과 살릴 것을 나누세요.";
  if (openTasks.length) return "가장 작은 업무 하나를 끝내며 흐름을 여세요.";
  if (goals) return "목표와 닿은 행동 하나를 오늘 목록에 올리세요.";
  return pickByHash(["첫 20분을 단단히 여세요.", "작게 시작하고 분명히 끝내세요.", "오늘의 한 칸을 정직하게 채우세요."], hash + 11);
}

function getWeekdayOpeningSignal(date, hash) {
  const day = date.getDay();
  const weekdayMessages = {
    0: ["이번 주를 조용히 설계하기 좋습니다.", "회복과 준비를 같이 잡으면 한 주가 가벼워집니다."],
    1: ["시작이 완벽하지 않아도 방향만 선명하면 됩니다.", "새 일을 늘리기보다 이번 주 첫 결과를 정하세요."],
    2: ["月曜日의 생각을 실행으로 바꾸기 좋은 날입니다.", "오전의 집중 블록 하나가 주중 흐름을 만듭니다."],
    3: ["중간 점검이 성과를 구합니다.", "오늘은 더하기보다 조정이 강한 선택입니다."],
    4: ["마감 전 병목을 발견하기 좋은 날입니다.", "위임·취소·연기를 선명히 할수록 金曜日이 가벼워집니다."],
    5: ["한 주의 끝을 그냥 닫지 말고 결과로 남기세요.", "끝낼 일 하나와 넘길 일 하나를 구분하세요."],
    6: ["정리와 회복이 다음 실행의 연료가 됩니다.", "느린 점검 하나가 다음 주 속도를 만듭니다."],
  };
  return pickByHash(weekdayMessages[day] || weekdayMessages[1], hash + day);
}

function stripTaskTimeText(text = "") {
  return String(text || "")
    .replace(/\((오전|오후)?\s*\d{1,2}(?:(?::|시\s*)[0-5]\d)?\s*(?:분)?\)/g, "")
    .replace(/(^|[^\d])((오전|오후)?\s*\d{1,2}:[0-5]\d)(?!\d)/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function getSeasonalContext(date) {
  const month = date.getMonth() + 1;
  if ([3, 4, 5].includes(month)) {
    return {
      label: "봄",
      tone: "새싹이 조용히 뿌리를 밀어 올리듯, 오늘도 보이지 않는 준비가 성과를 만듭니다.",
      shortTone: "작게 시작해도 흐름은 자랍니다.",
      signal: "계절 감안: 봄의 리듬처럼 작게 시작해 꾸준히 밀고 가기 좋은 날입니다.",
    };
  }
  if ([6, 7, 8].includes(month)) {
    return {
      label: "여름",
      tone: "더운 계절에는 의욕보다 질서가 오래 갑니다.",
      shortTone: "오늘은 의욕보다 질서가 오래 갑니다.",
      signal: "계절 감안: 여름의 열기에는 일을 줄이고 핵심을 선명히 하는 편이 유리합니다.",
    };
  }
  if ([9, 10, 11].includes(month)) {
    return {
      label: "가을",
      tone: "수확의 계절은 한 번의 도약보다 매일의 손질을 기억합니다.",
      shortTone: "정리한 만큼 성과가 또렷해집니다.",
      signal: "계절 감안: 가을의 공기처럼 정리와 수확을 함께 생각하기 좋은 날입니다.",
    };
  }
  return {
    label: "겨울",
    tone: "차가운 계절일수록 따뜻한 원칙 하나가 하루를 붙듭니다.",
    shortTone: "차분한 원칙 하나가 오늘을 붙듭니다.",
    signal: "계절 감안: 겨울의 속도처럼 차분히, 그러나 멈추지 않는 실행이 필요합니다.",
  };
}

function dailyChallengeText(openTasks, carryovers, appointments, goals, hash, context = {}) {
  if (carryovers.length >= 5) return "남길 일과 보낼 일을 분명히 나누세요.";
  if (openTasks.length >= 8) return "A업무 두 개만 남겨도 충분히 강합니다.";
  if (!appointments.length && openTasks.length) return "중요한 일 하나를 시간별 일정에 앉히세요.";
  if (context.topTask?.priority === "A") return "A업무는 생각으로 이기지 말고 시간칸으로 이기세요.";
  if (goals) return "목표와 닿은 작은 행동 하나를 끝내세요.";
  return pickByHash(
    [
      "첫 20분을 성실히 여세요.",
      "걱정보다 실행을 택하세요.",
      "가장 의미 있는 일을 먼저 대하세요.",
    ],
    hash + 7,
  );
}

function pickByHash(items, hash) {
  return items[Math.abs(hash) % items.length];
}

function hashString(value) {
  return Array.from(String(value)).reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) | 0, 0);
}

function renderCoach() {
  bindProfileFields();
  updateCoachTabState();
  const message = el("coachMessage");
  const suggestions = el("coachSuggestions");
  const guide = el("coachGuide");
  const briefing = el("coachBriefing");
  const actionBoard = el("coachActionBoard");
  const reviewBoard = el("coachReviewBoard");
  if (!message || !suggestions || !guide) return;
  const context = buildPlannerContext();
  const analysis = activeCoachSection ? buildSectionCoachAnalysis(activeCoachSection) : buildCoachAnalysis();
  const usage = buildCoachUsageGuide(activeCoachSection || "main");
  guide.innerHTML = `
    <strong>${escapeHtml(usage.title)}</strong>
    <p>${escapeHtml(usage.summary)}</p>
    <ul>
      ${usage.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}
    </ul>
    <small>${escapeHtml(usage.tip)}</small>
  `;
  message.className = `coach-card severity-${analysis.severity}`;
  message.innerHTML = `
    <strong>${escapeHtml(analysis.title)}</strong>
    <p>${escapeHtml(analysis.message)}</p>
    <aside class="identity-coach-note"><strong>나의 기준으로 보기</strong><p>${escapeHtml(identityCoachNote(context).text)}</p><button type="button" data-identity-edit>기준 확인·수정</button></aside>
    ${Array.isArray(analysis.signals) && analysis.signals.length ? `
      <div class="coach-signal-grid" aria-label="AI 분석 신호">
        ${analysis.signals.map(([label, value, detail]) => `
          <span>
            <small>${escapeHtml(label)}</small>
            <b>${escapeHtml(value)}</b>
            <em>${escapeHtml(detail)}</em>
          </span>
        `).join("")}
      </div>
    ` : ""}
    <small>${escapeHtml(analysis.detail)}</small>
  `;
  message.querySelector("[data-identity-edit]").onclick = editCoachingIdentity;
  guide.hidden = activeCoachTab !== "guide";
  message.hidden = activeCoachTab !== "coach";
  if (briefing) {
    const dailyBriefing = buildDailyAutoBriefing(context);
    briefing.hidden = activeCoachTab !== "coach";
    briefing.innerHTML = `
      <div class="coach-briefing-head">
        <span>오늘 자동 정리</span>
        <strong>${escapeHtml(dailyBriefing.headline)}</strong>
      </div>
      <div class="coach-briefing-grid">
        ${dailyBriefing.items.map((item) => `
          <span class="coach-briefing-item severity-${item.severity || "calm"}">
            <small>${escapeHtml(item.label)}</small>
            <b>${escapeHtml(item.value)}</b>
            <em>${escapeHtml(item.detail)}</em>
          </span>
        `).join("")}
      </div>
    `;
  }
  if (actionBoard) {
    const actionItems = buildActionableCoachItems(context).slice(0, 4);
    coachActionRegistry = actionItems;
    actionBoard.hidden = activeCoachTab !== "coach";
    actionBoard.innerHTML = `
      <div class="coach-board-head">
        <span>AI 실행 추천</span>
        <small>선택하면 실제 항목에 반영됩니다.</small>
      </div>
      <div class="coach-action-list">
        ${actionItems.map((item, index) => `
          <button class="coach-action-card" type="button" data-coach-action="${index}">
            <strong>${escapeHtml(item.title)}</strong>
            <span>${escapeHtml(item.detail)}</span>
            <small>${escapeHtml(coachingActionBasis(item.payload?.text || item.detail, context.identity))}</small>
            <em>${escapeHtml(item.cta)}</em>
          </button>
        `).join("")}
      </div>
    `;
    actionBoard.querySelectorAll("[data-coach-action]").forEach((button) => {
      button.onclick = () => applyCoachAction(coachActionRegistry[Number(button.dataset.coachAction)]);
    });
  }
  if (reviewBoard) {
    const review = buildEveningReviewCoach(context);
    reviewBoard.hidden = activeCoachTab !== "coach";
    reviewBoard.innerHTML = `
      <div class="coach-board-head">
        <span>하루 마감 회고</span>
        <small>${escapeHtml(review.timing)}</small>
      </div>
      <p>${escapeHtml(review.summary)}</p>
      <div class="coach-review-actions">
        <button type="button" data-review-action="draft">회고 초안 넣기</button>
        <button type="button" data-review-action="tomorrow">내일 첫 행동 만들기</button>
      </div>
    `;
    reviewBoard.querySelector("[data-review-action='draft']").onclick = () => applyEveningReviewDraft(review);
    reviewBoard.querySelector("[data-review-action='tomorrow']").onclick = () => applyTomorrowFirstAction(review);
  }
  suggestions.innerHTML = "";
  analysis.suggestions.forEach((text) => {
    const item = document.createElement("button");
    item.className = "coach-suggestion";
    item.type = "button";
    item.textContent = text;
    const basis = document.createElement("small");
    basis.className = "identity-action-basis";
    basis.textContent = coachingActionBasis(text, context.identity);
    item.appendChild(basis);
    item.onclick = () => addSuggestedTask(text);
    suggestions.appendChild(item);
  });
  suggestions.hidden = activeCoachTab !== "coach";
}

function updateCoachTabState() {
  document.querySelectorAll("[data-coach-tab]").forEach((button) => {
    const active = button.dataset.coachTab === activeCoachTab;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-selected", String(active));
    button.tabIndex = active ? 0 : -1;
  });
}

function buildCoachUsageGuide(section = "main") {
  if (getAppLanguage() === "ko") {
    const koGuides = {
      main: {
        title: "비욘드 워크 전체 사용법",
        summary: "이 아이콘은 전체 플래너 사용 흐름과 오늘의 코칭을 여는 곳입니다.",
        steps: [
          "먼저 오늘 화면에서 우선업무와 시간별 일정을 정리합니다.",
          "주간, 월간, 프로젝트, 머니는 오늘 업무의 근거가 되는 상위 계획으로 사용합니다.",
          "설정의 사용자 정보를 채울수록 코칭은 더 개인화됩니다.",
          "코칭 탭에서는 미완료, 일정 과밀, 빈 시간, 목표 연결성을 기준으로 다음 행동을 제안합니다.",
        ],
        tip: "처음 사용하는 사용자는 오늘 → 주간 → 머니/프로젝트 순서로 익히는 것이 가장 안정적입니다.",
      },
      day: {
        title: "오늘 화면 사용법",
        summary: "오늘 실행할 일과 시간 배치를 한 화면에서 결정합니다.",
        steps: [
          "중요도 A/B/C를 정하고, 완료·진행중·위임·연기를 명확히 표시합니다.",
          "업무 내용에 10:00처럼 시간을 넣으면 해당 시간별 일정에 자동 반영됩니다.",
          "주간과 메모는 좌우 쓸기 또는 배너 양쪽 버튼으로 이동합니다.",
        ],
        tip: "오늘은 많이 적는 것보다 실제 시간표에 올라간 A업무가 있는지가 중요합니다.",
      },
      tasks: {
        title: "우선업무 사용법",
        summary: "오늘 반드시 처리할 일을 고르고 상태를 관리하는 섹션입니다.",
        steps: [
          "A는 반드시 시간별 일정에 배치할 일, B는 중요하지만 유연한 일, C는 여유가 있을 때 처리할 일입니다.",
          "완료, 취소, 연기, 위임 상태는 붉은 선으로 명확히 구분됩니다.",
          "반복업무는 업무 추가 과정에서 설정하고, 필요 시 반복업무 관리 창에서 수정합니다.",
        ],
        tip: "A업무가 3개를 넘으면 실행률이 떨어지므로 우선순위를 다시 줄이는 것이 좋습니다.",
      },
      schedule: {
        title: "시간별 일정 사용법",
        summary: "중요업무를 실제 시간 칸으로 바꾸는 섹션입니다.",
        steps: [
          "30분 또는 1시간 단위는 설정에서 관리합니다.",
          "일정칸에 입력하면 해당 시간대가 강조되고, 필요한 경우 인접 시간과 병합할 수 있습니다.",
          "우선업무에 시간 표현이 있으면 일정에 자동으로 연결됩니다.",
        ],
        tip: "시간표가 비어 있으면 업무는 계획에 머물 가능성이 큽니다. A업무 하나는 반드시 시간칸에 넣으세요.",
      },
      weather: {
        title: "날씨 코칭 사용법",
        summary: "오늘 날씨를 일정·이동·체력 관리 판단에 반영합니다.",
        steps: [
          "비, 눈, 강풍이 있으면 외부 일정과 이동 시간을 먼저 조정합니다.",
          "더위나 추위가 강하면 회복 시간과 수분, 복장, 실내 대안을 챙깁니다.",
          "날씨 신호는 오늘 우선업무와 시간별 일정 추천에도 함께 반영됩니다.",
        ],
        tip: "날씨는 작은 변수처럼 보여도 일정 지연과 피로를 크게 바꿉니다.",
      },
      week: {
        title: "주간 사용법",
        summary: "이번 주 주요일정과 역할별 핵심행동을 정리합니다.",
        steps: [
          "금주의 주요일정은 체크 전까지 다음 주로 이월됩니다.",
          "개인, 가족, 일, 성장 등 영역별 핵심행동을 1-2개만 잡습니다.",
          "오늘 화면의 주간 버튼이나 좌우 쓸기로 빠르게 확인합니다.",
        ],
        tip: "주간 계획은 많은 목표보다 오늘로 내려올 수 있는 행동이어야 합니다.",
      },
      memo: {
        title: "메모 사용법",
        summary: "회의, 결정, 배운 점, 내일 넘길 일을 기록하는 섹션입니다.",
        steps: [
          "메모 페이지에는 자유 기록을 남깁니다.",
          "일일 기록에는 오늘의 결정, 진행, 배운 점을 짧게 정리합니다.",
          "검색/질문에서 메모 내용도 함께 검색할 수 있습니다.",
        ],
        tip: "결정과 후속조치를 분리해서 적으면 나중에 검색 가치가 커집니다.",
      },
      foundation: {
        title: "사용자 설정 사용법",
        summary: "AI가 사용자의 일, 목표, 하루 습관, 건강 상태를 이해하는 기준 정보입니다.",
        steps: [
          "가장 가까운 모습, 요즘 하는 일, 연령대만 먼저 입력합니다.",
          "올해 바꾸고 싶은 것과 요즘 신경 쓰이는 일을 보강합니다.",
          "건강·운동 정보는 무리 없는 일정 조정과 코칭에 활용됩니다.",
        ],
        tip: "사용자 정보가 구체적일수록 AI 추천은 일반론에서 벗어납니다.",
      },
      year: {
        title: "연간 계획 사용법",
        summary: "올해 반드시 남길 결과와 큰 방향을 정리합니다.",
        steps: [
          "연간 목표는 3-5개 이내로 압축합니다.",
          "목표마다 이번 달 행동으로 내려올 수 있는 표현을 씁니다.",
          "추상적인 문장은 월간·주간 계획에서 실행 단위로 바꿉니다.",
        ],
        tip: "연간 목표는 오늘 업무를 거절하는 기준으로도 작동해야 합니다.",
      },
      month: {
        title: "월간 계획 사용법",
        summary: "월간 초점, 달력, 기념일, 주요 마감을 관리합니다.",
        steps: [
          "월간 초점은 이번 달 가장 중요한 결과 하나를 적습니다.",
          "기념일과 주요 마감은 일간·주간 달력에 함께 반영됩니다.",
          "월 제목이나 화살표로 월을 이동합니다.",
        ],
        tip: "월간 계획은 주간과 오늘 업무로 내려올 때 의미가 생깁니다.",
      },
      projects: {
        title: "프로젝트 사용법",
        summary: "프로젝트 목록과 세부 실행, 자금 흐름을 연결합니다.",
        steps: [
          "프로젝트 목록에서 항목을 선택하면 세부 페이지가 열립니다.",
          "다음 행동, 담당, 일정, 예산을 기록합니다.",
          "프로젝트 자금 항목은 예상 수입·비용 흐름을 확인하는 데 사용합니다.",
        ],
        tip: "프로젝트는 반드시 다음 행동 하나가 오늘 업무로 내려와야 진행됩니다.",
      },
      finance: {
        title: "머니 사용법",
        summary: "반복지출, 수입, 자금 이슈를 일정과 우선업무에 연결합니다.",
        steps: [
          "반복지출은 시작일과 도래일을 기준으로 우선업무에 올라옵니다.",
          "금액은 설정에서 보이기/감추기를 선택할 수 있습니다.",
          "항목을 클릭하면 머니 섹션에서 세부 내용을 관리합니다.",
        ],
        tip: "머니 항목은 한 달 이내에 실제 확인할 이슈만 우선업무에 올리는 것이 적절합니다.",
      },
      sheets: {
        title: "시트 사용법",
        summary: "반복 양식, 비교표, 체크리스트를 자유롭게 만드는 공간입니다.",
        steps: [
          "목록에서 시트를 선택하면 오른쪽으로 상세 화면이 열립니다.",
          "행·열 제목을 선택하고 경계선을 드래그해 크기를 조정합니다.",
          "필요한 경우 템플릿으로 새 시트를 시작합니다.",
        ],
        tip: "시트는 플래너의 보조 도구입니다. 핵심 업무는 오늘과 프로젝트에 남기는 것이 좋습니다.",
      },
    };
    return koGuides[section] || koGuides.day;
  }
  const guides = {
    main: {
      title: "Beyond Work 전체 사용법",
      summary: "이 아이콘은 전체 플래너의 사용 흐름과 오늘의 코칭을 여는入口입니다.",
      steps: [
        "먼저 Today에서 Top Tasks와 Schedule을 정리합니다.",
        "Weekly, Month, Projects, Money는 오늘 업무의 근거가 되는 상위 계획으로 사용합니다.",
        "설정의 사용자 정보를 채울수록 코칭은 더 개인화됩니다.",
        "코칭 탭에서는 미완료, 일정 과밀, 빈 시간, 목표 연결성을 기준으로 다음 행동을 제안합니다.",
      ],
      tip: "처음 사용하는 사용자는 Today → Weekly → Money/Projects 순서로 익히는 것이 가장 안정적입니다.",
    },
    day: {
      title: "Today 사용법",
      summary: "오늘 실행할 일과 시간 배치를 한 화면에서 결정합니다.",
      steps: [
        "A/B/C 중요도를 정하고, 완료·진행중·위임·연기를 명확히 표시합니다.",
        "업무 내용에 10:00처럼 시간을 넣으면 해당 시간별 일정에 자동 반영됩니다.",
        "Weekly와 Memo는 좌우 스와이프 또는 배너 양쪽 버튼으로 이동합니다.",
      ],
      tip: "오늘은 많이 적는 것보다 실제 시간표에 올라간 A업무가 있는지가 중요합니다.",
    },
    tasks: {
      title: "Top Tasks 사용법",
      summary: "오늘 반드시 처리할 일을 선별하고 상태를 관리하는 섹션입니다.",
      steps: [
        "A는 반드시 시간별 일정에 배치할 일, B는 중요하지만 유연한 일, C는 여유가 있을 때 처리할 일입니다.",
        "완료, 취소, 연기, 위임 상태는 붉은 선으로 명확히 구분됩니다.",
        "반복업무는 업무 추가 과정에서 설정하고, 필요 시 반복업무 관리 창에서 수정합니다.",
      ],
      tip: "A업무가 3개를 넘으면 실제 실행률이 떨어지므로 우선순위를 다시 줄이는 것이 좋습니다.",
    },
    schedule: {
      title: "Schedule 사용법",
      summary: "중요업무를 실제 시간 블록으로 바꾸는 섹션입니다.",
      steps: [
        "30분 또는 1시간 단위는 설정에서 관리합니다.",
        "일정칸에 입력하면 해당 시간대가 강조되고, 필요한 경우 인접 시간과 병합할 수 있습니다.",
        "우선업무에 시간 표현이 있으면 일정에 자동으로 연결됩니다.",
      ],
      tip: "시간표가 비어 있으면 업무는 계획에 머물 가능성이 큽니다. A업무 하나는 반드시 시간칸에 넣으세요.",
    },
    week: {
      title: "Weekly Focus 사용법",
      summary: "이번 주 주요일정과 역할별 핵심행동을 정리합니다.",
      steps: [
        "금주의 주요일정은 체크 전까지 다음 주로 이월됩니다.",
        "개인, 가족, 일, 성장 등 역할별 핵심행동을 1-2개만 잡습니다.",
        "오늘 섹션의 Weekly 버튼이나 좌우 스와이프로 빠르게 확인합니다.",
      ],
      tip: "주간 계획은 많은 목표보다 오늘로 내려올 수 있는 행동이어야 합니다.",
    },
    memo: {
      title: "Memo 사용법",
      summary: "회의, 결정, 배운 점, 내일 넘길 일을 기록하는 섹션입니다.",
      steps: [
        "메모 페이지에는 자유 기록을 남깁니다.",
        "Daily Note에는 오늘의 결정, 진행, 배운 점을 짧게 정리합니다.",
        "검색/질문에서 메모 내용도 함께 검색할 수 있습니다.",
      ],
      tip: "결정과 후속조치를 분리해서 적으면 나중에 검색 가치가 커집니다.",
    },
    foundation: {
      title: "About Me 사용법",
      summary: "AI가 사용자의 정체성, 목표, 리듬을 이해하는 기준 정보입니다.",
      steps: [
        "사용자 유형, 직업, 역할, 목표를 먼저 입력합니다.",
        "현재 과제, 강점, 리스크, 에너지 시간대를 보강합니다.",
        "건강·운동 정보는 무리 없는 일정 조정과 코칭에 활용됩니다.",
      ],
      tip: "사용자 정보가 선명할수록 AI 추천은 일반론에서 벗어납니다.",
    },
    year: {
      title: "Year Plan 사용법",
      summary: "올해 반드시 남길 결과와 큰 방향을 정리합니다.",
      steps: [
        "연간 목표는 3-5개 이내로 압축합니다.",
        "목표마다 이번 달 행동으로 내려올 수 있는 표현을 씁니다.",
        "추상적인 문장은 월간·주간 계획에서 실행 단위로 바꿉니다.",
      ],
      tip: "연간 목표는 오늘 업무를 거절하는 기준으로도 작동해야 합니다.",
    },
    month: {
      title: "Month Plan 사용법",
      summary: "월간 초점, 달력, 기념일, 주요 마감을 관리합니다.",
      steps: [
        "월간 초점은 이번 달 가장 중요한 결과 하나를 적습니다.",
        "기념일과 주요 마감은 일간·주간 달력에 함께 반영됩니다.",
        "월 제목이나 화살표로 월을 이동합니다.",
      ],
      tip: "월간 계획은 주간과 오늘 업무로 내려올 때 의미가 생깁니다.",
    },
    projects: {
      title: "Projects 사용법",
      summary: "프로젝트 목록과 세부 실행, 자금 시뮬레이션을 연결합니다.",
      steps: [
        "프로젝트 목록에서 항목을 선택하면 세부 페이지가 열립니다.",
        "다음 행동, 담당, 일정, 예산을 기록합니다.",
        "프로젝트 자금 항목은 예상 수입·비용 흐름을 확인하는 데 사용합니다.",
      ],
      tip: "프로젝트는 반드시 다음 행동 하나가 오늘 업무로 내려와야 진행됩니다.",
    },
    finance: {
      title: "Money 사용법",
      summary: "반복지출, 수입, 자금 이슈를 일정과 우선업무에 연결합니다.",
      steps: [
        "반복지출은 시작일과 도래일을 기준으로 우선업무에 올라옵니다.",
        "금액은 설정에서 보이기/감추기를 선택할 수 있습니다.",
        "항목을 클릭하면 Money 섹션에서 세부 내용을 관리합니다.",
      ],
      tip: "Money 항목은 한 달 이내에 실제 확인할 이슈만 우선업무에 올리는 것이 적절합니다.",
    },
    sheets: {
      title: "Sheets 사용법",
      summary: "반복 양식, 비교표, 체크리스트를 자유롭게 만드는 공간입니다.",
      steps: [
        "목록에서 시트를 선택하면 오른쪽으로 상세 화면이 열립니다.",
        "행·열 제목을 선택하고 경계선을 드래그해 크기를 조정합니다.",
        "필요한 경우 템플릿으로 새 시트를 시작합니다.",
      ],
      tip: "시트는 플래너의 보조 도구입니다. 핵심 업무는 Today와 Projects에 남기는 것이 좋습니다.",
    },
  };
  return guides[section] || guides.day;
}

function bindProfileFields() {
  document.querySelectorAll("[data-profile-field]").forEach((field) => {
    const key = field.dataset.profileField;
    field.value = state.profile?.[key] || "";
    field.oninput = (event) => {
      state.profile ||= {};
      state.profile[key] = field.value;
      saveState();
      renderCoachingIdentityCard();
      updateCoachBubble();
      if (event.inputType === "insertLineBreak") renderCoach();
    };
    field.onkeydown = (event) => {
      if (event.key === "Enter" && (field.tagName !== "TEXTAREA" || event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        field.blur();
        renderCoach();
      }
    };
  });
  bindProfileMultiFields();
}

function bindProfileMultiFields() {
  document.querySelectorAll("[data-profile-multi]").forEach((group) => {
    const key = group.dataset.profileMulti;
    const values = Array.isArray(state.profile?.[key]) ? state.profile[key] : [];
    group.querySelectorAll("input[type='checkbox']").forEach((checkbox) => {
      checkbox.checked = values.includes(checkbox.value);
      checkbox.onchange = () => {
        state.profile ||= {};
        state.profile[key] = Array.from(group.querySelectorAll("input[type='checkbox']:checked")).map((input) => input.value);
        saveState();
        renderCoach();
      };
    });
  });
}

// A small projection of user-authored fields, computed only when requested.
// No inferred traits, new persistence format, startup fetch or background scan.
function buildCoachingIdentity() {
  const p = state.profile || {}, f = state.foundation || {};
  const text = value => typeof value === "string" ? value.trim() : "";
  const join = values => values.filter(value => typeof value === "string" && value.trim()).join(" · ");
  const definitions = [
    ["role", "역할", join([getPersonaLabel(p), p.personaCustom, p.job, p.roles,
      ...(Array.isArray(f.roles) ? f.roles : []).filter(role => role && (text(role.goal) || text(role.renewal))).slice(0, 3).map(role => join([role.role, role.goal]))])],
    ["mission", "사명", text(f.mission)],
    ["values", "가치", join((Array.isArray(f.values) ? f.values : []).slice(0, 5))],
    ["goals", "목표", join([p.goals, ...(Array.isArray(state.year?.goals) ? state.year.goals : []).slice(0, 3)])],
    ["principles", "결정 기준", text(p.decisionPrinciples)],
    ["challenges", "현재 과제", text(p.currentChallenges)],
    ["style", "코칭 방식", text(p.coachingStyle)],
    ["energy", "집중 시간", text(p.energyWindow)],
  ];
  return {version: 1, criteria: definitions.filter(([, , value]) => value).map(([id, label, value]) => ({id, label, text: value.slice(0, 240), ...(value.length > 240 ? {partial: true} : {})}))};
}

function coachingIdentityKey(identity = buildCoachingIdentity()) {
  return JSON.stringify(identity);
}

function editCoachingIdentity() {
  showView("foundation"); setSettingsTab("user"); renderAll();
  const field = document.querySelector('[data-profile-field="decisionPrinciples"]');
  for (let parent = field?.parentElement; parent; parent = parent.parentElement) {
    if (parent.tagName === "DETAILS") parent.open = true;
  }
  field?.scrollIntoView({block: "center"}); field?.focus({preventScroll: true});
}

function renderCoachingIdentityCard() {
  const card = el("coachingIdentityCard");
  if (!card || !document.body?.dataset || getActiveViewName() !== "foundation") return;
  const identity = buildCoachingIdentity();
  const localOnly = Boolean(document.documentElement?.dataset?.freeBuild);
  const primary = [...new Set(["role", "goals", "principles", ...identity.criteria.map(item => item.id)])]
    .map(id => identity.criteria.find(item => item.id === id)).filter(Boolean).slice(0, 3);
  const rows = (items, short = false) => `<dl>${items.map(item => `<div><dt>${escapeHtml(item.label)}</dt><dd>${escapeHtml(short && item.text.length > 64 ? item.text.slice(0, 64) + "…" : item.text)}</dd></div>`).join("")}</dl>`;
  card.innerHTML = `<div class="identity-card-heading"><strong>나의 기준</strong><button type="button" data-identity-edit>기준 수정</button></div>
    <p>${localOnly ? "내 계획에서 중요하게 지킬 내용을 한눈에 확인합니다." : "직접 입력한 역할·목표·결정 기준을 AI 코칭에 함께 사용합니다."}</p>
    ${identity.criteria.length ? `${rows(primary, true)}<details><summary>${localOnly ? "등록한" : "코칭에 사용할"} 전체 기준 ${identity.criteria.length}개 확인</summary>${rows(identity.criteria)}</details>`
      : '<p class="identity-empty">지금 가장 중요하게 지키고 싶은 기준 한 가지는 무엇인가요?</p>'}
    ${identity.criteria.some(item => item.partial) ? `<p>${localOnly ? "긴 내용은 앞부분만 표시합니다. 원본 입력은 그대로 보관합니다." : "긴 항목은 앞 240자만 공유합니다. 중요한 기준이 빠지지 않도록 짧게 정리해주세요."}</p>` : ""}
    <button type="button" data-identity-coach>이 기준으로 코칭 보기</button>`;
  card.querySelector("[data-identity-edit]").onclick = editCoachingIdentity;
  card.querySelector("[data-identity-coach]").onclick = () => openSectionCoach("day");
}

function matchCoachingIdentity(task, identity = buildCoachingIdentity()) {
  const value = String(task?.text || "").toLowerCase().replace(/\s+/g, " ");
  const cache = matchCoachingIdentity.cache ||= new WeakMap();
  let matchers = cache.get(identity);
  if (!matchers) {
    matchers = ["principles", "goals", "mission", "values", "challenges", "role"].map(id => identity.criteria.find(item => item.id === id)).filter(Boolean)
      .map(criterion => ({criterion, tokens: (criterion.text.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || [])
        .filter(word => !["그리고", "위해서", "중요한", "지키기", "합니다", "하기"].includes(word))}));
    cache.set(identity, matchers);
  }
  for (const {criterion, tokens} of matchers) {
    const token = tokens.find(word => !["금지", "않기", "않는", "말기", "제외"].includes(word) && value.includes(word));
    if (token) return {criterion, token, review: /금지|하지\s*않|하지\s*말|피하|제외|중단|\b(?:no|never|avoid|not)\b/i.test(criterion.text)};
  }
  return null;
}

function rankTasksForIdentity(tasks, identity) {
  // Preserve user-set importance; identity is a tie-breaker, never a task edit.
  if (!identity.criteria.length) return tasks;
  return tasks.map((task, index) => ({task, index, hit: matchCoachingIdentity(task, identity)}))
    .sort((a, b) => (a.task.priority || "B").localeCompare(b.task.priority || "B") ||
      (b.hit ? b.hit.review ? -1 : 1 : 0) - (a.hit ? a.hit.review ? -1 : 1 : 0) || a.index - b.index)
    .map(item => item.task);
}

function identityCoachNote(context) {
  const identity = context.identity || buildCoachingIdentity();
  const task = context.openTasks.find(item => matchCoachingIdentity(item, identity));
  const match = task && matchCoachingIdentity(task, identity);
  const principle = identity.criteria.find(item => item.id === "principles");
  if (match) return {task: match.review ? null : task, text: `${identity.criteria.some(item => item.partial) ? "긴 기준은 앞부분만 참고했습니다. " : ""}${principle ? `결정 기준 ‘${principle.text.slice(0, 100)}’. ` : ""}${match.criterion.label} ‘${match.criterion.text.slice(0, 64)}’와 업무 ‘${task.text.slice(0, 64)}’에 공통 표현 ‘${match.token}’가 있습니다. ${match.review ? "제한한 일일 수 있어 기준과의 충돌 여부를 확인해주세요." : "연결 후보이므로 결정 기준과 맞는지 확인하세요."}`};
  return {task: null, text: identity.criteria.length
    ? `등록한 기준: ${identity.criteria[0].text.slice(0, 100)}. 오늘 어떤 업무와 연결할지 확인해주세요. 아래 추천은 업무·일정 규칙에 따른 제안입니다.`
    : "지금 가장 중요하게 지키고 싶은 기준 한 가지는 무엇인가요? 나의 정보에 입력하면 코칭에 함께 사용합니다."};
}

function coachingActionBasis(text, identity) {
  const hit = matchCoachingIdentity({text}, identity);
  return hit ? `${hit.criterion.label} ‘${hit.criterion.text.slice(0, 64)}’ · ${hit.review ? "충돌 여부 확인 필요" : "단어 연결 후보"}`
    : "업무·일정 규칙 기반 제안 · 기준과의 연결은 확인 필요";
}

function renderIdentityBasisHtml(identity, basis = []) {
  if (!identity?.criteria?.length) return '<small class="identity-answer-basis">등록한 나의 기준이 없습니다. 나의 정보에 중요한 기준 한 가지를 입력해주세요.</small>';
  const valid = Array.isArray(basis) ? basis.slice(0, 3).filter(item => item && identity?.criteria?.some(c => c.id === item.criterionId)) : [];
  if (!valid.length) return '<small class="identity-answer-basis">나의 기준을 전달했지만 답변의 연결 근거는 확인되지 않았습니다.</small>';
  return `<details class="identity-answer-basis"><summary>나의 기준 · 추천 근거 ${valid.length}개</summary>${valid.map(item => {
    const criterion = identity.criteria.find(c => c.id === item.criterionId);
    return `<p><strong>${escapeHtml(criterion.label)}: ${escapeHtml(criterion.text)}</strong><br>${escapeHtml(item.reason || "")}${item.evidence ? `<br>기록: ${escapeHtml(item.evidence)}` : ""}<br>${item.status === "aligned" ? "AI가 연결한 제안 · 최종 확인 필요" : "기준과 맞는지 확인 필요"}</p>`;
  }).join("")}</details>`;
}

function buildCoachAnalysis() {
  const context = buildPlannerContext();
  const { openTasks, doneTasks, carryovers, appointmentEntries, goals, trend, freeSlots, highPriorityOpen, identitySummary, personaLabel, personaGuidance, coachingStyle, currentChallenges, healthSummary, exerciseLimits, weatherAdvice, weather } = context;
  const intelligence = buildDailyIntelligence(context);
  let severity = "calm";
  let title = "오늘의 선택을 또렷하게 만들 시간입니다.";
  let message = "역할, 목표, 오늘의 우선업무가 서로 이어지도록 한 가지 중요한 결과를 먼저 고르세요.";
  if (intelligence.severity === "alert") {
    severity = "alert";
    title = "오늘은 실행보다 먼저 구조를 바로잡아야 합니다.";
    message = `${intelligence.riskRadar.value !== "안정" ? `리스크 ${intelligence.riskRadar.value}, ` : ""}시간 부채 ${intelligence.timeDebt.value}가 감지됩니다. ${intelligence.blueprint.value}을 기준으로 A업무를 시간표에 고정하고, 나머지는 연기·위임·취소로 정리하세요.`;
  } else if (carryovers.length >= 4 || openTasks.length >= 8) {
    severity = "alert";
    title = "업무가 과밀합니다. 오늘은 줄이는 결단이 성과입니다.";
    message = `열린 업무 ${openTasks.length}개, 이월 ${carryovers.length}개가 보입니다. A업무 1-2개만 시간별 일정에 고정하고 나머지는 연기·위임·취소로 정리하세요.`;
  } else if (intelligence.severity === "warm") {
    severity = "warm";
    title = "오늘의 실행 설계를 조금 더 선명하게 만들 수 있습니다.";
    message = `${intelligence.summary}. ${intelligence.blueprint.detail}을 먼저 시간칸에 앉히면 오늘의 판단 부담이 줄어듭니다.`;
  } else if (!appointmentEntries.length && openTasks.length > 0) {
    severity = "warm";
    title = "업무는 있지만 시간이 비어 있습니다.";
    message = "중요업무 한 개를 시간별 일정에 실제 블록으로 배치하면 오늘의 실행 확률이 크게 올라갑니다.";
  } else if (!highPriorityOpen && goals) {
    severity = "warm";
    title = "목표와 직접 연결된 A업무가 필요합니다.";
    message = "바쁜 일보다 방향을 만드는 일을 하나 고르세요. 오늘의 작은 A업무가 주간 흐름을 바꿉니다.";
  } else if (doneTasks.length >= 3) {
    title = "좋은 추진력이 보입니다.";
    message = `최근 흐름까지 보면 완료율이 ${trend.completionRate}%입니다. 지금은 새 일을 늘리기보다 마감 기록과 다음 첫 행동을 정리하기 좋은 타이밍입니다.`;
  } else if (freeSlots.length >= 5) {
    title = "오늘은 깊게 일할 여지가 있습니다.";
    message = "비어 있는 시간대가 있습니다. 중요한 업무 하나를 60-90분 블록으로 묶어 집중 시간을 만드세요.";
  }
  if (currentChallenges && severity !== "alert") {
    message += ` 지금 적어 둔 현재 과제는 '${currentChallenges.slice(0, 28)}'입니다. 오늘의 선택 하나가 이 부담을 조금 줄이는 방향이면 좋겠습니다.`;
  }
  if (personaGuidance) {
    message += ` ${personaLabel} 관점에서는 ${personaGuidance}`;
  }
  if (healthSummary) {
    message += exerciseLimits
      ? " 건강 정보가 있으므로 오늘 활동은 무리보다 안전한 지속성을 우선으로 잡겠습니다."
      : " 건강 리듬도 함께 보겠습니다. 짧은 신체 활동을 시간별 일정에 넣으면 집중 회복에 도움이 됩니다.";
  }
  if (weatherAdvice) {
    message += ` ${weatherAdvice}`;
  }
  if (/단호|직설|강하게/.test(coachingStyle)) {
    message += " 결론은 단순합니다. 덜 중요한 일은 과감히 뒤로 보내고, 가장 중요한 한 칸을 반드시 지키세요.";
  } else if (/격려|따뜻|칭찬/.test(coachingStyle)) {
    message += " 이미 기록하고 조정하려는 태도 자체가 좋은 출발입니다. 오늘은 작아도 끝나는 승리를 만드세요.";
  } else if (/숫자|데이터|분석/.test(coachingStyle)) {
    message += ` 현재 지표는 완료 ${doneTasks.length}개, 열린 업무 ${openTasks.length}개, 일정 ${appointmentEntries.length}개입니다.`;
  }
  const identityNote = identityCoachNote(context);
  if (identityNote.task) message = `등록한 기준과 연결할 후보는 ‘${identityNote.task.text.slice(0, 48)}’입니다. ${message}`;
  const suggestions = [...new Set([...intelligence.suggestions, ...generateTaskSuggestions(context)])].slice(0, 6);
  return {
    severity,
    title,
    message,
    detail: `${identitySummary || personaLabel || "사용자 정보"}${healthSummary ? ` · 건강: ${healthSummary}` : ""}${weather?.status === "ready" ? ` · 날씨: ${weather.summary}${Number.isFinite(Number(weather.temp)) ? ` ${Math.round(Number(weather.temp))}도` : ""}` : ""} · 최근 7일 완료율 ${trend.completionRate}% · 오늘 일정 ${appointmentEntries.length}개 · 이월 ${carryovers.length}개 · ${intelligence.summary}`,
    suggestions,
    signals: [
      ["AI 하루 설계", intelligence.blueprint.value, intelligence.blueprint.detail],
      ["시간 부채", intelligence.timeDebt.value, intelligence.timeDebt.detail],
      ["CEO 리스크", intelligence.riskRadar.value, intelligence.riskRadar.detail],
      ["역할 밸런스", intelligence.roleBalance.value, intelligence.roleBalance.detail],
      ["날씨 변수", weather?.status === "ready" ? `${weather.summary}${Number.isFinite(Number(weather.temp)) ? ` ${Math.round(Number(weather.temp))}도` : ""}` : "확인 중", weatherAdvice || "날씨 정보를 일정 코칭에 반영합니다."],
    ],
  };
}

function buildSectionCoachAnalysis(section = "day") {
  const context = buildPlannerContext();
  const labels = {
    foundation: "About Me",
    year: "Year Plan",
    month: "Month Plan",
    week: "Week Plan",
    tasks: "Top Tasks",
    schedule: "Schedule",
    weather: "Weather",
    memo: "메모 페이지",
    projects: "프로젝트 관리",
    finance: "Money",
    sheets: "커스텀 시트",
    day: "Today",
  };
  const label = labels[section] || labels.day;
  const base = buildCoachAnalysis();
  const data = getSectionCoachData(section, context);
  const suggestions = generateSectionSuggestions(section, context, data);
  return {
    severity: data.severity || base.severity,
    title: `${label} AI 코칭`,
    message: data.message,
    detail: `${data.detail} · ${getSectionUsageGuide(section)} · ${context.personaLabel ? `${context.personaLabel} 유형, ` : ""}사용자 목표, 오늘 업무, 시간별 일정, 최근 완료 흐름을 함께 참고했습니다.`,
    suggestions: suggestions.length ? suggestions : base.suggestions,
    signals: base.signals,
  };
}

function getSectionUsageGuide(section = "day") {
  const guides = {
    foundation: "이 섹션은 AI가 사용자의 방향과 의사결정 기준을 이해하는 기준점입니다.",
    year: "이 섹션은 올해 반드시 남길 결과를 정하고 월간·주간 실행으로 내려보내는 곳입니다.",
    month: "이 섹션은 이번 달의 초점과 기념일, 프로젝트 흐름을 한눈에 조정하는 곳입니다.",
    week: "이 섹션은 이번 주 주요일정을 오늘의 우선업무로 연결하는 다리입니다.",
    tasks: "이 섹션은 오늘 반드시 끝낼 일과 연기·위임·취소할 일을 선명하게 가르는 곳입니다.",
    schedule: "이 섹션은 중요한 업무를 실제 시간 블록에 배치해 실행 가능하게 만드는 곳입니다.",
    weather: "이 섹션은 날씨 변수를 이동, 외부 일정, 회복 시간 판단에 반영하는 곳입니다.",
    memo: "이 섹션은 회의 메모, 결정, 배운 점을 기록해 검색과 회고 자산으로 바꾸는 곳입니다.",
    projects: "이 섹션은 프로젝트 목표, 다음 행동, 자금 시뮬레이션을 연결해 진행을 관리하는 곳입니다.",
    finance: "이 섹션은 월별 수입·지출 이슈를 일정과 우선업무로 연결해 리스크를 줄이는 곳입니다.",
    sheets: "이 섹션은 반복 양식, 비교표, 체크리스트를 자유롭게 설계하는 작업 공간입니다.",
  };
  return guides[section] || "이 섹션은 오늘의 실행 흐름을 점검하고 다음 행동을 정하는 곳입니다.";
}

function getSectionCoachData(section, context) {
  const day = context.day;
  const month = ensureMonth();
  const week = ensureWeek();
  const projects = state.projects?.items || [];
  const sheets = state.customSheets?.items || [];
  const currentSheet = sheets.find((sheet) => sheet.id === selectedSheetId) || sheets.find((sheet) => sheet.id === state.customSheets?.activeId) || sheets[0];
  const currentSheetStats = currentSheet ? getSheetListStats(currentSheet) : { filled: 0, formulas: 0, preview: "" };
  const financeRows = Object.values(state.finance?.months || {}).flat().filter((item) => item.title || item.amount);
  const activeMonthRows = (state.finance?.months?.[selectedFinanceMonth] || []).filter((item) => item.title || item.amount);
  const memoLength = `${day.memo || ""} ${day.record || ""} ${day.wins || ""} ${day.carry || ""} ${day.lesson || ""}`.trim().length;
  const sectionData = {
    foundation: {
      severity: state.profile?.goals || state.foundation?.mission ? "calm" : "warm",
      message: state.profile?.goals
        ? "사용자 정보가 코칭의 기준점으로 작동하고 있습니다. 사용자 유형, 목표, 역할, 건강 리듬이 오늘 업무와 연결되는지 주기적으로 갱신하세요."
        : "사용자 정보와 핵심 목표가 부족합니다. AI 코칭의 정확도를 높이려면 사용자 유형, 목표, 현재 과제, 에너지 시간대를 먼저 채우는 것이 좋습니다.",
      detail: `유형 ${context.personaLabel || "미설정"} · 입력 정보 ${Object.values(state.profile || {}).filter(Boolean).length}개 · 방향 ${state.foundation?.mission ? "있음" : "없음"}`,
    },
    year: {
      severity: (state.year?.goals || []).filter(Boolean).length ? "calm" : "warm",
      message: "연간 목표는 오늘의 업무를 걸러내는 필터입니다. 목표가 추상적이면 이번 달 결과와 이번 주 행동으로 쪼개세요.",
      detail: `연간 목표 ${(state.year?.goals || []).filter(Boolean).length}개 · 미래 계획 ${(state.year?.futureLog || []).filter(Boolean).length}개`,
    },
    month: {
      severity: month.focus ? "calm" : "warm",
      message: month.focus ? "월간 초점이 있습니다. 이번 주 우선업무와 오늘 A업무가 같은 방향인지 확인하세요." : "월간 초점이 비어 있습니다. 이번 달 반드시 남길 결과 하나를 먼저 정하면 일정 판단이 쉬워집니다.",
      detail: `월간 초점 ${month.focus ? "있음" : "없음"} · 월간 프로젝트 ${(month.projects || []).filter(Boolean).length}개`,
    },
    week: {
      severity: (week.priorities || []).some((item) => item.text && !item.done) ? "calm" : "warm",
      message: "주간 일정은 오늘의 행동을 미리 이기는 구조입니다. 미완료 주요일정은 오늘 A업무나 시간별 일정 블록으로 내려 보내세요.",
      detail: `Week Focus ${(week.priorities || []).filter((item) => item.text).length}개 · Roles ${(week.compass || []).length}개`,
    },
    tasks: {
      severity: context.openTasks.length >= 8 ? "alert" : context.highPriorityOpen ? "calm" : "warm",
      message: context.highPriorityOpen ? "A업무가 잡혀 있습니다. 가장 중요한 한 가지를 시간별 일정에 먼저 고정하면 실행률이 올라갑니다." : "A업무가 없습니다. 오늘의 결과를 만드는 업무 하나를 A로 지정하세요.",
      detail: `열린 업무 ${context.openTasks.length}개 · 완료 ${context.doneTasks.length}개 · 이월 ${context.carryovers.length}개`,
    },
    schedule: {
      severity: context.appointmentEntries.length ? "calm" : context.openTasks.length ? "warm" : "calm",
      message: context.appointmentEntries.length ? "일정 블록이 있습니다. A업무와 회복 시간을 과밀하지 않게 배치했는지 확인하세요." : "업무는 있는데 시간별 일정이 비어 있습니다. 중요한 업무 하나를 실제 시간칸에 넣어야 실행이 시작됩니다.",
      detail: `일정 ${context.appointmentEntries.length}개 · 빈 시간 ${context.freeSlots.length}칸`,
    },
    weather: {
      severity: context.weather?.status === "ready" && /비|눈|뇌우|안개|강풍|더운|추운/.test(context.weatherAdvice || "") ? "warm" : "calm",
      message: context.weatherAdvice || "날씨 정보를 불러오는 중입니다. 확인되면 오늘 이동, 외부 일정, 회복 시간 코칭에 반영합니다.",
      detail: context.weather?.status === "ready"
        ? `${context.weather.label || "기준 지역"} · ${context.weather.summary || "날씨"} · ${Number.isFinite(context.weather.temp) ? `${Math.round(context.weather.temp)}도` : "기온 확인 중"}`
        : "날씨 정보 대기 중",
    },
    memo: {
      severity: memoLength ? "calm" : "warm",
      message: memoLength ? "메모가 실행 기록으로 쌓이고 있습니다. 결정, 후속조치, 배운 점을 분리해서 남기면 검색과 회고 가치가 커집니다." : "메모가 비어 있습니다. 오늘의 결정 1개와 내일 넘길 일 1개만 적어도 회고 품질이 올라갑니다.",
      detail: `메모/기록 ${memoLength}자`,
    },
    projects: {
      severity: projects.length ? "calm" : "warm",
      message: projects.length ? "프로젝트는 다음 행동과 자금 시뮬레이션이 연결될 때 힘이 납니다. 진행 중 프로젝트마다 다음 행동 1개를 오늘 업무로 내려보세요." : "프로젝트 목록이 비어 있습니다. 반복적으로 신경 쓰는 일을 프로젝트로 올려 관리하면 실행 누수가 줄어듭니다.",
      detail: `프로젝트 ${projects.length}개`,
    },
    finance: {
      severity: activeMonthRows.length ? "calm" : "warm",
      message: activeMonthRows.length ? "이번 달 자금 이슈가 기록되어 있습니다. 예정/확인/보류 상태를 오늘 우선업무와 연결해 현금흐름 리스크를 줄이세요." : "이번 달 자금 항목이 비어 있습니다. 카드대금, 이자, 입금 예정부터 기록하면 의사결정 부담이 줄어듭니다.",
      detail: `이번 달 ${activeMonthRows.length}건 · 전체 자금 항목 ${financeRows.length}건`,
    },
    sheets: {
      severity: currentSheetStats.filled ? "calm" : "warm",
      message: currentSheetStats.filled
        ? `현재 시트는 ${currentSheetStats.filled}칸이 입력되어 있습니다. 반복적으로 확인해야 할 행은 '오늘 업무'로 내려 실행 흐름에 연결하세요.`
        : "커스텀 시트는 반복 양식과 비교표에 적합합니다. 먼저 템플릿을 고르고, 실제로 오늘 판단에 쓰는 열만 남기는 것이 좋습니다.",
      detail: `시트 ${sheets.length}개 · 현재 시트 ${currentSheet?.name || "없음"} · 입력 ${currentSheetStats.filled}칸 · 수식 ${currentSheetStats.formulas}개${currentSheetStats.preview ? ` · ${currentSheetStats.preview.slice(0, 70)}` : ""}`,
    },
  };
  return sectionData[section] || {
    severity: baseSeverityFromContext(context),
    message: "오늘 실행 흐름을 기준으로 입력된 내용을 분석했습니다. 중요한 일, 시간 배치, 회고 기록이 서로 이어지는지 확인하세요.",
    detail: `업무 ${context.openTasks.length}개 · 일정 ${context.appointmentEntries.length}개`,
  };
}

function baseSeverityFromContext(context) {
  if (context.carryovers.length >= 4 || context.openTasks.length >= 8) return "alert";
  if (context.openTasks.length && !context.appointmentEntries.length) return "warm";
  return "calm";
}

function generateSectionSuggestions(section, context, data) {
  const firstOpen = context.openTasks[0]?.text || "";
  const firstFree = context.freeSlots[0] || "";
  const personaHints = getCombinedPersonaSuggestions(context).slice(0, 2);
  const map = {
    foundation: ["사용자 유형을 먼저 선택하고 역할 설명을 보강하기", "핵심 목표 1개를 30자 안으로 다시 쓰기", "현재 과제와 에너지 시간대를 사용자 정보에 보강하기"],
    year: ["연간 목표 1개를 이번 달 결과로 쪼개기", "미래 계획 중 지금 하지 않을 일을 대기 목록으로 정리하기"],
    month: ["월간 초점과 연결된 이번 주 행동 1개 만들기", "기념일·마감일 중 오늘 준비할 일을 우선업무로 내리기"],
    week: ["미완료 주요일정 1개를 오늘 A업무로 전환하기", "역할별 핵심행동을 2개 이하로 줄이기"],
    tasks: [firstOpen ? `${firstOpen.slice(0, 24)}을 시간별 일정에 고정하기` : "오늘 A업무 1개 추가하기", "취소·연기·위임할 업무를 먼저 정리하기"],
    schedule: [firstFree ? `${firstFree}에 A업무 실행 블록 만들기` : "일정 사이 완충시간 10분 확보하기", "오후 전에 가장 어려운 업무 1개 배치하기"],
    weather: [context.weatherAdvice || "외부 일정과 이동 시간을 날씨 기준으로 다시 확인하기", "날씨가 좋지 않으면 실내 대안과 완충 시간을 먼저 확보하기"],
    memo: ["오늘의 결정 1개를 메모에 남기기", "내일 첫 행동 1개를 일일 기록에 적기"],
    projects: ["진행 중 프로젝트마다 다음 행동 1개 지정하기", "자금 영향이 큰 프로젝트를 우선 검토하기"],
    finance: ["이번 달 미확인 지출을 확인 상태로 정리하기", "자금 이슈 1개를 오늘 우선업무에 연결하기"],
    sheets: ["현재 시트의 첫 행/첫 열 의미를 명확히 정리하기", "반복 입력되는 표는 템플릿으로 분리하기"],
  };
  return [...new Set([...(personaHints || []), ...(map[section] || []), ...(data.severity === "alert" ? ["오늘 처리할 수 없는 항목은 과감히 연기하기"] : [])])].slice(0, 5);
}

function buildPlannerContext(key = iso(selectedDate)) {
  const date = parseDate(key);
  const day = ensureDay(key);
  const tasks = getDayTasks(key).filter((task) => task.text?.trim());
  const carryovers = getCarryoverTasks(date).filter((task) => !isCarryoverCompletedOn(task, key));
  const identity = buildCoachingIdentity();
  const openTasks = rankTasksForIdentity([...tasks.filter((task) => !shouldStrikeTask(task)), ...carryovers], identity);
  const doneTasks = tasks.filter((task) => taskCountsAsCompletedForDay(task, "day", key));
  const scheduleSlots = getScheduleSlotsForDay(day);
  const appointmentEntries = scheduleSlots
    .filter((slot) => !isCoveredAppointmentSlot(day, slot, scheduleSlots))
    .map((slot) => ({ slot, text: String(day.appointments?.[slot] || "").trim(), span: getAppointmentSpan(day, slot) }))
    .filter((entry) => entry.text);
  const freeSlots = scheduleSlots.filter((slot) => !day.appointments?.[slot] && !isCoveredAppointmentSlot(day, slot, scheduleSlots));
  const profileText = Object.values(state.profile || {}).filter(Boolean).join(" ");
  const goals = [state.profile?.goals, state.foundation?.mission, ...(state.year?.goals || [])].filter(Boolean).join(" ");
  const weeklyFocus = ensureWeek(weekKey(date)).priorities?.filter((item) => item?.text && !item.done).map((item) => item.text) || [];
  const trend = getRecentTaskTrend(date);
  const identitySummary = summarizeProfileIdentity(state.profile);
  const personaLabel = getPersonaLabel(state.profile);
  const secondaryPersonaLabels = getSecondaryPersonaLabels(state.profile);
  const personaGuidance = getPersonaGuidance(state.profile?.personaType);
  return {
    identity,
    key,
    date,
    day,
    tasks,
    carryovers,
    openTasks,
    doneTasks,
    appointmentEntries,
    freeSlots,
    profileText,
    goals,
    weeklyFocus,
    trend,
    identitySummary,
    personaType: state.profile?.personaType || "",
    secondaryPersonaTypes: getSecondaryPersonaTypes(state.profile),
    personaLabel,
    secondaryPersonaLabels,
    personaGuidance,
    coachingStyle: state.profile?.coachingStyle || "",
    currentChallenges: state.profile?.currentChallenges || "",
    energyWindow: state.profile?.energyWindow || "",
    decisionPrinciples: state.profile?.decisionPrinciples || "",
    healthSummary: summarizeHealthProfile(state.profile),
    healthStatus: state.profile?.healthStatus || "",
    medications: state.profile?.medications || "",
    exerciseLimits: state.profile?.exerciseLimits || "",
    activityLevel: state.profile?.activityLevel || "",
    exerciseGoal: state.profile?.exerciseGoal || "",
    recoveryPattern: state.profile?.recoveryPattern || "",
    weather: weatherState,
    weatherAdvice: getWeatherCoachingLine(weatherState),
    highPriorityOpen: openTasks.some((task) => task.priority === "A"),
  };
}

function summarizeProfileIdentity(profile = {}) {
  const parts = [
    getPersonaLabel(profile),
    getSecondaryPersonaLabels(profile).length && `보조: ${getSecondaryPersonaLabels(profile).slice(0, 3).join(", ")}`,
    profile.job && `${profile.job}`,
    profile.roles && `역할: ${profile.roles.slice(0, 22)}`,
    profile.goals && `목표: ${profile.goals.slice(0, 22)}`,
  ].filter(Boolean);
  return parts.join(" · ");
}

function getPersonaLabel(profile = {}) {
  const type = profile.personaType || "";
  if (type === "other" && profile.personaCustom) return profile.personaCustom.trim();
  return personaTypes[type] || "";
}

function getSecondaryPersonaTypes(profile = {}) {
  return Array.isArray(profile.personaTypesSecondary)
    ? profile.personaTypesSecondary.filter((type) => type && type !== profile.personaType)
    : [];
}

function getSecondaryPersonaLabels(profile = {}) {
  return getSecondaryPersonaTypes(profile).map((type) => personaTypes[type]).filter(Boolean);
}

function getPersonaGuidance(type = "") {
  const guides = {
    ceo: "오늘의 핵심 의사결정, 현금흐름, 위임할 일을 먼저 분리하는 것이 중요합니다.",
    entrepreneur: "매출로 이어지는 실행, 고객 대응, 납기 리스크를 먼저 고정하는 것이 중요합니다.",
    owner: "매장 운영, 고객 흐름, 직원/재고/정산 이슈를 놓치지 않는 것이 중요합니다.",
    employee: "상사·팀과 약속한 결과물, 마감, 협업 커뮤니케이션을 먼저 정리하는 것이 중요합니다.",
    manager: "팀 병목, 위임 상태, 보고·의사결정 대기 항목을 먼저 확인하는 것이 중요합니다.",
    student: "학습 블록, 복습, 시험·과제 마감을 시간별 일정에 넣는 것이 중요합니다.",
    growth: "습관 실행, 회고, 장기 목표와 연결된 작은 행동을 매일 남기는 것이 중요합니다.",
    secondLife: "건강, 관계, 자산, 새 역할 탐색을 무리 없이 지속하는 것이 중요합니다.",
    other: "직접 정의한 역할에 맞춰 목표와 오늘 행동이 연결되는지 확인하는 것이 중요합니다.",
  };
  return guides[type] || "";
}

function hydrateWeatherFromCache() {
  try {
    const raw = localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return false;
    const cached = JSON.parse(raw);
    const isFresh = cached?.createdAt && Date.now() - cached.createdAt < 2 * 60 * 60 * 1000;
    if (!isFresh || !cached.data) return false;
    weatherState = { ...weatherState, ...cached.data, status: "ready" };
    return true;
  } catch {
    return false;
  }
}

function storeWeatherCache() {
  try {
    localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify({ createdAt: Date.now(), data: weatherState }));
  } catch {
    // Weather is an enhancement; storage failure should not affect planning data.
  }
}

function getStoredWeatherForToday() {
  const key = iso(todayInPlanner());
  const record = state.days?.[key]?.weather;
  if (!record || record.date !== key) return null;
  return record;
}

function getWeatherRecordForDate(key = iso(selectedDate), options = {}) {
  const normalizedKey = isValidIsoDate(key) ? key : iso(selectedDate);
  const todayKey = iso(todayInPlanner());
  if (options.preferLive && normalizedKey === todayKey && weatherState.status && !["idle", "error"].includes(weatherState.status)) {
    return {
      date: todayKey,
      icon: weatherState.icon || "◇",
      temp: Number.isFinite(Number(weatherState.temp)) ? Number(weatherState.temp) : null,
      tempMin: weatherTemperatureNumber(weatherState.tempMin),
      tempMax: weatherTemperatureNumber(weatherState.tempMax),
      label: weatherState.label || DEFAULT_WEATHER_COORDS.label,
      summary: weatherState.summary || (weatherState.status === "loading" || weatherState.status === "refreshing" ? "확인 중" : "날씨"),
      advice: weatherState.advice || "",
      status: weatherState.status,
    };
  }
  if (normalizedKey >= todayKey && Array.isArray(weatherState.forecastDays)) {
    const forecast = weatherState.forecastDays.find((item) => item?.date === normalizedKey);
    if (forecast) return forecast;
  }
  const record = state.days?.[normalizedKey]?.weather;
  if (!record || record.date !== normalizedKey) return null;
  return record;
}

function getDailyDateWeatherMarkup(key = iso(selectedDate)) {
  if (!shouldShowDateWeatherChip()) return "";
  const weather = getWeatherRecordForDate(key, { preferLive: key === iso(todayInPlanner()) });
  if (!weather) return "";
  const isLoading = weather.status === "loading" || weather.status === "refreshing";
  const icon = isLoading ? "…" : getWeatherConditionIcon(weather);
  const range = formatWeatherTemperatureRange(weather);
  const label = key < iso(todayInPlanner())
    ? range.replace(" / ", "/")
    : range;
  if (!label && !isLoading) return "";
  const title = isLoading ? "날씨를 확인하는 중입니다." : getWeatherTitle(weather);
  return `
    <span class="day-title-weather${key < iso(todayInPlanner()) ? " is-history" : ""}" title="${escapeAttr(title)}" aria-label="${escapeAttr(title)}">
      <span class="day-title-weather-icon" aria-hidden="true">${escapeHtml(icon)}</span>
      <span class="day-title-weather-text">${escapeHtml(label || "날씨")}</span>
    </span>
  `;
}

function formatWeatherTemperatureRange(record = {}) {
  const min = weatherTemperatureNumber(record.tempMin);
  const max = weatherTemperatureNumber(record.tempMax);
  return `${min === null ? "—" : `${Math.round(min)}°`} / ${max === null ? "—" : `${Math.round(max)}°`}`;
}

function weatherTemperatureNumber(value) {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function getWeatherConditionIcon(record = {}) {
  const code = weatherTemperatureNumber(record.code);
  const info = code === null ? null : getWeatherCodeInfo(code);
  if (code !== null && info?.icon) return info.icon;
  const summary = record.summary || "";
  if (/맑/.test(summary)) return "☀️";
  if (/구름|조금/.test(summary)) return "⛅";
  if (/흐림|흐린/.test(summary)) return "☁️";
  if (/안개/.test(summary)) return "🌫️";
  if (/비|소나기/.test(summary)) return "🌧️";
  if (/눈/.test(summary)) return "❄️";
  if (/뇌우|번개/.test(summary)) return "⛈️";
  return record.icon || "◇";
}

function getWeatherTitle(record = {}) {
  const range = formatWeatherTemperatureRange(record);
  const label = record.label ? `${record.label} ` : "";
  return `${label}${record.summary || "날씨"}${range ? ` · 최저/최고 ${range}` : ""}${record.advice ? ` · ${record.advice}` : ""}`.trim();
}

function shouldShowDateWeatherChip() {
  if (typeof window === "undefined") return true;
  const width = window.innerWidth || document.documentElement?.clientWidth || 0;
  const height = window.innerHeight || document.documentElement?.clientHeight || 0;
  if (!width || !height) return true;
  return width >= 720 || (width >= 700 && width > height);
}

function renderDailyTodayButton() {
  const button = el("dailyTodayButton");
  if (!button) return;
  const nav = el("dailyDateSwipeZone");
  const selectedKey = iso(selectedDate);
  const todayKey = iso(todayInPlanner());
  const isToday = selectedKey === todayKey;
  button.hidden = isToday;
  button.classList.toggle("is-current-day", isToday);
  button.classList.toggle("is-weather-today", false);
  nav?.classList.toggle("has-today-weather", false);
  nav?.classList.toggle("is-current-day", isToday);
  button.textContent = "오늘";
  button.innerHTML = "오늘";
  if (!isToday) {
    button.setAttribute("aria-label", "오늘 날짜로 이동");
    button.title = "오늘 날짜로 이동";
    scheduleDailyHeaderFit();
    return;
  }
  button.setAttribute("aria-label", "오늘 날짜입니다");
  button.title = "오늘 날짜입니다";
  scheduleDailyHeaderFit();
}

function renderWeatherDependentSurfaces() {
  renderDailyDateTitle();
  renderDailyTodayButton();
}

function isWeatherRecordFresh(record, maxAgeMs = 2 * 60 * 60 * 1000) {
  if (!record?.updatedAt) return false;
  const updatedAt = Date.parse(record.updatedAt);
  return Number.isFinite(updatedAt) && Date.now() - updatedAt < maxAgeMs;
}

function toWeatherRecord(weather = weatherState) {
  const key = iso(todayInPlanner());
  return {
    date: key,
    icon: weather.icon || "◇",
    temp: weatherTemperatureNumber(weather.temp),
    tempMin: weatherTemperatureNumber(weather.tempMin),
    tempMax: weatherTemperatureNumber(weather.tempMax),
    code: weatherTemperatureNumber(weather.code),
    wind: Number.isFinite(Number(weather.wind)) ? Number(weather.wind) : null,
    precipitation: Number.isFinite(Number(weather.precipitation)) ? Number(weather.precipitation) : 0,
    label: weather.label || DEFAULT_WEATHER_COORDS.label,
    summary: weather.summary || "날씨",
    advice: weather.advice || buildWeatherAdvice(weather),
    source: weather.source || "open-meteo",
    updatedAt: new Date().toISOString(),
  };
}

function sameWeatherRecord(a = {}, b = {}) {
  return ["date", "icon", "temp", "tempMin", "tempMax", "code", "wind", "precipitation", "label", "summary", "advice", "source"].every((key) => String(a?.[key] ?? "") === String(b?.[key] ?? ""));
}

function storeWeatherForToday(weather = weatherState, options = {}) {
  if (!weather || (weather.status && weather.status !== "ready")) return false;
  const key = iso(todayInPlanner());
  const day = ensureDay(key);
  const next = toWeatherRecord(weather);
  if (sameWeatherRecord(day.weather, next) && !options.force) return false;
  day.weather = next;
  if (options.save !== false && canPersistDerivedState()) saveState({ fastSave: true });
  renderWeatherSettings();
  return true;
}

async function setupWeather(options = {}) {
  const settings = getWeatherSettings();
  if (settings.enabled === false) {
    weatherState = { status: "idle", icon: "", temp: null, code: null, label: "", summary: "", advice: "" };
    renderWeatherDependentSurfaces();
    renderWeatherSettings("날씨 자동 입력이 꺼져 있습니다.");
    return;
  }
  const stored = getStoredWeatherForToday();
  if (!options.force && isWeatherRecordFresh(stored)) {
    weatherState = { ...stored, status: "ready" };
    storeWeatherCache();
    renderWeatherDependentSurfaces();
    renderWeatherSettings();
    return;
  }
  const hasCache = hydrateWeatherFromCache();
  if (hasCache) {
    renderWeatherDependentSurfaces();
  }
  weatherState = { ...weatherState, status: hasCache ? "refreshing" : "loading" };
  renderWeatherDependentSurfaces();
  try {
    const data = await fetchOpenMeteoWeather(await getWeatherCoordinates());
    weatherState = { ...data, status: "ready" };
    storeWeatherCache();
    if (options.persist) storeWeatherForToday(weatherState, { force: options.force });
  } catch {
    weatherState = hasCache
      ? { ...weatherState, status: "ready" }
      : {
          status: "error",
          icon: "◇",
          temp: null,
          code: null,
          label: DEFAULT_WEATHER_COORDS.label,
          summary: "날씨 확인 대기",
          advice: "날씨 정보를 가져오지 못했습니다. 외부 일정은 이동 시간을 여유 있게 잡으세요.",
        };
  }
  renderWeatherDependentSurfaces();
  renderWeatherSettings();
  updateCoachBubble();
  if (getActiveViewName() === "coach" && (activeCoachSection === "weather" || activeCoachSection === "")) renderCoach();
}

async function getWeatherCoordinates() {
  const settings = getWeatherSettings();
  const fallback = weatherRegions[settings.region] || DEFAULT_WEATHER_COORDS;
  if (settings.locationMode !== "device") return fallback;
  try {
    const position = await getBrowserWeatherPosition();
    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      label: "현재 위치",
    };
  } catch {
    return fallback;
  }
}

function getBrowserWeatherPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("geolocation unavailable"));
      return;
    }
    const timer = window.setTimeout(() => reject(new Error("geolocation timeout")), 4500);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        window.clearTimeout(timer);
        resolve(position);
      },
      (error) => {
        window.clearTimeout(timer);
        reject(error);
      },
      { enableHighAccuracy: false, timeout: 4200, maximumAge: 30 * 60 * 1000 },
    );
  });
}

async function fetchOpenMeteoWeather(coords = DEFAULT_WEATHER_COORDS) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5000);
  const params = new URLSearchParams({
    latitude: String(coords.latitude),
    longitude: String(coords.longitude),
    current: "temperature_2m,weather_code,precipitation,wind_speed_10m",
    daily: "temperature_2m_max,temperature_2m_min,weather_code",
    forecast_days: "16",
    timezone: "auto",
  });
  let response;
  try {
    response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, { signal: controller.signal });
  } finally {
    window.clearTimeout(timeout);
  }
  if (!response.ok) throw new Error("weather request failed");
  const payload = await response.json();
  const current = payload.current || {};
  const daily = payload.daily || {};
  const code = Number(current.weather_code);
  const temp = Number(current.temperature_2m);
  const tempMin = Number(Array.isArray(daily.temperature_2m_min) ? daily.temperature_2m_min[0] : daily.temperature_2m_min);
  const tempMax = Number(Array.isArray(daily.temperature_2m_max) ? daily.temperature_2m_max[0] : daily.temperature_2m_max);
  const wind = Number(current.wind_speed_10m);
  const precipitation = Number(current.precipitation || 0);
  const info = getWeatherCodeInfo(code);
  const forecastDays = (Array.isArray(daily.time) ? daily.time : []).map((dateKey, index) => {
    const dayCode = Number(Array.isArray(daily.weather_code) ? daily.weather_code[index] : daily.weather_code);
    const dayInfo = getWeatherCodeInfo(dayCode);
    const record = {
      date: dateKey,
      icon: dayInfo.icon,
      code: dayCode,
      tempMin: Number(Array.isArray(daily.temperature_2m_min) ? daily.temperature_2m_min[index] : daily.temperature_2m_min),
      tempMax: Number(Array.isArray(daily.temperature_2m_max) ? daily.temperature_2m_max[index] : daily.temperature_2m_max),
      temp: null,
      label: coords.label || DEFAULT_WEATHER_COORDS.label,
      summary: dayInfo.summary,
      status: "ready",
      forecast: true,
    };
    return { ...record, advice: buildWeatherAdvice(record) };
  });
  const state = {
    icon: info.icon,
    temp: Number.isFinite(temp) ? temp : null,
    tempMin: Number.isFinite(tempMin) ? tempMin : null,
    tempMax: Number.isFinite(tempMax) ? tempMax : null,
    code,
    wind: Number.isFinite(wind) ? wind : null,
    precipitation: Number.isFinite(precipitation) ? precipitation : 0,
    label: coords.label || DEFAULT_WEATHER_COORDS.label,
    summary: info.summary,
    forecastDays,
  };
  return { ...state, advice: buildWeatherAdvice(state) };
}

function getWeatherCodeInfo(code) {
  if ([0].includes(code)) return { icon: "☀️", summary: "맑음" };
  if ([1, 2].includes(code)) return { icon: "⛅", summary: "구름 조금" };
  if ([3].includes(code)) return { icon: "☁️", summary: "흐림" };
  if ([45, 48].includes(code)) return { icon: "🌫️", summary: "안개" };
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { icon: "🌧️", summary: "비" };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { icon: "❄️", summary: "눈" };
  if ([95, 96, 99].includes(code)) return { icon: "⛈️", summary: "뇌우" };
  return { icon: "◇", summary: "날씨" };
}

function buildWeatherAdvice(weather = weatherState) {
  const temp = Number(weather.temp);
  const wind = Number(weather.wind);
  const summary = weather.summary || "날씨";
  if (/비|뇌우/.test(summary) || Number(weather.precipitation) > 0) return "비 가능성이 있습니다. 외부 일정은 이동 시간을 10-15분 더 확보하고, 중요한 방문 업무는 준비물을 먼저 확인하세요.";
  if (/눈/.test(summary)) return "눈 또는 결빙 가능성이 있습니다. 이동 일정은 무리하게 붙이지 말고, 외부 업무는 안전과 지연 가능성을 먼저 반영하세요.";
  if (/안개/.test(summary)) return "시야가 좋지 않을 수 있습니다. 오전 이동과 현장 방문은 여유 시간을 두고 잡는 것이 좋습니다.";
  if (Number.isFinite(wind) && wind >= 9) return "바람이 강합니다. 외부 일정과 현장 업무는 안전 확인과 이동 완충 시간을 먼저 잡으세요.";
  if (Number.isFinite(temp) && temp >= 30) return "더운 날입니다. 오후에는 체력 소모가 커질 수 있으니 집중 업무는 이른 시간에 배치하고 수분 보충 시간을 남기세요.";
  if (Number.isFinite(temp) && temp <= 0) return "추운 날입니다. 외부 이동 전 준비 시간을 확보하고, 실내 집중 업무를 먼저 배치하는 편이 안정적입니다.";
  return `${summary} 기준으로 큰 날씨 리스크는 낮습니다. 오늘은 중요한 업무를 시간별 일정에 먼저 고정하세요.`;
}

function getWeatherCoachingLine(weather = weatherState) {
  if (!weather || weather.status === "idle" || weather.status === "loading") return "";
  if (weather.status === "error") return weather.advice || "";
  const tempText = Number.isFinite(Number(weather.temp)) ? `${Math.round(Number(weather.temp))}도` : "";
  return `${weather.label || "기준 지역"} ${weather.summary || "날씨"}${tempText ? ` ${tempText}` : ""}. ${weather.advice || ""}`.trim();
}

function renderWeatherChip() {
  const node = el("weatherChip");
  if (!node) return;
  const key = iso(selectedDate);
  const isPast = key < iso(todayInPlanner());
  const weather = isPast ? getWeatherRecordForDate(key) : weatherState;
  if (!isPast && weather.status === "idle") {
    node.hidden = true;
    return;
  }
  const loading = !isPast && (weather.status === "loading" || weather.status === "refreshing");
  const icon = loading ? "…" : weather ? getWeatherConditionIcon(weather) : "◇";
  const temp = isPast
    ? weather ? formatWeatherTemperatureRange(weather).replace(" / ", "/") : "기록 없음"
    : formatWeatherTemperatureRange(weather);
  node.classList.toggle("is-history", isPast);
  node.hidden = false;
  node.classList.toggle("is-loading", loading);
  node.innerHTML = `<span class="weather-icon" aria-hidden="true">${escapeHtml(icon)}</span>${temp ? `<span class="weather-temp">${escapeHtml(temp)}</span>` : ""}`;
  const title = isPast ? `${key} · ${weather ? getWeatherTitle(weather) : "날씨 기록 없음"}`
    : loading ? "날씨를 확인하는 중입니다." : getWeatherTitle(weather);
  node.title = title;
  node.setAttribute("aria-label", title);
}

function getPersonaSuggestions(type = "") {
  const suggestions = {
    ceo: ["오늘 결정해야 할 안건 1개 결론 내기", "현금흐름·리스크 항목 1개 확인하기", "대표가 직접 하지 않아도 되는 일 1개 위임하기"],
    entrepreneur: ["매출 또는 고객 접점 업무 1개 먼저 처리하기", "견적·납기·응답 지연 항목 1개 해소하기", "이번 주 수입으로 이어질 다음 행동 정하기"],
    owner: ["오늘 매장/현장 운영 체크 1개 완료하기", "고객 불편 또는 직원 전달사항 1개 정리하기", "정산·재고·예약 중 리스크 1개 확인하기"],
    employee: ["오늘 보고하거나 공유할 결과물 1개 완성하기", "마감 임박 업무를 시간별 일정에 고정하기", "협업 대기 항목 1개를 먼저 문의하기"],
    manager: ["팀 병목 1개 확인하고 담당자/다음 행동 지정하기", "위임한 업무의 상태를 확인하기", "보고·회의 전 핵심 숫자 1개 정리하기"],
    student: ["가장 어려운 과목 50분 학습 블록 만들기", "오늘 배운 내용 10분 복습하기", "시험·과제 마감에서 역산한 다음 행동 정하기"],
    growth: ["핵심 습관 1개를 체크 가능한 행동으로 만들기", "오늘 회고 질문 1개에 답하기", "장기 목표와 연결된 20분 실행 만들기"],
    secondLife: ["건강 활동 1개와 관계 연락 1개를 일정에 넣기", "자산·서류·생활 정리 항목 1개 처리하기", "새 역할 탐색을 위한 작은 조사 1개 하기"],
  };
  return suggestions[type] || [];
}

function getCombinedPersonaSuggestions(context = buildPlannerContext()) {
  const types = [context.personaType, ...(context.secondaryPersonaTypes || [])].filter(Boolean);
  return [...new Set(types.flatMap((type) => getPersonaSuggestions(type)))];
}

function summarizeHealthProfile(profile = {}) {
  const parts = [
    profile.healthStatus && profile.healthStatus.slice(0, 18),
    profile.activityLevel && `활동 ${profile.activityLevel.slice(0, 12)}`,
    profile.exerciseGoal && `목표 ${profile.exerciseGoal.slice(0, 12)}`,
  ].filter(Boolean);
  return parts.join(" · ");
}

function getRecentTaskTrend(anchorDate) {
  let total = 0;
  let done = 0;
  let carryover = 0;
  for (let offset = 0; offset < 7; offset += 1) {
    const date = new Date(anchorDate);
    date.setDate(anchorDate.getDate() - offset);
    const key = iso(date);
    const tasks = getDayTasks(key).filter((task) => task.text?.trim());
    total += tasks.length;
    done += tasks.filter((task) => taskCountsAsCompletedForDay(task, "day", key)).length;
    carryover += getCarryoverTasks(date).length;
  }
  return {
    total,
    done,
    carryover,
    completionRate: total ? Math.round((done / total) * 100) : 0,
  };
}

function generateTaskSuggestions(context = buildPlannerContext()) {
  const { openTasks, carryovers, goals, weeklyFocus, appointmentEntries, trend, profileText, decisionPrinciples, currentChallenges, energyWindow, healthStatus, medications, exerciseLimits, activityLevel, exerciseGoal, recoveryPattern } = context;
  const suggestions = [];
  suggestions.push(...buildDailyIntelligence(context).suggestions);
  suggestions.push(...getCombinedPersonaSuggestions(context));
  const profileGoal = state.profile?.goals?.trim();
  if (profileGoal) suggestions.push(`목표 연결: ${profileGoal.slice(0, 22)}의 다음 행동 1개 완료하기`);
  if (decisionPrinciples) suggestions.push(`기준 점검: ${decisionPrinciples.slice(0, 18)}에 맞는 선택 1개 정리하기`);
  if (currentChallenges) suggestions.push(`현재 과제: ${currentChallenges.slice(0, 20)}를 20분 실행으로 쪼개기`);
  if (exerciseGoal) suggestions.push(`건강 실행: ${exerciseGoal.slice(0, 18)}를 오늘 일정에 넣기`);
  if (activityLevel && /앉|좌식|부족|거의/.test(activityLevel)) suggestions.push("신체 리셋: 10분 걷기 또는 가벼운 스트레칭 넣기");
  if (recoveryPattern && /피로|수면부족|부족|불면/.test(recoveryPattern)) suggestions.push("회복 관리: 무리한 추가업무 대신 휴식 15분 확보하기");
  if (healthStatus || medications || exerciseLimits) suggestions.push("건강 체크: 투약·통증·운동 제한사항을 확인하고 활동 강도 조절하기");
  if (weeklyFocus.length) suggestions.push(`주간 초점: ${weeklyFocus[0].slice(0, 22)}를 오늘 실행 단위로 만들기`);
  if (carryovers.length) suggestions.push(`이월 정리: ${carryovers[0].text.slice(0, 18)}을 완료·연기·위임 중 하나로 결정하기`);
  if (openTasks.length) suggestions.push(`집중 실행: ${openTasks[0].text.slice(0, 22)}을 25분 단위로 착수하기`);
  if (!openTasks.some((task) => task.priority === "A") && goals) suggestions.push("목표와 직접 연결되는 A업무 1개 추가하기");
  if (!appointmentEntries.length && openTasks.length) suggestions.push("가장 중요한 업무 1개를 오전 시간별 일정에 고정하기");
  if (/오전/.test(energyWindow)) suggestions.push("오전 집중 시간에 가장 어려운 A업무 먼저 배치하기");
  if (/오후/.test(energyWindow)) suggestions.push("오전에는 정리, 오후 집중 시간에 핵심 실행 배치하기");
  if (trend.completionRate < 45 && trend.total >= 4) suggestions.push("오늘 업무 수를 줄이고 끝낼 수 있는 3개만 남기기");
  if (/대표|CEO|경영|사업|관리|컨설팅/i.test(profileText)) suggestions.push("의사결정 필요한 안건 1개를 먼저 검토하기");
  suggestions.push("오늘 끝내지 않을 일을 취소·연기·위임으로 정리하기");
  return [...new Set(suggestions)].slice(0, 5);
}

function addSuggestedTask(text) {
  const day = ensureDay();
  const priority = suggestedTaskPriority(text);
  const task = setTaskCompletionState({ text, status: "미완료", priorityUnset: false }, false);
  assignTaskOrder(day, task);
  day.tasks[priority].push(task);
  saveState();
  showView("day");
  renderAll();
}

function suggestedTaskPriority(text = "") {
  if (/목표|A업무|집중|의사결정|주간 초점/.test(text)) return "A";
  if (/이월|정리|위임|연기|검토|건강|회복|신체|운동|투약/.test(text)) return "B";
  return "C";
}

function updateCoachBubble() {
  const node = el("coachBubble");
  if (!node) return;
  const analysis = buildCoachAnalysis();
  node.dataset.severity = analysis.severity;
  node.dataset.count = String(analysis.suggestions.length);
  node.innerHTML = `<span class="compass-spark-icon" aria-hidden="true"></span>`;
}

function renderTaskSuggestionPopover() {
  const node = el("taskSuggestPopover");
  if (!node) return;
  const suggestions = generateTaskSuggestions(buildPlannerContext()).slice(0, 4);
  node.hidden = false;
  node.innerHTML = `
    <div class="ai-suggest-header">
      <strong>AI 추천 업무</strong>
      <button class="icon-close ai-suggest-close" type="button" aria-label="AI 추천 닫기">×</button>
    </div>
    ${suggestions.map((text, index) => `
      <label>
        <input type="checkbox" data-suggestion-index="${index}" />
        <span>${escapeAttr(text)}</span>
      </label>
    `).join("")}
  `;
  node.querySelector(".ai-suggest-close").onclick = () => {
    node.hidden = true;
  };
  node.querySelectorAll("input[type='checkbox']").forEach((checkbox) => {
    checkbox.onchange = () => {
      if (!checkbox.checked) return;
      addSuggestedTask(suggestions[Number(checkbox.dataset.suggestionIndex)]);
      node.hidden = true;
    };
  });
}

function renderScheduleSuggestionPopover() {
  const node = el("scheduleSuggestPopover");
  if (!node) return;
  const suggestions = generateScheduleSuggestions(buildPlannerContext()).slice(0, 4);
  node.hidden = false;
  node.innerHTML = `
    <div class="ai-suggest-header">
      <strong>AI 일정 배분</strong>
      <button class="icon-close ai-suggest-close" type="button" aria-label="AI 일정 추천 닫기">×</button>
    </div>
    ${suggestions.map((item, index) => `
      <button class="ai-schedule-choice" type="button" data-suggestion-index="${index}">
        <b>${escapeHtml(item.slot)}</b>
        <span>${escapeHtml(item.text)}</span>
      </button>
    `).join("")}
  `;
  node.querySelector(".ai-suggest-close").onclick = () => {
    node.hidden = true;
  };
  node.querySelectorAll(".ai-schedule-choice").forEach((button) => {
    button.onclick = () => {
      applyScheduleSuggestion(suggestions[Number(button.dataset.suggestionIndex)]);
      node.hidden = true;
    };
  });
}

function generateScheduleSuggestions(context = buildPlannerContext()) {
  const { openTasks, freeSlots, appointmentEntries, carryovers, energyWindow, exerciseGoal, exerciseLimits, recoveryPattern, personaType, secondaryPersonaTypes, weatherAdvice } = context;
  const intelligence = buildDailyIntelligence(context);
  const firstA = openTasks.find((task) => task.priority === "A") || openTasks[0];
  const preferredStart = /오후/.test(energyWindow) ? "13:00" : /저녁/.test(energyWindow) ? "16:00" : "09:00";
  const firstFree = freeSlots.find((slot) => slot >= preferredStart) || freeSlots.find((slot) => slot >= "09:00") || freeSlots[0] || "09:00";
  const secondFree = freeSlots.find((slot) => slot > firstFree && slot >= "13:00") || freeSlots.find((slot) => slot > firstFree) || "14:00";
  const suggestions = [];
  if (intelligence.blueprint.task) {
    suggestions.push({ slot: intelligence.blueprint.slot, text: `${stripTaskTimeText(intelligence.blueprint.task.text).slice(0, 28)} 실행 블록` });
  }
  if (firstA) {
    suggestions.push({ slot: `${firstFree} 집중`, text: `${firstA.text.slice(0, 28)} 실행 블록` });
  }
  if (energyWindow) {
    suggestions.push({ slot: "에너지 맞춤", text: `${energyWindow.slice(0, 18)} 리듬에 맞춰 가장 어려운 일을 먼저 배치` });
  }
  if (exerciseGoal) {
    suggestions.push({ slot: "활동", text: exerciseLimits ? "무리 없는 강도의 건강 활동 또는 회복 시간 확보" : `${exerciseGoal.slice(0, 18)} 실행 시간 확보` });
  } else if (recoveryPattern) {
    suggestions.push({ slot: "회복", text: "짧은 산책, 스트레칭, 눈 휴식 중 하나를 일정에 배치" });
  }
  if (carryovers.length) {
    suggestions.push({ slot: `${secondFree} 정리`, text: `이월 ${carryovers.length}개 검토와 연기·위임 판단` });
  }
  if (appointmentEntries.length >= 4) {
    suggestions.push({ slot: "오전 15분", text: "일정 사이 완충시간과 준비물 확인" });
  } else {
    suggestions.push({ slot: "오전", text: "A업무 60분, B업무 30분, 기록 10분 순서로 배치" });
  }
  if (weatherAdvice) {
    suggestions.push({ slot: "날씨", text: weatherAdvice });
  }
  [personaType, ...(secondaryPersonaTypes || []).slice(0, 1)]
    .map((type) => getPersonaScheduleSuggestion(type))
    .filter(Boolean)
    .forEach((item) => suggestions.push(item));
  suggestions.push({ slot: "마감 전", text: "완료 체크, 내일 첫 행동, 배운 점 1줄 기록" });
  return [...new Map(suggestions.map((item) => [`${item.slot}:${item.text}`, item])).values()];
}

function getPersonaScheduleSuggestion(type = "") {
  const map = {
    ceo: { slot: "대표 블록", text: "의사결정 30분과 위임 확인 15분을 분리 배치" },
    entrepreneur: { slot: "매출 블록", text: "고객 대응과 견적·납기 확인을 먼저 배치" },
    owner: { slot: "운영 점검", text: "오픈/마감 체크와 직원 전달사항을 고정 배치" },
    employee: { slot: "마감 블록", text: "보고 산출물 작성 시간을 먼저 확보" },
    manager: { slot: "팀 점검", text: "팀 병목 확인과 피드백 시간을 분리 배치" },
    student: { slot: "학습 블록", text: "집중 학습 50분과 복습 10분을 한 세트로 배치" },
    growth: { slot: "습관 블록", text: "핵심 습관을 가장 방해가 적은 시간에 배치" },
    secondLife: { slot: "균형 블록", text: "건강 활동과 관계·자산 점검 시간을 무리 없이 배치" },
  };
  return map[type] || null;
}

function applyScheduleSuggestion(suggestion) {
  if (!suggestion) return;
  const day = ensureDay();
  const target = pickScheduleTargetSlot(day, suggestion.slot);
  day.appointments[target] ||= suggestion.text;
  saveState();
  renderDay();
}

function buildDailyAutoBriefing(context = buildPlannerContext()) {
  const intelligence = buildDailyIntelligence(context);
  const next = getNextAppointmentSummary(context.day);
  const openCount = context.openTasks.length;
  const carryCount = context.carryovers.length;
  const openA = context.openTasks.filter((task) => task.priority === "A").length;
  const headline = intelligence.severity === "alert"
    ? "오늘은 줄이고 고정하는 판단이 먼저입니다."
    : openCount
      ? "가장 중요한 한 가지를 시간표에 고정하면 흐름이 안정됩니다."
      : "오늘은 목표와 기록을 연결하기 좋은 상태입니다.";
  return {
    headline,
    items: [
      {
        label: "핵심 업무",
        value: openA ? `A ${openA}` : `${openCount}건`,
        detail: context.openTasks.slice(0, 2).map((task) => stripTaskTimeText(task.text).slice(0, 14)).filter(Boolean).join(" · ") || "업무 1개 추가",
        severity: openA >= 3 ? "warm" : "calm",
      },
      {
        label: "다음 일정",
        value: next.time || "없음",
        detail: next.text || "시간표 비어 있음",
        severity: next.time === "비어 있음" ? "warm" : "calm",
      },
      {
        label: "이월",
        value: `${carryCount}건`,
        detail: carryCount ? "완료·연기·위임 판단" : "정리됨",
        severity: carryCount >= 4 ? "alert" : carryCount ? "warm" : "calm",
      },
      {
        label: "AI 신호",
        value: intelligence.blueprint.value,
        detail: intelligence.blueprint.detail,
        severity: intelligence.severity,
      },
    ],
  };
}

function buildActionableCoachItems(context = buildPlannerContext()) {
  const intelligence = buildDailyIntelligence(context);
  const scheduleSuggestions = generateScheduleSuggestions(context);
  const taskSuggestions = generateTaskSuggestions(context);
  const items = [];
  if (intelligence.blueprint.task) {
    items.push({
      kind: "schedule",
      title: "핵심 업무 시간 고정",
      detail: `${intelligence.blueprint.slot} · ${stripTaskTimeText(intelligence.blueprint.task.text).slice(0, 26)}`,
      cta: "시간표 반영",
      payload: {
        slot: intelligence.blueprint.slot,
        text: `${stripTaskTimeText(intelligence.blueprint.task.text).slice(0, 36)} 실행`,
      },
    });
  }
  const firstTask = taskSuggestions.find((text) => !isSuggestionAlreadyInTasks(context, text));
  if (firstTask) {
    items.push({
      kind: "task",
      title: "우선업무 제안",
      detail: firstTask,
      cta: "오늘 업무 추가",
      payload: { text: firstTask },
    });
  }
  const firstSchedule = scheduleSuggestions.find((item) => item?.text);
  if (firstSchedule) {
    items.push({
      kind: "schedule",
      title: "일정 배분 제안",
      detail: `${firstSchedule.slot} · ${firstSchedule.text}`,
      cta: "일정에 넣기",
      payload: firstSchedule,
    });
  }
  if (context.carryovers.length) {
    items.push({
      kind: "review",
      title: "이월 정리",
      detail: `이월 ${context.carryovers.length}건 중 1건을 완료·연기·위임으로 결정하세요.`,
      cta: "회고 초안",
      payload: { mode: "carry" },
    });
  }
  items.push({
    kind: "review",
    title: "하루 마감",
    detail: "완료, 내일 첫 행동, 개선점을 3줄로 남깁니다.",
    cta: "회고 만들기",
    payload: { mode: "review" },
  });
  return [...new Map(items.map((item) => [`${item.kind}:${item.title}:${item.detail}`, item])).values()];
}

function isSuggestionAlreadyInTasks(context, text = "") {
  const needle = normalizeSearchText(stripTaskTimeText(text)).slice(0, 12);
  if (!needle) return false;
  return [...context.tasks, ...context.carryovers].some((task) => normalizeSearchText(stripTaskTimeText(task.text)).includes(needle));
}

function addTaskToDate(dateKey, text, priority = suggestedTaskPriority(text)) {
  if (!text?.trim()) return null;
  const day = ensureDay(dateKey);
  const task = setTaskCompletionState({ id: newTaskId(), text: text.trim(), status: "미완료", priorityUnset: false }, false);
  normalizeTask(task);
  assignTaskOrder(day, task);
  const targetPriority = priorities.some(([value]) => value === priority) ? priority : "B";
  day.tasks[targetPriority] ||= [];
  day.tasks[targetPriority].push(task);
  return task;
}

function applyCoachAction(action) {
  if (!action) return;
  captureUndo("AI 실행 추천");
  if (action.kind === "task") {
    addTaskToDate(iso(selectedDate), action.payload?.text || action.detail, suggestedTaskPriority(action.payload?.text || action.detail));
    saveState();
    renderAll();
    showUndoNotice("AI 추천 업무를 추가했습니다.");
    return;
  }
  if (action.kind === "schedule") {
    applyScheduleSuggestion(action.payload);
    showUndoNotice("AI 추천 일정을 반영했습니다.");
    return;
  }
  const review = buildEveningReviewCoach(buildPlannerContext());
  applyEveningReviewDraft(review, { preserveUndo: true });
}

function buildEveningReviewCoach(context = buildPlannerContext()) {
  const now = new Date();
  const hour = now.getHours();
  const doneTexts = context.doneTasks.map((task) => stripTaskTimeText(task.text)).filter(Boolean);
  const openTexts = context.openTasks.map((task) => stripTaskTimeText(task.text)).filter(Boolean);
  const nextAction = openTexts[0] || generateTaskSuggestions(context)[0] || "내일 첫 업무 1개 정하기";
  const scheduleCount = context.appointmentEntries.length;
  const doneSummary = doneTexts.length ? doneTexts.slice(0, 3).join(", ") : "오늘 끝낸 작은 성과 1개";
  return {
    timing: hour >= 17 ? "지금 회고하면 내일 첫 행동까지 정리하기 좋습니다." : "하루 중간 점검으로도 사용할 수 있습니다.",
    summary: `${context.doneTasks.length}건 완료, ${context.openTasks.length}건 열림, 일정 ${scheduleCount}건 기준으로 마감 초안을 준비했습니다.`,
    winsText: `완료/성과: ${doneSummary}`,
    carryText: `내일로 넘길 일: ${nextAction}`,
    lessonText: context.trend.completionRate < 50 && context.trend.total >= 4
      ? "개선할 점: 오늘 업무 수를 줄이고 A업무부터 시간표에 고정하기"
      : "개선할 점: 중요한 업무를 먼저 시간표에 올려 실행 흐름 유지하기",
    tomorrowText: nextAction,
  };
}

function applyEveningReviewDraft(review, options = {}) {
  if (!review) return;
  if (!options.preserveUndo) captureUndo("하루 마감 회고");
  const day = ensureDay();
  if (!String(day.wins || "").trim()) day.wins = review.winsText;
  if (!String(day.carry || "").trim()) day.carry = review.carryText;
  if (!String(day.lesson || "").trim()) day.lesson = review.lessonText;
  saveState();
  renderDay();
  showUndoNotice("하루 회고 초안을 넣었습니다.");
}

function applyTomorrowFirstAction(review) {
  if (!review?.tomorrowText) return;
  captureUndo("내일 첫 행동");
  const tomorrow = new Date(selectedDate);
  tomorrow.setDate(tomorrow.getDate() + 1);
  addTaskToDate(iso(tomorrow), review.tomorrowText, suggestedTaskPriority(review.tomorrowText));
  saveState();
  renderAll();
  showUndoNotice("내일 우선업무에 첫 행동을 추가했습니다.");
}

function pickScheduleTargetSlot(day, label = "") {
  const slots = getScheduleSlotsForDay(day);
  const preferred = label.includes("오후") || label.includes("마감") ? ["16:00", "15:00", "14:00"] : label.includes("정리") ? ["13:30", "14:00", "15:00"] : ["09:00", "09:30", "10:00", "08:30"];
  return preferred.find((slot) => slots.includes(slot) && !day.appointments?.[slot] && !isCoveredAppointmentSlot(day, slot, slots)) || slots.find((slot) => !day.appointments?.[slot] && !isCoveredAppointmentSlot(day, slot, slots)) || slots[0] || "09:00";
}

function applyMemoPrompt() {
  const day = ensureDay();
  const context = buildPlannerContext();
  const prompt = [
    "AI 기록 질문:",
    `1. 오늘 가장 중요한 선택은 무엇이었나요? (${context.openTasks.length}개 열린 업무 중 핵심 1개)`,
    `2. 일정 배분에서 막힌 시간대는 어디였나요? (${context.appointmentEntries.length}개 일정 기준)`,
    "3. 내일 아침 첫 20분에 바로 시작할 행동은 무엇인가요?",
  ].join("\n");
  day.memo = day.memo ? `${day.memo}\n${prompt}` : prompt;
  saveState();
  renderDay();
}

function shouldRepeatOnDate(rule, date) {
  normalizeRepeatRule(rule);
  if (!rule.active || !rule.text?.trim()) return false;
  const key = iso(date);
  if (key < rule.startDate) return false;
  if (rule.endMode === "date" && rule.endDate && key > rule.endDate) return false;
  if (rule.deletedFrom && key >= rule.deletedFrom) return false;
  if (rule.frequency === "daily") return rule.weekdays.includes(date.getDay());
  if (rule.frequency === "weekly") {
    if (Number(rule.weekday) !== date.getDay()) return false;
    return rule.weekOfMonth === "every" || getWeekOfMonth(date) === Number(rule.weekOfMonth);
  }
  if (rule.frequency === "monthly") return Number(rule.monthday) === date.getDate();
  if (rule.frequency === "yearly") return false;
  return false;
}

function getWeekOfMonth(date) {
  return Math.floor((date.getDate() - 1) / 7) + 1;
}

function daysInMonth(year, zeroBasedMonth) {
  return new Date(year, zeroBasedMonth + 1, 0).getDate();
}

function nextRepeatDateAfter(rule, fromKey) {
  normalizeRepeatRule(rule);
  const start = parseDate(fromKey);
  if (Number.isNaN(start.getTime())) return "";
  const candidate = new Date(start);
  candidate.setDate(candidate.getDate() + 1);
  const limit = new Date(start);
  limit.setFullYear(limit.getFullYear() + 5);
  while (candidate <= limit) {
    if (shouldRepeatOnDate(rule, candidate)) return iso(candidate);
    candidate.setDate(candidate.getDate() + 1);
  }
  return "";
}

function repeatRuleForTask(task) {
  const match = String(task?.repeatId || "").match(/^repeat-(\d+)-\d{4}-\d{2}-\d{2}$/);
  if (!match) return null;
  const index = Number(match[1]);
  const rule = state.repeats?.priorityTasks?.[index];
  return rule ? normalizeRepeatRule(rule) : null;
}

function shouldCarryRepeatTask(task, currentKey) {
  if (!task?.repeatId) return true;
  const sourceKey = task.repeatSourceDate || task.date || String(task.repeatId).match(/^repeat-\d+-(\d{4}-\d{2}-\d{2})$/)?.[1] || "";
  const rule = repeatRuleForTask(task);
  if (!sourceKey || !rule) return true;
  if (sourceKey >= currentKey || !shouldShowCarryoversForDate(currentKey)) return false;
  if (rule.deletedFrom && currentKey >= rule.deletedFrom) return false;
  if (!repeatRuleAllowsCarryover(rule)) return false;
  const carryUntilKey = repeatCarryUntilKey(rule, sourceKey);
  return Boolean(carryUntilKey && currentKey <= carryUntilKey);
}

function repeatRuleAllowsCarryover(rule) {
  normalizeRepeatRule(rule);
  if (rule.carryMode === "carry") return true;
  if (rule.carryMode === "none") return false;
  return rule.frequency !== "daily";
}

function repeatCarryUntilKey(rule, sourceKey) {
  const nextKey = nextRepeatDateAfter(rule, sourceKey);
  if (!nextKey) return "";
  const nextDate = parseDate(nextKey);
  if (Number.isNaN(nextDate.getTime())) return "";
  nextDate.setDate(nextDate.getDate() - 1);
  return iso(nextDate);
}

function resetFutureRepeatOccurrences(ruleIndex, fromKey = iso(selectedDate)) {
  Object.entries(state.days || {}).forEach(([key, day]) => {
    if (key < fromKey) return;
    normalizeDayTasks(day, key);
    priorities.forEach(([priority]) => {
      day.tasks[priority] = day.tasks[priority].filter((task) => task.repeatId !== `repeat-${ruleIndex}-${key}`);
    });
    day.deletedRepeatIds = (day.deletedRepeatIds || []).filter((id) => id !== `repeat-${ruleIndex}-${key}`);
  });
}

function markRepeatRuleChanged(rule, index) {
  const key = iso(selectedDate || todayInPlanner());
  if (!isValidIsoDate(rule.startDate)) rule.startDate = key;
  rule.deletedFrom = "";
  resetFutureRepeatOccurrences(index, earliestIsoDate(rule.startDate, key));
}

function applyRepeatingPriorityTasks(key = iso(selectedDate)) {
  const day = state.days[key];
  if (!day) return;
  const date = parseDate(key);
  ensureRepeatPriorityRows();
  state.repeats.priorityTasks.forEach((rule, index) => {
    if (!shouldRepeatOnDate(rule, date)) return;
    const priority = ["A", "B", "C"].includes(rule.priority) ? rule.priority : "A";
    const repeatId = `repeat-${index}-${key}`;
    if (Array.isArray(day.deletedRepeatIds) && day.deletedRepeatIds.includes(repeatId)) return;
    let existingPriority = "";
    let existingTask = null;
    priorities.some(([candidate]) => {
      existingTask = day.tasks[candidate].find((task) => task.repeatId === repeatId);
      existingPriority = existingTask ? candidate : "";
      return Boolean(existingTask);
    });
    if (existingTask) {
      return;
    }
    const task = setTaskCompletionState({
      id: repeatId,
      text: rule.text.trim(),
      status: "미완료",
      repeatId,
      repeatStartDate: rule.startDate,
      repeatSourceDate: key,
      priorityUnset: false,
    }, false);
    assignTaskOrder(day, task);
    day.tasks[priority].push(task);
  });
}

function ensureMonthlyRepeatOccurrencesForDate(key) {
  if (!isValidIsoDate(key)) return;
  const date = parseDate(key);
  if ((state.repeats?.priorityTasks || []).some((rule) => rule.frequency === "monthly" && shouldRepeatOnDate(rule, date))) {
    ensureDay(key);
  }
}

function latestMonthlyRepeatDateBefore(rule, key) {
  normalizeRepeatRule(rule);
  if (rule.frequency !== "monthly" || !rule.active || !rule.text.trim()) return "";
  const limit = parseDate(key);
  limit.setDate(limit.getDate() - 1);
  if (rule.endMode === "date" && rule.endDate && iso(limit) > rule.endDate) limit.setTime(parseDate(rule.endDate).getTime());
  if (rule.deletedFrom && iso(limit) >= rule.deletedFrom) {
    limit.setTime(parseDate(rule.deletedFrom).getTime());
    limit.setDate(limit.getDate() - 1);
  }
  // Even a 31st-of-month rule has an occurrence within these three months.
  // Look up only the latest cycle, without generating an unbounded history.
  for (let offset = 0; offset < 3; offset += 1) {
    const first = new Date(limit.getFullYear(), limit.getMonth() - offset, 1);
    if (rule.monthday > daysInMonth(first.getFullYear(), first.getMonth())) continue;
    const date = new Date(first.getFullYear(), first.getMonth(), rule.monthday);
    if (date <= limit && shouldRepeatOnDate(rule, date)) return iso(date);
  }
  return "";
}

function ensureDueMonthlyRepeatOccurrences(currentKey) {
  (state.repeats?.priorityTasks || []).forEach((rule) => {
    const key = latestMonthlyRepeatDateBefore(rule, currentKey);
    if (key) ensureMonthlyRepeatOccurrencesForDate(key);
  });
}

function renderRepeatPriorityList() {
  const node = el("repeatPriorityList");
  if (!node) return;
  ensureRepeatPriorityRows();
  node.innerHTML = "";
  node.classList.toggle("is-editor-open", repeatManagerMode !== "list");

  const shell = document.createElement("div");
  shell.className = "repeat-manager-layout";

  const editor = renderRepeatRuleEditor();
  if (editor) shell.appendChild(editor);

  const listSection = document.createElement("section");
  listSection.className = "repeat-summary-section";
  listSection.innerHTML = `
    <div class="repeat-summary-head">
      <div>
        <strong>반복업무 목록</strong>
        <small>연간 · 월간 · 주간 · 매일 순으로 정렬됩니다.</small>
      </div>
      <button class="repeat-new-rule" type="button">새 반복업무</button>
    </div>
  `;
  listSection.querySelector(".repeat-new-rule").onclick = () => openRepeatManager("create");

  const list = document.createElement("div");
  list.className = "repeat-summary-list";
  const entries = getSortedRepeatRuleEntries();
  if (!entries.length) {
    list.innerHTML = `
      <div class="repeat-empty-state">
        <strong>아직 반복업무가 없습니다.</strong>
        <span>매일 운동, 매주 회고, 매월 납부처럼 반복되는 일을 한 건씩 추가하세요.</span>
      </div>
    `;
  }
  entries.forEach(({ rule, index }) => {
    const item = document.createElement("article");
    item.className = "repeat-summary-item";
    if (index === repeatEditingIndex && repeatManagerMode === "edit") item.classList.add("is-editing");
    item.innerHTML = `
      <button class="repeat-summary-main" type="button" data-repeat-edit="${index}">
        <span class="repeat-summary-priority">${escapeHtml(rule.priority || "A")}</span>
        <span class="repeat-summary-copy">
          <strong>${escapeHtml(rule.text || "반복 업무")}</strong>
          <small>${escapeHtml(repeatRuleMeta(rule))}</small>
        </span>
      </button>
      <button class="repeat-summary-delete" type="button" data-repeat-delete="${index}" aria-label="반복업무 삭제">×</button>
    `;
    item.querySelector("[data-repeat-edit]").onclick = () => openRepeatManager("edit", index);
    item.querySelector("[data-repeat-delete]").onclick = () => deleteRepeatRule(index);
    list.appendChild(item);
  });
  listSection.appendChild(list);
  shell.appendChild(listSection);
  node.appendChild(shell);
}

function cloneRepeatRule(rule = emptyRepeatRule()) {
  return normalizeRepeatRule(JSON.parse(JSON.stringify(rule || emptyRepeatRule())));
}

function renderRepeatRuleEditor() {
  if (repeatManagerMode === "list") return null;
  const isEdit = repeatManagerMode === "edit" && repeatEditingIndex >= 0;
  if (!repeatEditingDraft) {
    repeatEditingDraft = isEdit
      ? cloneRepeatRule(state.repeats?.priorityTasks?.[repeatEditingIndex] || emptyRepeatRule())
      : emptyRepeatRule();
  }
  const rule = normalizeRepeatRule(repeatEditingDraft);
  const panel = document.createElement("section");
  panel.className = "repeat-editor-panel";
  panel.innerHTML = `
    <div class="repeat-editor-title">
      <div>
        <strong>${isEdit ? "반복업무 수정" : "새 반복업무"}</strong>
        <small>${isEdit ? "선택한 한 건만 수정합니다." : "필요한 정보만 입력한 뒤 저장하세요."}</small>
      </div>
      <button class="repeat-editor-close" type="button" aria-label="편집 닫기">×</button>
    </div>
    <div class="repeat-rule-row repeat-editor-row">
      <input class="repeat-active" type="checkbox" ${rule.active ? "checked" : ""} aria-label="반복 사용" />
      <select class="repeat-priority" aria-label="중요도">
        ${["A", "B", "C"].map((priority) => `<option value="${priority}" ${rule.priority === priority ? "selected" : ""}>${priority}</option>`).join("")}
      </select>
      <input class="repeat-text" type="text" value="${escapeAttr(rule.text)}" placeholder="반복 업무" />
      <select class="repeat-frequency" aria-label="반복 주기">
        ${repeatFrequencies.map(([value, label]) => `<option value="${value}" ${rule.frequency === value ? "selected" : ""}>${label}</option>`).join("")}
      </select>
      <select class="repeat-carry-mode" aria-label="미완료 이월 설정">
        ${repeatCarryOptions.map(([value, label]) => `<option value="${value}" ${rule.carryMode === value ? "selected" : ""}>${label}</option>`).join("")}
      </select>
      <div class="repeat-target-cell">${renderRepeatTargetControl(rule)}</div>
      <label class="repeat-date-field">
        <span>시작</span>
        <input class="repeat-start-date" type="date" value="${escapeAttr(rule.startDate)}" aria-label="반복 시작일" />
      </label>
      <select class="repeat-end-mode" aria-label="반복 종료 설정">
        <option value="none" ${rule.endMode !== "date" ? "selected" : ""}>종료없음</option>
        <option value="date" ${rule.endMode === "date" ? "selected" : ""}>종료일</option>
      </select>
      <input class="repeat-end-date" type="date" value="${escapeAttr(rule.endDate)}" ${rule.endMode === "date" ? "" : "disabled"} aria-label="반복 종료일" />
    </div>
    <div class="repeat-editor-actions">
      ${isEdit ? `<button class="repeat-editor-delete" type="button">삭제</button>` : ""}
      <span></span>
      <button class="repeat-editor-cancel" type="button">취소</button>
      <button class="repeat-editor-save" type="button">저장</button>
    </div>
  `;
  bindRepeatEditor(panel, rule, isEdit);
  return panel;
}

function bindRepeatEditor(panel, rule, isEdit) {
  const rerenderEditor = () => {
    repeatEditingDraft = rule;
    renderRepeatPriorityList();
    requestAnimationFrame(() => document.querySelector("#repeatPriorityList .repeat-text")?.focus());
  };
  panel.querySelector(".repeat-editor-close").onclick = () => openRepeatManager("list");
  panel.querySelector(".repeat-editor-cancel").onclick = () => openRepeatManager("list");
  panel.querySelector(".repeat-active").onchange = (event) => {
    rule.active = event.target.checked;
  };
  panel.querySelector(".repeat-priority").onchange = (event) => {
    rule.priority = event.target.value;
  };
  panel.querySelector(".repeat-text").oninput = (event) => {
    rule.text = event.target.value;
  };
  panel.querySelector(".repeat-frequency").onchange = (event) => {
    rule.frequency = event.target.value;
    setRepeatAnchorToSelectedDate(rule);
    rerenderEditor();
  };
  panel.querySelector(".repeat-carry-mode").onchange = (event) => {
    rule.carryMode = event.target.value;
  };
  panel.querySelector(".repeat-weekday")?.addEventListener("change", (event) => {
    rule.weekday = Number(event.target.value);
  });
  panel.querySelector(".repeat-week-of-month")?.addEventListener("change", (event) => {
    rule.weekOfMonth = event.target.value;
    rule.weeklyMode = rule.weekOfMonth === "every" ? "every" : "nth";
  });
  panel.querySelector(".repeat-weekday-toggle")?.addEventListener("click", () => {
    panel.querySelector(".repeat-weekday-popover")?.toggleAttribute("hidden");
  });
  panel.querySelectorAll(".repeat-weekdays input[type='checkbox']").forEach((checkbox) => {
    checkbox.addEventListener("change", () => {
      const selected = Array.from(panel.querySelectorAll(".repeat-weekdays input[type='checkbox']:checked")).map((item) => Number(item.value));
      rule.weekdays = selected.length ? selected : [Number(checkbox.value)];
      if (!selected.length) checkbox.checked = true;
      const toggle = panel.querySelector(".repeat-weekday-toggle");
      if (toggle) toggle.textContent = repeatWeekdaySummary(rule);
    });
  });
  panel.querySelector(".repeat-monthday")?.addEventListener("change", (event) => {
    rule.monthday = Number(event.target.value);
  });
  panel.querySelector(".repeat-month-date")?.addEventListener("change", (event) => {
    const date = parseDate(event.target.value);
    if (Number.isNaN(date.getTime())) return;
    rule.monthday = date.getDate();
  });
  panel.querySelector(".repeat-month")?.addEventListener("change", (event) => {
    rule.month = Number(event.target.value);
  });
  panel.querySelector(".repeat-yearly-anniversary")?.addEventListener("click", () => {
    prepareAnniversaryFromRepeatRule(rule);
    closeRepeatManager();
  });
  panel.querySelector(".repeat-start-date").onchange = (event) => {
    rule.startDate = isValidIsoDate(event.target.value) ? event.target.value : rule.startDate;
  };
  const endMode = panel.querySelector(".repeat-end-mode");
  const endDate = panel.querySelector(".repeat-end-date");
  endMode.onchange = () => {
    rule.endMode = endMode.value === "date" ? "date" : "none";
    if (rule.endMode === "date" && !isValidIsoDate(rule.endDate)) rule.endDate = rule.startDate;
    if (rule.endMode !== "date") rule.endDate = "";
    if (endDate) {
      endDate.disabled = rule.endMode !== "date";
      endDate.value = rule.endDate;
    }
  };
  endDate.onchange = () => {
    rule.endDate = isValidIsoDate(endDate.value) ? endDate.value : "";
    if (rule.endDate) rule.endMode = "date";
  };
  panel.querySelector(".repeat-editor-save").onclick = () => saveRepeatEditor(rule, isEdit);
  panel.querySelector(".repeat-editor-delete")?.addEventListener("click", () => deleteRepeatRule(repeatEditingIndex));
}

function saveRepeatEditor(rule, isEdit) {
  normalizeRepeatRule(rule);
  if (!rule.text.trim()) {
    alert("반복 업무 내용을 입력하세요.");
    document.querySelector("#repeatPriorityList .repeat-text")?.focus();
    return;
  }
  state.repeats ||= { priorityTasks: [] };
  state.repeats.priorityTasks ||= [];
  if (isEdit && repeatEditingIndex >= 0) {
    const target = state.repeats.priorityTasks[repeatEditingIndex];
    if (!target) return;
    captureUndo("반복 우선업무 수정");
    const previousStart = target.startDate;
    Object.assign(target, rule);
    resetFutureRepeatOccurrences(repeatEditingIndex, earliestIsoDate(previousStart, target.startDate, iso(selectedDate || todayInPlanner())));
  } else {
    captureUndo("반복 우선업무 추가");
    const nextRule = cloneRepeatRule(rule);
    state.repeats.priorityTasks.push(nextRule);
    resetFutureRepeatOccurrences(state.repeats.priorityTasks.length - 1, nextRule.startDate);
  }
  saveState();
  repeatManagerMode = "list";
  repeatEditingIndex = -1;
  repeatEditingDraft = null;
  renderRepeatPriorityList();
  renderDay({ forceLists: true });
}

function deleteRepeatRule(index) {
  const rule = state.repeats?.priorityTasks?.[index];
  if (!rule) return;
  if (!confirmDelete("이 반복 우선업무를 삭제할까요? 이전 기록은 유지되고 오늘 이후 반복만 중단됩니다.")) return;
  captureUndo("반복 우선업무 삭제");
  rule.active = false;
  rule.deletedFrom = iso(selectedDate || todayInPlanner());
  rule.removed = true;
  resetFutureRepeatOccurrences(index, rule.deletedFrom);
  saveState();
  repeatManagerMode = "list";
  repeatEditingIndex = -1;
  repeatEditingDraft = null;
  renderRepeatPriorityList();
  renderDay();
  showUndoNotice("반복 우선업무를 삭제했습니다.");
}

function repeatRuleMeta(rule) {
  return [getRepeatFrequencyLabel(rule.frequency), repeatRuleTargetLabel(rule), repeatRuleDateLabel(rule)]
    .filter(Boolean)
    .join(" · ");
}

function getRepeatFrequencyLabel(value) {
  return repeatFrequencies.find(([key]) => key === value)?.[1] || "반복";
}

function repeatRuleTargetLabel(rule) {
  if (rule.frequency === "daily") return repeatWeekdaySummary(rule);
  if (rule.frequency === "weekly") {
    const weekLabel = repeatWeekOptions.find(([value]) => value === String(rule.weekOfMonth || "every"))?.[1] || "매주";
    return `${weekLabel} ${getWeekdayLabel(Number(rule.weekday))}`;
  }
  if (rule.frequency === "monthly") return `${Number(rule.monthday) || 1}일`;
  if (rule.frequency === "yearly") return `${Number(rule.month) || 1}/${Number(rule.monthday) || 1}`;
  return "";
}

function repeatRuleDateLabel(rule) {
  const start = isValidIsoDate(rule.startDate) ? `시작 ${formatCompactMonthDay(rule.startDate)}` : "";
  const end = rule.endMode === "date" && isValidIsoDate(rule.endDate) ? `종료 ${formatCompactMonthDay(rule.endDate)}` : "종료없음";
  return [start, end].filter(Boolean).join(" · ");
}

function getSortedRepeatRuleEntries() {
  const entries = (state.repeats?.priorityTasks || [])
    .map((rule, index) => ({ rule: normalizeRepeatRule(rule), index }))
    .filter(({ rule }) => !rule.removed && Boolean(rule.text?.trim()));
  return entries.sort((a, b) => {
    const frequencyDelta = (repeatFrequencySortOrder[a.rule.frequency] ?? 9) - (repeatFrequencySortOrder[b.rule.frequency] ?? 9);
    if (frequencyDelta) return frequencyDelta;
    return a.index - b.index;
  });
}

function openRepeatManager(mode = "list", index = -1) {
  if (typeof mode === "object") mode = "list";
  ensureRepeatPriorityRows();
  if (isMobileDayFocusActive()) resetMobileDayFocusToSplit({ blur: true });
  repeatManagerMode = ["list", "create", "edit"].includes(mode) ? mode : "list";
  repeatEditingIndex = repeatManagerMode === "edit" ? Number(index) : -1;
  repeatEditingDraft = repeatManagerMode === "edit"
    ? cloneRepeatRule(state.repeats?.priorityTasks?.[repeatEditingIndex] || emptyRepeatRule())
    : repeatManagerMode === "create"
      ? emptyRepeatRule()
      : null;
  renderRepeatPriorityList();
  const dialog = el("repeatManagerDialog");
  if (dialog) dialog.hidden = false;
  requestAnimationFrame(() => {
    const focusTarget = repeatManagerMode === "list"
      ? document.querySelector("#repeatPriorityList .repeat-new-rule")
      : document.querySelector("#repeatPriorityList .repeat-text");
    focusTarget?.focus();
  });
}

function closeRepeatManager() {
  const dialog = el("repeatManagerDialog");
  if (!dialog || dialog.hidden) return;
  dialog.hidden = true;
  repeatManagerMode = "list";
  repeatEditingIndex = -1;
  repeatEditingDraft = null;
  renderDay();
}


function setRepeatAnchorToSelectedDate(rule) {
  const baseDate = selectedDate || todayInPlanner();
  if (rule.frequency === "daily") rule.weekdays = getWeekdayIndices();
  if (rule.frequency === "weekly") {
    rule.weekday = baseDate.getDay();
    rule.weekOfMonth = "every";
    rule.weeklyMode = "every";
  }
  if (rule.frequency === "monthly") rule.monthday = baseDate.getDate();
  if (rule.frequency === "yearly") {
    rule.month = baseDate.getMonth() + 1;
    rule.monthday = baseDate.getDate();
  }
  normalizeRepeatRule(rule);
}

function renderRepeatTargetControl(rule) {
  if (rule.frequency === "daily") {
    const weekdayLabels = getWeekdayLabels();
    const selected = Array.isArray(rule.weekdays) && rule.weekdays.length ? rule.weekdays : getWeekdayIndices();
    const summary = repeatWeekdaySummary(rule);
    return `
      <div class="repeat-weekday-picker">
        <button class="repeat-weekday-toggle" type="button" aria-label="반복 요일 선택">${escapeHtml(summary || "요일 선택")}</button>
        <div class="repeat-weekday-popover" hidden>
          <div class="repeat-weekdays" aria-label="반복 요일 선택">
            ${weekdayLabels.map((day, dayIndex) => `
              <label>
                <input type="checkbox" value="${dayIndex}" ${selected.includes(dayIndex) ? "checked" : ""} />
                <span>${day}</span>
              </label>
            `).join("")}
          </div>
        </div>
      </div>
    `;
  }
  if (rule.frequency === "weekly") {
    return `
      <div class="repeat-weekly-controls">
        <select class="repeat-week-of-month" aria-label="반복 주차">
          ${repeatWeekOptions.map(([value, label]) => `<option value="${value}" ${String(rule.weekOfMonth || "every") === value ? "selected" : ""}>${label}</option>`).join("")}
        </select>
        <select class="repeat-weekday" aria-label="반복 요일">
          ${getWeekdayLabels().map((day, dayIndex) => `<option value="${dayIndex}" ${Number(rule.weekday) === dayIndex ? "selected" : ""}>${day}</option>`).join("")}
        </select>
      </div>
    `;
  }
  if (rule.frequency === "monthly") {
    const baseDate = selectedDate || todayInPlanner();
    const pickerDate = `${baseDate.getFullYear()}-${pad(baseDate.getMonth() + 1)}-${pad(Math.min(Number(rule.monthday) || baseDate.getDate(), daysInMonth(baseDate.getFullYear(), baseDate.getMonth())))}`;
    return `
      <label class="repeat-month-calendar">
        <span>${Number(rule.monthday) || baseDate.getDate()}일</span>
        <input class="repeat-month-date" type="date" value="${escapeAttr(pickerDate)}" aria-label="매월 반복 날짜 선택" />
      </label>
    `;
  }
  if (rule.frequency === "yearly") {
    return `
      <div class="repeat-yearly-controls">
        <span class="repeat-target-static">연간 기념일에서 관리</span>
        <button class="repeat-yearly-anniversary" type="button">기념일로 만들기</button>
      </div>
    `;
  }
  return `<span class="repeat-target-static">매일</span>`;
}

function repeatWeekdaySummary(rule) {
  const selected = Array.isArray(rule.weekdays) && rule.weekdays.length ? rule.weekdays : getWeekdayIndices();
  return selected.length === 7 ? "매일" : selected.map((dayIndex) => getWeekdayLabel(dayIndex)).filter(Boolean).join(", ");
}

function renderDayCompass() {
  const node = el("dayCompass");
  if (!node) return;
  const title = document.querySelector(".day-compass-title-text");
  const weekStart = startOfWeek(selectedDate);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  const isKorean = getAppLanguage() === "ko";
  if (title) title.textContent = `${isKorean ? "주간 초점" : "Weekly Focus"} (${formatCompassDate(weekStart)} ~ ${formatCompassDate(weekEnd)})`;
  const week = ensureWeek();
  const roleNames = compassRoleNames();
  while (week.compass.length < roleNames.length) {
    week.compass.push({ role: roleNames[week.compass.length], goal: "", action: "" });
  }
  node.innerHTML = "";
  const priorityBlock = document.createElement("section");
  priorityBlock.className = "weekly-priority-block";
  priorityBlock.innerHTML = `<h4>${isKorean ? "금주의 주요일정" : "Week Focus List"}</h4>`;
  week.priorities.forEach((item, index) => {
    item = normalizeWeeklyPriority(item || setTaskCompletionState({ text: "", status: "미완료", priorityUnset: true }, false));
    week.priorities[index] = item;
    const marker = getTaskMarker(item);
    const isStruck = shouldStrikeTask(item);
    const menuValue = getPriorityMenuValue(item, item.priority);
    const statusControl = getTaskStatusControl(item, menuValue);
    const row = document.createElement("div");
    row.className = `weekly-priority-row task-row priority-${menuValue === "A" ? "a" : "none"} marker-${marker} ${item.status === "위임" ? "is-delegated" : ""} ${isStruck ? "done" : ""}`;
    row.innerHTML = `
      <button class="task-cycle" type="button" aria-label="주요일정 상태 변경">${getTaskMarkerLabel(marker)}</button>
      <div class="task-status-cell" data-status="${escapeAttr(getTaskStatusLabel(item, menuValue))}">${getTaskStatusDisplay(item, menuValue)}${statusControl}</div>
      <input class="weekly-priority-text" type="text" value="${escapeAttr(item.text)}" placeholder="${isKorean ? `주요 일정 ${index + 1}` : `Week item ${index + 1}`}" />
      <button class="weekly-priority-delete" type="button" aria-label="${isKorean ? "주요일정 삭제" : "Delete week item"}" title="${isKorean ? "삭제" : "Delete"}">×</button>
    `;
    const cycle = row.querySelector(".task-cycle");
    const prioritySelect = row.querySelector(".priority-select");
    const delegateInput = row.querySelector(".delegate-input");
    const postponeDateButton = row.querySelector(".postpone-date-button");
    const text = row.querySelector(".weekly-priority-text");
    const deleteButton = row.querySelector(".weekly-priority-delete");
    cycle.addEventListener("pointerdown", (event) => {
      event.stopPropagation();
    });
    cycle.onclick = (event) => {
      event.preventDefault();
      event.stopPropagation();
      const selectedWeekKey = weekKey(selectedDate);
      const selectedDayKey = iso(selectedDate);
      runTaskCycleActionOnce(item, `weekly:${selectedWeekKey}:${index}:${item.text || ""}`, cycle, () => {
        const feedback = cycleTaskMarker(item, selectedDayKey);
        if (!weeklyPriorityShouldCarry(item)) removeWeeklyPriorityCarryoversAfterWeek(selectedWeekKey, item);
        reflectTaskMarkerOnRow(row, item);
        showTaskCycleFeedback(cycle, feedback);
        saveCriticalPlannerAction("금주의 주요일정 저장 중");
        renderDayCompass();
        renderWeek();
      });
    };
    if (prioritySelect) {
      let handledValue = "";
      const applyPrioritySelection = () => {
        if (handledValue === prioritySelect.value) return;
        handledValue = prioritySelect.value;
        updateTaskRowPriorityVisual(row, prioritySelect.value);
        handleWeeklyPriorityMenuChange(item, prioritySelect.value);
      };
      prioritySelect.oninput = applyPrioritySelection;
      prioritySelect.onchange = applyPrioritySelection;
    }
    if (delegateInput) {
      delegateInput.oninput = () => {
        updateTaskDelegate(item, delegateInput.value);
      };
    }
    if (postponeDateButton) {
      bindPostponeDateControl(postponeDateButton, () => {
        openPostponeDatePicker(
          postponeDateButton,
          item.postponeDate || iso(selectedDate),
          (dateKey) => {
            scheduleWeeklyPriorityPostpone(item, dateKey);
          },
        );
      }, { task: item });
    }
    text.oninput = () => {
      item.text = text.value;
      normalizeWeeklyPriority(item);
      saveState();
    };
    deleteButton.addEventListener("pointerdown", (event) => {
      event.stopPropagation();
    });
    deleteButton.onclick = (event) => {
      event.preventDefault();
      event.stopPropagation();
      deleteWeeklyPriorityItem(week, index);
    };
    priorityBlock.appendChild(row);
  });
  const addPriority = document.createElement("button");
  addPriority.type = "button";
  addPriority.className = "add-row weekly-priority-add";
  addPriority.textContent = isKorean ? "주요일정 추가" : "Add Week Item";
  addPriority.onclick = () => {
    week.priorities.push(setTaskCompletionState({ id: newTaskId(), text: "", status: "미완료", priorityUnset: true }, false));
    saveState({ fastSave: true });
    renderDayCompass();
    window.requestAnimationFrame(() => {
      const inputs = priorityBlock.querySelectorAll(".weekly-priority-text");
      inputs[inputs.length - 1]?.focus();
    });
  };
  priorityBlock.appendChild(addPriority);
  node.appendChild(priorityBlock);
  week.compass.forEach((item, index) => {
    normalizeCompassItem(item);
    item.role = roleNames[index] || item.role || `Role ${index + 1}`;
    const row = document.createElement("div");
    row.className = "compass-row";
    row.innerHTML = `
      <span class="row-label">${item.role}</span>
      <input type="text" value="${escapeAttr(item.goal)}" placeholder="This week's goal" />
      <div class="compass-actions">
        ${item.actions.slice(0, 2).map((value, actionIndex) => `<input type="text" value="${escapeAttr(value)}" placeholder="Action ${actionIndex + 1}" />`).join("")}
      </div>
    `;
    const inputs = row.querySelectorAll("input");
    inputs[0].oninput = (event) => {
      item.goal = event.target.value;
      saveState();
      renderWeek();
    };
    inputs.forEach((input, inputIndex) => {
      if (inputIndex === 0) return;
      input.oninput = (event) => {
        item.actions[inputIndex - 1] = event.target.value;
        item.action = item.actions[0] || "";
        saveState();
        renderWeek();
      };
    });
    node.appendChild(row);
  });
}

function deleteWeeklyPriorityItem(week, index) {
  if (!week?.priorities?.[index]) return;
  const item = normalizeWeeklyPriority(week.priorities[index]);
  const text = String(item.text || "").trim();
  if (text && !confirmDelete(`금주의 주요일정 '${text}'을 삭제할까요?`)) return;
  if (item.weeklyPostponeId) removeWeeklyPostponedTaskOccurrence(item.weeklyPostponeId);
  if (text) {
    markWeeklyPriorityDeletedForWeek(week, item);
    removeWeeklyPriorityCarryoversAfterWeek(weekKey(selectedDate), item);
  }
  week.priorities.splice(index, 1);
  compactWeeklyPriorities(week);
  saveCriticalPlannerAction("금주의 주요일정 삭제 저장 중");
  renderDayCompass();
  renderWeek();
}

function handleWeeklyPriorityMenuChange(item, value) {
  normalizeWeeklyPriority(item);
  const saveAndRefreshWeeklyPriorities = () => {
    saveCriticalPlannerAction("금주의 주요일정 저장 중");
    renderDayCompass();
    renderWeek();
  };
  if (["위임", "취소", "연기"].includes(value)) {
    applyInactiveTaskStatus(item, value);
    if (!weeklyPriorityShouldCarry(item)) removeWeeklyPriorityCarryoversAfterWeek(weekKey(selectedDate), item);
    saveAndRefreshWeeklyPriorities();
    return;
  }
  if (["A", "B", "C"].includes(value)) {
    item.priority = value;
    item.priorityUnset = false;
    clearInactiveTaskStatus(item);
    setTaskCompletionState(item, isTaskCompleted(item));
    saveAndRefreshWeeklyPriorities();
    return;
  }
  item.priorityUnset = true;
  clearInactiveTaskStatus(item);
  setTaskCompletionState(item, isTaskCompleted(item));
  saveAndRefreshWeeklyPriorities();
}

function scheduleWeeklyPriorityPostpone(item, targetDate) {
  if (!item || !targetDate || Number.isNaN(parseDate(targetDate).getTime())) return;
  normalizeWeeklyPriority(item);
  item.status = "연기";
  setTaskCompletionState(item, false);
  item.postponeDate = targetDate;
  item.postponeMode = "";
  item.priorityUnset = false;
  item.weeklyPostponeId ||= `weekly-postpone-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const sourceWeekKey = weekKey(selectedDate);
  const targetDay = ensureDay(targetDate);
  const targetPriority = ["A", "B", "C"].includes(item.priority) ? item.priority : "A";
  const text = String(item.text || "").trim();

  removeWeeklyPostponedTaskOccurrence(item.weeklyPostponeId, targetDate);
  let existingTask = null;
  let existingPriority = "";
  priorities.some(([candidate]) => {
    existingTask = targetDay.tasks[candidate].find((task) => task.weeklyPostponedFrom === item.weeklyPostponeId);
    existingPriority = existingTask ? candidate : "";
    return Boolean(existingTask);
  });

  if (!existingTask && text) {
    existingTask = setTaskCompletionState({
      id: newTaskId(),
      text,
      status: "미완료",
      priorityUnset: false,
      weeklyPostponedFrom: item.weeklyPostponeId,
      weeklyPostponedSourceWeek: sourceWeekKey,
      originalPriority: targetPriority,
    }, false);
    assignTaskOrder(targetDay, existingTask);
    targetDay.tasks[targetPriority].push(existingTask);
  } else if (existingTask) {
    existingTask.text = text;
    existingTask.status = "미완료";
    setTaskCompletionState(existingTask, false);
    existingTask.priorityUnset = false;
    existingTask.originalPriority = targetPriority;
    if (existingPriority && existingPriority !== targetPriority) {
      targetDay.tasks[existingPriority] = targetDay.tasks[existingPriority].filter((task) => task !== existingTask);
      targetDay.tasks[targetPriority].push(existingTask);
    }
  }

  if (existingTask) syncTaskTimeHintToSchedule(existingTask, targetDay, { dayKey: targetDate });
  saveCriticalPlannerAction("금주의 주요일정 연기 저장 중");
  renderAll();
}

function removeWeeklyPostponedTaskOccurrence(weeklyPostponeId, keepDate = "") {
  if (!weeklyPostponeId) return false;
  let changed = false;
  Object.entries(state.days || {}).forEach(([key, day]) => {
    if (key === keepDate || !day?.tasks) return;
    normalizeDayTasks(day, key);
    priorities.forEach(([priority]) => {
      const list = day.tasks[priority] || [];
      const next = list.filter((task) => task.weeklyPostponedFrom !== weeklyPostponeId);
      if (next.length !== list.length) {
        day.tasks[priority] = next;
        changed = true;
      }
    });
  });
  return changed;
}

function positionDaySwipe(panel = currentDayPanel || "main", force = false) {
  const node = el("daySwipe");
  if (!node || !isPagedDaySwipe()) return;
  const key = `${iso(selectedDate)}:${panel}`;
  const target = node.querySelector(`[data-panel="${panel}"]`);
  const distance = target ? Math.abs(target.offsetLeft - node.scrollLeft) : 0;
  if (!force && daySwipeKey === key && panel === "main" && distance < 6) return;
  daySwipeKey = key;
  currentDayPanel = panel;
  updateDayGuideState();
  window.requestAnimationFrame(() => scrollDayPanel(panel, "auto"));
}

function stabilizeDaySwipePosition(panel = "main") {
  positionDaySwipe(panel, true);
  [80, 220, 520, 980].forEach((delay) => {
    window.setTimeout(() => positionDaySwipe(panel, true), delay);
  });
}

function scrollDayPanel(panel, behavior = "smooth") {
  const node = el("daySwipe");
  if (!node) return;
  if (isMobileDayFocusActive() && panel !== "main") resetMobileDayFocusToSplit({ blur: true });
  const target = node.querySelector(`[data-panel="${panel}"]`);
  if (!target) return;
  dayPanelProgrammaticScrollUntil = Date.now() + (behavior === "smooth" ? 520 : 140);
  currentDayPanel = panel;
  updateDayGuideState();
  const left = target.offsetLeft;
  window.requestAnimationFrame(() => {
    // "auto" inherits CSS scroll-behavior:smooth. Startup/resize alignment
    // must finish immediately so a completion target cannot slide under a tap.
    node.scrollTo({ left, behavior: behavior === "auto" ? "instant" : behavior });
    if (behavior === "auto") {
      window.setTimeout(() => {
        if (Math.abs(node.scrollLeft - left) > 4) node.scrollTo({ left, behavior: "instant" });
      }, 80);
    }
  });
}

function updateDayGuideState() {
  document.querySelectorAll("[data-day-panel-jump]").forEach((button) => {
    const active = button.dataset.dayPanelJump === currentDayPanel;
    button.classList.toggle("is-active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
}

function setSettingsTab(tab = "user") {
  settingsTab = tab === "app" ? "app" : "user";
  updateSettingsTabState();
}

function updateSettingsTabState() {
  document.querySelectorAll("[data-settings-tab]").forEach((button) => {
    const active = button.dataset.settingsTab === settingsTab;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-selected", String(active));
  });
  document.querySelectorAll("[data-settings-panel]").forEach((panel) => {
    panel.hidden = panel.dataset.settingsPanel !== settingsTab;
  });
}

function setupPulsePanelSwipe() {
  const zone = el("dailyPulseZone");
  if (!zone) return;
  let startX = 0;
  let startY = 0;
  let startPanel = currentDayPanel;
  zone.addEventListener("pointerdown", (event) => {
    startX = event.clientX;
    startY = event.clientY;
    startPanel = closestDayPanel();
  });
  zone.addEventListener("pointerup", (event) => {
    if (!startX) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    const fromPanel = startPanel;
    startX = 0;
    startY = 0;
    startPanel = currentDayPanel;
    if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    stepDayPanel(dx < 0 ? 1 : -1, fromPanel);
  });
}

function renderTaskBoard(day, dayKey = iso(selectedDate), displayItems = null) {
  const board = el("taskBoard");
  const focusedDecisionKey = board.contains(document.activeElement) ? document.activeElement?.dataset?.projectDecisionKey : "";
  const focusedDecisionTaskId = focusedDecisionKey ? document.activeElement.dataset.projectDecisionTaskId : "";
  const decisionScrollTop = focusedDecisionKey ? board.scrollTop : 0;
  board.innerHTML = "";
  const list = document.createElement("section");
  list.className = "task-list";
  const items = displayItems || getTaskDisplayItems(day, getCarryoverTasks(parseDate(dayKey)));
  items.forEach((item) => {
    if (item.type === "carryover") {
      list.appendChild(renderCarryoverTask(item.task, dayKey));
    } else {
      list.appendChild(renderTaskRow(item.task, item.priority, item.index, dayKey));
    }
  });
  const addGroup = document.createElement("div");
  addGroup.className = "task-add-options";
  const add = document.createElement("button");
  add.className = "add-row task-add-primary";
  add.textContent = "일반 업무 추가";
  add.onclick = (event) => {
    if (guardDailyEdit(dayKey, event)) return;
    const task = setTaskCompletionState({ id: newTaskId(), text: "", status: "미완료", delegate: "", priorityUnset: true }, false);
    assignTaskOrder(day, task);
    day.tasks.A.push(task);
    markDailyTaskMutation(1800);
    saveState({ fastSave: true });
    renderDay();
  };
  const repeat = document.createElement("button");
  repeat.className = "add-row task-add-repeat";
  repeat.type = "button";
  repeat.textContent = "반복 업무 추가";
  repeat.onclick = (event) => {
    if (guardDailyEdit(dayKey, event)) return;
    openRepeatManager("create");
  };
  addGroup.append(add, repeat);
  const recovery = document.createElement("button");
  recovery.type = "button";
  recovery.className = "add-row task-recovery-open";
  recovery.textContent = getAppLanguage() === "ko" ? "변경 이력 · 되찾기" : "Task history & recovery";
  recovery.onclick = openTaskRecoveryHistory;
  addGroup.append(recovery);
  list.appendChild(addGroup);
  board.appendChild(list);
  if (focusedDecisionKey) {
    const target = Array.from(board.querySelectorAll("[data-project-decision-key]"))
      .find((row) => row.dataset.projectDecisionKey === focusedDecisionKey && row.dataset.projectDecisionTaskId === focusedDecisionTaskId);
    if (target) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
      board.scrollTop = decisionScrollTop;
    }
  }
}

function refreshDailyStatusViews(day = ensureDay(), dayKey = iso(selectedDate)) {
  const allTasks = getDayTasks(dayKey);
  const carryovers = getCarryoverTasks(parseDate(dayKey));
  const completion = getDailyCompletionSummary(day, dayKey, carryovers);
  const completionNode = el("dailyCompletion");
  if (completionNode) completionNode.textContent = `${completion.done}/${completion.total}`;
  renderDailyPulse(day, allTasks, carryovers, completion);
  renderScheduleUnitControls(day);
  scheduleDailyHeaderFit();
}

function renderDayAfterTaskMutation(options = {}) {
  const panel = currentDayPanel || "main";
  markDailyTaskMutation(1800);
  markPlannerInputEditing(900);
  markDailyFieldEditing(900);
  if (options.deferRender) {
    queueActiveViewRender({ forceLists: true, preserveFocusedText: true }, 120);
  } else {
    renderDay({ forceLists: true });
  }
  if (isPagedDaySwipe()) positionDaySwipe(panel, true);
  scheduleDailyTaskRelatedRefresh(options.deferRender ? 360 : 220);
}

function getTaskRefs(day) {
  return priorities
    .flatMap(([priority]) => day.tasks[priority].map((task, index) => ({ task, priority, index })))
    .sort((a, b) => {
      const activeDelta = Number(isActiveTaskSlot(b.task)) - Number(isActiveTaskSlot(a.task));
      if (activeDelta) return activeDelta;
      return getTaskOrder(a.task) - getTaskOrder(b.task) || a.index - b.index;
    });
}

function updateTaskRowPriorityVisual(row, value) {
  if (!row) return;
  const label = value === "선택" ? "?" : value || "?";
  const isPriorityA = label === "A";
  const isPriorityLetter = ["A", "B", "C", "?"].includes(label);
  row.classList.toggle("priority-a", isPriorityA);
  row.classList.toggle("priority-none", !isPriorityA);
  row.classList.toggle("is-cancelled", value === "취소");
  if (value === "취소") row.classList.add("done");
  const statusCell = row.querySelector(".task-status-cell");
  const statusLabel = row.querySelector(".task-status-label");
  if (statusCell) statusCell.dataset.status = label;
  if (statusLabel) {
    statusLabel.textContent = label;
    statusLabel.classList.toggle("is-priority-letter", isPriorityLetter);
  }
}

function commitDailyTaskTextInput(task, priority, index, input, options = {}) {
  if (!input) return null;
  const dayKey = options.dayKey || iso(selectedDate);
  if (isDailyEditLocked(dayKey)) {
    const dayState = ensureDay(dayKey);
    const location = resolveDailyTaskEditLocation(dayState, task, priority, index);
    hydrateFieldValueUnlessEditing(input, getTaskDisplayText(location?.task || task));
    return null;
  }
  const isTyping = options.typing !== false;
  if (isTyping) {
    dailyTextEditingActive = true;
    markDailyFieldEditing(10 * 60 * 1000);
    markDailyTaskMutation(6000);
  } else {
    dailyTextEditingActive = false;
    markDailyFieldEditing(1600);
    markDailyTaskMutation(2200);
  }
  const dayState = ensureDay(dayKey);
  const location = resolveDailyTaskEditLocation(dayState, task, priority, index);
  const editableTask = location?.task || task;
  const wasActive = isActiveTaskSlot(editableTask);
  delete editableTask.recoveryCopy;
  editableTask.text = input.value;
  if (editableTask !== task) task.text = input.value;
  if (editableTask.text.trim()) {
    if (wasActive) ensureTaskOrder(dayState, editableTask);
    else assignTaskOrderAfterActive(dayState, editableTask);
  }
  const scheduleChanged = syncTaskTimeHintToSchedule(editableTask, dayState, { dayKey });
  if (scheduleChanged && dayKey === iso(selectedDate)) renderAppointments(dayState);
  saveState({ fastSave: true });
  return { day: dayState, task: editableTask, scheduleChanged, dayKey };
}

function getTaskDisplayItems(day, carryovers = []) {
  const carryoverItems = carryovers.map((task, index) => ({ type: "carryover", task, index }));
  const dayItems = getTaskRefs(day).map((ref) => ({ type: "day", ...ref }));
  const activeDayItems = [];
  const blankDayItems = [];
  dayItems.forEach((item) => {
    resetBlankTaskPlaceholder(item.task);
    if (isBlankTaskPlaceholder(item.task)) blankDayItems.push(item);
    else activeDayItems.push(item);
  });
  const sortedBlankItems = blankDayItems.sort(compareBlankTaskDisplayItems);
  while (sortedBlankItems.length < DAILY_DISPLAY_EMPTY_TASK_MIN) {
    sortedBlankItems.push({
      type: "day",
      priority: "A",
      index: -1,
      task: createDisplayOnlyBlankTask(),
      displayOnly: true,
    });
  }
  return [...carryoverItems, ...activeDayItems]
    .sort(compareTaskDisplayItems)
    .concat(sortedBlankItems);
}

function getDailyCompletionIdentity(item = {}, dayKey = iso(selectedDate)) {
  const task = item.task || {};
  const taskPriority = item.priority || task.priority || "";
  const sourceDate = task.date || task.carryoverSourceDate || task.postponedSourceDate || dayKey;
  const duplicateIdentities = getDailyTaskDuplicateIdentities(task, taskPriority, dayKey);
  const carryoverIdentities = item.type === "carryover" || isMaterializedCarryoverTask(task)
    ? [
        getCarryoverTaskIdentity({ ...task, priority: taskPriority, date: sourceDate }),
        getCarryoverSemanticIdentity({ ...task, priority: taskPriority, date: sourceDate }),
      ]
    : [];
  const semanticText = normalizeSearchText(task.text || "");
  const identity = [
    task.financeItemId ? `money:${task.financeItemId}` : "",
    task.repeatId ? `repeat:${String(task.repeatId).replace(/-\d{4}-\d{2}-\d{2}$/, "")}` : "",
    task.projectTaskId ? `project:${task.projectTaskId}` : "",
    task.postponedFrom ? `postpone:${task.postponedFrom}` : "",
    task.postponeId ? `postpone:${task.postponeId}` : "",
    task.weeklyPostponedFrom ? `weekly-postpone:${task.weeklyPostponedFrom}` : "",
    ...carryoverIdentities,
    ...duplicateIdentities.filter((value) => value && !value.startsWith("id:")),
    semanticText && (item.type === "carryover" || isMaterializedCarryoverTask(task) || isSystemManagedDailyTaskCandidate(task))
      ? `text:${semanticText}:${taskPriority || getStoredTaskPriority(task, "") || "?"}`
      : "",
    task.id ? `id:${task.id}` : "",
  ].find(Boolean);
  return identity || `row:${item.type || "day"}:${taskPriority || "?"}:${item.index || 0}`;
}

function getDailyCompletionSummary(day, dayKey = iso(selectedDate), carryovers = [], displayItems = null) {
  const byIdentity = new Map();
  (displayItems || getTaskDisplayItems(day, carryovers)).forEach((item) => {
    const task = item.task || {};
    if (!hasTaskVisibleText(task)) return;
    const identity = getDailyCompletionIdentity(item, dayKey);
    const existing = byIdentity.get(identity) || { done: false };
    existing.done = existing.done || taskCountsAsCompletedForDay(task, item.type, dayKey);
    byIdentity.set(identity, existing);
  });
  return Array.from(byIdentity.values()).reduce((summary, item) => {
    summary.total += 1;
    if (item.done) summary.done += 1;
    return summary;
  }, { done: 0, total: 0 });
}

function taskCountsAsCompletedForDay(task = {}, itemType = "day", dayKey = iso(selectedDate)) {
  const status = String(task.status || "").trim();
  if (TASK_NON_COMPLETION_STATUSES.includes(status)) return false;
  // carryoverDeletedFrom only stops future carryover. It must not erase a
  // visible completed row from this day's score. Only explicit row deletion
  // excludes completion from the deletion date onward.
  if (task.deletedFromDate && isTaskDeletedFromDate({ deletedFromDate: task.deletedFromDate }, dayKey)) return false;
  if (isCarryoverCompletedOn(task, dayKey)) return true;
  return isTaskCompleted(task) || hasTaskCompletionRecord(task, dayKey);
}

function compareTaskDisplayItems(a, b) {
  const groupDelta = getTaskDisplayGroup(a) - getTaskDisplayGroup(b);
  if (groupDelta) return groupDelta;
  const sourceDelta = getTaskDisplaySourceDate(a).localeCompare(getTaskDisplaySourceDate(b));
  if (sourceDelta) return sourceDelta;
  return getTaskDisplayOrder(a) - getTaskDisplayOrder(b) || (a.index || 0) - (b.index || 0);
}

function compareBlankTaskDisplayItems(a, b) {
  const priorityDelta = getPriorityIndex(a.priority) - getPriorityIndex(b.priority);
  if (priorityDelta) return priorityDelta;
  return getTaskDisplayOrder(a) - getTaskDisplayOrder(b) || (a.index || 0) - (b.index || 0);
}

function getPriorityIndex(priority = "") {
  const index = priorities.findIndex(([value]) => value === priority);
  return index >= 0 ? index : priorities.length;
}

function getTaskDisplayGroup(item = {}) {
  const task = item.task || {};
  return item.type === "carryover" || task.carryoverSourceDate || task.carryoverForkFrom ? 0 : 1;
}

function getTaskDisplaySourceDate(item = {}) {
  const task = item.task || {};
  return task.carryoverSourceDate || task.date || "";
}

function getTaskDisplayOrder(item = {}) {
  const task = item.task || {};
  const order = getTaskOrder(task);
  return order === Number.MAX_SAFE_INTEGER ? Number(item.index || task.index || 0) : order;
}

function isActiveTaskSlot(task = {}) {
  if (isBlankTaskPlaceholder(task)) return false;
  return Boolean(
    hasTaskVisibleText(task) ||
      isTaskCompleted(task) ||
      task.delegate?.trim() ||
      task.priorityUnset === false ||
      (task.status && task.status !== "미완료") ||
      task.repeatId ||
      task.projectTaskId ||
      task.financeItemId,
  );
}

function renderTaskRow(task, priority, index, dayKey = iso(selectedDate)) {
  resetBlankTaskPlaceholder(task);
  const row = document.createElement("div");
  if (typeof task.projectTaskId === "string" && task.projectTaskId.startsWith("project-decision:")) {
    row.dataset.projectDecisionKey = task.projectTaskId;
    row.dataset.projectDecisionTaskId = task.id;
  }
  const marker = getTaskMarker(task);
  const isStruck = shouldStrikeTask(task);
  const menuValue = getPriorityMenuValue(task, priority);
  row.className = `task-row priority-${menuValue === "A" ? "a" : "none"} marker-${marker} ${task.repeatId ? "is-repeat-task" : ""} ${task.status === "위임" ? "is-delegated" : ""} ${task.status === "취소" ? "is-cancelled" : ""} ${isStruck ? "done" : ""}`;
  const statusControl = getTaskStatusControl(task, menuValue);
  const linkTags = getTaskLinkTags(task);
  const inlineTags = task.financeItemId ? linkTags.filter((tag) => tag !== "Money") : linkTags;
  if (task.__displayOnly) row.classList.add("is-display-only-blank");
  row.innerHTML = `
    <button class="task-cycle" type="button" aria-label="완료 상태 변경">${getTaskMarkerLabel(marker)}</button>
    <div class="task-status-cell" data-status="${escapeAttr(getTaskStatusLabel(task, menuValue))}">${getTaskStatusDisplay(task, menuValue)}${statusControl}</div>
    <div class="task-text-cell">
      <input class="task-text-input" type="text" value="${escapeAttr(getTaskDisplayText(task))}" placeholder="업무 내용" />
      ${renderTaskLinkTags(inlineTags)}
      ${task.financeItemId ? `<button class="task-money-link" type="button" aria-label="Money 항목으로 이동">M</button>` : ""}
    </div>
    <button class="task-delete" type="button" aria-label="우선업무 삭제">×</button>
  `;
  const cycle = row.querySelector(".task-cycle");
  const prioritySelect = row.querySelector(".priority-select");
  const delegateInput = row.querySelector(".delegate-input");
  const postponeDateButton = row.querySelector(".postpone-date-button");
  const text = row.querySelector(".task-text-input");
  const moneyLink = row.querySelector(".task-money-link");
  const deleteButton = row.querySelector(".task-delete");
  cycle.onclick = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (guardDailyEdit(dayKey, event)) return;
    runTaskCycleActionOnce(task, `${dayKey}:${priority}:${index}`, cycle, () => {
      if (isBlankTaskPlaceholder(task)) {
        resetBlankTaskPlaceholder(task);
        reflectTaskMarkerOnRow(row, task);
        saveState({ fastSave: true });
        renderDayAfterTaskMutation();
        return;
      }
      const dayState = ensureDay(dayKey);
      const location = resolveDailyTaskEditLocation(dayState, task, priority, index);
      const targetTask = location?.task || task;
      const targetPriority = location?.priority || priority;
      const feedback = cycleTaskMarker(targetTask, dayKey);
      const completedNow = isTaskCompleted(targetTask);
      if (isMaterializedCarryoverTask(targetTask)) {
        if (completedNow) {
          targetTask.carryoverDoneDate = dayKey;
          stampTaskLifecycleMutation(targetTask);
        } else if (targetTask.carryoverDoneDate === dayKey) {
          targetTask.carryoverDoneDate = "";
          stampTaskLifecycleMutation(targetTask);
        }
        if (!completedNow && shouldRemoveTaskScheduleLink(targetTask)) {
          markCarryoverDeletedFromDate(
            { ...targetTask, priority: targetPriority, date: dayKey },
            getCarryoverDeleteFromKey(dayKey),
            null,
            { preserveTask: targetTask, preserveTaskDayKey: dayKey },
          );
        }
      }
      if (targetTask !== task) Object.assign(task, targetTask);
      reflectTaskMarkerOnRow(row, targetTask);
      showTaskCycleFeedback(cycle, feedback);
      saveDailyTaskControlAction("우선업무 완료 상태 저장 중");
    });
  };
  if (prioritySelect) {
    let handledValue = "";
    const applyPrioritySelection = () => {
      if (isDailyEditLocked(dayKey)) {
        prioritySelect.value = getPriorityMenuValue(task, priority);
        showDailyEditLockNotice(dayKey);
        return;
      }
      if (handledValue === prioritySelect.value) return;
      handledValue = prioritySelect.value;
      updateTaskRowPriorityVisual(row, prioritySelect.value);
      handlePriorityMenuChange(task, priority, index, prioritySelect.value);
    };
    prioritySelect.oninput = applyPrioritySelection;
    prioritySelect.onchange = applyPrioritySelection;
  }
  if (delegateInput) {
    delegateInput.oninput = () => {
      if (isDailyEditLocked(dayKey)) {
        delegateInput.value = task.delegate || "";
        return;
      }
      updateTaskDelegate(task, delegateInput.value);
    };
  }
  if (postponeDateButton) {
    bindPostponeDateControl(postponeDateButton, () => {
      if (guardDailyEdit(dayKey)) return;
      openPostponeDatePicker(
        postponeDateButton,
        task.postponeDate || iso(selectedDate),
        (dateKey) => schedulePostponedTask(task, priority, dateKey),
      );
    }, { task });
  }
  bindDailyTaskTextInput(text);
  let committedText = text.value;
  let scheduleChangedWhileTyping = false;
  text.oninput = () => {
    const result = commitDailyTaskTextInput(task, priority, index, text, { typing: true, dayKey });
    committedText = text.value;
    scheduleChangedWhileTyping ||= Boolean(result?.scheduleChanged);
  };
  let textCommitTimer = 0;
  const commitTextAndSchedule = () => {
    window.clearTimeout(textCommitTimer);
    textCommitTimer = window.setTimeout(() => {
      if (text.value !== committedText) {
        const result = commitDailyTaskTextInput(task, priority, index, text, { typing: false, dayKey });
        committedText = text.value;
        scheduleChangedWhileTyping ||= Boolean(result?.scheduleChanged);
      }
      if (scheduleChangedWhileTyping && dayKey === iso(selectedDate)) {
        const day = ensureDay(dayKey);
        if (syncVisibleTaskTimeHints(day, getCarryoverTasks(parseDate(dayKey)), { dayKey })) renderAppointments(day);
      }
      scheduleChangedWhileTyping = false;
    }, 0);
  };
  text.addEventListener("change", commitTextAndSchedule);
  text.addEventListener("blur", commitTextAndSchedule);
  deleteButton.onclick = (event) => {
    if (guardDailyEdit(dayKey, event)) return;
    if (task.__displayOnly || index < 0) return;
    deleteTask(priority, index, task);
  };
  if (moneyLink) moneyLink.onclick = () => openMoneyFromFinanceTask(task.financeItemId);
  return row;
}

function bindDailyTaskTextInput(input) {
  if (!input) return;
  input.onfocus = () => {
    dailyTextEditingActive = true;
    markDailyFieldEditing(10 * 60 * 1000);
  };
  input.oncompositionstart = () => {
    dailyTextEditingActive = true;
    markDailyFieldEditing(10 * 60 * 1000);
  };
  input.oncompositionend = () => {
    dailyTextEditingActive = true;
    markDailyFieldEditing(10 * 60 * 1000);
  };
  input.onkeydown = (event) => {
    dailyTextEditingActive = true;
    markDailyFieldEditing(10 * 60 * 1000);
    if (event.key !== "Enter" || event.isComposing) return;
    event.preventDefault();
    dailyTextEditingActive = false;
    flushDailyTaskRelatedRefresh();
    input.blur();
  };
  input.onblur = () => {
    dailyTextEditingActive = false;
    markDailyFieldEditing(1600);
    markDailyTaskMutation(2200);
    scheduleDailyTaskRelatedRefresh(60);
  };
}

function getTaskDisplayText(task = {}) {
  return String(task.text || "").replace(/^\s*자금\s*확인\s*\(\s*매월\s*\)\s*[:：]?\s*/, "");
}

function renderTaskLinkTags(tags = []) {
  if (!tags.length) return "";
  return `<span class="task-link-tags">${tags.map((tag) => `<span title="${escapeAttr(tag)}">${escapeHtml(tag === "Money" ? "M" : tag)}</span>`).join("")}</span>`;
}

function getTaskLinkTags(task = {}) {
  const tags = [];
  const text = task.text || "";
  const isRecurringOrMoneyTask = task.repeatId || task.financeItemId || text !== getTaskDisplayText(task);
  const add = (tag) => {
    if (!tags.includes(tag)) tags.push(tag);
  };
  if (task.financeItemId || /자금|입금|지출|카드|이자|정산|대금|money/i.test(text)) add("Money");
  if (!isRecurringOrMoneyTask && (task.projectTaskId || matchesProjectContext(text))) add("프로젝트");
  if (matchesGoalContext(text)) add("목표");
  if (/운동|건강|걷기|수면|회복|투약|검진|스트레칭/.test(text)) add("건강");
  return tags.slice(0, 3);
}

function matchesGoalContext(text = "") {
  const source = normalizeSearchText(text);
  if (!source) return false;
  const goalSources = [state.profile?.goals, state.foundation?.mission, ...(state.year?.goals || [])].filter(Boolean);
  return goalSources.some((goal) => tokenOverlap(source, goal));
}

function matchesProjectContext(text = "") {
  const source = normalizeSearchText(text);
  if (!source) return false;
  const projects = [
    ...(ensureMonth().projects || []),
    ...(state.projects?.items || []).flatMap((project) => [project.name, project.goal, project.nextAction]),
  ].filter(Boolean);
  return projects.some((project) => tokenOverlap(source, project));
}

function getTaskStatusLabel(task, menuValue) {
  if (task.status === "위임") return task.delegate?.trim() || "위임";
  if (task.status === "연기") {
    if (task.postponeDate) return formatCompactMonthDay(task.postponeDate);
    return "미정";
  }
  return menuValue === "선택" ? "?" : menuValue || "?";
}

function formatCompactMonthDay(value) {
  const date = parseDate(value);
  if (Number.isNaN(date.getTime())) return value || "";
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function getTaskStatusDisplay(task, menuValue) {
  if (["위임", "연기"].includes(task.status)) return "";
  const label = getTaskStatusLabel(task, menuValue);
  const isPriorityLetter = ["A", "B", "C", "?"].includes(label);
  return `<span class="task-status-label ${isPriorityLetter ? "is-priority-letter" : ""}">${escapeHtml(label)}</span>`;
}

function getTaskStatusControl(task, menuValue) {
  if (task.status === "위임") {
    return `<input class="delegate-input" type="text" value="${escapeAttr(task.delegate || "")}" placeholder="담당자 이름" aria-label="위임받은 담당자 이름" />`;
  }
  if (task.status === "연기") {
    const label = task.postponeDate ? formatCompactMonthDay(task.postponeDate) : "미정";
    const ariaLabel = task.postponeDate ? `연기 날짜 ${task.postponeDate}, 다시 선택` : "연기 날짜 미정, 달력에서 날짜 선택";
    return `<button class="postpone-date-button ${task.postponeDate ? "is-date-set" : "is-undated"}" type="button" aria-label="${escapeAttr(ariaLabel)}" title="${escapeAttr(ariaLabel)}" aria-haspopup="dialog" aria-expanded="false">${escapeHtml(label)}</button>`;
  }
  return `
    <select class="priority-select" aria-label="중요도 선택">
      ${taskPriorityOptions.map((value) => `<option value="${value}" ${menuValue === value ? "selected" : ""}>${value === "선택" ? "?" : value}</option>`).join("")}
    </select>
  `;
}

function getTaskMarker(task) {
  if (task.status === "연기") return "postpone";
  if (task.status === "위임") return "delegate";
  if (task.status === "진행중") return "dot";
  if (isTaskCompleted(task)) return "check";
  return "empty";
}

function getTaskMarkerLabel(marker) {
  if (marker === "check") return "✓";
  if (marker === "dot") return "•";
  if (marker === "delegate") return "↗";
  if (marker === "postpone") return "→";
  return "";
}

function getTaskCycleLockKey(task = {}, fallback = "") {
  const parts = [
    task.id ? `id:${task.id}` : "",
    task.carryoverForkFrom ? `fork:${task.carryoverForkFrom}` : "",
    task.carryoverSourceDate ? `source:${task.carryoverSourceDate}` : "",
    task.repeatId ? `repeat:${task.repeatId}` : "",
    task.financeItemId ? `money:${task.financeItemId}` : "",
    task.projectTaskId ? `project:${task.projectTaskId}` : "",
    fallback ? `view:${fallback}` : "",
  ].filter(Boolean);
  return parts.join("|") || `task:${fallback || "unknown"}`;
}

function runTaskCycleActionOnce(task, fallback, anchor, handler) {
  const lockKey = getTaskCycleLockKey(task, fallback);
  const now = Date.now();
  const lockedUntil = taskCycleLocks.get(lockKey) || 0;
  if (lockedUntil > now) return;
  taskCycleLocks.set(lockKey, now + TASK_CYCLE_LOCK_MS);
  runTaskCycleOnce(anchor, handler);
  window.setTimeout(() => {
    if ((taskCycleLocks.get(lockKey) || 0) <= Date.now()) {
      taskCycleLocks.delete(lockKey);
    }
  }, TASK_CYCLE_LOCK_MS + 80);
}

function runTaskCycleOnce(anchor, handler) {
  if (!anchor) {
    handler();
    return;
  }
  if (anchor.dataset.cycleLock === "1") return;
  anchor.dataset.cycleLock = "1";
  anchor.setAttribute("aria-busy", "true");
  try {
    handler();
  } finally {
    window.setTimeout(() => {
      delete anchor.dataset.cycleLock;
      anchor.removeAttribute("aria-busy");
    }, 520);
  }
}

function cycleTaskMarker(task, dayKey = iso(selectedDate)) {
  const marker = getTaskMarker(task);
  if (marker === "check") {
    clearTaskCompletionRecord(task);
    task.status = "진행중";
    stampTaskLifecycleMutation(task);
    return "진행중";
  }
  if (marker === "dot") {
    clearTaskCompletionRecord(task);
    task.status = "미완료";
    task.delegate = "";
    task.postponeMode = "";
    task.postponeDate = "";
    stampTaskLifecycleMutation(task);
    return "해제";
  }

  task.delegate = "";
  task.postponeMode = "";
  task.postponeDate = "";
  markTaskCompletedForDate(task, dayKey);
  return "완료";
}

function reflectTaskMarkerOnRow(row, task) {
  if (!row || !task) return;
  const marker = getTaskMarker(task);
  ["empty", "check", "dot", "delegate", "postpone"].forEach((name) => {
    row.classList.toggle(`marker-${name}`, marker === name);
  });
  row.classList.toggle("done", shouldStrikeTask(task));
  row.classList.toggle("is-delegated", task.status === "위임");
  row.classList.toggle("is-cancelled", task.status === "취소");
  const cycle = row.querySelector(".task-cycle");
  if (cycle) cycle.textContent = getTaskMarkerLabel(marker);
}

function showTaskCycleFeedback(anchor, label = "") {
  if (!anchor || !label) return;
  const rect = anchor.getBoundingClientRect();
  const node = document.createElement("span");
  node.className = "task-cycle-feedback";
  node.textContent = label;
  node.style.left = `${Math.round(rect.left + rect.width / 2)}px`;
  node.style.top = `${Math.round(rect.top)}px`;
  document.body.appendChild(node);
  window.setTimeout(() => node.remove(), 980);
}

function getPriorityMenuValue(task, priority) {
  if (["위임", "취소", "연기"].includes(task.status)) return task.status;
  if (task.priorityUnset) return "선택";
  const storedPriority = ["A", "B", "C"].includes(task.priority) ? task.priority : "";
  const locationPriority = ["A", "B", "C"].includes(priority) ? priority : "";
  return storedPriority || locationPriority || "선택";
}

function shouldStrikeTask(task) {
  return isTaskCompleted(task) || ["위임", "취소", "연기"].includes(task.status);
}

function shouldRemoveTaskScheduleLink(task = {}) {
  return ["위임", "취소", "연기"].includes(task.status);
}

function isTaskCompleted(task = {}) {
  const status = String(task.status || "").trim();
  if (isNonCompletionTaskStatus(status)) return false;
  const normalized = status.toLowerCase();
  if (
    isTaskCompletionTruthyValue(task.done) ||
    isTaskCompletionTruthyValue(task.completed) ||
    isTaskCompletionTruthyValue(task.checked) ||
    isTaskCompletionTruthyValue(task.complete) ||
    isTaskCompletionTruthyValue(task.isDone)
  ) {
    return true;
  }
  if (
    status === "완료" ||
    status.startsWith("완료 ") ||
    status === "완료됨" ||
    ["done", "complete", "completed", "checked"].includes(normalized)
  ) {
    return true;
  }
  if (status === "미완료" || isTaskCompletionFalsyValue(task.done)) return false;
  return false;
}

function getStoredTaskPriority(task = {}, fallbackPriority = "") {
  return [task.priority, task.postponePriority, task.originalPriority, fallbackPriority]
    .find((value) => ["A", "B", "C"].includes(value)) || "";
}

function getPostponeRestorePriority(task = {}, fallbackPriority = "") {
  return [task.postponePriority, task.priority, task.originalPriority, fallbackPriority]
    .find((value) => ["A", "B", "C"].includes(value)) || "";
}

function applyInactiveTaskStatus(task, status) {
  if (!task) return;
  task.status = status;
  clearTaskCompletionRecord(task);
  task.priorityUnset = false;
  stampTaskLifecycleMutation(task);
  if (status === "위임") {
    task.postponeDate = "";
    task.postponeMode = "";
    task.postponePriority = "";
    task.postponePriorityUnset = false;
    return;
  }
  task.delegate = "";
  if (status === "연기") {
    task.postponeDate = "";
    task.postponeMode = "undated";
    return;
  }
  task.postponeDate = "";
  task.postponeMode = "";
  task.postponePriority = "";
  task.postponePriorityUnset = false;
}

function clearInactiveTaskStatus(task) {
  if (!task || !["위임", "취소", "연기"].includes(task.status)) return;
  task.status = "미완료";
  clearTaskCompletionRecord(task);
  task.delegate = "";
  task.postponeDate = "";
  task.postponeMode = "";
  task.postponePriority = "";
  task.postponePriorityUnset = false;
  stampTaskLifecycleMutation(task);
}

function handlePriorityMenuChange(task, fromPriority, index, value) {
  if (guardDailyEdit(iso(selectedDate))) return;
  const day = ensureDay();
  const location = resolveDailyTaskEditLocation(day, task, fromPriority, index);
  const targetTask = location?.task || task;
  ensureTaskOrder(day, targetTask);
  if (["위임", "취소", "연기"].includes(value)) {
    if (value === "연기") {
      targetTask.postponePriority = getStoredTaskPriority(targetTask, location?.priority || fromPriority || "");
      targetTask.postponePriorityUnset = Boolean(targetTask.priorityUnset);
    }
    applyInactiveTaskStatus(targetTask, value);
    clearTaskScheduleLinkForInactive(targetTask, day);
    if (isMaterializedCarryoverTask(targetTask)) {
      markCarryoverDeletedFromDate(
        { ...targetTask, priority: location?.priority || fromPriority, date: iso(selectedDate) },
        getCarryoverDeleteFromKey(iso(selectedDate)),
        null,
        { preserveTask: targetTask, preserveTaskDayKey: iso(selectedDate) },
      );
    }
    saveCriticalPlannerAction("우선업무 상태 저장 중");
    renderDayAfterTaskMutation();
    return;
  }
  clearInactiveTaskStatus(targetTask);
  setTaskCompletionState(targetTask, isTaskCompleted(targetTask));
  if (["A", "B", "C"].includes(value)) {
    targetTask.priorityUnset = false;
    targetTask.priority = value;
    moveLocatedTaskPriority(day, location, value);
    return;
  }
  targetTask.priorityUnset = true;
  saveDailyTaskControlAction("우선업무 중요도 저장 중");
}

function moveTaskPriority(fromPriority, index, toPriority, taskRef = null) {
  const day = ensureDay();
  const location = findCurrentTaskLocation(day, taskRef, fromPriority, index, { normalize: false });
  moveLocatedTaskPriority(day, location, toPriority);
}

function moveLocatedTaskPriority(day, location, toPriority) {
  if (!day || !location?.task || !["A", "B", "C"].includes(toPriority)) return;
  const task = location.task;
  normalizeTask(task);
  ensureTaskOrder(day, task);
  stampTaskLifecycleMutation(task);
  task.priority = toPriority;
  task.priorityUnset = false;
  if (location.priority !== toPriority) {
    const fromList = day.tasks?.[location.priority] || [];
    const currentIndex = fromList.indexOf(task);
    if (currentIndex >= 0) fromList.splice(currentIndex, 1);
    day.tasks ||= { A: [], B: [], C: [] };
    day.tasks[toPriority] ||= [];
    if (!day.tasks[toPriority].includes(task)) day.tasks[toPriority].push(task);
  }
  saveDailyTaskControlAction("우선업무 중요도 저장 중");
}

function monthlyTaskSeries(task) {
  const fixed = (state.finance?.fixed || []).find((item) => task.financeItemId?.startsWith(`${item.id}-`));
  if (fixed) return { fixed };
  const match = String(task.repeatId || "").match(/^repeat-(\d+)-/);
  const index = match ? Number(match[1]) : -1;
  const rule = state.repeats?.priorityTasks?.[index];
  return rule?.frequency === "monthly" ? { rule, index } : null;
}

function chooseMonthlyTaskDeleteScope() {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "monthly-task-delete-dialog";
    dialog.setAttribute("aria-label", "매월 반복업무 삭제 범위");
    dialog.innerHTML = `<form method="dialog"><h3>반복업무를 어디까지 삭제할까요?</h3><p>두 경우 모두 오늘 표시된 업무는 삭제됩니다.</p><button value="once">이번 이벤트만 삭제</button><button value="future">이번 및 이후 반복업무 삭제</button><button value="cancel">취소</button></form>`;
    dialog.addEventListener("close", () => {
      const result = dialog.returnValue;
      dialog.remove();
      resolve(result);
    }, { once: true });
    document.body.appendChild(dialog);
    dialog.showModal();
  });
}

async function deleteMonthlyTaskOccurrence(task) {
  const series = monthlyTaskSeries(task);
  if (!series) return false;
  const key = iso(selectedDate);
  const scope = await chooseMonthlyTaskDeleteScope();
  if (!["once", "future"].includes(scope) || guardDailyEdit(key)) return true;
  if (scope === "future" && !confirmDelete("원장에서 이 반복업무를 제거하고 이번 및 이후 반복업무도 삭제할까요? 이전 날짜의 기록은 유지됩니다.")) return true;
  captureUndo("매월 반복업무 삭제");
  if (scope === "future") {
    if (series.fixed) {
      Object.entries(state.days || {}).forEach(([dateKey, pastDay]) => {
        if (dateKey >= key) return;
        Object.values(pastDay.tasks || {}).flat().forEach((pastTask) => {
          if (pastTask.financeItemId?.startsWith(`${series.fixed.id}-`)) {
            pastTask.financeSeriesDeletedFrom = key;
          }
        });
      });
      state.finance.fixed = state.finance.fixed.filter((item) => item.id !== series.fixed.id);
    } else {
      // Keep the index tombstone so historical repeat IDs cannot change owners.
      series.rule.active = false;
      series.rule.removed = true;
      series.rule.deletedFrom = key;
    }
  }
  const matches = (candidate) => {
    if (scope === "once") return Boolean(
      (task.id && candidate.id === task.id) ||
      (task.repeatId && candidate.repeatId === task.repeatId) ||
      (task.financeItemId && candidate.financeItemId === task.financeItemId)
    );
    return series.fixed
      ? candidate.financeItemId?.startsWith(`${series.fixed.id}-`)
      : String(candidate.repeatId || "").startsWith(`repeat-${series.index}-`);
  };
  const day = ensureDay(key);
  markDailyTaskDeletedForDate(day, task, task.priority || "A", key);
  markTaskDeletedForDate(task, key);
  if (task.financeItemId) markFinanceTaskDeletedForDate(task.financeItemId, key);
  if (task.repeatId) {
    day.deletedRepeatIds ||= [];
    if (!day.deletedRepeatIds.includes(task.repeatId)) day.deletedRepeatIds.push(task.repeatId);
  }
  Object.entries(state.days || {}).forEach(([dateKey, target]) => {
    if (dateKey < key || !target.tasks) return;
    priorities.forEach(([priority]) => {
      target.tasks[priority] = (target.tasks[priority] || []).filter((candidate) => {
        if (!matches(candidate)) return true;
        clearTaskScheduleLinkForInactive(candidate, target);
        return false;
      });
    });
  });
  // Suppress the selected occurrence's older source as well as materialized copies.
  const ref = { ...task, date: task.date || key };
  markCarryoverIdentityDeletedForDate(ref, key);
  removeCarryoverCopiesMatchingRef(ref, key);
  saveCriticalPlannerAction("매월 반복업무 삭제 저장 중");
  renderDayAfterTaskMutation();
  showUndoNotice("반복업무를 삭제했습니다.");
  return true;
}

async function deleteTask(priority, index, taskRef = null) {
  if (guardDailyEdit(iso(selectedDate))) return;
  const day = ensureDay();
  const location = findCurrentTaskLocation(day, taskRef, priority, index);
  const task = location?.task;
  if (!task) return;
  if (await deleteMonthlyTaskOccurrence(task)) return;
  if (isMaterializedCarryoverTask(task)) {
    if (!confirmDelete("이월된 우선업무를 삭제할까요? 원래 날짜의 기록은 유지되고 오늘부터 이월에서 제외됩니다.")) return;
    captureUndo("이월 우선업무 삭제");
    deleteMaterializedCarryoverTask(location);
    saveCriticalPlannerAction("이월 우선업무 삭제 저장 중");
    renderDayAfterTaskMutation();
    showUndoNotice("이월 우선업무를 삭제했습니다.");
    return;
  }
  if (!confirmDelete("이 우선업무를 삭제할까요? 반복업무라면 오늘 이후 자동 생성도 함께 조정됩니다.")) return;
  captureUndo("우선업무 삭제");
  markTaskDeletedForDate(task, iso(selectedDate));
  markDailyTaskDeletedForDate(day, task, location.priority, iso(selectedDate));
  clearTaskScheduleLinkForInactive(task, day);
  if (task.repeatId) {
    day.deletedRepeatIds ||= [];
    if (!day.deletedRepeatIds.includes(task.repeatId)) day.deletedRepeatIds.push(task.repeatId);
  }
  if (task.financeItemId) {
    markFinanceTaskDeletedForDate(task.financeItemId, iso(selectedDate));
  }
  day.tasks[location.priority].splice(location.index, 1);
  if (isSystemManagedDailyTaskCandidate(task)) {
    const deleteFromKey = getCarryoverDeleteFromKey(iso(selectedDate));
    markCarryoverIdentityDeletedForDate({ ...task, priority: location.priority, date: deleteFromKey }, deleteFromKey);
    markSemanticCarryoverDuplicatesDeletedFromDate({ ...task, priority: location.priority, date: deleteFromKey }, deleteFromKey);
    removeCarryoverCopiesMatchingRef({ ...task, priority: location.priority, date: deleteFromKey }, deleteFromKey);
  }
  saveCriticalPlannerAction("우선업무 삭제 저장 중");
  renderDayAfterTaskMutation();
  showUndoNotice("우선업무를 삭제했습니다.");
}

function schedulePostponedTask(task, priority, targetDate) {
  if (guardDailyEdit(iso(selectedDate))) return;
  if (!targetDate || Number.isNaN(parseDate(targetDate).getTime())) return;
  const sourceKey = iso(selectedDate);
  const sourceDay = ensureDay(sourceKey);
  const storedPriority = getPostponeRestorePriority(task, priority);
  const targetPriority = storedPriority || "A";
  const targetPriorityUnset = Boolean(task.postponePriorityUnset && !storedPriority);
  clearTaskScheduleLinkForInactive(task, sourceDay);
  task.status = "연기";
  setTaskCompletionState(task, false);
  task.postponeDate = targetDate;
  task.postponeMode = "";
  task.postponeId ||= `postpone-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  task.postponePriority = storedPriority;
  task.postponePriorityUnset = targetPriorityUnset;
  task.carryoverDeletedFrom = sourceKey;
  stampTaskLifecycleMutation(task);
  const sourceTaskRef = { ...task, priority: storedPriority || priority, date: sourceKey };
  markCarryoverIdentityDeletedForDate(sourceTaskRef, getCarryoverDeleteFromKey(sourceKey));
  removeCarryoverCopiesMatchingRef(sourceTaskRef, getCarryoverDeleteFromKey(sourceKey), {
    preserveTask: task,
    preserveTaskDayKey: sourceKey,
  });
  const targetDay = ensureDay(targetDate);
  removePostponedTaskOccurrence(task.postponeId, targetDate);
  let existingTask = null;
  let existingPriority = "";
  priorities.some(([candidate]) => {
    existingTask = targetDay.tasks[candidate].find((item) => item.postponedFrom === task.postponeId);
    existingPriority = existingTask ? candidate : "";
    return Boolean(existingTask);
  });
  if (!existingTask && task.text?.trim()) {
    existingTask = setTaskCompletionState({
      id: newTaskId(),
      text: task.text.trim(),
      status: "미완료",
      priorityUnset: targetPriorityUnset,
      priority: targetPriorityUnset ? "" : targetPriority,
      postponedFrom: task.postponeId,
      postponedSourceDate: sourceKey,
      originalPriority: targetPriority,
      ...(task.projectTaskId ? { projectTaskId: task.projectTaskId } : {}),
    }, false);
    assignTaskOrder(targetDay, existingTask);
    targetDay.tasks[targetPriority].push(existingTask);
  } else if (existingTask) {
    existingTask.text = task.text.trim();
    existingTask.status = "미완료";
    setTaskCompletionState(existingTask, false);
    existingTask.priorityUnset = targetPriorityUnset;
    existingTask.priority = targetPriorityUnset ? "" : targetPriority;
    existingTask.originalPriority = targetPriority;
    stampTaskLifecycleMutation(existingTask);
    if (existingPriority && existingPriority !== targetPriority) {
      targetDay.tasks[existingPriority] = targetDay.tasks[existingPriority].filter((item) => item !== existingTask);
      targetDay.tasks[targetPriority].push(existingTask);
    }
  }
  saveCriticalPlannerAction("연기 날짜 저장 중");
  renderDayAfterTaskMutation();
}

function removeFuturePostponedTaskOccurrences(postponeId, completedDate) {
  if (!postponeId || !isValidIsoDate(completedDate)) return;
  const byLink = new Map();
  Object.entries(state.days || {}).forEach(([key, day]) => {
    priorities.forEach(([priority]) => {
      (day.tasks?.[priority] || []).forEach((task) => {
        if (!task.postponedFrom) return;
        if (!byLink.has(task.postponedFrom)) byLink.set(task.postponedFrom, []);
        byLink.get(task.postponedFrom).push({ key, day, task });
      });
    });
  });
  const pending = [postponeId], visited = new Set(), removedByDay = new Map();
  while (pending.length) {
    const link = pending.pop();
    if (visited.has(link)) continue;
    visited.add(link);
    for (const { key, day, task } of byLink.get(link) || []) {
      if (task.postponeId) pending.push(task.postponeId);
      if (!isValidIsoDate(key) || key <= completedDate || isTaskCompleted(task)) continue;
      normalizeTask(task);
      // Delete this occurrence only: project/text identities could also hide
      // independent work or a later recurring occurrence on the same date.
      const deleted = normalizeDeletedTaskIdentities(day);
      if (!deleted.includes(`id:${task.id}`)) deleted.push(`id:${task.id}`);
      const linkId = getTaskScheduleLinkId(task);
      const schedule = day.autoTaskScheduleLinks?.[linkId]
        || (task.scheduledSlot && task.scheduledText ? {slot:task.scheduledSlot,text:task.scheduledText} : null);
      if (schedule) {
        const shared = Object.entries(day.autoTaskScheduleLinks || {}).some(([id, link]) =>
          id !== linkId && link.slot === schedule.slot && link.text === schedule.text);
        if (shared) delete day.autoTaskScheduleLinks[linkId];
        else clearAutoTaskScheduleLink(day, linkId, schedule);
      }
      if (!removedByDay.has(day)) removedByDay.set(day, new Set());
      removedByDay.get(day).add(task);
    }
  }
  removedByDay.forEach((removed, day) => {
    priorities.forEach(([priority]) => {
      day.tasks[priority] = (day.tasks[priority] || []).filter(task => !removed.has(task));
    });
  });
}

function removePostponedTaskOccurrence(postponeId, keepDate = "") {
  if (!postponeId) return;
  Object.entries(state.days || {}).forEach(([key, day]) => {
    if (key === keepDate) return;
    normalizeDayTasks(day, key);
    priorities.forEach(([priority]) => {
      day.tasks[priority] = day.tasks[priority].filter((item) => {
        if (item.postponedFrom !== postponeId) return true;
        markDailyTaskDeletedForDate(day, item, priority, key);
        return false;
      });
    });
  });
}

function findTaskSource(taskRef) {
  const day = state.days[taskRef.date];
  if (!day) return null;
  normalizeDayTasks(day, taskRef.date);
  if (taskRef.id) {
    for (const [priority] of priorities) {
      const index = day.tasks[priority].findIndex((task) => task.id === taskRef.id);
      if (index >= 0) return { day, task: day.tasks[priority][index], priority, index };
    }
    return null;
  }
  const fallback = day.tasks?.[taskRef.priority]?.[taskRef.index];
  if (!fallback) return null;
  normalizeTask(fallback);
  return { day, task: fallback, priority: taskRef.priority, index: taskRef.index };
}

function moveTaskSourcePriority(taskRef, toPriority) {
  if (!["A", "B", "C"].includes(toPriority)) return null;
  const source = findTaskSource(taskRef);
  if (!source) return null;
  source.task.priorityUnset = false;
  if (source.priority === toPriority) return source;
  const fromList = source.day.tasks[source.priority];
  const index = fromList.indexOf(source.task);
  if (index < 0) return null;
  const [task] = fromList.splice(index, 1);
  source.day.tasks[toPriority].push(task);
  return {
    day: source.day,
    task,
    priority: toPriority,
    index: source.day.tasks[toPriority].length - 1,
  };
}

function findTaskRecordById(taskId = "") {
  if (!taskId) return null;
  for (const [dayKey, day] of Object.entries(state.days || {})) {
    if (!day?.tasks) continue;
    for (const [priority] of priorities) {
      const list = day.tasks[priority] || [];
      for (let index = 0; index < list.length; index += 1) {
        const task = list[index];
        if (task?.id === taskId) return { day, task, priority, index, dayKey };
      }
    }
  }
  return null;
}

function resolveCarryoverRootKey(seedKey = "", tasksById = null) {
  let rootKey = String(seedKey || "").trim();
  const seen = new Set();
  while (rootKey && !seen.has(rootKey)) {
    seen.add(rootKey);
    const task = tasksById ? tasksById.get(rootKey) : findTaskRecordById(rootKey)?.task;
    const parentKey = task?.carryoverForkFrom || "";
    if (!parentKey) return rootKey;
    rootKey = parentKey;
  }
  return rootKey;
}

function getTaskCarryoverRootKey(task = {}, fallbackKey = "", tasksById = null) {
  // Ordinary records already are their own root. Searching the complete
  // history for every record turns carryover analysis into quadratic work.
  if (!task?.carryoverForkFrom && !fallbackKey) return String(task?.id || "").trim();
  const seedKey = task?.carryoverForkFrom || fallbackKey || task?.id || "";
  return resolveCarryoverRootKey(seedKey, tasksById);
}

function carryoverForkKey(taskRef, source) {
  return getTaskCarryoverRootKey(taskRef) || getTaskCarryoverRootKey(source?.task) || source?.task?.id || `${taskRef.date}-${source.priority}-${source.index}`;
}

function isMaterializedCarryoverTask(task = {}) {
  return Boolean(task?.carryoverForkFrom || task?.carryoverSourceDate);
}

function dedupeMaterializedCarryoverCopies(day, dayKey = iso(selectedDate), tasksById = null) {
  if (!day?.tasks) return false;
  const byIdentity = new Map();
  const taskIdentities = new Map();
  let changed = false;
  priorities.forEach(([priority]) => {
    const list = day.tasks[priority] || [];
    day.tasks[priority] = list.filter((task) => {
      if (!isMaterializedCarryoverTask(task)) return true;
      normalizeTask(task);
      const taskWithContext = { ...task, priority, date: dayKey };
      const identities = Array.from(new Set([
        getCarryoverTaskIdentity(taskWithContext, tasksById),
        getCarryoverSemanticIdentity(taskWithContext),
        ...getCarryoverIdentityValues(taskWithContext, tasksById),
        ...getDailyTaskDuplicateIdentities(task, priority, dayKey, tasksById),
      ].filter(Boolean)));
      const existing = identities.map((identity) => byIdentity.get(identity)).find(Boolean);
      if (!existing) {
        identities.forEach((identity) => byIdentity.set(identity, task));
        taskIdentities.set(task, identities);
        return true;
      }
      mergeDuplicateDailyTaskState(existing, task);
      const mergedIdentities = Array.from(new Set([...(taskIdentities.get(existing) || []), ...identities]));
      mergedIdentities.forEach((identity) => byIdentity.set(identity, existing));
      taskIdentities.set(existing, mergedIdentities);
      clearTaskScheduleLinkForInactive(task, day);
      changed = true;
      return false;
    });
  });
  return changed;
}

function getDailyTaskDuplicateIdentities(task = {}, priority = "", dayKey = iso(selectedDate), tasksById = null) {
  normalizeTask(task);
  const text = normalizeSearchText(task.text || "");
  const identities = [];
  if (task.id) identities.push(`id:${task.id}`);
  if (task.financeItemId) identities.push(`money:${task.financeItemId}`);
  if (task.repeatId) identities.push(`repeat:${String(task.repeatId).replace(/-\d{4}-\d{2}-\d{2}$/, "")}`);
  if (task.projectTaskId) identities.push(`project:${task.projectTaskId}`);
  if (task.postponedFrom || task.postponeId) identities.push(`postpone:${task.postponedFrom || task.postponeId}`);
  if (isMaterializedCarryoverTask(task)) {
    identities.push(
      getCarryoverTaskIdentity({ ...task, priority, date: dayKey }, tasksById),
      getCarryoverSemanticIdentity({ ...task, priority, date: dayKey }),
    );
  }
  if (text && isSystemManagedDailyTaskCandidate(task)) identities.push(`text:${text}`);
  return identities.filter(Boolean);
}

function getDailyTaskDeletionIdentities(task = {}, priority = "", dayKey = iso(selectedDate), tasksById = null) {
  if (!isPlainPlannerObject(task)) return [];
  const identities = [];
  [
    ["id", task.id],
    ["task", task.taskId],
    ["repeat", task.repeatId],
    ["finance", task.financeItemId],
    ["project", task.projectTaskId],
    ["postpone", task.postponedFrom || task.postponeId],
    ["carryover", task.carryoverForkFrom],
  ].forEach(([prefix, value]) => {
    if (value !== undefined && value !== null && String(value).trim()) identities.push(`${prefix}:${String(value)}`);
  });
  if (isMaterializedCarryoverTask(task)) {
    identities.push(...getCarryoverIdentityValues({ ...task, priority, date: dayKey }, tasksById));
  }
  const text = normalizeSearchText(task.text || "");
  if (text && (isMaterializedCarryoverTask(task) || isSystemManagedDailyTaskCandidate(task))) {
    identities.push(`text:${text}`, `task-text:${text}`);
    const storedPriority = getStoredTaskPriority(task, priority || task.priority || "");
    if (storedPriority) identities.push(`text:${text}:${storedPriority}`);
  }
  return Array.from(new Set(identities.filter(Boolean)));
}

function markDailyTaskDeletedForDate(day = ensureDay(), task = {}, priority = "", dayKey = iso(selectedDate)) {
  if (!day || !isPlainPlannerObject(task)) return false;
  const list = normalizeDeletedTaskIdentities(day);
  const identities = getDailyTaskDeletionIdentities(task, priority || task.priority || "", dayKey);
  let changed = false;
  identities.forEach((identity) => {
    if (!identity || list.includes(identity)) return;
    list.push(identity);
    changed = true;
  });
  return changed;
}

function applyDeletedDailyTaskIdentities(day = {}, dayKey = iso(selectedDate), tasksById = null) {
  if (!day?.tasks) return false;
  const deleted = new Set(normalizeDeletedTaskIdentities(day));
  if (!deleted.size) return false;
  let changed = false;
  priorities.forEach(([priority]) => {
    const list = day.tasks[priority] || [];
    const next = list.filter((task) => {
      if (!isActiveTaskSlot(task)) return true;
      const identities = getDailyTaskDeletionIdentities(task, priority, dayKey, tasksById);
      const shouldDelete = identities.some((identity) => deleted.has(identity));
      if (shouldDelete) {
        clearTaskScheduleLinkForInactive(task, day);
        changed = true;
        return false;
      }
      return true;
    });
    if (next.length !== list.length) day.tasks[priority] = next;
  });
  return changed;
}

function getCarryoverSuppressionIdentityValues(task = {}, priority = "", dayKey = iso(selectedDate), tasksById = null) {
  if (!task || typeof task !== "object") return [];
  const taskCopy = { ...task };
  if (priority && !taskCopy.priority) taskCopy.priority = priority;
  if (dayKey && !taskCopy.date) taskCopy.date = dayKey;
  // A completed/deleted monthly occurrence must not suppress later months,
  // even though the title and rule index are identical.
  if (repeatRuleForTask(taskCopy)?.frequency === "monthly") return getCarryoverIdentityValues(taskCopy, tasksById);
  const text = normalizeSearchText(taskCopy.text || "");
  const taskPriority = taskCopy.priority || priority || taskCopy.originalPriority || "";
  const identities = [
    ...getCarryoverIdentityValues(taskCopy, tasksById),
    ...getDailyTaskDuplicateIdentities(taskCopy, taskPriority, taskCopy.date || dayKey, tasksById),
  ];
  if (text) {
    identities.push(`task-text:${text}`, `text:${text}`);
    if (taskPriority) identities.push(`text:${text}:${taskPriority}`);
  }
  return Array.from(new Set(identities.filter(Boolean)));
}

function markCarryoverIdentityDeletedForDate(taskRef = {}, deleteFromKey = iso(selectedDate), sourceTask = null, sourceDayKey = "") {
  if (!isValidIsoDate(deleteFromKey)) return false;
  state.days ||= {};
  const day = ensureDay(deleteFromKey);
  const list = normalizeDeletedCarryoverTaskIdentities(day);
  const identities = [
    ...getCarryoverSuppressionIdentityValues(taskRef, taskRef.priority || "", taskRef.date || taskRef.carryoverSourceDate || deleteFromKey),
    ...(sourceTask ? getCarryoverSuppressionIdentityValues(sourceTask, sourceTask.priority || taskRef.priority || "", sourceDayKey || sourceTask.date || taskRef.date || "") : []),
  ];
  let changed = false;
  Array.from(new Set(identities)).forEach((identity) => {
    if (!identity || list.includes(identity)) return;
    list.push(identity);
    changed = true;
  });
  return changed;
}

function unmarkCarryoverIdentityDeletedForDate(taskRef = {}, deleteFromKey = iso(selectedDate), sourceTask = null, sourceDayKey = "") {
  if (!isValidIsoDate(deleteFromKey)) return false;
  const day = state.days?.[deleteFromKey];
  if (!day) return false;
  const list = normalizeDeletedCarryoverTaskIdentities(day);
  if (!list.length) return false;
  const identities = new Set([
    ...getCarryoverSuppressionIdentityValues(taskRef, taskRef.priority || "", taskRef.date || taskRef.carryoverSourceDate || deleteFromKey),
    ...(sourceTask ? getCarryoverSuppressionIdentityValues(sourceTask, sourceTask.priority || taskRef.priority || "", sourceDayKey || sourceTask.date || taskRef.date || "") : []),
  ].filter(Boolean));
  if (!identities.size) return false;
  const next = list.filter((identity) => !identities.has(identity));
  if (next.length === list.length) return false;
  day.deletedCarryoverTaskIdentities = next;
  return true;
}

function isSystemManagedDailyTaskCandidate(task = {}) {
  if (
    task.financeItemId ||
    task.repeatId ||
    task.projectTaskId ||
    task.postponedFrom ||
    task.postponeId ||
    task.carryoverForkFrom ||
    task.carryoverSourceDate ||
    task.carryoverDoneDate ||
    task.carryoverDeletedFrom
  ) {
    return true;
  }
  return /자금\s*확인|카드대금|카드값|대출이자|이자|정산|대금|용돈|납부|상환|보험료|렌탈|관리비|money/i.test(task.text || "");
}

function getTaskResolutionRank(task = {}) {
  if (task.deletedFromDate || task.deletedAt || task.carryoverDeletedFrom) return 6;
  if (isTaskCompleted(task)) return 5;
  if (["취소", "연기", "위임"].includes(task.status)) return 4;
  if (task.status === "진행중") return 3;
  if (task.text?.trim()) return 2;
  return 1;
}

function mergeDuplicateDailyTaskState(target = {}, duplicate = {}) {
  normalizeTask(target);
  normalizeTask(duplicate);
  const duplicateLifecycleMs = timestampMs(duplicate.lifecycleUpdatedAt);
  const targetLifecycleMs = timestampMs(target.lifecycleUpdatedAt);
  const duplicateHasNewerLifecycle =
    duplicateLifecycleMs &&
    (!targetLifecycleMs || duplicateLifecycleMs >= targetLifecycleMs) &&
    taskLifecycleChanged(target, duplicate);
  const useLegacyRank = !duplicateLifecycleMs && !targetLifecycleMs;
  if (duplicateHasNewerLifecycle || (useLegacyRank && getTaskResolutionRank(duplicate) > getTaskResolutionRank(target))) {
    copyTaskLifecycleFields(target, duplicate);
  }
  if (!target.text?.trim() && duplicate.text?.trim()) target.text = duplicate.text;
  if (target.priorityUnset !== false && duplicate.priorityUnset === false) target.priorityUnset = false;
  [
    "financeItemId",
    "repeatId",
    "repeatStartDate",
    "repeatSourceDate",
    "projectTaskId",
    "postponedFrom",
    "postponedSourceDate",
    "originalPriority",
    "carryoverForkFrom",
    "carryoverSourceDate",
    "scheduledSlot",
    "scheduledText",
  ].forEach((key) => {
    if (!target[key] && duplicate[key]) target[key] = duplicate[key];
  });
}

function dedupeDailyTaskCopies(day, dayKey = iso(selectedDate), tasksById = null) {
  if (!day?.tasks) return false;
  const byIdentity = new Map();
  const taskIdentities = new Map();
  let changed = false;
  priorities.forEach(([priority]) => {
    const list = day.tasks[priority] || [];
    day.tasks[priority] = list.filter((task) => {
      if (!isActiveTaskSlot(task)) return true;
      const identities = getDailyTaskDuplicateIdentities(task, priority, dayKey, tasksById);
      if (!identities.length) return true;
      const existing = identities.map((identity) => byIdentity.get(identity)).find(Boolean);
      if (!existing) {
        identities.forEach((identity) => byIdentity.set(identity, task));
        taskIdentities.set(task, identities);
        return true;
      }
      mergeDuplicateDailyTaskState(existing, task);
      const mergedIdentities = Array.from(new Set([...(taskIdentities.get(existing) || []), ...identities]));
      mergedIdentities.forEach((identity) => byIdentity.set(identity, existing));
      taskIdentities.set(existing, mergedIdentities);
      clearTaskScheduleLinkForInactive(task, day);
      changed = true;
      return false;
    });
  });
  return changed;
}

function getCarryoverDeleteFromKey(fallbackKey = iso(selectedDate)) {
  const key = String(fallbackKey || "").trim();
  if (isValidIsoDate(key)) return key;
  return iso(selectedDate) || iso(todayInPlanner());
}

function findCarryoverOriginalByForkKey(forkKey = "") {
  if (!forkKey) return null;
  const rootKey = resolveCarryoverRootKey(forkKey);
  const fallback = forkKey.match(/^(\d{4}-\d{2}-\d{2})-(A|B|C)-(\d+)$/);
  for (const [dayKey, day] of Object.entries(state.days || {})) {
    if (!day?.tasks) continue;
    for (const [priority] of priorities) {
      const list = day.tasks[priority] || [];
      for (let index = 0; index < list.length; index += 1) {
        const task = normalizeTask(list[index]);
        if (task.id === rootKey || task.id === forkKey) return { day, task, priority, index, dayKey };
        if (fallback && dayKey === fallback[1] && priority === fallback[2] && index === Number(fallback[3])) {
          return { day, task, priority, index, dayKey };
        }
      }
    }
  }
  return null;
}

function findCarryoverOriginalBySourceDate(taskRef = {}) {
  const dayKey = taskRef.carryoverSourceDate || "";
  const day = state.days?.[dayKey];
  if (!day?.tasks) return null;
  const targetText = normalizeSearchText(taskRef.text || "");
  for (const [priority] of priorities) {
    const list = day.tasks[priority] || [];
    for (let index = 0; index < list.length; index += 1) {
      const task = normalizeTask(list[index]);
      if (task.id && task.id === taskRef.id) return { day, task, priority, index, dayKey };
      if (targetText && normalizeSearchText(task.text || "") === targetText) {
        return { day, task, priority, index, dayKey };
      }
    }
  }
  return null;
}

function getCarryoverSourceRecord(taskRef = {}, fallbackSource = null) {
  if (taskRef.carryoverForkFrom) {
    const original = findCarryoverOriginalByForkKey(taskRef.carryoverForkFrom);
    if (original) return original;
  }
  if (taskRef.carryoverSourceDate) {
    const original = findCarryoverOriginalBySourceDate(taskRef);
    if (original) return original;
  }
  const source = fallbackSource || findTaskSource(taskRef);
  if (!source) return null;
  return { ...source, dayKey: taskRef.date || source.dayKey || "" };
}

function isCarryoverCopyOfSource(candidate = {}, sourceTask = {}, sourceDayKey = "") {
  if (!isMaterializedCarryoverTask(candidate)) return false;
  const sourceRootKey = getTaskCarryoverRootKey(sourceTask);
  const candidateRootKey = getTaskCarryoverRootKey(candidate);
  if (sourceRootKey && candidateRootKey && sourceRootKey === candidateRootKey) return true;
  const sourceForkKeys = new Set([sourceTask.id, sourceTask.carryoverForkFrom].filter(Boolean));
  if (candidate.carryoverForkFrom && sourceForkKeys.has(candidate.carryoverForkFrom)) return true;
  if (sourceDayKey && candidate.carryoverSourceDate === sourceDayKey) {
    const sourceIdentity = getCarryoverTaskIdentity({ ...sourceTask, date: sourceDayKey });
    const candidateIdentity = getCarryoverTaskIdentity(candidate);
    const sourceText = normalizeSearchText(sourceTask.text || "");
    const candidateText = normalizeSearchText(candidate.text || "");
    return candidateIdentity === sourceIdentity || (sourceText && sourceText === candidateText);
  }
  return false;
}

function removeCarryoverCopiesFromDate(sourceTask = {}, deleteFromKey = iso(selectedDate), sourceDayKey = "", options = {}) {
  if (!sourceTask || !deleteFromKey) return false;
  let changed = false;
  Object.entries(state.days || {}).forEach(([dayKey, day]) => {
    if (dayKey < deleteFromKey || !day?.tasks) return;
    priorities.forEach(([priority]) => {
      const list = day.tasks[priority] || [];
      const next = list.filter((candidate) => {
        normalizeTask(candidate);
        if (shouldPreserveCarryoverCandidate(candidate, dayKey, options)) return true;
        if (!isCarryoverCopyOfSource(candidate, sourceTask, sourceDayKey)) return true;
        clearTaskScheduleLinkForInactive(candidate, day);
        return false;
      });
      if (next.length !== list.length) {
        day.tasks[priority] = next;
        changed = true;
      }
    });
  });
  return changed;
}

function shouldPreserveCarryoverCandidate(candidate = {}, dayKey = "", options = {}) {
  const preserveTask = options.preserveTask;
  const preserveDayKey = options.preserveTaskDayKey || "";
  if (!preserveTask || !preserveDayKey || dayKey !== preserveDayKey) return false;
  return candidate === preserveTask || (preserveTask.id && candidate.id === preserveTask.id);
}

function removeCarryoverCopiesMatchingRef(taskRef = {}, deleteFromKey = iso(selectedDate), options = {}) {
  if (!deleteFromKey) return false;
  const taskPriority = taskRef.priority || "";
  const taskDate = taskRef.date || taskRef.carryoverSourceDate || deleteFromKey;
  const taskIdentity = getCarryoverTaskIdentity(taskRef);
  const semanticIdentity = getCarryoverSemanticIdentity(taskRef);
  const removalIdentities = new Set([
    taskIdentity,
    semanticIdentity,
    ...getCarryoverIdentityValues(taskRef),
    ...getDailyTaskDuplicateIdentities(taskRef, taskPriority, taskDate),
    ...getCarryoverSuppressionIdentityValues(taskRef, taskPriority, taskDate),
  ].filter(Boolean));
  const targetText = normalizeSearchText(taskRef.text || "");
  let changed = false;
  Object.entries(state.days || {}).forEach(([dayKey, day]) => {
    if (dayKey < deleteFromKey || !day?.tasks) return;
    priorities.forEach(([priority]) => {
      const list = day.tasks[priority] || [];
      const next = list.filter((candidate) => {
        normalizeTask(candidate);
        if (shouldPreserveCarryoverCandidate(candidate, dayKey, options)) return true;
        const candidateIsRemovable = isMaterializedCarryoverTask(candidate) || isSystemManagedDailyTaskCandidate(candidate);
        if (!candidateIsRemovable) return true;
        const candidateIdentity = getCarryoverTaskIdentity(candidate);
        const candidateSemantic = getCarryoverSemanticIdentity(candidate);
        const candidateIdentities = [
          candidateIdentity,
          candidateSemantic,
          ...getCarryoverIdentityValues({ ...candidate, priority, date: dayKey }),
          ...getDailyTaskDuplicateIdentities(candidate, priority, dayKey),
          ...getCarryoverSuppressionIdentityValues(candidate, priority, dayKey),
        ].filter(Boolean);
        const candidateText = normalizeSearchText(candidate.text || "");
        const matches = Boolean(
          candidateIdentities.some((identity) => removalIdentities.has(identity)) ||
          (targetText && candidateText === targetText && candidateIsRemovable)
        );
        if (!matches) return true;
        clearTaskScheduleLinkForInactive(candidate, day);
        clearTaskTextTimeHintFromSchedule(candidate.text, day, { linkId: getTaskScheduleLinkId(candidate) });
        return false;
      });
      if (next.length !== list.length) {
        day.tasks[priority] = next;
        changed = true;
      }
    });
  });
  return changed;
}

function markSemanticCarryoverDuplicatesDeletedFromDate(taskRef = {}, deleteFromKey = iso(selectedDate), options = {}) {
  const semanticIdentity = getCarryoverSemanticIdentity(taskRef);
  if (!semanticIdentity || !deleteFromKey) return false;
  let changed = false;
  Object.entries(state.days || {}).forEach(([dayKey, day]) => {
    if (dayKey >= deleteFromKey || !day?.tasks) return;
    priorities.forEach(([priority]) => {
      (day.tasks[priority] || []).forEach((candidate) => {
        normalizeTask(candidate);
        if (!candidate.text || isTaskCompleted(candidate)) return;
        const candidateIdentity = getCarryoverSemanticIdentity({ ...candidate, priority, date: dayKey });
        if (candidateIdentity !== semanticIdentity) return;
        candidate.carryoverDeletedFrom = deleteFromKey;
        removeCarryoverCopiesFromDate(candidate, deleteFromKey, dayKey, options);
        changed = true;
      });
    });
  });
  return changed;
}

function markCarryoverDeletedFromDate(taskRef = {}, deleteFromKey = iso(selectedDate), fallbackSource = null, options = {}) {
  const source = getCarryoverSourceRecord(taskRef, fallbackSource);
  const markedIdentity = markCarryoverIdentityDeletedForDate(
    taskRef,
    deleteFromKey,
    source?.task || null,
    source?.dayKey || taskRef.date || taskRef.carryoverSourceDate || "",
  );
  if (!source?.task) {
    const removed = removeCarryoverCopiesMatchingRef(taskRef, deleteFromKey, options);
    return markedIdentity || markSemanticCarryoverDuplicatesDeletedFromDate(taskRef, deleteFromKey, options) || removed;
  }
  source.task.carryoverDeletedFrom = deleteFromKey;
  stampTaskLifecycleMutation(source.task);
  const removedByRef = removeCarryoverCopiesMatchingRef(taskRef, deleteFromKey, options);
  const markedSemantic = markSemanticCarryoverDuplicatesDeletedFromDate(taskRef, deleteFromKey, options);
  const removedBySource = removeCarryoverCopiesFromDate(source.task, deleteFromKey, source.dayKey, options);
  return markedIdentity || removedByRef || markedSemantic || removedBySource || true;
}

function deleteMaterializedCarryoverTask(location) {
  const selectedKey = iso(selectedDate);
  const deleteFromKey = getCarryoverDeleteFromKey(selectedKey);
  const task = location?.task;
  if (!task) return false;
  const day = ensureDay(selectedKey);
  markTaskDeletedForDate(task, selectedKey);
  clearTaskScheduleLinkForInactive(task, day);
  if (task.financeItemId) markFinanceTaskDeletedForDate(task.financeItemId, deleteFromKey);
  if (task.repeatId) {
    const deleteFromDay = ensureDay(deleteFromKey);
    deleteFromDay.deletedRepeatIds ||= [];
    if (!deleteFromDay.deletedRepeatIds.includes(task.repeatId)) deleteFromDay.deletedRepeatIds.push(task.repeatId);
  }
  const sourceMarked = markCarryoverDeletedFromDate(task, deleteFromKey);
  markDailyTaskDeletedForDate(day, task, location?.priority || task.priority || "", selectedKey);
  applyDeletedDailyTaskIdentities(day, selectedKey);
  if (location?.priority) {
    const list = day.tasks[location.priority] || [];
    const index = list.indexOf(task);
    if (index >= 0) list.splice(index, 1);
    else if (!sourceMarked && location.index >= 0) list.splice(location.index, 1);
  }
  return true;
}

function materializeCarryoverTask(taskRef, targetKey = iso(selectedDate)) {
  const selectedKey = targetKey || iso(selectedDate);
  const source = findTaskSource(taskRef);
  if (!source) return null;
  if (taskRef.date === selectedKey) return source;
  const day = ensureDay(selectedKey);
  const forkKey = carryoverForkKey(taskRef, source);
  let targetPriority = getStoredTaskPriority(source.task, taskRef.priority || source.priority || "") || "A";
  let targetTask = null;
  // Use the same identities as deduplication. Otherwise a new editable fork
  // can be discarded in favour of an existing Money/repeat/project row.
  const sourceIdentities = new Set(getDailyTaskDuplicateIdentities(source.task, source.priority, taskRef.date));
  priorities.some(([priority]) => {
    targetTask = day.tasks[priority].find((task) =>
      getTaskCarryoverRootKey(task) === forkKey ||
      getDailyTaskDuplicateIdentities(task, priority, selectedKey).some((identity) => sourceIdentities.has(identity))
    );
    targetPriority = targetTask ? priority : targetPriority;
    return Boolean(targetTask);
  });
  const sourcePriorityUnset = Boolean(
    source.task.priorityUnset === true ||
      (taskRef.priorityUnset === true && !getStoredTaskPriority(source.task, taskRef.priority || source.priority || "")),
  );
  if (!targetTask) {
    targetTask = {
      ...source.task,
      id: newTaskId(),
      completedDate: "",
      completedAt: "",
      deletedFromDate: "",
      deletedAt: "",
      carryoverDoneDate: "",
      carryoverDeletedFrom: "",
      carryoverForkFrom: forkKey,
      carryoverSourceDate: taskRef.carryoverSourceDate || source.task.carryoverSourceDate || taskRef.date,
      repeatSourceDate: source.task.repeatSourceDate || taskRef.repeatSourceDate || taskRef.carryoverSourceDate || taskRef.date,
    };
    targetTask.priority = sourcePriorityUnset ? "" : targetPriority;
    targetTask.priorityUnset = sourcePriorityUnset;
    setTaskCompletionState(targetTask, false);
    stampTaskLifecycleMutation(targetTask);
    inheritCarryoverTaskOrder(day, targetTask, taskRef, source.task);
    day.tasks[targetPriority].push(targetTask);
  } else if (!targetTask.priorityUnset) {
    targetTask.priority = ["A", "B", "C"].includes(targetTask.priority) ? targetTask.priority : targetPriority;
  }
  // Existing rows also need lineage so subsequent edits continue to resolve
  // to this canonical target after the source has been suppressed.
  targetTask.carryoverForkFrom ||= forkKey;
  targetTask.carryoverSourceDate ||= taskRef.carryoverSourceDate || taskRef.date;
  source.task.carryoverDeletedFrom = selectedKey;
  stampTaskLifecycleMutation(source.task);
  return {
    day,
    task: targetTask,
    priority: targetPriority,
    index: day.tasks[targetPriority].indexOf(targetTask),
  };
}

function inheritCarryoverTaskOrder(day, targetTask, taskRef = {}, sourceTask = {}) {
  const sourceOrder = getTaskOrder(taskRef) !== Number.MAX_SAFE_INTEGER
    ? getTaskOrder(taskRef)
    : getTaskOrder(sourceTask);
  if (sourceOrder !== Number.MAX_SAFE_INTEGER) {
    targetTask.order = sourceOrder;
    day.taskOrderCounter = Math.max(Number(day.taskOrderCounter || 1), Math.floor(sourceOrder) + 1);
    return;
  }
  assignTaskOrder(day, targetTask);
}

function renderCarryoverTask(task, dayKey = iso(selectedDate)) {
  const row = document.createElement("div");
  const selectedKey = dayKey;
  const completedHere = isCarryoverCompletedOn(task, selectedKey);
  const marker = completedHere ? "check" : getTaskMarker(task);
  const priority = ["A", "B", "C"].includes(task.priority) ? task.priority : "A";
  const menuValue = getPriorityMenuValue(task, priority);
  const statusControl = getTaskStatusControl(task, menuValue);
  const linkTags = getTaskLinkTags(task);
  const inlineTags = task.financeItemId ? linkTags.filter((tag) => tag !== "Money") : linkTags;
  const isStruck = completedHere || shouldStrikeTask(task);
  if (typeof task.projectTaskId === "string" && task.projectTaskId.startsWith("project-decision:")) {
    row.dataset.projectDecisionKey = task.projectTaskId;
    row.dataset.projectDecisionTaskId = task.id;
  }
  row.className = `task-row carryover-row priority-${menuValue === "A" ? "a" : "none"} marker-${marker} ${task.repeatId ? "is-repeat-task" : ""} ${task.status === "취소" ? "is-cancelled" : ""} ${isStruck ? "done" : ""}`;
  row.innerHTML = `
    <button class="task-cycle" type="button" aria-label="이월업무 완료 상태 변경">${getTaskMarkerLabel(marker)}</button>
    <div class="task-status-cell" data-status="${escapeAttr(getTaskStatusLabel(task, menuValue))}">${getTaskStatusDisplay(task, menuValue)}${statusControl}</div>
    <div class="task-text-cell">
      <input class="task-text-input" type="text" value="${escapeAttr(getTaskDisplayText(task))}" />
      ${renderTaskLinkTags(inlineTags)}
      ${task.financeItemId ? `<button class="task-money-link" type="button" aria-label="Money 항목으로 이동">M</button>` : ""}
    </div>
    <button class="task-delete" type="button" aria-label="이월 우선업무 삭제">×</button>
  `;
  const prioritySelect = row.querySelector(".priority-select");
  const delegateInput = row.querySelector(".delegate-input");
  const postponeDateButton = row.querySelector(".postpone-date-button");
  const moneyLink = row.querySelector(".task-money-link");
  const cycle = row.querySelector(".task-cycle");
  cycle.onclick = (event) => {
    event.preventDefault();
    event.stopPropagation();
    runTaskCycleActionOnce(task, `carryover:${dayKey}:${task.date || ""}:${task.id || ""}`, cycle, () => {
      updateCarryoverTaskMarker(task, cycle, dayKey);
    });
  };
  if (prioritySelect) {
    let handledValue = "";
    const applyPrioritySelection = () => {
      if (handledValue === prioritySelect.value) return;
      handledValue = prioritySelect.value;
      updateTaskRowPriorityVisual(row, prioritySelect.value);
      updateCarryoverTaskPriority(task, prioritySelect.value, dayKey);
    };
    prioritySelect.oninput = applyPrioritySelection;
    prioritySelect.onchange = applyPrioritySelection;
  }
  if (delegateInput) {
    delegateInput.oninput = () => updateCarryoverDelegate(task, delegateInput.value, dayKey);
  }
  if (postponeDateButton) {
    bindPostponeDateControl(postponeDateButton, () => {
      openPostponeDatePicker(
        postponeDateButton,
        task.postponeDate || dayKey,
        (dateKey) => scheduleCarryoverPostponedTask(task, dateKey, dayKey),
      );
    }, { task });
  }
  const textInput = row.querySelector(".task-text-input");
  bindDailyTaskTextInput(textInput);
  let committedText = textInput.value;
  const commitCarryoverText = (event, options = {}) => {
    const isTyping = options.typing !== false;
    dailyTextEditingActive = isTyping;
    markDailyFieldEditing(isTyping ? 10 * 60 * 1000 : 1600);
    markDailyTaskMutation(isTyping ? 6000 : 2200);
    if (event.target.value !== committedText) {
      updateCarryoverTaskText(task, event.target.value, dayKey);
      committedText = event.target.value;
    }
    if (options.forceScheduleRender && dayKey === iso(selectedDate)) {
      const dayState = ensureDay(dayKey);
      syncVisibleTaskTimeHints(dayState, getCarryoverTasks(parseDate(dayKey)), { dayKey });
      renderAppointments(dayState);
    }
  };
  textInput.oninput = (event) => {
    commitCarryoverText(event, { typing: true });
  };
  textInput.addEventListener("change", (event) => commitCarryoverText(event, { typing: false, forceScheduleRender: true }));
  textInput.addEventListener("blur", (event) => {
    window.setTimeout(() => commitCarryoverText(event, { typing: false, forceScheduleRender: true }), 0);
  });
  row.querySelector(".task-delete").onclick = () => deleteCarryoverTask(task);
  if (moneyLink) moneyLink.onclick = () => openMoneyFromFinanceTask(task.financeItemId);
  return row;
}

async function deleteCarryoverTask(taskRef) {
  if (guardDailyEdit(iso(selectedDate))) return;
  if (await deleteMonthlyTaskOccurrence(taskRef)) return;
  const source = findTaskSource(taskRef);
  if (!confirmDelete("이월된 우선업무를 삭제할까요? 원래 날짜의 기록은 유지되고 오늘부터 이월에서 제외됩니다.")) return;
  captureUndo("이월 우선업무 삭제");
  const selectedKey = iso(selectedDate);
  const deleteFromKey = getCarryoverDeleteFromKey(selectedKey);
  const selectedDay = ensureDay();
  markTaskDeletedForDate(taskRef, selectedKey);
  if (source?.task) markTaskDeletedForDate(source.task, deleteFromKey);
  clearTaskTextTimeHintFromSchedule(taskRef.text, selectedDay, { linkId: getCarryoverScheduleLinkId(taskRef) });
  if (taskRef.financeItemId) markFinanceTaskDeletedForDate(taskRef.financeItemId, deleteFromKey);
  if (source?.task && taskRef.date === selectedKey) clearTaskScheduleLinkForInactive(source.task, selectedDay);
  if ((source?.task?.repeatId || taskRef.repeatId)) {
    const deleteFromDay = ensureDay(deleteFromKey);
    deleteFromDay.deletedRepeatIds ||= [];
    const repeatId = source?.task?.repeatId || taskRef.repeatId;
    if (!deleteFromDay.deletedRepeatIds.includes(repeatId)) deleteFromDay.deletedRepeatIds.push(repeatId);
  }
  markDailyTaskDeletedForDate(selectedDay, taskRef, taskRef.priority || source?.priority || "", selectedKey);
  markCarryoverDeletedFromDate(taskRef, deleteFromKey, source);
  removeCarryoverCopiesMatchingRef(taskRef, deleteFromKey);
  applyDeletedDailyTaskIdentities(selectedDay, selectedKey);
  if (!source && isMaterializedCarryoverTask(taskRef)) {
    Object.values(state.days || {}).forEach((day) => dedupeMaterializedCarryoverCopies(day));
  }
  saveCriticalPlannerAction("이월 우선업무 삭제 저장 중");
  renderDayAfterTaskMutation();
  showUndoNotice("이월 우선업무를 삭제했습니다.");
}

function updateCarryoverTaskMarker(taskRef, anchor = null, targetKey = iso(selectedDate)) {
  const sourceRef = materializeCarryoverTask(taskRef, targetKey);
  const source = sourceRef?.task;
  if (!source) return;
  const feedback = cycleTaskMarker(source, targetKey);
  const completedNow = isTaskCompleted(source);
  if (completedNow) {
    source.carryoverDoneDate = targetKey;
    stampTaskLifecycleMutation(source);
  } else if (source.carryoverDoneDate === targetKey) {
    source.carryoverDoneDate = "";
    stampTaskLifecycleMutation(source);
  }
  if (!completedNow && shouldRemoveTaskScheduleLink(source)) {
    markCarryoverDeletedFromDate(
      { ...source, priority: sourceRef.priority, date: targetKey },
      getCarryoverDeleteFromKey(targetKey),
      sourceRef,
      { preserveTask: source, preserveTaskDayKey: targetKey },
    );
  }
  reflectTaskMarkerOnRow(anchor?.closest?.(".task-row"), source);
  showTaskCycleFeedback(anchor, feedback);
  saveDailyTaskControlAction("이월 우선업무 완료 상태 저장 중");
}

function updateCarryoverTaskPriority(taskRef, value, targetKey = iso(selectedDate)) {
  const selectedDay = ensureDay(targetKey);
  const isInactiveValue = ["위임", "취소", "연기"].includes(value);
  if (isInactiveValue) {
    clearTaskTextTimeHintFromSchedule(taskRef.text, selectedDay, { linkId: getCarryoverScheduleLinkId(taskRef) });
  }
  const source = materializeCarryoverTask(taskRef, targetKey);
  if (!source) return;
  if (isInactiveValue) {
    if (value === "연기") {
      source.task.postponePriority = getStoredTaskPriority(source.task, source.priority || taskRef.priority || "");
      source.task.postponePriorityUnset = Boolean(source.task.priorityUnset || taskRef.priorityUnset);
    }
    applyInactiveTaskStatus(source.task, value);
    clearTaskScheduleLinkForInactive(source.task, source.day || selectedDay);
    markCarryoverDeletedFromDate(
      { ...source.task, priority: source.priority, date: targetKey },
      getCarryoverDeleteFromKey(targetKey),
      source,
      { preserveTask: source.task, preserveTaskDayKey: targetKey },
    );
    saveCriticalPlannerAction("이월 우선업무 상태 저장 중");
    renderDayAfterTaskMutation();
    return;
  }
  clearInactiveTaskStatus(source.task);
  setTaskCompletionState(source.task, isTaskCompleted(source.task));
  if (["A", "B", "C"].includes(value)) {
    source.task.priorityUnset = false;
    source.task.priority = value;
    ensureTaskOrder(source.day, source.task);
    if (source.priority !== value) {
      source.day.tasks[source.priority] = source.day.tasks[source.priority].filter((task) => task !== source.task);
      source.day.tasks[value].push(source.task);
    }
    saveDailyTaskControlAction("이월 우선업무 중요도 저장 중");
    return;
  }
  source.task.priorityUnset = true;
  saveDailyTaskControlAction("이월 우선업무 중요도 저장 중");
}

function updateTaskDelegate(task, value) {
  if (!task) return;
  task.delegate = value;
  stampTaskLifecycleMutation(task);
  saveState({ fastSave: true });
}

function updateCarryoverDelegate(taskRef, value, targetKey = iso(selectedDate)) {
  const source = materializeCarryoverTask(taskRef, targetKey)?.task;
  if (!source) return;
  updateTaskDelegate(source, value);
}

function scheduleCarryoverPostponedTask(taskRef, targetDate, targetKey = iso(selectedDate)) {
  const source = materializeCarryoverTask(taskRef, targetKey);
  if (!source) return;
  schedulePostponedTask(source.task, source.priority, targetDate);
}

function updateCarryoverTaskText(taskRef, value, targetKey = iso(selectedDate)) {
  const sourceRef = materializeCarryoverTask(taskRef, targetKey);
  const source = sourceRef?.task;
  if (!source) return;
  const dayState = sourceRef.day || ensureDay(targetKey);
  clearTaskTextTimeHintFromSchedule(source.text, dayState, { linkId: getCarryoverScheduleLinkId(taskRef) });
  source.text = value;
  if (!isFutureCarryoverTask(source, targetKey) && syncTaskTimeHintToSchedule(source, dayState, { dayKey: targetKey }) && targetKey === iso(selectedDate)) {
    renderAppointments(dayState);
  }
  saveState({ fastSave: true });
}

function extractTaskTimeHint(text = "") {
  const source = String(text || "");
  const wrapped = source.match(/\((오전|오후)?\s*(\d{1,2})(?:(?::|시\s*)([0-5]\d))?\s*(?:분)?\)/);
  const plain = wrapped ? null : source.match(/(^|[^\d])((오전|오후)?\s*(\d{1,2}):([0-5]\d))(?!\d)/);
  const match = wrapped || plain;
  if (!match) return null;
  const meridiem = wrapped ? match[1] : match[3];
  const hourToken = wrapped ? match[2] : match[4];
  const rawHour = Number(hourToken);
  const minute = wrapped ? (match[3] ? Number(match[3]) : 0) : Number(match[5]);
  let hour = rawHour;
  if (!Number.isFinite(hour) || hour < 0 || hour > 23) return null;
  if (meridiem === "오후" && hour < 12) hour += 12;
  if (meridiem === "오전" && hour === 12) hour = 0;
  const raw = wrapped ? match[0] : match[2];
  return {
    raw,
    rawHour,
    minute,
    hasMeridiem: Boolean(meridiem),
    hasLeadingZero: /^0\d$/.test(hourToken),
    slot: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
    text: source.replace(raw, "").replace(/\s{2,}/g, " ").trim(),
  };
}

function syncTaskTimeHintToSchedule(task, day = ensureDay(), options = {}) {
  if (task.recoveryCopy) return false;
  if (!task) return false;
  day.appointments ||= {};
  day.autoTaskScheduleLinks ||= {};
  const slots = getScheduleSlotsForDay(day);
  const hint = extractTaskTimeHint(task.text);
  const linkId = getTaskScheduleLinkId(task);
  const existingLink = day.autoTaskScheduleLinks[linkId] || (task.scheduledSlot && task.scheduledText ? { type: "task", slot: task.scheduledSlot, text: task.scheduledText } : null);
  const dayKey = options.dayKey || iso(selectedDate);
  let changed = false;
  if (isFutureCarryoverTask(task, dayKey)) {
    return clearTaskScheduleLinkForInactive(task, day, linkId, existingLink);
  }
  if (shouldRemoveTaskScheduleLink(task)) {
    return clearTaskScheduleLinkForInactive(task, day, linkId, existingLink);
  }
  const targetSlot = hint ? resolveTaskTimeHintSlot(hint, slots) : "";
  if (!hint || !targetSlot || !hint.text) {
    if (!isTaskCompleted(task)) {
      if (existingLink) changed = clearAutoTaskScheduleLink(day, linkId, existingLink) || changed;
      delete task.scheduledSlot;
      delete task.scheduledText;
    }
    return changed;
  }
  if (existingLink && (existingLink.slot !== targetSlot || existingLink.text !== hint.text)) {
    changed = clearAutoTaskScheduleLink(day, linkId, existingLink) || changed;
  }
  const current = String(day.appointments[targetSlot] || "").trim();
  const previousText = String(existingLink?.text || task.scheduledText || "").trim();
  if (!current) {
    day.appointments[targetSlot] = hint.text;
    changed = true;
  } else if (previousText && current === previousText) {
    day.appointments[targetSlot] = hint.text;
    changed = true;
  } else if (!current.includes(hint.text)) {
    day.appointments[targetSlot] = `${current} / ${hint.text}`;
    changed = true;
  }
  if (!day.autoTaskScheduleLinks[linkId] || day.autoTaskScheduleLinks[linkId].slot !== targetSlot || day.autoTaskScheduleLinks[linkId].text !== hint.text || day.autoTaskScheduleLinks[linkId].sourceDate !== dayKey) {
    day.autoTaskScheduleLinks[linkId] = { type: "task", slot: targetSlot, text: hint.text, sourceDate: dayKey };
    changed = true;
  }
  task.scheduledSlot = targetSlot;
  task.scheduledText = hint.text;
  return changed;
}

function getTaskScheduleLinkId(task = {}) {
  return `task:${task.id || task.financeItemId || task.projectTaskId || task.repeatId || task.text || "unknown"}`;
}

function clearTaskScheduleLinkForInactive(task = {}, day = ensureDay(), linkId = getTaskScheduleLinkId(task), fallbackLink = null) {
  if (!task || !day) return false;
  day.appointments ||= {};
  day.autoTaskScheduleLinks ||= {};
  let changed = false;
  const existingLink = fallbackLink || day.autoTaskScheduleLinks[linkId] || (task.scheduledSlot && task.scheduledText ? { type: "task", slot: task.scheduledSlot, text: task.scheduledText } : null);
  if (existingLink) changed = clearAutoTaskScheduleLink(day, linkId, existingLink) || changed;
  changed = clearTaskTextTimeHintFromSchedule(task.text, day) || changed;
  delete task.scheduledSlot;
  delete task.scheduledText;
  return changed;
}

function syncVisibleTaskTimeHints(day = ensureDay(), carryovers = [], options = {}) {
  let changed = false;
  const directTaskSlots = new Set();
  const selectedKey = options.dayKey || iso(selectedDate);
  if (purgeMisdatedTaskScheduleArtifacts(day, selectedKey)) changed = true;
  if (clearStaleCarryoverScheduleLinks(day, carryovers, selectedKey)) changed = true;
  getTaskRefs(day).forEach(({ task }) => {
    if (isFutureCarryoverTask(task, selectedKey)) return;
    if (syncTaskTimeHintToSchedule(task, day, { dayKey: selectedKey })) changed = true;
    if (shouldRemoveTaskScheduleLink(task)) return;
    const slot = getTaskTimeHintSlot(task.text, day);
    if (slot) directTaskSlots.add(slot);
  });
  if (shouldSyncCarryoverTimeHints(selectedKey)) {
    carryovers.forEach((task) => {
      if (task.recoveryCopy) return;
      if (syncTaskTextTimeHintToSchedule(task.text, day, {
        blockedSlots: directTaskSlots,
        linkId: getCarryoverScheduleLinkId(task),
        inactive: shouldRemoveTaskScheduleLink(task),
        sourceDate: task.date || task.carryoverSourceDate || "",
      })) changed = true;
    });
  } else if (clearAutoTaskScheduleLinks(day, (link) => link.type === "carryover")) {
    changed = true;
  }
  if (!shouldSyncCarryoverTimeHints(selectedKey) && clearFutureCarryoverTimeHints(day, carryovers, directTaskSlots)) changed = true;
  if (changed && canPersistDerivedState()) saveState({ fastSave: true });
}

function syncTaskTextTimeHintToSchedule(text = "", day = ensureDay(), options = {}) {
  day.appointments ||= {};
  day.autoTaskScheduleLinks ||= {};
  const slots = getScheduleSlotsForDay(day);
  const hint = extractTaskTimeHint(text);
  const targetSlot = hint ? resolveTaskTimeHintSlot(hint, slots) : "";
  const linkId = options.linkId || "";
  const sourceDate = options.sourceDate || "";
  let changed = false;
  const existingLink = linkId ? day.autoTaskScheduleLinks[linkId] : null;
  if (options.inactive) {
    return clearTaskTextTimeHintFromSchedule(text, day, { linkId, fallbackLink: existingLink });
  }
  if (!hint || !targetSlot || !hint.text) {
    if (existingLink) changed = clearAutoTaskScheduleLink(day, linkId) || changed;
    return changed;
  }
  if (options.blockedSlots?.has(targetSlot)) {
    if (existingLink) changed = clearAutoTaskScheduleLink(day, linkId) || changed;
    return changed;
  }
  if (existingLink && (existingLink.slot !== targetSlot || existingLink.text !== hint.text)) {
    changed = clearAutoTaskScheduleLink(day, linkId) || changed;
  }
  const current = String(day.appointments[targetSlot] || "").trim();
  if (current.includes(hint.text)) {
    // Already reflected in this day's schedule.
  } else if (!current) {
    day.appointments[targetSlot] = hint.text;
    changed = true;
  } else {
    day.appointments[targetSlot] = `${current} / ${hint.text}`;
    changed = true;
  }
  if (linkId && (!existingLink || existingLink.slot !== targetSlot || existingLink.text !== hint.text || existingLink.sourceDate !== sourceDate)) {
    day.autoTaskScheduleLinks[linkId] = { type: "carryover", slot: targetSlot, text: hint.text, sourceDate };
    changed = true;
  }
  return changed;
}

function shouldSyncCarryoverTimeHints(key = iso(selectedDate)) {
  return shouldShowCarryoversForDate(key);
}

function isFutureCarryoverTask(task = {}, key = iso(selectedDate)) {
  return Boolean((task.carryoverForkFrom || task.carryoverSourceDate) && !shouldShowCarryoversForDate(key));
}

function purgePrematureCarryoverEntries(day = ensureDay(), key = iso(selectedDate)) {
  if (!day?.tasks || !isValidIsoDate(key) || shouldShowCarryoversForDate(key)) return false;
  let changed = false;
  priorities.forEach(([priority]) => {
    const list = day.tasks[priority] || [];
    const next = list.filter((task) => {
      if (!isMaterializedCarryoverTask(task)) return true;
      clearTaskScheduleLinkForInactive(task, day);
      clearTaskTextTimeHintFromSchedule(task.text, day, { linkId: getCarryoverScheduleLinkId(task) });
      changed = true;
      return false;
    });
    if (next.length !== list.length) day.tasks[priority] = next;
  });
  if (clearAutoTaskScheduleLinks(day, (link) => link.type === "carryover")) changed = true;
  return changed;
}

function purgeCrossDayTaskClones(day = ensureDay(), key = iso(selectedDate)) {
  if (!day?.tasks || !isValidIsoDate(key)) return false;
  let changed = false;
  priorities.forEach(([priority]) => {
    const list = day.tasks[priority] || [];
    const next = list.filter((task) => {
      if (!isLikelyCrossDayTaskClone(task, key)) return true;
      clearTaskScheduleLinkForInactive(task, day);
      changed = true;
      return false;
    });
    if (next.length !== list.length) day.tasks[priority] = next;
  });
  return changed;
}

function isLikelyCrossDayTaskClone(task = {}, key = iso(selectedDate)) {
  if (
    !task?.id ||
    task.repeatId ||
    task.postponedFrom ||
    task.weeklyPostponedFrom ||
    task.financeItemId ||
    task.projectTaskId ||
    isMaterializedCarryoverTask(task)
  ) {
    return false;
  }
  return Object.entries(state.days || {}).some(([dayKey, candidateDay]) => {
    if (dayKey >= key || !candidateDay?.tasks) return false;
    return priorities.some(([priority]) => (candidateDay.tasks?.[priority] || []).some((candidate) => candidate?.id === task.id));
  });
}

function clearOrphanTaskScheduleLinks(day = ensureDay()) {
  if (!day) return false;
  day.autoTaskScheduleLinks ||= {};
  const validTaskLinkIds = new Set();
  priorities.forEach(([priority]) => {
    (day.tasks?.[priority] || []).forEach((task) => validTaskLinkIds.add(getTaskScheduleLinkId(task)));
  });
  return clearAutoTaskScheduleLinks(day, (link, linkId) => link?.type === "task" && !validTaskLinkIds.has(linkId));
}

function clearStaleCarryoverScheduleLinks(day = ensureDay(), carryovers = [], key = iso(selectedDate)) {
  if (!day) return false;
  day.autoTaskScheduleLinks ||= {};
  const validCarryoverLinkIds = new Set(
    carryovers
      .filter((task) => !shouldRemoveTaskScheduleLink(task))
      .map((task) => getCarryoverScheduleLinkId(task)),
  );
  return clearAutoTaskScheduleLinks(day, (link, linkId) => {
    if (link?.type !== "carryover") return false;
    if (!validCarryoverLinkIds.has(linkId)) return true;
    return Boolean(link.sourceDate && key && link.sourceDate >= key);
  });
}

function clearMisdatedDirectTaskScheduleLinks(day = ensureDay(), key = iso(selectedDate)) {
  if (!day || !key) return false;
  day.autoTaskScheduleLinks ||= {};
  return clearAutoTaskScheduleLinks(day, (link) => link?.type === "task" && link.sourceDate && link.sourceDate !== key);
}

function purgeMisdatedTaskScheduleArtifacts(day = ensureDay(), key = iso(selectedDate)) {
  let changed = false;
  if (dedupeDailyTaskCopies(day, key)) changed = true;
  if (purgePrematureCarryoverEntries(day, key)) changed = true;
  if (purgeCrossDayTaskClones(day, key)) changed = true;
  if (clearOrphanTaskScheduleLinks(day)) changed = true;
  if (clearMisdatedDirectTaskScheduleLinks(day, key)) changed = true;
  return changed;
}

function getCarryoverScheduleLinkId(task = {}) {
  return `carryover:${task.date || ""}:${task.id || `${task.priority || ""}-${task.index ?? ""}`}`;
}

function clearAutoTaskScheduleLinks(day = ensureDay(), predicate = () => true) {
  day.autoTaskScheduleLinks ||= {};
  let changed = false;
  Object.entries({ ...day.autoTaskScheduleLinks }).forEach(([id, link]) => {
    if (!predicate(link, id)) return;
    changed = clearAutoTaskScheduleLink(day, id) || changed;
  });
  return changed;
}

function clearAutoTaskScheduleLink(day = ensureDay(), linkId = "", fallbackLink = null) {
  if (!linkId && !fallbackLink) return false;
  day.autoTaskScheduleLinks ||= {};
  const link = day.autoTaskScheduleLinks[linkId] || fallbackLink;
  if (!link) return false;
  let changed = false;
  if (link.slot && link.text && day.appointments?.[link.slot]) {
    changed = clearSchedulePartAtSlot(day, link.slot, link.text) || changed;
  }
  if (linkId) delete day.autoTaskScheduleLinks[linkId];
  return changed || true;
}

function clearTaskTextTimeHintFromSchedule(text = "", day = ensureDay(), options = {}) {
  if (!day) return false;
  day.appointments ||= {};
  day.autoTaskScheduleLinks ||= {};
  let changed = false;
  const linkId = options.linkId || "";
  const existingLink = options.fallbackLink || (linkId ? day.autoTaskScheduleLinks[linkId] : null);
  if (existingLink) changed = clearAutoTaskScheduleLink(day, linkId, existingLink) || changed;
  const hint = extractTaskTimeHint(text);
  const targetSlot = hint ? resolveTaskTimeHintSlot(hint, getScheduleSlotsForDay(day)) : "";
  if (targetSlot && hint?.text) changed = clearSchedulePartAtSlot(day, targetSlot, hint.text) || changed;
  return changed;
}

function clearSchedulePartAtSlot(day = ensureDay(), slot = "", part = "") {
  if (!day?.appointments || !slot || !part || !day.appointments[slot]) return false;
  const cleaned = removeSchedulePart(day.appointments[slot], part);
  if (cleaned === day.appointments[slot]) return false;
  day.appointments[slot] = cleaned;
  return true;
}

function clearFutureCarryoverTimeHints(day = ensureDay(), carryovers = [], blockedSlots = new Set()) {
  day.appointments ||= {};
  let changed = false;
  carryovers.forEach((task) => {
    const hint = extractTaskTimeHint(task.text);
    const targetSlot = hint ? resolveTaskTimeHintSlot(hint, getScheduleSlotsForDay(day)) : "";
    if (!hint?.text || !targetSlot || blockedSlots.has(targetSlot)) return;
    const current = String(day.appointments[targetSlot] || "").trim();
    const cleaned = removeSchedulePart(current, hint.text);
    if (cleaned !== current) {
      day.appointments[targetSlot] = cleaned;
      changed = true;
    }
  });
  return changed;
}

function getTaskTimeHintSlot(text = "", day = ensureDay()) {
  const hint = extractTaskTimeHint(text);
  return hint ? resolveTaskTimeHintSlot(hint, getScheduleSlotsForDay(day)) : "";
}

function resolveTaskTimeHintSlot(hint, slots = []) {
  if (!hint) return "";
  const candidates = [hint.slot];
  const canInferAfternoon = !hint.hasMeridiem && !hint.hasLeadingZero && hint.rawHour >= 1 && hint.rawHour <= 7;
  if (canInferAfternoon) {
    candidates.push(`${String(hint.rawHour + 12).padStart(2, "0")}:${String(hint.minute).padStart(2, "0")}`);
  }
  if (hint.minute && !candidates.some((slot) => slots.includes(slot))) {
    candidates.push(`${String((canInferAfternoon ? hint.rawHour + 12 : hint.rawHour)).padStart(2, "0")}:00`);
  }
  return candidates.find((slot) => slots.includes(slot)) || "";
}

function removeSchedulePart(value = "", part = "") {
  const current = String(value || "").trim();
  const target = String(part || "").trim();
  if (!current || !target) return current;
  if (current === target) return "";
  return current
    .split(/\s*\/\s*/)
    .filter((item) => item.trim() && item.trim() !== target)
    .join(" / ");
}

function formatCarryoverDate(value) {
  const date = parseDate(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function resizeMergedAppointmentField(field) {
  if (!field || field.tagName !== "TEXTAREA") return;
  if (field.closest(".appointment-row.is-merged")) {
    field.style.height = "";
    return;
  }
  field.style.height = "auto";
  const maxHeight = Number.parseFloat(getComputedStyle(field).maxHeight);
  const nextHeight = Number.isFinite(maxHeight) && maxHeight > 0
    ? Math.min(field.scrollHeight, maxHeight)
    : field.scrollHeight;
  field.style.height = `${Math.max(32, nextHeight)}px`;
}

function renderAppointments(day, dayKey = iso(selectedDate)) {
  const node = el("appointmentList");
  node.innerHTML = "";
  let pointerActionHandledAt = 0;
  const runAppointmentAction = (event) => {
    const actionButton = event.target.closest(".appointment-delete, .appointment-merge-button, .split-appointment");
    if (!actionButton || !node.contains(actionButton)) return false;
    const row = actionButton.closest(".appointment-row");
    const slot = row?.dataset.appointmentSlot;
    if (!slot) return false;
    event.preventDefault();
    event.stopPropagation();
    if (guardDailyEdit(dayKey, event)) return true;
    const targetDay = ensureDay(dayKey);
    if (actionButton.classList.contains("appointment-delete")) {
      deleteAppointmentSlot(targetDay, slot, dayKey);
      return true;
    }
    if (actionButton.classList.contains("split-appointment")) {
      splitAppointmentSlot(targetDay, slot, dayKey);
      return true;
    }
    if (actionButton.classList.contains("appointment-merge-button")) {
      mergeAppointmentSlot(targetDay, slot, dayKey);
      return true;
    }
    return false;
  };
  node.onpointerdown = (event) => {
    if (runAppointmentAction(event)) pointerActionHandledAt = Date.now();
  };
  node.onclick = (event) => {
    if (Date.now() - pointerActionHandledAt < 450) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    runAppointmentAction(event);
  };
  ensureAppointmentSlots(day, day.scheduleUnit);
  normalizeAppointmentMerges(day);
  const slots = getScheduleSlotsForDay(day);
  slots.forEach((slot, slotIndex) => {
    if (isCoveredAppointmentSlot(day, slot, slots)) return;
    const span = getAppointmentSpan(day, slot);
    const endSlot = getAppointmentEndLabel(slotIndex, span, slots);
    const row = document.createElement("div");
    const value = day.appointments[slot] || "";
    const isCurrent = isCurrentAppointmentSlot(slotIndex, span, slots);
    row.className = `appointment-row ${value ? "is-filled" : ""} ${span > 1 ? "is-merged" : ""} ${isCurrent ? "is-current-time" : ""}`;
    row.dataset.appointmentSlot = slot;
    row.dataset.appointmentSpan = String(span);
    row.dataset.appointmentEndSlot = endSlot;
    row.style.setProperty("--slot-span", span);
    const nextIndex = slotIndex + span;
    const canMerge = nextIndex < slots.length;
    const rangeLabel = span > 1 ? `${slot} ~ ${endSlot}` : slot;
    const fieldMarkup = `<input type="text" value="${escapeAttr(value)}" placeholder="일정" aria-label="${escapeAttr(`${rangeLabel} 일정`)}" title="${escapeAttr(value || `${rangeLabel} 일정`)}" />`;
    row.innerHTML = `
      <span class="appointment-time ${span > 1 ? "range" : ""}" aria-label="${escapeAttr(rangeLabel)}">${span > 1 ? `<b>${slot}</b><b>${endSlot}</b>` : slot}</span>
      ${fieldMarkup}
      ${value ? `<button class="appointment-delete" type="button" title="일정 삭제" aria-label="${escapeAttr(slot)} 일정 삭제">×</button>` : ""}
      ${span > 1 ? `<button class="split-appointment" type="button" title="분리">-</button>` : ""}
      ${canMerge ? `<button class="appointment-merge-button" type="button" title="아래 시간칸과 합치기">+</button>` : ""}
    `;
    const input = row.querySelector("input, textarea");
    resizeMergedAppointmentField(input);
    let valueBeforeEdit = value;
    input.readOnly = isDailyEditLocked(dayKey);
    input.onfocus = () => {
      if (isDailyEditLocked(dayKey)) return;
      markDailyFieldEditing(10 * 60 * 1000);
      valueBeforeEdit = ensureDay(dayKey).appointments[slot] || "";
    };
    input.oninput = (event) => {
      if (isDailyEditLocked(dayKey)) {
        event.target.value = ensureDay(dayKey).appointments[slot] || "";
        return;
      }
      markDailyFieldEditing(10 * 60 * 1000);
      const nextValue = event.target.value;
      const targetDay = ensureDay(dayKey);
      if (!nextValue.trim() && valueBeforeEdit.trim()) {
        targetDay.appointments[slot] = nextValue;
        row.classList.remove("is-filled");
        resizeMergedAppointmentField(input);
        return;
      }
      targetDay.appointments[slot] = nextValue;
      input.title = nextValue.trim() || `${rangeLabel} 일정`;
      saveState();
      row.classList.toggle("is-filled", Boolean(nextValue.trim()));
      resizeMergedAppointmentField(input);
      renderSidebar();
    };
    input.onblur = () => {
      if (isDailyEditLocked(dayKey)) return;
      markDailyFieldEditing(0);
      const nextValue = input.value;
      const targetDay = ensureDay(dayKey);
      if (!nextValue.trim() && valueBeforeEdit.trim()) {
        if (!confirmDelete(`${slot} 일정 '${valueBeforeEdit}'을 삭제할까요?`)) {
          input.value = valueBeforeEdit;
          targetDay.appointments[slot] = valueBeforeEdit;
          saveState({ fastSave: true });
          row.classList.add("is-filled");
          renderSidebar();
          return;
        }
        captureUndo("시간별 일정 삭제");
        targetDay.appointments[slot] = "";
        saveState();
        row.classList.remove("is-filled");
        renderSidebar();
        showUndoNotice("시간별 일정을 삭제했습니다.");
        valueBeforeEdit = "";
      }
    };
    const bindAppointmentAction = (button, action) => {
      if (!button) return;
      button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        event.stopPropagation();
        action();
      });
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
      });
    };
    bindAppointmentAction(row.querySelector(".appointment-delete"), () => deleteAppointmentSlot(ensureDay(dayKey), slot, dayKey));
    bindAppointmentAction(row.querySelector(".split-appointment"), () => splitAppointmentSlot(ensureDay(dayKey), slot, dayKey));
    bindAppointmentAction(row.querySelector(".appointment-merge-button"), () => mergeAppointmentSlot(ensureDay(dayKey), slot, dayKey));
    node.appendChild(row);
  });
}

function deleteAppointmentSlot(day, slot, dayKey = iso(selectedDate)) {
  if (guardDailyEdit(dayKey)) return;
  if (!day) return;
  const slots = getScheduleSlotsForDay(day);
  const startSlot = findAppointmentMergeStartForSlot(day, slot, slots) || slot;
  const startIndex = slots.indexOf(startSlot);
  if (startIndex < 0) return;
  const span = getAppointmentSpan(day, startSlot);
  const currentText = String(day.appointments?.[startSlot] || day.appointments?.[slot] || "").trim();
  if (!currentText && span <= 1) return;
  if (!confirmDelete(`${startSlot} 일정${span > 1 ? " 구간" : ""}을 삭제할까요?`)) return;
  captureUndo("시간별 일정 삭제");
  day.appointments ||= {};
  day.appointmentMerges ||= {};
  slots.slice(startIndex, Math.min(slots.length, startIndex + span)).forEach((coveredSlot) => {
    day.appointments[coveredSlot] = "";
    delete day.appointmentMerges[coveredSlot];
  });
  saveState();
  renderAppointments(day);
  renderSidebar();
  showUndoNotice("시간별 일정을 삭제했습니다.");
}

function isCurrentAppointmentSlot(slotIndex, span, slots = timeSlots) {
  if (iso(selectedDate) !== iso(todayInPlanner())) return false;
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const start = slotToMinutes(slots[slotIndex] || slots[0] || "00:00");
  const end = start + span * getScheduleSlotIntervalMinutes(slots);
  return currentMinutes >= start && currentMinutes < end;
}

function minutesToTimeLabel(minutes) {
  if (minutes >= 1440) return "24:00";
  const normalized = Math.max(0, minutes);
  return `${String(Math.floor(normalized / 60)).padStart(2, "0")}:${String(normalized % 60).padStart(2, "0")}`;
}

function getAppointmentSpan(day, slot) {
  return Math.max(1, Number(day.appointmentMerges?.[slot] || 1));
}

function isCoveredAppointmentSlot(day, slot, slots = getScheduleSlotsForDay(day)) {
  const index = slots.indexOf(slot);
  return slots.some((start, startIndex) => {
    if (start === slot || startIndex >= index) return false;
    const span = getAppointmentSpan(day, start);
    return startIndex + span > index;
  });
}

function getAppointmentEndLabel(slotIndex, span, slots = timeSlots) {
  const start = slotToMinutes(slots[slotIndex] || slots[0] || "08:00");
  const minutes = start + span * getScheduleSlotIntervalMinutes(slots);
  return minutesToTimeLabel(minutes);
}

function getScheduleSlotIntervalMinutes(slots = timeSlots) {
  if (slots.length < 2) return 30;
  return Math.max(30, slotToMinutes(slots[1]) - slotToMinutes(slots[0]));
}

function splitAppointmentSlot(day, slot, dayKey = iso(selectedDate)) {
  if (guardDailyEdit(dayKey)) return;
  const slots = getScheduleSlotsForDay(day);
  day.appointments ||= {};
  day.appointmentMerges ||= {};
  normalizeAppointmentMerges(day);
  const splitSlot = findAppointmentMergeStartForSlot(day, slot, slots) || slot;
  const startIndex = slots.indexOf(splitSlot);
  if (startIndex < 0) return;
  const rawSpan = Math.max(1, Math.floor(Number(day.appointmentMerges?.[splitSlot] || 1)));
  if (rawSpan <= 1) return;
  captureUndo("시간별 일정 분리");
  const span = getAppointmentSpan(day, splitSlot);
  if (span <= 1) {
    pendingUndoAction = null;
    return;
  }
  const targetEndIndex = Math.min(slots.length, startIndex + span);
  Object.entries({ ...(day.appointmentMerges || {}) }).forEach(([startSlot, startSpan]) => {
    const mergeStartIndex = slots.indexOf(startSlot);
    if (mergeStartIndex < 0) {
      delete day.appointmentMerges[startSlot];
      return;
    }
    const mergeEndIndex = Math.min(slots.length, mergeStartIndex + Math.max(1, Number(startSpan) || 1));
    const intersects = mergeStartIndex < targetEndIndex && mergeEndIndex > startIndex;
    if (intersects) delete day.appointmentMerges[startSlot];
  });
  slots.slice(startIndex, targetEndIndex).forEach((coveredSlot) => {
    day.appointments[coveredSlot] ||= "";
  });
  saveState();
  renderAppointments(day);
  renderSidebar();
  showUndoNotice("시간별 일정을 분리했습니다.");
}

function findAppointmentMergeStartForSlot(day, slot, slots = getScheduleSlotsForDay(day)) {
  if (!day?.appointmentMerges) return "";
  const index = slots.indexOf(slot);
  if (index < 0) return "";
  if (Number(day.appointmentMerges[slot] || 1) > 1) return slot;
  return Object.entries(day.appointmentMerges).find(([startSlot, span]) => {
    const startIndex = slots.indexOf(startSlot);
    const endIndex = startIndex + Math.max(1, Number(span) || 1);
    return startIndex >= 0 && startIndex <= index && index < endIndex;
  })?.[0] || "";
}

function mergeAppointmentSlot(day, slot, dayKey = iso(selectedDate)) {
  if (guardDailyEdit(dayKey)) return;
  const slots = getScheduleSlotsForDay(day);
  day.appointments ||= {};
  day.appointmentMerges ||= {};
  captureUndo("시간별 일정 병합");
  normalizeAppointmentMerges(day);
  const mergeStart = findAppointmentMergeStartForSlot(day, slot, slots) || slot;
  const startIndex = slots.indexOf(mergeStart);
  if (startIndex < 0) {
    pendingUndoAction = null;
    return;
  }
  const span = getAppointmentSpan(day, mergeStart);
  const nextIndex = startIndex + span;
  if (nextIndex >= slots.length) {
    pendingUndoAction = null;
    return;
  }
  const nextSlot = slots[nextIndex];
  const nextSpan = getAppointmentSpan(day, nextSlot);
  const currentText = day.appointments[mergeStart] || "";
  const nextText = day.appointments[nextSlot] || "";
  if (nextText && !currentText) day.appointments[mergeStart] = nextText;
  if (nextText && currentText) day.appointments[mergeStart] = `${currentText} ${nextText}`;
  day.appointments[nextSlot] = "";
  day.appointmentMerges[mergeStart] = span + nextSpan;
  delete day.appointmentMerges[nextSlot];
  saveState();
  renderAppointments(day);
  renderSidebar();
  showUndoNotice("시간별 일정을 병합했습니다.");
}

function mergeAppointmentRange(day, range, dayKey = iso(selectedDate)) {
  if (guardDailyEdit(dayKey)) return;
  const slots = getScheduleSlotsForDay(day);
  if (!slots.length) return;
  day.appointments ||= {};
  day.appointmentMerges ||= {};
  const firstStart = slotToMinutes(slots[0]);
  const lastEnd = slotToMinutes(getAppointmentEndLabel(slots.length - 1, 1, slots));
  const noon = 12 * 60;
  let rangeStart = firstStart;
  let rangeEnd = lastEnd;
  if (range === "am") {
    rangeEnd = Math.min(noon, lastEnd);
  } else if (range === "pm") {
    rangeStart = Math.max(noon, firstStart);
  }
  const selected = slots.filter((slot) => {
    const minutes = slotToMinutes(slot);
    return minutes >= rangeStart && minutes < rangeEnd;
  });
  if (!selected.length) return;
  const rangeLabel = range === "am" ? "오전" : range === "pm" ? "오후" : "종일";
  if (!confirmDelete(`${rangeLabel} 시간대를 한 칸으로 병합할까요?`)) return;
  captureUndo("시간별 일정 빠른 병합");
  normalizeAppointmentMerges(day);
  const startIndex = slots.indexOf(selected[0]);
  const span = selected.length;
  const startSlot = slots[startIndex];
  const rangeEndIndex = startIndex + span;
  const affectedSlots = new Set(selected);
  Object.entries(day.appointmentMerges || {}).forEach(([mergeStartSlot, mergeSpan]) => {
    const mergeStartIndex = slots.indexOf(mergeStartSlot);
    if (mergeStartIndex < 0) return;
    const mergeEndIndex = Math.min(slots.length, mergeStartIndex + Math.max(1, Number(mergeSpan) || 1));
    if (mergeStartIndex < rangeEndIndex && mergeEndIndex > startIndex) {
      slots.slice(mergeStartIndex, mergeEndIndex).forEach((mergeSlot) => affectedSlots.add(mergeSlot));
    }
  });
  const orderedAffectedSlots = slots.filter((slot) => affectedSlots.has(slot));
  const mergedText = orderedAffectedSlots
    .map((slot) => String(day.appointments?.[slot] || "").trim())
    .filter(Boolean)
    .filter((value, index, values) => values.indexOf(value) === index)
    .join(" ");
  orderedAffectedSlots.forEach((slot) => {
    if (slot !== startSlot) day.appointments[slot] = "";
    delete day.appointmentMerges[slot];
  });
  if (mergedText) day.appointments[startSlot] = mergedText;
  else day.appointments[startSlot] ||= "";
  day.appointmentMerges[startSlot] = span;
  saveState();
  renderAppointments(day);
  renderSidebar();
  showUndoNotice("시간별 일정을 병합했습니다.");
}

function renderNotes() {
  state.finance ||= createFinanceState();
  normalizeFinanceState(state.finance);
  const amountToggle = document.getElementById("financeAmountVisibilityToggle");
  if (amountToggle) amountToggle.checked = moneyAmountsVisible();
  if (syncMoneyTaskLinks() && canPersistDerivedState()) saveState({ fastSave: true });
  if (!state.finance.months[selectedFinanceMonth]) selectedFinanceMonth = monthKey(selectedDate);
  sortMoneyRowsByDueDay(state.finance.fixed);
  renderFinanceMonthNav();
  renderFinanceYearRows();
  renderMoneyRows(el("fixedMoneyRows"), state.finance.fixed, { fixed: true });
  document.querySelectorAll("[data-finance-field]").forEach((field) => {
    field.value = state.finance[field.dataset.financeField] || "";
    field.oninput = () => {
      state.finance[field.dataset.financeField] = field.value;
      saveState();
    };
  });
  renderFinanceSummary();
}

function getMemoEntries() {
  return Object.entries(state.days || {})
    .filter(([, day]) => dayMemoHasContent(day))
    .map(([key, day]) => {
      const title = getMemoTitle(day, key);
      const body = [day.memo, day.record, day.wins, day.carry, day.lesson].filter(Boolean).join("\n");
      return {
        key,
        day,
        title,
        body,
        preview: getMemoPreview(day, title),
        isProjectMemo: isProjectMemoText(`${title}\n${body}`),
      };
    })
    .sort((a, b) => b.key.localeCompare(a.key));
}

function isProjectMemoText(text = "") {
  return /\[프로젝트 메모\]|프로젝트명\s*:|소요자금\s*:|수지\/예산\s*:|보고서 메모\s*:/.test(String(text || ""));
}

function dayMemoHasContent(day = {}) {
  return ["memoTitle", "memo", "record", "wins", "carry", "lesson"].some((field) => String(day[field] || "").trim());
}

function getMemoTitle(day = {}, key = "") {
  const manual = String(day.memoTitle || "").trim();
  if (manual) return manual;
  const firstLine = String(day.memo || day.record || day.wins || day.carry || day.lesson || "")
    .split(/\n+/)
    .map((line) => line.trim())
    .find(Boolean);
  if (firstLine) return firstLine.slice(0, 42);
  return `${formatDate(parseDateKey(key))} 메모`;
}

function getMemoPreview(day = {}, title = "") {
  const text = [day.memo, day.record, day.wins, day.carry, day.lesson]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  const heading = title.replace(/\s+/g, " ").trim();
  return (heading && text.startsWith(heading) ? text.slice(heading.length).trim() : text).slice(0, 160);
}

function getMemoMonthLabel(key = "") {
  return formatYearMonth(parseDateKey(key));
}

function parseDateKey(key = iso(selectedDate)) {
  const [year, month, day] = String(key || "").split("-").map(Number);
  if (!year || !month || !day) return new Date(selectedDate);
  return new Date(year, month - 1, day);
}

function isMemoDetailEditingForKey(key) {
  const active = document.activeElement;
  return Boolean(
    key &&
      selectedMemoKey === key &&
      active?.matches?.("[data-memo-detail-field]") &&
      active.closest("#memoDetail")
  );
}

function bindMemoDetailFields(entryKey) {
  if (!entryKey) return;
  const detail = el("memoDetail");
  detail?.querySelectorAll("[data-memo-detail-field]").forEach((field) => {
    const fieldName = field.dataset.memoDetailField;
    if (!fieldName) return;
    const target = ensureDay(entryKey);
    const locked = isDailyEditLocked(entryKey);
    hydrateFieldValueUnlessEditing(field, target[fieldName] || "");
    field.readOnly = locked;
    field.classList.toggle("is-edit-locked", locked);
    field.title = locked ? "48시간이 지난 기록은 보존 모드입니다." : "";
    const persistField = (duration = 2500) => {
      if (isDailyEditLocked(entryKey)) {
        hydrateFieldValueUnlessEditing(field, ensureDay(entryKey)[fieldName] || "");
        return;
      }
      markPlannerTextEditing(duration);
      ensureDay(entryKey)[fieldName] = field.value;
      saveState({ fastSave: true });
    };
    field.onfocus = () => {
      if (!isDailyEditLocked(entryKey)) markPlannerTextEditing(10 * 60 * 1000);
    };
    field.oncompositionstart = () => {
      if (!isDailyEditLocked(entryKey)) markPlannerTextEditing(10 * 60 * 1000);
    };
    field.oncompositionend = () => persistField();
    field.oninput = () => persistField();
    field.onblur = () => persistField(500);
  });
}

function renderMemos() {
  const list = el("memoList");
  const detail = el("memoDetail");
  if (!list || !detail) return;
  const shell = list.closest(".memo-app-shell");
  const wasOpen = shell.classList.contains("is-detail-open");
  if (selectedMemoKey && state.days[selectedMemoKey]) {
    if (!wasOpen) memoListScroll = list.scrollTop;
    shell.classList.add("is-detail-open");
    if (isMemoDetailEditingForKey(selectedMemoKey)) return;
    const key = selectedMemoKey;
    const day = state.days[key];
    const same = wasOpen && detail.dataset.key === key;
    const offset = same ? detail.scrollTop : 0;
    detail.dataset.key = key;
    renderMemoDetail({ key, isProjectMemo: isProjectMemoText(
      [day.memoTitle, day.memo, day.record, day.wins, day.carry, day.lesson].join("\n")
    ) });
    detail.scrollTop = offset;
    if (!same) el("memoBackButton")?.focus({preventScroll:true});
    return;
  }
  selectedMemoKey = "";
  shell.classList.remove("is-detail-open");
  if (wasOpen) detail.replaceChildren();
  const searchInput = el("memoSearchInput");
  if (searchInput && searchInput.value !== memoSearchQuery) searchInput.value = memoSearchQuery;
  if (searchInput) {
    searchInput.oninput = () => {
      memoSearchQuery = searchInput.value;
      list.scrollTop = 0;
      renderMemos();
    };
  }
  let entries = getMemoEntries();
  const terms = getSearchTerms(memoSearchQuery);
  if (terms.length) {
    entries = entries.filter((entry) => matchesSearchText(`${entry.key} ${entry.title} ${entry.body}`, terms));
  }
  if (el("memoListCount")) el("memoListCount").textContent = String(entries.length);
  if (!entries.length) {
    list.innerHTML = `
      <div class="memo-empty">
        <strong>${terms.length ? "검색 결과가 없습니다." : "메모가 없습니다."}</strong>
        <span>${terms.length ? "다른 단어로 검색해 보세요." : "오늘의 메모에 기록하면 날짜별로 모아볼 수 있습니다."}</span>
        <button type="button" class="memo-back-button">${terms.length ? "검색 지우기" : "오늘 메모 작성"}</button>
      </div>
    `;
    list.querySelector("button").onclick = () => {
      if (!terms.length) return openMemoDay(iso(todayInPlanner()));
      memoSearchQuery = "";
      renderMemos();
      searchInput.focus();
    };
  } else {
    let currentMonth = "";
    list.innerHTML = entries.map((entry) => {
      const monthLabel = getMemoMonthLabel(entry.key);
      const monthHeader = monthLabel !== currentMonth ? `<div class="memo-list-group">${escapeHtml(monthLabel)}</div>` : "";
      currentMonth = monthLabel;
      return `
        ${monthHeader}
        <button class="memo-list-item" type="button" data-memo-key="${escapeAttr(entry.key)}" aria-controls="memoDetail">
          <span>${escapeHtml(formatDate(parseDateKey(entry.key)))}</span>
          <strong><span class="memo-list-title-text">${escapeHtml(entry.title)}</span>${entry.isProjectMemo ? `<em class="memo-project-badge">프로젝트</em>` : ""}</strong>
          <small>${escapeHtml(entry.preview)}</small>
        </button>
      `;
    }).join("");
    list.querySelectorAll("[data-memo-key]").forEach((button) => {
      button.onclick = () => {
        selectedMemoKey = button.dataset.memoKey;
        renderMemos();
      };
    });
  }
  if (wasOpen) {
    list.scrollTop = memoListScroll;
    const previous = list.querySelector(`[data-memo-key="${detail.dataset.key}"]`);
    (previous || searchInput)?.focus({preventScroll:true});
  }
}

function renderMemoDetail(entry) {
  const detail = el("memoDetail");
  if (!detail) return;
  if (!entry) {
    detail.innerHTML = `
      <div class="memo-detail-empty">
        <strong>선택된 메모가 없습니다.</strong>
        <button class="mini-action" type="button" data-open-today-memo>오늘 메모 작성</button>
      </div>
    `;
    detail.querySelector("[data-open-today-memo]")?.addEventListener("click", () => openMemoDay(iso(selectedDate)));
    bindMemoDetailActions("");
    return;
  }
  const day = ensureDay(entry.key);
  detail.innerHTML = `
    <div class="memo-detail-date"><span>${escapeHtml(formatDate(parseDateKey(entry.key)))}</span>${entry.isProjectMemo ? `<em class="memo-project-badge">프로젝트</em>` : ""}</div>
    <input class="memo-detail-title" data-memo-detail-field="memoTitle" type="text" value="${escapeAttr(day.memoTitle || "")}" placeholder="${escapeAttr(getMemoTitle(day, entry.key))}" />
    <label class="memo-detail-field">
      <span>메모</span>
      <textarea data-memo-detail-field="memo" rows="10" placeholder="생각, 회의 메모, 후속 조치">${escapeHtml(day.memo || "")}</textarea>
    </label>
    <label class="memo-detail-field">
      <span>Daily Note</span>
      <textarea data-memo-detail-field="record" rows="6" placeholder="오늘의 진행, 결정, 배운 점">${escapeHtml(day.record || "")}</textarea>
    </label>
    <div class="memo-detail-grid">
      <label class="memo-detail-field"><span>완료/성과</span><textarea data-memo-detail-field="wins" rows="4">${escapeHtml(day.wins || "")}</textarea></label>
      <label class="memo-detail-field"><span>내일로 넘길 일</span><textarea data-memo-detail-field="carry" rows="4">${escapeHtml(day.carry || "")}</textarea></label>
      <label class="memo-detail-field"><span>개선할 점</span><textarea data-memo-detail-field="lesson" rows="4">${escapeHtml(day.lesson || "")}</textarea></label>
    </div>
  `;
  bindMemoDetailFields(entry.key);
  bindMemoDetailActions(entry.key);
}

function createProjectMemo() {
  let key = selectedMemoKey || iso(selectedDate);
  if (!key || isDailyEditLocked(key)) key = iso(todayInPlanner());
  selectedMemoKey = key;
  const day = ensureDay(key);
  if (!String(day.memoTitle || "").trim()) day.memoTitle = "프로젝트 메모";
  const template = [
    "[프로젝트 메모]",
    "유형: 현장 공사 / 행사 / 기타",
    "프로젝트명:",
    "개요:",
    "기간:",
    "소요자금:",
    "수지/예산:",
    "체크리스트:",
    "- [ ] ",
    "다음 행동:",
    "보고서 메모:",
  ].join("\n");
  const current = String(day.memo || "").trim();
  day.memo = current ? `${current}\n\n${template}` : template;
  saveState({ fastSave: true });
  renderMemos();
  window.requestAnimationFrame(() => {
    const textarea = document.querySelector(`#memoDetail textarea[data-memo-detail-field="memo"]`);
    textarea?.focus();
    if (textarea) textarea.selectionStart = textarea.selectionEnd = textarea.value.length;
  });
  if (typeof showUndoNotice === "function") showUndoNotice("프로젝트 메모 양식을 추가했습니다.");
}

function bindMemoDetailActions(key = selectedMemoKey) {
  const share = el("memoShareButton");
  if (share) {
    share.disabled = !key;
    share.onclick = () => openMemoShare(key);
  }
  const back = el("memoBackButton");
  if (back) {
    back.onclick = () => {
      selectedMemoKey = "";
      renderMemos();
    };
  }
  const open = el("memoOpenDayButton");
  if (open) {
    open.disabled = !key;
    open.onclick = () => openMemoDay(key);
  }
  const template = el("memoTemplateButton");
  if (template) {
    template.disabled = !key || isDailyEditLocked(key);
    template.onclick = () => createProjectMemo();
    template.title = template.disabled ? "48시간이 지난 기록은 보존 모드입니다." : "현재 메모에 프로젝트 양식을 삽입합니다.";
  }
}

function openMemoShare(key) {
  const dialog = el("memoShareDialog");
  const owner = getAuthSession()?.email;
  if (!owner || !key || key !== selectedMemoKey || isLocked || isPrivacyBlind || dialog.open) return;
  const text = el("memoShareText");
  const status = el("memoShareStatus");
  const extras = el("memoShareExtras");
  const copy = el("memoShareCopy");
  const send = el("memoShareSend");
  // Share only the visible editor's text, never planner context or an account URL.
  const value = name => el("memoDetail").querySelector(`[data-memo-detail-field="${name}"]`)?.value.trim() || "";
  const heading = [value("memoTitle"), formatDate(parseDateKey(key))].filter(Boolean).join("\n");
  text.value = [heading, value("memo")].filter(Boolean).join("\n\n");
  const supported = typeof navigator.share === "function";
  const hint = supported ? "공유창에서 카카오톡 또는 메시지와 받는 사람을 선택하세요."
    : "이 브라우저는 공유창을 지원하지 않습니다. 내용을 복사해 카톡이나 문자에 붙여 넣으세요.";
  const valid = () => dialog.open && !isLocked && !isPrivacyBlind && owner === getAuthSession()?.email && key === selectedMemoKey;
  function update() {
    const empty = !text.value.trim() || text.value.trim() === formatDate(parseDateKey(key));
    send.disabled = empty || !supported;
    copy.disabled = empty;
    status.textContent = empty ? "보낼 내용을 입력하거나 아래 기록을 추가하세요." : hint;
  }
  text.oninput = update;
  extras.replaceChildren();
  for (const [name,label] of [["record","Daily Note"],["wins","완료/성과"],["carry","내일 할 일"],["lesson","개선할 점"]]) {
    if (!value(name)) continue;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "+ " + label;
    button.onclick = () => {
      if (!valid()) return dialog.close();
      text.value = [text.value.trim(), label + "\n" + value(name)].filter(Boolean).join("\n\n");
      text.scrollTop = text.scrollHeight;
      button.remove();
      update();
    };
    extras.append(button);
  }
  copy.onclick = async () => {
    if (!valid()) return dialog.close();
    try {
      await navigator.clipboard.writeText(text.value);
      if (valid()) status.textContent = "복사했습니다. 카톡이나 문자에 붙여 넣으세요.";
    } catch {
      if (!valid()) return;
      text.focus();
      text.select();
      status.textContent = "선택한 내용을 직접 복사하세요.";
    }
  };
  send.onclick = async () => {
    if (!valid()) return dialog.close();
    try {
      await navigator.share({text:text.value});
      if (valid()) dialog.close();
    } catch (error) {
      if (valid()) status.textContent = error?.name === "AbortError" ? "공유를 취소했습니다."
        : "공유창을 열지 못했습니다. 내용을 복사해 붙여 넣으세요.";
    }
  };
  const close = () => dialog.close();
  const onStorage = event => { if (!event.key || event.key === AUTH_SESSION_KEY) close(); };
  el("memoShareClose").onclick = close;
  window.addEventListener("pagehide", close);
  window.addEventListener("storage", onStorage);
  dialog.onclose = () => {
    window.removeEventListener("pagehide", close);
    window.removeEventListener("storage", onStorage);
    text.value = "";
    extras.replaceChildren();
    copy.onclick = send.onclick = text.oninput = null;
  };
  update();
  dialog.showModal();
}

function openMemoDay(key = iso(selectedDate)) {
  selectedDate = parseDateKey(key);
  selectedMemoKey = key;
  showView("day");
  renderAll();
  scrollDayPanel("memo");
}

function getCurrentSheet() {
  state.customSheets ||= createCustomSheetsState();
  normalizeCustomSheetsState(state.customSheets);
  let sheet = state.customSheets.items.find((item) => item.id === selectedSheetId);
  if (!sheet) sheet = state.customSheets.items.find((item) => item.id === state.customSheets.activeId) || state.customSheets.items[0];
  selectedSheetId = sheet.id;
  state.customSheets.activeId = sheet.id;
  selectedSheetCell = clampSheetCellReference(selectedSheetCell, sheet);
  if (selectedSheetHeader?.axis === "column" && selectedSheetHeader.index >= sheet.columns) selectedSheetHeader = null;
  if (selectedSheetHeader?.axis === "row" && selectedSheetHeader.index >= sheet.rows) selectedSheetHeader = null;
  return sheet;
}

function renderSheets() {
  const sheet = getCurrentSheet();
  renderSheetList(sheet);
  const board = el("sheetBoard");
  if (board) {
    board.className = `sheet-board ${sheetDetailOpen && !sheetSlideOpening ? "is-detail-open" : ""}`;
    if (sheetDetailOpen && sheetSlideOpening) {
      window.requestAnimationFrame(() => {
        board.classList.add("is-detail-open");
        sheetSlideOpening = false;
      });
    }
  }
  el("sheetNameInput").value = sheet.name;
  el("deleteSheetButton").disabled = state.customSheets.items.length <= 1;
  el("removeSheetRowButton").disabled = sheet.rows <= SHEET_MIN_ROWS;
  el("removeSheetColumnButton").disabled = sheet.columns <= SHEET_MIN_COLUMNS;
  el("addSheetRowButton").disabled = sheet.rows >= SHEET_MAX_ROWS;
  el("addSheetColumnButton").disabled = sheet.columns >= SHEET_MAX_COLUMNS;
  el("sheetSizeStatus").textContent = `${sheet.rows}행 × ${sheet.columns}열`;
  renderSheetGrid(sheet);
  renderSelectedSheetCellControls(sheet);
}

function renderSheetList(activeSheet) {
  const node = el("sheetList");
  const count = el("sheetListCount");
  if (!node) return;
  if (count) count.textContent = String(state.customSheets.items.length);
  node.innerHTML = "";
  state.customSheets.items.forEach((sheet, index) => {
    const stats = getSheetListStats(sheet);
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.sheetId = sheet.id;
    button.className = `sheet-list-item ${sheet.id === activeSheet.id ? "is-active" : ""}`;
    button.innerHTML = `
      <span class="sheet-list-title">${index + 1}. ${escapeHtml(sheet.name)}</span>
      <span class="sheet-list-meta">
        <b>${sheet.rows}행 × ${sheet.columns}열</b>
        <span>입력 ${stats.filled}칸</span>
        <span>수식 ${stats.formulas}</span>
      </span>
      <small>${escapeHtml(stats.preview || "시트를 열어 필요한 양식을 만드세요")}</small>
    `;
    button.onclick = () => {
      if (sheetSwipeSuppressClick) return;
      selectCustomSheet(sheet.id, { openDetail: true });
    };
    node.appendChild(button);
  });
}

function getSheetListStats(sheet) {
  const entries = Object.entries(sheet.cells || {}).filter(([, value]) => String(value || "").trim());
  const formulas = entries.filter(([, value]) => String(value).trim().startsWith("=")).length;
  const preview = entries
    .slice(0, 4)
    .map(([reference, value]) => `${reference} ${String(value).trim()}`)
    .join(" · ");
  return { filled: entries.length, formulas, preview };
}

function addCustomSheet(template = "blank") {
  const templateNames = {
    blank: "새 시트",
    checklist: "체크리스트",
    finance: "자금 체크표",
    projectAction: "Project Actions",
    meeting: "Meeting Notes",
    goalTracker: "Goal Tracker",
    client: "고객 관리표",
    profitSim: "손익 시뮬레이션",
  };
  const count = state.customSheets.items.length + 1;
  const sheet = createCustomSheet(`${templateNames[template] || "새 시트"} ${count}`, template);
  state.customSheets.items.push(sheet);
  selectCustomSheet(sheet.id, { openDetail: true });
  window.requestAnimationFrame(() => el("sheetNameInput")?.focus());
}

function selectCustomSheet(sheetId, options = {}) {
  if (!state.customSheets.items.some((sheet) => sheet.id === sheetId)) return;
  selectedSheetId = sheetId;
  selectedSheetCell = "A1";
  selectedSheetHeader = null;
  state.customSheets.activeId = sheetId;
  if (options.openDetail) {
    sheetSlideOpening = !sheetDetailOpen;
    sheetDetailOpen = true;
  }
  saveState();
  renderSheets();
}

function closeSheetDetail() {
  const board = el("sheetBoard");
  if (board?.classList.contains("is-detail-open")) {
    board.classList.remove("is-detail-open");
    window.setTimeout(() => {
      sheetDetailOpen = false;
      renderSheets();
    }, 320);
    return;
  }
  sheetDetailOpen = false;
  renderSheets();
}

function setupSheetPageSwipe() {
  const listPage = document.querySelector(".sheet-list-panel");
  const detailPage = document.querySelector(".sheet-detail-panel");
  const bind = (node, page) => {
    if (!node || node.dataset.sheetSwipeReady) return;
    node.dataset.sheetSwipeReady = "true";
    let startX = 0;
    let startY = 0;
    let lastSwipeAt = 0;
    const markStart = (x, y) => {
      startX = x;
      startY = y;
    };
    const finishSwipe = (x, y) => {
      const dx = x - startX;
      const dy = y - startY;
      if (Math.abs(dx) < 58 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      const now = Date.now();
      if (now - lastSwipeAt < 280) return;
      lastSwipeAt = now;
      if (page === "list" && dx < 0 && state.customSheets.items.length) {
        sheetSlideOpening = !sheetDetailOpen;
        sheetDetailOpen = true;
        sheetSwipeSuppressClick = true;
        renderSheets();
        window.setTimeout(() => {
          sheetSwipeSuppressClick = false;
        }, 260);
      }
      if (page === "detail" && dx > 0) {
        closeSheetDetail();
      }
    };
    node.addEventListener("pointerdown", (event) => {
      markStart(event.clientX, event.clientY);
    }, { passive: true });
    node.addEventListener("pointerup", (event) => finishSwipe(event.clientX, event.clientY), { passive: true });
    node.addEventListener("touchstart", (event) => {
      const touch = event.touches?.[0];
      if (touch) markStart(touch.clientX, touch.clientY);
    }, { passive: true });
    node.addEventListener("touchend", (event) => {
      const touch = event.changedTouches?.[0];
      if (touch) finishSwipe(touch.clientX, touch.clientY);
    }, { passive: true });
  };
  bind(listPage, "list");
  bind(detailPage, "detail");
}

function renameCurrentSheet(value) {
  const sheet = getCurrentSheet();
  sheet.name = String(value || "").slice(0, 40) || "이름 없는 시트";
  renderSheetList(sheet);
  saveState();
}

function duplicateCurrentSheet() {
  const source = getCurrentSheet();
  const copy = JSON.parse(JSON.stringify(source));
  copy.id = `sheet-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  copy.name = `${source.name} 복사본`.slice(0, 40);
  state.customSheets.items.push(copy);
  selectCustomSheet(copy.id);
}

function deleteCurrentSheet() {
  if (state.customSheets.items.length <= 1) return;
  const sheet = getCurrentSheet();
  if (!confirmDelete(`'${sheet.name}' 시트를 삭제할까요? 이 시트의 모든 셀 내용이 사라집니다.`)) return;
  captureUndo("시트 삭제");
  const index = state.customSheets.items.findIndex((item) => item.id === sheet.id);
  state.customSheets.items.splice(index, 1);
  const next = state.customSheets.items[Math.max(0, index - 1)] || state.customSheets.items[0];
  selectedSheetId = next.id;
  selectedSheetCell = "A1";
  state.customSheets.activeId = next.id;
  saveState();
  renderSheets();
  showUndoNotice("시트를 삭제했습니다.");
}

function getSheetRowValues(sheet, row) {
  return Array.from({ length: sheet.columns }, (_, column) => {
    const reference = `${sheetColumnLabel(column)}${row + 1}`;
    return String(sheet.cells?.[reference] ?? "").trim();
  });
}

function buildSheetTaskCandidate(sheet) {
  const selected = parseSheetCellReference(selectedSheetCell);
  const orderedRows = [
    ...(selected ? [selected.row] : []),
    ...Array.from({ length: sheet.rows }, (_, row) => row),
  ].filter((row, index, rows) => row >= 0 && row < sheet.rows && rows.indexOf(row) === index);
  for (const row of orderedRows) {
    const values = getSheetRowValues(sheet, row).filter((value) => value && !/^(TRUE|FALSE)$/i.test(value));
    if (!values.length) continue;
    const text = values.slice(0, 4).join(" · ").slice(0, 80);
    if (text) return text;
  }
  return "";
}

function createTaskFromCurrentSheet() {
  const sheet = getCurrentSheet();
  if (sheetHot?.getData) syncSheetFromHotData(sheet, sheetHot.getData());
  const text = buildSheetTaskCandidate(sheet);
  if (!text) {
    showUndoNotice("오늘 업무로 만들 시트 내용이 없습니다.");
    return;
  }
  addSuggestedTask(`시트: ${text}`);
  showUndoNotice("시트 내용을 오늘 우선업무로 보냈습니다.");
}

function summarizeCurrentSheet() {
  const sheet = getCurrentSheet();
  if (sheetHot?.getData) syncSheetFromHotData(sheet, sheetHot.getData());
  const entries = Object.entries(sheet.cells || {}).filter(([, value]) => String(value || "").trim());
  const formulas = entries.filter(([, value]) => String(value).trim().startsWith("=")).length;
  const firstRows = Array.from({ length: Math.min(sheet.rows, 4) }, (_, row) => getSheetRowValues(sheet, row).filter(Boolean).join(" / ")).filter(Boolean);
  const summary = entries.length
    ? `${sheet.name}: 입력 ${entries.length}칸, 수식 ${formulas}개. ${firstRows.slice(0, 2).join(" · ").slice(0, 90)}`
    : `${sheet.name}: 아직 입력된 셀이 없습니다.`;
  showUndoNotice(summary);
}

function resizeCurrentSheet(axis, delta) {
  const sheet = getCurrentSheet();
  if (delta < 0) {
    const label = axis === "row" ? "마지막 행" : "마지막 열";
    if (!confirmDelete(`${label}을 삭제할까요? 해당 영역의 셀 내용도 함께 삭제될 수 있습니다.`)) return;
  }
  if (axis === "row") sheet.rows = Math.max(SHEET_MIN_ROWS, Math.min(SHEET_MAX_ROWS, sheet.rows + delta));
  if (axis === "column") sheet.columns = Math.max(SHEET_MIN_COLUMNS, Math.min(SHEET_MAX_COLUMNS, sheet.columns + delta));
  sheet.columnWidths = normalizeSheetSizes(sheet.columnWidths, sheet.columns, SHEET_DEFAULT_COLUMN_WIDTH, SHEET_MIN_COLUMN_WIDTH, SHEET_MAX_COLUMN_WIDTH);
  sheet.rowHeights = normalizeSheetSizes(sheet.rowHeights, sheet.rows, SHEET_DEFAULT_ROW_HEIGHT, SHEET_MIN_ROW_HEIGHT, SHEET_MAX_ROW_HEIGHT);
  pruneSheetOutsideBounds(sheet);
  selectedSheetCell = clampSheetCellReference(selectedSheetCell, sheet);
  if (selectedSheetHeader?.axis === "column" && selectedSheetHeader.index >= sheet.columns) selectedSheetHeader = null;
  if (selectedSheetHeader?.axis === "row" && selectedSheetHeader.index >= sheet.rows) selectedSheetHeader = null;
  saveState();
  renderSheets();
}

function pruneSheetOutsideBounds(sheet) {
  [...Object.keys(sheet.cells), ...Object.keys(sheet.formats)].forEach((reference) => {
    const position = parseSheetCellReference(reference);
    if (!position || position.row >= sheet.rows || position.column >= sheet.columns) {
      delete sheet.cells[reference];
      delete sheet.formats[reference];
    }
  });
}

function isSheetsViewActive() {
  return document.querySelector(".view.active")?.id === "view-sheets";
}

function loadHandsontableSheetEngine() {
  if (window.Handsontable) return Promise.resolve(window.Handsontable);
  if (handsontableLoadPromise) return handsontableLoadPromise;
  handsontableLoadPromise = new Promise((resolve, reject) => {
    if (!document.querySelector('link[data-lazy-handsontable="true"]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = HANDSONTABLE_CSS_URL;
      link.dataset.lazyHandsontable = "true";
      document.head.appendChild(link);
    }
    const script = document.createElement("script");
    script.src = HANDSONTABLE_JS_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.Handsontable) resolve(window.Handsontable);
      else reject(new Error("Handsontable unavailable"));
    };
    script.onerror = () => reject(new Error("Handsontable load failed"));
    document.head.appendChild(script);
  }).catch((error) => {
    handsontableLoadPromise = null;
    console.warn("Sheet engine lazy load skipped:", error?.message || error);
    throw error;
  });
  return handsontableLoadPromise;
}

function requestHandsontableSheetEngine(sheetId = "") {
  if (!isSheetsViewActive() || window.Handsontable || handsontableLoadPromise) return;
  loadHandsontableSheetEngine()
    .then(() => {
      if (sheetId && selectedSheetId !== sheetId) return;
      if (isSheetsViewActive()) renderSheets();
    })
    .catch(() => {});
}

function canUseHandsontableSheet() {
  return Boolean(window.Handsontable && el("handsontableSheetGrid"));
}

function sheetToHotData(sheet) {
  return Array.from({ length: sheet.rows }, (_, row) =>
    Array.from({ length: sheet.columns }, (_, column) => {
      const reference = `${sheetColumnLabel(column)}${row + 1}`;
      return String(sheet.cells?.[reference] ?? "");
    }),
  );
}

function syncHotChangeToSheet(sheet, changes) {
  if (!Array.isArray(changes)) return;
  changes.forEach(([row, column, oldValue, newValue]) => {
    if (!Number.isInteger(row) || !Number.isInteger(column) || row < 0 || column < 0) return;
    if (String(oldValue ?? "") === String(newValue ?? "")) return;
    const reference = `${sheetColumnLabel(column)}${row + 1}`;
    const value = String(newValue ?? "");
    if (value.trim()) sheet.cells[reference] = value;
    else delete sheet.cells[reference];
  });
}

function syncSheetFromHotData(sheet, data) {
  const nextCells = {};
  (data || []).forEach((rowValues, row) => {
    (rowValues || []).forEach((value, column) => {
      const text = String(value ?? "");
      if (text.trim()) nextCells[`${sheetColumnLabel(column)}${row + 1}`] = text;
    });
  });
  sheet.cells = nextCells;
  pruneSheetOutsideBounds(sheet);
}

function getHotCellMeta(sheet, row, column) {
  const reference = `${sheetColumnLabel(column)}${row + 1}`;
  const format = getSheetCellFormat(sheet, reference);
  const classNames = [
    "sheet-hot-cell",
    row < (sheet.titleRows || 0) ? "is-title-row" : "",
    column < (sheet.titleColumns || 0) ? "is-title-column" : "",
    `fill-${format.fill}`,
    `align-${format.align}`,
    format.bold ? "is-bold" : "",
  ].filter(Boolean);
  const meta = { className: classNames.join(" ") };
  if (format.type === "checkbox") {
    meta.type = "checkbox";
    meta.checkedTemplate = "TRUE";
    meta.uncheckedTemplate = "";
  }
  if (format.align) meta.className += ` ht${format.align[0].toUpperCase()}${format.align.slice(1)}`;
  return meta;
}

function renderHandsontableSheetGrid(sheet) {
  if (!canUseHandsontableSheet()) return false;
  const hotContainer = el("handsontableSheetGrid");
  const fallbackTable = el("customSheetGrid");
  hotContainer.hidden = false;
  if (fallbackTable) fallbackTable.hidden = true;
  const data = sheetToHotData(sheet);
  const settings = {
    data,
    rowHeaders: true,
    colHeaders: Array.from({ length: sheet.columns }, (_, column) => sheetColumnLabel(column)),
    width: "100%",
    height: "100%",
    stretchH: "none",
    manualColumnResize: sheet.columnWidths,
    manualRowResize: sheet.rowHeights,
    colWidths: sheet.columnWidths,
    rowHeights: sheet.rowHeights,
    fixedRowsTop: sheet.titleRows || 0,
    fixedColumnsStart: sheet.titleColumns || 0,
    selectionMode: "multiple",
    copyPaste: true,
    fillHandle: true,
    autoWrapRow: true,
    autoWrapCol: true,
    contextMenu: ["row_above", "row_below", "col_left", "col_right", "remove_row", "remove_col", "undo", "redo"],
    licenseKey: HANDSONTABLE_LICENSE_KEY,
    cells(row, column) {
      return getHotCellMeta(sheet, row, column);
    },
    afterChange(changes, source) {
      if (sheetHotRenderLock || source === "loadData") return;
      syncHotChangeToSheet(sheet, changes);
      saveState({ fastSave: true });
      renderSheetList(sheet);
      renderSelectedSheetCellControls(sheet);
    },
    afterSelection(row, column) {
      if (!Number.isInteger(row) || !Number.isInteger(column) || row < 0 || column < 0) return;
      selectedSheetHeader = null;
      selectedSheetCell = `${sheetColumnLabel(column)}${row + 1}`;
      renderSelectedSheetCellControls(sheet);
    },
    beforeCreateRow(index, amount) {
      if (sheet.rows + Number(amount || 0) > SHEET_MAX_ROWS) {
        showUndoNotice(`시트는 최대 ${SHEET_MAX_ROWS}행까지 사용할 수 있습니다.`);
        return false;
      }
      return true;
    },
    beforeCreateCol(index, amount) {
      if (sheet.columns + Number(amount || 0) > SHEET_MAX_COLUMNS) {
        showUndoNotice(`시트는 최대 ${SHEET_MAX_COLUMNS}열까지 사용할 수 있습니다.`);
        return false;
      }
      return true;
    },
    afterColumnResize(newSize, column, isDoubleClick) {
      if (!Number.isInteger(column)) return;
      setSheetColumnWidth(sheet, column, newSize);
      saveState({ fastSave: true });
      if (isDoubleClick) renderSheetList(sheet);
    },
    afterRowResize(newSize, row, isDoubleClick) {
      if (!Number.isInteger(row)) return;
      setSheetRowHeight(sheet, row, newSize);
      saveState({ fastSave: true });
      if (isDoubleClick) renderSheetList(sheet);
    },
    afterCreateRow(index, amount) {
      sheet.rows = Math.min(SHEET_MAX_ROWS, sheetHot?.countRows?.() || sheet.rows + Number(amount || 0));
      sheet.rowHeights = normalizeSheetSizes(sheet.rowHeights, sheet.rows, SHEET_DEFAULT_ROW_HEIGHT, SHEET_MIN_ROW_HEIGHT, SHEET_MAX_ROW_HEIGHT);
      syncSheetFromHotData(sheet, sheetHot?.getData?.() || []);
      saveState({ fastSave: true });
      renderSheets();
    },
    afterCreateCol(index, amount) {
      sheet.columns = Math.min(SHEET_MAX_COLUMNS, sheetHot?.countCols?.() || sheet.columns + Number(amount || 0));
      sheet.columnWidths = normalizeSheetSizes(sheet.columnWidths, sheet.columns, SHEET_DEFAULT_COLUMN_WIDTH, SHEET_MIN_COLUMN_WIDTH, SHEET_MAX_COLUMN_WIDTH);
      syncSheetFromHotData(sheet, sheetHot?.getData?.() || []);
      saveState({ fastSave: true });
      renderSheets();
    },
    beforeRemoveRow(index, amount) {
      return confirmDelete(`${amount || 1}개 행을 삭제할까요? 해당 행의 셀 내용도 사라집니다.`);
    },
    beforeRemoveCol(index, amount) {
      return confirmDelete(`${amount || 1}개 열을 삭제할까요? 해당 열의 셀 내용도 사라집니다.`);
    },
    afterRemoveRow(index, amount) {
      sheet.rows = Math.max(SHEET_MIN_ROWS, sheetHot?.countRows?.() || sheet.rows - Number(amount || 1));
      sheet.rowHeights = normalizeSheetSizes(sheet.rowHeights, sheet.rows, SHEET_DEFAULT_ROW_HEIGHT, SHEET_MIN_ROW_HEIGHT, SHEET_MAX_ROW_HEIGHT);
      syncSheetFromHotData(sheet, sheetHot?.getData?.() || []);
      saveState({ fastSave: true });
      renderSheets();
    },
    afterRemoveCol(index, amount) {
      sheet.columns = Math.max(SHEET_MIN_COLUMNS, sheetHot?.countCols?.() || sheet.columns - Number(amount || 1));
      sheet.columnWidths = normalizeSheetSizes(sheet.columnWidths, sheet.columns, SHEET_DEFAULT_COLUMN_WIDTH, SHEET_MIN_COLUMN_WIDTH, SHEET_MAX_COLUMN_WIDTH);
      syncSheetFromHotData(sheet, sheetHot?.getData?.() || []);
      saveState({ fastSave: true });
      renderSheets();
    },
  };
  sheetHotRenderLock = true;
  if (sheetHot && sheetHotId === sheet.id) {
    sheetHot.updateSettings(settings, false);
    sheetHot.loadData(data);
  } else {
    if (sheetHot) sheetHot.destroy();
    hotContainer.innerHTML = "";
    sheetHot = new Handsontable(hotContainer, settings);
    sheetHotId = sheet.id;
  }
  sheetHotRenderLock = false;
  return true;
}

function removeSheetRowsFromState(sheet, start, amount = 1) {
  const end = start + amount;
  const nextCells = {};
  const nextFormats = {};
  Object.entries(sheet.cells || {}).forEach(([reference, value]) => {
    const pos = parseSheetCellReference(reference);
    if (!pos) return;
    if (pos.row >= start && pos.row < end) return;
    const nextRow = pos.row > start ? pos.row - amount : pos.row;
    if (nextRow < 0 || nextRow >= sheet.rows) return;
    nextCells[`${sheetColumnLabel(pos.column)}${nextRow + 1}`] = value;
  });
  Object.entries(sheet.formats || {}).forEach(([reference, value]) => {
    const pos = parseSheetCellReference(reference);
    if (!pos) return;
    if (pos.row >= start && pos.row < end) return;
    const nextRow = pos.row > start ? pos.row - amount : pos.row;
    if (nextRow < 0 || nextRow >= sheet.rows) return;
    nextFormats[`${sheetColumnLabel(pos.column)}${nextRow + 1}`] = value;
  });
  sheet.rows = Math.max(SHEET_MIN_ROWS, sheet.rows - amount);
  sheet.cells = nextCells;
  sheet.formats = nextFormats;
  sheet.rowHeights = normalizeSheetSizes(sheet.rowHeights.filter((_, index) => index < start || index >= end), sheet.rows, SHEET_DEFAULT_ROW_HEIGHT, SHEET_MIN_ROW_HEIGHT, SHEET_MAX_ROW_HEIGHT);
}

function removeSheetColumnsFromState(sheet, start, amount = 1) {
  const end = start + amount;
  const nextCells = {};
  const nextFormats = {};
  Object.entries(sheet.cells || {}).forEach(([reference, value]) => {
    const pos = parseSheetCellReference(reference);
    if (!pos) return;
    if (pos.column >= start && pos.column < end) return;
    const nextColumn = pos.column > start ? pos.column - amount : pos.column;
    if (nextColumn < 0 || nextColumn >= sheet.columns) return;
    nextCells[`${sheetColumnLabel(nextColumn)}${pos.row + 1}`] = value;
  });
  Object.entries(sheet.formats || {}).forEach(([reference, value]) => {
    const pos = parseSheetCellReference(reference);
    if (!pos) return;
    if (pos.column >= start && pos.column < end) return;
    const nextColumn = pos.column > start ? pos.column - amount : pos.column;
    if (nextColumn < 0 || nextColumn >= sheet.columns) return;
    nextFormats[`${sheetColumnLabel(nextColumn)}${pos.row + 1}`] = value;
  });
  sheet.columns = Math.max(SHEET_MIN_COLUMNS, sheet.columns - amount);
  sheet.cells = nextCells;
  sheet.formats = nextFormats;
  sheet.columnWidths = normalizeSheetSizes(sheet.columnWidths.filter((_, index) => index < start || index >= end), sheet.columns, SHEET_DEFAULT_COLUMN_WIDTH, SHEET_MIN_COLUMN_WIDTH, SHEET_MAX_COLUMN_WIDTH);
}

function renderSheetGrid(sheet) {
  if (renderHandsontableSheetGrid(sheet)) return;
  requestHandsontableSheetEngine(sheet?.id || "");
  const table = el("customSheetGrid");
  const hotContainer = el("handsontableSheetGrid");
  if (hotContainer) hotContainer.hidden = true;
  if (table) table.hidden = false;
  table.className = [
    "custom-sheet-grid",
    sheet.titleRows ? "has-title-row" : "",
    sheet.titleColumns ? "has-title-column" : "",
  ].filter(Boolean).join(" ");
  const colgroup = `
    <col class="sheet-row-header-col" style="width: var(--sheet-row-header-width, 42px)" />
    ${Array.from({ length: sheet.columns }, (_, column) => `<col data-sheet-col-index="${column}" style="width: ${getSheetColumnWidth(sheet, column)}px" />`).join("")}
  `;
  const header = Array.from(
    { length: sheet.columns },
    (_, column) => `
      <th scope="col" data-sheet-column="${column}" class="${selectedSheetHeader?.axis === "column" && selectedSheetHeader.index === column ? "is-header-selected" : ""}">
        <span>${sheetColumnLabel(column)}</span>
        <button class="sheet-column-resize" type="button" aria-label="${sheetColumnLabel(column)} 열 폭 조절"></button>
      </th>
    `,
  ).join("");
  const body = Array.from({ length: sheet.rows }, (_, row) => {
    const cells = Array.from({ length: sheet.columns }, (_, column) => renderSheetCellMarkup(sheet, row, column)).join("");
    return `
      <tr data-sheet-row-index="${row}" style="height: ${getSheetRowHeight(sheet, row)}px">
        <th class="sheet-row-number ${selectedSheetHeader?.axis === "row" && selectedSheetHeader.index === row ? "is-header-selected" : ""}" scope="row" data-sheet-row="${row}">
          <span>${row + 1}</span>
          <button class="sheet-row-resize" type="button" aria-label="${row + 1}행 높이 조절"></button>
        </th>
        ${cells}
      </tr>
    `;
  }).join("");
  table.innerHTML = `
    <colgroup>${colgroup}</colgroup>
    <thead>
      <tr>
        <th class="sheet-corner" aria-label="전체 시트">
          <button class="sheet-all-resize" type="button" aria-label="전체 셀 폭과 높이 조절"></button>
        </th>
        ${header}
      </tr>
    </thead>
    <tbody>${body}</tbody>
  `;
  table.querySelectorAll("[data-sheet-cell]").forEach((cell) => bindSheetCell(cell, sheet));
  bindSheetResizeHandles(table, sheet);
}

function renderSheetCellMarkup(sheet, row, column) {
  const reference = `${sheetColumnLabel(column)}${row + 1}`;
  const raw = String(sheet.cells[reference] ?? "");
  const format = getSheetCellFormat(sheet, reference);
  const classes = [
    "sheet-cell",
    row < (sheet.titleRows || 0) ? "is-title-row" : "",
    column < (sheet.titleColumns || 0) ? "is-title-column" : "",
    `fill-${format.fill}`,
    `align-${format.align}`,
    format.bold ? "is-bold" : "",
    selectedSheetCell === reference ? "is-selected" : "",
  ].filter(Boolean).join(" ");
  if (format.type === "checkbox") {
    const checked = raw === "TRUE" || raw === "1";
    return `<td class="${classes}" data-sheet-cell="${reference}"><input class="sheet-cell-checkbox" type="checkbox" aria-label="${reference}" ${checked ? "checked" : ""} /></td>`;
  }
  const display = formatSheetCellDisplay(sheet, reference);
  return `<td class="${classes}" data-sheet-cell="${reference}"><input class="sheet-cell-input" type="text" aria-label="${reference}" value="${escapeAttr(display)}" title="${escapeAttr(raw.startsWith("=") ? raw : "")}" /></td>`;
}

function getSheetColumnWidth(sheet, column) {
  return clampNumber(sheet.columnWidths?.[column], SHEET_MIN_COLUMN_WIDTH, SHEET_MAX_COLUMN_WIDTH, SHEET_DEFAULT_COLUMN_WIDTH);
}

function getSheetRowHeight(sheet, row) {
  return clampNumber(sheet.rowHeights?.[row], SHEET_MIN_ROW_HEIGHT, SHEET_MAX_ROW_HEIGHT, SHEET_DEFAULT_ROW_HEIGHT);
}

function setSheetColumnWidth(sheet, column, width) {
  sheet.columnWidths = normalizeSheetSizes(sheet.columnWidths, sheet.columns, SHEET_DEFAULT_COLUMN_WIDTH, SHEET_MIN_COLUMN_WIDTH, SHEET_MAX_COLUMN_WIDTH);
  sheet.columnWidths[column] = clampNumber(width, SHEET_MIN_COLUMN_WIDTH, SHEET_MAX_COLUMN_WIDTH, SHEET_DEFAULT_COLUMN_WIDTH);
}

function setSheetRowHeight(sheet, row, height) {
  sheet.rowHeights = normalizeSheetSizes(sheet.rowHeights, sheet.rows, SHEET_DEFAULT_ROW_HEIGHT, SHEET_MIN_ROW_HEIGHT, SHEET_MAX_ROW_HEIGHT);
  sheet.rowHeights[row] = clampNumber(height, SHEET_MIN_ROW_HEIGHT, SHEET_MAX_ROW_HEIGHT, SHEET_DEFAULT_ROW_HEIGHT);
}

function bindSheetResizeHandles(table, sheet) {
  table.querySelector(".sheet-all-resize")?.addEventListener("pointerdown", (event) => startSheetAllResize(event, table, sheet));
  table.querySelector(".sheet-all-resize")?.addEventListener("dblclick", (event) => {
    event.preventDefault();
    event.stopPropagation();
    autoFitAllSheetCells(sheet);
  });
  table.querySelectorAll(".sheet-column-resize").forEach((handle) => {
    const column = Number(handle.closest("[data-sheet-column]")?.dataset.sheetColumn);
    handle.addEventListener("pointerdown", (event) => startSheetColumnResize(event, table, sheet, column));
    handle.addEventListener("dblclick", (event) => {
      event.preventDefault();
      event.stopPropagation();
      autoFitSheetColumn(sheet, column);
    });
  });
  table.querySelectorAll(".sheet-row-resize").forEach((handle) => {
    const row = Number(handle.closest("[data-sheet-row]")?.dataset.sheetRow);
    handle.addEventListener("pointerdown", (event) => startSheetRowResize(event, table, sheet, row));
    handle.addEventListener("dblclick", (event) => {
      event.preventDefault();
      event.stopPropagation();
      autoFitSheetRow(sheet, row);
    });
  });
  table.querySelectorAll("[data-sheet-column]").forEach((header) => {
    header.addEventListener("pointerdown", (event) => {
      if (event.target.closest(".sheet-column-resize")) return;
      const column = Number(header.dataset.sheetColumn);
      if (!Number.isInteger(column)) return;
      if (!isNearSheetHeaderEdge(event, header, "column")) return;
      sheetHeaderResizeSuppressClick = true;
      startSheetColumnResize(event, table, sheet, column);
    });
    header.addEventListener("dblclick", (event) => {
      const column = Number(header.dataset.sheetColumn);
      if (!Number.isInteger(column) || !isNearSheetHeaderEdge(event, header, "column")) return;
      event.preventDefault();
      autoFitSheetColumn(sheet, column);
    });
    header.onclick = () => {
      if (sheetHeaderResizeSuppressClick) {
        sheetHeaderResizeSuppressClick = false;
        return;
      }
      const column = Number(header.dataset.sheetColumn);
      if (!Number.isInteger(column)) return;
      selectSheetHeader("column", column);
    };
  });
  table.querySelectorAll("[data-sheet-row]").forEach((header) => {
    header.addEventListener("pointerdown", (event) => {
      if (event.target.closest(".sheet-row-resize")) return;
      const row = Number(header.dataset.sheetRow);
      if (!Number.isInteger(row)) return;
      if (!isNearSheetHeaderEdge(event, header, "row")) return;
      sheetHeaderResizeSuppressClick = true;
      startSheetRowResize(event, table, sheet, row);
    });
    header.addEventListener("dblclick", (event) => {
      const row = Number(header.dataset.sheetRow);
      if (!Number.isInteger(row) || !isNearSheetHeaderEdge(event, header, "row")) return;
      event.preventDefault();
      autoFitSheetRow(sheet, row);
    });
    header.onclick = () => {
      if (sheetHeaderResizeSuppressClick) {
        sheetHeaderResizeSuppressClick = false;
        return;
      }
      const row = Number(header.dataset.sheetRow);
      if (!Number.isInteger(row)) return;
      selectSheetHeader("row", row);
    };
  });
}

function isNearSheetHeaderEdge(event, header, axis) {
  const rect = header.getBoundingClientRect();
  const edgeSize = window.matchMedia("(pointer: coarse)").matches ? 18 : 10;
  if (axis === "column") return rect.right - event.clientX <= edgeSize;
  return rect.bottom - event.clientY <= edgeSize;
}

function startSheetColumnResize(event, table, sheet, column) {
  if (!Number.isInteger(column)) return;
  event.preventDefault();
  event.stopPropagation();
  document.body.classList.add("is-resizing-sheet-column");
  selectSheetHeader("column", column);
  const startX = event.clientX;
  const startWidth = getSheetColumnWidth(sheet, column);
  const col = table.querySelector(`col[data-sheet-col-index="${column}"]`);
  const move = (moveEvent) => {
    const width = Math.max(SHEET_MIN_COLUMN_WIDTH, Math.min(SHEET_MAX_COLUMN_WIDTH, startWidth + moveEvent.clientX - startX));
    setSheetColumnWidth(sheet, column, width);
    if (col) col.style.width = `${sheet.columnWidths[column]}px`;
  };
  const stop = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", stop);
    document.body.classList.remove("is-resizing-sheet-column");
    saveState({ fastSave: true });
    renderSheetList(sheet);
    window.setTimeout(() => {
      sheetHeaderResizeSuppressClick = false;
    }, 80);
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", stop, { once: true });
}

function startSheetRowResize(event, table, sheet, row) {
  if (!Number.isInteger(row)) return;
  event.preventDefault();
  event.stopPropagation();
  document.body.classList.add("is-resizing-sheet-row");
  selectSheetHeader("row", row);
  const startY = event.clientY;
  const startHeight = getSheetRowHeight(sheet, row);
  const tr = table.querySelector(`tr[data-sheet-row-index="${row}"]`);
  const move = (moveEvent) => {
    const height = Math.max(SHEET_MIN_ROW_HEIGHT, Math.min(SHEET_MAX_ROW_HEIGHT, startHeight + moveEvent.clientY - startY));
    setSheetRowHeight(sheet, row, height);
    if (tr) tr.style.height = `${sheet.rowHeights[row]}px`;
  };
  const stop = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", stop);
    document.body.classList.remove("is-resizing-sheet-row");
    saveState({ fastSave: true });
    renderSheetList(sheet);
    window.setTimeout(() => {
      sheetHeaderResizeSuppressClick = false;
    }, 80);
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", stop, { once: true });
}

function startSheetAllResize(event, table, sheet) {
  event.preventDefault();
  event.stopPropagation();
  document.body.classList.add("is-resizing-sheet-all");
  selectSheetCell("A1");
  const startX = event.clientX;
  const startY = event.clientY;
  const startWidth = getSheetColumnWidth(sheet, 0);
  const startHeight = getSheetRowHeight(sheet, 0);
  const move = (moveEvent) => {
    const width = Math.max(SHEET_MIN_COLUMN_WIDTH, Math.min(SHEET_MAX_COLUMN_WIDTH, startWidth + moveEvent.clientX - startX));
    const height = Math.max(SHEET_MIN_ROW_HEIGHT, Math.min(SHEET_MAX_ROW_HEIGHT, startHeight + moveEvent.clientY - startY));
    sheet.columnWidths = Array.from({ length: sheet.columns }, () => width);
    sheet.rowHeights = Array.from({ length: sheet.rows }, () => height);
    table.querySelectorAll("col[data-sheet-col-index]").forEach((col) => {
      col.style.width = `${width}px`;
    });
    table.querySelectorAll("tr[data-sheet-row-index]").forEach((row) => {
      row.style.height = `${height}px`;
    });
  };
  const stop = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", stop);
    document.body.classList.remove("is-resizing-sheet-all");
    saveState({ fastSave: true });
    renderSheetGrid(sheet);
    renderSelectedSheetCellControls(sheet);
    renderSheetList(sheet);
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", stop, { once: true });
}

function bindSheetCell(cell, sheet) {
  const reference = cell.dataset.sheetCell;
  const input = cell.querySelector("input");
  cell.onclick = () => selectSheetCell(reference);
  if (input.type === "checkbox") {
    input.onfocus = () => selectSheetCell(reference);
    input.onchange = () => {
      sheet.cells[reference] = input.checked ? "TRUE" : "";
      saveState();
      renderSelectedSheetCellControls(sheet);
    };
    return;
  }
  input.onfocus = () => {
    selectSheetCell(reference);
    input.value = String(sheet.cells[reference] ?? "");
    input.select();
  };
  input.oninput = () => {
    sheet.cells[reference] = input.value;
    el("sheetFormulaInput").value = input.value;
    saveState();
  };
  input.onblur = () => renderSheetGrid(sheet);
  input.onkeydown = (event) => {
    const moves = {
      Enter: [1, 0],
      Tab: [0, event.shiftKey ? -1 : 1],
      ArrowDown: [1, 0],
      ArrowUp: [-1, 0],
      ArrowRight: [0, 1],
      ArrowLeft: [0, -1],
    };
    if (!moves[event.key]) return;
    event.preventDefault();
    sheet.cells[reference] = input.value;
    saveState();
    moveSheetSelection(moves[event.key][0], moves[event.key][1], sheet);
  };
}

function selectSheetCell(reference, options = {}) {
  const sheet = getCurrentSheet();
  if (!options.keepHeader) selectedSheetHeader = null;
  selectedSheetCell = clampSheetCellReference(reference, sheet);
  const position = parseSheetCellReference(selectedSheetCell);
  if (sheetHot && position) {
    sheetHot.selectCell(position.row, position.column);
    renderSelectedSheetCellControls(sheet);
    return;
  }
  el("customSheetGrid").querySelectorAll("[data-sheet-cell]").forEach((cell) => {
    cell.classList.toggle("is-selected", cell.dataset.sheetCell === selectedSheetCell);
  });
  updateSheetHeaderSelection();
  renderSelectedSheetCellControls(sheet);
}

function selectSheetHeader(axis, index) {
  const sheet = getCurrentSheet();
  const current = parseSheetCellReference(selectedSheetCell) || { row: 0, column: 0 };
  selectedSheetHeader = { axis, index };
  if (axis === "column") {
    selectedSheetCell = clampSheetCellReference(`${sheetColumnLabel(index)}${current.row + 1}`, sheet);
  } else {
    selectedSheetCell = clampSheetCellReference(`${sheetColumnLabel(current.column)}${index + 1}`, sheet);
  }
  el("customSheetGrid").querySelectorAll("[data-sheet-cell]").forEach((cell) => {
    cell.classList.toggle("is-selected", cell.dataset.sheetCell === selectedSheetCell);
  });
  updateSheetHeaderSelection();
  renderSelectedSheetCellControls(sheet);
}

function updateSheetHeaderSelection() {
  const table = el("customSheetGrid");
  if (!table) return;
  table.querySelectorAll("[data-sheet-column]").forEach((header) => {
    const column = Number(header.dataset.sheetColumn);
    header.classList.toggle("is-header-selected", selectedSheetHeader?.axis === "column" && selectedSheetHeader.index === column);
  });
  table.querySelectorAll("[data-sheet-row]").forEach((header) => {
    const row = Number(header.dataset.sheetRow);
    header.classList.toggle("is-header-selected", selectedSheetHeader?.axis === "row" && selectedSheetHeader.index === row);
  });
}

function moveSheetSelection(rowDelta, columnDelta, sheet = getCurrentSheet()) {
  const current = parseSheetCellReference(selectedSheetCell) || { row: 0, column: 0 };
  selectedSheetHeader = null;
  const row = Math.max(0, Math.min(sheet.rows - 1, current.row + rowDelta));
  const column = Math.max(0, Math.min(sheet.columns - 1, current.column + columnDelta));
  selectedSheetCell = `${sheetColumnLabel(column)}${row + 1}`;
  if (sheetHot) {
    sheetHot.selectCell(row, column);
    renderSelectedSheetCellControls(sheet);
    sheetHot.scrollViewportTo(row, column);
    return;
  }
  renderSheetGrid(sheet);
  renderSelectedSheetCellControls(sheet);
  window.requestAnimationFrame(() => el("customSheetGrid").querySelector(`[data-sheet-cell="${selectedSheetCell}"] input`)?.focus());
}

function renderSelectedSheetCellControls(sheet) {
  const reference = clampSheetCellReference(selectedSheetCell, sheet);
  const position = parseSheetCellReference(reference) || { row: 0, column: 0 };
  const format = getSheetCellFormat(sheet, reference);
  el("sheetCellReference").textContent = reference;
  el("sheetFormulaInput").value = String(sheet.cells[reference] ?? "");
  el("sheetCellType").value = format.type;
  el("sheetCellAlign").value = format.align;
  el("sheetTitleRowButton").classList.toggle("is-active", Boolean(sheet.titleRows));
  el("sheetTitleColumnButton").classList.toggle("is-active", Boolean(sheet.titleColumns));
  el("sheetTitleRowButton").setAttribute("aria-pressed", String(Boolean(sheet.titleRows)));
  el("sheetTitleColumnButton").setAttribute("aria-pressed", String(Boolean(sheet.titleColumns)));
  el("sheetBoldButton").classList.toggle("is-active", format.bold);
  el("sheetBoldButton").setAttribute("aria-pressed", String(format.bold));
  document.querySelectorAll("[data-sheet-fill]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.sheetFill === format.fill);
  });
}

function updateSelectedSheetColumnWidth(value) {
  const sheet = getCurrentSheet();
  const position = parseSheetCellReference(selectedSheetCell);
  if (!position) return;
  setSheetColumnWidth(sheet, position.column, value);
  saveState({ fastSave: true });
  renderSheetGrid(sheet);
  renderSelectedSheetCellControls(sheet);
  renderSheetList(sheet);
}

function updateSelectedSheetRowHeight(value) {
  const sheet = getCurrentSheet();
  const position = parseSheetCellReference(selectedSheetCell);
  if (!position) return;
  setSheetRowHeight(sheet, position.row, value);
  saveState({ fastSave: true });
  renderSheetGrid(sheet);
  renderSelectedSheetCellControls(sheet);
  renderSheetList(sheet);
}

function updateAllSheetColumnWidths(value) {
  const sheet = getCurrentSheet();
  const width = clampNumber(value, SHEET_MIN_COLUMN_WIDTH, SHEET_MAX_COLUMN_WIDTH, SHEET_DEFAULT_COLUMN_WIDTH);
  sheet.columnWidths = Array.from({ length: sheet.columns }, () => width);
  saveState({ fastSave: true });
  renderSheetGrid(sheet);
  renderSelectedSheetCellControls(sheet);
  renderSheetList(sheet);
}

function updateAllSheetRowHeights(value) {
  const sheet = getCurrentSheet();
  const height = clampNumber(value, SHEET_MIN_ROW_HEIGHT, SHEET_MAX_ROW_HEIGHT, SHEET_DEFAULT_ROW_HEIGHT);
  sheet.rowHeights = Array.from({ length: sheet.rows }, () => height);
  saveState({ fastSave: true });
  renderSheetGrid(sheet);
  renderSelectedSheetCellControls(sheet);
  renderSheetList(sheet);
}

function toggleSheetTitleAxis(axis) {
  const sheet = getCurrentSheet();
  if (axis === "row") sheet.titleRows = sheet.titleRows ? 0 : 1;
  if (axis === "column") sheet.titleColumns = sheet.titleColumns ? 0 : 1;
  saveState({ fastSave: true });
  renderSheetGrid(sheet);
  renderSelectedSheetCellControls(sheet);
  renderSheetList(sheet);
}

function autoFitSelectedSheetCell() {
  const sheet = getCurrentSheet();
  const position = parseSheetCellReference(selectedSheetCell);
  if (!position) return;
  autoFitSheetColumn(sheet, position.column, { render: false });
  autoFitSheetRow(sheet, position.row, { render: false });
  saveState({ fastSave: true });
  renderSheetGrid(sheet);
  renderSelectedSheetCellControls(sheet);
  renderSheetList(sheet);
}

function autoFitSheetColumn(sheet, column, options = {}) {
  if (!Number.isInteger(column)) return;
  const columnValues = Array.from({ length: sheet.rows }, (_, row) => String(sheet.cells[`${sheetColumnLabel(column)}${row + 1}`] || ""));
  const longestColumn = Math.max(sheetColumnLabel(column).length, ...columnValues.map((value) => value.length));
  setSheetColumnWidth(sheet, column, Math.min(SHEET_MAX_COLUMN_WIDTH, Math.max(SHEET_DEFAULT_COLUMN_WIDTH, longestColumn * 9 + 34)));
  if (options.render === false) return;
  saveState({ fastSave: true });
  renderSheetGrid(sheet);
  renderSelectedSheetCellControls(sheet);
  renderSheetList(sheet);
}

function autoFitSheetRow(sheet, row, options = {}) {
  if (!Number.isInteger(row)) return;
  const rowValues = Array.from({ length: sheet.columns }, (_, column) => String(sheet.cells[`${sheetColumnLabel(column)}${row + 1}`] || ""));
  const longestRow = Math.max(...rowValues.map((value) => value.length), 1);
  setSheetRowHeight(sheet, row, Math.min(SHEET_MAX_ROW_HEIGHT, Math.max(SHEET_DEFAULT_ROW_HEIGHT, Math.ceil(longestRow / 22) * 18 + 22)));
  if (options.render === false) return;
  saveState({ fastSave: true });
  renderSheetGrid(sheet);
  renderSelectedSheetCellControls(sheet);
  renderSheetList(sheet);
}

function autoFitAllSheetCells(sheet) {
  sheet.columnWidths = Array.from({ length: sheet.columns }, (_, column) => {
    const values = Array.from({ length: sheet.rows }, (_, row) => String(sheet.cells[`${sheetColumnLabel(column)}${row + 1}`] || ""));
    const longest = Math.max(sheetColumnLabel(column).length, ...values.map((value) => value.length));
    return Math.min(SHEET_MAX_COLUMN_WIDTH, Math.max(SHEET_DEFAULT_COLUMN_WIDTH, longest * 9 + 34));
  });
  sheet.rowHeights = Array.from({ length: sheet.rows }, (_, row) => {
    const values = Array.from({ length: sheet.columns }, (_, column) => String(sheet.cells[`${sheetColumnLabel(column)}${row + 1}`] || ""));
    const longest = Math.max(...values.map((value) => value.length), 1);
    return Math.min(SHEET_MAX_ROW_HEIGHT, Math.max(SHEET_DEFAULT_ROW_HEIGHT, Math.ceil(longest / 22) * 18 + 22));
  });
  saveState({ fastSave: true });
  renderSheetGrid(sheet);
  renderSelectedSheetCellControls(sheet);
  renderSheetList(sheet);
}

function updateSelectedSheetCellValue(value) {
  const sheet = getCurrentSheet();
  if (String(value || "").trim()) sheet.cells[selectedSheetCell] = value;
  else delete sheet.cells[selectedSheetCell];
  saveState();
  if (sheetHot) {
    const position = parseSheetCellReference(selectedSheetCell);
    if (position) sheetHot.setDataAtCell(position.row, position.column, value, "formulaBar");
  }
  renderSheetGrid(sheet);
  renderSelectedSheetCellControls(sheet);
}

function updateSelectedSheetCellFormat(field, value) {
  const sheet = getCurrentSheet();
  const valid = {
    type: sheetCellTypes,
    align: sheetAlignments,
    fill: sheetFills,
  };
  if (!valid[field]?.includes(value)) return;
  const format = { ...getSheetCellFormat(sheet, selectedSheetCell), [field]: value };
  sheet.formats[selectedSheetCell] = format;
  if (field === "type" && value === "checkbox" && !["TRUE", "1"].includes(String(sheet.cells[selectedSheetCell] || ""))) {
    sheet.cells[selectedSheetCell] = "";
  }
  saveState();
  renderSheetGrid(sheet);
  renderSelectedSheetCellControls(sheet);
}

function toggleSelectedSheetCellBold() {
  const sheet = getCurrentSheet();
  const format = getSheetCellFormat(sheet, selectedSheetCell);
  sheet.formats[selectedSheetCell] = { ...format, bold: !format.bold };
  saveState();
  renderSheetGrid(sheet);
  renderSelectedSheetCellControls(sheet);
}

function getSheetCellFormat(sheet, reference) {
  const stored = sheet.formats[reference] || {};
  return {
    type: sheetCellTypes.includes(stored.type) ? stored.type : "general",
    bold: Boolean(stored.bold),
    fill: sheetFills.includes(stored.fill) ? stored.fill : "none",
    align: sheetAlignments.includes(stored.align) ? stored.align : "left",
  };
}

function sheetColumnLabel(column) {
  return String.fromCharCode(65 + Math.max(0, column));
}

function sheetColumnIndex(label) {
  return String(label || "").toUpperCase().charCodeAt(0) - 65;
}

function parseSheetCellReference(reference) {
  const match = /^([A-L])([1-9]\d*)$/i.exec(String(reference || "").trim());
  if (!match) return null;
  return { column: sheetColumnIndex(match[1]), row: Number(match[2]) - 1 };
}

function clampSheetCellReference(reference, sheet) {
  const position = parseSheetCellReference(reference) || { row: 0, column: 0 };
  const row = Math.max(0, Math.min(sheet.rows - 1, position.row));
  const column = Math.max(0, Math.min(sheet.columns - 1, position.column));
  return `${sheetColumnLabel(column)}${row + 1}`;
}

function formatSheetCellDisplay(sheet, reference) {
  const raw = String(sheet.cells[reference] ?? "");
  const format = getSheetCellFormat(sheet, reference);
  let value = raw;
  if (raw.startsWith("=")) {
    const result = evaluateSheetFormula(sheet, raw, new Set([reference]));
    value = Number.isFinite(result) ? result : "#오류";
  }
  if (value === "" || value === null || value === undefined) return "";
  if (value === "#오류") return value;
  if (format.type === "currency") {
    const number = parseSheetNumber(value);
    return Number.isFinite(number) ? `${new Intl.NumberFormat("ko-KR").format(number)}원` : String(value);
  }
  if (format.type === "number" || (raw.startsWith("=") && typeof value === "number")) {
    const number = parseSheetNumber(value);
    return Number.isFinite(number) ? new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 4 }).format(number) : String(value);
  }
  return String(value);
}

function evaluateSheetFormula(sheet, rawFormula, trail = new Set()) {
  let expression = String(rawFormula || "").trim().replace(/^=/, "");
  if (!expression) return Number.NaN;
  expression = expression.replace(/\b(SUM|AVERAGE|MIN|MAX)\s*\(\s*([A-L][1-9]\d*)\s*:\s*([A-L][1-9]\d*)\s*\)/gi, (_, operation, start, end) => {
    const values = sheetRangeReferences(start, end).map((reference) => getSheetCellNumericValue(sheet, reference, trail)).filter(Number.isFinite);
    if (!values.length) return "0";
    if (operation.toUpperCase() === "SUM") return String(values.reduce((sum, value) => sum + value, 0));
    if (operation.toUpperCase() === "AVERAGE") return String(values.reduce((sum, value) => sum + value, 0) / values.length);
    if (operation.toUpperCase() === "MIN") return String(Math.min(...values));
    return String(Math.max(...values));
  });
  expression = expression.replace(/\b([A-L][1-9]\d*)\b/gi, (reference) => {
    const value = getSheetCellNumericValue(sheet, reference.toUpperCase(), trail);
    return Number.isFinite(value) ? String(value) : "0";
  });
  if (!/^[0-9+\-*/().\s]+$/.test(expression)) return Number.NaN;
  try {
    const result = Function(`"use strict"; return (${expression});`)();
    return Number.isFinite(result) ? result : Number.NaN;
  } catch {
    return Number.NaN;
  }
}

function getSheetCellNumericValue(sheet, reference, trail) {
  if (trail.has(reference)) return Number.NaN;
  const raw = String(sheet.cells[reference] ?? "").trim();
  if (!raw) return 0;
  if (raw === "TRUE") return 1;
  if (!raw.startsWith("=")) return parseSheetNumber(raw);
  const nextTrail = new Set(trail);
  nextTrail.add(reference);
  return evaluateSheetFormula(sheet, raw, nextTrail);
}

function parseSheetNumber(value) {
  const number = Number(String(value ?? "").replace(/[원,\s]/g, ""));
  return Number.isFinite(number) ? number : Number.NaN;
}

function sheetRangeReferences(start, end) {
  const first = parseSheetCellReference(start);
  const last = parseSheetCellReference(end);
  if (!first || !last) return [];
  const references = [];
  for (let row = Math.min(first.row, last.row); row <= Math.max(first.row, last.row); row += 1) {
    for (let column = Math.min(first.column, last.column); column <= Math.max(first.column, last.column); column += 1) {
      references.push(`${sheetColumnLabel(column)}${row + 1}`);
    }
  }
  return references;
}

function exportCurrentSheetCsv() {
  const sheet = getCurrentSheet();
  const rows = Array.from({ length: sheet.rows }, (_, row) => Array.from({ length: sheet.columns }, (_, column) => {
    const reference = `${sheetColumnLabel(column)}${row + 1}`;
    const value = formatSheetCellDisplay(sheet, reference);
    return `"${String(value).replaceAll('"', '""')}"`;
  }).join(","));
  const blob = new Blob([`\ufeff${rows.join("\r\n")}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${sheet.name.replace(/[\\/:*?"<>|]/g, "-") || "custom-sheet"}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function renderProjects() {
  state.projects ||= createProjectState();
  normalizeProjectState(state.projects);
  renderProjectSummary();
  renderProjectBoard();
}

function renderProjectSummary() {
  const node = el("projectSummaryStrip");
  if (!node) return;
  const projects = state.projects.items || [];
  const active = projects.filter((project) => project.status !== "완료").length;
  const totalExpected = projects.reduce((sum, project) => sum + calculateProjectFinance(project).expectedProfit, 0);
  const dueSoon = projects.filter((project) => {
    if (!project.dueDate || project.status === "완료") return false;
    const left = daysBetween(todayInPlanner(), parseDate(project.dueDate));
    return left >= 0 && left <= 14;
  }).length;
  node.innerHTML = `
    <span>진행 ${active}</span>
    <span>2주 내 행동 ${dueSoon}</span>
    <span>예상 손익 ${formatMoneyAmount(totalExpected)}</span>
  `;
}

function renderProjectBoard() {
  const node = el("projectBoard");
  if (!node) return;
  node.innerHTML = "";
  const selectedIndex = getSelectedProjectIndex();
  const selectedProject = state.projects.items[selectedIndex];
  node.className = `project-board project-hub ${projectDetailOpen && !projectSlideOpening ? "is-detail-open" : ""}`;
  if (projectDetailOpen && projectSlideOpening) {
    window.requestAnimationFrame(() => {
      node.classList.add("is-detail-open");
      projectSlideOpening = false;
    });
  }
  const listPanel = document.createElement("article");
  listPanel.className = "panel project-page project-list-panel";
  listPanel.innerHTML = `
    <div class="project-page-sticky">
      <h3 class="panel-title-row">
        <span>프로젝트</span>
        <span class="project-list-count">${state.projects.items.filter((project) => project.status !== "완료").length}</span>
      </h3>
      <button class="add-row project-add-inline" id="projectAddInline" type="button">새 프로젝트</button>
    </div>
    <div class="project-focus-card">
      <span class="project-focus-kicker">바로 실행</span>
      <strong>${escapeHtml(selectedProject ? projectTitle(selectedProject) : "진행할 프로젝트를 선택하세요")}</strong>
      <small>${escapeHtml(selectedProject ? projectSmartHint(selectedProject) : "목표와 다음 행동을 한 화면에서 정리합니다.")}</small>
    </div>
    <div class="project-template-rail" aria-label="프로젝트 양식 선택">
      ${projectTemplateButtons("", "create")}
    </div>
    <div class="project-list" id="projectList"></div>
  `;
  node.appendChild(listPanel);

  const list = listPanel.querySelector("#projectList");
  state.projects.items.forEach((project, index) => {
    const finance = calculateProjectFinance(project);
    const item = document.createElement("article");
    item.className = `project-list-item project-status-${project.status} ${project.id === state.projects.selectedId ? "is-active" : ""}`;
    item.dataset.projectIndex = String(index);
    item.innerHTML = projectListItemMarkup(project, index, finance);
    item.querySelector(".project-list-open").onclick = () => {
      if (projectSwipeSuppressClick) return;
      selectProject(project.id, { openDetail: true });
    };
    item.querySelector(".project-task-button")?.addEventListener("click", (event) => {
      event.stopPropagation();
      addProjectNextActionToToday(project);
    });
    item.querySelector(".project-delete-button")?.addEventListener("click", (event) => {
      event.stopPropagation();
      deleteProject(project.id);
    });
    list.appendChild(item);
  });
  listPanel.querySelector("#projectAddInline").onclick = () => addProject("custom");
  listPanel.querySelectorAll(".project-template-create").forEach((button) => {
    button.onclick = () => addProject(button.dataset.templateType || "custom");
  });
  setupProjectPageSwipe(listPanel, "list");

  const index = getSelectedProjectIndex();
  const project = state.projects.items[index];
  const detailPage = document.createElement("article");
  detailPage.className = "project-page project-detail-panel";
  if (!project) {
    const empty = document.createElement("article");
    empty.className = "panel project-card";
    empty.innerHTML = `
      <div class="project-page-sticky">
        <h3 class="panel-title-row">
          <span>프로젝트 세부내용</span>
          <button class="icon-close project-detail-close" type="button" aria-label="프로젝트 세부내용 닫기">×</button>
        </h3>
      </div>
      <p class="project-empty-message">프로젝트를 추가하세요.</p>
    `;
    detailPage.appendChild(empty);
    node.appendChild(detailPage);
    empty.querySelector(".project-detail-close").onclick = closeProjectDetail;
    setupProjectPageSwipe(detailPage, "detail");
    return;
  }

  const card = document.createElement("article");
  card.className = `panel project-card project-status-${project.status}`;
  card.dataset.projectIndex = String(index);
  const finance = calculateProjectFinance(project);
  const progress = projectSmartProgress(project);
  const meta = projectTemplateMeta(project);
  card.innerHTML = `
      <div class="project-page-sticky">
        <h3 class="panel-title-row">
          <span>프로젝트 상세</span>
          <button class="icon-close project-detail-close" type="button" aria-label="프로젝트 세부내용 닫기">×</button>
        </h3>
      </div>
      <div class="project-detail-hero">
        <div>
          <span class="project-focus-kicker">실행 초점</span>
          <strong>${escapeHtml(projectSmartHint(project))}</strong>
        </div>
        <span class="project-progress-chip">${progress}%</span>
      </div>
      <div class="project-card-head">
        <input class="project-title-input" type="text" value="${escapeAttr(project.title)}" placeholder="${escapeAttr(meta.label)} 이름" />
        <select aria-label="프로젝트 상태">
          ${projectStatuses.map((status) => `<option value="${status}" ${project.status === status ? "selected" : ""}>${status}</option>`).join("")}
        </select>
      </div>
      <div class="project-template-strip" aria-label="프로젝트 양식 변경">
        ${projectTemplateButtons(project.templateType, "apply")}
      </div>
      <div class="project-progress-line" aria-hidden="true"><span style="width:${progress}%"></span></div>
      <div class="project-meta-grid">
        <label><span class="row-label">담당</span><input type="text" data-field="owner" value="${escapeAttr(project.owner)}" placeholder="담당자" /></label>
        <label><span class="row-label">${escapeHtml(meta.startLabel)}</span><input type="date" data-field="startDate" value="${escapeAttr(project.startDate)}" /></label>
        <label><span class="row-label">${escapeHtml(meta.endLabel)}</span><input type="date" data-field="endDate" value="${escapeAttr(project.endDate)}" /></label>
        <label><span class="row-label">${escapeHtml(meta.budgetLabel)}</span><input type="text" data-field="budget" inputmode="numeric" value="${escapeAttr(project.budget)}" placeholder="${escapeAttr(meta.budgetLabel)}" /></label>
        <label><span class="row-label">${escapeHtml(meta.actualLabel)}</span><input type="text" data-field="actual" inputmode="numeric" value="${escapeAttr(project.actual)}" placeholder="${escapeAttr(meta.actualLabel)}" /></label>
      </div>
      <label class="project-wide-field"><span class="row-label">${escapeHtml(meta.goalLabel)}</span><textarea data-field="goal" rows="1" placeholder="${escapeAttr(meta.goalPlaceholder)}">${escapeHtml(project.goal)}</textarea></label>
      <div class="project-action-row">
        <label><span class="row-label">${escapeHtml(meta.nextActionLabel)}</span><input type="text" data-field="nextAction" value="${escapeAttr(project.nextAction)}" placeholder="오늘 또는 이번 주 실행할 일" /></label>
        <label><span class="row-label">${escapeHtml(meta.dueDateLabel)}</span><input type="date" data-field="dueDate" value="${escapeAttr(project.dueDate)}" /></label>
      </div>
      <div class="project-action-row">
        <label><span class="row-label">대표 결정사항</span><input type="text" data-field="decisionText" value="${escapeAttr(project.decisionText)}" placeholder="예: 창호업체 확정" /></label>
        <label><span class="row-label">결정 기한</span><input type="date" data-field="decisionDueDate" value="${escapeAttr(project.decisionDueDate)}" /></label>
      </div>
      <div class="project-action-buttons">
        <button class="project-primary-action" type="button">다음 행동을 오늘 업무로 보내기</button>
        <button class="project-report-action" type="button">보고서</button>
      </div>
      <div class="project-sim-summary">
        <span>예상 수입 ${formatMoneyAmount(finance.expectedIncome)}</span>
        <span>예상 비용 ${formatMoneyAmount(finance.expectedCost)}</span>
        <strong>예상 손익 ${formatMoneyAmount(finance.expectedProfit)}</strong>
        <span>예산 차이 ${formatMoneyAmount(finance.budgetLeft)}</span>
      </div>
      <div class="project-money-grid"></div>
      <button class="add-row project-money-add" type="button">시뮬레이션 항목 추가</button>
      <label class="project-wide-field"><span class="row-label">${escapeHtml(meta.notesLabel)}</span><textarea data-field="notes" rows="2" placeholder="${escapeAttr(meta.notesPlaceholder)}">${escapeHtml(project.notes)}</textarea></label>
    `;
  const [titleInput, statusSelect] = card.querySelectorAll(".project-card-head input, .project-card-head select");
  titleInput.oninput = () => updateProjectField(index, "title", titleInput.value);
  statusSelect.onchange = () => updateProjectField(index, "status", statusSelect.value);
  card.querySelector(".project-detail-close").onclick = closeProjectDetail;
  card.querySelector(".project-primary-action").onclick = () => addProjectNextActionToToday(project);
  card.querySelector(".project-report-action").onclick = () => openProjectReport(project);
  card.querySelectorAll(".project-template-apply").forEach((button) => {
    button.onclick = () => applyProjectTemplate(index, button.dataset.templateType || "custom");
  });
  card.querySelectorAll("[data-field]").forEach((field) => {
    field.oninput = () => updateProjectField(index, field.dataset.field, field.value);
    field.onchange = () => updateProjectField(index, field.dataset.field, field.value);
  });
  renderProjectMoneyRows(card.querySelector(".project-money-grid"), project.finances, index);
  card.querySelector(".project-money-add").onclick = () => addProjectMoneyRow(index);
  detailPage.appendChild(card);
  node.appendChild(detailPage);
  setupProjectPageSwipe(detailPage, "detail");
}

function projectTitle(project) {
  return project.title?.trim() || "새 프로젝트";
}

function projectTemplateButtons(selectedType = "custom", mode = "apply") {
  return Object.entries(projectTemplates).map(([type, meta]) => {
    const active = selectedType === type;
    const className = mode === "create" ? "project-template-create" : "project-template-apply";
    return `
      <button class="project-template-button ${className} ${active ? "is-active" : ""}" type="button" data-template-type="${type}">
        <span>${escapeHtml(meta.shortLabel)}</span>
        <small>${escapeHtml(meta.label)}</small>
      </button>
    `;
  }).join("");
}

function applyProjectTemplate(index, templateType) {
  const project = state.projects.items[index];
  if (!project || !projectTemplates[templateType]) return;
  applyProjectTemplateDefaults(project, templateType);
  saveState();
  renderProjects();
  window.requestAnimationFrame(() => document.querySelector(`.project-card[data-project-index="${index}"] .project-title-input`)?.focus());
}

function projectSmartProgress(project = {}) {
  const financeReady = (project.finances || []).some((item) => item.title?.trim() || item.amount?.trim());
  const checks = [
    project.title?.trim() && !["신규 프로젝트", "운영 개선", "매출 프로젝트", "새 프로젝트"].includes(project.title.trim()),
    project.goal?.trim(),
    project.nextAction?.trim(),
    project.dueDate || project.endDate,
    project.owner?.trim(),
    financeReady,
    project.notes?.trim(),
  ];
  const done = checks.filter(Boolean).length;
  return Math.max(8, Math.round((done / checks.length) * 100));
}

function projectSmartHint(project = {}) {
  const title = projectTitle(project);
  if (project.status === "완료") return "완료된 프로젝트입니다. 기록을 보존하세요.";
  if (!project.nextAction?.trim()) return "다음 행동 1개가 필요합니다.";
  if (!project.goal?.trim()) return "완료 기준을 한 문장으로 정리하세요.";
  if (project.dueDate) {
    const left = daysBetween(todayInPlanner(), parseDate(project.dueDate));
    if (left < 0 && project.status !== "완료") return "실행일이 지났습니다. 오늘 할 일로 내려보세요.";
    if (left <= 3) return `${formatShortDate(parseDate(project.dueDate))} 실행 예정입니다.`;
  }
  return `${title}의 다음 행동이 준비되어 있습니다.`;
}

function projectReportDate(value = "") {
  if (!value) return "-";
  const date = parseDate(value);
  if (Number.isNaN(date.getTime())) return value;
  return formatDate(date);
}

function projectReportFilename(project = {}) {
  const title = projectTitle(project).replace(/[\\/:*?"<>|]/g, "-").replace(/\s+/g, " ").trim();
  return `${title || "project"}-report-${iso(todayInPlanner())}.html`;
}

function projectReportShareText(project = {}) {
  const meta = projectTemplateMeta(project);
  const finance = calculateProjectFinance(project);
  const lines = [
    `Beyond Work 프로젝트 보고서`,
    `프로젝트: ${projectTitle(project)}`,
    `유형: ${meta.label}`,
    `상태: ${project.status || "-"}`,
    `담당: ${project.owner || "-"}`,
    `${meta.startLabel}: ${projectReportDate(project.startDate)}`,
    `${meta.endLabel}: ${projectReportDate(project.endDate)}`,
    `${meta.goalLabel}: ${project.goal || "-"}`,
    `${meta.nextActionLabel}: ${project.nextAction || "-"}`,
    `${meta.dueDateLabel}: ${projectReportDate(project.dueDate)}`,
    `${meta.budgetLabel}: ${project.budget || "-"}`,
    `${meta.actualLabel}: ${project.actual || "-"}`,
    `예상 수입: ${formatMoneyAmount(finance.expectedIncome)}`,
    `예상 비용: ${formatMoneyAmount(finance.expectedCost)}`,
    `예상 손익: ${formatMoneyAmount(finance.expectedProfit)}`,
  ];
  if (project.notes?.trim()) lines.push(`${meta.notesLabel}: ${project.notes.trim()}`);
  return lines.join("\n");
}

function createProjectReportHtml(project = {}) {
  const meta = projectTemplateMeta(project);
  const finance = calculateProjectFinance(project);
  const progress = projectSmartProgress(project);
  const generatedAt = new Date().toLocaleString("ko-KR");
  const financeRows = (project.finances || []).filter((item) =>
    item.title?.trim() || item.amount?.trim() || item.timing?.trim() || item.memo?.trim()
  );
  const plainText = projectReportShareText(project);
  const fileName = projectReportFilename(project);
  const summaryRows = [
    ["유형", meta.label],
    ["상태", project.status || "-"],
    ["담당", project.owner || "-"],
    [meta.startLabel, projectReportDate(project.startDate)],
    [meta.endLabel, projectReportDate(project.endDate)],
    [meta.dueDateLabel, projectReportDate(project.dueDate)],
    [meta.budgetLabel, project.budget || "-"],
    [meta.actualLabel, project.actual || "-"],
  ];
  const planRows = [
    [meta.goalLabel, project.goal || "-"],
    [meta.nextActionLabel, project.nextAction || "-"],
    [meta.notesLabel, project.notes || "-"],
  ];
  return `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(projectTitle(project))} 보고서</title>
  <style>
    :root { color-scheme: light; --ink:#263c34; --muted:#68756f; --line:#ded9ce; --paper:#fffdf8; --soft:#f5f3ec; }
    * { box-sizing: border-box; }
    body { margin: 0; background: #f5f3ec; color: var(--ink); font-family: -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif; }
    .toolbar { position: sticky; top: 0; z-index: 2; display: flex; gap: 8px; justify-content: flex-end; padding: 12px max(16px, env(safe-area-inset-right)) 8px max(16px, env(safe-area-inset-left)); background: rgba(245, 243, 236, .88); backdrop-filter: blur(14px); }
    button { min-height: 38px; border: 1px solid rgba(38, 60, 52, .22); border-radius: 999px; background: var(--paper); color: var(--ink); padding: 8px 14px; font-weight: 800; cursor: pointer; }
    button.primary { background: var(--ink); color: var(--paper); }
    main { width: min(920px, calc(100vw - 28px)); margin: 12px auto 48px; border: 1px solid rgba(95, 118, 104, .18); border-radius: 18px; background: var(--paper); box-shadow: 0 20px 60px rgba(38, 60, 52, .08); overflow: hidden; }
    header { padding: 30px 32px 20px; border-bottom: 1px solid var(--line); background: linear-gradient(135deg, #fffdf8, #eef4ee); }
    .eyebrow { margin: 0 0 8px; color: #65786f; font-size: 12px; font-weight: 900; letter-spacing: .02em; text-transform: uppercase; }
    h1 { margin: 0; font-size: clamp(28px, 5vw, 44px); line-height: 1.08; letter-spacing: 0; }
    .subtitle { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; color: var(--muted); font-size: 14px; font-weight: 760; }
    .chip { display: inline-flex; align-items: center; min-height: 30px; border: 1px solid rgba(95, 118, 104, .2); border-radius: 999px; background: rgba(255, 253, 248, .68); padding: 5px 10px; }
    section { padding: 22px 32px; border-bottom: 1px solid var(--line); }
    h2 { margin: 0 0 12px; font-size: 18px; }
    .summary-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
    .summary-card { border: 1px solid rgba(95, 118, 104, .16); border-radius: 12px; background: var(--soft); padding: 12px; }
    .summary-card small { display: block; margin-bottom: 5px; color: var(--muted); font-size: 11px; font-weight: 820; }
    .summary-card strong { font-size: 17px; line-height: 1.2; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border-bottom: 1px solid var(--line); padding: 11px 8px; text-align: left; vertical-align: top; }
    th { color: var(--muted); font-size: 12px; font-weight: 900; }
    td:first-child, th:first-child { width: 130px; color: var(--muted); font-weight: 840; }
    .text-block { white-space: pre-wrap; line-height: 1.55; }
    .footer { color: var(--muted); font-size: 12px; }
    #shareText { position: absolute; left: -9999px; width: 1px; height: 1px; overflow: hidden; white-space: pre-wrap; }
    @media (max-width: 680px) {
      .toolbar { justify-content: flex-start; overflow-x: auto; }
      main { width: calc(100vw - 16px); margin-top: 8px; border-radius: 14px; }
      header, section { padding-left: 18px; padding-right: 18px; }
      .summary-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media print {
      body { background: #fff; }
      .toolbar { display: none; }
      main { width: 100%; margin: 0; border: 0; border-radius: 0; box-shadow: none; }
      section, header { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <nav class="toolbar" aria-label="보고서 도구">
    <button class="primary" type="button" onclick="window.print()">출력/PDF</button>
    <button type="button" onclick="saveReport()">저장</button>
    <button type="button" onclick="sendReport()">보내기</button>
    <button type="button" onclick="window.close()">닫기</button>
  </nav>
  <main>
    <header>
      <p class="eyebrow">Beyond Work Project Report</p>
      <h1>${escapeHtml(projectTitle(project))}</h1>
      <div class="subtitle">
        <span class="chip">${escapeHtml(meta.label)}</span>
        <span class="chip">진행률 ${progress}%</span>
        <span class="chip">생성 ${escapeHtml(generatedAt)}</span>
      </div>
    </header>
    <section>
      <h2>핵심 요약</h2>
      <div class="summary-grid">
        <div class="summary-card"><small>예상 수입</small><strong>${escapeHtml(formatMoneyAmount(finance.expectedIncome))}</strong></div>
        <div class="summary-card"><small>예상 비용</small><strong>${escapeHtml(formatMoneyAmount(finance.expectedCost))}</strong></div>
        <div class="summary-card"><small>예상 손익</small><strong>${escapeHtml(formatMoneyAmount(finance.expectedProfit))}</strong></div>
        <div class="summary-card"><small>예산 차이</small><strong>${escapeHtml(formatMoneyAmount(finance.budgetLeft))}</strong></div>
      </div>
    </section>
    <section>
      <h2>기본 정보</h2>
      <table><tbody>${summaryRows.map(([label, value]) => `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`).join("")}</tbody></table>
    </section>
    <section>
      <h2>계획 내용</h2>
      <table><tbody>${planRows.map(([label, value]) => `<tr><td>${escapeHtml(label)}</td><td class="text-block">${escapeHtml(value)}</td></tr>`).join("")}</tbody></table>
    </section>
    <section>
      <h2>수지/자금 시뮬레이션</h2>
      <table>
        <thead><tr><th>구분</th><th>항목</th><th>금액</th><th>확률</th><th>시점</th><th>메모</th></tr></thead>
        <tbody>
          ${financeRows.length ? financeRows.map((item) => `
            <tr>
              <td>${escapeHtml(item.type || "-")}</td>
              <td>${escapeHtml(item.title || "-")}</td>
              <td>${escapeHtml(item.amount || "-")}</td>
              <td>${escapeHtml(item.probability ? `${item.probability}%` : "-")}</td>
              <td>${escapeHtml(item.timing || "-")}</td>
              <td>${escapeHtml(item.memo || "-")}</td>
            </tr>
          `).join("") : `<tr><td colspan="6">기록 없음</td></tr>`}
        </tbody>
      </table>
    </section>
    <section class="footer">이 보고서는 Beyond Work 프로젝트 기록을 기준으로 생성되었습니다.</section>
  </main>
  <pre id="shareText">${escapeHtml(plainText)}</pre>
  <script>
    const reportFilename = ${JSON.stringify(fileName)};
    function saveReport() {
      const source = '<!doctype html>\\n' + document.documentElement.outerHTML;
      const blob = new Blob([source], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = reportFilename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 800);
    }
    async function sendReport() {
      const title = document.querySelector('h1')?.textContent || 'Beyond Work Report';
      const text = document.getElementById('shareText')?.textContent || title;
      if (navigator.share) {
        try {
          await navigator.share({ title, text });
          return;
        } catch (error) {
          if (error && error.name === 'AbortError') return;
        }
      }
      location.href = 'mailto:?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(text);
    }
  </script>
</body>
</html>`;
}

function openProjectReport(project = {}) {
  const html = createProjectReportHtml(project);
  const reportWindow = window.open("", "_blank");
  if (!reportWindow) {
    downloadTextFile(html, projectReportFilename(project), "text/html;charset=utf-8");
    showUndoNotice?.("팝업이 차단되어 보고서 파일로 저장했습니다.");
    return;
  }
  reportWindow.document.open();
  reportWindow.document.write(html);
  reportWindow.document.close();
}

function projectDateSummary(project = {}) {
  const date = project.dueDate || project.endDate || "";
  if (!date) return "일정 미정";
  return formatShortDate(parseDate(date));
}

function getSelectedProjectIndex() {
  const projects = state.projects?.items || [];
  const index = projects.findIndex((project) => project.id === state.projects.selectedId);
  return index >= 0 ? index : 0;
}

function selectProject(projectId, options = {}) {
  state.projects.selectedId = projectId;
  if (options.openDetail) {
    projectSlideOpening = !projectDetailOpen;
    projectDetailOpen = true;
  }
  saveState();
  renderProjects();
}

function deleteProject(projectId) {
  const projects = state.projects?.items || [];
  const index = projects.findIndex((project) => project.id === projectId);
  if (index < 0) return;
  const project = projects[index];
  const ok = window.confirm(`${projectTitle(project)} 프로젝트를 삭제할까요? 진행 중인 자동 연결 업무도 정리됩니다.`);
  if (!ok) return;
  removeProjectLinkedTask(project.id);
  state.projects.items.splice(index, 1);
  state.projects.selectedId = state.projects.items[Math.max(0, index - 1)]?.id || state.projects.items[0]?.id || "";
  if (!state.projects.items.length) projectDetailOpen = false;
  saveState();
  renderProjects();
}

function closeProjectDetail() {
  const node = el("projectBoard");
  if (node?.classList.contains("is-detail-open")) {
    node.classList.remove("is-detail-open");
    window.setTimeout(() => {
      projectDetailOpen = false;
      renderProjects();
    }, 320);
    return;
  }
  projectDetailOpen = false;
  renderProjects();
}

function setupProjectPageSwipe(node, page) {
  if (!node) return;
  let startX = 0;
  let startY = 0;
  let lastSwipeAt = 0;
  const markStart = (x, y) => {
    startX = x;
    startY = y;
  };
  const finishSwipe = (x, y) => {
    const dx = x - startX;
    const dy = y - startY;
    if (Math.abs(dx) < 58 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    const now = Date.now();
    if (now - lastSwipeAt < 280) return;
    lastSwipeAt = now;
    if (page === "list" && dx < 0 && state.projects.items.length) {
      projectSlideOpening = !projectDetailOpen;
      projectDetailOpen = true;
      projectSwipeSuppressClick = true;
      renderProjects();
      window.setTimeout(() => {
        projectSwipeSuppressClick = false;
      }, 260);
    }
    if (page === "detail" && dx > 0) {
      closeProjectDetail();
    }
  };
  node.addEventListener("pointerdown", (event) => {
    startX = event.clientX;
    startY = event.clientY;
  }, { passive: true });
  node.addEventListener("pointerup", (event) => finishSwipe(event.clientX, event.clientY), { passive: true });
  node.addEventListener("touchstart", (event) => {
    const touch = event.touches?.[0];
    if (touch) markStart(touch.clientX, touch.clientY);
  }, { passive: true });
  node.addEventListener("touchend", (event) => {
    const touch = event.changedTouches?.[0];
    if (touch) finishSwipe(touch.clientX, touch.clientY);
  }, { passive: true });
}

function renderProjectMoneyRows(node, rows, projectIndex) {
  if (!node) return;
  node.innerHTML = "";
  rows.forEach((item, rowIndex) => {
    const row = document.createElement("div");
    row.className = "project-money-row";
    row.innerHTML = `
      <select aria-label="수입 또는 비용">
        ${projectMoneyTypes.map((type) => `<option value="${type}" ${item.type === type ? "selected" : ""}>${type}</option>`).join("")}
      </select>
      <input type="text" value="${escapeAttr(item.title)}" placeholder="항목" />
      <input type="text" inputmode="numeric" value="${escapeAttr(item.amount)}" placeholder="금액" />
      <input type="number" min="0" max="100" value="${escapeAttr(item.probability)}" placeholder="%" />
      <input type="text" value="${escapeAttr(item.timing)}" placeholder="시점" />
      <input type="text" value="${escapeAttr(item.memo)}" placeholder="메모" />
      <button class="project-money-delete" type="button" aria-label="시뮬레이션 항목 삭제">×</button>
    `;
    const [type, title, amount, probability, timing, memo] = row.querySelectorAll("select, input");
    type.onchange = () => updateProjectMoney(projectIndex, rowIndex, "type", type.value);
    title.oninput = () => updateProjectMoney(projectIndex, rowIndex, "title", title.value);
    amount.oninput = () => updateProjectMoney(projectIndex, rowIndex, "amount", amount.value);
    probability.oninput = () => updateProjectMoney(projectIndex, rowIndex, "probability", probability.value);
    timing.oninput = () => updateProjectMoney(projectIndex, rowIndex, "timing", timing.value);
    memo.oninput = () => updateProjectMoney(projectIndex, rowIndex, "memo", memo.value);
    row.querySelector(".project-money-delete").onclick = () => deleteProjectMoneyRow(projectIndex, rowIndex);
    node.appendChild(row);
  });
}

function addProject(templateType = "custom") {
  state.projects ||= createProjectState();
  const normalizedType = projectTemplates[templateType] ? templateType : "custom";
  const project = emptyProject(projectTemplateMeta(normalizedType).sampleTitle, normalizedType);
  state.projects.items.push(project);
  state.projects.selectedId = project.id;
  projectSlideOpening = !projectDetailOpen;
  projectDetailOpen = true;
  saveState();
  renderProjects();
  window.requestAnimationFrame(() => document.querySelector(".project-title-input")?.focus());
}

function updateProjectField(index, field, value) {
  const project = state.projects.items[index];
  if (!project || project[field] === value) return;
  const previous = { ...project };
  project[field] = value;
  if (["title", "nextAction", "dueDate", "status"].includes(field)) linkProjectToTask(project, previous);
  saveState();
  renderProjectSummary();
  renderProjectCardSummary(index);
  renderProjectListItem(index);
}

function addProjectMoneyRow(projectIndex) {
  const project = state.projects.items[projectIndex];
  if (!project) return;
  project.finances.push(emptyProjectMoney("비용"));
  saveState();
  renderProjects();
}

function deleteProjectMoneyRow(projectIndex, rowIndex) {
  const rows = state.projects.items[projectIndex]?.finances;
  if (!rows?.[rowIndex]) return;
  rows.splice(rowIndex, 1);
  if (!rows.length) rows.push(emptyProjectMoney("비용"));
  saveState();
  renderProjects();
}

function updateProjectMoney(projectIndex, rowIndex, field, value) {
  const item = state.projects.items[projectIndex]?.finances?.[rowIndex];
  if (!item) return;
  item[field] = value;
  saveState();
  renderProjectSummary();
  renderProjectCardSummary(projectIndex);
}

function renderProjectCardSummary(index) {
  const summary = document.querySelector(`.project-card[data-project-index="${index}"] .project-sim-summary`);
  const project = state.projects.items[index];
  if (!summary || !project) return;
  const finance = calculateProjectFinance(project);
  summary.innerHTML = `
    <span>예상 수입 ${formatMoneyAmount(finance.expectedIncome)}</span>
    <span>예상 비용 ${formatMoneyAmount(finance.expectedCost)}</span>
    <strong>예상 손익 ${formatMoneyAmount(finance.expectedProfit)}</strong>
    <span>예산 차이 ${formatMoneyAmount(finance.budgetLeft)}</span>
  `;
}

function renderProjectListItem(index) {
  const project = state.projects.items[index];
  const item = document.querySelector(`.project-list-item[data-project-index="${index}"]`);
  if (!project || !item) return;
  const finance = calculateProjectFinance(project);
  item.className = `project-list-item project-status-${project.status} ${project.id === state.projects.selectedId ? "is-active" : ""}`;
  item.innerHTML = projectListItemMarkup(project, index, finance);
  item.querySelector(".project-list-open").onclick = () => selectProject(project.id, { openDetail: true });
  item.querySelector(".project-task-button")?.addEventListener("click", (event) => {
    event.stopPropagation();
    addProjectNextActionToToday(project);
  });
  item.querySelector(".project-delete-button")?.addEventListener("click", (event) => {
    event.stopPropagation();
    deleteProject(project.id);
  });
}

function projectListItemMarkup(project, index, finance = calculateProjectFinance(project)) {
  const nextAction = project.nextAction?.trim();
  const dueText = projectDateSummary(project);
  const progress = projectSmartProgress(project);
  const hint = projectSmartHint(project);
  const meta = projectTemplateMeta(project);
  return `
    <button class="project-list-open" type="button" aria-label="${escapeAttr(projectTitle(project))} 세부내용 열기">
    <span class="project-list-title">${index + 1}. ${escapeHtml(projectTitle(project))}</span>
    <span class="project-list-meta">
      <b class="project-kind">${escapeHtml(meta.shortLabel)}</b>
      <b>${escapeHtml(project.status)}</b>
      <span>${dueText}</span>
      <span>${formatMoneyAmount(finance.expectedProfit)}</span>
    </span>
    <small>${escapeHtml(nextAction || hint)}</small>
    <span class="project-progress-mini" aria-hidden="true"><i style="width:${progress}%"></i></span>
    </button>
    <div class="project-list-actions">
      <button class="project-task-button" type="button">${getAppLanguage() === "ko" ? "오늘" : "Today"}</button>
      <button class="project-delete-button" type="button" aria-label="${escapeAttr(projectTitle(project))} 삭제">×</button>
    </div>
  `;
}

function addProjectNextActionToToday(project) {
  if (!project) return;
  const title = projectTitle(project);
  const action = project.nextAction?.trim() || "다음 행동 정하기";
  const text = `프로젝트: ${title} - ${action}`;
  const dayKey = iso(selectedDate);
  const day = ensureDay(dayKey);
  const existing = priorities.some(([priority]) => (day.tasks?.[priority] || []).some((task) =>
    task.projectQuickTaskId === project.id && task.text?.endsWith(` - ${action}`)));
  if (existing) {
    showView("day");
    return;
  }
  captureUndo("프로젝트 오늘 업무 추가");
  const task = addTaskToDate(dayKey, text, "B");
  task.projectQuickTaskId = project.id;
  task.projectSourceTitle = title;
  saveState();
  showView("day");
  renderAll();
  showUndoNotice("프로젝트 다음 행동을 오늘 우선업무에 넣었습니다.");
}

function calculateProjectFinance(project) {
  const expectedIncome = project.finances
    .filter((item) => item.type === "수입")
    .reduce((sum, item) => sum + parseMoneyAmount(item.amount) * normalizeProbability(item.probability), 0);
  const expectedCost = project.finances
    .filter((item) => item.type === "비용")
    .reduce((sum, item) => sum + parseMoneyAmount(item.amount) * normalizeProbability(item.probability), 0);
  const expectedProfit = expectedIncome - expectedCost;
  const budgetLeft = parseMoneyAmount(project.budget) - parseMoneyAmount(project.actual || expectedCost);
  return { expectedIncome, expectedCost, expectedProfit, budgetLeft };
}

function normalizeProbability(value) {
  const number = Number(String(value || "").replace(/[^0-9.-]/g, ""));
  if (!Number.isFinite(number)) return 1;
  return Math.max(0, Math.min(100, number)) / 100;
}

function projectActionPrefix(projectId) {
  return `project-action:${encodeURIComponent(projectId)}:`;
}

function getProjectLinkedTasks(projectId) {
  const prefix = projectActionPrefix(projectId);
  return Object.entries(state.days || {}).flatMap(([dayKey, day]) =>
    priorities.flatMap(([priority]) => (day.tasks?.[priority] || [])
      .filter((task) => task.projectTaskId === projectId || task.projectTaskId?.startsWith(prefix))
      .map((task) => ({ dayKey, day, priority, task }))));
}

function canUpdateProjectLinkedTask({ task }) {
  return !shouldStrikeTask(task) && !task.deletedAt && !task.deletedFromDate && !task.carryoverDeletedFrom;
}

function detachProjectLinkedTask({ day, priority, task }) {
  clearTaskScheduleLinkForInactive(task, day);
  day.tasks[priority] = day.tasks[priority].filter((item) => item !== task);
}

function linkProjectToTask(project, previous = project) {
  const action = project.nextAction?.trim();
  const previousAction = previous.nextAction?.trim();
  if (!action && !previousAction) return;
  const prefix = projectActionPrefix(project.id);
  const linked = getProjectLinkedTasks(project.id);
  const matches = ({ task }, value) => value && (task.projectTaskId === prefix + value
    || (task.projectTaskId === project.id && task.text?.endsWith(` - ${value}`)));
  const current = linked.filter((record) => matches(record, action));
  const candidates = linked.filter((record) => matches(record, action) || matches(record, previousAction));
  const editable = candidates.filter(canUpdateProjectLinkedTask);
  const target = current.find(canUpdateProjectLinkedTask) || editable[0];
  const needsTask = action && isValidIsoDate(project.dueDate) && project.status !== "완료"
    && !current.some(({ task }) => shouldStrikeTask(task) || task.deletedAt || task.deletedFromDate);
  editable.filter((record) => !needsTask || record !== target).forEach(detachProjectLinkedTask);
  if (!needsTask) return;
  const text = `프로젝트: ${projectTitle(project)} - ${action}`;
  const task = target?.task || addTaskToDate(project.dueDate, text, "B");
  if (target && target.dayKey !== project.dueDate) {
    detachProjectLinkedTask(target);
    const targetDay = ensureDay(project.dueDate);
    assignTaskOrder(targetDay, task);
    targetDay.tasks[target.priority].push(task);
  }
  task.text = text;
  task.projectTaskId = prefix + action;
}

function removeProjectLinkedTask(projectId) {
  getProjectLinkedTasks(projectId).filter(canUpdateProjectLinkedTask).forEach(detachProjectLinkedTask);
}

function renderFinanceMonthNav() {
  const title = el("financeMonthTitle");
  if (title) {
    const yearNumber = Number(selectedFinanceMonth.split("-")[0]);
    const monthNumber = Number(selectedFinanceMonth.split("-")[1]);
    title.textContent = `${yearNumber}. ${pad(monthNumber)}. Money Check`;
  }
  renderFinanceMonthTabs(false);
}

function renderFinanceMonthTabs(forceOpen = false) {
  const node = el("financeMonthTabs");
  if (!node) return;
  node.classList.toggle("is-open", forceOpen || node.classList.contains("is-open"));
  node.innerHTML = "";
  financeMonthKeys().forEach((key) => {
    const monthNumber = Number(key.split("-")[1]);
    const button = document.createElement("button");
    button.type = "button";
    button.className = key === selectedFinanceMonth ? "is-active" : "";
    button.textContent = `${monthNumber}월`;
    button.onclick = () => {
      const keys = financeMonthKeys();
      const previousIndex = keys.indexOf(selectedFinanceMonth);
      const nextIndex = keys.indexOf(key);
      selectedFinanceMonth = key;
      node.classList.remove("is-open");
      financeTurnDirection = nextIndex >= previousIndex ? 1 : -1;
      renderNotes();
    };
    node.appendChild(button);
  });
}

function renderFinanceYearRows() {
  const node = el("financeYearRows");
  if (!node) return;
  node.innerHTML = "";
  const key = selectedFinanceMonth;
  const rows = ensureFinanceMonth(key);
  const monthPanel = document.createElement("section");
  monthPanel.className = "finance-month-card";
  const yearNumber = Number(key.split("-")[0]);
  const monthNumber = Number(key.split("-")[1]);
  monthPanel.innerHTML = `
    <h4>
      <span>${yearNumber}. ${pad(monthNumber)}. Money Check</span>
      <small>${monthNumber}월 예정 수입·지출·이자·카드대금</small>
    </h4>
    <div class="finance-grid"></div>
    <button class="add-row finance-add-row" type="button">항목 추가</button>
  `;
  renderMoneyRows(monthPanel.querySelector(".finance-grid"), rows, { monthKey: key });
  monthPanel.querySelector(".finance-add-row").onclick = () => addMoneyRow(rows, { monthKey: key });
  node.appendChild(monthPanel);
  if (financeTurnDirection) {
    const direction = financeTurnDirection;
    financeTurnDirection = 0;
    window.requestAnimationFrame(() => animateFinancePageTurn(direction));
  }
}

function shiftFinanceMonth(delta) {
  const [year, month] = selectedFinanceMonth.split("-").map(Number);
  const next = new Date(year || selectedDate.getFullYear(), (month || selectedDate.getMonth() + 1) - 1 + delta, 1);
  selectedFinanceMonth = monthKey(next);
  ensureFinanceMonth(selectedFinanceMonth);
  financeTurnDirection = delta;
  renderNotes();
}

function animateFinancePageTurn(delta) {
  const node = el("financeYearRows");
  if (!node) return;
  node.classList.remove("is-turning-next", "is-turning-prev");
  void node.offsetWidth;
  node.classList.add(delta > 0 ? "is-turning-next" : "is-turning-prev");
  window.setTimeout(() => node.classList.remove("is-turning-next", "is-turning-prev"), 340);
}

function setupFinanceMonthSwipe() {
  const zone = el("financeMonthSwipeZone");
  const panel = el("financeYearRows");
  [zone, panel].forEach((node) => {
    if (!node) return;
    let startX = 0;
    let startY = 0;
    let pointerId = 0;
    node.addEventListener("pointerdown", (event) => {
      if (event.target.closest("button") && node === panel) return;
      startX = event.clientX;
      startY = event.clientY;
      pointerId = event.pointerId;
    });
    node.addEventListener("pointerup", (event) => {
      if (!startX || (pointerId && event.pointerId !== pointerId)) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      startX = 0;
      startY = 0;
      pointerId = 0;
      if (Math.abs(dx) < 52 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
      event.preventDefault();
      financeSwipeSuppressClick = true;
      if (document.activeElement?.blur) document.activeElement.blur();
      shiftFinanceMonth(dx < 0 ? 1 : -1);
      window.setTimeout(() => {
        financeSwipeSuppressClick = false;
      }, 260);
    });
    node.addEventListener("pointercancel", () => {
      startX = 0;
      startY = 0;
      pointerId = 0;
    });
  });
}

function renderRepeatsAndInsights() {
  // Kept for compatibility with earlier data extraction. Full planner uses Notes/Index instead.
}

function renderEditableList(node, array, placeholder, onSave) {
  node.innerHTML = "";
  array.forEach((value, index) => {
    const row = document.createElement("div");
    row.className = "list-row";
    row.innerHTML = `<span class="row-label">${index + 1}</span><input type="text" value="${escapeAttr(value)}" placeholder="${placeholder}" />`;
    row.querySelector("input").oninput = (event) => {
      array[index] = event.target.value;
      onSave();
    };
    node.appendChild(row);
  });
}

function renderMoneyRows(node, rows, options = {}) {
  if (!node) return;
  node.innerHTML = "";
  const showAmounts = moneyAmountsVisible();
  const visibleRows = rows
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => moneyItemHasInput(item) || item.id === activeMoneyDraftId);
  if (!visibleRows.length) {
    const empty = document.createElement("div");
    empty.className = "finance-empty-state";
    empty.textContent = options.fixed ? "등록된 반복 지출이 없습니다. 필요한 항목만 추가하세요." : "이 달의 자금 항목이 없습니다. 추가 버튼으로 기록하세요.";
    node.appendChild(empty);
    return;
  }
  visibleRows.forEach(({ item, index }) => {
    const isFilled = moneyItemHasInput(item);
    const row = document.createElement("div");
    row.className = `finance-row ${options.fixed ? "finance-row-fixed" : ""} ${isFilled ? "finance-row-filled" : "finance-row-draft"} ${showAmounts ? "" : "finance-amount-hidden"} finance-status-${item.status}`;
    row.dataset.financeId = item.id || "";
    row.innerHTML = `
      <select class="finance-type" aria-label="구분">
        ${moneyTypes.map((type) => `<option value="${type}" ${item.type === type ? "selected" : ""}>${type}</option>`).join("")}
      </select>
      <select class="finance-category" aria-label="분류">
        ${moneyCategories.map((category) => `<option value="${category}" ${item.category === category ? "selected" : ""}>${category || "분류"}</option>`).join("")}
      </select>
      <input class="finance-title" type="text" value="${escapeAttr(item.title)}" placeholder="내용" />
      <input class="finance-amount" type="${showAmounts ? "text" : "password"}" inputmode="numeric" value="${escapeAttr(formatMoneyInputValue(item.amount, showAmounts))}" placeholder="${showAmounts ? "금액" : "숨김"}" />
      <input class="finance-due" type="text" inputmode="numeric" value="${escapeAttr(item.dueDay)}" placeholder="일" />
      <select class="finance-status" aria-label="상태">
        ${moneyStatuses.map((status) => `<option value="${status}" ${item.status === status ? "selected" : ""}>${status}</option>`).join("")}
      </select>
      <input class="finance-memo" type="text" value="${escapeAttr(item.memo)}" placeholder="메모" />
      ${
        options.fixed
          ? `<select class="finance-repeat-end-mode" aria-label="반복지출 종료 설정">
              <option value="none" ${item.repeatEndMode !== "date" ? "selected" : ""}>종료없음</option>
              <option value="date" ${item.repeatEndMode === "date" ? "selected" : ""}>종료일</option>
            </select>
            <input class="finance-repeat-end-date" type="date" value="${escapeAttr(item.repeatEndDate)}" ${item.repeatEndMode === "date" ? "" : "disabled"} aria-label="반복지출 종료일" />`
          : ""
      }
      <button class="finance-delete" type="button" aria-label="자금 항목 삭제" title="삭제">×</button>
    `;
    const type = row.querySelector(".finance-type");
    const category = row.querySelector(".finance-category");
    const title = row.querySelector(".finance-title");
    const amount = row.querySelector(".finance-amount");
    const dueDay = row.querySelector(".finance-due");
    const status = row.querySelector(".finance-status");
    const memo = row.querySelector(".finance-memo");
    const repeatEndMode = row.querySelector(".finance-repeat-end-mode");
    const repeatEndDate = row.querySelector(".finance-repeat-end-date");
    type.onchange = () => updateMoneyItemById(rows, item.id, "type", type.value, options);
    category.onchange = () => updateMoneyItemById(rows, item.id, "category", category.value, options);
    bindMoneyCommitInput(title, () => {
      updateMoneyItemById(rows, item.id, "title", title.value, options);
      if (category && !category.value && item.category) category.value = item.category;
    });
    bindMoneyCommitInput(amount, () => {
      const value = sanitizeMoneyInput(amount.value);
      updateMoneyItemById(rows, item.id, "amount", value, options);
      if (showAmounts) amount.value = formatMoneyInputValue(value, true);
    }, { sanitizeLive: (value) => value.replace(/[^\d,.-]/g, "") });
    bindMoneyCommitInput(dueDay, () => {
      const value = sanitizeDueDayInput(dueDay.value);
      dueDay.value = value;
      updateMoneyItemById(rows, item.id, "dueDay", value, options);
    }, { sanitizeLive: (value) => value.replace(/[^\d]/g, "") });
    status.onchange = () => updateMoneyItemById(rows, item.id, "status", status.value, options);
    bindMoneyCommitInput(memo, () => {
      updateMoneyItemById(rows, item.id, "memo", memo.value, options);
      if (category && !category.value && item.category) category.value = item.category;
    });
    if (repeatEndMode) {
      repeatEndMode.onchange = () => {
        updateMoneyItemById(rows, item.id, "repeatEndMode", repeatEndMode.value, options);
        if (repeatEndDate) repeatEndDate.disabled = repeatEndMode.value !== "date";
      };
    }
    if (repeatEndDate) {
      repeatEndDate.onchange = () => updateMoneyItemById(rows, item.id, "repeatEndDate", repeatEndDate.value, options);
    }
    row.querySelector(".finance-delete").onclick = () => removeMoneyRowById(rows, item.id, options);
    node.appendChild(row);
  });
}

function bindMoneyCommitInput(input, onCommit, options = {}) {
  if (!input || typeof onCommit !== "function") return;
  let committedValue = input.value;
  const commit = () => {
    const nextValue = input.value;
    if (nextValue === committedValue) return;
    committedValue = nextValue;
    onCommit();
  };
  input.addEventListener("input", () => {
    if (typeof options.sanitizeLive === "function") {
      const clean = options.sanitizeLive(input.value);
      if (clean !== input.value) input.value = clean;
    }
  });
  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    commit();
    input.blur();
  });
  input.addEventListener("blur", commit);
}

function addMoneyRow(rows, options = {}) {
  const item = emptyMoneyItem("지출");
  activeMoneyDraftId = item.id;
  rows.push(item);
  saveState();
  renderNotes();
  window.requestAnimationFrame(() => document.querySelector(`[data-finance-id="${CSS.escape(item.id)}"] .finance-title`)?.focus());
}

function removeMoneyRow(rows, index, options = {}) {
  if (!confirmDelete("이 자금 항목을 삭제할까요? 연결된 우선업무도 함께 정리됩니다.")) return;
  captureUndo("Money 항목 삭제");
  const [removed] = rows.splice(index, 1);
  if (removed?.id) removeFinanceLinkedTask(removed.id, Boolean(options.fixed));
  if (removed?.id === activeMoneyDraftId) activeMoneyDraftId = "";
  saveState();
  renderNotes();
  showUndoNotice("Money 항목을 삭제했습니다.");
}

function removeMoneyRowById(rows, id, options = {}) {
  const index = rows.findIndex((item) => item.id === id);
  if (index < 0) return;
  removeMoneyRow(rows, index, options);
}

function updateMoneyItemById(rows, id, field, value, options = {}) {
  const index = rows.findIndex((item) => item.id === id);
  if (index < 0) return;
  updateMoneyItem(rows, index, field, value, options);
}

function updateMoneyItem(rows, index, field, value, options = {}) {
  const item = rows[index];
  if (!item) return;
  item[field] = value;
  if (field !== "category" && !item.category) {
    item.category = inferMoneyCategory(item);
  }
  if (moneyItemHasInput(item) && item.id === activeMoneyDraftId) activeMoneyDraftId = "";
  if (options.fixed && !item.startDate && moneyItemHasInput(item)) item.startDate = iso(todayInPlanner());
  if (options.fixed && field === "dueDay") sortMoneyRowsByDueDay(rows);
  if (options.monthKey) linkMoneyItemToTask(item, options.monthKey);
  if (options.fixed) linkFixedMoneyItemToTasks(item);
  saveState();
  renderFinanceSummary();
}

function renderFinanceSummary() {
  const node = el("financeSummary");
  if (!node) return;
  const activeMonthRows = (state.finance.months?.[selectedFinanceMonth] || []).filter((item) => item.title || item.amount);
  const yearlyRows = Object.values(state.finance.months || {}).flat().filter((item) => item.title || item.amount);
  const activeOpenRows = activeMonthRows.filter((item) => item.status !== "완료");
  const yearlyOpenRows = yearlyRows.filter((item) => item.status !== "완료");
  const expenseTotal = activeMonthRows
    .filter((item) => item.type !== "수입")
    .reduce((sum, item) => sum + parseMoneyAmount(item.amount), 0);
  const incomeTotal = activeMonthRows
    .filter((item) => item.type === "수입")
    .reduce((sum, item) => sum + parseMoneyAmount(item.amount), 0);
  const monthNumber = Number(selectedFinanceMonth.split("-")[1]);
  if (!moneyAmountsVisible()) {
    node.textContent = `${monthNumber}월 ${activeOpenRows.length}건 · 금액 숨김 · 연간 미확인 ${yearlyOpenRows.length}`;
    return;
  }
  node.textContent = `${monthNumber}월 ${activeOpenRows.length}건 · 수입 ${formatMoneyAmount(incomeTotal)} · 지출 ${formatMoneyAmount(expenseTotal)} · 연간 미확인 ${yearlyOpenRows.length}`;
}

function moneyAmountsVisible() {
  return state.finance?.showAmounts !== false;
}

function sortMoneyRowsByDueDay(rows = []) {
  const filled = rows.filter((item) => moneyItemHasInput(item));
  const empty = rows.filter((item) => !moneyItemHasInput(item));
  filled.sort((a, b) => {
    const aDay = Number(a.dueDay) || 99;
    const bDay = Number(b.dueDay) || 99;
    return aDay - bDay || String(a.title || "").localeCompare(String(b.title || ""), "ko");
  });
  rows.splice(0, rows.length, ...filled, ...empty);
  return rows;
}

function moneyItemHasInput(item = {}) {
  return Boolean(item.title?.trim() || item.amount || item.dueDay || item.memo?.trim());
}

function sanitizeMoneyInput(value = "") {
  const source = String(value || "").replace(/,/g, "").replace(/[^\d.-]/g, "");
  if (!source || source === "-" || source === "." || source === "-.") return source;
  return source;
}

function sanitizeDueDayInput(value = "") {
  const source = String(value || "").replace(/[^\d]/g, "");
  if (!source) return "";
  const day = Math.min(31, Math.max(1, Number(source)));
  return Number.isFinite(day) ? String(day) : "";
}

function formatMoneyInputValue(value = "", visible = true) {
  if (!visible) return value || "";
  const source = String(value || "").replace(/,/g, "");
  if (!source || source === "-" || source === "." || source === "-.") return source;
  const number = Number(source);
  if (!Number.isFinite(number)) return value;
  return number.toLocaleString("ko-KR");
}

function normalizeFixedMoneyStartDates(rows = []) {
  const today = iso(todayInPlanner());
  rows.forEach((item) => {
    if (!item.startDate && moneyItemHasInput(item)) item.startDate = today;
  });
}

function fixedMoneyTaskWindow() {
  const start = todayInPlanner();
  const end = addMonthsClamped(start, 1);
  return { start: iso(start), end: iso(end) };
}

function addMonthsClamped(date, months) {
  const source = new Date(date);
  source.setHours(0, 0, 0, 0);
  const targetYear = source.getFullYear();
  const targetMonth = source.getMonth() + months;
  const lastDay = new Date(targetYear, targetMonth + 1, 0).getDate();
  return new Date(targetYear, targetMonth, Math.min(source.getDate(), lastDay));
}

function fixedMoneyTaskMonthKeys() {
  const window = fixedMoneyTaskWindow();
  const start = parseDate(window.start);
  const end = parseDate(window.end);
  const keys = [];
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  const endMonth = new Date(end.getFullYear(), end.getMonth(), 1);
  while (cursor <= endMonth) {
    keys.push(monthKey(cursor));
    cursor.setMonth(cursor.getMonth() + 1, 1);
  }
  return keys;
}

function relinkAllMoneyTasks() {
  state.finance ||= createFinanceState();
  normalizeFinanceState(state.finance);
  Object.entries(state.finance.months || {}).forEach(([key, rows]) => {
    rows.forEach((item) => linkMoneyItemToTask(item, key));
  });
  state.finance.fixed.forEach((item) => linkFixedMoneyItemToTasks(item));
}

function isFinanceTaskDeletedForDate(linkId = "", dayKey = "") {
  if (!linkId || !dayKey) return false;
  const deleted = state.days?.[dayKey]?.deletedFinanceTaskIds;
  return Array.isArray(deleted) && deleted.some((id) => String(id) === String(linkId));
}

function markFinanceTaskDeletedForDate(linkId = "", dayKey = iso(selectedDate)) {
  if (!linkId || !dayKey) return false;
  const day = ensureDay(dayKey);
  normalizeDeletedFinanceTaskIds(day);
  if (day.deletedFinanceTaskIds.includes(String(linkId))) return false;
  day.deletedFinanceTaskIds.push(String(linkId));
  return true;
}

function ensureMoneyTasksReflected() {
  return syncMoneyTaskLinks();
}

function syncMoneyTaskLinks() {
  state.finance ||= createFinanceState();
  normalizeFinanceState(state.finance);
  const expectedLinks = buildExpectedMoneyTaskLinks();
  // Relink first: stale cleanup must not discard the completion record when
  // the ledger's due date changes.
  let changed = false;
  expectedLinks.forEach((link) => {
    if (isFinanceTaskDeletedForDate(link.id, link.date)) return;
    const existing = findFinanceLinkedTaskAt(link.id, link.date);
    if (existing) {
      if (syncTaskTimeHintToSchedule(existing.task, existing.day, { dayKey: link.date })) changed = true;
      return;
    }
    linkMoneyItemToTask(link.item, link.monthKey, link.id, link.fixed);
    changed = true;
  });
  return removeStaleMoneyTasks(expectedLinks) || changed;
}

function buildExpectedMoneyTaskLinks() {
  const links = new Map();
  Object.entries(state.finance.months || {}).forEach(([key, rows]) => {
    rows.forEach((item) => {
      const targetDate = getMoneyItemDate(item, key);
      if (!item.title?.trim() || !targetDate) return;
      links.set(item.id, { id: item.id, item, monthKey: key, date: targetDate, fixed: false });
    });
  });
  (state.finance.fixed || []).forEach((item) => {
    if (!item.title?.trim() || !Number(item.dueDay)) return;
    fixedMoneyTaskMonthKeys().forEach((key) => {
      if (!isFixedMoneyActiveForMonth(item, key)) return;
      const targetDate = getMoneyItemDate(item, key);
      const id = `${item.id}-${key}`;
      links.set(id, { id, item, monthKey: key, date: targetDate, fixed: true });
    });
  });
  return links;
}

function removeStaleMoneyTasks(expectedLinks) {
  let changed = false;
  Object.entries(state.days || {}).forEach(([dayKey, day]) => {
    priorities.forEach(([priority]) => {
      const tasks = day.tasks?.[priority] || [];
      const filtered = tasks.filter((task) => {
        if (task.financeSeriesDeletedFrom && dayKey < task.financeSeriesDeletedFrom) return true;
        if (isHistoricalFixedMoneyTask(task, dayKey) && !isFinanceTaskDeletedForDate(task.financeItemId, dayKey)) return true;
        if (!task.financeItemId) {
          const keepLegacy = shouldKeepLegacyFixedMoneyTask(task, dayKey);
          if (!keepLegacy) {
            clearTaskScheduleLinkForInactive(task, day);
            changed = true;
          }
          return keepLegacy;
        }
        const expected = expectedLinks.get(task.financeItemId);
        const keep = Boolean(expected && expected.date === dayKey && !isFinanceTaskDeletedForDate(task.financeItemId, dayKey));
        if (!keep) {
          clearTaskScheduleLinkForInactive(task, day);
          changed = true;
        }
        return keep;
      });
      if (filtered.length !== tasks.length) day.tasks[priority] = filtered;
    });
  });
  return changed;
}

function shouldKeepLegacyFixedMoneyTask(task = {}, dayKey = "") {
  const title = getLegacyFixedMoneyTaskTitle(task.text);
  if (!title) return true;
  return (state.finance?.fixed || []).some((item) => {
    if (!item.title?.trim()) return false;
    if (!sameMoneyTitle(item.title, title)) return false;
    const key = monthKey(parseDate(dayKey));
    return getMoneyItemDate(item, key) === dayKey
      && (dayKey < fixedMoneyTaskWindow().start || isFixedMoneyActiveForMonth(item, key));
  });
}

function getLegacyFixedMoneyTaskTitle(text = "") {
  const value = String(text || "").trim();
  const match = value.match(/^자금\s*확인\s*\(매월\)\s*:\s*(.+)$/);
  if (!match) return "";
  return normalizeMoneyTitle(match[1].replace(/\s+[0-9,.-]+원?$/, ""));
}

function sameMoneyTitle(a = "", b = "") {
  return normalizeMoneyTitle(a) === normalizeMoneyTitle(b);
}

function normalizeMoneyTitle(value = "") {
  return String(value || "")
    .replace(/\s+/g, " ")
    .replace(/[0-9,.-]+원?$/g, "")
    .trim();
}

function hasFinanceLinkedTask(linkId = "") {
  if (!linkId) return false;
  return Object.values(state.days || {}).some((day) =>
    priorities.some(([priority]) => (day.tasks?.[priority] || []).some((task) => task.financeItemId === linkId)),
  );
}

function hasFinanceLinkedTaskAt(linkId = "", dayKey = "") {
  return Boolean(findFinanceLinkedTaskAt(linkId, dayKey));
}

function findFinanceLinkedTaskAt(linkId = "", dayKey = "") {
  if (!linkId || !dayKey) return null;
  const day = state.days?.[dayKey];
  if (!day) return null;
  for (const [priority] of priorities) {
    const task = (day.tasks?.[priority] || []).find((candidate) => candidate.financeItemId === linkId);
    if (task) return { day, task, priority };
  }
  return null;
}

function openMoneyFromFinanceTask(financeItemId = "") {
  if (!financeItemId) return;
  state.finance ||= createFinanceState();
  normalizeFinanceState(state.finance);
  let targetMonth = "";
  Object.entries(state.finance.months || {}).some(([key, rows]) => {
    if (!rows.some((item) => item.id === financeItemId)) return false;
    targetMonth = key;
    return true;
  });
  if (!targetMonth) {
    const fixedItem = (state.finance.fixed || []).find((item) => financeItemId.startsWith(`${item.id}-`));
    if (fixedItem) targetMonth = financeItemId.slice(fixedItem.id.length + 1);
  }
  if (targetMonth) selectedFinanceMonth = targetMonth;
  showView("notes");
  renderAll();
  window.requestAnimationFrame(() => document.getElementById("view-notes")?.scrollIntoView({ block: "start" }));
}

function isHistoricalFixedMoneyTask(task, dayKey) {
  if (!task.financeItemId || dayKey >= fixedMoneyTaskWindow().start) return false;
  if (task.carryoverSourceDate || task.carryoverForkFrom) return false;
  return (state.finance?.fixed || []).some((item) => task.financeItemId === `${item.id}-${dayKey.slice(0, 7)}`);
}

function findMoneyTaskToPreserve(linkId, targetDate) {
  const candidates = Object.entries(state.days || {})
    .sort(([a], [b]) => Number(b === targetDate) - Number(a === targetDate) || a.localeCompare(b))
    .flatMap(([, day]) => priorities.flatMap(([priority]) =>
      (day.tasks?.[priority] || []).filter((task) => task.financeItemId === linkId).map((task) => ({ task, priority })),
    ));
  if (!candidates.length) return null;
  const task = clonePlannerValue(candidates[0].task);
  candidates.slice(1).forEach((candidate) => mergeDuplicateDailyTaskState(task, candidate.task));
  return { task, priority: task.priority || candidates[0].priority };
}

function linkMoneyItemToTask(item, key, linkId = item.id, fixed = false) {
  const targetDate = getMoneyItemDate(item, key);
  const preserved = findMoneyTaskToPreserve(linkId, targetDate);
  removeFinanceLinkedTask(linkId);
  if (!targetDate || !item.title?.trim()) {
    item.taskDate = "";
    return;
  }
  if (isFinanceTaskDeletedForDate(linkId, targetDate)) {
    item.taskDate = targetDate;
    return;
  }
  const targetDay = ensureDay(targetDate);
  const targetPriority = preserved && ["A", "B", "C"].includes(preserved.priority)
    ? preserved.priority : item.type === "수입" ? "B" : "A";
  const taskText = buildMoneyTaskText(item, fixed);
  const task = preserved?.task || setTaskCompletionState({ id: newTaskId(), text: "", status: "미완료", priorityUnset: false }, false);
  task.text = taskText;
  // Ledger rows do not own the daily task's completion / delegation lifecycle.
  // Only initialize that lifecycle for a genuinely new occurrence.
  if (!preserved) {
    task.status = isTaskCompleted(item) ? "완료" : "미완료";
    setTaskCompletionState(task, isTaskCompleted(item));
  }
  task.id ||= newTaskId();
  if (!preserved) task.priorityUnset = false;
  task.priority = targetPriority;
  task.financeItemId = linkId;
  if (!Number.isFinite(Number(task.order))) assignTaskOrder(targetDay, task);
  targetDay.tasks[targetPriority].push(task);
  syncTaskTimeHintToSchedule(task, targetDay, { dayKey: targetDate });
  item.taskDate = targetDate;
}

function linkFixedMoneyItemToTasks(item) {
  if (!item.title?.trim() || !Number(item.dueDay)) {
    removeFinanceLinkedTask(item.id, true);
    return;
  }
  fixedMoneyTaskMonthKeys().forEach((key) => {
    if (isFixedMoneyActiveForMonth(item, key)) linkMoneyItemToTask(item, key, `${item.id}-${key}`, true);
  });
  removeStaleMoneyTasks(buildExpectedMoneyTaskLinks());
}

function isFixedMoneyActiveForMonth(item, key) {
  const targetDate = getMoneyItemDate(item, key);
  if (!targetDate) return false;
  const window = fixedMoneyTaskWindow();
  if (targetDate < window.start || targetDate > window.end) return false;
  if (item.startDate && targetDate < item.startDate) return false;
  if (item.repeatEndMode !== "date" || !item.repeatEndDate) return true;
  return targetDate <= item.repeatEndDate;
}

function removeFinanceLinkedTask(linkId, prefix = false) {
  if (!linkId) return false;
  let changed = false;
  Object.values(state.days || {}).forEach((day) => {
    if (!day?.tasks) return;
    priorities.forEach(([priority]) => {
      const tasks = day.tasks[priority] || [];
      day.tasks[priority] = tasks.filter((task) => {
        if (!task.financeItemId) return true;
        const shouldRemove = prefix ? task.financeItemId.startsWith(`${linkId}-`) : task.financeItemId === linkId;
        if (!shouldRemove) return true;
        clearTaskScheduleLinkForInactive(task, day);
        changed = true;
        return false;
      });
    });
  });
  return changed;
}

function getMoneyItemDate(item, key) {
  const dueDay = Number(item.dueDay);
  if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) return "";
  const [year, month] = key.split("-").map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  return `${year}-${pad(month)}-${pad(Math.min(dueDay, lastDay))}`;
}

function buildMoneyTaskText(item, fixed = false) {
  const amount = moneyAmountsVisible() && item.amount ? ` ${formatMoneyInputValue(item.amount, true)}` : "";
  return `자금 확인${fixed ? "(매월)" : ""}: ${item.title.trim()}${amount}`;
}

function parseMoneyAmount(value) {
  const number = Number(String(value || "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(number) ? number : 0;
}

function formatMoneyAmount(value) {
  if (!value) return "0";
  return value.toLocaleString("ko-KR");
}

function getDayTasks(key) {
  // Resolve saved monthly rules in calendars too, before a day is first opened.
  // The rule is the recurrence source; no finite future horizon is prefilled.
  ensureMonthlyRepeatOccurrencesForDate(key);
  const day = state.days[key];
  if (!day) return [];
  normalizeDayTasks(day, key);
  applyDeletedDailyTaskIdentities(day, key);
  dedupeDailyTaskCopies(day, key);
  return priorities
    .flatMap(([priority]) => day.tasks[priority].map((task, index) => ({ ...task, priority, date: key, index })))
    .sort((a, b) => {
      const activeDelta = Number(isActiveTaskSlot(b)) - Number(isActiveTaskSlot(a));
      if (activeDelta) return activeDelta;
      return getTaskOrder(a) - getTaskOrder(b) || a.index - b.index;
    });
}

function getDayTaskSnapshots(key) {
  const day = state.days?.[key];
  if (!day?.tasks) return [];
  return priorities
    .flatMap(([priority]) => (day.tasks[priority] || []).map((task, index) => ({ ...task, priority, date: key, index })))
    .sort((a, b) => {
      const activeDelta = Number(isActiveTaskSlot(b)) - Number(isActiveTaskSlot(a));
      if (activeDelta) return activeDelta;
      return getTaskOrder(a) - getTaskOrder(b) || a.index - b.index;
    });
}

function invalidateCarryoverTaskCache() {
  carryoverTaskCache = { key: "", version: "", items: [] };
  carryoverTaskCacheByDate.clear();
  carryoverSuppressionCacheByDate.clear();
}

function carryoverTaskCacheVersion() {
  const dayCount = Object.keys(state.days || {}).length;
  return `${plannerMutationSeq}:${lastServerUpdatedAt || ""}:${dayCount}`;
}

function cloneCarryoverTaskList(items = []) {
  return items.map((item) => ({ ...item }));
}

function getCarryoverTasks(date) {
  const currentKey = iso(date);
  if (!shouldShowCarryoversForDate(currentKey)) return [];
  // A due occurrence still exists when its day was never opened on a device.
  // Generate it only after that date has passed, never in a future preview.
  ensureDueMonthlyRepeatOccurrences(currentKey);
  const version = carryoverTaskCacheVersion();
  if (carryoverTaskCache.key === currentKey && carryoverTaskCache.version === version) {
    return cloneCarryoverTaskList(carryoverTaskCache.items);
  }
  const cached = carryoverTaskCacheByDate.get(currentKey);
  if (cached?.version === version) {
    carryoverTaskCache = { key: currentKey, version, items: cloneCarryoverTaskList(cached.items) };
    return cloneCarryoverTaskList(cached.items);
  }
  const candidates = Object.keys(state.days)
    .filter((key) => key < currentKey)
    .sort()
    .flatMap((key) => getDayTaskSnapshots(key))
    .filter((task) => {
      if (!task.text) return false;
      normalizeTask(task);
      const completedKey = task.carryoverDoneDate || "";
      const deletedFrom = task.carryoverDeletedFrom || "";
      if (deletedFrom && deletedFrom <= currentKey) return false;
      if (isTaskDeletedFromDate(task, currentKey)) return false;
      if (completedKey && completedKey < currentKey) return false;
      if (task.status === "연기") return false;
      if (!shouldCarryRepeatTask(task, currentKey)) return false;
      return !isTaskResolvedForDate(task, currentKey) && ["미완료", "진행중"].includes(task.status);
    });
  let items = [];
  if (candidates.length) {
    // Keep the index scoped to this calculation so edits cannot leave stale
    // parent references. Resolved-only histories need no suppression index.
    const tasksById = createPlannerTaskLookup(state);
    const suppressedIdentities = buildCarryoverSuppressionSet(currentKey, tasksById);
    const openTasks = candidates.filter((task) => !isCarryoverIdentitySuppressed(task, suppressedIdentities, tasksById));
    items = dedupeCarryoverTasks(openTasks, tasksById);
  }
  carryoverTaskCache = { key: currentKey, version, items: cloneCarryoverTaskList(items) };
  carryoverTaskCacheByDate.set(currentKey, { version, items: cloneCarryoverTaskList(items) });
  pruneCarryoverCache(carryoverTaskCacheByDate);
  return cloneCarryoverTaskList(items);
}

function buildCarryoverSuppressionSet(currentKey = iso(selectedDate), tasksById = null) {
  const version = carryoverTaskCacheVersion();
  const cached = carryoverSuppressionCacheByDate.get(currentKey);
  if (cached?.version === version) return new Set(cached.items);
  const suppressed = new Set();
  if (!isValidIsoDate(currentKey)) return suppressed;
  Object.keys(state.days || {})
    .filter((key) => key <= currentKey)
    .sort()
    .forEach((key) => {
      const day = state.days?.[key];
      if (day) {
        normalizeDeletedCarryoverTaskIdentities(day).forEach((identity) => suppressed.add(identity));
      }
      getDayTaskSnapshots(key).forEach((task) => {
        if (!task?.text || !shouldSuppressOpenCarryoverCandidate(task, currentKey)) return;
        getCarryoverSuppressionIdentityValues(task, task.priority, task.date || key, tasksById).forEach((identity) => suppressed.add(identity));
      });
    });
  carryoverSuppressionCacheByDate.set(currentKey, { version, items: Array.from(suppressed) });
  pruneCarryoverCache(carryoverSuppressionCacheByDate);
  return suppressed;
}

function pruneCarryoverCache(cache, maxEntries = 18) {
  if (!cache || cache.size <= maxEntries) return;
  const deleteCount = cache.size - maxEntries;
  Array.from(cache.keys()).slice(0, deleteCount).forEach((key) => cache.delete(key));
}

function shouldSuppressOpenCarryoverCandidate(task = {}, currentKey = iso(selectedDate)) {
  if ((task.date || "") === currentKey && String(task.text || "").trim()) return true;
  const completedKey = task.carryoverDoneDate || "";
  if (completedKey && completedKey < currentKey) return true;
  if (isTaskDeletedFromDate(task, currentKey)) return true;
  if (isTaskResolvedForDate(task, currentKey)) return true;
  return false;
}

function getCarryoverIdentityValues(task = {}, tasksById = null) {
  return [getCarryoverTaskIdentity(task, tasksById), getCarryoverSemanticIdentity(task)].filter(Boolean);
}

function isCarryoverIdentitySuppressed(task = {}, suppressedIdentities = new Set(), tasksById = null) {
  if (!suppressedIdentities?.size) return false;
  return getCarryoverSuppressionIdentityValues(task, task.priority, task.date || task.carryoverSourceDate || iso(selectedDate), tasksById)
    .some((identity) => suppressedIdentities.has(identity));
}

function getCarryoverTaskIdentity(task = {}, tasksById = null) {
  const postponeRoot = task.postponedFrom || task.postponeId || "";
  if (postponeRoot) return `postpone:${postponeRoot}`;
  if (task.repeatId) return `repeat:${repeatRuleForTask(task)?.frequency === "monthly" ? task.repeatId : String(task.repeatId).replace(/-\d{4}-\d{2}-\d{2}$/, "")}`;
  if (task.financeItemId) return `money:${task.financeItemId}`;
  if (task.projectTaskId) return `project:${task.projectTaskId}`;
  const taskRoot = getTaskCarryoverRootKey(task, "", tasksById);
  if (taskRoot) return `task:${taskRoot}`;
  return `text:${normalizeSearchText(task.text || "")}:${task.priority || ""}`;
}

function getCarryoverSemanticIdentity(task = {}) {
  const text = normalizeSearchText(task.text || "");
  if (!text) return "";
  if (task.financeItemId) return `money-text:${text}`;
  if (task.repeatId) return `repeat-text:${repeatRuleForTask(task)?.frequency === "monthly" ? task.repeatId : String(task.repeatId).replace(/-\d{4}-\d{2}-\d{2}$/, "")}:${text}`;
  if (task.projectTaskId) return `project-text:${task.projectTaskId}:${text}`;
  if (task.postponedFrom || task.postponeId) return `postpone-text:${task.postponedFrom || task.postponeId}:${text}`;
  if (task.carryoverForkFrom || task.carryoverSourceDate || task.date) return `task-text:${text}`;
  return `task-text:${text}:${task.priority || task.originalPriority || ""}`;
}

function shouldPreferCarryoverCandidate(next = {}, current = {}) {
  const nextDate = next.date || "";
  const currentDate = current.date || "";
  if (nextDate !== currentDate) return nextDate > currentDate;
  return getTaskOrder(next) > getTaskOrder(current);
}

function dedupeCarryoverTasks(tasks = [], tasksById = null) {
  const byIdentity = new Map();
  const taskIdentities = new Map();
  tasks.forEach((task) => {
    const identities = [getCarryoverTaskIdentity(task, tasksById), getCarryoverSemanticIdentity(task)].filter(Boolean);
    const existing = identities.map((identity) => byIdentity.get(identity)).find(Boolean);
    if (!existing || shouldPreferCarryoverCandidate(task, existing)) {
      if (existing) {
        (taskIdentities.get(existing) || []).forEach((identity) => {
          if (byIdentity.get(identity) === existing) byIdentity.delete(identity);
        });
        taskIdentities.delete(existing);
      }
      identities.forEach((identity) => byIdentity.set(identity, task));
      taskIdentities.set(task, identities);
    }
  });
  return Array.from(new Set(byIdentity.values()));
}

function shouldShowCarryoversForDate(key = iso(selectedDate)) {
  if (!isValidIsoDate(key)) return false;
  return key <= iso(todayInPlanner());
}

function isCarryoverCompletedOn(task, key = iso(selectedDate)) {
  return Boolean(task?.carryoverDoneDate && task.carryoverDoneDate === key);
}

function countTasksForDay(key) {
  return getDayTasks(key).filter((task) => task.text).length;
}

function escapeAttr(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function showView(name, { render = true } = {}) {
  if (name === "memos") selectedMemoKey = "";
  if (name === "sheets") name = "day";
  const previousView = document.querySelector(".view.active")?.id?.replace("view-", "") || "";
  document.body.dataset.activeView = name;
  document.body.classList.toggle("day-view-active", name === "day");
  if (name === "projects" && previousView !== "projects") projectDetailOpen = false;
  if (name === "sheets" && previousView !== "sheets") sheetDetailOpen = false;
  if (name !== "day") closeDailyCalendar();
  if (name !== "week") closeWeekCalendar();
  if (name !== "month") closeMonthPicker();
  document.querySelectorAll(".tab").forEach((item) => item.classList.toggle("active", item.dataset.view === name));
  document.querySelectorAll("[data-top-view]").forEach((item) => item.classList.toggle("is-active", item.dataset.topView === name));
  document.querySelectorAll(".view").forEach((item) => item.classList.toggle("active", item.id === `view-${name}`));
  if (name === "day") positionDaySwipe(previousView === "day" ? currentDayPanel : "main", previousView !== "day");
  keepActiveTopViewVisible(name);
  scheduleClassicViewportFit();
  if (render) queueActiveViewRender({ forceLists: name === "day" }, 32);
}

function keepActiveTopViewVisible(name) {
  const strip = document.querySelector(".quick-strip");
  const button = document.querySelector(`[data-top-view="${name}"]`);
  if (!strip || !button || window.innerWidth > 1366) return;
  window.requestAnimationFrame(() => {
    button.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  });
}

function collectSearchResults(query) {
  const terms = getSearchTerms(query);
  const results = [];
  const labels = getSearchResultLabels();
  const push = (type, label, text, date = "") => {
    if (matchesSearchText(`${label} ${text} ${date}`, terms)) results.push({ type, label, text, date });
  };
  push("foundation", labels.myWhy, state.foundation.mission);
  state.foundation.values.forEach((value, index) => push("foundation", `${labels.value} ${index + 1}`, value));
  state.foundation.roles.forEach((role) => {
    push("foundation", `${labels.role} ${role.role}`, role.goal);
    push("foundation", `${labels.recharge} ${role.role}`, role.renewal);
  });
  state.year.goals.forEach((value, index) => push("year", `${labels.yearGoal} ${index + 1}`, value));
  state.year.future.forEach((value, index) => push("year", `${labels.futureList} ${index + 1}`, value));
  Object.entries(state.months).forEach(([key, month]) => {
    push("month", `${key} ${labels.monthFocus}`, month.focus, `${key}-01`);
    month.projects.forEach((value, index) => push("month", `${key} ${labels.project} ${index + 1}`, value, `${key}-01`));
  });
  Object.entries(state.weeks).forEach(([key, week]) => {
    week.priorities?.forEach((item, index) => push("week", `${key} ${labels.weekFocus} ${index + 1}`, item.text, key));
    week.compass.forEach((item) => {
      normalizeCompassItem(item);
      push("week", `${key} ${item.role}`, item.goal, key);
      item.actions.forEach((action, index) => push("week", `${key} ${item.role} ${labels.action} ${index + 1}`, action, key));
    });
  });
  state.repeats?.priorityTasks?.forEach((rule, index) => {
    push("notes", `${labels.repeatingTask} ${index + 1}`, rule.text);
  });
  Object.entries(state.days).forEach(([key, day]) => {
    getDayTasks(key).forEach((task) => push("day", `${key} ${task.priority}`, task.text, key));
    Object.entries(day.appointments).forEach(([slot, text]) => push("day", `${key} ${slot}`, text, key));
    if (day.weather?.summary) {
      push("day", `${key} 날씨`, `${day.weather.label || ""} ${day.weather.summary || ""} ${day.weather.temp ?? ""} ${day.weather.advice || ""}`, key);
    }
    ["memoTitle", "memo", "record", "wins", "carry", "lesson"].forEach((field) => push("memos", `${key} ${labels.dayFields[field] || field}`, day[field], key));
  });
  Object.entries(state.finance?.months || {}).forEach(([key, rows]) => {
    rows.forEach((item, index) => push("notes", `${key} 자금 ${index + 1} ${item.type} ${item.category || ""} ${item.status}`, `${item.title} ${item.amount} ${item.dueDay} ${item.category || ""} ${item.memo}`, `${key}-01`));
  });
  state.finance?.fixed?.forEach((item, index) => push("notes", `반복 지출 ${index + 1} ${item.type} ${item.category || ""} ${item.status}`, `${item.title} ${item.amount} ${item.dueDay} ${item.category || ""} ${item.memo}`));
  push("notes", "경영자 메모", state.finance?.issueMemo || "");
  push("notes", "이번 달 판단", state.finance?.decisionMemo || "");
  state.notes.projects.forEach((value, index) => push("notes", `프로젝트 ${index + 1}`, value));
  state.notes.references.forEach((value, index) => push("notes", `참고 ${index + 1}`, value));
  push("notes", "자유 노트", state.notes.freeform);
  state.projects?.items?.forEach((project, index) => {
    push("projects", `프로젝트 ${index + 1} ${project.status}`, `${project.title} ${project.owner} ${project.goal} ${project.nextAction} ${project.notes}`, project.dueDate || project.endDate);
    project.finances?.forEach((item, financeIndex) => {
      push("projects", `프로젝트 자금 ${index + 1}-${financeIndex + 1} ${item.type}`, `${item.title} ${item.amount} ${item.probability} ${item.timing} ${item.memo}`, project.dueDate || project.endDate);
    });
  });
  return results.slice(0, 80);
}

function buildLocalQuestionAnswer(query) {
  const question = normalizeSearchText(query);
  if (!question) return "";
  const key = iso(selectedDate);
  const weekStart = startOfWeek(selectedDate);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  const isKo = getAppLanguage() === "ko";
  const wantsWeek = /이번\s*주|주간|week/.test(question);
  const wantsToday = /오늘|금일|today/.test(question);
  const wantsMoney = /money|자금|돈|카드|지출|수입|이자|대금|입금|납부|상환/.test(question);
  const wantsProject = /프로젝트|project/.test(question);
  const wantsSchedule = /일정|시간|언제|다음|schedule|when/.test(question);
  const wantsTask = /업무|할\s*일|해야|중요|우선|task|todo|뭐|무엇/.test(question);
  const terms = getSearchTerms(query);
  const lines = [];

  const addLine = (line) => {
    const value = String(line || "").trim();
    if (value && !lines.includes(value)) lines.push(value);
  };

  if (wantsToday || wantsTask || wantsSchedule) {
    const day = ensureDay(key);
    const tasks = getDayTasks(key).filter((task) => task.text?.trim() && !shouldStrikeTask(task));
    const appointments = Object.entries(day.appointments || {})
      .filter(([, text]) => String(text || "").trim())
      .sort(([a], [b]) => timeToMinutes(a) - timeToMinutes(b));
    tasks.slice(0, 5).forEach((task) => addLine(`${formatShortDate(selectedDate)} ${task.priority || "?"} · ${stripTaskTimeText(task.text)}`));
    appointments.slice(0, 5).forEach(([time, text]) => addLine(`${formatShortDate(selectedDate)} ${time} · ${stripTaskTimeText(text)}`));
  }

  if (wantsWeek) {
    const week = ensureWeek(weekKey(selectedDate));
    (week.priorities || [])
      .filter((item) => item?.text && !item.done)
      .slice(0, 5)
      .forEach((item) => addLine(`${formatShortDate(weekStart)}~${formatShortDate(weekEnd)} · ${item.text}`));
    for (let i = 0; i < 7 && lines.length < 8; i += 1) {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + i);
      getDayTasks(iso(date))
        .filter((task) => task.text?.trim() && !shouldStrikeTask(task))
        .slice(0, 2)
        .forEach((task) => addLine(`${formatShortDate(date)} ${task.priority || "?"} · ${stripTaskTimeText(task.text)}`));
    }
  }

  if (wantsMoney) {
    const moneyRows = [];
    Object.entries(state.finance?.months || {}).forEach(([month, rows]) => {
      rows.forEach((item) => {
        if (item?.title) moneyRows.push({ date: `${month}-${pad(Number(item.dueDay) || 1)}`, item, fixed: false });
      });
    });
    (state.finance?.fixed || []).forEach((item) => {
      if (item?.title) moneyRows.push({ date: item.taskDate || key, item, fixed: true });
    });
    moneyRows
      .filter(({ item, date }) => matchesSearchText(`${item.title} ${item.category || ""} ${item.amount || ""} ${date}`, terms) || wantsMoney)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)))
      .slice(0, 6)
      .forEach(({ date, item, fixed }) => {
        const amountText = item.amount ? ` ${formatMoneyAmount(parseMoneyAmount(item.amount))}` : "";
        const repeatText = fixed ? " 반복" : "";
        addLine(`${date} Money · ${item.title}${amountText}${repeatText}`);
      });
  }

  if (wantsProject) {
    (state.projects?.items || [])
      .filter((project) => project.status !== "완료")
      .slice(0, 6)
      .forEach((project) => {
        const actionText = project.nextAction ? ` / 다음 행동: ${project.nextAction}` : "";
        addLine(`${project.status} · ${projectTitle(project)}${actionText}`);
      });
  }

  if (!lines.length) {
    collectSearchResults(query).slice(0, 5).forEach((result) => {
      addLine(`${result.date || result.type} · ${result.label}: ${String(result.text || "").slice(0, 52)}`);
    });
  }

  if (!lines.length) return "";
  const heading = isKo ? "앱 기록 기준 요약" : "Planner summary";
  return `${heading}\n${lines.slice(0, 8).map((line) => `- ${line}`).join("\n")}`;
}

function getSearchResultLabels() {
  if (getAppLanguage() === "ko") {
    return {
      myWhy: "나의 기준",
      value: "가치",
      role: "역할",
      recharge: "회복",
      yearGoal: "연간 목표",
      futureList: "대기 목록",
      monthFocus: "월간 초점",
      project: "프로젝트",
      weekFocus: "금주의 주요일정",
      action: "핵심행동",
      repeatingTask: "반복 우선업무",
      dayFields: {
        memoTitle: "메모 제목",
        memo: "메모",
        record: "일일 기록",
        wins: "완료/성과",
        carry: "내일로 넘길 일",
        lesson: "개선할 점",
      },
    };
  }
  return {
    myWhy: "My Why",
    value: "Value",
    role: "Role",
    recharge: "Recharge",
    yearGoal: "Year Goal",
    futureList: "Future List",
    monthFocus: "Month Focus",
    project: "Project",
    weekFocus: "Week Focus",
    action: "Action",
    repeatingTask: "Repeating Task",
    dayFields: {
      memoTitle: "Memo Title",
      memo: "Memo",
      record: "Daily Record",
      wins: "Wins",
      carry: "Carry Forward",
      lesson: "Lesson",
    },
  };
}

function getSearchTerms(query) {
  const normalized = normalizeSearchText(query);
  const terms = normalized
    .split(/\s+/)
    .map((term) => term.replace(/(했나요|인가요|일까요|인가|이지|나요|어요|으로|에서|에게|에는|은|는|이|가|을|를|의|도|와|과|로|에|날)$/g, ""))
    .filter((term) => term && !["언제", "어디", "무엇", "뭐", "찾아", "검색", "알려줘", "날짜", "날"].includes(term));
  return terms.length ? [...new Set(terms)] : [normalized].filter(Boolean);
}

function normalizeSearchText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[?？!！.,，。]/g, " ")
    .replace(/간\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function matchesSearchText(text, terms) {
  if (!terms.length) return false;
  const normalized = normalizeSearchText(text);
  const compact = normalized.replace(/\s+/g, "");
  return terms.every((term) => {
    const compactTerm = term.replace(/\s+/g, "");
    return normalized.includes(term) || compact.includes(compactTerm) || compact.includes(compactTerm.replace(/기$/g, ""));
  });
}

async function requestAiSearchAnswer(value) {
  const question = value.trim();
  if (!question) return;
  const context = buildPlannerAiContext();
  const identityKey = coachingIdentityKey(context.identity);
  const owner = getAuthSession()?.email, dateKey = iso(selectedDate);
  const sequence = requestAiSearchAnswer.sequence = (requestAiSearchAnswer.sequence || 0) + 1;
  const current = () => sequence === requestAiSearchAnswer.sequence && owner === getAuthSession()?.email && !isLocked && !isPrivacyBlind && dateKey === iso(selectedDate) && identityKey === coachingIdentityKey();
  const localAnswer = buildLocalQuestionAnswer(question);
  aiSearch = { query: question, answer: localAnswer, loading: true, error: "", identity: context.identity, source: "local" };
  showView("search");
  renderSearch();
  try {
    const session = getAuthSession();
    const response = await fetch("/api/ask", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {}),
      },
      body: JSON.stringify({ question, context }),
    });
    const payload = await response.json().catch(() => ({}));
    if (owner !== getAuthSession()?.email) return;
    const detail = payload.detail ? ` (${String(payload.detail).slice(0, 180)})` : "";
    const hint = payload.hint ? ` · ${payload.hint}` : "";
    if (!response.ok) throw new Error(`${payload.error || "AI 답변을 받아오지 못했습니다."}${detail}${hint}`);
    if (!current()) {
      if (sequence === requestAiSearchAnswer.sequence) aiSearch = {query: question, answer: "나의 기준이나 선택 날짜가 바뀌었습니다. 다시 질문해주세요.", loading: false, error: ""};
      return renderSearch();
    }
    aiSearch = { query: question, answer: payload.answer || "AI 답변이 비어 있습니다.", loading: false, error: "", identity: context.identity, identityBasis: payload.identityBasis, identityReviewRequired: payload.identityReviewRequired === true, source: "remote" };
  } catch (error) {
    if (owner !== getAuthSession()?.email) return;
    if (!current()) {
      if (sequence === requestAiSearchAnswer.sequence) aiSearch = {query: question, answer: "나의 기준이 바뀌었습니다. 다시 질문해주세요.", loading: false, error: ""};
      return renderSearch();
    }
    aiSearch = {
      query: question,
      answer: localAnswer,
      loading: false,
      identity: context.identity, source: "local",
      error: localAnswer ? "" : `${error.message || "AI 연결 오류"} · 배포 환경에서는 OPENAI_API_KEY와 /api/ask 설정을 확인하세요.`,
    };
  }
  renderSearch();
}

function buildPlannerAiContext() {
  const key = iso(selectedDate);
  const day = ensureDay(key);
  const tasks = getDayTasks(key)
    .filter((task) => task.text)
    .slice(0, 20)
    .map((task) => ({
      priority: task.priority,
      text: task.text,
      status: task.status,
      done: Boolean(task.done),
    }));
  const appointments = Object.entries(day.appointments || {})
    .filter(([, text]) => String(text || "").trim())
    .slice(0, 20)
    .map(([time, text]) => ({ time, text }));
  return {
    identity: buildCoachingIdentity(),
    date: formatDate(selectedDate),
    yearGoals: (state.year?.goals || []).filter(Boolean).slice(0, 8),
    monthProjects: (ensureMonth().projects || []).filter(Boolean).slice(0, 8),
    weeklyPriorities: (ensureWeek().priorities || []).filter((item) => item.text).slice(0, 5),
    tasks,
    appointments,
    memo: {
      dayMemo: day.memo || "",
      dayRecord: day.record || "",
      wins: day.wins || "",
      carry: day.carry || "",
      lesson: day.lesson || "",
    },
    carryovers: getCarryoverTasks(selectedDate).slice(0, 10).map((task) => ({
      priority: task.priority,
      text: task.text,
      date: task.date,
    })),
  };
}

function renderSearch() {
  const node = el("searchResults");
  if (!node) return;
  node.innerHTML = "";
  const results = searchQuery ? collectSearchResults(searchQuery) : [];
  if (aiSearch.query) {
    const staleIdentity = aiSearch.identity && coachingIdentityKey(aiSearch.identity) !== coachingIdentityKey();
    const answerText = aiSearch.loading
      ? (aiSearch.answer || "AI가 플래너 내용을 읽고 답변을 준비하고 있습니다.")
      : (aiSearch.error || aiSearch.answer);
    const card = document.createElement("article");
    card.className = `search-result ai-answer ${aiSearch.loading ? "is-loading" : ""}`;
    card.innerHTML = `
      <strong>AI 답변</strong>
      <small>${escapeAttr(aiSearch.query)}</small>
      <p>${escapeAttr(staleIdentity ? "나의 기준이 바뀌었습니다. 다시 질문해주세요." : answerText)}</p>
      ${!staleIdentity && aiSearch.identityReviewRequired ? '<small class="identity-answer-basis">나의 기준과 맞는지 확인이 필요한 답변입니다.</small>' : ""}
      ${staleIdentity ? "" : aiSearch.source === "remote" ? renderIdentityBasisHtml(aiSearch.identity, aiSearch.identityBasis) : '<small class="identity-answer-basis">기기 내 규칙으로 만든 참고 답변</small>'}
    `;
    node.appendChild(card);
  } else if (!searchQuery) {
    const card = document.createElement("article");
    card.className = "search-result ai-answer";
    card.innerHTML = `
      <strong>AI 답변 대기</strong>
      <small>검색/질문 칸에 문장으로 질문을 입력하세요.</small>
      <p>예: “소풍간 날이 언제이지?”처럼 물으면 플래너 기록을 기준으로 답변합니다.</p>
    `;
    node.appendChild(card);
  } else {
    const localAnswer = buildLocalQuestionAnswer(searchQuery);
    if (localAnswer) {
      const card = document.createElement("article");
      card.className = "search-result ai-answer local-answer";
      card.innerHTML = `
        <strong>질문 해석</strong>
        <small>${escapeAttr(searchQuery)}</small>
        <p>${escapeAttr(localAnswer)}</p>
      `;
      node.appendChild(card);
    }
  }
  if (!results.length) {
    const empty = document.createElement("div");
    empty.className = "search-result";
    empty.innerHTML = `<strong>검색 결과 없음</strong><small>업무, 목표, 기록, 일정 내용을 검색할 수 있습니다.</small>`;
    node.appendChild(empty);
    renderSidebar();
    return;
  }
  results.forEach((result) => {
    const item = document.createElement("article");
    item.className = "search-result";
    item.innerHTML = `<strong>${result.label}</strong><small>${escapeAttr(result.text).slice(0, 160)}</small><button type="button">열기</button>`;
    item.querySelector("button").onclick = () => {
      if (result.date) selectedDate = parseDate(result.date);
      showView(result.type);
      if (result.type === "memos" && result.date) selectedMemoKey = iso(parseDate(result.date));
      renderAll();
    };
    node.appendChild(item);
  });
  renderSidebar();
}

function exportPlanner() {
  downloadTextFile(
    JSON.stringify(createPlannerBackupEnvelope(), null, 2),
    `beyond-work-backup-${iso(todayInPlanner())}.beyondwork.json`,
    "application/json"
  );
}

function createPlannerBackupEnvelope() {
  return {
    format: "beyond-work-planner-backup",
    version: 2,
    exportedAt: new Date().toISOString(),
    account: getAuthSession()?.email || "",
    selectedDate: iso(selectedDate),
    state,
  };
}

const plannerFeatureRegistry = new Map();
const plannerFeatureLoads = new Map();

function registerPlannerFeature(name, implementation) {
  plannerFeatureRegistry.set(name, implementation);
}

async function openPlannerOutput(context = getActiveViewName()) {
  try {
    if (isLocked || isPrivacyBlind) throw new Error("잠금을 해제한 뒤 출력해주세요.");
    const feature = await loadPlannerFeature("output");
    await feature.open(context);
  } catch (error) {
    window.alert(error?.message || "출력 화면을 열지 못했습니다. 원본은 변경하지 않았습니다.");
  }
}

function loadPlannerFeature(name) {
  if (plannerFeatureRegistry.has(name)) return Promise.resolve(plannerFeatureRegistry.get(name));
  if (plannerFeatureLoads.has(name)) return plannerFeatureLoads.get(name);
  const pending = new Promise((resolve, reject) => {
    let script;
    let timer;
    let settled = false;
    const finish = (error) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (script) script.onload = script.onerror = null;
      if (error) {
        script?.remove();
        reject(error);
      } else {
        resolve(plannerFeatureRegistry.get(name));
      }
    };
    const unavailable = () => new Error("내보내기를 불러올 수 없습니다. 다시 시도해 주세요.");
    try {
      const manifest = JSON.parse(el("plannerFeatureAssets")?.textContent || "{}");
      // Cached HTML from before the split has no manifest. Keep its export
      // entry points working while the versioned HTML is refreshed normally.
      const reference = manifest[name]?.script
        || (name === "workbook" ? "./features/workbook.js?v=20261213a" : "");
      if (!reference?.startsWith("./")) throw unavailable();
      const url = new URL(reference, document.baseURI);
      if (url.origin !== window.location.origin) throw unavailable();
      script = document.createElement("script");
      script.src = url.href;
      script.async = true;
      script.dataset.plannerFeature = name;
      script.onload = () => finish(plannerFeatureRegistry.has(name) ? null : unavailable());
      script.onerror = () => finish(unavailable());
      timer = window.setTimeout(() => finish(unavailable()), 10000);
      document.head.appendChild(script);
    } catch (error) {
      finish(unavailable());
    }
  });
  plannerFeatureLoads.set(name, pending);
  pending.catch(() => {
    if (plannerFeatureLoads.get(name) === pending) plannerFeatureLoads.delete(name);
  });
  return pending;
}

async function createPlannerWorkbookFile() {
  const feature = await loadPlannerFeature("workbook");
  return feature.createFile();
}

async function exportPlannerWorkbook() {
  try {
    const file = await createPlannerWorkbookFile();
    downloadTextFile(file.content, file.filename, file.contentType);
  } catch (error) {
    window.alert(error?.message || "내보내기를 불러올 수 없습니다. 다시 시도해 주세요.");
  }
}

function downloadTextFile(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function parsePlannerImportPayload(rawText) {
  const text = String(rawText || "").trim();
  if (!text) throw new Error("빈 파일입니다.");
  if (text.startsWith("PK")) {
    throw new Error("현재 가져오기는 앱에서 내보낸 Excel(.xls) 백업 파일을 사용해야 합니다. 일반 .xlsx 파일은 지원하지 않습니다.");
  }
  if (text.startsWith("<")) {
    const doc = new DOMParser().parseFromString(text, "text/html");
    const cells = Array.from(doc.querySelectorAll("td, th"));
    const marker = cells.find((cell) => cell.textContent.trim() === "BEYOND_WORK_BACKUP_JSON");
    const dataCell = marker?.nextElementSibling || marker?.parentElement?.children?.[1];
    if (!dataCell) throw new Error("복원 데이터가 없는 Excel 파일입니다.");
    return JSON.parse(dataCell.textContent || "{}");
  }
  return JSON.parse(text);
}

function importPlanner(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = parsePlannerImportPayload(reader.result);
      const importedState = parsed?.format === "beyond-work-planner-backup" ? parsed.state : parsed;
      if (!importedState?.foundation || !importedState?.year || !importedState?.days) throw new Error("Invalid planner file");
      if (!hasPlannerContent(importedState)) {
        window.alert("가져오기 파일에 저장할 플래너 내용이 없습니다. 현재 데이터는 유지됩니다.");
        return;
      }
      if (isDangerousPlannerImport(importedState)) {
        window.alert("현재 플래너보다 내용이 현저히 적은 파일입니다. 데이터 보호를 위해 가져오기를 중단했습니다.");
        return;
      }
      const currentAccount = getAuthSession()?.email || "";
      const importedAccount = parsed?.account || "";
      if (currentAccount && importedAccount && currentAccount !== importedAccount) {
        const proceed = window.confirm(`이 백업은 ${importedAccount} 계정에서 만든 파일입니다. 현재 계정 ${currentAccount}에 가져올까요?`);
        if (!proceed) return;
      }
      if (!window.confirm("이 파일의 내용으로 플래너를 가져올까요? 현재 저장된 내용은 보호 규칙을 통과한 경우에만 바뀝니다.")) return;
      captureUndo("백업 파일 가져오기");
      state = migrateState(importedState);
      selectedSheetId = state.customSheets.activeId;
      saveCriticalPlannerAction("가져온 백업 DB 저장 중");
      renderAll();
      showUndoNotice("백업을 가져왔습니다. DB 저장 상태를 확인해주세요.");
    } catch (error) {
      alert(error?.message || "가져오기 파일을 읽을 수 없습니다.");
    } finally {
      event.target.value = "";
    }
  };
  reader.onerror = () => {
    alert("백업 파일을 읽지 못했습니다. 현재 데이터는 유지됩니다.");
    event.target.value = "";
  };
  reader.readAsText(file);
}

function renderAll(options = {}) {
  ensureMonth();
  ensureWeek();
  ensureDay();
  const shouldSyncMoneyLater = options.syncMoney !== false;
  renderActiveViewSections({
    forceLists: options.forceLists !== false,
    syncMoney: Boolean(options.syncMoney),
    preEnsured: true,
  });
  if (options.background) queueBackgroundViewRender(options.backgroundDelay || 1800);
  queuePlannerMaintenance({
    syncMoney: shouldSyncMoneyLater,
    backup: options.backup !== false,
  });
}

function getActiveViewName() {
  return document.body.dataset.activeView
    || document.querySelector(".view.active")?.id?.replace("view-", "")
    || "day";
}

function renderActiveViewSections(options = {}) {
  if (!initialServerHydrationFinished) return;
  if (!options.preEnsured) {
    ensureMonth();
    ensureWeek();
    ensureDay();
  }
  if (options.syncMoney && syncMoneyTaskLinks() && canPersistDerivedState()) saveState({ fastSave: true });
  renderSidebar();
  const activeView = getActiveViewName();
  if (activeView === "foundation") renderFoundation();
  else if (activeView === "year") renderYear();
  else if (activeView === "month") renderMonth();
  else if (activeView === "week") renderWeek();
  else if (activeView === "projects") renderProjects();
  else if (activeView === "notes") renderNotes();
  else if (activeView === "memos") renderMemos();
  else if (activeView === "search") renderSearch();
  else if (activeView === "coach") renderCoach(activeCoachSection);
  else renderDay({ forceLists: options.forceLists, preserveFocusedText: options.preserveFocusedText });
  renderWeatherChip();
  normalizePrimaryNavigationLabels();
  updateSettingsTabState();
  updateStickyPanelTop();
}

function renderBackgroundViewSections() {
  if (isAnyPlannerInputEditing()) {
    queueBackgroundViewRender(1600);
    return;
  }
  // Keep startup responsive: do not pre-render hidden heavy sections on boot.
  // Projects, Memo archives, Money, Sheets, and Settings render when opened.
  // The server/database remains the source of truth; this only avoids extra DOM work.
  renderWeatherChip();
  normalizePrimaryNavigationLabels();
  updateSettingsTabState();
  updateStickyPanelTop();
  checkScheduledBackupEmail();
}

function queueBackgroundViewRender(delay = 650) {
  window.clearTimeout(backgroundRenderTimer);
  backgroundRenderTimer = window.setTimeout(() => {
    scheduleIdleTask(renderBackgroundViewSections, 900);
  }, delay);
}

function queuePlannerMaintenance(options = {}, delay = 2200) {
  window.clearTimeout(plannerMaintenanceTimer);
  plannerMaintenanceTimer = window.setTimeout(() => {
    scheduleIdleTask(() => {
      if (isAnyPlannerInputEditing()) {
        queuePlannerMaintenance(options, 1600);
        return;
      }
      if (options.syncMoney && syncMoneyTaskLinks() && canPersistDerivedState()) {
        saveState({ fastSave: true });
      }
      if (options.backup !== false) checkScheduledBackupEmail();
    }, 1400);
  }, delay);
}

function mergeActiveRenderOptions(previous, next) {
  return {
    ...previous,
    ...next,
    forceLists: Boolean(previous.forceLists || next.forceLists),
    syncMoney: Boolean(previous.syncMoney || next.syncMoney),
  };
}

function queueActiveViewRender(options = {}, delay = 48) {
  pendingActiveViewRenderOptions = mergeActiveRenderOptions(pendingActiveViewRenderOptions, options);
  window.clearTimeout(activeViewRenderTimer);
  if (activeViewRenderFrame && typeof window.cancelAnimationFrame === "function") {
    window.cancelAnimationFrame(activeViewRenderFrame);
    activeViewRenderFrame = 0;
  }
  activeViewRenderTimer = window.setTimeout(() => {
    const pendingOptions = pendingActiveViewRenderOptions;
    pendingActiveViewRenderOptions = {};
    const run = () => {
      activeViewRenderFrame = 0;
      renderActiveViewSections(pendingOptions);
    };
    if (typeof window.requestAnimationFrame === "function") {
      activeViewRenderFrame = window.requestAnimationFrame(run);
    } else {
      run();
    }
  }, delay);
}

function renderDailyDateFallback() {
  const dayTitle = el("dayTitle");
  if (!dayTitle) return;
  const formattedDate = formatDate(selectedDate);
  dayTitle.textContent = formattedDate;
  dayTitle.classList.remove("has-date-weather");
  dayTitle.setAttribute("data-full-date", formattedDate);
  el("dailyCalendarToggle")?.setAttribute("aria-label", `${formattedDate}, 달력에서 날짜 선택`);
}

function renderCriticalDailyShell() {
  try {
    renderDailyDateTitle();
  } catch {
    renderDailyDateFallback();
  }
  try {
    renderDailyTodayButton();
  } catch {
    // The date row must stay visible even if the optional today button fails.
  }
  try {
    const day = ensureDay();
    const key = iso(selectedDate);
    const carryovers = getCarryoverTasks(parseDate(key));
    const { done, total } = getDailyCompletionSummary(day, key, carryovers);
    const completion = el("dailyCompletion");
    if (completion) completion.textContent = `${done}/${total}`;
    renderDailyPulse(day, getDayTasks(key), carryovers, { done, total });
  } catch {
    const completion = el("dailyCompletion");
    if (completion && completion.textContent === "0/0") completion.textContent = "0/0";
  }
}

function renderStartupFrame(options = {}) {
  try { ensureMonth(); } catch {}
  try { ensureWeek(); } catch {}
  try { ensureDay(); } catch {}
  if (options.syncMoney) {
    try {
      if (syncMoneyTaskLinks() && canPersistDerivedState()) saveState({ fastSave: true });
    } catch {}
  }
  try { renderSidebar(); } catch {}
  try {
    renderDay({ forceLists: Boolean(options.forceLists) });
  } catch {
    renderCriticalDailyShell();
  }
  if (!options.skipWeather) {
    try { renderWeatherChip(); } catch {}
  }
  try { normalizePrimaryNavigationLabels(); } catch {}
  try { updateSettingsTabState(); } catch {}
  try { updateStickyPanelTop(); } catch {}
}

function renderHydratedTodayFrame() {
  selectedDate = todayInPlanner();
  selectedFinanceMonth = monthKey(selectedDate);
  currentDayPanel = "main";
  daySwipeKey = "";
  showView("day", { render: false });
  renderStartupFrame({ forceLists: true });
  queuePlannerMaintenance({ syncMoney: true, backup: true }, 2600);
  stabilizeDaySwipePosition("main");
}

function scheduleIdleTask(callback, timeout = 1200) {
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(callback, { timeout });
    return;
  }
  window.setTimeout(callback, 0);
}

function setBootMessage(message) {
  const node = el("bootMessage");
  if (node) node.textContent = message;
}

function startBootBrandMotion() {
  try {
    localStorage.setItem(DAILY_OPENING_SEEN_KEY, iso(todayInPlanner()));
  } catch {
    // An optional opening marker must not delay the server-backed planner.
  }
  const video = el("bootBrandVideo");
  if (!video) return;
  video.muted = true;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
    video.pause();
    return;
  }
  video.hidden = false;
  video.onerror = () => { video.hidden = true; };
  const playback = video.play();
  playback?.catch(() => { video.hidden = true; });
}

function hideBootScreen() {
  const boot = el("bootScreen");
  if (!boot || boot.classList.contains("is-hidden")) return;
  el("bootBrandVideo")?.pause();
  boot.classList.add("is-hidden");
  document.querySelector(".app-header")?.removeAttribute("inert");
  document.querySelector(".app-shell")?.removeAttribute("inert");
  window.setTimeout(() => boot.remove(), 120);
}

function showBootLoadFailure() {
  window.clearTimeout(bootSlowTimer);
  el("bootBrandVideo")?.pause();
  setBootMessage("오늘 일정을 불러오지 못했습니다. 연결을 확인하고 다시 시도하세요.");
  el("bootScreen")?.classList.add("is-load-failed");
  const retry = el("bootRetryButton");
  if (retry) retry.hidden = false;
}

async function finishInitialServerHydration() {
  startBootBrandMotion();
  const retry = el("bootRetryButton");
  if (retry) retry.hidden = true;
  el("bootScreen")?.classList.remove("is-load-failed");
  setBootMessage("오늘 일정을 불러오는 중");
  bootSlowTimer = window.setTimeout(() => setBootMessage("오늘 일정 확인에 시간이 걸리고 있습니다"), 1200);
  await hydrateServerState();
  if (!getAuthSession()?.accessToken || !accountSaveReady || !saveStatus.ready) {
    showBootLoadFailure();
    return;
  }
  renderHydratedTodayFrame();
  initialServerHydrationFinished = true;
  window.clearTimeout(bootSlowTimer);
  setBootMessage("최신 내용을 반영했습니다");
  hideBootScreen();
  window.setTimeout(maybeShowDailyOpeningMessage, 420);
  scheduleIdleTask(() => setupWeather({ persist: true }), 1800);
  window.setInterval(queuePassiveServerPull, 15000);
}

async function setup() {
  const retry = el("bootRetryButton");
  if (retry) retry.onclick = () => window.location.reload();
  resumePendingPlannerSave();
  setupGlobalInputEditingGuard();
  setupSelectors();
  setupTabs();
  selectedDate = todayInPlanner();
  currentDayPanel = "main";
  daySwipeKey = "";
  showView("day", { render: false });
  hydrateWeatherFromCache();
  renderWeatherChip();
  window.addEventListener("pagehide", persistDisplayCache);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) persistDisplayCache();
  });
  if (retry) retry.onclick = () => finishInitialServerHydration().catch(showBootLoadFailure);
  // Date-navigation slices remain optional after the first complete DB read.
  await finishInitialServerHydration();
}

function initializePlannerCachedState() {
  const cachedPlannerState = loadCachedPlannerState();
  if (cachedPlannerState) {
    state = cachedPlannerState;
    selectedSheetId = state.customSheets.activeId;
  }
}

initializePlannerCachedState();

setup().catch(() => {
  showBootLoadFailure();
});
