# Step 1: recovery-history validation finding

The restored browser CI exposed an existing failing task-recovery assertion on
the iPhone and iPad profiles. A new isolated regression reproduces it: editing
while resume validation has closed `accountSaveReady` produces no recovery
history even though this runtime already holds an acknowledged server baseline.

Data-safety boundary for the fix: permit recording the local before/after history
only after initial hydration has finished and the account-scoped runtime baseline
exists. An unvalidated disk cache cannot grant this permission. This affects
history capture only; the resume save gate, canonical DB load, CAS conditional
PATCH, destructive-overwrite checks, RLS and server revision archive stay intact.
No DB migration or production data operation is involved. The original failing
browser assertion must pass unchanged, and tests must also reject unvalidated
baseline capture and confirm history capture does not issue a database save.

The new Node regression failed before the fix and passed afterwards. All 19
JavaScript regression suites and 23 Python tests passed. The existing browser
task-recovery suite passed all 15 cases across the two phone profiles, iPad,
desktop Chrome and desktop WebKit after the fix. Remote CI must also pass before
promotion; the assertion that exposed the issue has not been relaxed.

## Other CI findings

- At the desktop CEO profile (900 x 1000), the 420px shell inherited a two-column
  introduction sized for a wide workspace. Its action column squeezed the text
  to a few characters, making the section about 500px tall and clipping the
  task area. Use a single introduction column in this existing narrow desktop
  mode. Keep all controls and the original Money input viewport assertion.
- The video test timed playback from before its screenshot and metadata checks.
  Slow CI screenshots could consume its 1.8-second budget before the canonical
  read was even released. Restart playback immediately before releasing that
  read, then observe the real boot-hidden transition within one second. A full
  3.2-second video wait would still fail. Keep the actual autoplay, silence,
  inline playback, duration, pause, reduced-motion and fallback checks.

These findings are bounded release blockers exposed by working CI, not a broader
step-2 interface redesign. The opening implementation is untouched.
