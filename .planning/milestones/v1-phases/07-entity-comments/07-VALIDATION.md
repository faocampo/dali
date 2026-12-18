---
phase: "07"
slug: "entity-comments"
status: complete_with_accepted_exception
nyquist_compliant: false
wave_0_complete: false
created: "2026-10-23"
---

# Phase 7 — Validation Strategy

## Test Infrastructure

| Property | Value |
|---|---|
| Framework | Existing Vitest and Playwright production browser projects |
| Config | vite.config.ts, vitest.server.config.ts, playwright.config.ts |
| Quick command | `npm run test -- src/canvas/selection-summary.test.ts src/canvas/account/outbox.test.ts src/canvas/recovery-archive.test.ts` |
| 07-10 reporter iteration | `node --experimental-strip-types tests/comments-ui-matrix-reporter.ts --self-test` — owned by 07-10-01; synthetic reporter checks only; target under 30s, unmeasured |
| 07-10 browser wiring smoke | `npm exec playwright test -- tests/comments-ui.spec.ts --project=prod --workers=1 --grep @07-10-smoke --reporter=line` — owned by 07-10-01; startup/execution timing measured separately |
| Full unit/server commands | `npm run test` and `npm run test:server -- --maxWorkers=1` |
| Static checks | `npm run typecheck` and `npm run typecheck:server` |
| Runtime | Baseline client subset measured 4.86s; new Phase 7 runtime unmeasured |

## Sampling Rate

- Every task: affected focused tests plus both static checks before commit.
- Every wave: mapped regression checks; backend/recovery waves include full client and serialized server suites.
- Before final verification: production build, full client/server suites, mapped Phase 7 Chromium/Firefox/WebKit suites, affected existing collaboration/recovery/follow regressions, and changed-UI review.
- Target pure-unit feedback under 30 seconds; browser startup and broader checks measured separately. No timing pass until observed.
- During 07-10-01 iteration, use the reporter self-test after catalog/reporter changes and the tagged smoke after browser fixture/annotation changes. Both are feedback checks only. Preserve the full client/server, build, three-project browser matrix and regression commands as final-candidate acceptance, with separately measured latency. Synthetic reporter fixtures never populate the runtime 54-row evidence report.

## Per-Task Verification Map

All concrete task IDs are mapped below. Every executable verify in its PLAN.md has an immediately following fails_when. Required new test files are created inside their owning task before the first execution; no missing file or zero selected test may pass. Planning is complete; execution evidence remains pending.

| Coverage group | Requirement | Secure behavior | Test type | Automated command | File exists | Status |
|---|---|---|---|---|---|---|
| Anchors/lifecycle | COMMENT-01 | Stable authorized entity identity | unit | `npm run test -- src/canvas/comments/anchors.test.ts` | Wave 0 | pending |
| Durable messages | COMMENT-01 | Current role/author checks, unique thread, versioned mutations | server | `npm run test:server -- server/boards/comments.test.ts --maxWorkers=1` | Wave 0 | pending |
| Receipts | COMMENT-01 | No duplicate publication or stale authority | server | `npm run test:server -- server/boards/comment-receipts.test.ts --maxWorkers=1` | Wave 0 | pending |
| Drafts/controller | COMMENT-01 | Account isolation, explicit send, truthful local persistence | unit | `npm run test -- src/canvas/comments/storage.test.ts src/canvas/comments/controller.test.ts` | Wave 0 | pending |
| Recovery | COMMENT-01 | Remapped anchors, trustworthy author identity, bounded archive | server | `npm run test:server -- server/boards/comment-recovery.test.ts --maxWorkers=1` | Wave 0 | pending |
| Native user flow | COMMENT-01 | Current permissions across real actions | browser | `npm run test:browser -- tests/comments.spec.ts --project=prod --workers=1` | Wave 0 | pending |
| Recovery user flow | COMMENT-01 | Restart, revoke/account change, uncertain receipts | browser | `npm run test:browser -- tests/comments-recovery.spec.ts --project=prod --workers=1` | Wave 0 | pending |
| UI state matrix | COMMENT-01 | 54 explicit criteria, keyboard/focus, truthful state | browser | `npm run test:browser -- tests/comments-ui.spec.ts --project=prod --workers=1` | Wave 0 | pending |

### Concrete task map

