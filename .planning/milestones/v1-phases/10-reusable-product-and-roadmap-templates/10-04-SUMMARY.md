---
phase: 10-reusable-product-and-roadmap-templates
plan: "04"
subsystem: templates
tags: [native-canvas, exact-receipts, sqlite, recovery, yjs]
status: complete
requires:
  - phase: 10-01
    provides: Native insertion, history and complete-graph proof
  - phase: 10-03
    provides: Private template storage, owned assets and durable receipts
provides:
  - Atomic template assets, native document and original-ID insertion receipt
  - Scoped recovery and durable nonapplication fencing after interrupted insertion
affects: [10-05, 10-06, 10-07, 10-08]
tech-stack:
  added: []
  patterns: [shared native admission, immutable insertion identity, held transport echo, explicit reconciliation]
key-files:
  created: [server/templates/insertion.ts, server/templates/insertion.test.ts, src/templates/proof-source.ts, tests/templates-recovery.spec.ts]
  modified: [server/boards/documents.ts, server/boards/routes.ts, server/templates/routes.ts, server/storage/backup-validation.ts, src/templates/native.ts, src/canvas/account/doc-source.ts, src/canvas/account/board-workspace.ts, src/canvas/BlockSuiteCanvas.tsx, tests/templates-fixtures.ts, tests/templates-native.spec.ts]
key-decisions:
  - Reuse the existing generic operations table and schema 15 for exact insertion receipts.
  - Validate a server-known versioned builtin source and creator-private source revision before admitting a prepared native graph.
  - Preserve only scoped operation identity through refresh; deliberate reconciliation fences an unknown original before another insertion.
  - Normalize baseline Yjs bytes through a fresh document to account for Undo-retained deleted values.
requirements-addressed: [TPL-02]
requirements-completed: []
requirements-scope: TPL-02 insertion and recovery slice only; overall requirement remains open for subsequent plans.
actuals:
  tokens: 18583
  tasks: 2
  commits: 4
commits: 4
plan_head_before: 6eac20d94ded2fd22390f5687c69c3e66048c465
plan_head_after: fd3461280981a827b4233b0dd2748ebc7ed9bba0
duration: 205min measured from first RED commit; preparation excluded
completed: 2026-11-11
coverage:
  - id: D1
    description: Native content, destination assets and original-ID receipt commit atomically under current admission.
    requirement: TPL-02
    verification:
      - kind: integration
        ref: server/templates/insertion.test.ts
        status: pass
    human_judgment: false
  - id: D2
    description: Interrupted insertion reconciles its original result through refresh, late echo and scope loss.
    requirement: TPL-02
    verification:
      - kind: e2e
        ref: tests/templates-recovery.spec.ts
        status: pass
      - kind: e2e
        ref: tests/templates-native.spec.ts
        status: pass
    human_judgment: false
---

# Phase 10 Plan 04: Exact Mutation and Insertion Recovery Summary

**Template insertion now commits destination-owned assets, native content and original result identities in one transaction, with explicit recovery after a lost response.**

## Accomplishments

- Extracted the existing native admission boundary without bypassing reservations, footprint checks, history provenance or ordinary document callers.
- Added authenticated insertion, status and reconciliation routes. Exact replays return the original IDs; identity mismatches, stale epochs, changed baselines and unauthorized sources are rejected. Unknown lookup remains uncertain until deliberate reconciliation durably fences the original.
- Validated prepared graphs against their actual source, including remapped relationships, semantic properties and uniform placement. Updates affecting existing objects are rejected.
- Committed destination image ownership, document update and receipt atomically. Fault injection proves rollback of content, assets and receipt.
- Held incoming echoes while committing, registered the acknowledged delta with the existing transport, and preserved one local history item. Refresh retains minimal scoped operation identity and exposes a deliberate check control.
- Proved peer content preservation, original IDs, held late echo, refresh, durable nonapplication and navigation callback isolation with real authenticated browsers.

## Task Commits

1. **Task 1 — atomic native admission:** RED `14b0694`; GREEN `d9ae2bc`.
2. **Task 2 — interrupted native transport:** RED `58b24fe`; GREEN `fd34612`.

The task 1 tracer was rerun after its GREEN commit and passed before task 2 expansion. Four task commits are measured from the persisted plan ledger. Actual tokens are the committed diff character count divided by four. Fourteen source/test files changed. The elapsed 205 minutes is measured from the first RED commit at 15:04:50 UTC to summary preparation at 18:29 UTC; earlier preparation is excluded.

## Validation

All selected tests completed with zero skips.

