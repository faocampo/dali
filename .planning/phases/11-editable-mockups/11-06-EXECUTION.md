# Plan 11-06 execution evidence

Status: blocked checkpoint, two of three tasks complete. DESIGN-01 remains phase-wide; no plan completion or acceptance claim.

## Initial capture RED

The new exact-screen-membership unit test failed because capture included an unrelated reference object located inside the screen bounds. Expected IDs were child, group, outsideChild and screen; actual IDs additionally included reference. The target ran; other 22 capture tests passed.

The first evidence-record creation command had a syntax error. Its corrected TAP record was rejected by the classifier because the runner's multiline diagnostic YAML did not parse as supported TAP. The unchanged target was rerun with JUnit output; the classifier returned RED_EVIDENCE_OK. Original TAP, stderr, JUnit and JSON records are retained in ignored local evidence.

Commit `70d86bc` contains the failing test. The scoped correction excludes spatial inference for marked screens while preserving explicit group closure, formatting, marker and ordinary-frame spatial capture. The focused suite then passed 23/23.

## Initial frozen browser run

Four production Chromium tests ran against 502 frozen source/server/test/script/config files; all fingerprints matched afterward. Both reuse tests passed: two independent screen copies with editing, reload and native duplicate; selected component capture, source object deletion, reload, two copies and independent editing.

Both export tests failed at the intended screen background assertion: downloaded frame and selection PNG pixels were transparent RGBA (0,0,0,0), expected opaque white (255,255,255,255). Dimensions passed before the failure. JUnit classifier returned RED_EVIDENCE_OK. Commit `e9c0c7a` records these tests. A later navigation-pixel expectation was corrected against the actual catalog color before implementation verification; this assertion was unreached in the initial RED and does not authorize the production fix.

The correction includes the marked frame in its exact-frame scope and paints its resolved native background beneath constituents, avoiding editor title/border rasterization. Ordinary frame scope is unchanged. The first static check identified the native background's structured Color type; the correction now resolves it through the installed ThemeProvider.getColorValue API. Both client/server TypeScript checks and 25/25 focused capture/export unit tests passed.

Export production commit: `9d57d00`. Frame and selection export cases each validated 1×/2× output, white/transparent settings, opaque background/navigation pixels, native heading pixels and a regenerated export after real label editing. The blank native screen case also passed. Both inherited ordinary-frame controls passed.

## Follow-up execution history

The next combined production Chromium run finished 15/20 passed in 4.8 minutes with all 503 frozen fingerprints unchanged. The seven owned cases returned five passes: both reuse journeys and all three export cases. Both ordinary-frame controls and both inherited native capture regressions passed. The nine access cases owned by Plan 11-07 returned six passes and three failures; their diagnosis remains with that plan.

Owned failures remain retained in the full JUnit report, log and copied test-results directory. The E7 fixture used 122 characters although the existing name limit is 120; Save correctly remained disabled. The corrected fixture explicitly asserts this validation before entering a 120-character name. The coexistence test entered peer text immediately after double-click without awaiting native editor focus; the expected text never reached the snapshot. The next fixture adds an explicit contenteditable-focus barrier before typing. Neither failure authorizes an additional product correction. Original assertions remain.

An intermediate access status update incorrectly inferred presentation passed from a partial log tail. The full log showed its failure; the parent and owning agent were corrected immediately. Terminal counts above are authoritative.

The 41-case combined candidate then finished 37 passed / 4 failed with unchanged frozen inputs. The E7 test reached a genuine required-content defect: removing declared screen children produced an optional-preview fallback with insertion enabled. The parent authorized the scoped extension to TemplateDetail and its focused unit tests. Both the unchanged browser assertion and seven new unit reference/cycle/identity cases produced classified RED evidence. Complete/blank-screen control passed. Commit `83f9513` preserves RED; `a5601e3` implements bounded required closure validation before thumbnail readiness and the earlier capture fix. Optional thumbnail failure remains permitted for complete content. Focused client tests passed 33/33, both static checks passed, and E7 passed the subsequent four-case browser diagnostic.

