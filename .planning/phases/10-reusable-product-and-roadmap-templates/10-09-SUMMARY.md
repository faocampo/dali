---
phase: 10-reusable-product-and-roadmap-templates
plan: "09"
subsystem: templates
tags: [recovery, authorization, indexeddb, playwright]
status: complete
completion_basis: user-authorized scoped closure with five verification failures deferred
verification_status: failed-with-authorized-deferral
requirements-completed: []
requires:
  - phase: 10-08
    provides: template management and independent-copy behavior
provides:
  - Account-generation fencing and read-retained capture drafts
  - Original-operation recovery entry independent of deleted gallery cards
  - Account-scoped pending ownership and cross-tab conflict handoff
  - Complete three-engine recovery execution with five retained WebKit failures
affects: [10-10, TPL-02, template-recovery-backlog]
tech-stack:
  added: []
  patterns: [minimal account-scoped journals, immutable operation identity, response-scoped verification]
key-files:
  created: [server/templates/access.test.ts, tests/templates-access.spec.ts]
  modified:
    - src/templates/api.ts
    - src/templates/pending.ts
    - src/templates/TemplateCaptureDialog.tsx
    - src/templates/TemplateGallery.tsx
    - src/templates/TemplateManagementDialog.tsx
    - src/templates/TemplateDetail.tsx
    - src/templates/pending.test.ts
    - tests/follow-me-fixtures.ts
    - tests/templates-recovery.spec.ts
key-decisions:
  - Preserve original account and immutable operation identity until exact terminal resolution.
  - Continue after a complete retry with residual failures explicitly deferred by the user.
actuals:
  tokens: null
  token_measurement: unavailable; diff size is not token usage
  tasks: 2
  commits: 9
plan_head_before: 2f9ff5d8fde540c0c8348804772e5133c2407cc3
plan_head_after: 589838c49753c977ab24fef8aff701b84598607d
duration: 17m49s measured browser verification in the final retry; cumulative execution unavailable
completed: 2026-11-12
coverage:
  - id: authority
    description: Account and source authority across template surfaces
    requirement: TPL-02
    verification:
      - kind: e2e
        ref: tests/templates-access.spec.ts, post-commit tracer 6/6
        status: pass
    human_judgment: false
  - id: recovery
    description: Six-kind cross-browser uncertain-operation recovery
    requirement: TPL-02
    verification:
      - kind: e2e
        ref: tests/templates-recovery.spec.ts, final full retry 133/138
        status: fail
    human_judgment: false
---

# Phase 10 Plan 09: Authority and uncertain-operation recovery Summary

**Template recovery retains exact pending ownership across tabs and missing gallery cards; the complete final gate passed 133/138 with five WebKit failures explicitly deferred.**

`status: complete` records the user's authorized scoped closure and continuation after this complete retry. Full task-2 acceptance remains unverified, and TPL-02 remains open. One task has full automated acceptance; the second was executed through its complete matrix and closed with the five residuals below under the user's explicit instruction. Global state, roadmap and requirement updates belong to the orchestrator.

## Delivered scope

- Task 1 binds operation responses to account/session generation, preserves an authorized capture on a read-retained role transition, and clears protected drafts/previews on read loss. The committed authority tracer passed 6/6 after its GREEN commit.
- Task 2 exposes pending rename/replacement/deletion recovery independently of surviving template cards. Account-scoped enumeration validates record ownership, and losing tabs adopt the original immutable pending identity instead of creating another mutation.
- Capture submission and status actions have distinct button identities. Preview cleanup detaches the image source before URL revocation. The final gate demonstrates their bounded behavior; the historical Firefox race cause remains unproved and the WebKit blob failure remains unresolved.
- The matrix covers all six mutation kinds across lost responses, duplicate activation, refresh, tab races, quota/abort, reconnect, stale versions, missing images, delayed originals and synthetic restored epochs. All 138 selected cases executed with no skips or expected-failure annotations.

## Verification

| Check | Result |
| --- | --- |
| Task-1 final compatibility candidate | 10/10 passed; retained prior-revision evidence |
| Task-1 committed tracer | 6/6 passed |
| Final retry focused probe 1 | 19/24; five failures |
| Final retry focused probe 2 | 20/24; four failures |
| Final complete recovery gate | **133/138; five failures; zero skipped; exit 1; 11.8 minutes** |
| Chromium / Firefox / WebKit | **46/46 / 46/46 / 41/46** |
| Affected client suite | 38/38 passed |
| Affected server suites | 53/53 passed, composed of 42 and 11 cases |
| Browser/server TypeScript | Both passed |
| Whitespace and scoped privacy review | Passed |
| Frozen owned-source fingerprints | All eight matched after the complete gate |

