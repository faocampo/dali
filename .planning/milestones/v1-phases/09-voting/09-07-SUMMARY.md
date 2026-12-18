---
phase: 09-voting
plan: "07"
status: complete
subsystem: voting
tags: [terminal-lifecycle, aggregate-results, receipts, backup-restore, confirmations]
requires:
  - phase: 09-06
    provides: Recipient-private live delivery and current-authority checks
provides:
  - Receipt-fenced end and cancel with personal-ballot cleanup
  - Zero-inclusive frozen aggregate results with competition ranks
  - Native confirmations, deliberate fresh drafts and terminal recovery
  - Deterministic terminal races and actual backup/restore evidence
affects: [09-08, 09-09, 09-10, 09-11, 09-12]
tech-stack:
  added: []
  patterns: [frozen-result-membership, confirmation-owned-escape, unchanged-poll-roster-preservation]
key-files:
  created: [server/boards/voting-results.test.ts]
  modified: [server/boards/voting.ts, server/boards/voting-access.test.ts, server/storage/backup-validation.ts, server/storage/backup.test.ts, server/storage/restore.test.ts, src/canvas/account/voting.ts, src/canvas/account/voting.test.ts, src/canvas/voting/storage.ts, src/header/VotingControls.tsx, tests/voting.spec.ts, tests/voting-deletion.spec.ts]
key-decisions:
  - Retain frozen setup rows but reconcile terminal availability only for cards with frozen results, so Undo cannot invent an excluded result.
  - Use the existing immutable journal and actor-bound minimal receipt protocol for end and cancel.
  - Suspend the outer Escape handler while a native confirmation exists, including after submission disables its focused action.
  - Preserve an authorized roster read across identical live polls while allowing newer lifecycle revisions to retire obsolete work.
requirements-completed: []
requirements-addressed: [VOTE-03, VOTE-04]
duration: 20 minutes from first task commit through final source commit; initial context loading was not separately measured
completed: 2026-11-06
actuals:
  tokens: 24545.5
  tasks: 2
  commits: 6
commits: 6
plan_head_before: f6146e7407fb4af9d0019b5baf27916218317c94
plan_head_after: a48da8a0d9df39d9c8fb20c93085db8c7f7c6561
---

# Phase 9 Plan 7: Confirmed terminal voting and durable ranked results Summary

Voting now ends or cancels through explicit native confirmations and durable exact-operation receipts. End freezes zero-inclusive aggregate ranks and deletes personal ballots; cancel deletes ballots without results. Completed results survive refresh and actual backup/restore, retain totals after card deletion, and remain available while writers deliberately prepare a fresh session.

## Accomplishments

- End/cancel recheck current writer authority after admission and serialize the active-session transition with receipt persistence. Any current Owner/Editor can manage the session, independently of invitation. Viewers cannot mutate. Duplicate receipts acknowledge the original operation without repeating cleanup or advancing lifecycle twice.
- End includes available frozen cards with zero votes, orders descending totals with frozen ordinal ties, and assigns competition ranks such as 1, 1, 3. Terminal projections contain no invitation, personal count, allowance, spending or join metadata. Canceled sessions contain no result rows. Minimal stored receipts contain no ballot snapshot.
- Native confirmations initially focus Keep voting, support deliberate dismissal, disable duplicate submission and retain issued-request tracking after dismissal. The final three-engine tracer holds an acknowledged End response, dismisses the submitted dialog and outer panel, then verifies the original response opens results for its actor. Other readers receive results without forced panel opening.
- Ranked rows expose accessible rank, label and vote totals. Deleted completed cards retain rank/total with Deleted card and no locate action or stale title. Authoritative Undo restores current label/locate for retained result cards. Cards excluded before completion stay outside the frozen result set after Undo.
- Writers explicitly open a fresh draft with current selected cards, unchecked invitations and default allowance 5. Back to results retains the completed view until a new Start succeeds. Historical aggregate records and minimal receipts remain retained; only the latest session is projected. Native card movement and a saved comment succeed after completion.
- Deterministic barriers cover both vote/end orders, both end/cancel winners, both delete/end orders, Undo, stale generations and receipt-storage rollback. All ten End/Cancel authority-fault cases execute. Actual restore preserves joined active ballots, completed aggregates, cancellation and zero-result completion after deletion, retains minimal receipts, requires fresh login and rejects old epochs. Earlier backups retain their point-in-time ballots.

## Task Commits

1. Task 09-07-01: `508af57` (terminal RED tests), `f2a8ef0` (terminal implementation and authenticated tracer).
2. Task 09-07-02: `69d4a99` (roster-race RED), `d8d7de3` (verified roster repair), `a48da8a` (nested Escape repair and completed race/storage/browser tests).
3. Historical checkpoint documentation: `ded22c9`.

The measured six-commit interval includes checkpoint documentation and excludes this final summary commit. Actual tokens are realized diff characters divided by four across the recorded base-to-source-completion interval. Twelve source/test files plus the execution record changed in that interval. No tracked files were deleted. Unrelated dirty work was preserved.

## Validation