| Check | Command | Result |
|---|---|---|
| Task 1 postcommit tracer | `npm run test:server -- server/templates/insertion.test.ts --maxWorkers=1` | 10/10, 2.32 seconds |
| Required native and recovery gate | `DALI_TEST_PORT_OFFSET=600 npm run test:browser -- tests/templates-native.spec.ts tests/templates-recovery.spec.ts --project=prod --workers=1 --grep '@10-01\|@10-04'` | 6/6, 54.8 seconds |
| Existing document transport | `npm test -- src/canvas/account/doc-source.test.ts --maxWorkers=1` | 19/19 |
| Server regression | `npm run test:server -- server/templates/insertion.test.ts server/templates/templates.test.ts server/templates/receipts.test.ts server/boards/collaboration.test.ts server/boards/history-provenance.test.ts server/storage/template-backup.test.ts server/storage/backup.test.ts server/storage/restore.test.ts --maxWorkers=1` | 172/172 across 8 files, 54.74 seconds |
| Static checks | `npm run typecheck`; `npm run typecheck:server`; `git diff --check` | Passed before commits |
| Production build | `npm run build` | Passed; existing chunk-size warnings remain |

The regression suites ran against committed implementation `fd34612`. The browser suite covers the production browser project; cross-engine acceptance and phase-wide visual acceptance remain later phase gates. Test logs and failed synthetic captures are retained outside the repository.

## TDD Gate Compliance

| Task | Intended RED evidence | Classification | Ordering |
|---|---|---|---|
| 1 | Authenticated insertion returned 404 where the behavioral test required 201 | RED_EVIDENCE_OK | RED committed before endpoint implementation |
| 2 | Committed lost-response insertion survived refresh, but the required explicit check control was absent | RED_EVIDENCE_OK | RED committed before recovery UI and retained identity implementation |

Initial sandbox permission errors and browser startup timeouts were treated as infrastructure failures. Actual behavioral failures supplied both RED records. Failed evidence was retained, and original native history and complete-graph assertions were preserved through repairs.

## Decisions and Integration Boundaries

- Reused the generic operations table with a versioned insertion identity tuple. Backup validation explicitly recognizes this receipt shape and continues rejecting unknown kinds. Schema remains 15.
- Introduced `src/templates/proof-source.ts` (shared synthetic versioned native source) so the server validates the builtin proof against its own known digest. No synthetic template is published into a private collection. Later catalog work can consume this source seam.
- Added a minimal session-storage identity registry and check control to prove refresh recovery. Plan 10-05 owns the broader durable client intent registry and recovery dialog integration.
- Production builtin/private gallery callers must supply the source identity. The existing source-less capture proof retains its explicitly approved compatibility path; exact insertion receipts are claimed only for the source-aware path. Plans 10-05/10-06 own subsequent integration.
- Overall TPL-02 remains open: this summary records its insertion/recovery slice. Remaining plans deliver gallery and broader template workflows.

## Deviations from Plan

### Authorized integration files

The orchestrator authorized narrow additions to board routing, backup validation, transport acknowledgement, workspace echo handling, the canvas check control and the native observer test. These are necessary to make the planned atomic boundary and refresh proof observable. Existing unrelated changes in shared files were preserved with partial staging.

### Auto-fixed Issues

**1. [Rule 1 — Bug] Native derived bounds differ from persisted source fields.**

The initial native proof exposed that connector bounds are local/derived in the pinned canvas model. Source validation now compares connector endpoints, styles and referenced geometry while treating connector/group/mindmap derived bounds appropriately. A server regression verifies connector tampering still fails. Committed in `d9ae2bc`.

**2. [Rule 1 — Bug] Undo-retained deleted Yjs values changed raw baseline encoding.**

The occupied-board history proof showed equal native content with different raw encodings. Both sides now normalize the baseline through a fresh document before hashing. A pure replay and server regression pin the behavior; the original occupied-history browser assertion passes. Committed in `d9ae2bc`.

**3. [Rule 2 — Missing critical integration] Receipt backup and scoped lookup.**

Added explicit receipt validation and current board-read authorization at operation lookup. Private-source authorization precedes live connection validation, preserving hidden-resource behavior, while an existing exact receipt remains replayable after the original connection retires. Backup corruption and authorization cases pass. Committed in `d9ae2bc`.

## Issues Encountered

Repeated approval timeouts and one browser startup timeout delayed execution; subsequent authorized runs completed all required checks. Backup rejection assertions were aligned with the existing sanitized public error while retaining the corruption rejection. The orchestrator became unavailable during task 2; the executor completed the already-authorized narrow commits and preserved its global planning ownership.

## Known Stubs and Threat Review

No blocking implementation stubs or skipped selected tests remain. The synthetic proof source and source-less capture compatibility boundary are intentional integration seams described above. New insertion/status/reconciliation endpoints, receipt reads and backup receipt parsing fall within the plan's native/UI-to-service and service-to-storage trust boundaries. No dependencies were added.

## Next Phase Readiness

Plan 10-05 can integrate the source-aware insertion API, minimal identity lookup and durable fence into the full client recovery workflow. The original native proof and exact receipt tests are ready to remain regression gates. Global ROADMAP/STATE advancement is reserved for the orchestrator; unrelated dirty planning state is preserved. Deployment and phase-wide acceptance remain outside this plan's completion claim.

## Self-Check: PASSED

All fourteen changed source/test files exist. All four task commits are ancestors of the recorded implementation head. Required task gates, typechecks and production build passed; no task commit deletes tracked files.
