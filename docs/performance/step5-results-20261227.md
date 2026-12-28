# Step 5 — final acceptance and header readability

Started 2026-12-27 09:00 KST; production verified 09:38 KST.
Starting production/main: `7e14541`.
Final product/test candidate: `84d7aa3d19ec2d36be6b42a5c760e42e00c16ffd`.
This is the last scheduled stage of the five-Sunday project.

## Changes and scope

The mixed-browser acceptance screenshot reproduced the previously reported
tablet name clipping: `Bey…` instead of Beyond Work. The same new bounds check
fails against unchanged `7e14541` at 768px. The candidate gives the brand its
intrinsic width and places navigation on a second row at 641–1180px. Phone
headers release grid tracks reserved by hidden mode controls. The same CSS is
built into Free through its existing generator and revision mechanism.

Today/Search checks protect the full text, long minimum/maximum weather,
save/coaching/mode controls, horizontal bounds and reachable More popover.
Existing navigation assertions are retained. Narrow tablets/windows use an
additional header row; lists remain scrollable to their final rows below it.

A new acceptance journey uses Chromium desktop (1366×900) and WebKit phone
(390×844) / tablet (768×1024) in three independent contexts. It verifies that a
sleeping tablet's genuine pending edit survives alongside the newer desktop
edit and phone completion, with the original task IDs. The older conflicting
tablet value remains in recovery. All three then reload and verify the same
acknowledged HTTP fixture records. The 20s save assertion follows the existing
resume suite and includes the existing 6s recent-typing protection window.

Paid/Free app.js, save/load APIs, opening v8 media and Free storage/update policy
are byte-identical to the starting release. Only header CSS, its HTML revision,
generated Free revision metadata, tests and evidence change. The original dirty
decision worktree and the separate header draft are preserved. Typography PR #2
remains separate and unmerged.

## Comparable measurements

Apple Silicon/macOS, Node 24.16.0, Playwright 1.66.1, Chrome 160.0.8195.44 and
WebKit 27.2. All four series use the same environment, fixed 2026-11-29 date,
20-task / 365-day 7,300-task fixtures and ten samples per cold/warm condition.
No other local browser suite ran concurrently with these measurements.

Older archived browser measurements are retained as history. Step 1 is freshly
measured here under the current browser environment before comparing results.

- [Step-1 release a8e4c1a baseline — 200 samples](startup-step5-baseline-20261227.json)
- [Unchanged step-1 repeat — 200 samples](startup-step5-repeatability-20261227.json)
- [Immediate pre-polish 7e14541 — 200 samples](startup-step5-prepolish-20261227.json)
- [Final candidate 84d7aa3 — 200 samples](startup-step5-candidate-20261227.json)
- [Final vs step 1, using those retained candidate samples](startup-step5-vs-step1-20261227.json)

All **800 samples** are retained. The unchanged repeat passes 200/200 guards;
the final candidate passes 200/200 against the immediate pre-polish release.
Applying the same established median/p75 budgets to the retained final samples
also passes 200/200 against the freshly measured step-1 baseline. These are
synthetic browser/HTTP fixture measurements, not real phone or Supabase latency.

Against the immediate pre-polish release, first-usable median changes range
from **-10 to +3ms**, post-DB usability from -9 to +2ms, checkbox paint from
-14.2 to +1ms, Enter paint from -2 to +2ms and Week navigation from -7 to +3ms.
Auxiliary save-ack median changes range from -1.2 to +6.9ms. No opening-speed
regression exceeds the established budgets. No video dwell is added.

Against the initial weekly release, first-usable medians range from -20 to
+27ms; the largest warm-history increase remains within its 50ms median budget.
Every step-1/repeat sample adds 56 hidden calendar nodes after Enter; every
pre-polish/final sample adds zero, preserving the step-4 result. Startup request
counts are 7–8 in step 1 and 14–15 in both current series, reflecting subsequent
features. The header fix adds no requests. Declared paid assets are 1,931,176
bytes before polish and 1,933,135 after (+1,959 bytes); step 1 has 1,864,829.

First usable frame, median milliseconds:

