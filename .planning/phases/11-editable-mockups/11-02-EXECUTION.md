# Plan 11-02 execution evidence

## Northwest tracer

- Starting source: `e61a18a`; shared comments/collaboration edits were present and preserved.
- The first browser launch failed at local socket binding inside the sandbox. It executed no test assertions and does not count as behavioral RED.
- Authorized browser rerun: `DALI_TEST_PORT_OFFSET=400 PLAYWRIGHT_JUNIT_OUTPUT_FILE=.gsd/11-02-origin-red.xml npm run test:browser -- tests/mockups-native.spec.ts --project=prod --workers=1 --grep @11-02-origin --reporter=list,junit`.
- Result: 0/1 passed. The actual northwest pointer resize changed screen geometry but left children at their original world coordinates. The exact content comparison detected changed relative offsets. The named test reached its planned assertion.
- The unchanged JUnit report and semantic assessment passed `check tdd-red-evidence` with `RED_EVIDENCE_OK`. Raw runtime output remains ignored because framework diagnostics include local host paths.
- RED commit: `aa1f8d7`.
- Initial implementation static checks caught an unexported native identifier, a container-provider API mismatch, and geometry typing issues. These were repaired before browser verification; no library was installed.
- Initial pure geometry tests: 2/2 passed, covering nested unique leaves, fixed/moved origins, missing children, cycles, invalid/overflowing bounds.
- Browser/build ownership was handed to the catalog executor after the RED run. Source remained frozen while the shared screen-feedback invocation also exercised the northwest tracer.
- Shared production feedback command: `DALI_TEST_PORT_OFFSET=400 PLAYWRIGHT_JUNIT_OUTPUT_FILE=.gsd/11-03-screens-feedback.xml npm run test:browser -- tests/mockups-gallery.spec.ts tests/mockups-native.spec.ts --project=prod --workers=1 --grep '@11-03-screens|@11-02-origin' --reporter=list,junit`. Result: 7/7 passed, exit 0; the northwest tracer passed in 4.1 seconds and completed peer convergence, exact Undo/Redo and durable reload assertions.

## Native seam

BlockSuite 0.22.4 registers frame interactions under the named `GfxViewInteraction` service. The adapter preserves the installed ordinary-frame configuration and replaces only marked-screen resize handling. Native temporary geometry uses stash/pop; completion runs within the native transaction and the existing reservation/history wrapper.

