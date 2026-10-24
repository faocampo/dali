---
phase: 07-entity-comments
plan: "05"
status: complete
subsystem: comments
tags: [react, live-delivery, reading-anchors, receipts]
requires:
  - phase: 07-04
    provides: Versioned author actions and bounded comment history
provides:
  - Independent authorized comment revision delivery
  - Scoped reading anchors and unseen reply batches
  - Version-aware chronological page and receipt reconciliation
affects: [07-06, 07-07, 07-10]
tech-stack:
  added: []
  patterns: [independent revision cursor, message-ID and pixel-offset reading anchors]
key-files:
  created: []
  modified: [server/boards/collaboration.ts, server/boards/comments.ts, server/boards/reservations.ts, server/boards/comments.test.ts, src/canvas/account/live-source.ts, src/canvas/comments/controller.ts, src/canvas/comments/controller.test.ts, src/canvas/comments/CommentsPanel.tsx, tests/comments.spec.ts]
key-decisions:
  - Keep comment revisions independent of native document revisions and authorize every delivery.
  - Restore reading anchors before paint and preserve one unseen batch until explicit activation.
requirements-completed: []
requirements-addressed: [COMMENT-01]
actuals:
  tokens: 14775
  tasks: 2
  commits: 4
plan_head_before: 118dd4283525de598b37a049b26cdd2b7329a03e
plan_head_after: f6c16672b19d69fecb4f418c1e36a26b3ec9f4e0
duration: "Interrupted execution; task 2 resumption approximately 10 minutes"
completed: 2026-10-24
coverage:
  - id: live-comments
    description: Authorized comment-only changes arrive independently of canvas edits; revocation fences delayed reads.
    requirement: COMMENT-01
    verification:
      - {kind: e2e, ref: "tests/comments.spec.ts#@07-05-01", status: pass}
    human_judgment: false
  - id: reading-position
    description: Remote replies, edits and tombstones preserve measured reading position, draft and focus.
    requirement: COMMENT-01
    verification:
      - {kind: e2e, ref: "tests/comments.spec.ts#@07-05-02", status: pass}
      - {kind: unit, ref: "src/canvas/comments/controller.test.ts#@07-05-02", status: pass}
    human_judgment: false
---

# Phase 7 Plan 5: Live history and authority lifecycle Summary

Authorized comment changes arrive without native document edits; readers retain their message anchor, pixel offset and draft, with explicit New replies navigation.

## Accomplishments

- Independent bounded comment metadata wakes the existing broker after commit. Polling rechecks authority, and client decoding processes comment cursors before the native revision early return. Scoped callbacks and teardown protect account replacement and revocation.
- Per-entity reading positions use message identity plus pixel offset. End readers stay pinned; readers above the end retain their anchor through remote additions, edits, deletion tombstones, resolution changes and selection changes. Returning to a paged thread reloads enough authorized history to recover its saved anchor.
- New replies exposes one polite availability region for the outstanding batch. Activation reaches its first message and clears the batch while preserving draft text. Message history itself is outside the live region.
- Page and receipt merges retain newest message versions and chronological order. Later-page failures retain readable rows, the original cursor and exact partial-history retry copy. Continued typing and uncertain receipt identity remain intact.

## Task Commits

1. Task 1 RED: `9db62c3` — independent authorized live delivery assertions.
2. Task 1 GREEN: `350f0a3` — independent comment updates.
3. Task 2 RED: `40c6486` — stable page reconciliation and partial-history failures.
4. Task 2 GREEN: `f6c1667` — reading anchors, unseen batches and native verification.

## Verification

| Evidence | Result |
|---|---|
| Task 1 service gate, `npm run test:server -- server/boards/comments.test.ts --maxWorkers=1` | 16/16 passed; 6.19 seconds; retained log reconciled against committed implementation |
| Task 1 client gate including Follow Me/presentation/live source | 62/62 passed; 1.05 seconds |
| Task 1 final native gate | 1/1 passed; 11.2 seconds assertions, 3.3 minutes total |
| Task 2 controller gate | 18/18 within final combined client run |
| Final client controller/Follow Me/presentation/live-source regression | 67/67 passed; 1.01 seconds |
| Task 2 plus prior partial-history native gate | 2/2 passed; 41.9 seconds total |
| Final full `tests/comments.spec.ts` Chromium regression | 5/5 passed; 50.4 seconds total; cases 4.1, 7.1, 3.3, 3.8 and 4.4 seconds |
| Both TypeScript checks and `git diff --check` | Passed before task commit |

