# Plan 11-01 execution evidence

Approved scope: native editable Dashboard tracer, then native marker copy/capture fidelity. The existing comments and collaboration workspace changes are preserved. DESIGN-01 remains open until phase verification.

## Task 1 — RED

- Added the authenticated `@11-01-insert` browser journey before production changes. Assertions cover preview isolation, canonical admission, complete local/peer/durable graphs, one Undo/Redo, native editing and reload.
- First command with port offset 400 stopped before test execution because sandboxed local socket binding was denied (`listen EPERM`). This is infrastructure evidence, not behavioral RED.
- Retried with authorized local process permissions and JUnit/list reporters. The first behavioral run timed out on the missing action; cleanup obscured its error. Preserved that report and added an explicit visibility assertion with failure-preserving cleanup.
- Precise RED: 0/1; `Mockups` button absent after the authenticated board loaded. Machine evidence classification: `RED_EVIDENCE_OK`. Commit `c556cca` contains the test.

## Task 1 — implementation and bounded repairs

- Added canonical `mockup-dashboard` revision 1, optional native frame marker, isolated real preview, receipt-backed insertion, pending-operation reconciliation and a named toolbar entry.
- Necessary deviation: extended the existing runtime entry union with `mockups`, preserving the same account/board/epoch activation fence for ordinary boards. Added an actual browser activation scenario. This adds no datastore or endpoint.
- Repair 1: corrected the local `accessScopeCurrent` import. The immediately overlapping browser build reported that static failure; no behavior ran. Both static checks then passed.
- Browser candidate 2: 0/2. Real preview and ordinary-board activation succeeded; insertion returned `TEMPLATE_DELTA_MISMATCH`, `Source property mismatch: text`.
- Repair 2: the decorative sidebar had `{insert: ''}`; native Yjs normalizes empty text away. Omitted that unused text property from canonical source. Source admission remains unchanged and exact.

## Retained evidence

Raw machine reports and browser artifacts are retained in ignored `.gsd` and runtime temporary output. They are excluded from publishable history because framework diagnostics contain host paths. Only organization-neutral findings are recorded here.

## Resumed verification

- Confirmed the two committed tracer tests passed in the prior run. The saved screenshot exposed a missing painted screen surface after native editing; computed white background alone did not establish visual fidelity.
- Added screenshot-pixel checks immediately after insertion, after Undo/Redo and after text editing. Initial insertion and immediate Redo pass. Editing after the history operation fails: white-pixel fraction is zero, and the native frame is `block-idle` with inline `visibility: hidden` while its children remain visible. The native graph still contains the frame. The JUnit evidence classifies as `RED_EVIDENCE_OK`.
- Two diagnostic runs stopped before behavior because of test-helper TypeScript narrowing errors. Corrected the helpers; these startup errors do not count as behavioral RED or product repair attempts.
- Added real-UI roundtrip coverage for native duplicate, system clipboard, Templates capture/save/insert and an unmarked ordinary-frame control. Initial roundtrip attempts stopped at title editing or asynchronous selection. Switched to the existing native Rename toolbar control and explicit observed selection/canvas focus. No source mutation is performed by those helpers.
- Native duplicate then reached its planned RED assertion: the copied frame existed with remapped children, but its marker was undefined. Classifier verdict: `RED_EVIDENCE_OK`; regression tests committed as `5a7716e`.

## Task 2 — implementation and retained failures

- Extracted the optional schema and strict supported-marker classifier into `src/mockups/frame.ts` (native screen adapters). Clipboard recreation retains the marker in the initial frame write while preserving native child and presentation-index remapping. Unmarked or unknown-marker frames follow the upstream path.
- Fixed the visual lifecycle defect by resolving cached marked-frame model instances to their current identity before the pinned native viewport hides stale entries after Undo/Redo. The next tracer passed actual pixel checks; visual inspection confirmed the opaque white surface, border and title remain visible after native text editing.
- Repair 1: the first clipboard registration duplicated an existing dependency identifier and prevented canvas startup. Replaced it using the installed container override API. The interrupted run retained two completed failures and one interrupted test; remaining cases were unrun.
- Repair 2: updating a newly created model inside an enclosing transaction ran before the model existed. Moved the marker into the native frame creation properties. The next combined browser result was 4/6: both tracers, native duplicate and the ordinary-frame control passed.
- Corrected the clipboard observer to retry Chromium's transient `ClipboardItem` invalid-state read. Added complete relative-geometry, rich-text and styling comparisons; those compare effective native defaults and normalize only floating-point translation noise below one millionth of a canvas unit.
- Repair 3 / necessary scope extension: the server's independent template property allow-list omitted the marker. A focused authenticated server RED returned `400 INVALID_TEMPLATE` for the supported marker. Extended `server/templates/repository.ts` (template input validation) and `server/templates/templates.test.ts` (authenticated marker admission regression) with exact-version acceptance and malformed/unknown rejection. No endpoint, datastore or migration was added.
- A diagnostic wait for the rejected response body stalled until test timeout. Final browser assertions use the actual HTTP status and successful UI acknowledgment; the failed diagnostic remains retained.
- Focused capture tests: 22/22. Affected template admission and canonical insertion server tests: 22/22. Both TypeScript checks pass.

## Final verification and closure

- The first final candidate passed 4/6. Clipboard content and marker were correct, but its pasted heading lay outside the current viewport; the test now uses the real Fit to screen control before editing. Templates saved and inserted successfully, but the content observer compared regenerated rough-renderer seeds and sorted records by JSON property order. Both were observer defects, with the original failures retained.
- The observer now sorts by relative geometry. It compares all native content fields except remapped IDs/layer keys and the `seed` field solely for `shapeStyle: General`. The pinned rectangle renderer calls `drawGeneralShape` for General and uses `seed` only in its rough-renderer branch. Rich text, colors, font properties, dimensions and all other observed properties remain compared. Native implicit Inter/normal/unlocked defaults are normalized; coordinate rounding is limited to one millionth of a canvas unit. Frame membership and unique copied IDs are asserted separately.
- Final command: `DALI_TEST_PORT_OFFSET=400 PLAYWRIGHT_JUNIT_OUTPUT_FILE=.gsd/11-01-final-2.xml npm run test:browser -- tests/mockups-native.spec.ts --project=prod --workers=1 --grep @11-01 --reporter=list,junit`. Result: **6/6 passed, zero skips**, including both tracer scenarios, duplicate, clipboard, Templates and the ordinary-frame control. Production build plus browser run took 57.1 seconds. The retained JUnit suite timestamp is `2026-11-16T02:33:30.425Z`.
- The rendered screenshot was inspected again after the passing run. Opaque white screen padding, the frame title and colorful native content remain visible after editing. Actual compositor-pixel assertions pass after insertion, Undo/Redo and editing.
- Task 2 committed as `0dcf332`. Verification ran in the shared candidate with unrelated comments/collaboration edits preserved. Raw logs remain ignored; this record makes no clean-checkout or full cross-browser claim.
- Both planned tasks are complete. DESIGN-01 remains pending for the complete nine-plan phase; continue 11-02 movement and non-scaling resize. Earlier phase deferrals are unchanged.
