---
phase: 10-reusable-product-and-roadmap-templates
plan: "08"
subsystem: templates
tags: [react, sqlite, templates, recovery, accessibility]
status: complete
requires:
  - phase: 10-07
    provides: Reviewed private templates, independent board copies and minimal operation recovery
provides:
  - Creator-scoped revision-bound rename, replacement and deletion
  - Atomic replacement assets and deletion of obsolete live template bytes
  - Accessible management dialogs with preserved drafts, deliberate confirmation and original-operation recovery
affects: [10-09, 10-10, 10-11, template-verification]
tech-stack:
  added: []
  patterns:
    - Existing template publication transaction handles all creator mutations
    - Management operations share an atomic per-template pending exclusion across mutation kinds
    - List refresh preserves unrelated focus and removes known-deleted cards before preview remount
key-files:
  created:
    - server/templates/management.test.ts
    - src/templates/TemplateManagementDialog.tsx
    - tests/templates-management.spec.ts
  modified:
    - server/templates/routes.ts
    - server/templates/repository.ts
    - src/templates/TemplateCaptureDialog.tsx
    - src/templates/TemplateGallery.tsx
    - src/templates/api.ts
    - src/templates/pending.ts
    - src/templates/templates.css
key-decisions:
  - Reuse the existing authenticated endpoint, schema, image staging and receipt transaction for management.
  - An unresolved management operation blocks competing mutation kinds for that account and template.
  - Replacement reuses the frozen capture preview and explicit omission acknowledgement.
requirements-addressed: [TPL-02]
requirements-completed: []
coverage:
  - id: revision-bound-management
    description: Creator mutations bind semantic digest, expected revision, current source authority and minimal recovery receipts
    requirement: TPL-02
    verification:
      - kind: integration
        ref: server/templates/management.test.ts
        status: pass
    human_judgment: false
  - id: template-live-byte-lifetime
    description: Replacement and deletion remove obsolete live template bytes while independent board-owned bytes survive
    requirement: TPL-02
    verification:
      - kind: integration
        ref: server/templates/management.test.ts
        status: pass
    human_judgment: false
  - id: accessible-template-management
    description: Cancel, Unicode validation, safe deletion focus, frozen reviewed replacement, stale review and original-request recovery
    requirement: TPL-02
    verification:
      - kind: e2e
        ref: tests/templates-management.spec.ts
        status: pass
    human_judgment: false
actuals:
  tokens: 19888
  tasks: 2
  commits: 4
commits: 4
plan_head_before: b9d52b5f1038c80d7fd6f9248199dc4fd25d6922
plan_head_after: 38a1c7deca8948d3b80a481f1a5a445f57a1f96d
duration: 21min
completed: 2026-11-11
---

# Phase 10 Plan 08: Personal template management Summary

**Creators can rename, replace reviewed content, and deliberately delete personal templates through revision-bound transactions, with independent existing copies and recoverable original operations.**

## Accomplishments

