# Header controls — 2026-12-22

Requested at 15:03 KST: replace the mismatched Settings gear and trailing menu
in the supplied iPad image, refine their behavior, verify and commit/push.
Baseline: `982ae2d` on origin/main. Isolated branch `ui/header-controls-20261222`
preserves the original worktree's unfinished decision-screen edits and reviews.

## Design and behavior

Use matching 22px, 1.7-stroke inline SVG symbols: adjustment sliders for Settings
and four rounded tiles for More. No emoji, icon font or additional network
asset. Restrained forest color, consistent rounded controls and 44px touch
targets fit the existing app. More has a visible name in the header and phone
dock; opening it fills one tile and shows an explicit expanded state. The
desktop/iPad panel opens directly below its trigger; phones retain the reachable
bottom sheet above the dock. The open panel clamps inside the viewport even in
the narrow desktop CEO pane and follows window resizing. Narrow tablet/window headers put Search and Money
in More so the primary controls remain on screen; both remain one menu away. The
existing grouped menu, search, Money, annual navigation and security tools stay
reachable. The approach follows the clear symbols and deliberate action
grouping in [Apple's toolbar guidance](https://developer.apple.com/design/human-interface-guidelines/toolbars).

The header Settings shortcut opens display/behavior preferences directly; the
menu Settings entry opens user/account setup. Both existing tabs remain.
Keyboard Down/Up enters menu shortcuts, Left/Right and Home/End move among
visible shortcuts, and Escape/Close returns focus. The Settings user tab now
references an existing labelled panel. Korean/English menu names survive
restart without requiring a Settings visit.

The menu no longer carries the old save dot or has its name replaced by save
status. The existing clock and connection/status feedback still reflect real
acknowledgement. This changes navigation/presentation only: no save scheduling,
API/DB, cache authority, snapshot, recurrence or task-lifecycle changes.
Opening media and the immediate data-ready exit are unchanged.

## Final validation

Product `ab2c19ba15d9766057a1ba7d5d8374bbf768aa84` was pushed normally to main
at approximately 15:41 KST. It includes the original control change `d41171c`
and the final anchored, viewport-safe layout. No original-worktree mutation or
force push; unfinished user edits remain excluded.

- Syntax and `git diff --check` passed. All 20 JavaScript regression files and
  all 23 Python tests passed after the final positioning logic was added.
- Initial affected-path local coverage passed 93 cases (three intentional
  profile skips), including opening, reduced motion, pending acknowledgement,
  offline restart and independent contexts. Final layout/navigation coverage
  then passed **42 cases in nine profiles**, including complete 44px target
  visibility, unclipped panel bounds, an 8px trigger gap after animation,
  Korean input/save/reload, distinct Settings tabs, language persistence and
  keyboard/focus behavior. Intermediate layout failures were corrected without
  removing the viewport or target-size assertions.
- Final [regression CI](https://github.com/tbakorea/beyondplanner/actions/runs/50991244555)
  and all nine [browser CI projects](https://github.com/tbakorea/beyondplanner/actions/runs/50991244483)
  passed before promotion: **340 passed, 22 intentional profile skips**. This
  includes existing startup, save, recurrence, resume, scroll, memo and assistant
  checks. Browser emulation is not physical-device validation.
- Preview `8749833309` succeeded. Direct access redirected to Vercel sign-in;
  authenticated Preview interaction is not claimed. See
  [access observation](header-controls-preview-20261222.json).

## Startup comparison

Retained **600 valid samples**: baseline 200 (`982ae2d`), unchanged repeat 200
(`982ae2d`), final candidate 200 (`ab2c19b`). Same Darwin arm64 host, Node
24.16.0, Chrome 160.0.8195.44 and WebKit 26.0. Five browser profiles, two fixed
synthetic histories (20 current tasks / 365 days with 7,300 tasks), cold and
primed warm contexts, ten samples per group. These are local HTTP fixture
measurements, not real Supabase or physical-device latency.

The original baseline completed before the final UI checks. An early repeat
was stopped and excluded when UI work resumed; it is not part of the retained
600 samples. The final repeat and candidate ran sequentially after local UI
browsers stopped. Browser versions, fixture hashes and profile settings match.

- [Baseline](startup-header-baseline-20261222.json)
- [Unchanged repeat](startup-header-repeatability-20261222.json)
- [Candidate](startup-header-candidate-20261222.json)

Both comparisons pass **200/200** established timing guards. Against the first
baseline, candidate first-usable median deltas range from -1.0 to +7.7ms,
and p75 from -4.7 to +8.4ms. Against the unchanged repeat, medians range from
-7.0 to +3.5ms and p75 from -7.0 to +9.3ms. For example, desktop/short/warm
medians are 48.4 / 53.8 / 56.1ms; unchanged-product drift is visible, so this
does not establish zero startup cost or a user-perceived speed improvement.
The candidate meets the existing release budgets and adds no mandatory wait.

Post-DB usability median deltas versus baseline range from +0.6 to +9.0ms;
checkbox paint -10.8 to +13.0ms, Enter paint -9.0 to +3.2ms, Week navigation
-1.0 to +4.3ms. Save-ack medians range from -4.4 to +8.9ms and p75 from
-5.9 to +4.0ms. The real fixture store acknowledged every measured checkbox and
text edit. Hidden Month/Week node work remains zero in every sample.

Startup request medians remain **12** in every group. Declared bytes grow
6,470 total: HTML +831, app.js +1,857, existing More CSS +3,782. All other
declared asset hashes, including v8 opening media and the main stylesheet,
are unchanged. No new font, external asset, library or startup request.

All table timings are milliseconds.

| Profile / fixture / cache | First usable median: old / repeat / new | First usable p75: old / new |
| --- | --- | --- |
| desktop / short / cold | 108.3 / 107.5 / 111.0 | 118.9 / 114.2 |
| desktop / short / warm | 48.4 / 53.8 / 56.1 | 55.1 / 63.5 |
| desktop / year / cold | 188.9 / 188.8 / 190.6 | 191.4 / 194.3 |
| desktop / year / warm | 156.2 / 154.1 / 156.8 | 158.8 / 158.8 |
| iphone-compact / short / cold | 144.0 / 148.0 / 150.0 | 145.0 / 150.0 |
| iphone-compact / short / warm | 58.0 / 60.0 / 61.0 | 59.0 / 62.0 |
| iphone-compact / year / cold | 232.0 / 237.0 / 236.0 | 234.0 / 239.0 |
| iphone-compact / year / warm | 179.0 / 182.0 / 184.0 | 181.0 / 184.0 |
| iphone-large / short / cold | 144.0 / 148.0 / 148.0 | 144.0 / 149.0 |
| iphone-large / short / warm | 58.0 / 60.0 / 60.0 | 58.0 / 61.0 |
| iphone-large / year / cold | 233.0 / 237.0 / 236.0 | 234.0 / 238.0 |
| iphone-large / year / warm | 178.0 / 181.0 / 183.0 | 180.0 / 185.0 |
| ipad / short / cold | 185.0 / 190.0 / 187.0 | 186.0 / 188.0 |
| ipad / short / warm | 82.0 / 83.0 / 83.0 | 83.0 / 84.0 |
| ipad / year / cold | 273.0 / 279.0 / 272.0 | 276.0 / 274.0 |
| ipad / year / warm | 199.0 / 202.0 / 203.0 | 199.0 / 204.0 |
| mac-webkit / short / cold | 185.0 / 189.0 / 184.0 | 185.0 / 185.0 |
| mac-webkit / short / warm | 82.0 / 84.0 / 85.0 | 83.0 / 88.0 |
| mac-webkit / year / cold | 262.0 / 267.0 / 261.0 | 263.0 / 261.0 |
| mac-webkit / year / warm | 203.0 / 206.0 / 205.0 | 205.0 / 207.0 |

## Production and remaining scope

Production deployment **8749993094** succeeded. At
`2026-12-22T06:41:46Z` (15:41 KST), public GETs to
`https://beyondplanner.vercel.app` matched all eleven declared asset hashes;
configuration reported `supabase-db`. See the
[read-only production check](header-controls-production-20261222.json).
No account records were read or written and no DB changes were applied.

The following evidence commit changes documentation only; validated runtime,
test and workflow bytes stay identical. No unresolved blocker remains from
this request. The separate December 27 stage-5 acceptance remains scheduled;
this manual design request does not execute it early.
