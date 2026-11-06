---
phase: 09-voting
plan: "01"
status: complete
subsystem: voting
tags: [voting, sqlite, backup, restore, authenticated-ui]
requires:
  - phase: 08-shared-timer
    provides: Authenticated compact board tools and durable state patterns
provides:
  - Selected native text-shape voting setup with explicit invitations and fixed allowances
  - Migration 14 with recipient-safe read projections and exact start receipts
  - Versioned voting backup validation and actual offline restore compatibility
affects: [09-02, 09-03, 09-05, 09-07]
tech-stack:
  added: []
  patterns: [scope-owned controller, transaction-time authorization, frozen backup schema]
key-files:
  created: [server/boards/voting.ts, server/boards/voting.test.ts, src/header/VotingControls.tsx, tests/voting.spec.ts]
  modified: [server/boards/routes.ts, src/header/Header.tsx, server/storage/backup-validation.ts, server/storage/restore.ts, server/storage/backup.test.ts, server/storage/restore.test.ts]
key-decisions:
  - Commit migration and storage compatibility as one coupled production revision per the approved plan.
  - Retain minimal exact receipts and construct fresh recipient projections on replay.
requirements-completed: []
duration: not measured
completed: 2026-11-06
actuals:
  tokens: 17601
  tasks: 2
  commits: 1
commits: 1
plan_head_before: 046573608bf9623bc328bab2e7be34aea25bd74c
plan_head_after: 4d431c0663d0fddff683f7a4399ee5441b1b6fc7
coverage:
  - id: D1
    description: Authenticated selected-card start and same invitation after refresh
    requirement: VOTE-01
    verification:
      - kind: automated_ui
        ref: tests/voting.spec.ts#@09-01
        status: pass
    human_judgment: false
  - id: D2
    description: Fixed individual allowance with no implicit joining
    requirement: VOTE-02
    verification:
      - kind: integration
        ref: server/boards/voting.test.ts#@09-01
        status: pass
      - kind: automated_ui
        ref: tests/voting.spec.ts#@09-01
        status: pass
    human_judgment: false
  - id: D3
    description: Legacy backup compatibility and actual voting restore with fresh epoch
    verification:
      - kind: integration
        ref: server/storage/backup.test.ts
        status: pass
      - kind: integration
        ref: server/storage/restore.test.ts
        status: pass
    human_judgment: false
---

# Phase 9 Plan 1: Durable selected-card voting Summary

Authenticated writers can start a durable session on a selected native text-bearing shape, explicitly invite writers with fixed allowances, and reopen the same invitation after refresh; migration 14 is backed by compatible versioned backup and offline restore validation.

## Accomplishments

- Added the Voting control to Board tools with actual native selection, unchecked invitations, default five-vote allowance, integer bounds 1–99, explicit Start voting, loading/failure feedback and Viewer observation.
- Added authenticated read, writer roster and start routes with strict allowed keys, exact board/document/epoch/tab/operation binding, transaction-time authority and durable-write checks, unique active session and minimal canonical-digest receipts.
- Kept public lifecycle revision distinct from private participant revision; read projections disclose only the recipient's invitation and public session/card data.
- Added seven durable relations with composite foreign keys, integer checks and card generations. Backup validation independently freezes the exact schema and unique active-session index.
- Preserved supported versions 8–13, normalized absent voting counts to zero and verified a real published backup through offline restore, fresh login and old-epoch rejection.

## Task Commits

Both tasks share the approved compatibility commit boundary:

1. **09-01-01 — authenticated selected-card tracer:** `4d431c0`.
2. **09-01-02 — backup and restored session integrity:** `4d431c0`.

One production commit is measured from the persisted plan ledger. The summary/evidence documentation commit follows separately. The realized diff contains 70,404 characters; `actuals.tokens` is 70,404 / 4, using the plan estimate's scale. Overall elapsed execution time was not captured reliably; measured test durations are recorded below.

## Verification

| Command | Final result | Measured duration |
| --- | --- | --- |
| `npm run test:server -- server/boards/voting.test.ts server/storage/backup.test.ts server/storage/restore.test.ts --maxWorkers=1` | 80 passed; zero failed/skipped | 34.79 seconds |
| `npm run test:browser -- tests/voting.spec.ts --project=prod --workers=1 --grep @09-01` | One authenticated Chromium case passed; zero failed/skipped | 4.7 seconds case; 26.3 seconds full run |
| `npm run typecheck` | Passed | Not separately measured |
| `npm run typecheck:server` | Passed | Not separately measured |
| `git diff --cached --check` | Passed before production commit | Not separately measured |

The browser confirms real native selection, explicit invitation/default allowance, start, same session identity and allowance after refresh, no implicit join, Viewer observation and strict console cleanliness. The final server gate includes six new invalid-state backup cases: scope, allowance, overspending, generation, terminal ballots and receipt privacy. No heavy-load suite was launched. No complete phase matrix, cross-browser voting acceptance, deployment or operator production validation is claimed.

## Test-First and Retained Failures

The browser test existed before production changes and reached an intentional missing-Voting-button assertion. New server/storage tests also preceded their implementation: six targeted RED failures in 2.36 seconds showed absent routes/schema; 66 cases were filtered in that RED run.

Earlier infrastructure startup failures, the initial native reservation console failure, and the first 72/74 compatibility run remain documented in [09-01-EXECUTION.md](09-01-EXECUTION.md) (actual commands, failures, fixes and final evidence). The corrected intermediate suite passed 74/74 before expansion to the final 80/80. No failed run was relabeled as passed.

## Deviations from Plan

**[Rule 3 — Blocking] Synthetic test execution required sandbox permission escalation.** The initial listener could not bind its local port; authorized escalated runs used disposable test services. No operator configuration was changed.

**[Rule 1 — Test fixture] Native text editing introduced a reservation console race.** All first-run voting assertions completed, but strict console checking failed on a native reservation 409. The owned test now seeds native rich text before reopening/selecting the shape, preserving the start/refresh assertions and strict console gate.

**[Rule 1 — Compatibility test maintenance] Updated the rollback probe and offline verification order.** The existing failure probe moved from newly allocated migration 14 to unused 15. Offline restore verification now precedes the fresh authenticated session, as required by that API. These repairs preserve the original assertions' meaning.

The coupled candidate reached its first passing browser tracer after storage compatibility had been implemented. All source changes remained uncommitted until the combined browser, storage and static gates passed; no intermediate incompatible revision was created.

## Scope and Next Plan Readiness

Plan 09-02 owns broader eligible-card classification and explicit joining; subsequent plans own ballots, durable uncertain-action reconciliation, live recipient delivery, deletion/refunds, results and complete responsive/fullscreen UX. This plan delivers the approved start/reopen slice. These planned boundaries are not replaced by mock data or empty successful responses. No goal-blocking stub was found in the implemented slice.

No new security surface outside the plan's route/storage threat model was introduced. Staged privacy review found synthetic test identities, a loopback fixture origin and generic configuration only. No files were deleted. Existing dirty work and earlier backlog deferrals are preserved.

The parent orchestrator owns STATE/ROADMAP updates after this committed summary. Whole-phase VOTE requirements remain pending their later plans and final verification.

## Self-Check: PASSED

All four created implementation/test files exist. Production commit `4d431c0` exists on the current branch, includes exactly the ten planned source/test files, and contains no deletions. The measured pre/post commit interval contains one production commit. Final source and test gates are recorded above.
