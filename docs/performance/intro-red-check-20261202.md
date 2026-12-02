# Abstract red opening hands — 2026-12-02

The user requested replacing the realistic clock with two exaggerated hands
that resolve into a red check. V5 removes the dial, all ticks, center pin,
metallic shading and trailing arc. Two flat red strokes counter-rotate and
decelerate into the check silhouette. The poster shares the final pose.

Playback is intentionally once, retaining the final check instead of restarting
the clock. This replaces the previous loop behavior; the boot test now checks
`loop: false` and seeks into the tail to check its end while the canonical read is
blocked, verifies the boot overlay remains present, then releases the read and
checks immediate entry. All other autoplay, silence, reduced-motion and failure
assertions are retained. No minimum viewing time or data-ready exit delay was
added. The existing save clock in the app header is unchanged.
The tail seek keeps software-decoder throughput out of the end-state assertion;
autoplay and actual playback progress remain a separate strict test. Matrix
jobs keep separate fixture servers and now run at most six independent profiles
at once, reducing release feedback time without sharing test state.

The film remains 1280×720, 60fps, 3.2 seconds, H.264 with no audio. Movie size:
339,697 → 329,286 bytes; poster: 69,607 → 61,816 bytes. Combined intro media
decreases by 18,202 bytes. Versioned v5 files leave prior cached clients' assets
available.

All 40 local browser cases passed: five opening cases in seven viewport/browser
profiles, plus the new postponed-completion flow in five profiles. The latter
also passed separately in the compact desktop CEO profile. Opening coverage
includes both phone sizes, iPad portrait, Chrome, desktop WebKit, phone landscape
and iPad landscape. Decoded video frames and the final phone screenshot were
visually inspected. These are browser emulations, not physical-device tests.

The parallel daily-priority correction is documented in
[postponed-completion.md](../postponed-completion.md). Its 19 JavaScript regression
suites and 23 Python tests passed. The save-label follow-up also passed the
focused unchanged-resume case in all five primary browser profiles, and the
entire local Chrome project passed 34 executed cases (three profile-specific
cases skipped).

## Final speed comparison

Compared `6621b6a` (v4) with final product candidate `eaf4317` (both requested
changes and the unchanged-resume control fix), sequentially on the same Mac:
200 baseline + 200 final samples, ten repetitions per profile/fixture/cache
group. All 160 gates from [the measurement protocol](startup-measurement.md)
passed. The largest median first-usable increase was 1ms; this is a synthetic
regression comparison, not a physical-phone or internet-latency measurement.

| Profile | Short cold | Short warm | Year cold | Year warm |
| --- | ---: | ---: | ---: | ---: |
| Chrome | 106.4 → 106.3 | 47.4 → 46.7 | 194.3 → 193.2 | 159.5 → 159.5 |
| iPhone compact | 148 → 148 | 60 → 61 | 249 → 250 | 187 → 188 |
| iPhone large | 147 → 147 | 60 → 61 | 255 → 251 | 190 → 189 |
| iPad | 208 → 198 | 89 → 86 | 294 → 292 | 211 → 208 |
| Desktop WebKit | 212 → 211 | 91 → 89 | 287 → 285 | 212 → 211 |

Values are first-usable medians in milliseconds. Local raw reports:
`/tmp/planner-red-check-baseline.json` and `/tmp/planner-red-check-release.json`.
The earlier development candidates were superseded when CI exposed the resume
repaint issue; the final 200 samples were rerun after all corrections, with no
concurrent local browser tests. Chrome 157.0.8103.40 and WebKit 26.0 were used.

Final candidate CI evidence (`db93772`, with the same measured product bytes):
[regressions](https://github.com/tbakorea/beyondplanner/actions/runs/46827420821)
and [browser matrix](https://github.com/tbakorea/beyondplanner/actions/runs/46827420736).
Both completed successfully; all nine remote browser projects passed. The final
documentation commit does not alter the measured or CI-validated product bytes.
An earlier candidate exposed the unchanged-resume repaint defect described in
[the correction](../resume-control-stability.md). A later matrix exposed a
software-decoder timeout in the whole-film end assertion; the final test
separates real autoplay/progress from end-state verification using a tail seek.
The local end-state check passed in all seven opening profiles. No application
change or relaxation of the data-ready exit requirement was needed for that
test correction.
The preceding matrix's first attempt passed eight projects; the compact desktop
project spent 17 minutes downloading Ubuntu packages and hit its 20-minute job
limit during otherwise passing tests. Only that job was rerun, without source
changes or relaxed assertions.
Its rerun exposed a separate test setup race: `localStorage.clear()` deleted
the live authentication session, and the trace recorded a login redirect
aborting the simultaneous dashboard reload. The monthly reconstruction test
now clears display storage while preserving that session in the same JavaScript
turn. Application/authentication behavior and all recurrence assertions remain
unchanged; this is not an application fix or a retry of an unexplained failure.
The corrected reconstruction case passed three repetitions in each of five
local profiles (15 passes, including the compact desktop profile).
