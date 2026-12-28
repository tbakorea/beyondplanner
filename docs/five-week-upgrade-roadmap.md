# Five-week Sunday upgrade roadmap

Authorized on 2026-11-27. The user requested one incremental upgrade each Sunday
for five weeks, careful review to prevent regressions, and commit/push of verified
changes. The user is satisfied with the current opening speed; preserve it.

Repository: `/Users/jeongdaepyo/projects/Planner/비욘드 플래너`

Schedule: Sundays at 09:00 Asia/Seoul, from 2026-11-29 through 2026-12-27.
Initial product baseline: `e5c4440` (opening v3, clearer save clock).

## Cross-review additions for execution

The 2026-11-28 Claude/Codex cross-review keeps the five-step direction and calls
for measurable startup budgets, complete CI protection, staged promotion and
recovery, and a test-loader preparation before splitting the large scripts.
The user's existing authorization for these weekly changes and commit/push is
valid; it does not require an `AGENTS.md` exception or repetitive approval.

- Step 1 starts with the protocol in
  [performance/startup-measurement.md](performance/startup-measurement.md), an
  unchanged-product baseline and repeatability check, and the missing CI guards.
  No production behavior change is necessary without measured redundant work.
- Step 2 records existing feature entry points and checks their accessibility
  before/after rearranging controls. Keep advanced features and records reachable.
- Step 3 first prepares and validates the source-loading test harness separately;
  then extracts bounded functionality while preserving dependency order, cache
  versions and explicit load-failure recovery. Do not weaken existing assertions
  in the same change that moves their implementation.
- Each run uses an isolated candidate worktree and branch. Pass local checks and
  remote regression/browser CI before deployment-branch promotion. Record provider
  Preview status and any access limits, then verify the actual production release.
  Handle confirmed regressions using targeted code revert and ordinary push;
  never use a DB restore or forced push as a deployment rollback.
- Define each step's bounded completion evidence before implementation. Preserve
  failed candidates in their own branch and record the failure, without claiming
  incomplete work is done or combining several stages to meet the calendar.

The first scheduler trigger arrived at `2026-11-29T09:00:49Z`, which is **18:00
KST**, not the intended 09:00. The remaining four Sundays have been corrected to
UTC 00:00 (= 09:00 KST), ending 2026-12-27. This is a schedule correction, not a
new or extended development period. Expiration means **2026-12-28 00:00 KST or
later**, not merely passing a scheduled Sunday morning. A non-Sunday delayed
invocation must not begin a new product release; retain the unfinished stage for
the next planned Sunday and accurately record a missed run.

## Release sequence and progress

| Step | Earliest Sunday | Scope | Status |
| --- | --- | --- | --- |
| 1 | 2026-11-29 | Measure performance and remove proven redundant work | Released — see run log |
| 2 | 2026-12-06 | Simplify Today, navigation and settings | Released — see run log |
| 3 | 2026-12-13 | Split JavaScript/CSS and lighten feature loading | Released — see run log |
| 4 | 2026-12-20 | Optimize input, row updates and repeated calculations | Released — see run log |
| 5 | 2026-12-27 | Cross-device acceptance, regressions and final polish | Released — see run log |

For every run, add a dated entry below recording scope, the starting commit,
evidence, changes, checks, outstanding issues and deployment outcome. Use one
release commit with the title prefix `Upgrade step N:` so it can be located
without embedding a commit's own hash in its contents. Mark a step Released
only when its implementation and required checks passed and its commit was
pushed; report production deployment verification separately and accurately.

## Common constraints

- Read `AGENTS.md` and `docs/mobile-qa-routine.md` before work. Fetch and inspect
  current Git history and worktree state. Preserve unrelated or unfinished work;
  isolate the release when necessary. Never force-push or discard user edits.
- Do at most one roadmap step per Sunday and never advance before its earliest
  date. Repeated triggers on the same Sunday must not produce another release.
  If a preceding step is unfinished, continue that step instead of skipping it
  or combining several steps into one large update.
- Maintain today's satisfying opening speed. Preserve immediate entry when
  canonical database data is ready, silent inline video, poster fallback and
  reduced-motion behavior. Add no mandatory video dwell time. Assess cold and
  warm startup separately; compare the same fixtures, browsers and conditions.