| Command | Final relevant result |
|---|---|
| `npm run --silent test:server -- server/boards/voting-results.test.ts server/boards/voting-access.test.ts server/storage/backup.test.ts server/storage/restore.test.ts --maxWorkers=1` | 138/138 passed, 45.57 s |
| `npm run --silent test:server -- server/boards/voting.test.ts server/boards/voting-concurrency.test.ts server/boards/voting-deletion.test.ts server/boards/voting-receipts.test.ts server/boards/voting-privacy.test.ts --maxWorkers=1` | 50/50 passed, 11.85 s |
| `npm test -- src/canvas/account/voting.test.ts src/canvas/voting/storage.test.ts` | 21/21 passed after roster repair, 620 ms |
| `npm run test:browser -- tests/voting-deletion.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --max-failures=1` | 9/9 passed, approximately 1.1 min |
| `npm run test:browser -- tests/voting.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --grep @09-07 --max-failures=1` | 3/3 passed after Escape repair, 52.6 s |
| `npm run typecheck` then `npm run typecheck:server` | Both passed before final source commit |
| Owned-file/staged whitespace and privacy review | Passed before source commits |

The server groups contain 188 distinct cases. The browser groups contain 12 cases: three deletion journeys per engine and one terminal journey per engine. Focused reruns are subsets, not additional distinct coverage. Final complete groups have no skipped cases or retries. The 138-case group preceded the later client-only roster and Escape repairs; the client suite and deletion matrix include the roster repair, and the final terminal matrix includes both repairs. No further production edits followed final verification.

## TDD Evidence and Retained Failures

- Terminal tests executed authenticated setup and failed on HTTP 400 instead of the required 200 because end/cancel were unimplemented. Their complete TAP report passed `RED_EVIDENCE_OK` before implementation. An earlier restricted-listener denial was infrastructure evidence only.
- Task 2's race/access/backup expansion passed against Task 1's implemented behavior; these passing cases are test-only expansion, not claimed as RED. Five initial restore failures came from a reused fixture missing its native shape type. Correcting the fixture and fresh-epoch read produced the complete 138-case pass. A client cancellation fixture was updated to the approved terminal DTO without weakening pending-operation assertions.
- The first deletion matrix passed five cases, failed before Start in Firefox with a permanently loading roster, and left three WebKit cases unrun. A deterministic client test proved an identical live poll invalidated an in-flight roster read. Its first TAP report was rejected for multiline expected-array formatting; a scalar assertion rerun against unchanged production code passed `RED_EVIDENCE_OK`. The repair passed 21 client cases and the complete nine-case matrix.
- The held-End tracer then exposed Escape collapsing both the pending confirmation and the outer panel. The executor stopped at its repair limit and committed a checkpoint. The parent repaired overlay ownership and authorized continuation; the final terminal journey passed in all three engines.
- Original Firefox graphics, pagehide and Juggler diagnostics remain preserved. Later passes do not establish every diagnostic's cause. The earlier Plan 09-05 timer console failure remains unestablished and is not claimed repaired here.

[09-07-EXECUTION.md](09-07-EXECUTION.md) (attempt history, checkpoint, authorized continuation and final evidence) retains the public-safe record. Raw reports and browser artifacts containing local paths remain outside publishable content.

## Deviations from Plan

**[Rule 3 — Integration] Extend the existing durable action union.** `src/canvas/voting/storage.ts` needed end/cancel in its action type so terminal commands use the same journal/digest protocol. No new dependency or storage mechanism was introduced.

**[Rule 1 — Correctness] Align backup completeness with frozen result membership.** The prior validator required results for deleted-before-end cards. `server/storage/backup-validation.ts` now requires results for available terminal cards; terminal availability updates are restricted to frozen result members. Real deletion/Undo and actual restore validate the result set without deleting retained setup rows.

**[Rule 3 — Fixtures] Refresh native shape and terminal DTO fixtures.** Existing/new restore fixtures now supply a valid shape type and read with the restored epoch. The pending client fixture uses empty terminal cards/results and the current roster response. Old-epoch rejection and exact-operation assertions remain intact.

**[Rule 1 — Bug] Preserve roster loading across identical live delivery.** The deterministic client regression and browser failure justified a narrow controller guard. New lifecycle revisions retain their existing invalidation behavior. Commits: `69d4a99`, `d8d7de3`.

**[Rule 1 — Bug] Give native confirmations ownership of Escape.** The parent repaired the verified pending-dialog failure by disabling the outer Escape handler while confirmation state exists. The final three-engine tracer includes dismissal during an issued request. Commit: `a48da8a`.

## Remaining Phase Scope

Both plan tasks are complete. No goal-blocking stub or unrun required verification remains. No new network endpoint, schema or security surface beyond the plan's terminal lifecycle threats was introduced. The implementation retains installed dependencies.

VOTE-03/VOTE-04 are addressed within this plan; phase-wide completion still requires later portability/UI work, the complete visual matrix, independent verification and scoped final acceptance. No Phase 09-08 work was performed. The parent owns STATE/ROADMAP/requirement updates. Existing user-approved deferrals remain unchanged.

## Self-Check: PASSED

All thirteen files in the measured interval and this summary exist. All six recorded commits are ancestors of the final source HEAD. Source and test changes are committed, all required verification passed, and unrelated working-tree changes remain outside the plan commits.
