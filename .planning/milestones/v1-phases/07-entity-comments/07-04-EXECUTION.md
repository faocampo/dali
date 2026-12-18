# Plan 07-04 execution record

Status: complete for Plan 07-04. The existing contract approval and authorization to execute sequential approved plans apply. COMMENT-01 and Phase 7 remain open.

## Task 1

- RED `39a0199`: seven real service cases failed at lifecycle assertions, with zero fixture errors. Machine-verifiable JUnit evidence passed `RED_EVIDENCE_OK`.
- GREEN `7057526`: trusted-author edits, author/Owner deletion, stable rows/tombstones, durable version rejection, ordered native controls and deletion confirmation.
- Gates: seven new service cases, 18 storage/controller cases, four native cases, both typechecks. The complete server regression initially passed 70/78 with eight existing 5-second timeouts and one associated ENOTEMPTY cleanup failure. Its unchanged isolated rerun passed 78/78 in 75.53 seconds. The failures and their raw logs are retained; no causal explanation is established.
- Additional regression: an acknowledged edit could remove a coincidentally identical reply draft. The first test attempt had an invalid unchanged digest; after correcting the fixture digest, the assertion reproduced draft loss. Storage now clears drafts only for acknowledged send operations, and all 18 client cases pass.

## Task 2

- RED `44f3e70`: 12 service cases executed, eight passed and four failed on missing resolve/reopen and a sequence-only cursor. `RED_EVIDENCE_OK` passed.
- Implemented resolution receipts, identity-bound cursors, current-thread filtering, explicit reopen, exact text and partial-page retention. Initial focused service gate passed 12/12 in 6.70 seconds. Added a thirteenth negative backup case for forged lifecycle receipt fields.
- Intermediate native gate: 4/5 passed in 3.5 minutes. Both new lifecycle cases, lost-response recovery and original tracer passed. The offline recovery case failed because Send stayed enabled after browser offline while the transport still reported connected.
- Correction: gate comment publication on browser online state as well as current transport authority. The existing server poll can remain held for 20 seconds; the fixture retains the disabled-Send assertion and waits for the actual Reconnect control before restoring connectivity. Its transition wait is 30 seconds; product timeouts and mutation assertions are unchanged.
- Successful receipt reconciliation also retains a newly resolved history and exits an acknowledged edit field. These changes occurred after the intermediate build began and require final native evidence.
- Final gates: 84/84 serialized service/backup/restore cases in 68.67 seconds; 18/18 client cases; 5/5 rebuilt native cases in 2.3 minutes; both typechecks. The strengthened real foreign-thread/foreign-board case then passed in the final 13/13 lifecycle service rerun (4.07 seconds), followed by both static checks.
- Task 2 GREEN: `b392ceb`. Final native evidence includes the reconciliation and immediate offline-gating adjustments. No required case was skipped. The former in-progress gate above is resolved by these results.

## Evidence handling

Raw machine-specific logs and JUnit reports remain in ignored `.gsd/07-04-*` files. No dependencies were added. Unrelated dirty files are preserved. Phase 5 backlogs 999.9–999.12 and Phase 6 native follow-up 999.13 remain deferred.
