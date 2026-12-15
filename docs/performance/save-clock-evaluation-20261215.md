# Save-clock motion evaluation — original clock retained

On 2026-12-15 the user requested an expanding save clock, a red check formed
by its hands after server acknowledgement, and restoration of the small clock.
They then made startup speed the priority: revert the motion if it adds delay.

The implementation and updated integration checks were evaluated in
`8672ac04e806b40bf6643e4458a2178b33851a67` and
`e2193745c5724bf8a7b9cf6520c9cff5cabe604f`. Neither was promoted to production.
The final evaluation branch reverts both commits. Its application and tests are
byte-identical to the released baseline `1926d5a72ba14bfc0fc3260aab6ce0ca36a48d6d`;
only these evaluation records remain as a net change.

## Controlled startup measurements

Five profiles (Chrome desktop, two iPhone sizes, iPad and desktop WebKit), short
and year fixtures, cold/warm cache and ten samples per group produce 200 samples
per run. Baseline 200, unchanged repeat 200 and candidate 200 were sequential on
the same Darwin arm64 host, Node 24.16.0, Chrome 159.0.8154.59 and WebKit 26.0.
No other local browser tests ran during these measurements. All fixture and
environment comparison checks passed. This is a loopback fixture benchmark,
not a physical-device or internet/Supabase latency measurement.

The unchanged repeat and candidate each pass all 160 established timing gates.
Startup request medians remain nine in every group. Declared asset bytes change
1,854,986 → 1,859,869 (+4,883). No opening media or network dependency was added.
The motion controller was skipped on the ordinary startup/read-only path.

One desktop short/cold median warranted another paired check. The additional
old-version 20 and candidate 20 samples bring the retained total to **640**.

| Desktop short fixture | Old baseline | Old repeat | Candidate | Additional old | Additional candidate |
| --- | ---: | ---: | ---: | ---: | ---: |
| Cold first-usable median (ms) | 106.2 | 110.7 | 119.5 | 111.3 | 116.9 |
| Cold first-usable p75 (ms) | 106.8 | 119.0 | 120.4 | 121.1 | 121.7 |
| Warm first-usable median (ms) | 55.3 | 50.9 | 48.6 | 59.7 | 54.7 |

Candidate cold medians exceed the adjacent controls by 8.8ms and 5.6ms, while
the corresponding p75 differences are only 1.4ms and 0.6ms and warm medians
are lower. The additional pair passes its 16 timing gates. These observations
do **not** establish a threshold-breaching regression, causation, or a perceptible
slowdown. They also do not justify a claim of zero startup cost. Given the user's
explicit preference, the motion is conservatively rejected rather than promoted.

## Functional validation and separate release blocker

The 18 focused browser cases passed across six profiles: no startup clock
animations, 2.5x dial growth, real hand geometry forming a red check only after
acknowledgement, return to the original clock, cancelled stale completion,
rejected-save recovery and reduced motion. The 20 JavaScript suites passed
locally; the [candidate regression workflow](https://github.com/tbakorea/beyondplanner/actions/runs/49438204516)
also passed, including 23 Python tests.

The [full candidate browser workflow](https://github.com/tbakorea/beyondplanner/actions/runs/49438204254)
passed eight of nine projects. Desktop failed the existing on-demand coaching
test: `#modeToggle` intercepted the click on `#coachBubble`. The larger reserved
clock track crowded header controls in that environment. The failed assertion
was not weakened or bypassed. This unresolved UI collision is an independent
reason the candidate was not releasable. Preview deployment `8554184820`
succeeded; protected Preview interaction is not claimed.

The existing opening, save/load/retry paths, application assets and browser
tests are restored. No production account records were read or written.

## Raw evidence

- [Baseline 200](startup-clock-baseline-20261215.json)
- [Unchanged repeat 200](startup-clock-repeatability-20261215.json)
- [Candidate 200](startup-clock-candidate-20261215.json)
- [Additional desktop control 20](startup-clock-desktop-control-20261215.json)
- [Additional desktop candidate 20](startup-clock-desktop-confirmation-20261215.json)
