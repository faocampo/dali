---
phase: 09-voting
plan: "08"
status: complete
subsystem: voting-portability
tags: [canvas-transfer, privacy, recovery, receipts, role-boundaries]
requires:
  - phase: 09-07
    provides: Durable active and terminal voting state and backup retention
provides:
  - Canvas-only duplicate, editable archive and recovery transfer evidence
  - Immutable duplicate reader isolated from live transport
  - Role, pending-receipt and restored-epoch transfer coverage
  - Precise public voting and backup-retention guidance
affects: [09-11, 09-12]
tech-stack:
  added: []
  patterns: [captured-document-reader, source-scoped-voting, canvas-transfer-allowlists]
key-files:
  created: [server/boards/voting-portability.test.ts, tests/voting-portability.spec.ts]
  modified: [src/boards/operations.ts, docs/COLLABORATION.md, USER_GUIDE.md]
key-decisions:
  - Keep existing transfer allowlists; the voting boundary already excludes sidecars.
  - Disable live transport on the immutable ordinary-copy snapshot reader.
  - Preserve complete pre-existing untracked guides and retain a narrow voting-only patch without publishing their unrelated baselines.
requirements-completed: []
requirements-addressed: [VOTE-04]
duration: 20 minutes from first recorded validation through task completion; initial context loading excluded
completed: 2026-11-06
actuals:
  tokens: 11096.25
  tasks: 2
  commits: 2
commits: 2
plan_head_before: e301da18dd5fdde8a63c48118af4ed106e697e33
plan_head_after: 85750da0b1afc6fa75be9153eab5b10d8f626e24
---

# Phase 9 Plan 8: Canvas-only voting portability Summary

Duplicate, editable archive import/export and recovery copies preserve editable native canvas content while leaving voting sessions, invitations, ballots, receipts, results and pending voting intentions scoped to the original board. An immutable duplicate reader now disables live transport so a live source board can be copied through its captured documents.

## Accomplishments

- Nineteen authenticated server cases cover active, completed and canceled sources; Owner, Editor and the original-owner/system-Viewer exception; current and restored recovery epochs; Viewer denial; and system-Viewer import denial. Eighteen combinations perform 48 committed transfers through real duplicate, import and recovery-fork endpoints. Each destination has zero rows across all seven voting relations, reads an idle projection and permits a deliberate authorized new session. Source voting rows and native document bytes remain unchanged.
- Restored-epoch server cases invoke the epoch-reset helper, sign in again, reject old-epoch fork requests and then transfer using the fresh epoch without changing the retained voting rows. This checks restored-epoch semantics; full database backup/restore evidence remains the prior plan's actual storage tests.
- Twenty-four browser cases execute eight journeys in each production engine: active voting with a committed but unconfirmed source receipt through duplicate/archive import; completed voting through duplicate/archive import; divergent and unknown recovery forks; Editor, original-owner and Viewer controls; and changed-server-epoch recovery download/import.
- Downloaded archive entries and serialized JSON exclude voting/session/receipt metadata and the source pending operation identifier. An injected unrecognized voting companion is ignored on import. Shared browser storage retains the pending vote only for its original source board, and its confirmed count remains unchanged while the response is unconfirmed.
- Real duplicates/imports preserve native card text, geometry and exact image bytes with fresh native identities. Recovery forks preserve the chosen local geometry, exact local image bytes and visibly captured comments. Destinations expose idle voting and accept native edits; fork edits survive reopening. Source voting and source document bytes remain unchanged. Ordinary copies continue to omit comment threads; recovery companions follow the existing captured-comment contract.
- Public guidance now describes explicit joining, private ballots, optional unspent votes, confirmed/pending action distinction, end/cancel behavior, deletion/Undo recasting, latest-session display, canvas-only transfers and point-in-time backup retention. Both existing guides retain their entire original contents and all local links resolve in the current workspace.

## Task Commits and Documentation Scope

1. `cddea0a` — `fix(09-08): isolate canvas copies from live voting transport` (Task 1, server/browser tracer and narrow production correction).
2. `85750da` — `test(09-08): verify private voting across role and recovery transfers` (Task 2, full role/receipt/epoch/comment/image expansion).

The two public guides were complete, pre-existing untracked files. The parent expressly authorized appending the approved sections while leaving those complete files unstaged. Their voting-only unified patch is retained externally for integration; no publication of those guides or their other linked untracked guides is claimed. This is an authorized documentation preservation boundary, with the exact additions complete and reviewable.

