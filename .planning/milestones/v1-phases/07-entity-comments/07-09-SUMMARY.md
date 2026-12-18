---
phase: 07-entity-comments
plan: "09"
status: complete
subsystem: recovery
tags: [comments, atomic-import, provenance, private-drafts, explicit-activation]
requires:
  - phase: 07-08
    provides: Frozen recovery envelopes and durable deterministic prepared identities
provides:
  - Atomic native/comment recovery imports and source-bound private forks
  - Historical attribution separated from verified local author authority
  - Explicit private restoration with local provenance and original submission reconciliation
  - Authorized collaboration activation on explicit comment Send
affects: [07-10]
tech-stack:
  added: []
  patterns: [atomic staging, exact local provenance, immutable user continuation, fresh authorization]
key-files:
  created: [server/boards/comment-recovery.test.ts]
  modified: [server/boards/imports.ts, server/boards/comments.ts, server/boards/recovery-forks.ts, server/storage/backup-validation.ts, src/App.tsx, src/boards/import-local.ts, src/boards/operations.ts, src/canvas/RecoveryStateView.tsx, src/canvas/RecoveryVersionDialog.tsx, src/canvas/comments/CommentsPanel.tsx, src/canvas/comments/controller.ts, src/canvas/comments/controller.test.ts, src/canvas/comments/storage.ts, src/canvas/comments/storage.test.ts, src/canvas/runtime.ts, src/header/SaveDetails.tsx, tests/comments-recovery.spec.ts]
key-decisions:
  - User approved existing write-authorized collaboration activation on explicit comment Send for ordinary and recovered boards.
  - Opening, restoring and reconnecting never create a send continuation; navigation and authority loss cancel it.
  - Private bytes require exact local capture evidence or durable local fork intent; uploaded account claims and source read access confer no private provenance.
requirements-completed: []
requirements-addressed: [COMMENT-01]
duration: 20h18m elapsed across blocking decision
completed: 2026-10-25
actuals:
  tokens: 41094
  tasks: 3
  commits: 7
plan_head_before: 52ade5461704493db9eaadd9df5ae4cb305c8c8f
plan_head_after: f91d93eb95e5bae71314218cefee1a7df63f3334
---

# Phase 7 Plan 9: Atomic recovery imports, forks and private restoration Summary

Recovered native content and acknowledged conversations commit atomically, while private drafts and unknown submissions retain separate local provenance and require explicit authorized restoration and sending.

## Accomplishments

- Imports validate the bounded companion, merged one-to-one map, native anchors and exact prepared digest before staging. Native bytes, comments and receipt commit together or roll back together; retry returns one destination. Legacy archives and ordinary duplication retain fresh conversation behavior.
- Recovered messages preserve original attribution, sequence, status, timestamps and hidden-anchor identity. Trusted author bindings survive only after independently comparing authorized same-instance source records. Historical names, email claims and importer identity confer no edit authority.
- Private forks preserve source identity and immutable prepared intent. Unknown source operations retain account, board, tab, operation, epoch and digest; explicit original-submission checks do not publish them to the destination. Backup/restore supports unfinished staging and populated partial history while rejecting malformed coverage and digest claims.
- Private packets are retained locally before shared staging. Explicit restoration uses a strict transaction, creates separate recovered drafts without replacing newer text, and preserves source unknown operations. Missing storage, late authorization failure and foreign account claims retain the original work.
- Recovery details show measured acknowledged coverage, draft and unknown counts. The user-approved Send activation uses the existing protected endpoint, flushes/preserves native work, rebuilds the fully authorized live runtime and acquires its existing reservation. Only the original in-memory user request continues once; durable operations support explicit reconciliation after interruption.
- Exact locally captured evidence is shared across tabs in the same browser, bounded to 32 records and 8 MiB per account record. Failed persistence retains current-page evidence only. A private archive without matching local evidence remains retained but inaccessible, with an explicit explanation; acknowledged history can still import. Signed cross-device private-origin proof remains outside this plan.

## Task Commits

| Task | RED | GREEN |
| --- | --- | --- |
| 07-09-01 atomic attributed import | `ecd689d` | `f3b329a` |
| 07-09-02 source-bound forks and recoverable backups | `36dbfce` | `0f86115` |
| 07-09-03 private restoration and explicit activation | `eaab4b3` | `f91d93e` |

