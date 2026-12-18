# Phase 8 research — 2026-11-04

## Scope and sources

Repository-grounded research of the approved TIMER-01 behavior. No new packages are proposed. Sources inspected: `server/storage/database.ts` (transactional migration ledger); `server/storage/backup-validation.ts` (exact schema and aggregate validation, current version 12); `server/storage/restore.ts` (selected backup, fresh destination, recovery epoch); `server/boards/routes.ts` (capabilities and route assembly); `server/boards/collaboration.ts` (authenticated poll/broker); `server/boards/presentation.ts` (ephemeral presentation registry); `src/canvas/account/live-source.ts` (strict live decoder); `src/canvas/account/board-workspace.ts` (board/account lifecycle); `src/header/Header.tsx` and `PresentationControls.tsx` (normal/fullscreen surfaces); existing comments controller/receipts as intent patterns.

## Recommended architecture

Persist a single timer row per board, plus exact action receipts. Use a separate server-owned record rather than canvas Yjs mutations: participants cannot forge time or replay timer actions through document recovery. New migration 13 is proposed; recheck the ledger before execution. Register timer routes alongside existing board routes and integrate state/revision into authenticated live delivery. A standalone read route provides initial state and reconnect reconciliation without publishing a command.

Proposed row: board_id primary key/cascading board foreign key, timer_id, revision, state (running/paused/stopped/expired), original_duration_ms, remaining_ms (paused/stopped snapshots), ends_at (running server timestamp), updated_at. State is idle when no row exists. Every Start/Restart creates a new timer_id; revisions increase monotonically for that board. Duration range 1000–86400000ms. Adjustments preserve original_duration_ms and running/paused state. Reject +1 minute beyond the maximum rather than clamp silently. Expiry is derived from server time; normalize expired running records under the same transaction before validating a command. No background per-second writes are required.

GET /api/boards/:boardId/timer returns serverNow, recovery epoch, revision and timer/null. POST /api/boards/:boardId/timer/actions accepts operationId, tabId, epoch, expectedRevision and a discriminated action (start, pause, resume, adjust, stop, restart). Mutations require current effective write capability and the existing mutation/CSRF guard. Commit revision comparison, state transition and digest-bound receipt atomically. Two actions against the same revision yield one winner and a conflict for the other; never merge conflicting adjustments. A receipt lookup is read-authorized and scoped to the original actor/tab/operation/epoch. A known receipt reconciles an uncertain result; it never grants permission to execute a new command. Publish broker notifications only after commit.

Compute browser remaining time from the latest server sample and monotonic elapsed time. Do not decrement an integer once per timeout. Inject clock sources for deterministic tests; re-read on visibility return, reconnect and lifecycle changes. Measure network timing; compare synchronized displays within one displayed second in controlled tests, while testing delayed responses separately. An offline deadline crossing remains estimated until server confirmation. Trigger sound/highlight only for a running-to-confirmed-expired transition observed by that client, once per timer_id; no late-join or reconnect completion replay. Do not replay a cue after stop/restart or board/account change. Sound activation must handle browser refusal truthfully.

## Persistence and recovery boundaries

Backup validation currently accepts exact known schemas and versions 8–12; adding tables without updating validation would break operator backups. Migration, backup validation, manifest aggregates and restore normalization must therefore ship in the first durable tracer. Preserve immutable schema-12 definitions and support exact older schemas. Validate timer state combinations, numeric bounds, foreign keys, revisions and receipt scope. Cold restore retains saved timer/deadline and issues the existing new recovery epoch, which rejects old browser commands. Copy/import/fork creates a fresh board without an active timer or source operation receipts; timer is board-session metadata, not a canvas object. This policy is included in the concrete persistence checkpoint for approval.

## Risks and validation architecture

- Server clock is authoritative across service restart; test clock jumps and expiry after downtime. Operator clock health is an operational assumption, not a guarantee of perfectly synchronized machines.
- Permission/account/board changes must invalidate controller and pending continuation immediately; late replies cannot repopulate protected UI.
- Fullscreen has separate controls: mount the timer inside the fullscreen root using one shared controller, with one visible trigger and no duplicate sound.
- Use isolated synthetic service databases. Browser/build work is serialized because previous host resource contention makes simultaneous suites unreliable.
- Existing dirty changes belong to earlier work. Do not overwrite or stage them into timer commits.

## Validation strategy

Unit state/clock tests, authenticated service concurrency and receipt tests, migration/backup/restore tests, controller lifecycle and cue tests, then real Owner/Editor/Viewer browser flows in Chromium/Firefox/WebKit. Tests create their new files in the owning plan before collection. Final native review covers sound, physical input, keyboard and browser zoom. Existing WebKit comments Undo remains 999.16 and is never silently reclassified as passed.

## Open gate

Approve the concrete persistence contract before migration implementation: new board timer and scoped receipt tables, absolute server deadline, immutable original duration, and fresh timers on board copy/import/fork. UI and all twelve behavior decisions are already approved.
