---
phase: 07-entity-comments
plan: "03"
subsystem: comments
tags: [indexeddb, receipts, recovery, tdd]
status: complete
requires:
  - phase: 07-01
    provides: Native comment send/history and durable receipt namespace
  - phase: 07-02
    provides: Strict backup and restore validation
provides:
  - Account/entity/tab-scoped durable drafts and immutable submissions
  - Exact authorized receipt lookup and transactional cancellation fences
  - Explicit publication and unknown-result reconciliation in the native panel
affects: [07-04, 07-08, 07-09, 07-10]
tech-stack:
  added: []
  patterns: [Transaction-completion durability, Immutable operation identity, Scoped async generations]
key-files:
  created: [src/canvas/comments/types.ts, src/canvas/comments/storage.ts, src/canvas/comments/storage.test.ts, src/canvas/comments/controller.ts, src/canvas/comments/controller.test.ts, server/boards/comment-receipts.test.ts, tests/comments-recovery.spec.ts]
  modified: [src/canvas/comments/CommentsPanel.tsx, server/boards/comments.ts, server/boards/routes.ts, server/boards/collaboration.ts, server/storage/backup-validation.ts]
key-decisions:
  - Persist immutable intent before transport and reconcile only through its original account, board, tab, operation, digest and epoch.
  - Reconnection and restored write rights enable explicit publication while preserving private drafts.
requirements-completed: []
requirements-addressed: [COMMENT-01]
actuals:
  tokens: 21475
  tasks: 3
  commits: 6
plan_head_before: 16a137b241f953f712d5ca47d1247ffda11083c0
plan_head_after: 2668dc0ae195a4d5029d5887c518e6b8cf281b8f
duration: 31 min
completed: 2026-10-24
coverage:
  - id: durable-private-intent
    requirement: COMMENT-01
    verification: [{kind: unit, ref: src/canvas/comments/storage.test.ts, status: pass}]
    human_judgment: false
  - id: exact-terminal-reconciliation
    requirement: COMMENT-01
    verification: [{kind: integration, ref: server/boards/comment-receipts.test.ts, status: pass}]
    human_judgment: false
  - id: explicit-native-publication
    requirement: COMMENT-01
    verification: [{kind: browser, ref: tests/comments-recovery.spec.ts, status: pass}]
    human_judgment: false
---

# Phase 7 Plan 3: Durable drafts and exact reconciliation Summary

Native comments retain private drafts through reload, persist immutable intent before publication, and reconcile uncertain results through exact durable receipts without duplicate sends or loss of newer typing.

## Accomplishments

- Dedicated `dali-comments` IndexedDB stores separate drafts from immutable submissions. Keys retain account, board, document, entity and tab; writes acknowledge transaction completion with strict durability. Abort, quota, blocked opening and version changes preserve truthful memory-only status. Broadcast messages contain only invalidation.
- Original operation lookup remains authorized after restart, expired leases and deleted anchors. Digest-bound terminal cancellation shares the transaction namespace with delayed mutations and fences all five action identities. Commit-time authorization and epoch checks remain authoritative.
- The mounted controller fences callbacks by scope generation, hides protected content on access loss, retains unknown identity across reload, and clears only the exact acknowledged draft version. Reconnection enables explicit Send. Read-authorized owners can check their own pending receipts after write access changes.
- Real native cases cover lost response after server commit, continued typing, reload and receipt lookup, local persistence failure, offline/reconnect behavior, and explicit publication. The original movement/reopen/restart/Viewer/pagination tracer remains passing.

## Task Commits

| Task | RED | GREEN |
|---|---|---|
| 07-03-01 — Durable private intent | `b01dc7b` | `09db779` |
| 07-03-02 — Exact receipts and cancellation | `ad4b977` | `69cba9e` |
| 07-03-03 — Explicit native publication | `1834f93` | `2668dc0` |

## Verification

| Gate | Result | Duration |
|---|---|---|
| Final storage/controller suite | 17/17 passed | 351 ms |
| Receipt, backup and restore regression | 71/71 passed | 38.83 s |
| Initial native integration | 3/3 passed | 2.0 min |
| Final native retry on final source | 3/3 passed | 2.8 min |
| Client and server TypeScript | Both passed | Command exits |
| Diff and staged privacy checks | Passed | Before commits |

