---
phase: 10-reusable-product-and-roadmap-templates
plan: "07"
subsystem: templates
tags: [react, blocksuite, yjs, sqlite, templates, recovery]
status: complete
requires:
  - phase: 10-06
    provides: Canonical built-ins, private template review, native materialization and shared gallery
provides:
  - Reviewed built-in and personal templates create named independent private boards
  - Empty initial history and first-edit Undo preserve the published template baseline
  - Exact-source staged publication with current global capability and recovery-epoch checks
  - Minimal durable creation recovery, synchronous absence fencing and 24-hour staging expiry
affects: [10-08, 10-09, template-verification, backup-validation]
tech-stack:
  added: []
  patterns:
    - Native initial text fitting occurs inside detached board preparation
    - Existing import staging carries an immutable reviewed template binding
    - Completed operation records contain identities and outcomes without names or payloads
key-files:
  created:
    - src/templates/create-board.ts
    - server/templates/new-board.ts
    - server/templates/new-board.test.ts
    - tests/templates-new-board.spec.ts
  modified:
    - src/boards/BoardLibrary.tsx
    - src/templates/TemplateGallery.tsx
    - src/templates/pending.ts
    - src/canvas/BlockSuiteCanvas.tsx
    - server/boards/imports.ts
    - server/boards/routes.ts
    - server/templates/insertion.ts
    - server/templates/routes.ts
    - server/storage/backup-validation.ts
key-decisions:
  - Reuse the existing import staging tables and publication transaction without adding a schema or dependency.
  - A deliberate status check fences an original uncommitted creation before permitting a fresh action.
  - Initial native text measurement belongs to the staged baseline; existing board history remains intact.
requirements-addressed: [TPL-01, TPL-02, ROAD-02]
requirements-completed: []
coverage:
  - id: independent-template-board
    description: Named private boards from both sources preserve native content, image ownership and baseline Undo
    requirement: TPL-01
    verification:
      - kind: e2e
        ref: tests/templates-new-board.spec.ts
        status: pass
    human_judgment: false
  - id: reviewed-publication
    description: Staging and publication bind exact reviewed source, current capability, immutable content and account epoch
    requirement: TPL-02
    verification:
      - kind: integration
        ref: server/templates/new-board.test.ts
        status: pass
    human_judgment: false
  - id: durable-template-creation-recovery
    description: Lost responses reconcile to one board; unknown originals are fenced and minimal receipts survive verified backup
    requirement: TPL-02
    verification:
      - kind: integration
        ref: server/templates/new-board.test.ts
        status: pass
      - kind: e2e
        ref: tests/templates-new-board.spec.ts
        status: pass
    human_judgment: false
actuals:
  tokens: 24654
  tasks: 2
  commits: 4
commits: 4
plan_head_before: c5fa8a1918ef1a1d76dd90153517bbd06eb70a30
plan_head_after: 7c981a4048097940fe2956114c805d37533bdb28
duration: 25min
completed: 2026-11-11
---

# Phase 10 Plan 07: Template creation of independent private boards

**Reviewed built-in and personal templates now create named private boards with independent native identities and image ownership, exact-source publication, baseline Undo, and durable recovery of the original creation.**

## Accomplishments

- Added Create from template to the authenticated library and reused the shared gallery in new-board mode. Detail keeps the Board name label and template-derived default. Invalid attempted input remains visible with the existing 200-grapheme validation message, associated error, and restored field focus.
- Prepared complete native documents in an isolated account staging workspace, regenerated object identities and internal references, and published document plus required images atomically through the existing import endpoints. Successful creation navigates to the confirmed board once and focuses its accessible canvas heading.
- Moved the existing native text-fit calculation into detached preparation. The initial template has no Undo entry after opening or reloading; the first native Add mind map action can be undone to the exact initial graph.
- Bound the staged intent to template identity, reviewed revision, source digest, requested title, manifest and recovery epoch. The service checks creator-private reads, canonical built-ins, required bytes and current global creation capability. Publication repeats source and capability checks after awaited validation and within the transaction. The retained Owner exception cannot create a new board for a global Viewer.
- Kept staged document bytes immutable and verified admitted native content, identity membership and parent relationships. Rejected comment companions and excluded document metadata. Existing import, duplication and insertion behavior remains covered by affected regressions.
- Added minimal browser pending records and a synchronous authenticated reconciliation endpoint. A committed original returns its existing board. An uncommitted or absent original receives a durable rejection fence before a fresh deliberate action is allowed. Stages expire after 24 hours and retain minimal anti-replay outcomes. Completed receipts omit board names, native payloads and image bytes.
- Extended verified backup validation for the new operation identity, minimal completion/rejection outcomes, and staged source binding without changing the database schema.

## Task commits and TDD gate compliance

| Task | RED | GREEN | Observed gate |
| --- | --- | --- | --- |
| 10-07-01 — Library creation and native baseline | `11c8500` | `7afa485` | The authenticated library lacked Create from template. The named assertion failed, JUnit evidence returned RED_EVIDENCE_OK, and the completed two-case tracer passed twice before server expansion. |
| 10-07-02 — Exact publication and recovery | `b5458b3` | `7c981a4` | Generic import accepted a changed same-operation intent and a foreign private-template source. Named assertions failed with actual 200 responses, JUnit evidence returned RED_EVIDENCE_OK, and the expanded server/browser cases passed after implementation. |

Both RED assessments inspected the intended assertion failures. A diagnostic TypeScript failure was kept separate from behavior evidence. No assertion was removed or weakened to obtain the final result. No separate refactor commit was needed.

