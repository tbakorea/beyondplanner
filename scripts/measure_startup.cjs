// Isolated synthetic browser measurements. No production URL or account allowed.
const { chromium, webkit, expect } = require('@playwright/test');
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { plannerAssets } = require('./planner-assets.cjs');
const root = path.resolve(__dirname, '..');
const args = {};
for (let i=2;i<process.argv.length;i+=2) {
  assert(process.argv[i].startsWith('--') && process.argv[i+1], 'Use --name value arguments');
  args[process.argv[i].slice(2)] = process.argv[i+1];
}
const samples = Number(args.samples || 10);
assert(Number.isInteger(samples) && samples>=2 && samples<=30, 'samples must be 2..30');
const port = Number(args.port || 8766);
assert(Number.isInteger(port) && port>1024 && port<65536);
const appRoot = path.resolve(args['app-root'] || root);
const base = `http://127.0.0.1:${port}`;
const output = path.resolve(args.output || 'test-results/startup-measurements.json');
const profiles = {
  desktop: {browser:'chromium', viewport:{width:1366,height:900}},
  'iphone-compact': {browser:'webkit',viewport:{width:390,height:844},isMobile:true,hasTouch:true},
  'iphone-large': {browser:'webkit',viewport:{width:430,height:932},isMobile:true,hasTouch:true},
  ipad: {browser:'webkit',viewport:{width:768,height:1024},isMobile:true,hasTouch:true},
  'mac-webkit': {browser:'webkit',viewport:{width:1440,height:900}},
};
const selected = (args.profiles || 'desktop').split(',');
selected.forEach(name=>assert(profiles[name],`Unknown profile: ${name}`));
const fixtures = (args.fixtures || 'short,year').split(',');
fixtures.forEach(name=>assert(['short','year'].includes(name)));
const day='2026-11-29', epoch=Date.parse(day+'T12:00:00+09:00');
const session={email:'performance-fixture@example.test',provider:'supabase',accessToken:'isolated-fixture-only',tier:'ceo',expiresAt:4102444800};
function fixture(name) {
  const state={days:{},weeks:{},months:{}};
  if(args['identity-profile']==='yes') {
    state.profile={personaType:'ceo',personaCustom:'여러 현장 운영',goals:'QA 측정 검토',decisionPrinciples:'무리한 약속 금지',currentChallenges:'위임과 검토',coachingStyle:'짧고 명확하게',energyWindow:'오전'};
    state.foundation={mission:'핵심 결정에 집중',values:['책임','지속성'],roles:[{role:'대표',goal:'핵심 결정',renewal:''}]};
    state.year={goals:['QA 측정 검토']};
  }
  for(let offset=0;offset<(name==='year'?365:1);offset++) {
    const key=new Date(Date.parse(day+'T12:00:00Z')-offset*86400000).toISOString().slice(0,10);
    state.days[key]={tasks:{A:Array.from({length:20},(_,i)=>({
      id:`perf-${key}-${i}`,text:`QA 측정 업무 ${String(i+1).padStart(2,'0')}`,
      status:offset?'완료':'미완료',done:Boolean(offset),...(offset?{completedDate:key}:{}),
    })),B:[],C:[]},appointments:offset?{}:{'10:00':'QA 측정 일정'}};
  }
  return state;
}
const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
const manifest={};
for(const asset of plannerAssets(appRoot)) {
  const content=fs.readFileSync(asset.file);
  manifest[asset.name]={bytes:content.length,sha256:sha(content)};
}
const report={schemaVersion:1,createdAt:new Date().toISOString(),appCommit:execFileSync('git',['rev-parse','HEAD'],{cwd:appRoot,encoding:'utf8'}).trim(),
  environment:{platform:os.platform(),arch:os.arch(),node:process.version,channel:args.channel||'bundled',cpuThrottle:1,timezone:'Asia/Seoul'},
  conditions:{samples,fixtureDate:day,serverDelayMs:0,network:'loopback HTTP; no network throttling',
    cache:'cold = empty context; warm = one priming navigation then reload; no request routing',
    pageMotion:'no-preference',productionData:false,identityProfile:args['identity-profile']==='yes'},manifest,fixtureHashes:Object.fromEntries(fixtures.map(name=>[name,sha(JSON.stringify(fixture(name)))])),groups:[],comparisons:[]};