Commands: `npm run test -- src/canvas/comments/storage.test.ts src/canvas/comments/controller.test.ts`; serialized server receipt/backup/restore suites; `npm exec playwright test -- tests/comments-recovery.spec.ts tests/comments.spec.ts --project=prod --workers=1 --grep '@07-(03-03|01-02)'`; both typechecks. Synthetic listeners and browser execution required sandbox escalation. Required cases have zero skips. Existing localStorage, Lit development, FORCE_COLOR and build chunk/import warnings remain recorded. Raw machine-specific evidence stays in ignored `.gsd/07-03-*` artifacts.

## TDD Gate Compliance

- Task 1 RED executed four assertion failures against a loadable storage scaffold. Task 2 RED executed nine intended assertion failures against receipt and commit-barrier requirements. Task 3 RED executed ten controller assertion failures against a loadable controller scaffold. Each unchanged JUnit report and semantic assessment passed `check tdd-red-evidence` with `RED_EVIDENCE_OK` before implementation.
- Task 1 GREEN initially exposed an inaccurate IndexedDB test double: it did not abort when a request callback threw. The corrected double emulates transaction abort; production durability assertions remain intact. Added explicit request-success-before-completion and blocked/late-open cases.
- Task 2 GREEN added both first-send arrival orders and published a real backup containing cancellation receipts; the complete 71-case service/recovery gate passed.
- Task 3's attempted early browser runs had fixture type/setup errors and expected injected network diagnostics obscuring assertions. They are retained as failed attempts, not valid browser RED evidence. Controller RED provides the behavioral RED gate. Browser fixtures now allow only the exact deliberately injected network error while rejecting every other console/page error.
- After an initial 3/3 native pass, final UI access-hiding and read-only receipt-check adjustments passed all 17 unit cases and both typechecks. The final browser attempt timed out during production build setup at 300000 ms, before cases ran. An unchanged retry passed all three native cases in 2.8 minutes; no timeout or assertion was weakened.
- REFACTOR: no separate cleanup commit was necessary. The final receipt-storage read race has a dedicated regression proving newer typing survives.

## Interfaces and Decisions

`CommentStorage` provides scoped draft/submission reads and writes plus terminal reconciliation. `CommentController` provides subscription/state, selection, typing, explicit send, receipt check/cancel, history pagination, authority refresh and disposal. The typed recovery envelope retains schema version 1 for subsequent recovery plans.

GET operation lookup returns unknown or the original terminal receipt under current read authority and exact original identity. POST reconcile supports check or writer-authorized cancellation. Cancelled results are persisted with `COMMENT_CANCELLED`; delayed originals return the same rejection. Lookup never requires a new entity mutation or renewed lease.

## Deviations from Plan

- **[Rule 2 — Missing correctness plumbing]** Passed the existing before-commit test barrier through `server/boards/routes.ts` and `server/boards/collaboration.ts` so tests exercise revocation outside the synchronous SQLite transaction and fresh authority inside it. Commit `69cba9e`.
- **[Rule 1 — Validator compatibility]** Extended `server/storage/backup-validation.ts` to admit the newly produced exact terminal cancellation shape while preserving existing acknowledged-result, digest, scope and relationship constraints. The real published-backup case and all backup/restore regressions pass. No table or schema version changed. Commit `69cba9e`.

## Threat Dispositions

| Threat | Evidence | Disposition |
|---|---|---|
| T-07-06 — Local intent and stale callbacks | Scoped keys, authorization before restore, generation fencing, hidden protected state | Mitigated for this plan |
| T-07-07 — Unknown receipt/delayed commit | Exact digest namespace, restart lookup, transactional cancellation, commit-time revocation and both first-send orders | Mitigated for this plan |
| T-07-08 — Delivery status | Acknowledgment-only sent state, immutable intent before transport, memory-only failure, native lost-response/reload checks | Mitigated for this plan |
| T-07-SC — Dependencies | Existing installed stack reused | Mitigated |

No additional unplanned trust surface or blocking stub remains. Edit/delete/resolve/reopen publication and richer lifecycle UI remain assigned to Plan 07-04; this plan supplies their common immutable-intent and terminal-fence machinery. Complete recovery parsing/import remains in Plans 07-08/09.

## Scope and Remaining Work

COMMENT-01 and Phase 7 remain open for subsequent plans and final verification/human review. This evidence covers local synthetic service and production Chromium behavior. Phase 5 backlogs 999.9–999.12 and Phase 6 native follow-up 999.13 remain deferred.

## Self-Check: PASSED

All twelve source/test files exist. All six task commits are ancestors of HEAD. Actuals measure the persisted ledger's six commits and 85,899 diff characters divided by four, rounded up. Unrelated working-tree changes remain excluded.