| Profile / history / cache | Step 1 / pre-polish / final |
| --- | ---: |
| desktop / short / cold | 106.9 / 111.7 / 112.8 |
| desktop / short / warm | 56.5 / 54.4 / 52.3 |
| desktop / year / cold | 187.7 / 191.8 / 192.5 |
| desktop / year / warm | 156.3 / 156.3 / 155.4 |
| iphone-compact / short / cold | 144.0 / 146.0 / 145.0 |
| iphone-compact / short / warm | 51.0 / 54.0 / 54.0 |
| iphone-compact / year / cold | 228.0 / 218.0 / 216.0 |
| iphone-compact / year / warm | 155.0 / 149.0 / 149.0 |
| iphone-large / short / cold | 143.0 / 144.0 / 147.0 |
| iphone-large / short / warm | 51.0 / 55.0 / 58.0 |
| iphone-large / year / cold | 227.0 / 218.0 / 216.0 |
| iphone-large / year / warm | 152.0 / 149.0 / 150.0 |
| ipad / short / cold | 197.0 / 187.0 / 177.0 |
| ipad / short / warm | 61.0 / 64.0 / 61.0 |
| ipad / year / cold | 268.0 / 255.0 / 248.0 |
| ipad / year / warm | 144.0 / 168.0 / 171.0 |
| mac-webkit / short / cold | 203.0 / 184.0 / 184.0 |
| mac-webkit / short / warm | 66.0 / 72.0 / 71.0 |
| mac-webkit / year / cold | 261.0 / 244.0 / 242.0 |
| mac-webkit / year / warm | 149.0 / 175.0 / 175.0 |

## Validation and release gate

- Local affected-path coverage: **62 passed, 19 intentional profile skips**
  across all nine configured profiles. Includes header/navigation, long weather,
  list scrolling/resizing, merged/all-day slot heights and mixed-engine recovery.
  The old-source clipping reproduction fails as expected; the candidate passes.
- Existing **22 Node regression suites and 45 Python tests** pass. Syntax,
  generated Free consistency and diff checks pass. Existing assertions and
  existing test timeouts are unchanged.
- [Regression CI](https://github.com/tbakorea/beyondplanner/actions/runs/52030014847)
  passed for the final product candidate.
- [Nine-profile browser CI](https://github.com/tbakorea/beyondplanner/actions/runs/52030014830)
  passed all nine projects: **827 passed, 26 intentional profile skips**.
  Covers existing opening/reduced-motion, year-history, save/restart, recurrence,
  carryover, Money/projects, identity coaching, offline Free recovery/update and
  output protections selected by the existing project matrix. See
  [per-project totals](step5-ci-20261227.json).
- Preview deployment `8871694247` succeeds. Direct access ends at Vercel login;
  protected interactive Preview verification is not claimed. See
  [access observation](step5-preview-20261227.json).

The earlier test-only candidate's browser run was cancelled when the header
polish superseded it. Its successful regression run is not substituted for the
final candidate's checks. Browser installation/runner options for the new mixed
test are isolated from app behavior.

The validated candidate was normally fast-forwarded from `7e14541` to `84d7aa3`
on main at 09:36 KST. Production deployment **8871981008** succeeded. Public
requests to `https://beyondplanner.vercel.app` matched all **18 declared paid
asset hashes**, and the public configuration remained `supabase-db`. Free
version **e840cf50126100db6240** verified all 23 generated assets. See
[read-only production verification](step5-production-20261227.json).

Eight additional checks loaded the real operating paid/Free entry points at
390, 430, 768 and 1280px in WebKit. The name was complete, there was no horizontal
page overflow, and More remained reachable. Paid API responses were mocked with
synthetic records; no state-write attempt or account access occurred. Free made
no API calls. This verifies deployed UI/static loading, not authenticated live
DB saves. See [production UI checks](step5-production-ui-20261227.json).

The subsequent documentation-only signoff records all five completed stages,
without changing the product/test/workflow bytes validated above. The bounded
automation ends after this final run. Typography PR #2 and the original dirty
worktrees remain separate. No live account records, production state writes,
physical device tests, physical printing or real message sends are claimed.

Rollback criterion: a confirmed regression from this release warrants a
targeted code revert of header candidate `84d7aa3`, with review/tests and a
normal push. Never restore an old database snapshot as a code rollback.
