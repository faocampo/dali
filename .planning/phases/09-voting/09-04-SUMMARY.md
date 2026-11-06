---
phase: 09-voting
plan: "04"
status: complete
subsystem: voting
tags: [native-deletion, atomic-refunds, undo, generation-fencing]
requires:
  - phase: 09-03
    provides: Private participant ballots and explicit joining
provides:
  - Atomic native document deletion and personal ballot refunds
  - Exact-ID Undo eligibility with fresh generations and zero restored ballots
  - Provisional availability guards and authoritative personal feedback
affects: [09-05, 09-06, 09-07, 09-10]
tech-stack:
  added: []
  patterns: [shared-document-transaction, native-identity-diff, recipient-only-refund-feedback]
key-files:
  created: [server/boards/voting-deletion.test.ts, tests/voting-deletion.spec.ts]
  modified: [server/boards/documents.ts, server/boards/voting.ts, server/boards/voting-eligibility.ts, src/canvas/account/voting.ts, src/canvas/voting/anchors.ts, src/header/VotingControls.tsx]
key-decisions:
  - Compare frozen native identities while decoded documents remain alive and mutate voting inside the document transaction after admission.
  - Local native absence suppresses interaction while confirmed counts remain authoritative until readback.
  - Refund announcements derive exclusively from the recipient's prior and current ballot projections.
requirements-completed: []
duration: not separately measured across checkpoint continuation
completed: 2026-11-06
actuals:
  tokens: 14334.5
  tasks: 2
  commits: 4
commits: 4
plan_head_before: 7645933c770bb2dfdd6110caf4281ecc7dc3003d
plan_head_after: 921c5811b9451f97858168d520494944010c1f69
coverage:
  - id: D1
    description: Committed native deletion refunds only affected personal ballots in the same transaction
    requirement: VOTE-03
    verification:
      - kind: integration
        ref: server/boards/voting-deletion.test.ts
        status: pass
      - kind: automated_ui
        ref: tests/voting-deletion.spec.ts
        status: pass
    human_judgment: false
  - id: D2
    description: Real native history restores eligibility with fresh generations and deliberate recasting
    requirement: VOTE-04
    verification:
      - kind: integration
        ref: server/boards/voting-deletion.test.ts
        status: pass
      - kind: automated_ui
        ref: tests/voting-deletion.spec.ts
        status: pass
    human_judgment: false
---

# Phase 9 Plan 4: Atomic native deletion refunds and Undo eligibility Summary

Committed native card deletion now removes its ballots and restores each affected participant's allowance in the same SQL transaction. Native Undo restores the exact card identity with a new generation and zero ballots; casting again requires a fresh deliberate action.

## Accomplishments

- Computed native existence before decoded documents are destroyed. Frozen sticky notes and shapes, including mind-map topics, survive movement, text erasure and local visibility changes. New duplicate IDs remain outside the frozen session.
- Integrated availability, generation, public revision, ballot removal and affected private revisions into the native document transaction. Live and non-live paths preserve authorization, reservation/history admission, exact receipt early returns and rollback behavior. Root-document metadata writes leave content-card voting unchanged.
- Preserved the active session when all cards are deleted. Old generation requests remain rejected after exact-ID Undo, including with otherwise-current revisions; access and epoch checks continue to fence restored-card actions.
- Added local native availability checks to the controller and UI. Provisional absence shows Checking card availability, disables unsafe card actions and preserves confirmed counts. Document updates and acknowledged saves trigger readback while the panel is open.
- Added recipient-only singular, plural and zero-refund feedback, authoritative Deleted card rows, and restored eligibility guidance. Authoritatively deleted cards expose no active ballot controls.
- Verified actual toolbar Undo and Redo in all production browser engines, plus a real rejected native write followed by fresh authenticated authoritative readback. Failed local document persistence retains its existing recovery behavior; the test establishes unchanged server state and truthful confirmed counts, rather than claiming automatic abandonment of the local draft.

## Task Commits

1. Task 09-04-01: `e03e3a1` (deletion RED), `cd5a3c0` (atomic refunds and native tracer).
2. Task 09-04-02: `32fef99` (history and feedback RED), `921c581` (native availability guards and verified feedback).

The measured four-commit range excludes this documentation commit. Actual token cost uses character count divided by four over the realized eight-file diff. No tracked files were deleted.