Checkpoint evidence/state was committed as `e3ed484`. The measured seven commits include this checkpoint; completion metadata is separate. Elapsed duration spans the blocking decision interval; active execution time was not separately measured. Token actuals use the realized diff character scale: 164,376 characters divided by four.

## Validation Results

- Final server gate: **66/66** across comment recovery, backup and restore, 32.23 seconds. Covers atomic rollback, one destination after lost commit, forged author claims, cross-origin identity collisions, current authorization, original writer binding, staged/populated backup restoration, and paired malformed cases.
- Full native recovery suite: **9/9**, 1.7 minutes, zero skips. Covers actual download/import/restart, ordinary object/board duplication, private fork, offline denial/online reauthorization, unknown source reconciliation, explicit private restoration, activation retry, lost Send response/reload reconciliation, filtering/resolution/reopening without auto-send, storage failure and current-authority transitions.
- After private-proof tightening: **7/7 affected native cases**, 1.0 minute, including original and forged foreign account claims, genuine cross-tab proof and all four activation cancellations. The two unchanged earlier unknown/offline lifecycle cases retain the preceding full-suite evidence.
- Capture/controller/outbox/storage gate: **87/87**, 564 ms. Final registry-bound refinement: **10/10 storage cases**, 322 ms. Includes exact proof matching across fresh module instances, changed-claim rejection, record/byte bounds and persistence failure.
- Both final TypeScript checks and `git diff --check` passed. All evidence is local automated acceptance; the final phase human/platform obligations remain open.

## TDD Gate Compliance

Each task has an assertion-bearing RED and GREEN commit. Task 1's initial invalid native fixture failure was retained separately; its corrected RED failed on absent atomic comment staging. Task 2 RED collected five cases with two intended failures. Task 3 RED collected 26 cases with one missing-entry-point failure. The disabled native Send exposed the retained activation gate and caused a documented human checkpoint before implementation continued.

## Deviations from Plan

1. **[Rule 2 — Integration]** Added bounded dependencies in import-local, existing recovery dialog/save details, backup validation and strict storage tests. Each is necessary to exercise the actual approved flow. The original three tasks remain unchanged.
2. **[Human decision]** The user explicitly approved activation on authorized comment Send. App/runtime/panel lifecycle wiring was added under that approval, preserving native work and canceling stale continuations. The earlier activation gate evidence and failed run remain documented in `07-09-EXECUTION.md`.
3. **[Node Repair — DECOMPOSE]** After the executor limit, the workflow decomposed remaining work in memory into activation lifecycle, private transition evidence and the original final gate. Activation repair 1 synchronized native selection after remount; transition repair 1 awaited the actual lost-response interception. All substeps passed; no acceptance case was pruned.
4. **[Rule 2 — Private provenance]** Removed source-read/account-claim trust as proof of private bytes. Exact local capture or durable local intent is required. Missing proof preserves private data and exposes an inaccessible explanation; no signed export architecture was introduced.

Retained failures include the initial malformed native fixture, task 1 coordinate/restart-collector corrections, task 2 repeated receipt metadata and reply-label corrections, the private import fixture's missing read grant, the activation checkpoint, remount selection loss, and the retry synchronization failure. Their precise scopes and subsequent evidence appear in `07-09-EXECUTION.md`; none is described as an earlier pass.

## Threat Flags

| Flag | File | Treatment |
| --- | --- | --- |
| threat_flag: local-private-provenance | src/canvas/comments/storage.ts | Exact account-scoped local evidence, bounded persistence, explicit restore, and forged-claim/quota tests. Current source read access cannot authorize private bytes. |
| threat_flag: explicit-activation-continuation | src/App.tsx | Existing protected endpoint, immutable operation, fresh runtime/reservation, abort on navigation/account change, and native cancellation tests. |

## Remaining Phase Obligations

COMMENT-01 remains open for Plan 07-10 and final phase verification. Native OS composition, actual browser-chrome 200% zoom and assistive-technology judgment remain human acceptance scope. Phase 5 backlogs 999.9–999.12 and Phase 6 native follow-up 999.13 retain their original deferrals. No new implementation stub or skipped required case remains in this plan.

## Self-Check: PASSED

All declared created files exist. The six task commits and checkpoint commit are ancestors of the measured head. Final gates and exact source limitations were checked before state advancement. Unrelated dirty files remain untouched by plan commits.
