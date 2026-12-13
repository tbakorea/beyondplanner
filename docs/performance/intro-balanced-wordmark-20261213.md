# Balanced BEYOND PLANNER opening — 2026-12-13

User request: refine the opening following discussion of its small PLANNER line
and English naming. Work started 14:11 KST. Baseline `80aa875`. Retain the
BEYOND PLANNER name; none of the exploratory replacement names was selected.
This continues the previously authorized opening-design and commit/push work,
outside the Sunday roadmap stages. It does not execute step 4 ahead of schedule.

## Visual change

V7 replaces the small subtitle with a balanced two-line wordmark. BEYOND changes
from 154 to 136 design units; PLANNER grows from 31 to 108 (about 3.48×), moving
from 20% to 79% of the first line's font size. PLANNER tracking reduces 17→7 and
its opacity becomes 1. Its baseline and the title baseline are repositioned;
the hands move 20 design units upward to retain clearance through the sweep.
Keep the dark green canvas, light/gold clockwise hands and final red check.

The original and final clips were inspected at eight timestamps from 0 to 2.8s,
plus the final candidate at 3.1s. Both have no audio track. The final poster and
phone/desktop/landscape browser screenshots are inspected separately. Source
inspection and the unchanged opening tests protect the original 3.2s, 60fps,
1280×720 H.264, silent inline playback, natural ending, reduced-motion poster,
blocked-video fallback and immediate exit when canonical data is ready.
There is no mandatory opening wait and no new runtime request.

Movie bitrate changes 800,000→760,000 while keeping resolution/frame rate.
V7 MP4 is 323,334 bytes and its matching first-frame JPEG is 70,599 bytes.
Their combined 393,933 bytes are 2,738 bytes below v6's 396,671. The poster alone
is 8,803 bytes larger, so total size alone is not treated as startup evidence.
The MP4 has `ftyp`, `moov`, then `mdat`, preserving progressive playback.
Old versioned files remain available.

## Verification boundary

The five existing opening tests pass unchanged in seven local browser profiles:
phone 390/430, iPad portrait, Chrome desktop, Mac WebKit, phone landscape and
iPad landscape — **35/35 passed**. They exercise real media playback, natural
final hold, immediate entry, blocked media, reduced motion and a fixture save.
These are browser emulations, not physical-device or live-account tests.

Only the renderer, new versioned media and HTML media URLs change in the product.
App/data JS, both CSS files, optional export module, state/auth APIs and DB
remain byte-identical to the baseline. The accepted v6 media is retained for
older clients. Paired startup measurements, full CI, Preview access and
read-only production evidence are recorded below after validation.

## Full candidate protection

Candidate `d2ab02705e5eb9742bb49ddfb0b25297ac0b273f` passed the
[regression workflow](https://github.com/tbakorea/beyondplanner/actions/runs/49071052119)
and [all nine browser projects](https://github.com/tbakorea/beyondplanner/actions/runs/49071052170):
259 passed, 22 intentional profile skips. The existing 20 JavaScript suites and
23 Python tests passed in CI. No test assertion, timeout or runtime save path
was changed for this visual refinement. Preview `8507612919` succeeded, but its
direct URL required Vercel login; protected Preview interaction is not claimed.

## Paired startup evidence

The same-host protocol was run sequentially: baseline 200, unchanged repeat 200,
candidate 200. All 600 samples are retained. Repeat and candidate comparisons
each pass all 160 gates. The largest median first-usable increase is 4ms, not a
claim of a speed improvement. No other local browser test ran during timing.
Darwin arm64, Node 24.16.0, Chrome 157.0.8103.40, WebKit 26.0, fixed fixtures and
cold/warm cache conditions match. This is not a physical-device/internet/DB test.

Median first usable time in ms, baseline → candidate:

| Profile | Short cold | Short warm | Year cold | Year warm |
| --- | ---: | ---: | ---: | ---: |
| Chrome | 105.8→106.0 | 46.6→46.8 | 192.6→187.9 | 158.9→155.7 |
| iPhone 390 | 153→153 | 60→60 | 240→241 | 178→181 |
| iPhone 430 | 153→153 | 60→61 | 242→241 | 182→180 |
| iPad | 199→200 | 82→81 | 283→283 | 202→204 |
| Desktop WebKit | 209→210 | 87→87 | 278→279 | 207→211 |

Requests remain a median 9 per startup group. All eight declared assets are
hashed, including the unchanged optional module. Declared bytes change
1,857,724→1,854,986 (-2,738). Existing JS, CSS and data hashes are identical.

The auxiliary save-acknowledgement metric needs separate interpretation. Chrome
year/cold median moves 226→376.9ms, but the unchanged-product repeat is already
340.8ms. The baseline/candidate p75 is 378.2→378.7ms and max is 386.5→386ms;
all acknowledged fixture completions remain correct. Checkbox-paint median in
that group is 82.8→79.4ms. The median's distribution shift is retained, not
filtered out or described as a faster save. Its cause is not established by
this visual change; no save or API code was modified to mask the observation.

- [Baseline 200](startup-wordmark-baseline-20261213.json)
- [Unchanged repeat 200](startup-wordmark-repeatability-20261213.json)
- [Candidate 200 and comparisons](startup-wordmark-candidate-20261213.json)

## Release

The validated product `d2ab027` was fast-forwarded and pushed to main without
overwriting user edits. Production deployment `8507716550` succeeded. Public
read-only requests matched all eight measured asset hashes, including both v7
files, and public config reported `supabase-db`. No account records were read
or written. See [verification time and hashes](wordmark-production-20261213.json).
The evidence/roadmap follow-up changes documentation only; application, test
and workflow bytes remain identical to the tested candidate. V7 is the latest
opening visual baseline; steps 4–5 remain scheduled for December 20 and 27.