| Task | Wave | Requirement | Check type | First automated gate | Threat refs | Test readiness | Status |
|---|---|---|---|---|---|---|---|
+| 07-01-01 | 1 | COMMENT-01 | checkpoint + automation | `git diff --check` | T-07-01, T-07-02, T-07-03 | existing command | pending |
| 07-01-02 | 1 | COMMENT-01 | focused behavior | `npm exec playwright test -- tests/comments.spec.ts --project=prod --workers=1 --grep @07-01-02` | T-07-01, T-07-02, T-07-03 | create/extend within task before verify | pending |
| 07-02-01 | 2 | COMMENT-01 | focused behavior | `npm run test:server -- server/storage/backup.test.ts --maxWorkers=1` | T-07-04, T-07-05 | create/extend within task before verify | pending |
| 07-02-02 | 2 | COMMENT-01 | focused behavior | `npm run test:server -- server/storage/restore.test.ts server/storage/backup.test.ts --maxWorkers=1` | T-07-04, T-07-05 | create/extend within task before verify | pending |
| 07-03-01 | 2 | COMMENT-01 | focused behavior | `npm run test -- src/canvas/comments/storage.test.ts` | T-07-06, T-07-07, T-07-08 | create/extend within task before verify | pending |
| 07-03-02 | 2 | COMMENT-01 | focused behavior | `npm run test:server -- server/boards/comment-receipts.test.ts --maxWorkers=1` | T-07-06, T-07-07, T-07-08 | create/extend within task before verify | pending |
| 07-03-03 | 2 | COMMENT-01 | focused behavior | `npm run test -- src/canvas/comments/storage.test.ts src/canvas/comments/controller.test.ts` | T-07-06, T-07-07, T-07-08 | create/extend within task before verify | pending |
| 07-04-01 | 3 | COMMENT-01 | focused behavior | `npm run test:server -- server/boards/comments.test.ts --maxWorkers=1` | T-07-09, T-07-10, T-07-11 | create/extend within task before verify | pending |
| 07-04-02 | 3 | COMMENT-01 | focused behavior | `npm run test:server -- server/boards/comments.test.ts --maxWorkers=1` | T-07-09, T-07-10, T-07-11 | create/extend within task before verify | pending |
| 07-05-01 | 4 | COMMENT-01 | focused behavior | `npm run test:server -- server/boards/comments.test.ts --maxWorkers=1` | T-07-12, T-07-13 | create/extend within task before verify | pending |
| 07-05-02 | 4 | COMMENT-01 | focused behavior | `npm run test -- src/canvas/comments/controller.test.ts` | T-07-12, T-07-13 | create/extend within task before verify | pending |
| 07-06-01 | 5 | COMMENT-01 | focused behavior | `npm run test -- src/canvas/comments/anchors.test.ts` | T-07-14, T-07-15, T-07-16 | create/extend within task before verify | pending |
| 07-06-02 | 5 | COMMENT-01 | focused behavior | `npm exec playwright test -- tests/comments.spec.ts --project=prod --workers=1 --grep @07-06-02` | T-07-14, T-07-15, T-07-16 | create/extend within task before verify | pending |
| 07-06-03 | 5 | COMMENT-01 | focused behavior | `npm exec playwright test -- tests/comments.spec.ts --project=prod --workers=1 --grep @07-06-03` | T-07-14, T-07-15, T-07-16 | create/extend within task before verify | pending |
| 07-07-01 | 6 | COMMENT-01 | focused behavior | `npm exec playwright test -- tests/comments-ui.spec.ts --project=prod --workers=1 --grep @07-07-01` | T-07-17, T-07-18, T-07-19 | create/extend within task before verify | pending |
| 07-07-02 | 6 | COMMENT-01 | focused behavior | `npm exec playwright test -- tests/comments-ui.spec.ts --project=prod --workers=1 --grep @07-07-02` | T-07-17, T-07-18, T-07-19 | create/extend within task before verify | pending |
| 07-08-01 | 6 | COMMENT-01 | focused behavior | `npm run test -- src/canvas/recovery-archive.test.ts src/canvas/comments/controller.test.ts` | T-07-20, T-07-21, T-07-22 | create/extend within task before verify | pending |
| 07-08-02 | 6 | COMMENT-01 | focused behavior | `npm run test -- src/canvas/recovery-archive.test.ts src/canvas/account/outbox.test.ts` | T-07-20, T-07-21, T-07-22 | create/extend within task before verify | pending |
| 07-09-01 | 7 | COMMENT-01 | focused behavior | `npm run test:server -- server/boards/comment-recovery.test.ts --maxWorkers=1` | T-07-23, T-07-24, T-07-25, T-07-26 | create/extend within task before verify | pending |
| 07-09-02 | 7 | COMMENT-01 | focused behavior | `npm run test:server -- server/boards/comment-recovery.test.ts server/storage/backup.test.ts server/storage/restore.test.ts --maxWorkers=1` | T-07-23, T-07-24, T-07-25, T-07-26 | create/extend within task before verify | pending |
| 07-09-03 | 7 | COMMENT-01 | focused behavior | `npm run test -- src/canvas/comments/storage.test.ts src/canvas/comments/controller.test.ts` | T-07-23, T-07-24, T-07-25, T-07-26 | create/extend within task before verify | pending |
| 07-10-01 | 8 | COMMENT-01 | rapid reporter feedback; focused browser smoke; full acceptance | `node --experimental-strip-types tests/comments-ui-matrix-reporter.ts --self-test` | T-07-27, T-07-28 | create reporter self-test and tagged smoke within task before verify | pending; timings unmeasured |
| 07-10-02 | 8 | COMMENT-01 | checkpoint + automation | `npm exec playwright test -- tests/comments.spec.ts tests/comments-recovery.spec.ts tests/comments-ui.spec.ts --project=prod --list` | T-07-27, T-07-28 | existing command | pending |

