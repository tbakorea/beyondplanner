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

## Verification and release

Candidate under validation. Record final local/CI results, paired startup
measurements and actual push/production verification below before marking this
release complete. Use only synthetic fixtures; do not access account records.
