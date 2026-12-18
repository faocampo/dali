---
phase: 08-shared-timer
plan: "01"
status: complete
requirements: [TIMER-01]
decisions: [D-01, D-02, D-04, D-05, D-11]
completed: 2026-11-04
---

# Durable timer tracer

Implemented in `9089923`. The persistence checkpoint was explicitly approved by the user. Migration 13 stores one board timer and exact actor/tab/action/epoch receipts. Protected start/read routes use current authorization, transactional rechecks and expected revision. The header exposes a five-minute start and shared countdown; a Viewer reads without mutation controls.

The deadline survives a cold database reopen, a killed/restarted service process, and validated operator backup/restore. Restore rotates the recovery epoch and rejects earlier actions. Ordinary board duplication begins with no timer or inherited receipts. Versions 8–12 retain explicit backup validation and upgrade coverage.

## Evidence

- Intended server RED: 4/4 failed against absent timer routes, after correcting a missing epoch in fixture board creation.
- `npm run test:server -- server/boards/timer.test.ts server/storage/backup.test.ts server/storage/restore.test.ts --maxWorkers=1`: 68/68 passed. An earlier run had six schema-version test assumptions; retained and corrected, no assertions removed.
- `npm run test:server -- server/boards/actions.test.ts --maxWorkers=1`: 7/7 passed; includes Editor and existing-owner copies with empty destination timer state/receipts and unchanged source timer.
- `npm run test:browser -- tests/timer.spec.ts --project=prod --workers=1 --grep @08-01`: 1/1 passed, 5.0-second scenario / 32.8-second run. Actual authenticated Owner/Viewer browser contexts, isolated persistent service process, SIGKILL/restart, fresh contexts, same persisted identity/deadline. Strict browser errors retained.
- Both `npm run typecheck` and `npm run typecheck:server` passed. `git diff --check` passed.

## Failed browser history and scope

The initial browser RED waited for the absent Timer trigger and timed out; its snapshot confirmed the missing entry. The first implemented run timed out with a fresh library visible and cleanup masking the exact stalled step. The fixture was narrowed from every identity to the two required accounts, with explicit sign-in/reopen steps. Its retry passed. The timeout cause is not established; no product or resource diagnosis is claimed.

The composed checkout includes pre-existing, separately approved comment/UI and fixture changes outside this commit. These were preserved, not staged. No deployment, cross-browser timer acceptance, native review or phase closure is claimed.

## Deviations and remaining work

Added a small timer stylesheet and extended the existing board-action suite to verify the approved fresh-copy policy. The first tracer uses a lifetime-owned account/board controller and independent read polling. Live-poll integration, all remaining commands, detailed reconnect/uncertainty tests, full responsive/fullscreen controls and completion cues belong to plans 08-02–06. TIMER-01 remains open until final verification and human acceptance.
