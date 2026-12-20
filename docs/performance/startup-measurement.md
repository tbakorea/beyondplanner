# Startup measurement protocol

Established for upgrade step 1 on 2026-11-29. This is an isolated synthetic
regression benchmark, not a measurement of the user's devices or Supabase latency.
The product baseline is `e5c4440`. An unchanged-product pair establishes the
measurement's stability before a candidate comparison. Step-1 product fixes
preserve recovery history during resume validation and prevent the desktop CEO
introduction from squeezing its text into a tall column. Opening logic, media
and styling are unchanged. See [step1-history-validation.md](step1-history-validation.md).

## Run

Install the repository's locked Playwright dependencies and its browser runtimes.
Use the same computer, browser versions and channel for both runs. The runner
starts and stops its own loopback-only fixture server on port 8766; it refuses
an occupied port rather than reusing another process. It never accepts a
production URL or uses a real account. `--port` selects another free local port.

```sh
git worktree add --detach /tmp/planner-startup-baseline e5c4440
node scripts/measure_startup.cjs --samples 10 --profiles desktop,iphone-compact,iphone-large,ipad,mac-webkit --app-root /tmp/planner-startup-baseline --output /tmp/startup-baseline.json
node scripts/measure_startup.cjs --samples 10 --profiles desktop,iphone-compact,iphone-large,ipad,mac-webkit --baseline /tmp/startup-baseline.json --output /tmp/startup-candidate.json
```

Use `--channel chrome` for a local Chrome installation; omit it for the bundled
Chromium used in CI. The channel must match between runs. `PLAYWRIGHT_BROWSERS_PATH`
may locate an already installed runtime. `--python` selects a Python executable.
Separate Chrome/WebKit report files are also supported by selecting profiles;
compare each against a baseline containing those same profiles.

## Controlled conditions

- Two fixed fixture shapes, active date **2026-11-29**: `short` has 20 open tasks
  and one appointment; `year` has the same active day plus 364 days of 20 completed
  tasks, totaling 7,300 tasks. IDs and data hashes are deterministic. No live
  account or real business records are read.
- The browser's Date is offset to that date while advancing normally. Timers,
  requestAnimationFrame and performance.now are not mocked. Time zone is Seoul.
- Each cold sample uses an empty browser context. Each warm sample uses a new
  context, one priming navigation, then a reload in the same context. Cold/warm
  order alternates between repetitions to reduce ordering bias.
- There is no Playwright request routing: routing disables HTTP caching and
  would invalidate the warm-cache comparison. The fixture server instead sends
  `connect-src 'self'` to prevent external fetches while allowing normal HTTP
  cache behavior. Canonical reads and checkbox saves use the real local HTTP
  fixture store. The benchmark checks the acknowledged completed task there.
- Server delay is zero, CPU throttle is 1 (unthrottled), motion is enabled, and
  there is no imposed network throttle. Run sequentially; avoid concurrent
  performance runs or heavy local workloads. CI and Mac timings are distinct
  environments and must not be compared to one another.
- The five profiles cover desktop Chromium, two iPhone-sized WebKit contexts,
  iPad-sized WebKit and desktop WebKit. These are browser profiles on the host
  computer, not physical-device or native Safari measurements.

## Metrics

| Metric | Meaning |
| --- | --- |
| `firstUsableMs` | Navigation start to two animation frames after a real Today input exists, the canonical read has completed and the app is no longer inert |
| `bootHiddenMs` | Boot overlay starts hiding; its later 360ms DOM cleanup is not treated as a startup delay |
| `dbRequestStartMs` / `dbResponseEndMs` | Same-origin Resource Timing for the first canonical `/api/state` read |
| `dbTransferMs` | Request start through response end on the fixture server; this is not an internet/DB round trip |
| `afterDbUsableMs` | First usable Today frame minus canonical response end, including parse/prepare/render work |
| `checkboxPaintMs` | Captured pointer-down to two animation frames after the completed row is reflected |
| `saveAckMs` | Checkbox pointer-down through the real fixture save acknowledgement shown in the header |
| `enterPaintMs` | Enter key-down on an edited daily task through two animation frames, including synchronous dependent refresh work |
| `enterHiddenNodes` | Direct child nodes added to hidden Month/Week grids during that Enter feedback interval |
| `weekPaintMs` | Captured Week navigation pointer-down through two animation frames after the Week view is active |
| `longTaskMs` | Startup Long Tasks API durations when supported; `null` on unsupported engines |
| `requestCount` | Requests initiated no later than the first usable frame, including pending media |
| `encodedBytes` / `transferredBytes` | Resource Timing totals available at the startup snapshot, including HTML; unfinished resources may not yet contribute bytes |

The JSON includes raw samples, median/p75/max summaries, fixture hashes, product
asset hashes/sizes, browser version, platform and channel. `appCommit` records
HEAD; run the release comparison on a committed product candidate and verify its
asset manifest, since measurements of uncommitted edits would otherwise describe
HEAD plus those edits. Its declared-asset manifest is separate from variable
transfer/cache measurements. From step 3, the shared asset inventory includes
both linked stylesheets and all optional scripts declared in the HTML feature
manifest, even when an optional script is not fetched during startup. Legacy
monolithic releases remain measurable with the same runner.

## Acceptance

1. Establish the baseline before changing production behavior. Run an identical
   product twice first to check measurement stability.
2. For each profile, fixture and cache mode compare `firstUsableMs`,
   `afterDbUsableMs`, `checkboxPaintMs`, `enterPaintMs`, and `weekPaintMs` separately.
   The median must not exceed baseline + **max(10%, 50ms)**; p75 must not exceed
   baseline + **max(15%, 80ms)**. These are noise/regression budgets, not promised
   speed improvements. The runner exits unsuccessfully on a breached gate.
   From step 4, the same runner edits the acknowledged task and presses Enter
   before Week navigation, checks the HTTP store again, and retains its Enter
   timing/hidden DOM work. Both old and new products use this instrumentation;
   the five-metric comparison has 200 gates across the twenty profile groups.
3. Comparisons require identical fixture hashes, OS/architecture, browser
   versions, channel and viewport, with no reduction in sample count. A browser,
   host or OS update requires a paired baseline on the previous product commit
   under the new environment. Review actual hardware/workload comparability too.
4. Reject page exceptions, missing canonical reads, unacknowledged edits or
   unusable controls independently of timing. Retain the existing functional
   startup/video/reduced-motion, data, carryover and resume/merge checks.
5. Review asset bytes and request counts as well as timing. Do not delete old
   versioned media merely to shrink the repository: cached HTML and existing
   preview links may still refer to it, and unrequested assets do not load.

The desktop CI job runs a small smoke sample to verify the measurement path and
uploads its JSON. It does **not** compare Linux CI timing to the Mac baseline.
For a release, use the full paired comparison in a controlled environment.

## Release and recovery

Use a fresh worktree based on `origin/main`, preserve unrelated edits, and push a
locally verified candidate branch first. Require the regression workflow and all
browser matrix jobs to pass before fast-forwarding the reviewed candidate to
the deployment branch. Inspect the provider's Preview result and public assets
where accessible; record protected Preview access accurately rather than
weakening its access controls.

After promotion, verify the expected commit/deployment and public HTML, versioned
assets and DB configuration without writing fixture data to production. Allow
bounded retries for deployment propagation. A confirmed product regression calls
for a targeted revert of the release change and ordinary push, then revalidation.
Never force-push, discard user edits or restore the user's DB to an older state.
Record a failed candidate, rollback or unavailable check with the actual evidence;
do not label it released or proceed to the next step.
