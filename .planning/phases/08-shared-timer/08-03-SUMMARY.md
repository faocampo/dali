---
phase: 08-shared-timer
plan: "03"
status: complete
requirements: [TIMER-01]
decisions: [D-04, D-11, D-12]
completed: 2026-11-05
---

# Timer clock, reconnection and access lifetime

Implemented in `4f74645`. Older revisions and older timestamp samples cannot rewind newer state. Countdown elapsed time uses an injectable monotonic clock; wall-clock changes do not change remaining time. Visibility return disables commands until a fresh sample. Offline state preserves an explicitly estimated countdown and disables actions.

Unknown submissions are reconciled using their original account, board, epoch, tab and operation receipt. No mutation is retried automatically. An unknown receipt retains an unconfirmed message; a new action requires a deliberate click. Revoked access and recovery-epoch changes clear protected timer state and stop reads. Disposal aborts work and clears the snapshot. Permission changes replace the controller lifetime in the header.

## Verification

- Initial client lifecycle RED: three failures and three passes, reproducing same-revision stale delivery, missing receipt lookup and retained revoked state.
- Final client lifecycle suite: 11/11 passed, including offline monotonic time, visibility return, epoch replacement and disposed callbacks.
- Production Chromium recovery suite: 2/2 passed (31.7 seconds overall). Unusable acknowledgements before and after commit cause receipt reads without repeated commands. After commit, another writer can pause after the starter closes; reload preserves paused state. Strict error collectors passed.
- Both TypeScript checks and whitespace validation passed.

## Scope and deviations

The existing header access-scope lifetime supplies integration; no additional workspace or canvas mutation was needed. Supplemental unit and browser cases were added during implementation. Browser interruption uses an unusable response body with successful HTTP transport; it proves application acknowledgement recovery, not physical network disconnection. Physical network and cross-engine checks remain in final acceptance. Cold service restart retains the passing 08-01 browser evidence. Final acceptance must include the wider access, offline and presentation matrix.
