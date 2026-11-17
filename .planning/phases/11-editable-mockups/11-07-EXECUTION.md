# Plan 11-07 execution evidence

Status: plan complete after the explicitly authorized continuation. Earlier checkpoint and failed evidence remain recorded below; phase completion still requires Plan 11-06.

## Baseline and RED evidence

The first production Chromium run completed **17/21 passed, 4 failed**, zero skips. All twelve recovery cases passed. Nine access cases ran; presentation and three downgrade cases failed. The 503-file source/test/configuration manifest matched after the run. Retained evidence: `.gsd/11-07-baseline.log`, `.gsd/11-07-baseline.xml`, and `.gsd/11-07-baseline-manifest.json` (ignored local synthetic reports).

The original presentation assertion observed `store.readonly === false` while Stop presenting was visible. **That assertion was later rejected on semantic review:** accepted Phase 6 D-10 expressly permits presenter native editing after admission. Although the mechanical classifier returned `RED_EVIDENCE_OK`, this original presentation test is not valid behavioral RED evidence. The downgrade cases independently exposed real gallery loss when authority reload unmounted the canvas. Tests were committed as `e7b39b8`; the original reports remain preserved.

An additional unit reproducer failed on the same readonly publication condition. That early failure skipped the existing test cleanup and caused one subsequent listener-count failure; both original failures remain in `.gsd/11-07-guard-red.log`.

## First repair candidate

The parent approved narrow ownership extensions to the existing mutation guard and board-level application component. The guard now restores readonly on access publication while any presentation token is active. The gallery includes native readonly and presentation suspension in action readiness. A board-scoped in-memory handoff retains open state, catalog category/item and search through authorized authority reload, keyed to account, board and recovery epoch. It carries no native model, target, document payload or preview URL. Session exit, navigation and read denial clear the handoff.

Client TypeScript passed and the guard suite passed **11/11**. A shared frozen browser run is pending; these unit/static results do not establish browser completion.

The shared first-repair run passed **6/9 access cases**, including ordinary downgrade browsing. A preliminary report incorrectly described presentation as passing based on an incomplete log view; the complete log establishes its failure on the invalid presenter-readonly assumption. Both held-response downgrade cases reached their exact final history assertions and observed the existing authority remount resetting a seed-screen Undo entry from one to zero. The parent approved reopening the seeded screen before capturing the test baseline, preserving the original exact graph/history rejection assertions. This is a lifecycle-consistent setup correction: Phase 5 D-09 in [05-CONTEXT.md](../05-real-time-collaborative-editing/05-CONTEXT.md) (personal history lifetime) resets history on reload or close; the current authority transition closes and recreates the canvas. The earlier nonempty-history reset remains an observed boundary. This plan makes no claim that history survives an authority remount.

The presentation test is corrected against [06-CONTEXT.md](../06-follow-me/06-CONTEXT.md) (accepted presenter editing and joined-participant inhibition): a joined Editor's native document remains readonly and rejects a direct native mutation, both participants hide the Mockups editing trigger, and the presenter retains native write capability. The focused corrected RED run precedes the trigger visibility correction. The guard unit test separately demonstrates that active inhibition must survive saved/live access publications; it does not infer that an accepted presenter remains inhibited.

## Corrected RED and final candidate

The focused corrected probe failed exactly on the visible Mockups trigger (actual one; expected zero). Native readonly and direct native mutation rejection passed first. The 503-file manifest matched. `.gsd/11-07-joined-red.json` passed the GSD classifier with `RED_EVIDENCE_OK`, and semantic review confirms the accepted contract. The corrected test commit is `2137a1d`. The independent original downgrade failure was also classified as valid RED in `.gsd/11-07-downgrade-red.json`.

The candidate hides the readonly trigger slot during suspended presentation, consistent with existing editing toolbars, while preserving the accepted presenter's native edit capability. The sign-out test now releases a committed held response after session loss. Each confirmed nonapplication case also performs a fresh deliberate insertion and verifies a distinct operation/ID set, zero receipts for the fenced original, and one receipt for the new insertion.

Both TypeScript checks passed. Five affected unit files passed **56/56** (mutation guard, presentation lifecycle, pending store, mockup catalog and geometry). The combined 41-case production Chromium gate is running with source/test freeze; completion remains pending its terminal report.