- Extended the existing authenticated template endpoint and publication transaction to rename, replace and delete. Current creator identity, recovery epoch, expected revision, semantic digest and durable-write admission govern publication. Replacement repeats current source-board write authority after awaited work. Two-tab stale changes and changed semantics under the same operation ID are rejected.
- Kept trimmed names at 1–120 Unicode code points without truncation or a uniqueness constraint. UI validation preserves attempted input, including invalid overlong Unicode values. Rename changes the name and revision only; replacement preserves the saved name.
- Reused complete image staging for replacement. Publication atomically installs the reviewed envelope and owned assets, removes superseded live template assets, increments revision and records a minimal outcome. Deletion cascades live template content/media removal while independent board-owned bytes remain readable. Completed receipts retain only identities, digest and outcomes; storage validation accepts the resulting records.
- Connected sibling personal-card Actions controls to Rename template, Replace content and Delete template. Library-only replacement is disabled beside the approved editable-board guidance. Replacement reuses selection or Whole board capture, frozen preview, explicit omission acknowledgement, name preservation, and Keep current content cancellation.
- Added the compact management dialog with persistent name labeling, IME-safe submission, exact consequence text, safe initial Keep template focus, cancellation without writes, and action-specific progress. Confirmed deletion restores focus to a surviving card or the My templates tab. Remote refresh preserves unrelated search focus.
- Reused TemplateOperation for all mutations. Receipt acceptance checks the original operation and exact target/revision. IndexedDB claims exclude competing management kinds atomically for one account/template. Uncertain actions freeze fields and closing; deliberate Check status reconciles the original operation. Reload followed by a competing Delete action resumes the original uncertain rename, with no second mutation sent.
- Stale rename preserves the attempted name and renders the latest preview before another explicit submission. Stale replacement offers Review latest preview and disables publication of its stale capture. Known-deleted detail is removed from the local list before returning to the gallery, preventing a redundant failed preview request.

## Task commits and TDD gate compliance

| Task | RED | GREEN | Observed gate |
| --- | --- | --- | --- |
| 10-08-01 — Revision-bound management API | `e780572` | `a4886c6` | Six new server cases failed on absent management behavior. The named rename assertion expected 200 and received 400. The unchanged JUnit report classified RED_EVIDENCE_OK; all six passed after implementation, including a post-commit tracer rerun. |
| 10-08-02 — Accessible management workflows | `6661a12` | `38a1c7d` | The authenticated personal gallery lacked Actions. An explicit visibility assertion failed, and the unchanged JUnit report classified RED_EVIDENCE_OK. Final management and adjacent workflow regression passed 11/11. |

Both accepted RED results were semantically inspected. The target tests executed and failed on the intended missing behavior. The initial browser timeout was retained separately and did not authorize implementation. No separate refactor commit was needed. Narrow Git staging and commits were performed by the orchestrator because this worker could not write the Git index.

The persisted plan ledger measures four commits across the recorded boundaries. Actual cost is `ceil(79550 realized diff characters / 4) = 19888` over ten source/test files. Duration is approximately 21 minutes from initial test-file creation through final source publication; context loading precedes that interval.

## Verification

| Check | Observed result |
| --- | --- |
| Management server tests | 6/6 passed; repeated after the tracer commit. |
| Serialized affected template and backup server regression | 42/42 passed across five files. |
| Client templates and catalog regression | 35/35 passed across five files. |
| Browser management plus gallery and new-board regression | Final corrected run 11/11 passed, one worker, production Chromium, 52.3 seconds. |
| Browser and server TypeScript checks | Passed on their final relevant source candidates. |
| Whitespace, narrow staged privacy review and stub scan | Passed; no blocking stub or file deletion. |
| Impeccable mechanical detector | Empty findings array for the changed management/capture/gallery surfaces and styles. |

Commands:

```text
npm run test:server -- server/templates/management.test.ts --maxWorkers=1
npm run test:server -- server/templates/management.test.ts server/templates/templates.test.ts server/templates/receipts.test.ts server/templates/new-board.test.ts server/storage/template-backup.test.ts --maxWorkers=1
npm test -- src/templates src/boards/template-catalog.test.ts
npm run typecheck
npm run typecheck:server
DALI_TEST_PORT_OFFSET=600 npm run test:browser -- tests/templates-management.spec.ts tests/templates-gallery.spec.ts tests/templates-new-board.spec.ts --project=prod --workers=1
git diff --check
```

The six management browser cases verify cancellation without changes, overlong Unicode input retention, trimmed rename, safe delete focus and cancellation, post-delete focus, library replacement guidance, whole-board preview, frozen selected scope, omitted external-connection acknowledgement, unchanged existing canvas graph, stale-name preview/review, lost-response locking, reload recovery of the original operation despite a competing action, and remote-update preservation of search focus. Adjacent cases preserve gallery revision/deletion handling, independent new-board baseline history and creation recovery.

