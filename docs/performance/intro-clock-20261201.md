# Opening clock emphasis — 2026-12-01

User-requested visual change; this does not advance the scheduled five-week
upgrade sequence. Product candidate: `2d0d1da`; comparison baseline: `7f564e4`.

The opening now places a prominent dial above the wordmark. The minute hand is
116px long (previously 25px), and the hour hand is 82px (previously 14px).
Both move immediately with smooth acceleration/deceleration, a subtle sweep
trail, and matching loop endpoints. The first-frame poster shows the full dial
and hands, including when the app opens too quickly to play much video.

The film remains silent H.264, 1280×720, 60fps, 3.2 seconds, with metadata before
media data for progressive playback. Movie size is 356,592 → 339,697 bytes;
poster size is 67,688 → 69,607 bytes. Combined loading size decreases by 14,976
bytes. Versioned v4 URLs preserve earlier cached clients' v3 assets.

Runtime JavaScript, CSS, database reads/saves and the opening exit conditions
are byte-identical to the baseline. There is no minimum viewing time. Reduced
motion uses the poster without requesting the film.

## Verification

- Swift rendering and video metadata verified; four decoded animation frames
  visually inspected alongside phone, tablet and desktop screenshots.
- All 28 existing opening tests passed unchanged across 390×844 and 430×932
  phones, 768×1024 iPad, Chrome, desktop WebKit, and phone/tablet landscape.
  These cover autoplay/silence, immediate data-ready exit, media failure,
  reduced motion, and a real isolated-fixture save.
- Paired startup runs: 200 baseline + 200 candidate samples, sequentially,
  five profiles × short/year fixtures × cold/warm × ten repetitions.
  All 160 comparison gates passed. The largest median first-usable increase
  across the 20 groups was 5ms, within the established noise budgets.
  Host: Darwin arm64, Node 24.16.0, Chrome 157.0.8103.40, WebKit 26.0.
  These synthetic loopback results do not measure physical-device or DB latency.

First usable frame, median ms, baseline → v4:

| Profile | Short cold | Short warm | Year cold | Year warm |
| --- | ---: | ---: | ---: | ---: |
| Chrome | 105.9 → 105.9 | 46.5 → 47.1 | 188.7 → 189.4 | 155.4 → 157.6 |
| iPhone compact | 148 → 148 | 61 → 60 | 244 → 246 | 184 → 186 |
| iPhone large | 147 → 148 | 60 → 60 | 244 → 247 | 183 → 186 |
| iPad | 202 → 202 | 85 → 85 | 283 → 285 | 203 → 207 |
| Desktop WebKit | 204 → 209 | 90 → 90 | 279 → 279 | 207 → 208 |

Measurements use [the established protocol](startup-measurement.md).
Raw local reports are `/tmp/planner-intro-v4-baseline.json` and
`/tmp/planner-intro-v4-candidate.json`; these temporary files are not part of the
release. CI is available in
[browser run 46656855380](https://github.com/tbakorea/beyondplanner/actions/runs/46656855380)
and [regression run 46656855303](https://github.com/tbakorea/beyondplanner/actions/runs/46656855303).
Both CI workflows passed for the product candidate, including all nine browser
matrix jobs. The verification document changes no application bytes.