Official reference: BlockSuite, [edgeless data structure](https://github.com/toeverything/blocksuite/blob/main/docs/components/editors/edgeless-data-structure.md) (frame and group relationships). Exact handler behavior was checked against the installed pinned source. Context7 documentation was refreshed during implementation.

## Expanded behavior

- Task 1 implementation commit: `06af6f4`. Its separate post-commit northwest feedback gate passed 1/1 in 30.4 seconds, including the production build.
- The first active-cancellation probe timed out awaiting an additional reservation response after selecting the native title. It did not reach its planned assertion and is invalid RED. The fixture now observes actual temporary model displacement before Escape; content, history and peer assertions remain intact.
- The corrected cancellation probe was handed to the catalog executor's next component/search run to share the build. Production geometry remained frozen during that invocation.

## Task 2 checkpoint — 2026-11-16

Task 1 is complete. Task 2 remains incomplete; no Task 2 production implementation or valid cancellation RED was produced. No completion summary, requirements advancement or shared planning-state update was made.

### Retained attempts

1. The initial cancellation helper waited for a new `/live/reserve` response before pointer movement and timed out after 120 seconds. The planned cancellation assertion was unreached.
2. The next helper used the existing complete pointer sequence with an added temporary-geometry barrier before Escape. In the shared component/search run, the temporary frame geometry never changed before that barrier's 20-second timeout. The planned cancellation assertion was again unreached. That shared run ended 6/10 passed; its three catalog failures belong to Plan 11-03.
3. The fixture then set native selection directly, without changing document content, and awaited a new reservation response before movement. An initial expanded invocation stopped before tests because two imports for the reference tests were unused while those tests were being authored. Completing the test definitions resolved those static errors. The final combined run below exercised the isolated-selection fixture and still timed out at the reservation barrier.

These results establish an unresolved fixture/gesture-sequencing problem. They do not establish why the reservation response was absent. The earlier explanation that a title-click lease was retained is an unconfirmed hypothesis, not an observed cause. Further repair is frozen at the executor's bounded-attempt checkpoint.

### Final combined gate

Command: `DALI_TEST_PORT_OFFSET=400 PLAYWRIGHT_JUNIT_OUTPUT_FILE=.gsd/11-03-components-fixed.xml npm run test:browser -- tests/mockups-gallery.spec.ts tests/mockups-native.spec.ts --project=prod --workers=1 --grep '@11-03-components|@11-02' --reporter=list,junit`.

Result: **9/16 passed, 7 failed, zero skipped**, exit 1, 4.5 minutes. Catalog component cases passed 8/8. The native mockup cases passed **1/8**:

| Native case | Observed result | Unreached scope |
| --- | --- | --- |
| Eight handles, shrink and move | Timed out after 10 seconds awaiting a successful reservation response at the first handle press | Handle geometry, complete graph emissions, shrink/move and drag cancellation |
| Nested native groups | Timed out after 120 seconds waiting for the Group button during nested-group fixture creation | Nested resize, derived bounds and history |
| Peer reservation and locked child | Peer denial, unchanged graph/history and local child locking assertions completed; the subsequent locked resize timed out awaiting a successful reservation response | Locked resize/move completion assertions |
| Long text, toolbar styling and independent resize | **Passed** in 4.1 seconds | None for this case; exact peer convergence and reload completed |
| Active resize cancellation | Timed out at the 10-second reservation barrier | Actual active resize, Escape, unchanged history and zero peer emissions |
| Imported reference image and note | Reference creation and screen insertion completed; first expansion timed out at the reservation barrier | Overlap, unchanged reference geometry and membership |
| Ordinary native frame | Frame selection created a local ordinary frame, but durable graph acknowledgment differed before any resize | Ordinary resize/membership comparison and Undo |
| Northwest tracer with modified helper | Timed out at the new reservation barrier | Current-candidate tracer assertions; this does not replace the earlier passing committed helper result |

The ordinary-frame failure is an observed local-versus-durable graph mismatch during native fixture construction. Its cause is unconfirmed; no adapter resize was invoked. Do not label it a screen-resize regression or silently discard it. JUnit represents six of the seven failures as `error` elements and the durability mismatch as `failure`; parsers must count both.

Final focused pure geometry: **2/2 passed**. Final `npm run typecheck` and `git diff --check`: **passed**. No native browsers beyond production Chromium were run.

### Frozen inventory

- Committed Task 1: `aa1f8d7` (behavioral RED) and `06af6f4` (geometry adapter and pure tests).
- The adapter and geometry files remain exactly at the verified Task 1 source. All Task 2 candidate work is in `tests/mockups-native.spec.ts` (expanded native gesture tests), left uncommitted so failed fixture evidence remains inspectable.
- Uncommitted test-diff SHA-256: `c0b11150d9c8e36e830e1831bbdda47f00af42be1d638b9ffc20ac45addc20d4`.
- Source SHA-256: frame adapter `5aaa20e3d2795df953df47984af3c9ec8791876d1f5ba3cf3c683004882cddd5`; geometry `77d8c9ebc48856a6e6408ceada9ed53a63538867e0b8fdf5e083525b3b71dbc6`; geometry tests `6c2d2d33a1db4e613c411200618a3fcaf7eec6d40babe880a165afeffe5f01ac`; native browser tests `0383d771965e404f2bb3617e1571616c708bb1875392c796fb898e966aa22e66`.
- Shared HEAD at final inspection: `30f0a610c5bea5e6e18e9692f0f1b987a0adf1fc`. Catalog and preserved comments/collaboration changes are outside this executor's ownership. Verification used that shared candidate, not an isolated checkout.
- The final combined invocation terminated. Browser/build ownership returned to the catalog executor; no native test process remains owned by this executor.

### Proposed next bounded repair

1. Inspect actual pointer hit targets, composed paths, current selected IDs and reservation request/release timing around the last passing complete native gesture. Compare against `06af6f4` without changing protected application behavior. Establish an event-based barrier for an active native resize before testing Escape.
2. Correct nested-group and ordinary-frame fixture creation through supported, admitted native actions. Retain the ordinary-frame durability mismatch as separate evidence; characterize an independent unmarked frame without requiring nested-frame construction as a prerequisite.
3. Reproduce a genuine cancellation or locked-descendant behavior assertion before implementing Task 2. Then add marker-scoped cancellation and denied-move handling, run all eight native cases and the original tracer, and finish atomic graph/history verification. Preserve every current assertion; do not lower coverage to obtain a passing run.

Independent catalog execution can continue within its separate file ownership. DESIGN-01 and Plan 11-02 remain open.

## User-authorized bounded retry — 2026-11-16

The user selected **“Fix the test setups and retry (Recommended)”**. The retained checkpoint above describes the earlier candidate and remains historical evidence. The following investigation and implementation were explicitly authorized.

### Established fixture causes

- The installed frame-resize wrapper captures pointer events into a private SVG preview and requests the complete reservation on **pointer release**. Before release, the shared frame model remains unchanged. Live hit-target inspection reached the actual native resize handle. Waiting for a reservation or model displacement before release was therefore an incorrect fixture precondition. The diagnostic run (`.gsd/11-02-retry-diagnostic.xml`) passed the complete original resize and failed the premature cancellation barrier, 1/2.
- The corrected helper verifies that the private preview appears and changes while the shared frame geometry stays unchanged, then releases the pointer and awaits successful admission. Escape and pointer cancellation are exercised while the preview is active.
- Native nested grouping is reachable through **More → Group section**. The direct Group button is hidden for an already selected group. Tests now use that supported action for both levels and await durable acknowledgment.
- The ordinary-frame control now creates an independent native rectangle and draws an ordinary frame around it through the actual tools. This fixture reaches acknowledged storage before resize. The earlier nested-frame construction mismatch remains retained above; its underlying cause was not investigated by this plan.
- Complete-graph observers are installed once per page, with only the observation buffers reset between handles. Installing another subscription for every handle duplicated identical recorded emissions. Atomicity assertions remain unchanged.

### Behavioral RED and repair

The corrected eight-case invocation (`.gsd/11-02-retry-behavior-red.xml`, suite timestamp `2026-11-16T12:42:45.765Z`) passed 6/8 and reached a genuine product failure: after an admitted native title drag, the screen and its locked descendant moved. The assertion **“one locked descendant denies the entire screen move”** failed. The other failure was duplicate observer registration described above. This exact locked-descendant failure passed the semantic and structured `tdd-red-evidence` gate with `RED_EVIDENCE_OK`; the raw failed report remains unchanged. Expanded tests and the fixture repair were committed as `68f491d` before production changes.

The marker-scoped drag extension now checks the complete native-expanded closure for current model identity, finite geometry, lock status, write access and reservation coverage. A rejected initialization prevents the whole move. Active Escape, pointer cancellation or invalidated authority restores the original temporary leaf geometry, leaving derived group bounds to follow their leaves. Native completion still owns the complete document transaction and personal-history scope. Ordinary frame paths continue through their installed native handlers.

The first repaired production run (`.gsd/11-02-retry-green.xml`) passed all behavior assertions and 7/8 complete cases. The remaining cleanup failure was the intentional peer-reservation HTTP 409 appearing in the runtime error collector. The fixture now awaits the exact reservation POST response and exact error console event from that endpoint, then consumes exactly one matching owner error. Other runtime errors remain subject to the existing failure assertion. The cancellation case additionally exercises both Escape and pointer cancellation for private resize previews and active native screen moves.

### Final gate and completed source

Command: `DALI_TEST_PORT_OFFSET=400 PLAYWRIGHT_JUNIT_OUTPUT_FILE=.gsd/11-02-retry-final.xml npm run test:browser -- tests/mockups-native.spec.ts --project=prod --workers=1 --reporter=list,junit`.

Result: **14/14 passed, zero failures, zero errors, zero skipped**, exit 0. The report suite timestamp is `2026-11-16T12:49:34.096Z`; total invocation time was 107.194 seconds including production startup/build. All eight Plan 11-02 cases passed, together with the six Plan 11-01 insertion, editing, duplication, clipboard, template and ordinary-frame identity cases. The final candidate became source commit `4a4584c` without further source edits.

`npm test -- src/mockups/geometry.test.ts`: **2/2 passed**. `npm run typecheck`, `npm run typecheck:server`, and `git diff --check`: **passed**. Staged changes were limited to this plan's frame adapter and native browser tests; privacy review found synthetic fixtures and no private operational data. No tracked files were deleted.

The native browser invocation terminated and released the exclusive browser/build slot. The four owned source/test files are committed. Unrelated dirty comments/collaboration work remains preserved. The final summary records Plan 11-02 completion; shared planning progress and requirement aggregation remain assigned to the parent executor. DESIGN-01 remains a phase-wide requirement with later approved plans.
