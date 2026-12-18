# Plan 08-01 execution checkpoint — 2026-11-04

The user approved the UI contract as written. UI review and all six plan-structure checks pass. TIMER-01 and D-01 through D-12 have assigned coverage. No timer product source, migration or live data has been changed.

## 08-01-00 — Persistence decision pending

Concrete proposed contract: one board-scoped timer and separate actor/tab/operation/epoch-bound receipts; absolute server deadline for running state, preserved remaining time while paused, immutable original duration for Restart; atomic revision checks; validated operator backup/restore includes timer state; ordinary board copy/import/fork begins with no timer or inherited control receipts. Migration13 proposed subject to rechecking current ledger.

This is the one-way persisted-format gate required by the GSD planning workflow. Later format changes require migrations. Behavior/UI approval is already recorded and is not being requested again. The user may approve this proposal or change these storage/recovery choices. Once approved, begin the real durable start/Viewer/cold-restart tracer and its tests.

Preserve all unrelated dirty files and current Phase 5/6/999.16 deferrals. Required timer tests do not yet exist; planned commands have not been counted as executed evidence.


## Persistence approved — 2026-11-04

The user explicitly answered “Approve persistence contract.” The stored format, restart semantics, exact action receipts, backup preservation and fresh copy/import/fork timer policy are approved. 08-01-00 is complete; implementation and automated verification may proceed.

## Tracer in progress

The initial fixture lacked the recovery epoch required for board creation; corrected before interpreting timer failures. The next server RED run reached the absent timer routes and failed all four expected cases. The implemented start/read tracer then passed 4/4, including authorization changes at the commit boundary and a cold database reopen.

Migration 13 and immutable backup schema validation now preserve versions 8–12. A storage regression run exposed six version-bound test assumptions; those were corrected without dropping assertions. The subsequent timer/backup/restore run passed 68/68, including real timer backup, malformed deadline rejection, restored deadline continuity and old-epoch rejection. Browser tracer and static verification remain in progress; Plan 08-01 is not complete.

## Tracer complete

The scoped server/storage gate passed 68/68, copy actions passed 7/7, and the revised two-account cold-process browser tracer passed 1/1. Both static checks passed. See 08-01-SUMMARY.md for source identity, preserved failed runs and limits. Continue with 08-02.
