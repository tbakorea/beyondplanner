# Completion and save acceptance — 2026-12-08

This is the separately authorized App Store readiness task, not an early
execution of Sunday upgrade step 3. Baseline: `d3accff`.

## Evidence and bounded fix

Main browser run `47591951053` failed in the iPhone monthly carryover save
assertion and the stale weekly-save setup. Both traces record a completed
Playwright click but no ensuing task POST. Their adjacent filmstrip frames
show horizontal movement of the task panel around the first completion target.
The first failure occurs before the weekly stale-merge assertion; it does not
establish that a completed weekly task reopened in production.

`scrollDayPanel(panel, "auto")` was used for startup, resize and correction.
However, CSS declares `scroll-behavior: smooth !important` on the pager. The
`auto` option inherits that behavior instead of promising immediate alignment.
The 80ms correction could also start another smooth movement. Explicit user
page navigation still intentionally requests `smooth`.

The new browser reproduction disables snapping only in its fixture page to
isolate automatic positioning, places the pager 70px from its target, invokes
the production alignment function and holds a real mouse press for 120ms.
Against the original main assets it leaves the completion count at **0/20**.
The separate alignment observation is still 57px from its destination after
two animation frames. This makes the missed click reproducible without relying
on an occasional CI timing failure. Twenty ordinary first-click attempts on the
unchanged local app passed; those repetitions alone did not disprove the race.

Automatic alignment and its correction now explicitly request `instant`.
Explicit user paging retains smooth motion. No controls are replaced, and no
extra startup wait is introduced. The asset query version is advanced so newly
fetched HTML requests a distinct version of the updated application script.

This fixes the demonstrated moving-target defect. It is not a forensic claim
that every previous browser failure or reported account incident had this cause.

## Data safety and acceptance coverage

The save/load API, Supabase compare-and-swap write, revision baseline, merge
rules, recovery snapshots and pending-save gates are unchanged. No schema or
real account record is read or changed for these tests. The v6 movie/poster,
save-clock design, immediate data-ready entry and reduced motion are preserved.

`tests/browser/save-interaction.spec.js` adds four fixture journeys:

- Automatic alignment finishes before the held completion press can miss.
- Completed rows and counts appear while a POST is held; the header must not
  claim saved. A second completion during that request also survives save/reload.
- A sleeping device's independent offline text edit survives both newer
  completions from two other isolated contexts, followed by a fresh reload.
- An immediate restart after an offline completion preserves pending work;
  reconnecting acknowledges it, and another restart retains it without changing
  the next unrelated task.

The three-device test pins the original fixture date before opening pages.
Looking up the lexically last date after saves is invalid because calendar
rendering may legitimately add empty future days. Initial diagnostic failures
from that test assumption were corrected without changing any product merge
logic or expected completion/text values.

Existing monthly recurrence, carryover, postponed completion, stale save,
failed-wake, restart, navigation, scrolling and opening assertions remain.
Mac Safari's CI selection now includes the additional save journeys. Local
diagnostic runs use trace-off because this host can stall while archiving a
failed WebKit trace; the repository retains trace-on-failure for remote CI.

Final validation, performance comparisons and deployment evidence are recorded
in [the release follow-up](performance/save-release-20261208.md). These are browser-engine fixtures, not physical
iPhone/iPad testing or live Supabase account acceptance.