- Keep planner data authoritative in the server/database. Inspect API/Supabase
  paths before persistence changes. Preserve task IDs, completion, deletion,
  recurrence, carryovers and genuine pending edits. Protect against stale device
  resumes, repeated conflicts and out-of-order responses. Use isolated fixtures;
  do not manipulate a live account or perform destructive data migrations.
- Keep Money, projects, coaching and existing records accessible. Simplification
  means clearer hierarchy and fewer competing controls, with appropriate entry
  points for advanced features. Do not silently remove existing capabilities.
- Keep each change small enough to review. Review the final diff, run JavaScript
  syntax checks and `git diff --check`, and select meaningful regression tests
  for the changed paths. After persistence/merge changes run the JavaScript
  regression suites and Python state/atomic-save tests. For layout/input/loading
  changes test iPhone 390x844 and 430x932, iPad 768x1024, desktop Chrome and Mac
  Safari/WebKit. Include landscape when affected. Verify real fixture save,
  reload and independent browser contexts where relevant.
- Treat existing boot-brand tests, startup-with-history tests, resume/conflict
  tests and save/restore tests as release protections. Use available local
  browser binaries or the supported CI workflow; do not claim physical-device
  testing when only browser emulation was performed.
- A performance target is a measured result, not an unsupported percentage.
  Reject an opening-speed regression or an unresolved data-safety failure.
  Fix and retest, or preserve the candidate separately and withhold release.
  Do not push unverified product changes or label an incomplete step complete.
- The user authorized commit/push for these weekly upgrades. Once required
  checks pass, commit and push the scoped change to the normal deployment
  branch without another permission question. Verify the deployed release at
  `https://beyondplanner.vercel.app` without writing production fixture data.
  Report changes, checks, measured effects, commit and any actual blockers.

## Step details

1. **Performance baseline.** Measure database readiness, first usable Today
   frame, section navigation, checkbox/priority feedback, request counts and
   asset loading with representative short and accumulated histories. Separate
   network time from computation and rendering. Inspect the existing lazy
   loading before proposing it again. Remove only redundant work supported by
   measurements. Record comparable results for later steps.
2. **Simpler interface.** Keep priorities and schedule central on Today. Reduce
   competing banners and repeated controls. Group weekly/monthly navigation and
   optional settings coherently; explore Today/Memo/Calendar/More only where it
   improves actual flows. Keep due Money work and urgent project decisions
   visible in their daily context. Preserve reachable controls, text editing,
   familiar page movement and access to all existing records.
3. **Lighter loading.** Split large JavaScript/CSS bundles by responsibility and
   view in reviewable increments. Extend the lazy rendering already present.
   Keep required Today dependencies ready before interaction and load advanced
   code on demand. Validate cache invalidation and optional-load failures.
   Preserve canonical startup semantics; do not revive the old partial-state
   or timestamp/cache mismatch issues to save a request.
4. **Faster interaction.** Extend existing immediate checkbox/priority feedback
   to remaining relevant actions. Update affected rows/sections instead of
   rebuilding unrelated views. Cache repeated analysis with explicit invalidation
   on edits and new server revisions. Preserve Korean composition, focus, scroll,
   schedule merging, completion counts and verified save indicators.
5. **Release acceptance.** Verify the preceding four steps together. Exercise
   cold/warm starts, large histories, editing/completion, recurrence/carryover,
   schedule operations, Money/projects, pending edits, offline recovery and
   three independent device contexts. Compare final measurements to step 1.
   Address demonstrated regressions and document remaining limitations and
   the product changes. Use actual reports and evidence rather than inventing
   usage telemetry or making an unrelated redesign.

## Completion and missed runs

The automation is bounded to these five Sundays and must not become permanent
weekly development. After the final scheduled run, or when all five steps are
released, delete its automation using the Automations tool. If an earlier step
could not safely ship, the final run must list the unfinished work and reasons;
do not compress it into an unsafe catch-up release or silently extend the plan.
If invoked outside the planned dates, do no product upgrade; report a material
schedule problem if needed and stop/delete an expired automation. Check recorded
releases before work so a retry cannot repeat an already completed step.

## Run log