Actual synthetic delete-dialog screenshots were inspected at 1280×800 and 390×844. Consequence text and both actions remain visible; the narrow layout stacks actions without horizontal overflow. The existing design system and approved E6 dialog composition were preserved. The full phase responsive/cross-engine matrix and final Impeccable audit remain assigned to later plans; these screenshots establish only the inspected views.

## Deviations and retained failures

1. **[Rule 2 — Necessary operation integration] Shared API and journal.** Extended the existing API preparation and pending store beyond the plan's primary file list. These changes are required for semantic management digests, exact target/revision receipt acceptance and competing-kind exclusion. No new dependency, table or service boundary was introduced.
2. **[Rule 1 — Gallery deletion regression] Removed-card preview remount.** The first combined browser run passed 10/11. Keeping cards rendered during refresh caused a known-deleted detail to briefly remount its thumbnail after returning to the list, producing a second 404 and failing the unchanged strict runtime-error expectation. Filtering that known-deleted ID before returning fixed the regression. The full unchanged 11-case rerun passed.
3. **RED evidence storage adjustment.** Raw reports include automatic machine metadata. The repository privacy boundary requires external retention, while the CLI wrapper requires evidence inside the project. The orchestrator directed use of the installed pure `classifyRedEvidence` and `buildRedEvidenceRecord` functions on unchanged externally retained records. Both returned RED_EVIDENCE_OK. The containment wrapper, reports and assertions were not altered; the storage deviation is explicit.

The initial server test scaffold had unused copied imports; its TypeScript failure was retained and corrected before the RED commit. The first browser attempt waited on a missing Actions click until the 120-second test timeout, then encountered browser-context cleanup failure. That report was invalid RED evidence. The explicit visibility rerun produced the intended assertion failure and accepted classification. Initial three-case and expanded five-case GREEN runs passed before final regression expansion. The failed 10/11 combined run remains retained alongside the final corrected 11/11 result.

Raw reports, classifier records/verdicts, logs and synthetic screenshots remain in external temporary evidence. Source stayed frozen during each verification run. Synthetic OIDC/browser servers required loopback permission. Existing bundler chunk/dynamic-import and Node localStorage warnings remain outside this task; no unsupported claim of their resolution is made.

## Decisions and implementation references

The approved D10-S1 storage contract and E6/E7 interaction contract were followed. Current documentation was consulted through Context7 for synchronous transaction rollback and React modal/focus lifecycle:

- better-sqlite3 API ([https://github.com/wiselibs/better-sqlite3/blob/v13.0.3/docs/api.md](https://github.com/wiselibs/better-sqlite3/blob/v13.0.3/docs/api.md)).
- React — Synchronizing with Effects ([https://github.com/reactjs/react.dev/blob/main/src/content/learn/synchronizing-with-effects.md](https://github.com/reactjs/react.dev/blob/main/src/content/learn/synchronizing-with-effects.md)).

The existing authenticated service/storage trust boundaries cover these changes. T-10-16 and T-10-17 mitigations have revision/digest and asset-lifetime evidence. No additional external endpoint or unmodeled trust boundary was introduced.

## Scope and handoff

Plan 10-08 is complete within its personal-management scope. Whole-phase TPL-02 acceptance remains open, along with the later lifecycle, durability and full UI/native verification obligations. No production deployment, operator acceptance or full milestone completion is claimed.

All unrelated dirty comments, collaboration, durability and planning-state work was preserved. The orchestrator owns global STATE, ROADMAP, requirements and defect-ledger synchronization and the final summary metadata commit.

## Self-Check: PASSED

All three created files exist. All four task commits are ancestors of the recorded final HEAD. The ledger boundaries, four-commit count and realized diff size were measured directly. Final source/test publication contains the ten owned files, with no repository file deletion. Relevant server, client, browser and static evidence supports the scoped result.
