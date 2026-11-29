# Step 1 evidence — 2026-11-29

Product candidate: `4dfac1f34e05c1344377886c36e5a11270400d87`, based on
`ec721c9`; startup product baseline: `e5c4440`. The release documentation does
not change the measured application assets.

## Result and scope

The controlled comparison preserves the existing opening speed. This step
establishes measurements and working release checks; it does not claim a 90%
speed improvement. No redundant production computation was identified with
enough evidence to remove safely in this stage.

- Add a reproducible loopback benchmark and durable raw measurements.
- Restore missing boot-performance and multi-device-resume regression jobs.
  Use the Ubuntu 24.04 runtime supported by the locked Playwright version;
  the previous Ubuntu-latest browser installation failed before tests ran.
  Isolate nine browser profiles in separate matrix jobs, with three concurrent
  jobs and retained failure evidence. No dependency upgrade is involved.
- Correct a recovery-history omission during resume validation. The new Node
  reproduction fails on the previous guard; the original browser assertions
  pass locally after the fix. Recording history cannot open the DB save gate.
- Correct the narrow desktop CEO introduction's squeezed title and setup labels.
  Keep its actions accessible and preserve the Money viewport assertion. Add
  readable-text and usable-task-area checks for this specific layout.
- Time the boot test from releasing the canonical read to the real boot-hidden
  transition, instead of counting earlier video playback and screenshot time.
  A full-video wait still fails; the opening implementation and media are intact.

Data safety and CI findings are detailed in
[step1-history-validation.md](step1-history-validation.md).

## Comparable performance evidence

The [protocol](startup-measurement.md) fixes the date and fixture shapes and
separates cold and warm contexts. All results below are browser profiles on
the same Mac, without CPU/network throttling; they do not represent physical
phone speed, internet latency or production DB performance.

Each dataset has 200 accepted samples: five profiles × two fixtures × two cache
modes × ten repetitions. The unchanged-product repeatability run passes all
160 gates. The final committed candidate also passes all 160 median/p75 gates,
including post-read rendering, checkbox paint and Week navigation. Its largest
median first-usable increase across the 20 groups is 3ms.

First usable frame, median milliseconds, **baseline → candidate**:

| Browser profile | Short cold | Short warm | Year cold | Year warm |
| --- | ---: | ---: | ---: | ---: |
| Desktop Chrome | 105.5 → 106.2 | 46.1 → 46.5 | 187.8 → 187.4 | 155.0 → 154.8 |
| iPhone 390×844 WebKit | 149 → 149 | 61 → 61 | 245 → 245 | 186 → 187 |
| iPhone 430×932 WebKit | 148 → 148 | 60 → 61 | 245 → 245 | 184 → 186 |
| iPad 768×1024 WebKit | 203 → 203 | 85 → 85 | 287 → 287 | 204 → 207 |
| Desktop WebKit | 210 → 211 | 92 → 90 | 280 → 279 | 208 → 208 |

The short fixture has 20 active tasks; the year fixture contains 7,300 tasks,
with the previous 364 days completed. Asset and fixture hashes are stored in
the JSON. Six declared assets total 1,864,065 → 1,864,829 bytes (+764 bytes,
uncompressed); the startup request count median remains eight in every group.
Both opening media assets and `data.js` are byte-identical. Actual cache/media
transfer totals are recorded separately from declared asset size.

Exploratory probes and a development measurement that overlapped local browser
QA are excluded. The latter breached a Chrome checkbox budget under concurrent
load. After the final product commit, all 200 candidate samples were rerun
sequentially with no local browser QA running; no failed sample was selectively
removed from that final report.

- [Baseline: 200 samples](startup-baseline-20261129.json)
- [Unchanged-product repeat: 200 samples](startup-repeatability-20261129.json)
- [Final candidate: 200 samples](startup-step1-20261129.json)

Existing functional browser checks also verify that new priority and completion
feedback is present on the next frame before preparing the full save, including
delayed saves and page-hide flushing. Numeric latency distributions here cover
checkboxes; they do not invent a separate priority-selector timing result.

## Release checks

Local checks passed: JavaScript syntax, `git diff --check`, all 19 JavaScript
regression suites and 23 Python tests; task recovery passed 15 cases across the
two phone profiles, iPad, Chrome and WebKit. Targeted opening, Money and desktop
mouse-scroll checks passed (15 executed, eight intentionally skipped outside
their desktop scope). The final CEO readability and Money checks also passed.

Remote regression CI for the final product candidate passed:
[run 46247749055](https://github.com/tbakorea/beyondplanner/actions/runs/46247749055).
Browser release acceptance is tracked in
[run 46247749102](https://github.com/tbakorea/beyondplanner/actions/runs/46247749102);
all nine matrix jobs passed before promotion. This includes the original
recovery-history and Money assertions, the new CEO readability case, opening
fallback/reduced-motion, accumulated-history startup, resume/conflict handling
and independent-context saves in their configured project scopes.

Candidate Preview deployments are protected by Vercel authentication. A redirect
to its login page is an unavailable direct preview check, not an asset match or
a reason to disable protection. Provider deployment status and read-only
production verification are recorded in the roadmap run log.

Release `a8e4c1a` was fast-forwarded and pushed to `main`. Production deployment
`8143203215` succeeded, and the public site matched all six candidate asset
hashes at `2026-11-29T09:41:51Z`; `/api/config` reported `supabase-db`. Verification
used public GETs only and did not access or modify an account's planner records.
The subsequent verification entry changes documentation only.

## Schedule correction

The first trigger arrived at 09:00 UTC (18:00 KST). The existing automation was
corrected, without creating a duplicate: the remaining Sundays, December 6, 13,
20 and 27, are scheduled for 00:00 UTC = 09:00 KST. A missed or blocked step is
continued on the next planned Sunday; there is no extra weekday release or
unsafe multi-stage catch-up. The project still ends after the last planned run.