The remaining commands for each row are binding in its plan, including native checks and static checks. All 54 UI criteria, all six explicit edge criteria, twelve decisions and two flagged-unverified bespoke prohibitions are mapped in [07-COVERAGE.md](07-COVERAGE.md) (source, row and probe traceability). The full matrix belongs to 07-10-01; final human review belongs to 07-10-02.

Repeat the three changed browser suites in prod-firefox and prod-webkit. The final commands use comments-ui-matrix-reporter.ts and must report all54 row IDs with executed assertions; missing/duplicate-only/skipped rows fail. Annotate every E1–E7/category row with its UI-E#-category ID and retain assertion/evidence references, alongside all twelve D-01–D-12 decisions.

## Wave 0 Requirements

- [ ] 07-01-02 creates the native tracer suite first; 07-02 through07-09 create the focused tests before implementation/verification. Existing synthetic fixtures are reused; empty selection must fail.
- [ ] 07-03-01/02/03 add local transaction failure injection, commit/receipt barriers, restart and account isolation fixtures.
- [ ] 07-06-01 creates every-kind native anchors; 07-08/09 add archive/provenance cases; 07-02 establishes previous-schema backup fixtures and actual migrations/restoration.
- [x] Plan-time explicit54-row source mapping created in07-COVERAGE.md; runtime assertions/reporter remain assigned to07-10-01.
- [ ] Establish permitted local listeners before integration acceptance.

Research evidence: client subset60/60 and reservation15/15 passed. Receipt/backup28failures were environment-blocked by localhost EPERM; preserved in 07-RESEARCH.md. No new acceptance is inferred.

## Manual-Only Verifications

| Behavior | Requirement | Why manual | Instructions |
|---|---|---|---|
| Changed comments UI review | COMMENT-01 | Human readability and interaction judgment | Review panel/markers/composer and error/recovery states on final candidate |
| Native browser zoom/physical software keyboard if claimed | COMMENT-01 | Automation resizing does not establish native interaction | Record actual browser/platform and observed reachable controls |

Retain Phase5backlogs999.9–999.12 and Phase6native999.13; no automatic expansion or closure.

## Validation Sign-Off

- [x] All23 tasks have automated verification and stated failing directions; new tests are explicitly created before their first command
- [x] Every task carries automated feedback
- [x] New test paths have an owning creation task; runtime readiness remains unverified
- [x] No watch flags
- [ ] Feedback timing measured
- [ ] nyquist_compliant true only when evidence supports it

**Approval:** task-level plans authored; independent plan check and all runtime evidence remain pending. nyquist_compliant and wave_0_complete remain false until their evidence exists. No implementation tests ran during planning.


## Final disposition — 2026-11-02

The planning table above is historical. Executed evidence and human acceptance are reconciled in [07-VERIFICATION.md](07-VERIFICATION.md) (scoped final verdict) and [07-10-EXECUTION.md](07-10-EXECUTION.md) (actual runs). User accepts final refinements and both draft/recovery rules. WebKit composer Undo remains deferred under 999.16; Nyquist metadata is not promoted to an unconditional all-green claim.