The combined gate terminated **37/41 passed, 4 failed**, with all 503 frozen hashes unchanged. This plan's access matrix passed **9/9**; recovery passed **11/12**; inherited mockup UI passed **8/9**. The failed recovery case was committed unreadable screen insertion after dismissal, and the inherited failure was pending close/reopen; both retained a visible gallery at the final close assertion. Recovery receipt identity/count checks preceding closure passed. Two other failures belong to Plan 11-06 (coexistence and E7). The complete report and pre-cleanup test artifacts are retained in `.gsd/11-07-final.log`, `.gsd/11-07-final.xml`, and `.gsd/11-07-final-test-results`.

The prior baseline passed the same recovery case; no cause is claimed yet. A failure-only attachment now records gallery copy, native graph and pending rows before fixture cleanup, while retaining every existing assertion. A pre-commit review also fenced browse-memory cleanup against an aborted earlier board loader. The diagnostic follow-up remains pending.

## Bounded diagnostic follow-up

1. Four-case diagnostic: **2 passed / 2 failed**. The recovery closure case and E7 passed; inherited pending-close and coexistence failed. All 504 hashes matched.
2. Two-case diagnostic with in-memory attachments: both cases failed. The list/JUnit reporters did not persist the attachment bodies, so this run supplies assertion evidence but no recovered gallery state. All 504 hashes matched.
3. Persisted diagnostic: **1 passed / 1 failed**. The unchanged pending-close assertions passed; coexistence failed with explicit JSON/PNG evidence owned by Plan 11-06. All 504 hashes matched. No gallery failure attachment was produced because that case passed; the earlier intermittent cause remains unconfirmed.

The parent authorized a deterministic held-echo test. It delays the owner's native poll result, confirms the existing receipt while models are absent, verifies the explicit waiting/retry copy, releases the echo, and uses Check status to complete from the original confirmed IDs without another insertion or receipt request. It supplements the original immediate-closure assertions; none of those assertions were relaxed or replaced with extra retries.

The final bounded combined gate contains **42 cases** (access 9, recovery 13, inherited mockup UI 9, reuse/coexistence 7, inherited export/capture 4). It is running on `.gsd/11-07-completion-manifest.json` (504 frozen files), with both agents holding all source/test edits. Reports: `.gsd/11-07-completion.log` and `.gsd/11-07-completion.xml`.

## Final bounded result and checkpoint

The final combined gate terminated **39/42 passed, 3 failed**, with all 504 frozen hashes unchanged. Access passed **9/9**, recovery **12/13**, inherited mockup UI **8/9**, reuse/coexistence **6/7**, and inherited export/capture **4/4**. The remaining cases are committed-unreadable screen recovery after dismissal, inherited pending close/reopen, and Plan 11-06 coexistence. Reports and explicit pre-cleanup JSON/PNG artifacts are retained under `.gsd/11-07-completion*`.

Both gallery failures captured the exact copy: “The mockup was added. Waiting for canvas content. Choose Check status to try again.” Recovery pending rows were empty and its native graph contained the inserted frame and content. The inherited UI diagnostic also captured all twenty Gfx model IDs at the eventual failure snapshot. These observations establish the confirmed-result waiting branch; they do not identify the earlier exception swallowed by the shared catch. Missing Gfx models at check time, later asynchronous availability, and an exception during selection or close remain distinguishable hypotheses. Graph presence alone does not establish Gfx readiness at the earlier decision point.

The deliberate held-echo test passed: confirmation while models were absent displayed the waiting copy, echo release followed by an explicit Check status closed the gallery, and the original single insertion/receipt remained unchanged. This separate passing journey does not erase either original immediate-closure failure. No further repair is attempted after the bounded diagnostics. The proposed next diagnostic should preserve the original assertions, capture the exact exception and acknowledged IDs at the failed decision, observe eventual Gfx availability, and separately verify the permitted deliberate Check status action.

Task 1 production changes were committed as `d8df731`; the mandatory postcommit access tracer passed **9/9** in 54.8 seconds, with all 504 hashes unchanged. Reports: `.gsd/11-07-postcommit-tracer.log` and `.gsd/11-07-postcommit-tracer.xml`. Task 2 remains incomplete and its tests were preserved in checkpoint commit `44aedc9`. Shared requirement and phase completion remain with the orchestrator.

