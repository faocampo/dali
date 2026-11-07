---
phase: "09"
slug: voting
status: awaiting_human_review
nyquist_compliant: false
wave_0_complete: true
created: "2026-11-06"
---

# Phase 9 — Validation Strategy

Executable plan map prepared after approval of D-13/D-14. The implementation fixtures and test families now exist and have executed. Current-candidate results, preserved failures and source fingerprints are recorded in [09-EXECUTION.md](09-EXECUTION.md) (verification evidence and owning-plan repairs). The strict UI matrix passed 54 cases and 150 state/project obligations. The corrected full voting suite passed 78/78; the historical 77/78 WebKit timer-console failure is preserved with unknown cause. Rendered review is complete; independent rereview and human native acceptance are separate gates. Nyquist certification is not claimed here.

## Test Infrastructure

Existing Vitest client/server suites and Playwright production browser projects. See [09-RESEARCH.md](09-RESEARCH.md) (verified scripts, proposed test paths and validation architecture).

- Quick client slice after creation: `npm test -- src/canvas/voting/eligibility.test.ts src/canvas/account/voting.test.ts`
- Quick server slice after creation: `npm run test:server -- server/boards/voting.test.ts --maxWorkers=1`
- Full gates: `npm test`, `npm run test:server -- --maxWorkers=1`, `npm run typecheck`, `npm run typecheck:server`, production build and browser matrix.
- Browser matrix after creation: `npm run test:browser -- tests/voting.spec.ts tests/voting-recovery.spec.ts tests/voting-ui.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1`
- Measured focused feedback: ownership controller 1.10 seconds, native-binding/controller 1.08 seconds, presentation/live/reconnect 1.12 seconds, presentation server contract/registry 1.15 seconds. Current full client 16.07 seconds and full server 212.36 seconds. Expensive suites remain serialized.

## Sampling Rate

Every task receives a focused automated check and relevant static checks; every wave runs its integrated behavior tests. Final verification requires the complete phase matrix and regression suites. No watch-mode commands.

## Requirement Verification Map

| Requirement | Automated behavior | Planned test family | Status |
|---|---|---|---|
| VOTE-01 | Eligible objects, explicit invitations/join, one active session, role enforcement | eligibility, server setup/join, authenticated browser | Current automated evidence passed; human acceptance pending |
| VOTE-02 | Default 5; 1–99 integer bounds; frozen individual allowances | input, server setup, UI validation | Current automated evidence passed; phase acceptance pending |
| VOTE-03 | Private votes, multi-votes/removals, concurrency, exact receipts, delete/refund/undo races | server races, controller, recovery browser | Current automated evidence passed; historical runtime failure preserved |
| VOTE-04 | End/cancel, aggregate privacy, tied ranks, deleted results, refresh/restart | results, storage, browser | Current automated evidence passed; phase acceptance pending |
| All | Permission/epoch changes, backup/restore, transfer policy, all E1–E8/50 UI states | security/storage, responsive browser | Strict UI matrix 150/150; human native acceptance pending |

## Executable Task Verification Map

Storage rules are approved in D-13/D-14. Twelve plans define 24 tasks across 11 waves; task creation and checks are ordered together. The original commands are retained below; statuses report current full-suite superset coverage without claiming every historical targeted invocation was repeated. Owning-plan summaries record earlier execution; [09-EXECUTION.md](09-EXECUTION.md) (current gate results and retained failures) identifies which results remain applicable after integration repairs. Final superset coverage does not imply every historical targeted command was rerun separately.

