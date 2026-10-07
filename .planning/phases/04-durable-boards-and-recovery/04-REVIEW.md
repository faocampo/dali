---
phase: 04-durable-boards-and-recovery
reviewed: 2026-10-07T20:23:30Z
depth: standard
review_mode: independent
source_head: 740e12ee3873b7fcc75d826cc3a12908f7e94c1b
implementation_source_head: 8e0221c
files_reviewed: 43
files_reviewed_list:
  - server/storage/database.ts
  - server/storage/lifecycle.ts
  - server/storage/recovery-state.ts
  - server/storage/write-admission.ts
  - server/storage/backup.ts
  - server/storage/backup-validation.ts
  - server/storage/backup-scheduler.ts
  - server/storage/restore.ts
  - server/operator.ts
  - server/app.ts
  - server/boards/documents.ts
  - server/boards/blobs.ts
  - server/boards/routes.ts
  - server/boards/actions.ts
  - server/boards/grants.ts
  - server/boards/imports.ts
  - src/canvas/runtime.ts
  - src/canvas/account/acknowledged-update.ts
  - src/canvas/account/outbox.ts
  - src/canvas/account/recovery.ts
  - src/canvas/account/title-intent.ts
  - src/canvas/account/local-capture.ts
  - src/canvas/account/doc-source.ts
  - src/canvas/account/blob-source.ts
  - src/canvas/account/mutation-guard.ts
  - src/canvas/account/board-workspace.ts
  - src/canvas/save-status.ts
  - src/canvas/recovery-archive.ts
  - src/canvas/RecoveryStateView.tsx
  - src/auth/session.ts
  - src/boards/import-local.ts
  - src/boards/operations.ts
  - src/boards/pending-recovery.ts
  - src/header/SaveDetails.tsx
  - src/header/Header.tsx
  - src/header/LeaveRecoveryDialog.tsx
  - src/App.tsx
  - tests/recovery-ui-matrix-reporter.ts
  - tests/recovery-ui-matrix-support.ts
  - Dockerfile
  - deploy/nginx.conf
  - scripts/deployment-smoke.mjs
  - scripts/recovery-drill.mjs
findings:
  critical: 1
  warning: 0
  info: 0
  total: 1
status: issues_found
---

# Phase 4: Code review

## Narrative Findings (AI reviewer)

### Current bounded review — 2026-10-07

Independent standard review read the 43 source files listed above and traced their relevant direct call paths against SAVE-01/SAVE-02 and OPS-01/OPS-02. Scope covered server transactions and save acknowledgments, pending journal capture and retirement, recovery epochs, restart durability, backup publication and restoration, write admission, production configuration, recovery UI and evidence accounting. Existing Phase 5 call paths were inspected only where they affect these Phase 4 boundaries.

### Critical issues

#### CR-01: Production configuration permits volatile SQLite storage

**Classification:** BLOCKER

**File:** `server/app.ts:44`

**Related call path:** `server/app.ts:77`, `server/storage/database.ts:41-43`, `server/storage/backup.ts:24`, `server/storage/write-admission.ts:7-11`.

**Issue:** `readConfig` accepts `DALI_DATABASE_PATH=:memory:` even with `NODE_ENV=production`. Startup passes that value into `openDatabase`, which deliberately exempts the in-memory database from WAL/FULL enforcement. The normal backup scheduler can publish and verify a snapshot of this volatile connection and then enable write admission. Consequently the service advertises readiness and can acknowledge board saves whose live database disappears on an ordinary restart. This violates SAVE-01; the one-hour disaster restore allowance does not permit loss of acknowledged work during an ordinary restart.

**Reproduction:** Load the current TypeScript server modules through an in-memory TypeScript transpilation hook; supply synthetic HTTPS identity/origin configuration, `NODE_ENV=production`, `DALI_DATABASE_PATH=:memory:`, and a fresh mode-0700 backup directory. Open the configured database, pass that connection into `buildApp`, and allow its normal scheduler to initialize without any fixture storage policy. The observed results were `acceptedPath=":memory:"`, SQLite `journal_mode="memory"`, backup `state="healthy"`, `durableWritesAvailable=true`, and `GET /health/ready` returning **200**. The supplied connection was opened from the exact accepted configuration using the same `openDatabase` call as ordinary startup. No network listener, provider login, deployment or production operation was used. Temporary synthetic backup data was removed. An earlier probe against stale generated output was excluded; the finding is based on the repeated current-source probe.

