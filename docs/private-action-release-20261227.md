# Private decision shortcut — release verification

Started 2026-12-27 22:21 KST. Base and observed production: `c85d037`;
Production deployment `8872022878`; Free version `e840cf50126100db6240`.
The public paid app hash matched main and lacked `data-open-decision`.
Therefore the afternoon implementation was local-only, not already deployed.

## Scope

Reuse the existing personal representative-decision card. A registered task can
be opened with one tap, by its original project-decision key AND actual task ID,
including its existing date. The next active registered task takes precedence
over a cancelled same-key historical record. Recheck the current source record
before opening; a missing record does not recreate a task. Pending canonical DB
validation blocks this navigation and reports a small status in the existing
card. No save-clock state is changed by that notice. Preserve row focus/scroll
through queued paints, without focusing an input or altering task completion.

The afternoon dirty worktree remains untouched. This isolated branch contains
only its UI/test changes and the additional exact-ID/readiness boundary checks.
Keep PR #2, header/performance work, sharing/PWA/output, existing privacy rules,
AI restrictions in Free, save/load APIs and actual business-source ownership.
No business integration, new schema, new permissions, activity tracking, staff
ranking, push, ads, external sends, paid services or price/contract edits.

The card explicitly distinguishes a private plan checkbox from a verified
contract, payment or construction result. Personal plans, diaries, finance,
backups and other accounts are neither queried nor aggregated. There is no
permitted business aggregate export available to this app in this task, so the
7/28-day staff denominator, meaningful participation, follow-through and real
business outcomes remain **unmeasured / unconfirmed**, never assumed zero.

## Local checks

- Latest related browser selection: **95 passed** across all nine configured
  phone/tablet/desktop Chrome/WebKit profiles. Includes paid/Free, original IDs,
  stale/removed sources, cancelled historical duplicates, future dates, login
  entry, paused DB validation and genuine pending Korean edits with retry.
- Existing Node regressions: **22 suites passed**. Python: **45 tests passed**.
- The hypothetical aggregate contract passes deduplication/approval/private-data
  exclusions. It is a test-only design, not a runtime integration or proof of
  authorization in another app.
- Syntax, generated Free consistency and diff checks passed. Fresh comparable
  entry measurements and remote checks are required before production promotion.

## Evening verification follow-up

Fresh same-environment measurements completed: baseline/repeat/candidate each
200 samples (600 total), 400 startup guards passed. First-usable median changes
were -2 to +2 ms; request counts remained 14–15. Declared assets grew 4,005 bytes.
The offline Free smoke preserved the existing incomplete original task without
cloud APIs. Evidence is in the conversation's private-action-release-20261227
artifact directory, outside the product and service-worker caches.

Remote run 52116199711 exposed nondeterminism in the new removed-source test:
it mutated the fixture before registration finished, and a queued paint could
replace the old button between pointer events. Wait for the authoritative save
and invoke the deliberately stale handler in the same browser turn as fixture
invalidation. Keep the task-preservation/no-recreation assertions unchanged;
the separate paid/Free tests still use real pointer clicks and focus checks.
This follow-up changes only tests/documentation; runtime assets are identical
to candidate 982066d. Fresh remote checks remain required before promotion.

## Release controls and remaining verification

The instruction to revalidate and stage a rollout was relayed from the secretary
thread. Honor any native direct-approval/risk gate; do not substitute a provider,
browser merge or alternate push route after a rejection. Publish only the scoped
candidate through the normal Git/CI/Preview flow if authorized. Main promotion
must preserve current ancestry and every unrelated change.

Post-release checks must use public static assets/configuration and a logged-out
entry only. Do not inject synthetic records/accounts into the production origin,
read a real account or write a production fixture. Authenticated shortcut flows
are verified on the isolated local entry paths; actual private-record use and
physical devices remain outside this smoke test.

Rollback only a confirmed code regression with a targeted revert and normal
push; preserve business/private records and never restore an older DB snapshot.

## Thirty-day experiment

A UI availability pilot can begin only after verified authorized production
rollout. Business outcome measurement has not begun. Keep search-time 30%
reduction and 95% success as hypotheses, with baseline unmeasured; use consented
synthetic-task usability sessions rather than private employee telemetry. Real
contract/payment/approved-milestone outcomes belong to their source work apps
and require an already-authorized aggregate, verified evidence and deduplication.
Do not infer revenue from login or private completion. No actual source link or
employee usage measurement is added here. The construction example is synthetic
test material only; no fitness employee receives property-sale tasks.