## Validation

| Command | Actual result |
|---|---|
| `npm run test:server -- server/boards/voting-deletion.test.ts --maxWorkers=1` | Final 19/19 passed, 3.01 s; includes final access/epoch checks after restoration |
| `npm run test:server -- server/boards/voting-deletion.test.ts server/boards/voting.test.ts server/boards/voting-concurrency.test.ts --maxWorkers=1` | 37/37 passed, 5.86 s; final added scope assertions subsequently passed in the focused run |
| `npm test -- src/canvas/account/voting.test.ts` | 5/5 passed, 210 ms |
| `npm run test:browser -- tests/voting-deletion.spec.ts --project=prod --workers=1` | Parent's corrected Task 1 native tracer 1/1 passed, 24.1 s including startup |
| `npm run test:browser -- tests/voting-deletion.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1` | Final 6/6 passed, 49.9 s; two journeys per engine, zero skips/retries |
| `npm run typecheck` then `npm run typecheck:server` | Both passed before production commits |
| `git diff --check` and staged public-content review | Passed |

The 19 focused cases are a subset of the 37 server cases. Repeated passes are not additional distinct coverage. The six final browser cases cover two journeys: held native deletion with provisional/confirmed feedback and real Undo/recast/Redo; and SQL-rejected native deletion with authoritative readback. Strict console/page checks remain active. The injected-failure fixture allows only matching status-500 resource messages at the exact failed document URL, bounded by observed failed responses.

## TDD Evidence and Retained Failures

- Task 1 RED: after an actual committed deletion, remaining allowance was 1 instead of 2. The focused unchanged TAP report passed `RED_EVIDENCE_OK`; the assertion verified the intended missing refund behavior.
- Initial server startup failed because the sandbox denied the synthetic OIDC listener. The authorized local-listener rerun reached the assertions. This startup failure was not used as RED evidence.
- Task 1 browser attempts initially hit shape text: deletion did not execute, waiting for selection release timed out, and Escape cleared selection. Bounded DOM inspection proved the selected identity, active text editing and native text hit target. The parent corrected selection to clear canvas then click the shape edge, retaining explicit selected-ID and non-editing assertions. Native deletion and the original refund assertion passed. The executor's bounded-repair checkpoint was resolved without a product decision or scope change.
- Task 2 RED: a real refunded projection produced no personal feedback. The focused unchanged TAP report passed `RED_EVIDENCE_OK` before production edits.
- The first expanded history run passed 12/15: the fixture wrapped native Undo inside an ordinary outer transaction, changing the history origin and clearing Redo. Calling Undo/Redo with their native transaction origins fixed the three failures. Production behavior required no workaround.
- A trailing blank line blocked the first RED staging attempt until corrected.
- Runner reports contain host paths and remain outside publishable content. [09-04-EXECUTION.md](09-04-EXECUTION.md) (retained attempts, checkpoint and final evidence) preserves the public-safe record.

## Deviations from Plan

**[Rule 3 — Blocking fixture issue] Corrected native browser selection and history transaction origins.** Both fixes preserved the original behavior assertions and used actual native controls or native history transactions. The parent resolved the bounded Task 1 checkpoint; Task 2 then completed within its own execution cycle.

No new dependency, endpoint, schema or trust boundary was introduced. Source changes remain within the eight approved files. The parent orchestrator owns STATE and ROADMAP updates for this sequential checkout.

## Remaining Phase Scope

This plan does not close VOTE-03/VOTE-04 or Phase 9 as a whole. Durable uncertain intent, recipient-private live transport, end/cancel/results management, final responsive matrix, visual audit and human acceptance remain assigned to subsequent plans. The no-cards state preserves an active session and explains the upcoming end/cancel workflow; those management actions remain owned by Plan 09-07. Earlier approved deferrals remain unchanged. No goal-blocking stub was introduced in this plan.

Yjs history fixture semantics were checked against [Yjs UndoManager documentation](https://github.com/yjs/docs/blob/main/api/undo-manager.md) (tracked transactions, native Undo/Redo and capture boundaries) through Context7.

## Self-Check: PASSED

All eight owned source/test files exist. All four task commits are ancestors of recorded production HEAD. Owned source/test changes are committed; unrelated dirty work is preserved. No additional threat surface outside the approved register was introduced.