```sh
DALI_TEST_PORT_OFFSET=600 npm run test:browser -- tests/templates-recovery.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --grep @10-09 --reporter=list,junit
npm test -- src/templates src/boards/template-catalog.test.ts
npm run test:server -- server/templates/access.test.ts server/templates/templates.test.ts server/templates/receipts.test.ts server/templates/management.test.ts server/templates/new-board.test.ts --maxWorkers=1
npm run test:server -- server/templates/insertion.test.ts --maxWorkers=1
npm run typecheck
npm run typecheck:server
git diff --check
```

External raw evidence is retained as `dali-10-09-final-retry-full.xml` and its matching log, both focused `probe1`/`probe2` reports and logs, and the client/server/static logs named in [10-09-EXECUTION.md](10-09-EXECUTION.md) (complete probes, approaches, historical failures and terminal evidence). Source remained frozen during each browser run. The original 130/138 gate and earlier RED reports remain preserved.

## Deferred issues

These five exact `prod-webkit` cases remain enabled in `tests/templates-recovery.spec.ts` (six-kind browser recovery matrix):

1. `@10-09 create recovers its original unapplied operation after refresh`
2. `@10-09 create recovers its original committed operation after refresh`
3. `@10-09 replace recovers its original unapplied operation after refresh`
4. `@10-09 replace recovers its original committed operation after refresh`
5. `@10-09 delete recovers its original committed operation after refresh`

The first four fail strict console cleanup with original-operation status GET access-control messages. Waiting for the online status response to finish and the status control to re-enable did not resolve them. The fifth reports both a blob resource error and a voting-participants access-control message; stable image detachment before URL revocation was insufficient. Exact request/document/blob ownership remains unproved. Resume acceptance requires the original behavioral assertions and zero unexpected owned-context console errors, preserving account, operation, digest, receipt and one-result invariants.

The user explicitly instructed a complete retry, detailed recording, residual backlog deferral if unresolved, and continuation. The orchestrator will register these residuals globally. No console filter, expected-failure annotation or audit-detector suppression was introduced. The temporary local detector configuration was removed. No generated mock image or empty image source ships: preview rendering remains conditional on its generated blob URL.

## Task commits and TDD evidence

- `e3da535`: task-1 capture-retention RED.
- `a537a53`: task-1 direct account-generation RED.
- `fa7b84e`: prior authority checkpoint evidence.
- `85c7d31`: task-1 authority/capture GREEN.
- `1866af4`: task-1 formatting cleanup.
- `d34fcee`: unreachable-deletion recovery RED.
- `8176fe6`: cross-tab recovery handoff RED and expanded matrix.
- `f519113`: original three-engine checkpoint evidence.
- `589838c`: bounded task-2 recovery fixes and complete matrix, retaining the five failed cases.

Task-2 full GREEN was not achieved. The actuals count is measured from the persisted plan ledger through `589838c`; tokens are the ceiling of committed realized-diff characters divided by four. Final summary/metadata commits occur after this measurement snapshot. Earlier cumulative wall time is unavailable; reported retry browser time is the sum of the three fresh JUnit durations.

## Deviations and limitations

- [Rule 1 — Bug] Pending recovery was inaccessible after a committed deletion removed the card; the gallery now enumerates minimal scoped pending management records independently.
- [Rule 1 — Bug] Losing capture/management tabs lacked access to the original pending operation; explicit conflict handoff restores that identity.
- [Rule 3 — Verification isolation] The synthetic epoch fixture holds the exact owner-board thumbnail PUT until the original epoch is restored. Actual template reconciliation and replay still receive the original-epoch rejection from the server.
- [User-authorized scope adjustment] Five residual WebKit cases are deferred after the complete retry. Native/manual acceptance and actual backup/restore remain open.

No new endpoint, database schema, dependency, persistent draft store, unimplemented stub or additional trust boundary was introduced. Unrelated collaboration, comments, durability and planning-state changes were preserved.

## Next plan readiness

Proceed to [10-10-PLAN.md](10-10-PLAN.md) (standalone lifetime and actual restored-template acceptance) after the parent records the five authorized backlog entries. Start with fresh independent-copy/lifetime RED evidence and retain source-independent content, assets and receipts. The synthetic epoch cases here establish client ownership retention only; actual backup/restore requires the next plan's real service lifecycle verification.

## Self-Check: PASSED

All changed source/test files and this summary exist. All nine recorded commits are ancestors of the current candidate. Owned-source fingerprints match the tested candidate. The summary reports the failed gate and authorized continuation explicitly; requirement completion remains unchanged.
