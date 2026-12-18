---
phase: 09-voting
plan: "02"
status: complete
subsystem: voting
tags: [native-selection, yjs, invitations, setup-validation]
requires:
  - phase: 09-01
    provides: Durable selected-card start, receipts and authenticated voting shell
provides:
  - Exact sticky, supported text-shape and individual-topic classification
  - Scope-owned explicit selection drafts with removal, merging and label disclosure
  - Offline writer roster, explicit invitations and fixed 1–99 allowances
  - Transactional stale-row feedback and acknowledged competing-session transition
affects: [09-03, 09-04, 09-06, 09-09]
tech-stack:
  added: []
  patterns: [shared pure native classifier, explicit stale-row review, transport-bounded setup]
key-files:
  created: [server/boards/voting-eligibility.ts, src/canvas/voting/anchors.ts, src/canvas/voting/eligibility.test.ts]
  modified: [server/boards/voting.ts, src/header/VotingControls.tsx, tests/voting.spec.ts, server/boards/voting.test.ts]
key-decisions:
  - Preserve native selection order, including its separate surface and block selections.
  - Use the existing 16 KiB transport limit without an additional participant admission count.
  - Keep native classification pure and shared between browser selection and committed-document validation.
requirements-completed: []
duration: not separately measured
completed: 2026-11-06
actuals:
  tokens: 14970.25
  tasks: 2
  commits: 4
commits: 4
plan_head_before: b274c43794f27054248888a7d9ce1f885ce361dc
plan_head_after: 1c0fb2056493986200f6fcb69edef7e2fde43b1f
coverage:
  - id: D1
    description: Explicit mixed native selection starts in frozen native order and survives panel closure
    requirement: VOTE-01
    verification:
      - kind: automated_ui
        ref: tests/voting.spec.ts#@09-02 mixed native selection
        status: pass
      - kind: unit
        ref: src/canvas/voting/eligibility.test.ts
        status: pass
    human_judgment: false
  - id: D2
    description: Offline admitted writer invitation, bounded allowances and stale authority validation
    requirement: VOTE-02
    verification:
      - kind: integration
        ref: server/boards/voting.test.ts
        status: pass
      - kind: automated_ui
        ref: tests/voting.spec.ts#@09-02 offline roster
        status: pass
    human_judgment: false
---

# Phase 9 Plan 2: Native voting selection and participant setup Summary

Voting setup now captures exact native sticky, text-shape and individual-topic IDs, retains explicit drafts across panel closure, and validates current writer invitations and fixed per-person allowances against committed state.

## Accomplishments

- Shared pure Yjs classification reads native surface values, exact note blocks and rich-text children, validates supported shape types, finite geometry and topic hierarchy, rejects reserved/malformed identities, and bounds plain labels. Frozen cards retain identity after text erasure or local collapse; fresh clones remain outside the session.
- The setup draft supports ordered duplicate-free Add selected cards, row removal, kind fallbacks, locate actions, accessible full-label disclosure, excluded-container copy, and board/account lifetime reset.
- The roster includes admitted offline effective writers and exposes only member ID/display label. Invitations begin unchecked, default to five, preserve attempted invalid values, associate errors with fields, and retain selections through filtering. Missing metadata disables invitation; review focuses the first invalid allowance.
- Start rechecks cards and participants after the commit barrier, returns affected row IDs, preserves stale rows for explicit review, and creates fresh intent after correction. A competing start loads the acknowledged session. Oversized requests report 413 using the unchanged transport limit.

## Task Commits

1. Task 09-02-01 RED: `9ed9503` — native eligibility and stale setup failures.
2. Task 09-02-01 GREEN: `69ed207` — exact native classifier and retained drafts.
3. Task 09-02-02 RED: `86f7f18` — native parity, roster metadata and allowance boundaries.
4. Task 09-02-02 GREEN: `1c0fb20` — complete roster, stale review, transport feedback and scope checks.

The persisted ledger measures four commits before this metadata commit. The realized seven-file source/test diff contains 59,881 characters, giving 14,970.25 estimated tokens on the plan's chars/4 scale. Overall elapsed time was not separately instrumented.

## Verification

| Gate | Result |
| --- | --- |
| Native parity and setup controller unit slice | 7 passed in 410 ms on final commit |
| Authenticated voting server slice | 10 passed in 2.08 seconds on final commit |
| Authenticated Chromium voting suite | 3 passed in 32.5 seconds on the exact final source |
| Client and server TypeScript checks | Passed |
| Staged whitespace and repository privacy review | Passed |

All final executed cases passed with zero skips and retries. The browser includes both new setup cases and the existing durable invitation/refresh/Viewer regression. The committed tracer also passed its required separate repeat before roster expansion. See [09-02-EXECUTION.md](09-02-EXECUTION.md) (exact commands, scope, earlier failures and documentation sources).

## Deviations from Plan

### Auto-fixed issues

**1. [Rule 2 — missing required error response] Voting body-limit failures were reported as 500.**
- Found during Task 09-02-02 transport validation.
- The shared application error handler rewrites parser errors. Added a voting-route-only handler for `FST_ERR_CTP_BODY_TOO_LARGE`, retaining the inherited 16 KiB request bound.
- File: `server/boards/voting.ts` (voting route validation).
- Commit: `1c0fb20`.

**2. [Rule 3 — fixture correctness] Mixed native setup required native object creation and native selection order.**
- Replaced injected map/note records with native creation controls after document conflicts.
- Scoped the visible-label assertion to the voting panel and derived expected frozen order from native selected IDs. Required three-card, exact-ID, exclusion, privacy and console assertions remain intact.
- File: `tests/voting.spec.ts` (authenticated voting integration coverage).
- Commit: `69ed207`.

## Test-First Evidence

Both tasks have executed behavioral RED evidence. Geometry rejection and unresolved-roster metadata failures were machine-validated as `RED_EVIDENCE_OK`. The browser independently failed at the intended three-card assertion before implementation. The nested TAP parser rejection, infrastructure failure, fixture conflicts and subsequent assertion repairs are retained in the execution evidence. No test discovery, fixture failure or malformed report was accepted as behavioral RED.

## Known Stubs

None within this plan's setup goal. Later joining, ballot operations, recovery protocols, overlays and full responsive presentation remain assigned to subsequent approved plans.

## Next Phase Readiness

Plan 09-03 may build explicit joining and private ballots on these validated setup identities. Whole-phase VOTE requirements remain open; this plan does not claim the complete 50-state matrix, cross-browser voting, Impeccable visual output or human acceptance. Earlier phase deferrals are preserved. STATE and ROADMAP reconciliation is owned by the parent orchestrator after this summary commit.

## Self-Check: PASSED

All seven owned files exist; all four recorded commits are ancestors of the final production revision. The source/test working diff for those files is clean. No tracked-file deletions occurred. Unrelated working changes remain preserved.
