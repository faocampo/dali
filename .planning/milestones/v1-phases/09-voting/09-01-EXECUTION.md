# Plan 09-01 execution evidence

Status: completed scoped implementation at `4d431c0`; summary records final gates and limits.

Baseline revision: `0465736`. Existing unrelated working changes are preserved. The executor owns only the ten paths in the approved plan plus this evidence and its eventual summary. STATE and ROADMAP updates belong to the orchestrator.

## Test-first evidence

- Created `tests/voting.spec.ts` (authenticated selected-card tracer) before production changes.
- Initial sandbox run could not bind its local OIDC port (`EPERM`); zero cases executed.
- The first permitted startup found a missing native-model type guard in the new test; zero cases executed. Added the guard.
- Valid RED: `npm run test:browser -- tests/voting.spec.ts --project=prod --workers=1 --grep @09-01` ran one case, which selected a real native text-bearing shape and failed the assertion that the Voting button is visible. Expected visible; actual element absent.
- Created `server/boards/voting.test.ts` (authenticated route/reopen tests), and new backup/restore tests before implementing their production contracts.
- Server RED: `npm run test:server -- server/boards/voting.test.ts server/storage/backup.test.ts server/storage/restore.test.ts --maxWorkers=1 -t @09-01`: six target failures, 66 unrelated cases filtered; 2.36 seconds. Target failures show absent routes and voting schema. Filtered cases do not constitute acceptance evidence.

## Compatibility-coupled checkpoint

Migration 14 creates voting_sessions, voting_board_state, voting_cards, voting_participants, voting_ballots, voting_results, voting_receipts and voting_one_active. The exact SQL is retained in `server/boards/voting.ts` (runtime migration) and independently frozen in `server/storage/backup-validation.ts` (backup contract). No intermediate production commit is permitted.

- First client and server static checks passed.
- First implemented browser tracer reached the voting assertions but failed the strict console gate on one native `/live/reserve` 409 during fixture editing/selection. This remains a failed run. The owned fixture now seeds native text before reopening and selecting the card; the required start/refresh/Viewer assertions and strict console gate are unchanged.
- First complete storage/server gate: 72 passed, two failed, 74 total; 35.41 seconds. The old rollback probe used migration 14, now already occupied; the new restore test attempted offline verification after a fresh login. Adjusted the rollback probe to version 15 and moved offline verification before service startup/login.
- Second complete storage/server gate: 74 passed, zero failed or skipped; 35.62 seconds. Command: `npm run test:server -- server/boards/voting.test.ts server/storage/backup.test.ts server/storage/restore.test.ts --maxWorkers=1`.
- Second `npm run typecheck` and `npm run typecheck:server` passed.
- Final expanded storage/server gate: 80 passed, zero failed or skipped; 34.79 seconds. Includes six corruption cases for scope, allowance, overspending, generation, terminal ballots, and receipt privacy.
- Combined-candidate browser repeat: one passed, zero failed or skipped; 4.7 seconds for the case and 26.3 seconds for the full command. Confirms native selected shape, explicit unchecked invitation, default allowance, no implicit joining, start, same stored session after refresh, Viewer observation and strict console cleanliness.
- Final `npm run typecheck`, `npm run typecheck:server` and staged `git diff --check` passed.
- Compatible production commit: `4d431c0`. Ten planned files; no file deletions. No intermediate backup-incompatible production revision was committed.

## Evidence handling

Raw process output remains outside publishable repository content because test runners include local host paths. This record preserves actual commands, results, failure reasons and counts without private operational details. Tests use synthetic accounts and disposable databases. No ordinary application database or operator configuration was migrated by this executor.

## Remaining gates

Plan-specific automated gates pass. Whole-phase requirements, later UI/ballot plans, final rendered acceptance and existing backlog deferrals remain open. STATE/ROADMAP reconciliation is owned by the parent orchestrator after the summary commit.
