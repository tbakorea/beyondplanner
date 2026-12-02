# Stable controls after unchanged resume validation

The 2026-12-02 candidate CI exposed intermittent task-history and monthly
completion failures. In the iPad trace, a full resume GET began at 172048ms
during `fill`, returned the identical canonical payload, and completed before
`fill` returned at 172123ms. The input still contained its original value and
no state POST followed. Resume unconditionally replaced active lists even when
the acknowledged database revision had not changed.

A deterministic browser reproduction holds the resume read, focuses a clean
task input, releases the same-version response, then checks element identity
and focus. It failed before the fix and passed afterwards. The original failing
history and monthly assertions are retained without increasing their timeouts.

The full canonical DB read is still required. Only an existing full row whose
revision exactly equals the acknowledged runtime revision, after successful
startup hydration and with an account-scoped runtime baseline, may skip state
replacement and list repaint. First startup, missing runtime proof and changed
server revisions retain normal hydration/merge behavior. This does not authorize
a disk cache or skip confirmation before saving. API conditional writes, RLS,
revision archive, pending edits and resume save gates are unchanged.

The complete-module regression checks the real confirmation request, stable
state references, startup exclusion and missing-baseline exclusion. All 19 JS
regression suites and 23 Python tests passed. Twenty browser resume cases passed
across phone, iPad, Chrome and desktop WebKit, including newer Mac revisions,
three independent contexts, failed reads and cold restart.

The unchanged original history and monthly-carryover cases were also run three
times each in four browser profiles: all 24 repetitions passed after the fix.
The minimal save-status renderer is also called after unchanged confirmation,
so a focused editor keeps its controls while the header leaves the checking state.
