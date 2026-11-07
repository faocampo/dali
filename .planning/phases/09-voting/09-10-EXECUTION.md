# Plan 09-10 execution record

Status: complete within Plan 09-10's automated scope. Task 1 is committed as `3334d73`; Task 2 is committed as `e58cdd4`. The final sixth complete run passed 54/54 browser cases and 150/150 state/project obligations in 255 seconds with zero issues, skips or retries. Both static checks passed and the post-commit source fingerprint matched the passing report. See `09-10-SUMMARY.md` (completion evidence and remaining human-review boundaries). The historical checkpoints and investigations below are preserved as observations at their respective times and are superseded by this status. No phase-wide completion or human approval is claimed.

## Final geometry evidence

The fifth complete matrix passed all 54 cases and all 150 state/project obligations, with 50 unique state rows and 90 nested executed assertions per engine, no reporter issues, and an unchanged source fingerprint. Its machine report and log are retained separately. Native Escape exited fullscreen in Firefox and WebKit; Chromium retained fullscreen under harness Escape and separately passed actual API-exit cleanup, explicitly recorded as unverified native keyboard exit.

A fullscreen screenshot prompted an independent rendered-geometry diagnostic. Once the native viewport update settled, the actual badge bounds were exactly 8px beyond the actual native selected rectangle. The final fullscreen test now checks those two DOM bounding boxes directly with 0.01px precision, independently of the overlay's model-to-view formula, before taking its screenshot. This stronger assertion passed all three engines (42.2 seconds overall). The temporary diagnostic test was removed. A sixth complete matrix is now running solely to record all required outcomes on the final source including that assertion.

## Authorized continuation

The orchestrator added a viewer-only expected-read-revocation helper in `tests/follow-me-fixtures.ts` (strict owned-context collector). It matches the three exact timer/poll/disconnect paths, checks actual 404 responses against an absent board grant and the exact `BOARD_UNAVAILABLE` response body, and permits one matching console resource error per observed request. It preserves unrelated error detection. The orchestrator verified the focused privacy case before resuming this executor.

Task 1 committed as `3334d73` after all nine focused production-browser cases passed in 53.7 seconds and both static checks passed. The resumed tests add actual second-client collapse updates, pointer drag/resize, selected-object overlap priority, and non-overlapping/reachable comment markers. The earlier explicit-follow case timed out once with connection-lost UI and an obscured teardown stack; bounded action waits and named test steps were added, and it passed in both subsequent focused runs. Failed evidence remains retained.

Only the two voting import/mount lines from the already-dirty canvas file were staged through an index patch; the original comments effect changes remain unstaged. No unrelated files were staged. The task commit includes the approved revocation-helper ownership extension.

All 50 matrix assertion wrappers now exist. A five-case Chromium matrix probe passed four cases and failed stale-confirmation delivery because the synthetic fixture had left live collaboration disabled. The fixture now reopens the saved board with live collaboration enabled before the peer ends voting. The subsequent nine-case run passed all four matrix journeys and all five native tracer cases. The strict reporter's synthetic self-test passed its exact-50 catalog and missing/failed/no-executed-assertion/reused-description rejection checks. This is validator evidence, separate from actual browser coverage.

The first full prescribed browser command is running across `prod`, `prod-firefox` and `prod-webkit` with one worker and the custom reporter. No 150-obligation pass is recorded until that command terminates successfully. Source fingerprints are taken at start/end to reject source changes during matrix execution.

### First full-run findings and authorized correction scope

All five new native tracer cases passed in all three production engines. The broader run exposed these additional issues, with original assertions and failure artifacts retained:

- The unknown-authority fixture held GET voting data but allowed an authoritative live projection to resolve the session. The correction must hold both channels with separate release gates, retaining the actual enabled collaboration architecture.
- Firefox's desktop panel widths were `359.99993896484375` and `360.00001525878906` against the intended 360px. A tolerance of at most 0.01px is authorized for bounding-rectangle precision; no layout relaxation is authorized.
- Firefox's desktop fullscreen scenario exited browser fullscreen on Escape, preserving the confirmed ballot. The old controller-preservation test subsequently waited for an absent Stop presenting button. The orchestrator authorized explicit panel close followed by Stop presenting for that scenario, plus separately named native-Escape exit/state-retention coverage. Native browser Escape precedence must remain honestly represented.
- Firefox's narrow scenario separately lost fullscreen while opening the panel. Its cause remains under investigation; containment must not be silently excluded or relaxed.
- WebKit dismissed the nested confirmation while failing to restore focus to End voting. The existing implementation derives return focus from `document.activeElement`; an explicit opener captured from the initiating button is the authorized narrow correction, retaining the exact focus assertion.