The final browser command also contained an unmatched `tests/comments-drafts.spec.ts` filter. No such file exists: all five executed cases belong to `tests/comments.spec.ts`; no additional suite coverage is claimed. Native cases cover reading/focus/drafts, movement/reopen/restart, author edits/deletion, resolution/pagination, and delayed revoked delivery. Required cases executed with zero skips. Raw JUnit and machine-specific logs remain in ignored `.gsd/07-05-*` artifacts.

The final production build retained existing chunk-size/dynamic-import warnings and the test runtime retained environment warnings. These are scoped passing results, not warning-free or cross-browser/assistive-technology acceptance.

## TDD Evidence

- Task 1: 16 service cases executed; two intended missing-cursor assertions failed and fourteen passed. Unchanged JUnit received `RED_EVIDENCE_OK` before implementation.
- Task 2: 15 controller cases executed; exact partial-history copy and newest-version chronological merge assertions failed, thirteen existing cases passed, and no fixture/import failure occurred. Unchanged JUnit received `RED_EVIDENCE_OK`. Subsequent tests verify reading batches, stale receipt protection and returning to paged history; final combined client run passes all 67 cases.

## Deviations from Plan

- **Rule 3 — broker notification seam:** Task 1 additionally changed `server/boards/comments.ts` and `server/boards/reservations.ts`; existing subscriptions covered disconnection only. Minimal comment subscriptions and post-transaction notifications supply the required wake behavior (`350f0a3`).
- **Rule 1 — stale execution record:** The resumed execution note still described the final native gate and GREEN commit as pending. Retained log and git ancestry establish the actual pass and `350f0a3`; the note is corrected.
- **Rule 1 — long-thread selection:** Review of Task 2 identified that restoring only the first page could lose a saved later-page anchor. Authorized page restoration and its dedicated test are included in `f6c1667`.
- Context7 MCP and CLI were unavailable in this executor. React's official [useLayoutEffect reference](https://react.dev/reference/react/useLayoutEffect) confirmed the before-paint layout contract; installed React remains unchanged.

## Issues Encountered

Task 1's initial production build exceeded 300000 ms before any browser case. Its unchanged retry completed behavioral assertions but failed teardown on the deliberate editor HTTP 404 from revocation. The test permits that exact diagnostic; subsequent native runs pass. These original failures remain recorded. Task 2's initial typecheck caught three mock return literals inferred as strings; explicit literal types fixed those diagnostics before final checks.

## Threat Dispositions

- **T-07-12:** Fresh authorization at poll delivery/history reads, generation fencing and immediate protected-state clearing. Reading/unseen caches are scope-bound and cleared on authority loss.
- **T-07-13:** Independent validated cursor, current snapshot refresh, stable message identity/version/sequence merge, and retained partial history. A stale receipt cannot replace a newer live message version.
- **T-07-SC:** Installed dependencies reused; no package installation.

No new endpoint, authentication path, filesystem boundary or schema was introduced by Task 2. No goal-blocking stubs were found in changed source.

## Next Phase Readiness

Continue approved Plan 07-06. COMMENT-01 stays open for the remaining plan set and final phase verification/human review. Full UI matrix/native-platform acceptance belongs to the later approved plans. Phase 5 backlogs 999.9–999.12 and Phase 6 native follow-up 999.13 remain unchanged.

## Self-Check: PASSED

All nine changed source/test files exist. All four task commits are ancestors of HEAD; evaluation-scope resolves those same four commits without unreachable entries. Commit count is measured from the persisted plan ledger, and token actuals use realized diff characters divided by four, rounded upward.