The measured commit count covers the two task commits before this metadata commit. Actual tokens are realized source/test diff characters plus the exact guide-addition patch characters, divided by four; they exclude the unrelated guide baselines and this execution metadata. No tracked files were deleted. Unrelated working changes were preserved.

## Validation

| Command | Result |
| --- | --- |
| `npm run test:server -- server/boards/voting-portability.test.ts --maxWorkers=1` | Final expansion: 19/19 passed, 3.47 s |
| `npm run test:browser -- tests/voting-portability.spec.ts --project=prod --workers=1 --grep @09-08 --max-failures=1` | Task 1 tracer: 4/4 passed, 37.0 s; committed feedback rerun: 4/4 passed, 36.7 s |
| `npm run test:browser -- tests/voting-portability.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --max-failures=1` | Final expansion: 24/24 passed, 3.2 min, no skipped/retried cases |
| `npm run typecheck` then `npm run typecheck:server` | Both passed after the final test edit and before the task commit |
| `git diff --check`, staged privacy review, guide baseline-prefix and local-link checks | Passed |

The final groups contain 43 distinct cases: 19 server and 24 browser. Earlier tracer and focused reruns are subsets, not additional coverage. Server tests remained unchanged after the final server pass. The browser gate includes the exact committed test content and production correction. No production edit followed its successful verification.

## Test-First Evidence and Retained Failures

Existing transfer allowlists passed the initial three server cases before production changes, so no artificial RED or production regression was introduced. The real browser tracer then exposed live-source duplication attempting a live connection through the captured-document-only reader and displaying `Snapshot reader cannot write or fetch outside its captured documents.` The parent authorized the narrow reader correction; the same rendered duplicate journey passed afterward with native content/images and source preservation. This is recorded browser regression evidence; no TAP classifier verdict is claimed.

Earlier failures remain in [09-08-EXECUTION.md](09-08-EXECUTION.md) (attempt history, scope and final evidence): sandbox listener denial; a missing new-test helper brace; a duplicate-navigation fixture assumption; unloaded recovery comments; regeneration of a randomized expected image canary; and an incorrect changed-epoch save-status locator. The last timeout also emitted graphics mailbox/teardown diagnostics, whose independent cause is not established. The final three-engine pass does not erase those earlier observations. The three Task 2 fixture repairs were followed by a complete successful matrix, with no further repair cycle.

## Deviations from Plan

**[Rule 1 — Correctness] Isolate the ordinary duplicate snapshot reader.** The approved browser path exposed a pre-existing live-copy failure in `src/boards/operations.ts` (copy orchestration), outside the initial production file list. The parent extended file ownership after concrete diagnosis. Setting the reader descriptor's live-supported/live-enabled flags false keeps it confined to its captured document fetch adapter. Existing dirty workspace-adapter changes remain untouched. Commit: `cddea0a`.

**[Documentation scope] Preserve untracked guide baselines.** Full-file staging would publish unrelated existing material and other untracked guide references. Under explicit parent instruction, append-only voting changes remain in the working guides with their narrow patch available for integration. All original sections remain intact; this plan makes no broad publication claim.

## Recovery Route Mapping and Remaining Phase Scope

Divergent and unknown local versions are the two currently reachable direct private-fork choices. The dialog also accepts unchanged/restored reasons, but equal known baselines auto-replay before the choice branch; restored means restored editing permission and exposes Restore pending edits. The endpoint matrix additionally creates forks against unchanged authoritative source content. A changed server epoch is fenced separately and uses recovery-download/import, which the final browser matrix exercises in all three engines. It does not claim a new whole-database restore run.

Both plan tasks are complete with no goal-blocking stub or unrun required verification. No new dependency, endpoint, schema or additional security surface was introduced. T-09-22/T-09-23 transfer/privacy and role boundaries are covered by the new server/browser suites; T-09-24 public guidance uses synthetic content and preserves point-in-time retention semantics.

The parent owns STATE/ROADMAP/requirement bookkeeping. VOTE-04 remains a phase-wide requirement: later complete voting-matrix work, visual review, independent verification and scoped acceptance remain open. Earlier Phase 5 and backlog deferrals are unchanged; no Phase 09-09 work was performed.

## Self-Check: PASSED

All created/modified plan files and the execution record exist. Both task commits are ancestors of the recorded final source HEAD. Source/test work is committed, required checks passed, guide additions are retained under the explicit unstaged-documentation instruction, and unrelated working changes remain outside the commits.
