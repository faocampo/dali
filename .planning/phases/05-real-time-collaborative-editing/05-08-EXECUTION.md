# Plan 05-08 execution checkpoint

Date: 2026-10-08. Base revision: `c4331ba`. Status: incomplete; verification checkpoint awaiting user direction. Task 05-08-01 is committed as `341caba`; Task 05-08-02 is in progress.

## Evidence and implementation

- Initial six-case native-schema server tracer: one passed, five failed. Explicit map reservation returned null; unchanged malformed maps escaped validation during topic-only text changes.
- Added server validation using the existing native hierarchy projection: cycles, orphan parent links, multiple roots, duplicate sibling order, duplicate map membership, shape identity/geometry and depth are checked.
- Map operations now derive the map and all topic IDs; independent topic text remains topic-scoped. Structural reservation discovery includes the enclosing map.
- Expanded tracer covers independent simultaneous topic leases, atomic rejection of overlapping structural leases and reparent effects.
- Final focused command: `npm run test:server -- server/boards/mindmap-concurrency.test.ts server/boards/reservations.test.ts server/boards/history-provenance.test.ts` — **35/35 passed**, no skips/retries. Both `npm run typecheck` and `npm run typecheck:server` passed.
- These checks exercise native Yjs schema, dependency derivation and the reservation broker. Authenticated native browser integration and the remaining plan acceptance cases have not run.

## Approved decision

The pinned native shape editor calls `mindmap.layout()` during text measurement and on editor disposal. The existing compatibility adapter fits every topic and runs native map layout. Growing one topic can consequently write geometry belonging to other topics. Approved D-05/D-06 require independent object editing and whole-object reservations; MIND-03 retains automatic layout.

Proposed behavior: allow simultaneous text sessions on independent topics, retain other topic positions during those sessions, then automatically acquire the map layout footprint and arrange when active text sessions finish. Structural operations reserve their affected map footprint atomically. Other maps and unrelated canvas objects remain independent. Deferred work must revalidate lifecycle, permission, membership and current geometry, and its history ownership must be explicit.

The user approved deferred automatic layout on 2026-10-08. Proceed with the proposed behavior and verify history, lifecycle and concurrent operation boundaries.

## Resume

1. Resolve the pending layout timing choice and record the approved design.
2. Implement client reservations, lifecycle-safe layout scheduling and history integration; add authenticated native browser tracer before enabling the whole slice.
3. Verify 05-08-01 before expanding 05-08-02. Run structural, undo, reopen and three-engine evidence.
4. Commit only verified task scope and write the completion summary after the complete plan gate passes.
5. Continue 05-09 acceptance only after 05-08 completes. Preserve unrelated documentation changes.


## Native tracer completion

Task 05-08-01 committed as `341caba` after both native Chromium tracers passed (independent multiline topic editing with deferred layout; conflicting reparent followed by successful reparent and reopen). Focused server gate passed 68/68 and focused client gate passed 21/21. Both typechecks passed. Automatic derived layout uses an untracked history origin; shape text measurement retains its original model anchor while editing.

## Structural expansion

Task 05-08-02 is decomposed inline into three outcomes: (1) admitted structural commands and conflict safety; (2) structural history and copy integrity; (3) cold persistence and cross-engine verification. The approved plan file is unchanged.

- Child creation and collapse initially failed through native UI. Added asynchronous command admission, selection revalidation, and native collapse guarding. Corrected Chromium gate passed 2/2.
- Competing same-parent insert, ancestor deletion during descendant editing, undo after remote child edit, and branch duplication passed 4/4 in Chromium.
- Expanded hierarchy server tests passed 12/12.
- Native paste initially left the branch unchanged; new-map undo initially left both maps present. Repair: capture/reserve/revalidate paste destination and create the map plus root atomically. Verification in progress.
- Cold service restart with a new browser identity and exact hierarchy/image bytes is now a named test. Cross-engine and full regression remain pending.

These partial results do not complete Plan 05-08 or Phase 5. No Plan 05-09 work has begun.


## Cross-engine verification checkpoint

