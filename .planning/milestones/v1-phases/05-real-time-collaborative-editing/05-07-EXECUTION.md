# Plan 05-07 execution record

## 2026-10-08 — active access tracer

Plan 05-06 was closed with the user's native 200% zoom validation before this slice began.

The new native downgrade tracer failed at the missing read-only notice. The new server role-delivery test failed because the poll response omitted effective role; the revoked-access test passed existing server enforcement. The client now detects the authoritative role before applying the snapshot, freezes capture, preserves pending work, and replaces the workspace under a fresh descriptor. The server returns effective role in every poll result, including unchanged-revision heartbeats. Another tab's journal remains scoped separately.

The initial implementation run passed **35/35 server cases** across the new access suite and existing collaboration suite. Static checks found two unused declarations in the new fixture; the production-build browser gate stopped before execution. Those declarations were removed. The tracer now also holds an image upload and requires a pending blob row before downgrading. Task verification remains in progress; no completed-plan claim is made.

## Verification checkpoint

Two bounded repair attempts corrected fixture compilation: unused copied declarations, then a pending-blob assertion that incorrectly used the simplified journal helper. Both client/server typechecks now pass. Focused live-source/journal tests pass **47/47**; the previously recorded server gate is **35/35**.

The next native run reached the browser and failed before changing the grant: the pending-image journal predicate stayed false. The tracer holds an earlier gesture submission before trying to insert an image; the fixture has not established that second local action. This failure is not evidence that the new Viewer handoff passed or failed. The native downgrade behavior remains unverified. Product changes and tests remain uncommitted. No expansion to task 05-07-02 occurred.

[Node Repair - RETRY] Task 05-07-01: two fixture repair attempts exhausted; escalated for user direction under the installed node-repair workflow. Recommended next action: revise the tracer to establish genuine pending image and gesture work without blocking the action required to create the image, then run its browser and static gates. Do not weaken preservation assertions or mark the task complete.

## Authorized retry — tracer verified

The user authorized Retry. The original fixture combined two native actions behind the same held gesture submission; the image action was never established. Separate real gesture and image barriers now each prove their pending records before downgrade. Both Chromium cases pass, followed by a repeat across Chromium, Firefox and WebKit: **6/6**, zero skips/retries. The Viewer mounts authoritative geometry, preserves original pending rows and receives later owner movement. Both typechecks pass. The leading tracer gate is satisfied; continue task 05-07-02.

## Task 05-07-02 — revocation and explicit restoration

The initial three Chromium cases failed at the missing E6 access-removal heading. The implementation replaces the generic discard surface with preserved-work copy, focused removal heading, Back to boards, and Check access. Failed checks retain candidates; successful checks preserve capture before reopening under a fresh descriptor. Unknown-role write denials also refresh capabilities so readable Viewers receive the authorized canvas.

The first build found an unused import, corrected before browser execution. The first browser run exposed a route fixture race: unroute completed the held request before its fulfillment. Awaiting handler completion fixed that ordering. The next Chromium run passed **3/3** (unchanged restoration consent, divergent fork/latest, access-check failure), zero skips/retries. Expanded cases add 320 CSS-pixel layout, disabled loading controls, strict resource-error attribution, and a second downgrade during the recovery dialog.

Server admission/commit and held-delivery checks pass **8/8**. Additional grant commit/rollback cases are included in the expanded gate. Full client tests pass **304/304**. The parallel full server run encountered a timeout in an existing restore case; preserve that outcome and rerun serially. Final three-browser and regression verification remains in progress.

[Node Repair - RETRY] Task 05-07-02: removed the unused import and awaited held-request completion before unroute. The three initial behavioral cases then passed.

The expanded browser matrix reproduced a second-downgrade gap while the restoration dialog was open: quarantined candidates have no document subscription, so no live role invalidation arrived. A serial, generation-fenced access check now runs during recovery choices using the existing authorization/permission-preservation path. It applies no remote document data, closes invalid choices, and remounts a readable Viewer under fresh authorization. This is a task-02 implementation repair; the earlier three cases remain passing in the expanded run. Verify the new case again before closing the plan.

The full parallel server run finished **421/422**, with one existing restore test exceeding its five-second limit. A complete serialized rerun is in progress without increasing the timeout. Both typechecks pass after the recovery-choice access monitor change.

Complete serialized server verification passed **422/422**, with no timeout increase. The expanded browser run established that the second-downgrade repair works and the six fork/download/latest revocation cases pass in Chromium. It then exposed four queued-replay downgrade cases: the coordinator emitted denied without retaining its cause, preventing the runtime from distinguishing a readable Viewer. That run was stopped after **13 passed, 4 failed, 1 interrupted, 30 not run**; it is not completion evidence.

A new coordinator regression failed at missing denial status/role. The implementation now preserves the original denial error and supplies a typed Viewer denial after fresh authorization. The unit suite passes **11/11**, followed by both static checks. The runtime routes current recovery denials through preservation and fresh capability handoff. Focused native replay verification is running before the final matrix resumes.

## Final verified closeout

All four repaired Chromium replay boundaries pass. Final client regression passes **305/305**; both typechecks pass. Complete server regression passes **422/422** when serialized, without a timeout increase. The final integrated matrix passes **75/75** in **9.1 minutes**: 25 each in Chromium, Firefox and WebKit, zero skips/retries. It includes session expiry, cross-tab logout, old-account delayed resources, and commit-time replay revocation as well as the Plan 07 and fork boundaries.

Task 02 committed as `44a713a`; tracer commit is `22cbd41`. Plan 05-07 is complete. See [05-07-SUMMARY.md](05-07-SUMMARY.md) (changes, exact gates, repairs and remaining phase-level acceptance). Next approved plan is 05-08; Phase 5 remains open.