| Task | Wave | Requirements | Automated commands (run sequentially) | Threat refs | Status |
|---|---|---|---|---|---|
| 09-01-01 | 1 | VOTE-01, VOTE-02 | `npm run test:browser -- tests/voting.spec.ts --project=prod --workers=1 --grep @09-01`<br>`npm run typecheck`<br>`npm run typecheck:server` | T-09-01–03 | Passed in current full-suite superset |
| 09-01-02 | 1 | VOTE-01, VOTE-02 | `npm run test:server -- server/boards/voting.test.ts server/storage/backup.test.ts server/storage/restore.test.ts --maxWorkers=1` | T-09-01–03 | Passed in current full-suite superset |
| 09-02-01 | 2 | VOTE-01, VOTE-02 | `npm run test:browser -- tests/voting.spec.ts --project=prod --workers=1 --grep @09-02` | T-09-04–06 | Passed in current full-suite superset |
| 09-02-02 | 2 | VOTE-01, VOTE-02 | `npm test -- src/canvas/voting/eligibility.test.ts`<br>`npm run test:server -- server/boards/voting.test.ts --maxWorkers=1`<br>`npm run test:browser -- tests/voting.spec.ts --project=prod --workers=1 --grep @09-02` | T-09-04–06 | Passed in current full-suite superset |
| 09-03-01 | 3 | VOTE-01, VOTE-02, VOTE-03 | `npm test -- src/canvas/account/voting.test.ts`<br>`npm run test:browser -- tests/voting.spec.ts --project=prod --workers=1 --grep @09-03` | T-09-07–09 | Passed in current full-suite superset; prior WebKit failure preserved |
| 09-03-02 | 3 | VOTE-01, VOTE-02, VOTE-03 | `npm run test:server -- server/boards/voting.test.ts server/boards/voting-concurrency.test.ts --maxWorkers=1`<br>`npm test -- src/canvas/account/voting.test.ts` | T-09-07–09 | Passed in current full-suite superset |
| 09-04-01 | 4 | VOTE-03, VOTE-04 | `npm run test:server -- server/boards/voting-deletion.test.ts --maxWorkers=1`<br>`npm run test:browser -- tests/voting-deletion.spec.ts --project=prod --workers=1 --grep @09-04` | T-09-10–12 | Passed in current full-suite superset |
| 09-04-02 | 4 | VOTE-03, VOTE-04 | `npm run test:server -- server/boards/voting-deletion.test.ts --maxWorkers=1`<br>`npm run test:browser -- tests/voting-deletion.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1` | T-09-10–12 | Passed in current full-suite superset |
| 09-05-01 | 5 | VOTE-03, VOTE-04 | `npm run test:server -- server/boards/voting-receipts.test.ts --maxWorkers=1`<br>`npm run test:browser -- tests/voting-recovery.spec.ts --project=prod --workers=1 --grep @09-05` | T-09-13–15 | Passed in current full-suite superset |
| 09-05-02 | 5 | VOTE-03, VOTE-04 | `npm test -- src/canvas/voting/storage.test.ts src/canvas/account/voting.test.ts`<br>`npm run test:browser -- tests/voting-recovery.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1` | T-09-13–15 | Passed in current full-suite superset |
| 09-06-01 | 6 | VOTE-01, VOTE-03, VOTE-04 | `npm run test:server -- server/boards/voting-privacy.test.ts --maxWorkers=1`<br>`npm run test:browser -- tests/voting.spec.ts --project=prod --workers=1 --grep @09-06` | T-09-16–18 | Passed in current full-suite superset |
| 09-06-02 | 6 | VOTE-01, VOTE-03, VOTE-04 | `npm run test:server -- server/boards/voting-access.test.ts server/boards/voting-privacy.test.ts --maxWorkers=1`<br>`npm run test:browser -- tests/voting-access.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1` | T-09-16–18 | Passed in current full-suite superset |
| 09-07-01 | 7 | VOTE-04, VOTE-03 | `npm run test:server -- server/boards/voting-results.test.ts --maxWorkers=1`<br>`npm run test:browser -- tests/voting.spec.ts --project=prod --workers=1 --grep @09-07` | T-09-19–21 | Passed in current full-suite superset |
| 09-07-02 | 7 | VOTE-04, VOTE-03 | `npm run test:server -- server/boards/voting-results.test.ts server/boards/voting-access.test.ts server/storage/backup.test.ts server/storage/restore.test.ts --maxWorkers=1`<br>`npm run test:browser -- tests/voting-deletion.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1` | T-09-19–21 | Passed in current full-suite superset |
| 09-08-01 | 8 | VOTE-04 | `npm run test:server -- server/boards/voting-portability.test.ts --maxWorkers=1`<br>`npm run test:browser -- tests/voting-portability.spec.ts --project=prod --workers=1 --grep @09-08` | T-09-22–24 | Passed in current full-suite superset |
| 09-08-02 | 8 | VOTE-04 | `npm run test:server -- server/boards/voting-portability.test.ts --maxWorkers=1`<br>`npm run test:browser -- tests/voting-portability.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1`<br>`git diff --check` | T-09-22–24 | Passed in current full-suite superset |
| 09-09-01 | 8 | VOTE-01, VOTE-02, VOTE-03, VOTE-04 | `npm run test:browser -- tests/voting-ui.spec.ts --project=prod --workers=1 --grep @09-09`<br>`npm run typecheck` | T-09-25–27 | Passed in current full-suite superset |
| 09-09-02 | 8 | VOTE-01, VOTE-02, VOTE-03, VOTE-04 | `npm run test:browser -- tests/voting-ui.spec.ts tests/timer-ui.spec.ts --project=prod --workers=1 --grep @09-09`<br>`npm run typecheck` | T-09-25–27 | Passed in current full-suite superset |
| 09-10-01 | 9 | VOTE-01, VOTE-03, VOTE-04 | `npm run test:browser -- tests/voting-ui.spec.ts --project=prod --workers=1 --grep @09-10`<br>`npm run typecheck` | T-09-28–30 | Passed in current full-suite superset |
| 09-10-02 | 9 | VOTE-01, VOTE-03, VOTE-04 | `npm run test:browser -- tests/voting-ui.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --reporter=./tests/voting-ui-matrix-reporter.ts` | T-09-28–30 | Passed in current full-suite superset |
| 09-11-01 | 10 | VOTE-01, VOTE-02, VOTE-03, VOTE-04 | `npm test`<br>`npm run test:server -- --maxWorkers=1`<br>`npm run typecheck`<br>`npm run typecheck:server`<br>`npm run build`<br>`npm run test:browser -- tests/voting.spec.ts tests/voting-deletion.spec.ts tests/voting-recovery.spec.ts tests/voting-access.spec.ts tests/voting-portability.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1`<br>`npm run test:browser -- tests/voting-ui.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --reporter=./tests/voting-ui-matrix-reporter.ts`<br>`npm run test:browser -- tests/timer-ui.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1` | T-09-31–32 | Passed: all current required automated gates |
| 09-11-02 | 10 | VOTE-01, VOTE-02, VOTE-03, VOTE-04 | `npm run test:browser -- tests/voting-ui.spec.ts --project=prod --workers=1`<br>`git diff --check` | T-09-31–32 | Rendered audit/export refreshed; three P2 findings corrected; independent rereview pending |
| 09-12-01 | 11 | VOTE-01, VOTE-02, VOTE-03, VOTE-04 | `npm run test:browser -- tests/voting.spec.ts --project=prod --workers=1 --grep @09-07` | T-09-33–33 | Pending explicit human acceptance plan |
| 09-12-02 | 11 | VOTE-01, VOTE-02, VOTE-03, VOTE-04 | `git diff --check` | T-09-33–33 | Pending explicit human acceptance plan |