- Complete first three-engine run: **26/33 passed**, seven failures, no retries/skips. Chromium passed all 11 cases. Firefox reparent/paste and two engine-specific console expectations failed; WebKit reparent, undo timing and image-upload timing failed.
- Repair 1: preserve captured ClipboardEvent data explicitly (Firefox constructor probe showed supplied HTML discarded); replay an extra final movement; make expected conflict console evidence engine-specific; await acknowledged layout release before undo and uploaded/visible image before persistence capture. Focused Firefox/WebKit run: **11/12 passed**, only WebKit reparent remained.
- Repair 2: synthesize the final native dragMove at the actual pointerup position. WebKit trace showed pointerup beyond its last delivered move. Reparent **still failed** with the original parent retained and no document push. The two-attempt repair budget for the cross-engine step is exhausted; stop for direction under node-repair escalation.
- An additional new-child independence test also **failed**: while one participant edits a newly created topic, another cannot edit an existing independent topic. Current structural lease is retained across the new topic's text session. This violates the approved independent-topic behavior.
- Added red authenticated server tests for the proposed repair seam: narrowing an existing owned lease to the current text topic without allowing expansion or foreign token use, and background layout admission returning a busy result without granting a lease. Both fail against current implementation (missing narrow endpoint; background reserve returns conflict). These are regression specifications, not implemented functionality. The later prolonged text-session assertions in the new browser test have not yet been reached.
- Full client run passed **308/308**. Full serialized server regression passed **435/435** before the two additional red lease tests. Both typechecks passed before final test additions; the final static result is recorded below.

Task 05-08-02 remains uncommitted and incomplete. Task 05-08-01 commit `341caba` has scoped Chromium evidence; the later cross-engine reparent failure prevents plan acceptance. No completion SUMMARY exists; Plan 05-09 has not started. Preserve all failed evidence and unrelated documentation changes.

## Next decision and repair scope

Recommended: continue focused debugging of WebKit native drag dispatch and implement/test an atomic reduction from a structural map lease to the newly edited topic after the creation is acknowledged. Keep derived layout pending while any topic text session is active. Evaluate non-error background reservation denial without weakening ownership checks. Then rerun the complete native three-engine suite, relevant native local mind-map regressions, both static checks and affected client/server suites before committing Task 05-08-02.

Alternatives: retain this incomplete checkpoint, or explicitly defer these cases while leaving MIND-05/Phase 5 unresolved. Do not proceed to Plan 05-09 with the current failures.

Final checkpoint checks: client TypeScript, server TypeScript and `git diff --check` all passed after the latest changes. No new task-completion commit was made because required browser behavior remains failing.


## Authorized focused continuation

User selected option 1 on 2026-10-08. Continued native drag diagnosis and lease scope repair. Added atomic server-validated lease narrowing and background busy admission; authenticated server suites pass 63/63. Static checks pass. The first renewed WebKit tracer run failed both cases; later diagnostic and repeated-run evidence is recorded below.


### Renewed repair evidence

- First renewed repair: initialize admitted topic drag with the native Interactivity move handler; add authenticated subset-only lease narrowing after acknowledged creation; use non-error busy responses for derived layout admission. Focused server tests pass **63/63**. First WebKit run: **0/2 passed**.
- Temporary diagnostics (removed afterward) proved that lease narrowing succeeds, but the independence test clicked the other topic before the creation acknowledgment/narrowing. Diagnostic run: **1/2 passed**, with reparent passing once and the early competing click correctly denied.
- Second renewed repair: explicitly await creation lease narrowing and remote content convergence before the independent edit; await the completed remote layout before reparenting. Repeated WebKit verification remains failing. The independence case reaches a width mismatch during active editing; the earlier denial is no longer the observed blocker. The test currently compares full geometry before the second edit and has not reached the later simultaneous-session assertions. Determine whether this barrier should compare acknowledged text/membership and stable positions, or whether width persistence is defective; do not mark independent new-topic editing verified.
- Reparent is intermittent: failed attempts reserve/release successfully but emit no document push and retain the old parent. Native event replay reaches only a subset of the original movement path in failed traces. Further diagnosis should check whether replay targets leave the editor host when overlays appear; this is a hypothesis, not an established root cause.
- Client regression passes **308/308**; both TypeScript checks and whitespace validation pass. No task-completion commit or completion summary was made. The renewed two-attempt repair budget is exhausted. Plan 05-09 remains unstarted.

Final renewed stability gate: **2/6 passed, 4 failed**, 2.7 minutes, zero skips/retries. Reparent passed 2/3 and failed 1/3. Independent new-topic editing failed 3/3 at the pre-edit width-convergence barrier (local width 230 versus remote width approximately 123.09). All test processes finished. Source remains based on `341caba` plus uncommitted task 02 and renewed repairs.


## Authorized continuation — 2026-10-09

User selected continued diagnosis and verification. Added a deterministic reparent case with an external floating overlay at the release point; it failed before the repair. The captured pointer may finish outside the editor host, whose native move handler therefore missed replayed release events. Admitted mind-map replay now targets the host through release.

Pinned BlockSuite 0.22.4 text-editor source also shows `_stashMindMapTree` stashing every topic's `xywh` as local-only state until unmount. Live topic text now uses shared measurements and the existing reserved deferred-layout gate instead. Local-board native stashing remains unchanged. Focused repeated WebKit verification is in progress; both static checks pass.