The orchestrator renewed the bounded correction batch for these findings. It requires targeted failing-case verification followed by a complete matrix on the final source. No Firefox exclusion or blanket error allowance is authorized.

## Committed and uncommitted work

### Navigation and teardown sequencing

The fourth matrix was interrupted after the new helper incorrectly required visual visibility of an empty single-owner participant strip; its ready accessible label is the meaningful readiness state. A following diagnostic observed both successful disconnect and library responses, then stalled in Playwright's response-completion wait. That interrupted diagnostic is retained. The final helper uses the actual 200 acknowledgments and separately bounded library heading/loading-state assertions, with ten-second response-predicate bounds; it does not wait on the unreliable navigation response-completion primitive. Single-owner readiness requires the ready participant label to exist.

The third complete run passed 52/54 cases. All native lifecycle and physical interaction cases passed in all engines, but WebKit's deletion journey reported two interrupted live-presence resource errors during document navigation. The privacy case separately failed while its exact revoked-response helper read a response body after context teardown disposed that response. Both failed artifacts and the rejected machine report remain retained.

The owned voting UI helpers now leave a board through the real SPA link, require ready participation for live boards, and wait for the actual successful disconnect and library responses before reloading. The all-card deletion journey remains live throughout and deletes through the admitted native keyboard command, removing fixture live-mode toggles and their extra reloads. The expected-read-revocation helper tracks only its registered viewer pages; after existing barrier disposal, teardown drains those pages' route handlers before closing contexts. Exact grant absence, 404 status, response body and consumable console matching remain unchanged.

The focused WebKit rerun passed both cases (42.2 seconds overall; deletion 6.2 seconds, recipient/revocation 8.3 seconds). The fourth complete strict matrix is running on the final candidate with source changes frozen. No completion claim is made until all 54 cases and 150 state obligations pass together.

### Lifecycle fixture diagnosis

The expanded lifecycle test passed exact restoration after SPA board departure. Direct peer surface deletion, then direct native mind-map `removeChild`, failed to prove accepted remote deletion because both bypassed live reservation admission. Those failed runs are retained. A temporary element-removal cleanup subscription also failed to change those observations and was removed; no production anchor change remains from that investigation.

The corrected fixture selects the peer's native topic, focuses the editor host and sends Delete through the real keyboard command. It requires Saved and native peer disappearance before asserting the owner's overlay removal and exact restoration on retained original objects. This passed Chromium (one case, 7.3 seconds; 35.1 seconds overall). Remaining engines are being checked. The earlier interpretation of these failures as an adapter cleanup defect was not supported after the admitted command passed with the original adapter.

Physical drag passes with observed reservation-pending-to-cleared sequencing. WebKit still fails the resize bounds assertion, despite the same sequencing. Current diagnostics inspect retained handle connectivity and actual handle geometry at replay; no pointer substitute or model mutation is used to make the test pass.

The corrected admitted native-deletion test subsequently passed Firefox (13.0 seconds) and WebKit (9.8 seconds), completing direct scope/deletion restoration evidence in all three engines with the original anchor implementation. The resize trace showed a connected, unchanged native handle and correct selected object; its real pointer stream then targeted the voting badge outside the editor host. The native resize controller listens for move/up on that host, so the badge intercepted the ongoing gesture. The approved overlay correction subscribes to the installed native active-interaction signal and makes badge pointer targets transparent until the interaction ends. It preserves idle pointer activation and keyboard/list alternatives. Focused verification now also clicks the badge after resizing and requires exact row focus.

### Second complete-run preparation

The first complete run finished with 41 passed cases, seven failed cases and three timeouts across 51 cases. Its strict reporter correctly rejected the run. All five native tracer cases passed in each engine. The correction run passed 25 of 27 cases; the two remaining failures were investigated rather than excluded.

The Firefox diagnostic measured `innerWidth=1366` and `visualViewport.width=1366` after native fullscreen entered from the requested 320px viewport. Voting rendered the correct open region inside fullscreen. The test now chooses the expected role using the actual visual viewport and retains its exact fullscreen ancestry assertion; real 320px modal and reduced-height checks still run before entering fullscreen. No browser exclusion or layout-tolerance increase was applied.

