---
phase: 07-entity-comments
plan: "02"
subsystem: recovery
tags: [sqlite, backup, restore, comments, tdd]
status: complete
requires:
  - phase: 07-01
    provides: Comment schema 12, native send/history and terminal receipts
provides:
  - Immutable comment schema and relational backup validation
  - Version-aware comment aggregate normalization in restore reports
  - Real legacy and current backup-to-startup continuity evidence
affects: [07-03, 07-04, 07-08, 07-09, 07-10]
tech-stack:
  added: []
  patterns: [Exact versioned SQLite contract, Legacy-only zero aggregate normalization]
key-files:
  created: []
  modified: [server/storage/backup-validation.ts, server/storage/backup.test.ts, server/storage/restore.ts, server/storage/restore.test.ts]
key-decisions:
  - Preserve original manifest counts and normalize only restore reports for known legacy schemas 8 through 11.
  - Keep historical authorship distinct from nullable trusted local member references across restoration.
requirements-completed: []
requirements-addressed: [COMMENT-01]
actuals:
  tokens: 8452
  tasks: 2
  commits: 4
plan_head_before: 20fe84d6f5b2ed7a846b41d3c7b051511ee2e83f
plan_head_after: f0ca2004ba9d1ee58c5d3d45189db6da5bda3dca
duration: 11 min
completed: 2026-10-24
coverage:
  - id: exact-comment-backup
    description: Exact schema, relational receipt validation, migration rollback and publication refusal
    requirement: COMMENT-01
    verification:
      - kind: integration
        ref: server/storage/backup.test.ts#@07-02-01
        status: pass
    human_judgment: false
  - id: comment-restore-continuity
    description: Saved rows, hidden anchors, staging and legacy upgrades survive real restore and startup
    requirement: COMMENT-01
    verification:
      - kind: integration
        ref: server/storage/restore.test.ts#@07-02-02
        status: pass
    human_judgment: false
---

# Phase 7 Plan 2: Comment backup and restore Summary

SQLite backups validate the immutable comment schema and receipt relationships; restored reports expose version-aware comment counts while preserving saved history and rejecting old-epoch submissions.

## Accomplishments

- Validate all five comment table definitions, including uniqueness, foreign keys, defaults and checks, against the schema-12 contract. Validate board/document/thread/message relationships, contiguous sequences, positive versions, required revisions, timestamps, body bounds and terminal result snapshots.
- Preserve legacy schemas 8–11 and their original backup manifest counts. Only known pre-comment versions receive zero comment counts in restore reports. Schema-12 reports with missing count fields fail verification.
- Exercise actual migrations, repeat startup, failed additive-migration rollback, real backup publication, restored application startup, authorized reads and stale submission rejection.
- Preserve tombstones, hidden-anchor threads, historical attribution, nullable/current trusted bindings, terminal receipts and unfinished import staging through real SQLite backup and restore.

## Task Commits

| Task | RED | GREEN |
|---|---|---|
| 07-02-01 — Back up fresh and upgraded comments | `844f01c` | `ea568cf` |
| 07-02-02 — Restore comment continuity | `dd05203` | `f0ca200` |

## Verification

| Gate | Result | Duration |
|---|---|---|
| Task 1 full backup suite | 44/44 passed; zero skips | 17.65 s |
| Initial combined backup/restore suite | 60/60 passed; zero skips | 41.84 s |
| Final combined suite after staging-envelope alignment | 60/60 passed; zero skips | 36.73 s |
| Client TypeScript | Passed | Measured by command exit |
| Server TypeScript | Passed | Measured by command exit |
| Diff and staged privacy checks | Passed | Before each commit |

Focused command: `DALI_TEST_PORT_OFFSET=2300 npm run test:server -- server/storage/restore.test.ts server/storage/backup.test.ts --maxWorkers=1`. Local synthetic OIDC listeners required sandbox escalation. The runner emitted its existing experimental localStorage warning. Raw evidence remains in ignored `.gsd/07-02-*` files because tool reports contain machine-specific metadata.

## TDD Gate Compliance

- **Task 1 RED:** 44 real cases, 13 intended assertion failures, zero errors/skips. The named receipt-document test completed publication instead of rejecting the corrupt receipt. The unchanged JUnit report and semantic assessment passed `check tdd-red-evidence` with `RED_EVIDENCE_OK` before implementation and RED commit. Digest coverage was narrowed to malformed digests because existing receipts do not retain every request field needed to independently recompute their semantic hash.
- **Task 1 GREEN:** Exact table and relational checks made the full 44-case suite pass. An older minimal receipt fixture was updated to the actual complete terminal result shape.
- **Task 2 RED:** Initial run also exposed an incorrect test expectation for the existing epoch error code. Corrected that expectation and reran before GREEN. The confirmed run contained 16 cases with four intended legacy-count failures, zero errors/skips; current-schema continuity passed. The unchanged confirmed JUnit report passed `RED_EVIDENCE_OK`.
- **Task 2 GREEN:** Legacy-only report normalization made all 60 combined cases pass. Final rerun verified the final source and the thread-based recovery staging bounds.
- **REFACTOR:** No separate cleanup commit was needed.

## Decisions and Interfaces

`RestoreReport.counts` now always includes `comment_threads`, `comment_messages`, `comment_receipts`, `comment_revisions` and `comment_import_staging`. Backup manifests retain their version-specific original fields. Original backup validation still precedes copying, migration and publication; offline verification still precedes application startup.

Receipt validation checks saved scope, message identity/order/version, historical author, creation time, terminal body/deletion state and board revision. Older message-version snapshots remain valid after later edits or tombstones. The existing SHA-256 digest is checked for format; request replay verification remains the comment service's responsibility.

## Deviations from Plan

- **[Rule 1 — Bug] Staging envelope alignment:** While reviewing the later recovery contract, aligned aggregate checks to messages nested in acknowledged thread snapshots. This avoids introducing an incompatible top-level-message requirement before Plans 07-08/09 implement the complete recovery parser and importer. Files: `server/storage/backup-validation.ts`, `server/storage/backup.test.ts`; commit `f0ca200`. Final combined gate passed.
- Expanded real legacy restore coverage to all four accepted versions, beyond the minimum version-11 case.

## Threat Dispositions

| Threat | Evidence | Disposition |
|---|---|---|
| T-07-04 — Backup/schema tampering | Exact schema, corrupt relational copies refused before publication; failed migration rolls back data/schema/ledger; strict current-version report counts | Mitigated for this plan |
| T-07-05 — Restored replay | Epoch rotates; both terminal replay and pending old-epoch operation return 409; saved rows remain identical | Mitigated for this plan |
| T-07-SC — Dependency installation | Installed dependencies reused; no additions | Mitigated |

No new network endpoint or trust surface beyond the plan was introduced. No blocking stubs, skipped required cases or unrun planned checks remain.

## Scope and Remaining Work

This is local SQLite and authenticated service evidence. Full recovery-envelope parsing/import authority remains assigned to Plans 07-08/09; expanded mutation receipt variants must extend validation when introduced. Native browser and final human acceptance remain in the remaining plans. COMMENT-01 and Phase 7 remain open. Phase 5 backlogs 999.9–999.12 and Phase 6 native follow-up 999.13 are preserved.

## Self-Check: PASSED

All four modified source/test files exist; all four task commits are ancestors of HEAD. Actual commit count and diff-size estimate were measured from the persisted plan ledger. Unrelated working-tree changes remain excluded from these commits.