Coexistence remains incomplete. Its initial note-entry readiness passed earlier runs, while populated-note reentry failed. Two fixture corrections added focus readiness and then an exact text target with focused editable-descendant observation. The next failure-only probe stopped at initial note readiness before reaching its inner diagnostics. Diagnostics were subsequently moved to the outer catch and persisted to explicit JSON/PNG paths before cleanup. No native editing defect is claimed until the actual focus/selection evidence is inspected. Later image/note geometry, comment, toolbar, concurrency and reopen assertions remain unreached.

Shared planning files and unrelated working changes remain under the parent executor. Existing ordinary-frame ownership mismatch and oversized request-body failures remain recorded by the parent; this plan does not clear them.

## Terminal checkpoint

The final frozen combined run finished 39/42 passed with all 504 input fingerprints unchanged. All six owned reuse/export cases and all four inherited capture/export controls passed. Coexistence stopped at its initial strict inner-editor focus assertion after the third fixture correction. Actual before-cleanup evidence shows the outer editable note container has focus and the text caret is inside the inner editor; readonly is false and native editing is true. The remaining assertion should model that native focus/caret ownership, but the repair bound has been reached. No fourth correction was attempted.

Task 1 corrections are committed as `a5601e3`, Task 2 as `9d57d00`; `d8a4fa0` preserves the incomplete coexistence fixture and explicit diagnostic paths. The terminal focused unit check passed 33/33 and both static checks passed. The saved long-name gallery image and note diagnostic image were inspected. Shared planning completion remains with the parent; no requirements are marked complete.

## Authorized continuation — 2026-11-17

The user authorized fixing both remaining blockers and rerunning, with automatic continuation after passing checks. A new bounded repair cycle begins for coexistence. The first correction observes native outer-container focus and an inner-editor DOM caret before typing. Its frozen production run reached both text edits, peer-history preservation through insertion undo/redo, screen movement and independent image movement. It then failed at independent note movement: bounds remained unchanged. All 504 input fingerprints matched, and the failed JSON/PNG and report were preserved under the ignored resume evidence prefix.

The peer diagnostic at that later failure still reports native editing=true, with the text toolbar visible. The second correction explicitly exits editing through Select, editor-host focus and Escape, then verifies native editing=false. Exact text, geometry, comment and history assertions remain unchanged. Client TypeScript and the 33 focused capture/detail/export unit tests passed before browser verification.

The second frozen candidate ended 3/5 overall with all 504 fingerprints unchanged. Coexistence failed its original durable acknowledgement assertion: exiting editing immediately after typing left the first note text in the local model but absent from the durable snapshot. The third correction sequences that existing acknowledgement before explicit editing exit. Client TypeScript passed. The earlier failed artifacts remain retained; no outcome assertion was removed or relaxed.

The third correction also fails the first note's durable acknowledgement while the native editor remains active. The source/test freeze continues through the full regression. The observed sequences are: typing then Escape then acknowledgement passed both text edits in the first continuation run; typing then explicit Select/host-focus/Escape then acknowledgement failed; typing then acknowledgement before any Escape also failed. A next candidate would preserve the first proven inner Escape and acknowledgement before separately ending native editing. That candidate is unexecuted: this renewed cycle's three-correction bound has been reached, and the parent has been notified. No fourth correction was made.

The full regression subsequently terminated **42/43 passed**, zero skipped, with all 504 frozen fingerprints unchanged. All six reuse/export cases, four inherited capture/export controls, nine access cases, fourteen recovery cases and nine UI cases passed. The sole remaining failure is coexistence's first-note durable acknowledgement. The final evidence and artifacts are preserved under the ignored resume-final prefix. Commit `5c9a0ad` records the bounded fixture checkpoint; Task 3 remains open. Both static checks and all 33 owned unit tests passed. Privacy review found synthetic identities/content only in the scoped committed test and planning changes; no new dependency, endpoint, credential or security surface was introduced.

