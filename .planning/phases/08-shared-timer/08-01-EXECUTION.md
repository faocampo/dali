# Plan 08-01 execution checkpoint — 2026-11-04

The user approved the UI contract as written. UI review and all six plan-structure checks pass. TIMER-01 and D-01 through D-12 have assigned coverage. No timer product source, migration or live data has been changed.

## 08-01-00 — Persistence decision pending

Concrete proposed contract: one board-scoped timer and separate actor/tab/operation/epoch-bound receipts; absolute server deadline for running state, preserved remaining time while paused, immutable original duration for Restart; atomic revision checks; validated operator backup/restore includes timer state; ordinary board copy/import/fork begins with no timer or inherited control receipts. Migration13 proposed subject to rechecking current ledger.

This is the one-way persisted-format gate required by the GSD planning workflow. Later format changes require migrations. Behavior/UI approval is already recorded and is not being requested again. The user may approve this proposal or change these storage/recovery choices. Once approved, begin the real durable start/Viewer/cold-restart tracer and its tests.

Preserve all unrelated dirty files and current Phase 5/6/999.16 deferrals. Required timer tests do not yet exist; planned commands have not been counted as executed evidence.
