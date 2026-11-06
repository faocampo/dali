---
phase: 09-voting
plan: "05"
status: complete
subsystem: voting
tags: [indexeddb, exact-receipts, recovery, cross-tab-ownership]
requires:
  - phase: 09-04
    provides: Authoritative private ballots and deletion refunds
provides:
  - Durable immutable intent before mutation transport
  - Actor-scoped receipt lookup and atomic exact rejection fencing
  - Cross-tab pending ownership and truthful scoped recovery
affects: [09-06, 09-07, 09-10, 09-11]
tech-stack:
  added: []
  patterns: [strict-indexeddb-completion, exact-terminal-fence, content-free-invalidation]
key-files:
  created: [src/canvas/voting/storage.ts, src/canvas/voting/storage.test.ts, server/boards/voting-receipts.test.ts, tests/voting-recovery.spec.ts]
  modified: [server/boards/voting.ts, src/canvas/account/voting.ts, src/canvas/account/voting.test.ts, src/header/VotingControls.tsx, server/storage/backup-validation.ts, server/boards/voting-deletion.test.ts]
key-decisions:
  - Retain immutable original tab and operation identity in a versioned strict IndexedDB transaction before transport.
  - Pending ownership has no timeout and blocks all session actions in the same account/board/document/epoch lifetime until exact terminal resolution.
  - Unknown lookup preserves ownership; reconciliation atomically records a digest-bound rejection or returns the existing minimal terminal receipt.
  - Fresh authorized projections govern recovery; historical receipts never restore ballot snapshots.
requirements-completed: []
duration: approximately 27 minutes from first test to final implementation commit; initial reading time not separately measured
completed: 2026-11-06
actuals:
  tokens: 18293.75
  tasks: 2
  commits: 4
commits: 4
plan_head_before: 55efb198caf58faa27ac1a2c2f77ad0a3790a5ae
plan_head_after: b932256fd1b874cc588bf03f1347d0a65e4f95cb
---

# Phase 9 Plan 5: Durable uncertain intent and terminal fencing Summary

Voting actions now persist immutable intent before transport and survive refresh with their original operation identity. Exact receipt reconciliation fences a delayed original without casting another vote, while atomic IndexedDB ownership prevents a second unresolved action across tabs.

## Accomplishments

- Added versioned account/board/document/epoch/session ownership with strict IndexedDB transaction completion. A pending Start remains discoverable after its newly created session appears. Suspended tabs cannot lose ownership through an expiring lease.
- Added no-store actor-bound exact receipt lookup and reconciliation routes. Unknown lookup alone never releases the journal. Reconciliation requires current read authority, including after write downgrade, and performs only terminal receipt insertion. Existing receipts bind the canonical digest; changed intent conflicts.
- Proved the server barrier: hold the original before its transaction, observe unknown, persist rejection, then release the original and observe zero ballot changes. Historical acknowledgments cannot reopen canceled sessions or restore removed ballots.
- Restored immutable intent only after fresh authorized readback. Status checks and reconnect issue receipt reads/fences, never a new action POST. Account/board/document/epoch replacement isolates earlier pending metadata and suppresses stale callbacks.
- Added content-free tab invalidation while keeping atomic storage authoritative when notifications are unavailable. Real simultaneous tabs produce exactly one action request and one pending owner.
- Kept confirmed values readable on storage faults, preserved locate availability, and prevented mutation transport. Quota exceptions inside request callbacks explicitly abort without uncaught page errors.
- Added Check status and distinct Saving/Checking/failure feedback, preserved confirmed values during uncertainty, and displayed truthful canceled/ended headings after fresh readback.
- Extended strict operator-backup validation for minimal rejected receipts. Actual publication accepts a valid rejection and rejects added private fields, invalid codes and mismatched operation IDs.

## Task Commits

1. Task 09-05-01: `7f4cc65` (receipt/refresh RED), `493d479` (durable journal, exact fencing and backup compatibility).
2. Task 09-05-02: `a56dc51` (storage/cross-tab RED), `b932256` (fault handling, scope recovery and verified tests).

The measured four-commit range excludes this documentation commit. Actual tokens use realized diff characters divided by four over the ten changed source/test files. No tracked file deletions occurred.

## Validation