**Fix:** Validate the production database path before startup and reject SQLite's volatile modes. Require an absolute persistent filesystem path in production, matching the documented deployment contract, and preserve in-memory databases only through the explicit non-production/test configuration boundary. Add a focused regression showing that production configuration rejects `:memory:` and relative paths while an absolute file-backed database still starts and retains its existing restart guarantees.

### Current evidence and disposition

The probe above establishes one current blocker. No additional actionable defect was established in this bounded source review. Fresh automated regression results belong in the prerequisite refresh/verification artifacts; this review does not claim a new full browser or deployment pass. No source file was modified by this review.

The user's **2026-09-29 Phase 4 acceptance remains the historical disposition**, with independent storage failure-domain and retention-capacity validation deferred to **999.6** and the unresolved WebKit Save Details request-lifecycle failure deferred to **999.7**. The preserved full gate remains **2,051/2,052 passed, one failed, zero skips and zero retries**. CR-01 is a separately reproduced current defect, outside those accepted exceptions.

Sources: [requirements](../../REQUIREMENTS.md) (SAVE-01/SAVE-02 and OPS-01/OPS-02 acceptance scope), [Phase 4 context](04-CONTEXT.md) (ordinary restart and disaster recovery boundaries), [deployment documentation](../../../docs/deployment.md) (absolute persistent database path contract), [roadmap](../../ROADMAP.md) (accepted backlog 999.6 and 999.7).

## Historical inline review and evidence

The following record retains its original source and acceptance context. Its earlier clean findings and open-gate wording are historical; the current findings and superseding user acceptance above govern the refreshed disposition.

No additional actionable defect was established in the reviewed Phase 4 changes. Review was performed inline by the implementing agent; an independent reviewer was not used. Scope includes the listed implementation files and their relevant changed call paths, with supporting test and deployment-document inspection. This is a scoped review rather than a claim that every repository file was exhaustively audited.

The review followed acknowledgment and persistence boundaries through document/image transactions, immutable local journal records, exact receipt handling, title revision reconciliation, current authorization and recovery epochs. It also traced backup publication, freshness admission, operator-selected restoration, restored-session invalidation and one-writer deployment assumptions.

For UI and evidence boundaries, review covered storage-error propagation, retained pending work during export/navigation, account-isolated markers, Viewer hydration, and the matrix reporter's required scenarios, predicate coverage, skipped/retried results and source-content identity. The quota-identity and preview-contrast defects discovered during execution have already been corrected and covered by the final focused gate.

## Validation and limits

## Complete gate at 3e9d68b

The complete frozen-source run returned **2,051 passed, one failed, zero skipped and zero retries out of 2,052 selected cases (1.9 hours)**. Revision: `3e9d68b71290988112a51742d227b6fbdf795d9c`; digest: `bf8e75b776bd8eab87457ad855560f0a8fcd9c19236eb2cfadd27c9793f4fc5d`. The reporter confirmed stable source identity; pre-existing `package.json` changes are included. Chromium and Firefox each supplied all 13 scenarios and 36 predicates. WebKit supplied 12 passing scenarios and 31 predicates; the failed details-cardinality scenario withholds E1/overflow, E1/long-text, E2/overflow, E2/zero-one-many and E2/long-text.

The remaining failure is `tests/recovery-ui-matrix.spec.ts:233` in production WebKit. Its assertions completed, but the strict error collector captured unexpected blob-read and session-read access-control page errors. Blob-read frames lead through the account blob source into canvas rendering; session frames lead through the recovery coordinator's image-failure retry. The exact rejected-promise/lifecycle boundary remains unresolved. The pagehide correction passed its fail-first regression, 88 repeated focused cases and its full-run cases, but does not resolve this remaining error class. The earlier classical-shape and connector-label full-run failures passed in this run.

No error allowlist, test retry, skip or weakened oracle was introduced. No complete-gate run remains active. Phase 4 stays open under G-04-38; autonomous continuation awaits the required retry/skip/stop choice. Seven scoped judgments and native acceptance remain accepted.