Each command's precise failure conditions live immediately after it in the owning plan. The acceptance checkpoint additionally requires an explicit user verdict; its whitespace check only validates the record. Browser integration and final full gates can exceed 60 seconds; measure actual durations during execution. Quick unit/server slices target 30 seconds, with expensive tests serialized across concurrent plans.

See [COVERAGE.md](COVERAGE.md) (four-source audit, dependency/file ownership and 50-state matrix) for every D-01–D-14 and research obligation. UI reporter coverage is exactly 50 state pairs across three production projects, with missing/failed/skipped/retried cases blocking success.

## Wave 0 Requirements

- [x] Create voting fixtures and test files before their dependent verification tasks.
- [x] Map each planned task to an automated command and threat reference where applicable.
- [x] Exercise real document commits for deletion/refund and undo eligibility.
- [x] Compare actor-specific payloads, receipts and DOM for private ballot leakage.
- [x] Use controlled barriers for unknown-request, vote/end/delete and access-loss races.
- [x] Preserve actual failed evidence and distinguish new tests from historical passes.

## Manual-Only Verifications

Native browser zoom, physical input, assistive interaction and final visual acceptance require accurately scoped human evidence where automation cannot establish them. Prepare concrete review steps after rendered implementation. Include Impeccable visual UX audit and an exported visual artifact before closure.

## Validation Sign-Off

- [x] All tasks have automated verification or Wave 0 dependencies.
- [x] No three consecutive tasks lack automated verification.
- [x] Missing test references are created before use.
- [x] Quick feedback runtime measured.
- [x] Full automated matrix passes.
- [x] Human-only scope recorded accurately.

**Approval:** planned strategy; product/UI approval is recorded separately in [09-UI-SPEC.md](09-UI-SPEC.md) (approved voting surfaces and states). The current full automated gate passes. Rendered review verifies all three P2 corrections and retains historical failed evidence. Final rendered/native acceptance remains pending; D-13/D-14 storage approval is settled.