- 2026-12-27 09:00 KST, step 5; production verified 09:38 KST: Started from
  `7e14541` in isolated `upgrade/step-5-20261227`. The new mixed-engine journey
  verifies Chromium desktop plus WebKit phone/tablet pending edits, newer
  changes, completion, original IDs, retained conflict recovery and reload.
  Its tablet screenshot reproduced the previously reported `Bey…` name clipping.
  An unchanged-source bounds test fails; the small header CSS correction passes
  in paid/Free Today/Search, retaining reachable menus and list scrolling.
  Paid/Free app.js, save/API code, accepted v8 opening and Free storage/update
  policy are unchanged. Local affected paths passed 62 cases (19 profile skips),
  all 22 Node suites and 45 Python tests passed, and final `84d7aa3` passed
  [regression CI](https://github.com/tbakorea/beyondplanner/actions/runs/52030014847)
  and [all nine browser projects](https://github.com/tbakorea/beyondplanner/actions/runs/52030014830):
  827 passed, 26 intentional profile skips. Four same-environment timing series
  retain 800 samples, freshly remeasuring step 1 and current pre-polish main.
  Repeatability and both final comparisons pass 200 guards each; this polish's
  first-usable median changes range from -10 to +3ms. Enter hidden calendar
  additions remain zero, versus 56 in every initial weekly-release sample.
  Preview `8871694247` succeeded but remained Vercel-login protected. A normal
  main fast-forward pushed the validated candidate; Production `8871981008`
  succeeded. Public GETs matched all 18 paid asset hashes and `supabase-db`;
  Free `e840cf50126100db6240` matched 23 generated assets. Eight deployed UI
  checks passed using mocked paid APIs, with zero state-write attempts and no
  account access. See [full evidence](performance/step5-results-20261227.md).
  All five scheduled stages are released. The following documentation-only
  signoff preserves validated product/test/workflow bytes. The finite automation
  ends after this final run; no additional weekly stages are scheduled. Separate
  typography PR #2 and original dirty worktrees remain untouched. Physical-device
  and authenticated production DB save testing are outside this fixture review.

- 2026-12-20 09:04–09:54 KST, step 4: Started from `f8d3e90` on
  `origin/main` in `upgrade/step-4-20261220`, preserving the main worktree's
  unfinished decision-screen edits and review documents. The latest user
  release has the v8 opening and December 19 navigation; these are preserved.
  Its production `8688378170` succeeded, but three browser projects failed
  the existing interrupted-script retry case. Local old-source reproduction
  confirms failed WebKit preloads surviving a plain reload; refreshing that
  exact static file only on Retry repairs recovery without adding an ordinary
  startup request. Daily Enter/blur refreshes now rebuild only the visible
  Week/Month grid, with one carryover count per sidebar pass. An unchanged-source
  Enter case adds 49 hidden Month and 7 hidden Week nodes; the candidate adds
  none while preserving composition, task ID, schedule text and HTTP saves.
  While validating, concurrent annual-year selection and sticky-header changes
  reached main at `a476e5d`; they were merged intact, then required checks and
  the complete measurement protocol were repeated against that new baseline.
  Final local affected-path coverage passed 117 cases (three intentional profile
  skips) across both iPhone sizes, iPad, Chrome, desktop WebKit and compact CEO;
  all 20 JS suites and 23 Python tests passed. Final baseline/repeat/candidate
  retain 600 samples, with both comparisons passing all 200 guards. First-usable
  median deltas are -1.0 to +2.2ms; hidden node additions are 56 in every old
  sample and zero in every candidate sample. No opening slowdown is demonstrated
  and no unsupported speed percentage is claimed. The accepted v8 media and
  actual save clock are preserved. Final `2279e91` passed regression CI and all
  nine browser projects (322 passed, 22 profile skips) before a normal main push.
  Preview `8696416950` succeeded but redirected to Vercel login. Production
  `8696595978` succeeded; at `2026-12-20T00:54:04Z` public GETs matched all eleven
  declared asset hashes and config reported `supabase-db`. No account records
  were accessed or changed. See [scope](performance/step4-scope-20261220.md)
  and [full results](performance/step4-results-20261220.md). The following
  evidence commit changes documentation only; validated runtime/test/workflow
  bytes are unchanged. No unresolved release blocker remains from this run.
  Stage 5 remains December 27; the automation stays active for that final run.

- 2026-12-13 14:11 KST, separate user opening refinement: retained the English
  BEYOND PLANNER name and replaced the tiny PLANNER caption with a balanced v7
  wordmark (136/108 design units, with clearer tracking/contrast). Clockwise
  light/gold hands and final red check remain, with additional text clearance.
  The movie is still silent 3.2s/60fps/1280×720 H.264; there is no mandatory wait.
  Combined media bytes decrease by 2,738. Local opening coverage passed 35 cases
  across seven profiles; final product `d2ab027` passed all nine remote browser
  projects (259 passed, 22 profile skips), 20 JS suites and 23 Python tests.
  Fresh baseline/repeat/candidate timing retained 600 samples and both 160-gate
  comparisons passed; first-usable median increase was at most 4ms. An auxiliary
  save-ack distribution shift is recorded alongside the unchanged-product
  variation; runtime JS/CSS/save/API bytes are unchanged. Main was fast-forwarded
  and pushed. Production `8507716550` succeeded and all eight public asset hashes
  matched; config remained `supabase-db`. No account data was accessed or changed.
  See [opening evidence](performance/intro-balanced-wordmark-20261213.md).
  Preserve v7 as the latest user-requested opening visual. This is not another
  Sunday roadmap stage; steps 4–5 retain December 20 and 27.

- 2026-12-13 09:01 KST, step 3: Started from `2799be8` on `origin/main` in
  isolated branch `upgrade/step-3-20261213`. The preceding documentation CI's
  browser installation failed on an external apt HTTP 403; its failed job was
  retried and all nine prior projects passed. Prepared the source-loading test
  harness separately (`ac9c4ff`), retaining all existing assertions. Product
  `7230e71` moves Excel generation on demand and separates the screen theme in
  the same cascade order; final candidate `0417882` preserves preferences edited
  while export/backup is pending. Load deduplication, three failure/retry paths,
  old-HTML compatibility, file round-trip and receipt tracking are protected.
  Local checks passed 48 browser cases (two profile skips), six additional
  concurrent-preference checks, all 20 JS suites and 23 Python tests. Final
  [regressions](https://github.com/tbakorea/beyondplanner/actions/runs/49044967615)
  and [all nine browser projects](https://github.com/tbakorea/beyondplanner/actions/runs/49044967589)
  passed: 259 cases, 22 profile skips. The paired 600-sample measurement passed
  both 160-gate comparisons; first-usable median increase was at most 1.3ms.
  The optional module avoids 6,041 bytes on normal Today entry; net app.js is
  3,188 bytes smaller. Parallel theme CSS adds one request (8→9); no large speed
  improvement is claimed. The inventory now hashes all eight declared assets,
  including optional JS. See [scope](performance/step3-scope-20261213.md) and
  [measurements/release evidence](performance/step3-results-20261213.md).
  Preview `8504410490` succeeded but remained Vercel-login protected. Candidate
  `0417882` was fast-forwarded/pushed to main. Production `8504485405` succeeded;
  read-only public checks matched all eight measured hashes and `supabase-db`
  configuration. No account records or live emails were accessed/sent. The
  following documentation-only commit records the completed release without
  changing validated product/test/workflow bytes. Steps 4–5 remain planned for
  December 20 and 27; larger extractions remain incremental future work.

- 2026-12-08, separate App Store readiness request: candidate `83cec01` fixes
  automatic pager alignment inheriting CSS smooth motion and moving the first
  completion target during a press. A deterministic old-source missed-click
  reproduction fails; the fixed version, four new save/restart/multi-context
  journeys, 19 JS suites, 23 Python tests and all nine remote browser projects
  pass. Baseline/repeat/candidate measurements preserve all 600 samples and pass
  both 160-gate comparisons. Production `8376709729` matches all six measured
  assets. Save/load APIs, DB rules, v6 and existing user records are unchanged.
  See [release evidence](performance/save-release-20261208.md). This is not
  early execution of steps 3–5; their scheduled dates remain unchanged.
- 2026-11-27: Roadmap prepared. No upgrade step executed yet. Existing opening
  speed and the current brand/save-clock designs are the protected baseline.
- 2026-11-29, step 1: Began from `ec721c9` in isolated branch
  `upgrade/step-1-20261129`. Established the reproducible startup protocol and
  600 accepted baseline/repeat/candidate samples. Both comparisons passed all
  160 gates each; first-usable medians changed by at most +3ms, preserving the
  existing fast opening. No unproven production cleanup or mandatory dwell time
  was added. See [step-1 evidence](performance/step1-results-20261129.md).
  Restored the two omitted CI regressions, fixed the unsupported browser-runner
  OS, and isolated nine browser projects. Working CI exposed and helped resolve
  a recovery-history omission during resume validation and a squeezed desktop
  CEO introduction. Corrected the boot test's timing origin while retaining a
  strict data-ready exit check. Final product candidate `4dfac1f` passed all
  19 JavaScript suites, 23 Python tests, local targeted browser checks and all
  nine remote browser jobs
  ([regressions](https://github.com/tbakorea/beyondplanner/actions/runs/46247749055),
  [browser matrix](https://github.com/tbakorea/beyondplanner/actions/runs/46247749102)).
  Preview deployment `8143091115` succeeded; direct access redirected to Vercel
  login, so protected Preview interaction is not claimed. Release documentation
  changes no measured application bytes. Promotion uses a normal fast-forward
  push; production verification follows it and is recorded separately below.
  Real account data, DB schemas, server save guards and opening media were not
  changed. Corrected the first trigger's 18:00 KST timing error: remaining four
  Sundays run at 09:00 KST. Steps 2–5 remain planned on their existing dates.
  Production verification: release `a8e4c1a` was pushed to `main` with no force
  operation. Vercel Production deployment `8143203215` succeeded. At
  `2026-11-29T09:41:51Z`, read-only requests to `beyondplanner.vercel.app` matched
  SHA-256 for all six declared assets (HTML, JS, CSS, data and both opening media
  files); public configuration reported `supabase-db`. No real account state
  was read or written. This verification entry is a documentation-only follow-up;
  application, test and workflow bytes remain identical to the CI-passed product
  candidate. No unresolved release blocker remains from this run.
- 2026-12-02, separate user requests: replaced the realistic opening dial with
  two bold red hands settling into a check (v5), and removed linked pending
  future occurrences when the original postponed priority is completed. A
  demonstrated unchanged-resume repaint race was corrected during validation.
  The user-requested v5 visual is now the opening-design baseline; preserve its
  data-ready exit and the existing save clock. See
  [release evidence](performance/intro-red-check-20261202.md). This is not an
  early execution of step 2; steps 2–5 retain their planned dates and scope.
- 2026-12-02, subsequent user refinement: v6 replaces v5's fast opposing red
  rotation with calm clockwise light/gold hands that turn red and settle into
  the check only at the end. Use this latest visual as the accepted baseline;
  keep the immediate data-ready exit and existing save clock. See
  [clockwise opening evidence](performance/intro-clockwise-20261202.md).
  The scheduled upgrade sequence is unchanged.
- 2026-12-06, step 2: Started from `f263299` on `origin/main` in isolated branch
  `upgrade/step-2-20261206`. Recovered the prior release's three installation-
  cancelled browser jobs; its original nine-project matrix then passed. Recorded
  feature entry points and a same-environment 200-sample baseline plus 200-sample
  repeat before measuring the final 200-sample candidate. Both comparisons passed
  all 160 gates each; the largest final median first-usable increase was 4ms.
  Existing-workday guidance now starts as one planning/assessment entry while
  explicit preferences and empty-day guidance remain. More groups management
  and security, Settings groups record utilities, and the narrow CEO pane keeps
  its full current/future date readable. Existing records and save/load paths,
  v6 opening media, immediate entry and the actual save clock are preserved.
  Captured phone task areas grew by 58px, iPad by 176px and compact CEO by 275px;
  desktop classic task space is unchanged. See
  [scope](performance/step2-scope-20261206.md) and
  [measurements and release evidence](performance/step2-results-20261206.md).
  Product commit `1d75180` was followed by final candidate `9a1d42a`: an existing
  universal desktop arrow-width test conflicted with the planned 44px CEO target.
  Wide desktop retains its 104px target; actual text bounds and unchanged date-
  font checks now protect the complete CEO date. No data assertion or timeout
  was removed. Local UI/opening and follow-up flows, all 36 compact CEO cases
  (four intentional profile skips), five general header cases, 19 JS suites and
  23 Python tests passed. Final
  [regression CI](https://github.com/tbakorea/beyondplanner/actions/runs/47590887188)
  and all nine
  [browser projects](https://github.com/tbakorea/beyondplanner/actions/runs/47590887121)
  passed. Preview deployment `8318548156` succeeded but direct access remained
  Vercel-login protected. Final candidate `9a1d42a` was fast-forwarded and pushed
  to main. Production deployment `8318627568` succeeded; at
  `2026-12-06T01:11:26Z` public GETs matched all six candidate asset hashes and
  config reported `supabase-db`. No account records were read or written.
  The following documentation-only commit records this completed release without
  changing validated application, test or workflow bytes. No unresolved release
  blocker remains. Steps 3–5 remain planned for December 13, 20 and 27.