## Second authorized continuation — 2026-11-17

The user authorized fixing the remaining case and continuing. The new bounded cycle combines the observed native sequence: type, Escape inside the native editor, exact durable acknowledgement, then Select, editor-host focus, Escape and editing=false verification. Both client and server static checks passed. The focused production browser run uses 504 frozen input fingerprints, with the parent acknowledging the freeze; all previous failed evidence remains retained.

The first correction passed acknowledgement and editing exit, then timed out reentering the populated note because the native note mask intercepts clicks on its inner text when editing is false. The second correction uses the same visible note-container double-click as initial entry, followed by the existing inner click and caret assertions. That run passed both text edits, exact acknowledgement, editing exit, insertion undo/redo, screen movement and independent image movement, but independent note movement retained its original bounds.

Observation-only pointer diagnostics were then added. Their first run stopped earlier because the owner's exact acknowledgement captured a local empty note while the durable snapshot already contained the peer text. The third correction waits for that exact text to converge to the owner before the owner's image upload. This preserves the original acknowledgement assertion and reaches the movement probe.

The resulting diagnostic proves the pointer hits the requested note's native mask, while the successful reservation response accepted by the helper contains the **previous image's object ID**, not the requested note ID. Native selection is still empty and editing=false when the generic response wait resolves; note geometry remains unchanged. A next candidate must correlate the reservation request with the actual target and observe native gesture admission before moving. It remains unexecuted because this cycle's three-correction bound has been reached. Every run retained all 504 frozen input hashes, and the failed reports/JSON/PNG remain preserved under the ignored cycle3 evidence prefixes. The production implementation is unchanged in this cycle.

One diagnostic launch received an automatic approval-review timeout before process creation; the permitted single retry launched successfully. It did not change the evidence or scope.

## Third authorized continuation — 2026-11-17

The user authorized fixing the reservation wait and continuing. The first correction selects the visible target, requires the exact selected ID, correlates successful reservation request objectIds with the requested object, and waits for editing-access status to clear before dragging. The first run stopped earlier: peer acknowledgement had compared empty graphs before the actual typed note text entered the native model, and the owner never received that text.

The second correction adds exact native-model text readiness before Escape and checks that editing-access loading has ended. It preserves all prior assertions. One run failed that stronger text check; an observation-only lease chronology run then passed both edits and reached note movement. The actual note click retained the previous image selection before the correlated drag wait was reached.

The next observation-only run captured DOM hit targets, current native viewport conversion, direct native hit-test result, current requested geometry and native last pointer position. At the note, both DOM and native hit tests identify the requested note, while the previous recorded pointer position still refers to the image. The third correction issues a real pointer move and verifies native pointer-position convergence before clicking, and waits for the initial creation lease release before starting note editing.

The final focused run passes creation release, both exact text-model checks, durable acknowledgement, editing exit, insertion undo/redo, screen movement and independent image movement. Native pointer convergence at the note also passes. Nevertheless, clicking the note still retains the previous image's selection. The exact preselection assertion fails before note drag/acquisition. The generic reservation response mismatch is therefore insufficient to explain the remaining failure; native click handling or reservation replay requires further investigation. No fourth correction was made after this cycle's three-attempt bound.

Every cycle4 run retained all 504 frozen input hashes. Reports and copied artifacts remain under the ignored cycle4 prefixes, with the latest failure under cycle4-pointer. The earlier full 42/43 regression remains historical evidence; no full regression was rerun after the focused failure. Production source is unchanged. All downstream resize, comment, concurrent movement, reopen and viewer assertions remain required and unexecuted.

## Fourth authorized continuation — 2026-11-18

The user authorized fixing native selection and continuing after checks pass. Ownership was extended narrowly to the existing reservation adapter and relevant regression tests. Observation-only event tracing captured owner document-capture and host-bubble pointerdown/up/click events, actual targets, coordinates, native hit results, selection and trust, alongside owner/peer reservation and release chronology.

