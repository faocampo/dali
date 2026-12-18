---
phase: 09-voting
plan: "03"
status: complete
subsystem: voting
tags: [private-ballots, explicit-join, concurrency, recipient-projection]
requires:
  - phase: 09-02
    provides: Frozen native card selection and explicit invitations
provides:
  - Durable explicit joining and private repeated votes with removal refunds
  - Strict recipient decoder and scoped voting controller
  - Transactional private revision and allowance enforcement with exact receipts
affects: [09-04, 09-05, 09-06, 09-07]
tech-stack:
  added: []
  patterns: [per-account revision, synchronous ballot transaction, allowlisted recipient projection]
key-files:
  created: [src/canvas/account/voting.ts, src/canvas/account/voting.test.ts, server/boards/voting-concurrency.test.ts]
  modified: [server/boards/voting.ts, src/header/VotingControls.tsx, tests/voting.spec.ts, server/boards/voting.test.ts]
key-decisions:
  - Derive spending from positive personal ballot rows inside the same transaction as mutation.
  - Keep public lifecycle revision unchanged by personal join and ballot operations.
  - Disable mutation throughout conflict readback and require fresh deliberate intent afterward.
requirements-completed: []
duration: not separately measured across interrupted execution
completed: 2026-11-06
actuals:
  tokens: 14783.0
  tasks: 2
  commits: 4
commits: 4
plan_head_before: ef0cf7cdf7c4e8fe4c5b5c9208f4faf38b2697b7
plan_head_after: b1f0455d929a2d528b5ad78f4e9d6cc8fc7e0b74
coverage:
  - id: D1
    description: Invited Editor explicitly joins, repeats votes, removes one and resumes after refresh while Owner and Viewer observe
    requirement: VOTE-03
    verification:
      - kind: automated_ui
        ref: tests/voting.spec.ts#@09-03
        status: pass
    human_judgment: false
  - id: D2
    description: Personal allowance and receipt invariants survive concurrent tabs, independent participants and commit-time access changes
    requirement: VOTE-03
    verification:
      - kind: integration
        ref: server/boards/voting-concurrency.test.ts
        status: pass
      - kind: unit
        ref: src/canvas/account/voting.test.ts
        status: pass
    human_judgment: false
---

# Phase 9 Plan 3: Explicit join and private personal ballots Summary

Invited writers explicitly join durable voting sessions, add repeated votes to a card and remove their own votes with atomic allowance refunds. Other recipients receive no personal activity from those participants.

## Accomplishments

- Extracted the controller into its account-owned module, with discriminated loading, ready, pending, uncertain and disconnected states. Account/board/document/epoch and access-generation lifetime checks fence delivery; disposal aborts outstanding work.
- Added exact-key validation for projections, sessions, cards and personal counts, including allowance-sum consistency and duplicate-card rejection. A delivery entry point is ready for the later live-transport plan.
- Added join/add/remove commands with transactional identity, write authority, scope, session, private revision, generation, current native availability and allowance checks. Exact duplicate receipts apply once; altered digests conflict. Receipts contain minimal acknowledgments without personal snapshots.
- Rendered explicit invitation and personal ballot actions in frozen card order, with own confirmed counts, remaining allowance, locate controls, unused-vote guidance and pending mutation disablement.
- Verified preserved prior votes after permission loss, rollback after mutation faults, independent participant revisions and same-account last-vote competition.

## Task Commits

1. Task 09-03-01: `08b76a2` (privacy RED and browser journey), `143afd1` (explicit join and private ballots).
2. Task 09-03-02: `a35a101` (race RED and concurrency cases), `b1f0455` (stale-response fencing and verified conflict recovery).

The measured four-commit range ends at the production revision above and excludes this summary commit. No tracked files were deleted.

## Validation

| Command | Actual result |
|---|---|
| `npm test -- src/canvas/account/voting.test.ts` | 5/5 passed; final focused duration 243 ms |
| `npm run test:server -- server/boards/voting.test.ts server/boards/voting-concurrency.test.ts --maxWorkers=1` | 18/18 passed; final duration 3.79 s |
| `npm run test:browser -- tests/voting.spec.ts --project=prod --workers=1 --grep @09-03` | 1/1 passed; 35.3 s including build; authenticated Owner/Editor/Viewer |
| `npm run test:browser -- tests/voting.spec.ts --project=prod --workers=1` | 4/4 passed; 41.4 s including build; includes prior setup/selection regressions and repeated tracer |
| `npm run typecheck` then `npm run typecheck:server` | Both passed before production commits |
| `git diff --check` and staged privacy review | Passed; synthetic fixtures and organization-neutral source only |

Final validation ran against the working source committed as `b1f0455`; the combined browser run included the final production changes. Eight concurrency cases plus ten existing server cases are distinct; repeated runs are not additional coverage. No tests were skipped or retried in passing runs.

## TDD Evidence and Retained Failures

- Privacy RED executed against the prior controller and failed because forbidden participant metadata was accepted (`connected: true`, expected false). The unchanged TAP report passed `RED_EVIDENCE_OK` before production edits.
- Race RED executed against the extracted controller and failed because a stale access-denied response cleared a newer authorized delivery. Its first object-valued assertion produced TAP rejected by the classifier as malformed. A rerun with the same behavior asserted first through its scalar connected state passed `RED_EVIDENCE_OK`; production correction followed the RED commit.
- The first expanded controller run had a test-cleanup failure because an already-disposed handle was reused after globals were removed. Cleanup now clears the handle; subsequent runs passed.
- The first server run failed all ten cases during fixture startup because the sandbox prohibited the local OIDC listener (`EPERM`). The approved local-listener run passed; no product assertion was weakened.
- A staging whitespace check found an extra EOF blank line and blocked that commit until corrected.
- Raw reporter records contain runner-generated host paths and were moved outside the repository after classifier verification. Public evidence retains command, semantic outcome and classifier result here.

## Deviations from Plan

**[Rule 1 — Bug] Fenced stale access responses and conflict readback.** An older GET denial could erase a newer authorized delivery, and conflict readback needed to disable subsequent mutation. The controller now checks request serial before applying denial and stays disconnected until readback completes. Covered by the two focused controller tests and `b1f0455`.

The parent orchestrator owns STATE and ROADMAP updates for this sequential execution. This executor commits its summary before returning that responsibility.

## Remaining Phase Scope

This plan establishes personal ballot behavior. Card deletion/refund integration, durable uncertain-operation journaling and receipt reconciliation, live delivery wiring, end/cancel/results, full responsive UI coverage, cross-browser matrix and human phase acceptance remain assigned to subsequent approved plans. Unknown requests stay mutation-locked in the current controller and are never automatically resubmitted. Earlier backlog deferrals remain unchanged. No phase-wide requirement completion is claimed.

## Self-Check: PASSED

All seven owned source/test artifacts exist. All four listed commits are ancestors of the recorded production HEAD. Focused source/test changes are committed, with unrelated dirty work preserved. No goal-blocking placeholder or additional threat surface outside the plan register was introduced.
