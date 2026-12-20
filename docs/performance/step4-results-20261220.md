# Step 4 — input work and startup recovery

Work started 2026-12-20 09:04 KST; production verified 09:54 KST.
Step 4 only; step 5 remains December 27.
Final product: `2279e91ec57ca258f1140468f29d6c8a566347e6`.

## Scope and preserved changes

Daily Enter/blur refreshes now render Week/Month only when the corresponding
view is visible. Navigation renders from the current model. One sidebar pass
also reuses its carryover count, without a new persistent cache or invalidation
rule. The unchanged-source input case adds 49 hidden Month children and seven
Week children; the candidate adds zero, preserving Korean composition, focus,
input identity, task ID, schedule hints, HTTP acknowledgement and reload.

The preceding release's existing script-interruption recovery test failed on
both iPhones and iPad. A failed WebKit script preload survived plain reload.
Retry now refreshes that exact static resource before restarting a clean
document; an offline failure leaves Retry available. This fetch and its bounded
timeout run only after failure and a Retry click, adding no ordinary startup
request or mandatory wait. Existing recovery assertions were retained.

The initial candidate `e80be43` passed local and remote checks and an initial
600-sample series. During validation, concurrent annual-year selection and
sticky-header changes reached `origin/main` (`f4ca6a6`, then `a476e5d`). They
were merged into the candidate, script-version conflicts were resolved, and
the complete required checks and a fresh 600-sample series were repeated.
The final baseline below is **a476e5d**, not the superseded f8d3e90 baseline.
Annual HTML/CSS/navigation tests exactly match that baseline. The user's
unfinished decision-screen edits and review documents remain untouched in the
original worktree; promotion does not reset, pull into or merge over that tree.

The accepted v8 opening, immediate canonical-data entry, save clock, real save
state, API/save/serialization paths, task lifecycle and latest navigation are
preserved. No account records, schema or DB state were read or changed.

## Final measurements

Same Apple Silicon host, Node 24.16.0, Playwright 1.58.2, Chrome 160.0.8195.44
and WebKit 26.0; no CPU or network throttle. Synthetic loopback HTTP fixtures:
20 current tasks, or 365 days / 7,300 tasks. Both cold and primed warm contexts,
10 samples per condition, five profiles, 20 groups per series.

- [Baseline: a476e5d, 200 samples](startup-step4-baseline-20261220.json)
- [Unchanged repeat: a476e5d, 200 samples](startup-step4-repeatability-20261220.json)
- [Final candidate: 2279e91, 200 samples](startup-step4-candidate-20261220.json)

Both paired comparisons passed **200/200** median/p75 guards: startup,
post-DB usability, checkbox paint, Enter paint and Week navigation. The original
four timing guards remain; the shared runner adds Enter timing and hidden-node
counts. Startup requests remain 12 in every sample. HTML grows 919 bytes and
app.js 272 bytes; all other declared asset hashes, including media and CSS,
are unchanged against the final baseline.

First-usable median deltas range from -1.0 to +2.2ms and p75 from -8.0 to +4.0ms.
Post-DB median deltas range from -2.0 to +2.0ms. There is no material opening
slowdown in this controlled run, and no opening-speed percentage is claimed.
Hidden node additions are 56 in **every** baseline/repeat sample and zero in
**every** candidate sample. Enter median deltas range from -6.3 to +1.0ms and
p75 from -5.0 to +2.2ms. The demonstrated benefit is removal of repeated hidden
work; individual phone frame timing remains close to its existing range.

Checkbox median deltas range from -1.0 to +14.7ms (p75 -2.0 to +2.0ms); Week
median -2.0 to +19.0ms (p75 -7.0 to +20.0ms), within the unchanged budgets.
Auxiliary save-ack medians range from -3.0 to +3.0ms (p75 -6.5 to +3.0ms).
Desktop/year/cold save-ack medians are 140.0 / 141.3 / 142.7ms, with p75
308.1 / 344.3 / 301.6ms in baseline/repeat/candidate: an existing broad
distribution, not a claimed save-speed improvement. An earlier superseded
series also showed a cold median shift within that broad range. Every checkbox
and text edit was verified in the acknowledged fixture store.

All following timing values are milliseconds. These are browser-emulation,
synthetic-store results, not physical-device or real Supabase latency claims.