### October 9 verification progression

- The first repair passed **6/6 repeated WebKit cases**, including deterministic overlay release and two simultaneous text sessions. Client regression passed **308/308**; full serialized server regression passed **437/437**; both typechecks passed.
- Expanded native three-engine run: **35/39 passed**, zero skips/retries. All reparent cases passed. Undo-child failed in each engine because the next participant clicked during the creator's finishing layout lease. The WebKit new-child case passed simultaneous editing and stationary-position assertions, then compared an old pre-layout snapshot against the peer's completed layout.
- Second repair is test synchronization: observe a real background layout token and its matching release (ignore successful busy responses), and compare both clients' current states after layout. Focused three-engine gate passes **6/6**. Both typechecks and whitespace validation pass after the change.
- Final combined gate is running: 39 collaboration cases plus 48 existing local mind-map keyboard, typography and daily-workflow cases. No completion summary or task-completion commit has been created yet.


### Final October 9 checkpoint

Final combined three-engine gate: **85/87 passed**, **2 failed**, 10.1 minutes, zero skips/retries. Chromium 29/29; Firefox 28/29; WebKit 28/29. All 48 existing local mind-map typography, keyboard and daily-workflow cases pass. Collaboration is 37/39.

The original ordinary/overlay reparent and new-child independent-edit cases pass in every engine. Live geometry remains shared while topic positions stay fixed through overlapping editing sessions. Full client regression is 308/308; serialized server regression is 437/437; both TypeScript checks and whitespace validation pass.

Remaining failures:

1. Firefox `new-map`: after native creation, typing and finishing the text session, Undo leaves two maps instead of the expected one. The case waits for the first text-lease release but does not explicitly wait for subsequent derived layout. Reservation timing or history capture needs diagnosis; neither cause is confirmed. It passed in the earlier 39-case run and in final Chromium/WebKit, so the failure is intermittent. Capture reservation/layout activity, visible status and personal history around Undo before changing behavior.
2. WebKit `undo-child`: protected-child undo behavior passes, but strict runtime error capture contains a board-list request ending in `/api/boards?filter=all due to access control checks.` during navigation. This is a request-lifecycle verification failure; do not suppress it or assume it is identical to backlog 999.7 without diagnosis. All earlier semantic assertions in that case passed.

The two renewed repairs were applied and the final expanded gate still fails. The node-repair escalation gate is reached. A continuation question was presented while the final run finished; no response has arrived yet. All tests have finished. Task 05-08-02 remains uncommitted; no completion SUMMARY exists and Plan 05-09 remains unstarted. Existing unrelated documentation is preserved. The generated milestone lock is now ignored to keep session/process metadata out of public history.


## Authorized autonomous continuation — 2026-10-14

Resumed from `341caba` plus the existing uncommitted task 02 changes. First focused run: Firefox 5/6 passed, with new-map Undo again leaving two maps; all six WebKit attempts could not launch because the cached browser executable was missing. Restored the pinned test browser binaries. These launch failures are environment failures, not behavior evidence.

Added a controlled background-layout admission barrier, then clicked native Undo while admission was pending. Before the repair this failed in both Firefox and WebKit, while four ordinary cases passed. The retained history item proves the action was dropped rather than consumed. The background layout used `pendingAction`, causing the command helper to reject Undo before its reservation; this rejection was swallowed by the history wrapper.

Commands now await the already-running derived-layout work before taking their own fresh reservation; the layout timer yields while a history action is pending. Remote reservation denial still settles once. No test suppresses browser errors. Both typechecks and 308 client tests pass. Repeated three-engine verification is in progress.


### October 14 expanded verification

The layout/Undo repair passes **18/18** repeated native cases across Chromium, Firefox, and WebKit. Full client **308/308**, serialized server **437/437**, both typechecks and whitespace validation pass. The historical WebKit navigation console error has not reproduced in these runs.

The expanded combined gate is **89/90 passed**, one Chromium protected-child Undo case timed out in the editor's background-layout release barrier. Firefox and WebKit each pass 30/30, and all 48 local mind-map regressions pass. The new controlled Undo/layout case passes in every engine. A reservation-event diagnostic repetition is investigating the remaining wait; this is still incomplete verification, and task 02 remains uncommitted.


### Final October 14 gate

After reservation diagnostics (7/8, then 8/8 and 24/24), the completed remote-edit scenario now waits for native shared text measurement before ending the editor. Final combined gate: **90/90**, 7.9 minutes, zero skips/retries; Chromium, Firefox and WebKit each 30/30. Client 308/308, serialized server 437/437, both typechecks and whitespace pass. Task 02 committed as `101bb77`; Plan 05-08 is complete. Plan 05-09 acceptance remains open.