## Authorized continuation

The user explicitly authorized fixing both remaining failures, rerunning, and continuing automatically after passing checks. A fresh bounded diagnostic cycle began without discarding the prior checkpoint or its reports.

The focused three-case diagnostic terminated **2/3 passed**, with all 504 hashes unchanged. Temporary instrumentation captured the exact inherited UI exception at the `models` stage: all twenty acknowledged IDs were missing, followed by `Confirmed insertion is still synchronizing.` The failure snapshot later contained those same native models. The screen-dismissal recovery and held-echo tests passed. This establishes a receipt-before-native-echo race for the captured failure, rather than a selection/close exception. Evidence: `.gsd/11-07-resume-diagnostic.log`, `.gsd/11-07-resume-diagnostic.xml`, and `.gsd/11-07-resume-diagnostic-test-results`.

The correction waits at most 1.5 seconds for the acknowledged Gfx models, rechecking mounted host and current scope every 25 milliseconds. A persistently unavailable echo retains the existing explicit Check status copy and original confirmed IDs. Temporary instrumentation was removed. The original immediate-closure assertions remain unchanged; a deterministic 200-millisecond delayed echo variant additionally requires automatic completion with one insertion and one receipt. The original indefinitely held-echo variant still requires explicit status retry. Client TypeScript passed before the focused five-case gate.

The focused five-case gate terminated **3/5 passed**, with all 504 hashes unchanged. Both original immediate-closure cases and the held-echo retry passed. The new transient-echo test reached its completion assertions but exposed a second intercepted long-poll racing teardown (request-context disposal and strict 409 console failure). Its fixture now intercepts exactly one poll using Playwright's documented `times: 1`, preserving strict cleanup/error checks. Plan 11-06 owns the other failed coexistence case. Reports remain under `.gsd/11-07-resume-focused*`.

Client/server static checks and all 56 affected unit tests passed. The complete 43-case gate terminated **42/43 passed**, with all 504 hashes unchanged. Access passed **9/9**, recovery **14/14**, inherited mockup UI **9/9**, reuse/coexistence **6/7**, and inherited export/capture **4/4**. Only the separately owned coexistence case failed. Reports and copied artifacts are under `.gsd/11-07-resume-final*`. The correction and deterministic timing regression were committed as `3a272a0`; this plan's two tasks are complete. The phase gate remains open for Plan 11-06, with shared planning updates owned by the orchestrator.

## Scope and coordination

The executor owns the mockup access and recovery tests, native insertion boundary, mockup gallery, and newly introduced canvas integration hunks. Existing unrelated edits remain preserved. Shared planning updates belong to the phase orchestrator. Plan 11-06 owns reuse, capture, export, and coexistence work. All browser/build runs are serialized with a shared source/test freeze and port offset 400.

## Authored matrix

- Access: presentation inhibition; selected-screen downgrade before reservation acknowledgement and insertion acknowledgement; late response after navigation; ordinary Viewer; live downgrade; browser offline state; read revocation; account sign-out.
- Recovery: screen and selected-screen component crossed with committed/unapplied outcomes and dismissal/refresh; failed explicit lookup; exact operation, document, epoch, source revision and digest; original replay and receipt counts; delayed echo and one personal Undo; changed recovery epoch; target movement/deletion during uncertainty.
- Corrected presentation RED demonstrates the joined-participant editing-trigger gap; the original presenter-readonly assertion was withdrawn as described above.

## Evidence rules

Retain original reports, classify genuine assertion failures before implementation, preserve exact receipt assertions and strict browser errors, and compare frozen source hashes after each terminal run. Earlier accepted deferrals do not apply to these new cases.

## References

Playwright, [network response interception](https://github.com/microsoft/playwright/blob/main/docs/src/network.md) and [Route API](https://github.com/microsoft/playwright/blob/main/docs/src/api/class-route.md), retrieved through Context7, supply the request/response barriers used by the tests.

Playwright, [Page.route](https://github.com/microsoft/playwright/blob/main/docs/src/api/class-page.md) (`times` limits interception count) and [unrouteAll behavior](https://github.com/microsoft/playwright/blob/main/docs/src/api/params.md) (waiting for active handlers), retrieved through Context7 during continuation, support the one-shot held-poll fixture.