| Profile / history / cache | Usable median: baseline / repeat / candidate | Usable p75: baseline / candidate | Enter median: baseline / candidate |
| --- | --- | --- | --- |
| desktop / short / cold | 108.1 / 108.0 / 107.4 | 109.2 / 109.0 | 20.4 / 20.5 |
| desktop / short / warm | 51.2 / 51.4 / 53.4 | 53.5 / 54.2 | 19.5 / 20.5 |
| desktop / year / cold | 189.5 / 188.3 / 188.8 | 191.0 / 190.0 | 26.8 / 23.1 |
| desktop / year / warm | 152.7 / 154.3 / 153.9 | 153.6 / 155.0 | 27.0 / 20.7 |
| iphone-compact / short / cold | 146.0 / 147.0 / 147.0 | 150.0 / 148.0 | 23.0 / 23.0 |
| iphone-compact / short / warm | 60.0 / 60.0 / 60.0 | 60.0 / 60.0 | 22.0 / 22.0 |
| iphone-compact / year / cold | 234.0 / 233.0 / 234.0 | 243.0 / 235.0 | 27.0 / 28.0 |
| iphone-compact / year / warm | 178.0 / 181.0 / 180.0 | 180.0 / 182.0 | 26.0 / 22.0 |
| iphone-large / short / cold | 146.0 / 146.0 / 146.0 | 147.0 / 148.0 | 22.0 / 23.0 |
| iphone-large / short / warm | 60.0 / 60.0 / 60.0 | 60.0 / 60.0 | 22.0 / 22.0 |
| iphone-large / year / cold | 232.0 / 233.0 / 233.0 | 235.0 / 235.0 | 26.0 / 23.0 |
| iphone-large / year / warm | 179.0 / 179.0 / 179.0 | 183.0 / 181.0 | 26.0 / 22.0 |
| ipad / short / cold | 189.0 / 189.0 / 189.0 | 189.0 / 190.0 | 23.0 / 23.0 |
| ipad / short / warm | 84.0 / 83.0 / 83.0 | 84.0 / 84.0 | 23.0 / 23.0 |
| ipad / year / cold | 273.0 / 274.0 / 274.0 | 274.0 / 278.0 | 29.0 / 25.0 |
| ipad / year / warm | 199.0 / 199.0 / 199.0 | 200.0 / 201.0 | 28.0 / 24.0 |
| mac-webkit / short / cold | 187.0 / 188.0 / 188.0 | 189.0 / 188.0 | 24.0 / 23.0 |
| mac-webkit / short / warm | 84.0 / 84.0 / 85.0 | 84.0 / 88.0 | 23.0 / 23.0 |
| mac-webkit / year / cold | 262.0 / 261.0 / 263.0 | 263.0 / 263.0 | 28.0 / 23.0 |
| mac-webkit / year / warm | 202.0 / 202.0 / 203.0 | 203.0 / 204.0 | 27.0 / 25.0 |

## Validation

- Syntax checks and `git diff --check` passed; all 20 JavaScript regression
  files and all 23 Python tests passed again after integrating current main.
- Final local affected-path coverage: **117 passed, three intentional profile
  skips** across iPhone 390×844 and 430×932, iPad 768×1024, desktop Chrome,
  desktop WebKit and compact CEO. Includes navigation, synthetic composition,
  preserved focus, acknowledged save/reload, delayed acknowledgement, offline
  immediate restart, independent contexts, opening exit, poster fallback,
  reduced motion and online/offline failed-script retry.
- Final [regression CI](https://github.com/tbakorea/beyondplanner/actions/runs/50560337074)
  and all nine [browser projects](https://github.com/tbakorea/beyondplanner/actions/runs/50560337191)
  passed before promotion: **322 passed, 22 intentional profile skips, no
  failures**. Includes landscape projects and existing resume, recurrence,
  postponed completion, scroll and restore protections. Desktop WebKit now
  also covers the input and interrupted-startup cases. No data assertion was
  removed or timeout enlarged.
- Preview `8696416950` succeeded; direct GET redirected to Vercel sign-in.
  Protected Preview interaction is not claimed. See
  [access observation](step4-preview-20261220.json).

## Release and remaining work

The validated candidate was pushed normally from `a476e5d` to `2279e91` on
`main` at approximately 09:53 KST. No force push or original-worktree mutation.

Production deployment `8696595978` succeeded. At `2026-12-20T00:54:04Z`, public
GETs to `https://beyondplanner.vercel.app` matched all eleven declared asset
hashes and configuration reported `supabase-db`. See the
[read-only production verification](step4-production-20261220.json).
No account records were accessed or changed. The subsequent evidence commit
changes documentation only, leaving all measured application/test/workflow
bytes identical. No unresolved blocker remains from this run.

Step 5 remains scheduled for December 27: final cross-device acceptance and
recovery review. The automation remains active for that final scheduled run.