// Observe the real app rather than instrumenting production code or mocking its
// clock/timers. Only Date is offset to keep fixtures on a fixed planner day.
function probe({session,epoch}) {
  const NativeDate=Date, offset=epoch-NativeDate.now();
  class FixtureDate extends NativeDate {
    constructor(...values){super(...(values.length?values:[NativeDate.now()+offset]));}
    static now(){return NativeDate.now()+offset;}
  }
  window.Date=FixtureDate;
  localStorage.setItem('beyondWorkAuthSession.v1',JSON.stringify(session));
  const p=window.__startupProbe={longTasksSupported:false,longTasks:[]};
  try {new PerformanceObserver(list=>p.longTasks.push(...list.getEntries().map(e=>({start:e.startTime,duration:e.duration}))))
    .observe({type:'longtask',buffered:true});p.longTasksSupported=true;}catch{}
  let activeAction=null;
  document.addEventListener('pointerdown',event=>{
    const target=event.target.closest?.('#taskBoard .task-cycle,[data-top-view="week"],[data-view="week"]');
    if(target) {activeAction=target.matches('.task-cycle')?'checkbox':'week';p[activeAction+'StartMs']=performance.now();}
  },true);
  document.addEventListener('keydown',event=>{
    if(event.key!=='Enter'||event.isComposing||!event.target.matches?.('#taskBoard .task-text-input'))return;
    p.enterStartMs=performance.now();p.enterHiddenNodes=0;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{p.enterPaintMs=performance.now()-p.enterStartMs;}));
  },true);
  const observer=new MutationObserver(records=>{
    if(p.enterStartMs&&!p.enterPaintMs)for(const record of records){
      if(record.type==='childList'&&['monthCalendar','weekDays'].includes(record.target.id))p.enterHiddenNodes+=record.addedNodes.length;
    }
    const boot=document.getElementById('bootScreen');
    if(!p.bootHiddenMs && boot?.classList.contains('is-hidden'))p.bootHiddenMs=performance.now();
    if(p.bootHiddenMs && !boot && !p.bootRemovedMs)p.bootRemovedMs=performance.now();
    const input=document.querySelector('#taskBoard .task-text-input');
    if(p.bootHiddenMs && !p.firstUsableMs && !p.paintQueued && input && !document.querySelector('.app-shell')?.hasAttribute('inert')) {
      p.paintQueued=true;
      requestAnimationFrame(()=>requestAnimationFrame(()=>{p.firstUsableMs=performance.now();}));
    }
    if(activeAction==='checkbox' && !p.checkboxPaintMs && document.querySelector('#taskBoard .task-row.done')) {
      activeAction=null;requestAnimationFrame(()=>requestAnimationFrame(()=>{p.checkboxPaintMs=performance.now()-p.checkboxStartMs;}));
    }
    if(p.checkboxStartMs && !p.saveAckMs && document.getElementById('headerSaveClock')?.dataset.saveState==='saved'
      && document.querySelector('#taskBoard .task-row.done'))p.saveAckMs=performance.now()-p.checkboxStartMs;
    if(activeAction==='week' && document.getElementById('view-week')?.classList.contains('active')) {
      activeAction=null;requestAnimationFrame(()=>requestAnimationFrame(()=>{p.weekPaintMs=performance.now()-p.weekStartMs;}));
    }
  });
  observer.observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['class','inert','data-save-state']});
}
const quantile=(values,q)=>{const sorted=values.slice().sort((a,b)=>a-b);return sorted[Math.ceil(q*sorted.length)-1];};
function summarize(rows) {
  return Object.fromEntries(['firstUsableMs','bootHiddenMs','dbRequestStartMs','dbResponseEndMs','dbTransferMs','afterDbUsableMs','checkboxPaintMs','saveAckMs','enterPaintMs','enterHiddenNodes','weekPaintMs','longTaskMs','requestCount','encodedBytes','transferredBytes']
    .map(key=>{const values=rows.map(row=>row[key]).filter(Number.isFinite);return[key,values.length?{median:quantile(values,.5),p75:quantile(values,.75),max:Math.max(...values)}:null];}));
}
async function json(endpoint,body) {
  const response=await fetch(base+endpoint,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
  assert(response.ok,`Fixture ${endpoint}: ${response.status}`);return response.json();
}
let server, browser;
async function main() {
  server=spawn(args.python||'python3',[path.join(root,'tests/browser/server.py')],{
    env:{...process.env,PLANNER_QA_ROOT:appRoot,PLANNER_QA_PORT:String(port)},stdio:['ignore','ignore','pipe']});
  let errors='';server.stderr.on('data',data=>{errors+=data;});
  for(let i=0;i<60;i++) {
    if(server.exitCode!==null)throw new Error(`Fixture server exited: ${errors}`);
    try {
      const info=await json('/qa/info');
      assert(info.fixture && info.pid===server.pid && info.staticRoot===fs.realpathSync(appRoot),'Port is occupied by another server');
      break;
    }catch(error){if(i===59)throw error;await new Promise(resolve=>setTimeout(resolve,100));}
  }
  for(const name of selected) {
    const {browser:engine,...options}=profiles[name];
    browser=await ({chromium,webkit}[engine]).launch({headless:true,...(engine==='chromium'&&args.channel?{channel:args.channel}:{})});
    report.environment[name]={engine,version:browser.version(),...options};
    for(const kind of fixtures) {
      const groups={cold:[],warm:[]};
      for(let iteration=0;iteration<samples;iteration++)for(const cache of iteration%2?['warm','cold']:['cold','warm']) {
        await json('/qa/reset',{});
        const snapshot=await json('/qa/snapshot');
        const seeded=await json('/api/state',{state:fixture(kind),baseUpdatedAt:snapshot.updatedAt});assert(seeded.ok&&!seeded.stale);
        const context=await browser.newContext({...options,timezoneId:'Asia/Seoul',reducedMotion:'no-preference',serviceWorkers:'block'});
        try {
          await context.addInitScript(probe,{session,epoch});
          const page=await context.newPage();
          const errors=[];page.on('pageerror',error=>errors.push(error.message));
          let requests=[];page.on('request',request=>requests.push(request));
          await page.goto(base+'/dashboard/index.html',{waitUntil:'domcontentloaded'});
          await page.waitForFunction(()=>window.__startupProbe?.firstUsableMs,null,{timeout:15000});
          if(cache==='warm') {
            requests=[];
            await page.reload({waitUntil:'domcontentloaded'});
            await page.waitForFunction(()=>window.__startupProbe?.firstUsableMs,null,{timeout:15000});
          }
          await expect(page.locator('#taskBoard .task-text-input').first()).toHaveValue('QA 측정 업무 01');
          const startup=await page.evaluate(()=>{
            const p=window.__startupProbe;
            const resources=performance.getEntriesByType('resource').filter(r=>r.startTime<=p.firstUsableMs);
            const db=resources.find(r=>new URL(r.name).pathname==='/api/state');
            if(!db?.responseEnd)throw new Error('Canonical database response timing missing');
            const navigation=performance.getEntriesByType('navigation')[0];
            return {timeOrigin:performance.timeOrigin,firstUsableMs:p.firstUsableMs,bootHiddenMs:p.bootHiddenMs,
              dbRequestStartMs:db.requestStart,dbResponseEndMs:db.responseEnd,dbTransferMs:db.responseEnd-db.requestStart,
              afterDbUsableMs:p.firstUsableMs-db.responseEnd,longTaskMs:p.longTasksSupported?p.longTasks.filter(e=>e.start<=p.firstUsableMs).reduce((sum,e)=>sum+e.duration,0):null,
              encodedBytes:resources.reduce((sum,r)=>sum+r.encodedBodySize,0)+navigation.encodedBodySize,
              transferredBytes:resources.reduce((sum,r)=>sum+r.transferSize,0)+navigation.transferSize};
          });
          startup.requestCount=requests.filter(request=>request.timing().startTime-startup.timeOrigin<=startup.firstUsableMs).length;
          delete startup.timeOrigin;
          assert(startup.afterDbUsableMs>=0,'Only canonical DB data may become interactive');
          await page.locator('#taskBoard .task-cycle').first().click();
          await page.waitForFunction(()=>window.__startupProbe.checkboxPaintMs && window.__startupProbe.saveAckMs,null,{timeout:15000});
          const saved=await json('/qa/snapshot');
          assert(saved.state.days[day].tasks.A[0].done,'Checkbox must be acknowledged in the fixture store');
          const input=page.locator('#taskBoard .task-text-input').first();
          await input.fill('QA 측정 입력');
          await input.press('Enter');
          await page.waitForFunction(()=>window.__startupProbe.enterPaintMs,null,{timeout:15000});
          await expect(page.locator('#headerSaveClock')).toHaveAttribute('data-save-state','saved');
          const edited=await json('/qa/snapshot');
          assert(edited.state.days[day].tasks.A.some(t=>t.text==='QA 측정 입력'&&t.done),'Enter edit must retain its acknowledged completion');
          const week=page.locator('[data-top-view="week"]:visible,[data-view="week"]:visible').first();
          await week.click();
          await page.waitForFunction(()=>window.__startupProbe.weekPaintMs,null,{timeout:15000});
          const interaction=await page.evaluate(()=>{const p=window.__startupProbe;return{checkboxPaintMs:p.checkboxPaintMs,saveAckMs:p.saveAckMs,enterPaintMs:p.enterPaintMs,enterHiddenNodes:p.enterHiddenNodes,weekPaintMs:p.weekPaintMs};});
          assert.deepEqual(errors,[],'App must not throw during measurement');
          groups[cache].push({...startup,...interaction});
        } finally {await context.close();}
      }
      for(const cache of ['cold','warm']) {
        const group={profile:name,fixture:kind,cache,samples:groups[cache],summary:summarize(groups[cache])};
        report.groups.push(group);
        console.log(`${name} ${kind} ${cache}: usable p50=${group.summary.firstUsableMs.median.toFixed(1)}ms p75=${group.summary.firstUsableMs.p75.toFixed(1)}ms`);
      }
    }
    await browser.close();browser=null;
  }
  if(args.baseline) {
    const baseline=JSON.parse(fs.readFileSync(args.baseline,'utf8'));
    assert(samples>=baseline.conditions.samples,'Do not reduce the sample count for a release comparison');
    assert.deepEqual(report.fixtureHashes,baseline.fixtureHashes,'Comparison requires identical fixtures');
    assert.equal(report.environment.platform,baseline.environment.platform,'Do not compare different operating systems');
    assert.equal(report.environment.arch,baseline.environment.arch);
    assert.equal(report.environment.channel,baseline.environment.channel);
    for(const name of selected)assert.deepEqual(report.environment[name],baseline.environment[name],'Browser/version/profile must match');
    for(const group of report.groups) {
      const previous=baseline.groups.find(row=>row.profile===group.profile&&row.fixture===group.fixture&&row.cache===group.cache);
      assert(previous,'Baseline group missing');
      for(const metric of ['firstUsableMs','afterDbUsableMs','checkboxPaintMs','enterPaintMs','weekPaintMs'])for(const percentile of ['median','p75']) {
        const before=previous.summary[metric][percentile],after=group.summary[metric][percentile];
        const limit=before+Math.max(percentile==='median'?50:80,before*(percentile==='median'?.1:.15));
        report.comparisons.push({profile:group.profile,fixture:group.fixture,cache:group.cache,metric,percentile,before,after,limit,passed:after<=limit});
      }
    }
  }
}
main().then(()=>{
  fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
  console.log(`Report: ${output}`);
  if(report.comparisons.some(check=>!check.passed)){console.error('Performance regression threshold exceeded');process.exitCode=1;}
}).catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{
  if(browser)await browser.close();
  if(server)server.kill('SIGTERM');
});
