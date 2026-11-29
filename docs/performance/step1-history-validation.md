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