The separately named exit scenario records the actual native Escape outcome. Firefox and WebKit exited fullscreen and passed cleanup, retained-camera, single-controller and ballot-retention assertions. Chromium's harness-delivered Escape retained fullscreen; the test verified truthful presenting state and unchanged camera, then exercised actual Fullscreen API exit and its cleanup separately. Chromium native keyboard exit remains unverified and belongs to the later scoped human review. The reporter saves these per-engine annotations alongside state evidence.

The final focused correction run passed all six fullscreen cases in 56.3 seconds. Both static checks passed. The second complete strict matrix is now running across all three production engines with one worker, 54 cases and 150 required state/project obligations. Its source fingerprint must remain unchanged. Completion remains pending that result.

That second complete run finished with 52/54 cases passing: Chromium 18/18, Firefox 18/18 and WebKit 16/18. The strict reporter rejected WebKit's deletion journey after an unexpected board-library request console error, and rejected the physical-drag case because its native bounds stayed unchanged. Four state obligations associated with the failed deletion journey were correctly withheld. The failed machine report, console log and failure artifacts remain retained externally.

The next focused correction waits for the actual board-library GET to finish before reopening a board. Its physical drag holds the real reservation request, observes the rendered pending state, releases the request, and observes pending clearing before moving the pointer; actual native bounds must still change. No error allowance, native model movement or shared fixture edit substitutes for these assertions. The orchestrator also required direct lifecycle evidence: the local-reveal test now retains the original native topic and render-node references and checks descriptor/detail restoration after SPA board departure and a second client's topic deletion. All nine affected engine/case combinations are undergoing focused verification before another complete frozen-source run.

- Base: `204a0a9`; committed RED test: `0d41bdd` (`test(09-10): require recipient badge and ballot focus behavior`). No production commit exists for this plan.
- `src/canvas/voting/VotingBadges.tsx` (new recipient-scoped native overlay) projects the one installed controller through module-local typed state. It creates no additional controller, fetch or private custom-event payload. It subscribes to native viewport, selection, document/surface and resize changes, displays own active counts or completed totals, focuses exact list rows, and removes overlays on close/read loss.
- `src/canvas/voting/anchors.ts` (exact locate and transient native reveal) adds explicit follow/presentation refusal, viewport fitting, local hidden-property overrides with inherited setters preserved, copied render-tree node details, and disposal on shared document updates. It never calls native stash/pop, changes shared children metadata, or requests shared layout. The implementation is coupled to the installed native model descriptors and render-tree representation.
- `src/header/VotingControls.tsx` (panel projection, row focus and deliberate navigation) publishes scoped badge state, exposes focusable row identities, offers explicit Stop following before Locate, and clears local reveal on close/scope changes.
- `src/header/voting.css` (overlay sizing and focus styles) and `src/canvas/BlockSuiteCanvas.tsx` (overlay mount) contain the associated integration.
- `tests/voting-ui.spec.ts` (native tracer and matrix assertions) contains the committed RED test plus uncommitted follow, local-reveal, geometry, privacy, recovery and state-matrix work.
- `tests/voting-ui-matrix-support.ts` and `tests/voting-ui-matrix-reporter.ts` (strict expected-state catalog and executed-assertion accounting) are uncommitted scaffolding. The reporter expects all 50 pairs in each of three engines and rejects missing, failed, skipped and retried outcomes. The reporter has not yet been run or self-tested.

The canvas file was already dirty before dispatch. Its original diff was saved externally as `voting09-10-preexisting.patch`. Only this plan's two overlay import/mount additions may be staged; preserve the preexisting canvas changes and all unrelated dirty/untracked files. No files outside the approved ownership list were modified by this executor, apart from this execution record.

## Actual validation

All browser commands used one worker and the orchestrator's exclusive serial lane. Logs and available failure artifacts were retained outside the public repository.