The persisted plan ledger measures four source/test commits across the recorded boundaries. Actual cost is `ceil(98616 realized diff characters / 4) = 24654` across 13 owned files. Duration is approximately 25 minutes from initial tracer-file creation through final source publication; initial context loading precedes that interval.

## Verification

| Check | Final observed result |
| --- | --- |
| `npm run typecheck` | Passed after the final validation-focus correction. |
| `npm run typecheck:server` | Passed on the final server candidate. |
| `npm test -- src/templates src/boards/template-catalog.test.ts` | 35/35 passed across five files. |
| Seven-file serialized server regression covering templates, insertion, receipts, board actions and backup | 111/111 passed. |
| Final affected server follow-up after metadata/parent checks | 24/24 passed: 13 new-board cases and 11 insertion cases. |
| Final new-board plus existing-gallery browser regression | 5/5 passed, one worker, production Chromium, 38.9 seconds. |
| Whitespace, staged added-line privacy review and stub scan | Passed; no blocking stub found in completed scope. |

The server regression command was:

```text
npm run test:server -- server/templates/new-board.test.ts server/templates/insertion.test.ts server/templates/templates.test.ts server/templates/receipts.test.ts server/boards/actions.test.ts server/storage/backup.test.ts server/storage/template-backup.test.ts --maxWorkers=1
```

The final server follow-up was:

```text
npm run test:server -- server/templates/new-board.test.ts server/templates/insertion.test.ts --maxWorkers=1
```

The final browser command was:

```text
DALI_TEST_PORT_OFFSET=600 npm run test:browser -- tests/templates-new-board.spec.ts tests/templates-gallery.spec.ts --project=prod --workers=1
```

Browser assertions verify invalid-name preservation and focus, destination heading focus, full built-in content, initial empty history, reopen, a real first edit and Undo, complete personal image content after source/template deletion, dropped commit response plus refresh/status recovery to exactly one board, and a fenced uncertain reservation followed by one fresh deliberate creation. Existing gallery no-write browsing and revision/deletion review assertions also pass.

Server assertions cover private source access, stale/deleted sources, source image disappearance after complete staging, held publication followed by a global Viewer downgrade, changed same-operation intent, immutable uploaded bytes, excluded comments/metadata, native parent relationships, minimal completed receipts, 24-hour expiry, held reservation fencing, recovery-epoch mismatch, cross-account receipt isolation, and actual backup validation containing staged, completed and rejected outcomes.

## Deviations and repaired integration issues

1. **[Rule 1 — Baseline history] Initial text fitting.** The first completed browser attempt found one unexpected Undo entry. Native diagnostics identified five text-bound updates from the existing canvas affordance normalization. Applying the same pinned native text-fit helper after font readiness in detached preparation eliminates that initial entry. Full graph and real-edit Undo assertions now pass.
2. **[Rule 2 — Necessary recovery integration] Operation and backup contracts.** Extended the pending kind, operation receipt dispatch, import source checks, and backup validator; added a focused server recovery helper. These are required by the approved D10-S1 retention/fencing contract. No new table or dependency was introduced. The template coordinator uses the existing import publication protocol directly, while the existing AccountBoardAction rename/delete/duplicate behavior remains intact.
3. **[Rule 2 — Accessible destination integration] Canvas heading.** Added only an accessible heading, ref and confirmed-navigation focus effect in the shared canvas. The preexisting comment-entry effect changes were preserved outside staging.
4. **[Rule 1 — Validation focus timing] Enabled-state focus.** A final browser assertion exposed focus occurring while the name input was disabled during pending-store inspection. A post-render effect now focuses the field after busy clears and the validation error is rendered. The final unchanged five-case suite passes.

## Retained failures and evidence limits

Original RED reports, native baseline diagnostics, the test-only diagnostic typing failure, and browser failures remain in external temporary evidence. The first expanded server image tests used newly randomized bytes rather than the captured fixture bytes; those failed reports were retained and the fixture was corrected to reuse the exact captured bytes. The first final focus repeat passed four cases and failed the new invalid-name focus assertion; the corrected final repeat passed all five. No failed run is presented as passing.

Source remained frozen while each verification command ran. Synthetic test providers required loopback permission. No dependency install, production deployment or operator data access occurred. Current BlockSuite API documentation was consulted through Context7, with pinned installed source used for the actual text-fit and history behavior: [BlockSuite Store API](https://github.com/toeverything/blocksuite/blob/main/packages/docs/api/@blocksuite/store/classes/Store.md).

The reconciliation endpoint stays within the plan's authenticated service/storage boundary, with expected-account, operation digest, epoch and transaction fencing. No uncovered external integration or additional trust boundary was introduced.

## Scope and next integration

Plan 10-07 is complete within its approved new-board scope. Plan 10-08 owns personal-template management. Whole-phase requirements, cross-engine/native acceptance, the full responsive state matrix and the required final visual audit remain open under their later plans; this summary does not close TPL-01, TPL-02 or ROAD-02 globally.

All unrelated dirty comments, collaboration, durability and planning-state work was preserved. The parent orchestrator owns global STATE, ROADMAP, requirement and defect-ledger synchronization and the final metadata commit.

## Self-Check: PASSED

All four created files exist, all four task commits are ancestors of the recorded final HEAD, and the ledger boundaries/count were measured directly. The final source/test commit contains only the assigned files and necessary integration. Final static, affected unit/server and browser evidence supports this plan's scoped completion.