| Command | Actual result |
|---|---|
| `npm test -- src/canvas/voting/storage.test.ts src/canvas/account/voting.test.ts` | Final 20/20 passed, 521 ms |
| `npm run --silent test:server -- server/boards/voting-receipts.test.ts --maxWorkers=1` | 6/6 passed, 1.48 s |
| `npm run --silent test:server -- server/boards/voting-receipts.test.ts server/boards/voting.test.ts server/boards/voting-concurrency.test.ts server/boards/voting-deletion.test.ts --maxWorkers=1` | Final 43/43 passed, 7.44 s |
| `npm run test:browser -- tests/voting-recovery.spec.ts --project=prod --workers=1 --grep @09-05` | Task 1 tracer 2/2 passed, 26.5 s including startup |
| `npm run test:browser -- tests/voting-recovery.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --max-failures=1` | 18/18 passed, 1.5 min; six distinct journeys per engine, zero skips/retries |
| `npm run test:browser -- tests/voting.spec.ts tests/voting-recovery.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --max-failures=1 --grep '@09-01\|@09-02\|@09-03\|reconnect honors'` | 13 passed, 1 failed, 1 unrun; includes all three final canceled-heading passes |
| `npm run test:browser -- tests/voting.spec.ts --project=prod-webkit --workers=1 --grep '@09-01\|@09-03' --trace retain-on-failure` | Focused failed-case reproduction and previously unrun ballot case both passed, 40.8 s |
| `npm run typecheck` then `npm run typecheck:server` | Both passed before production commits |
| `git diff --check` and staged public-content review | Passed |

The 18-case matrix preceded the final terminal-heading amendment; all three affected cancellation cases were then rerun successfully with that exact amendment. The final focused WebKit pass supplements the earlier failed regression selection; it does not turn that selection into a fully green run. The receipt cases are a subset of the 43 server cases. Repeats are not additional distinct coverage.

## TDD Evidence and Retained Failures

- Task 1 RED: a real held original reached the commit barrier; the absent reconcile route returned 404 rather than 200. Unchanged TAP evidence passed `RED_EVIDENCE_OK`. The browser RED performed a real refresh after an unreadable vote reply and failed because Check status was missing.
- Task 2 RED: a valid authoritative projection disappeared when journal reading failed. A focused unchanged TAP report passed `RED_EVIDENCE_OK`. The initial multi-case TAP report was rejected for multiline report formatting; the focused assertion retained the same behavior.
- Initial sandbox listener denial and copied unused test imports were fixture/startup failures, never RED evidence.
- The first GREEN browser fixture installed its interceptor before durable Join transport completed, so it intercepted Join instead of Add. Awaiting confirmed joined controls fixed the barrier. A second selected case was interrupted for focused diagnosis; temporary diagnostics were removed.
- The first three-engine expansion passed 9/12; all three quota cases sent zero requests but failed strict page-error checks. A focused reproducer established the uncaught callback exception, and explicit transaction abort handling repaired it without suppressing errors.
- The combined server suite initially passed 42/43 because one older Node controller fixture lacked a journal adapter. The narrow test-only adaptation preserved its original assertions; final 43/43 passed.
- The prior-feature WebKit selected-card case completed voting assertions but reported a timer-endpoint console access-control error. Its available failure artifact was preserved outside publishable content. One focused recheck passed, as did the previously unrun ballot case. The original failure remains recorded; exact request timing and cause are unestablished, and no timer fix is claimed.
- [09-05-EXECUTION.md](09-05-EXECUTION.md) (attempts, concrete outcomes and fixture corrections) retains the public-safe execution record. Raw runner output containing host paths stays outside publishable content.

## Deviations from Plan

**[Rule 2 — Compatibility] Strict backup validation for rejected receipts.** New rejection fences would otherwise invalidate operator backups. The parent authorized the narrow extension in `server/storage/backup-validation.ts`; actual publication and malformed payloads are covered by the receipt suite. Commit: `493d479`.

**[Rule 3 — Test fixture] Adapted the existing deletion readback fixture.** The parent authorized a test-only journal reader in `server/boards/voting-deletion.test.ts` after the new durable controller exposed its missing Node storage setup. Every original assertion remains. Commit: `b932256`.

**[Rule 3 — Browser barrier] Wait for acknowledged Join before intercepting Add.** Durable pre-transport storage changed the timing that the fixture had assumed. The corrected barrier verifies the actual intended operation; it does not weaken product assertions. Commit: `493d479`.

## Remaining Phase Scope

This plan implements recovery for the currently available Start/Join/Add/Remove family. Plan 09-07 must route End/Cancel through the same immutable journal and canonical receipt contract when those actions become available. Management/results interfaces, recipient-private live transport, the complete visual matrix and final human acceptance remain assigned to subsequent plans. VOTE-03/VOTE-04 remain open at phase level; no phase-wide acceptance is claimed. Earlier approved deferrals are unchanged.

No goal-blocking stub was introduced. New receipt routes and local storage are within T-09-13 through T-09-15; no additional security surface outside the approved register was found. The parent orchestrator owns STATE and ROADMAP updates for this sequential checkout.

Synchronous SQL transaction behavior was checked using Context7 against [Better SQLite3 v13.0.3 API documentation](https://github.com/wiselibs/better-sqlite3/blob/v13.0.3/docs/api.md) (atomic commit, exception rollback and synchronous transaction constraints).

## Self-Check: PASSED

All ten owned source/test files and the execution record exist. All four task commits are ancestors of recorded production HEAD. Owned implementation changes are committed; unrelated working-tree changes are preserved. All required plan verification commands have passing evidence, with the separate prior-feature regression failure and focused recheck reported above.
