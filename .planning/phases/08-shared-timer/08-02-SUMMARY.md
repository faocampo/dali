---
phase: 08-shared-timer
plan: "02"
status: complete
requirements: [TIMER-01]
decisions: [D-03, D-06, D-07, D-08]
completed: 2026-11-05
---

# Shared timer controls and conflicts

Implemented in `b0e0f8f`. Owner and Editor can pause, resume, add one minute, adjust remaining time, stop, and restart. Adjustments preserve the original duration and running/paused state. Restart creates a new identity using the original duration. Expiry and stopped state remain distinct. Duration bounds are enforced by server and controls.

Every accepted command atomically checks the current revision and stores its exact actor/tab/operation/epoch receipt. Conflicting commands cannot overwrite the winner. Read-authorized receipt lookup remains available to the original actor after a downgrade; it does not authorize another mutation. Live polling delivers timer revisions independently of canvas edits, with scoped client delivery and strict decoding. Independent reads remain a fallback.

## Verification

- Initial server control tests: 3 failed / 4 passed, before implementing transitions.
- `npm run test:server -- server/boards/timer.test.ts server/storage/backup.test.ts server/storage/restore.test.ts --maxWorkers=1`: 73/73 passed, including competing actions, duration limits, actor/tab-bound receipt lookup, live delivery and storage regression.
- `npm test -- src/canvas/account/timer.test.ts`: 3/3 passed for no automatic mutation retries, scoped live delivery and malformed response rejection.
- `npm run test:browser -- tests/timer.spec.ts --project=prod --workers=1`: 2/2 passed (37.8 seconds overall). Cold service restart and actual Owner/Editor pause/adjust/add/resume/stop/restart interactions both pass with strict browser error collection.
- Both TypeScript checks and whitespace validation passed.

The initial browser RED timed out; cleanup obscured the awaited action, while the retained page snapshot showed the running timer popover without its new controls. Added an explicit visibility assertion before Pause. The completed UI passed on the subsequent run. No cross-browser/native or full-phase acceptance is claimed.

## Scope and deviations

Extended route registration and the timer stylesheet to wire post-commit live notification and compact actions. Reused the broker's existing board metadata notification channel. Supplemental receipt/client/live tests were added during integration; the initial failing evidence covers action transitions and missing browser controls. Unrelated dirty source and fixture changes remain preserved outside this commit. Clock/reconnect/permission lifecycle, final layout/fullscreen controls, sound, visual audit and final acceptance remain assigned to subsequent plans.