| Run | Command scope | Actual outcome |
|---|---|---|
| Initial sandbox attempts | Production tracer, JUnit then list reporter | Local fixture server could not bind due to sandbox EPERM; zero executed tests. No RED credit. |
| RED | `npm run test:browser -- tests/voting-ui.spec.ts --project=prod --workers=1 --grep @09-10 --reporter=junit` | One executed failure at the planned missing `Synthetic badge card, Your votes: 0` badge after authenticated setup/start/join/locate. Case duration 22.238 seconds. |
| First GREEN attempt | Same focused scope, list reporter | 120-second timeout; teardown obscured the original wait. The test used an incorrect exact close-button label, subsequently corrected to `Close voting controls`. No pass claimed. Its error-context artifact was overwritten by the next default-output run before capture; the full external console log remains. |
| RED2 | Three focused tracer cases | Recipient badge case passed. Explicit follow-exit and local collapsed-topic reveal failed their intended rendered assertions. Preserved external log and copied artifacts. |
| GREEN2 | Three focused tracer cases | Build stopped on a Gfx model union type error. Zero browser cases executed. Corrected lookup to the native surface model. |
| GREEN3 | Three focused tracer cases | 3/3 passed, 33.5 seconds overall: follow 2.8 seconds; local reveal/document-byte preservation/close cleanup 7.1 seconds; badge count/focus/close 2.2 seconds. |
| GREEN4 | Four expanded focused cases | 3/4 passed, 38.3 seconds overall. Privacy test's direct API request omitted the required recovery-epoch header and received 409. Header corrected without weakening assertions. |
| GREEN5 | `npm run test:browser -- tests/voting-ui.spec.ts --project=prod --workers=1 --grep '@09-10 (recipient\|locate)' --reporter=list` | 3/4 passed, 42.3 seconds overall. Multi-recipient case reached its assertions, then failed the fixture's strict unexpected-console check for deliberately revoked viewer requests. This case remains failed. |

The last expanded passing cases cover explicit follow exit, exact collapsed native topic reveal with unchanged saved bytes/native document serialization, cleanup after a shared-state update and on panel close, and recipient badge focus/count plus pan/zoom/offscreen geometry. Shared-update cleanup was exercised through a local native shared-state transaction; a second client delivering a remote update was **not** verified. Scope-disposal, deletion cleanup, overlap/selection priority, ordinary drag/resize/comment interaction and full cross-engine coverage remain to be completed.

Both `npm run typecheck` and `npm run typecheck:server` passed after the implementation/type correction, after the request-header correction, and once more after all matrix-preparation edits. Final `git diff --check` passed; the staging index is empty.

## Current blocker and exact next repair

The bounded correction budget was used for the close-button fixture label, the native model type narrowing, and the direct-read recovery-epoch header. Further repairs are paused per executor policy and orchestrator direction.

GREEN5 failed in `tests/follow-me-fixtures.ts:36` (strict console/page error assertion in `close`), invoked from the multi-recipient test in `tests/voting-ui.spec.ts`. After the test deliberately deletes the synthetic viewer's board grant, these owned viewer requests correctly receive HTTP 404:

- `/api/boards/{synthetic-board-id}/timer`
- `/api/boards/{synthetic-board-id}/live/poll`
- `/api/boards/{synthetic-board-id}/live/disconnect`

The observed browser text for each was `Failed to load resource: the server responded with a status of 404 (Not Found)`. The browser test must continue to fail for unrelated console/page errors.

Suggested narrow continuation: extend or reuse a request-correlated expected-fault helper that records the exact revoked page, exact request identity/path, actual 404 response and deliberate grant-removal boundary, allowing at most the matching browser resource errors. `tests/comments-ui-matrix-support.ts` (request-correlated injected-fault pattern) is a read-only analog with preexisting changes. `tests/follow-me-fixtures.ts` (owned-context strict collector) currently permits only specific presentation-retirement and thumbnail-revocation errors; any extension needs explicit file ownership from the orchestrator. Do not blanket-filter 404s, clear the error collection, or suppress page errors.

## Matrix status

The approved catalog has 50 unique pairs. The test source currently declares 42 criterion assertion wrappers, all still **unexecuted as matrix evidence**. Zero state/project obligations have a passing custom-reporter record. The 150-obligation matrix remains open.

Eight pairs still need scenarios/assertions:

- `UI-E3-empty`, `UI-E3-partial`
- `UI-E4-empty`, `UI-E4-partial`
- `UI-E6-empty`, `UI-E6-partial`
- `UI-E7-empty`, `UI-E7-partial`

Review whether each loading/error wrapper proves its precise approved delegated-recovery applicability before counting it. Declarations alone are never passing evidence. Native browser zoom remains a later scoped human check. No Phase 5 heavy-load work, deferred comment Undo work, or Plan 09-11 execution was started.

## Process limitations

The initial RED browser failure is real and retained, but the canonical machine RED-evidence classifier was not run. Production edits began after observing RED and before its test commit; the test commit precedes any production commit, but the exact prescribed RED commit timing was not followed. Record this deviation in any eventual completion summary instead of claiming full TDD gate compliance.

Task 1 is incomplete and Task 2 is unverified. Preserve current edits and failed evidence for continuation; do not create a completion summary from this checkpoint.