That trace establishes the production defect: the independent image drag ends over the portalled image quick-actions element outside editor-host. Its trusted pointerup reaches document capture but never reaches the native editor. The reservation adapter releases the lease while native dragging remains active. Moving the pointer toward the note then moves the image under it, so the subsequent physical pointerdown correctly targets that moved image. This explains why earlier pre-movement DOM and native hit tests identified the note while the actual click selected the image. The unchanged coexistence target assertion failed and the JUnit evidence was classified RED_EVIDENCE_OK before GREEN verification.

The narrow reservation correction routes a terminal event for the current admitted pointer to the host before finishing the lease when its physical target is outside the host. Replay and exact-pointer checks remain, and active-token admission is required. A terminal event buffered while acquisition is pending also uses the host when its physical path is outside. Existing cancellation of pending acquisition is preserved. No endpoint, dependency, authority policy or current-generation protection was changed.

Two new standalone regressions cover real pointerup and programmatically dispatched pointercancel after an admitted drag ends over a synthetic body overlay. They retain native-drag termination, single lease release, no movement from subsequent hover, and next-object selection assertions. Their initial coordinate/setup runs failed before the intended behavior and are explicitly INVALID_RED, separate from the genuine coexistence product RED. After three fixture adjustments they still fail initial reservation readiness; the latest diagnostic shows root.top=64 while native viewport.top=132 before the first pointer interaction. A fourth fixture adjustment was not attempted.

The first product verification passed the previous note-selection and movement blocker, both screen resizes and native comment creation/anchoring. It then exposed a concurrency assertion race: a participant's exact acknowledgement snapshot was captured before the other participant's movement echo arrived. The fixture now finishes both real gestures, checks deep equality of both current native graphs, and performs the unchanged exact durable acknowledgement for both participants. All original geometry, text, history, comment, reload and viewer assertions remain.

The next focused three-case run passed the entire coexistence journey in 8.5 seconds. Both standalone regressions remain failed at setup. All 505 frozen input fingerprints matched. The saved coexistence image was inspected: native screen, independent image/note and comment marker are present, but the immediate post-reload/Fit capture still shows a loading indicator and a partially covered note, so it is transitional evidence rather than a finished-layout claim. Both static checks and 44 focused unit tests passed. The parent authorized the full existing 43-case matrix and existing pointer/cancellation regressions on the same frozen product candidate, without further repair.

The full existing matrix subsequently passed **43/43** in 4.7 minutes, including a second complete coexistence pass. The existing pointer/cancellation slice passed **8/8** in 1 minute: consecutive-click timing/cancellation, image, resize, acquisition cancellation, frame transform, disconnect release and footprint revalidation. All 505 frozen hashes matched after both runs. Commit `b24f5c0` records RED/regression coverage; `6c653d5` records the reviewed production correction, exact concurrent convergence and standalone fixture diagnostics. Both static checks, 44 units, scoped privacy/diff review and file/commit self-check pass. The two new terminal fixtures remain unresolved after the bounded setup attempts; the plan stays at a verification checkpoint with no accepted deferral. The source freeze and index are released to the parent.

## Documentation lookup

Context7's BlockSuite result did not expose the requested color method. The pinned installed 0.22.4 ThemeProvider implementation and native frame renderer establish the method signature and color semantics used here. BlockSuite documentation: https://github.com/toeverything/blocksuite/blob/main/docs/components/editors/edgeless-editor.md.


## Final verification after authorized fixture repair

Both production Chromium terminal-event cases passed on the revised fixture. A pointer move initializes the canvas viewport before the test computes shape coordinates from its rendered bounds. The test observes the native dragging flag before sending pointer-up or dispatching pointer-cancel outside the host. Both cases verify drag termination, exactly one release, stable geometry on the next pointer move, and independent subsequent selection. This resolves the previous setup checkpoint. The earlier 43 integration and eight pointer regressions passed on the same product code.