### Plan 04-17 incremental inline review

Latest lifecycle continuation: reviewed `src/auth/session.ts` and `tests/recovery-pagehide.spec.ts` through scope suspension, request abort, journal preservation, persisted-page reauthorization and listener cleanup. The pagehide handler aborts synchronously and preserves unacknowledged content without marking it saved. A transition guard prevents late preservation errors from overwriting a newer session transition. The new test proves cancellation, read-only state, retained pending records and eventual acknowledgment. Initial WebKit evidence is four passes; repeated cross-engine verification subsequently passed 88/88 with zero skips/retries or unexpected errors. Both static checks and 236 client tests pass. No additional actionable finding was identified in this delta; the full gate remains open.

The complete run at `6296526` was stopped with 1,604 passes, two WebKit reload request errors, one interrupted case and 429 unrun cases. The findings below preserve their earlier scope and do not constitute full acceptance.

Reviewed `src/canvas/blocksuite-editor.ts`, `tests/local-recovery.spec.ts`, `tests/connector-labels.spec.ts`, and `tests/fixtures.ts`, including the pinned native cursor/range notification and dispatcher lifecycle. No additional actionable finding was identified. Cursor notification remains synchronous, dispatcher state is restored in `finally`, and editor destruction restores the original method. Actual pointer dispatch remains enabled. The stronger focus oracle first failed against the original application, then passed all eight project/repetition combinations. The clock correction preserves the geometry/timeout oracle, and stack capture leaves the strict error check intact.

Final focused evidence: 32/32 passed, zero skips/retries; 236/236 client tests and both static checks passed. The earlier WebKit session-request error remains causally unresolved and did not reproduce. This review is inline, with full regression still pending; it does not close G-04-38. See [04-17 diagnosis](04-17-DIAGNOSIS.md) (root-cause evidence, rejected broad guard, and remaining uncertainty).

Current continuation: the complete `e93b933` gate failed (2,029/2,036 passed). Test-fixture corrections are committed in `c06600b`; repeated focused validation passes 31/32 and exposes a WebKit recovery-focus failure. Two earlier runtime errors did not reproduce in those repetitions. The historical clean review below does not resolve these runtime findings; G-04-38 and 04-17 retain them. Phase 4 is not accepted.

UAT subsequently found that scope suspension wrote acknowledged full snapshots back into the pending journal. The correction in `0b9f05a` was reviewed through the confirmed-document ledger, synchronous capture and suspension lifecycle: only uncovered state is captured, and existing pending records are retained. A fail-first native regression proves the Saved-to-library transition; three-engine tests also verify quota failure for genuinely unsaved work. The 236 client and 311 server suites and both static checks passed again. The complete regression is running on this corrected revision.

The 156-case production-engine recovery gate, 236 client tests, 311 server tests, production build and 126-case access suite passed at the reviewed source. The complete 2,012-case browser regression is still running when this review is written; its final result belongs in the acceptance report and verification artifact.

Native 200% zoom and visible tab-close outcomes remain manual acceptance items. Independent storage/capacity, actual-provider setup and spoken assistive-technology checks retain their approved backlog scope. These acceptance limits are recorded separately from code findings.

The source-history scan from the Phase 4 base through the reviewed head found no match for the inspected private-path, token/private-key and private-domain patterns in added lines. Documentation and fixtures use synthetic examples. This bounded scan supplements review of the changed content; operator-owned configuration and private drill artifacts remain outside the repository.

Sources: [acceptance report](../../../docs/recovery-acceptance.md) (executed predicates and acceptance limits), [04-16 summary](04-16-SUMMARY.md) (implementation changes and test results), [local Kubernetes validation](04-LOCAL-KUBERNETES-VALIDATION.md) (retained operational scope).

## Superseding acceptance disposition — 2026-09-29

User accepted Phase 4 as validated on 2026-09-29 and explicitly deferred the remaining WebKit Save Details runtime-error fix to backlog 999.7. The observed full run remains 2,051/2,052 passed, one failed, zero skips/retries; this is acceptance with an explicit exception. Earlier blocking statements preserve their historical test scope. No further Phase 4 acceptance work is required; the unresolved fix remains tracked in 999.7.
