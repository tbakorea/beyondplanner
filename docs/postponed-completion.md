# Completing postponed daily priorities

User-requested behavior, 2026-12-02: when an original daily priority is completed,
remove its pending postponed occurrences on dates after the completion date.

The previous completion path cleared the date/status on the original but did
not remove the separate task created by `schedulePostponedTask`. Completion now
follows explicit `postponeId` / `postponedFrom` links, including a chain postponed
more than once. It does not match by title, project, or repeat rule.

Data boundary: keep the original completion record, past/same-day records,
already completed entries, independent tasks and later recurring occurrences.
Record only the removed task IDs in the existing day deletion markers; broader
project/text markers could hide unrelated work. Shared automatic schedule
segments keep their independent owners. Undoing completion does not silently
recreate a removed future task; explicitly choosing a postponement date again
creates a new task that is not blocked by the old ID marker.

The action is persisted through the existing single-state API save and revision
merge. The conditional DB update, RLS, server revision archive, destructive-save
guard and recovery-history behavior are unchanged. No migration, startup cleanup
or production-account operation is performed. The original record and existing
server revisions retain the recovery path.

The expanded `postpone_regression.js` executes the production module. It failed
on the old code, then passed with future/chain removal, completed/past history,
same-title independent work, shared schedule ownership, a stale edited copy
merging with deletion, independent remote edits and explicit re-postponement.
The browser regression uses the real priority selector/date picker/completion
button, checks the fixture save, reloads and opens the future day. Both tests
are included in existing CI; desktop WebKit also runs the new browser case.
