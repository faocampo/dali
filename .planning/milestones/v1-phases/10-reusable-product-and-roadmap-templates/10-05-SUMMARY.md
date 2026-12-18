---
phase: 10-reusable-product-and-roadmap-templates
plan: "05"
subsystem: templates-capture
tags: [react, indexeddb, native-canvas, recovery, private-templates]
status: complete
requires:
  - phase: 10-02
    provides: Frozen native capture, omission findings and independent image bytes
  - phase: 10-03
    provides: Creator-private publication, immutable staging and exact receipts
  - phase: 10-04
    provides: Source-aware insertion and durable nonapplication fencing
provides:
  - Strict cross-tab ownership before capture and source-aware insertion transport
  - Reviewed selection and whole-board capture with memory-only draft content
  - Exact original-operation recovery and typed saved-template gallery handoff
affects: [10-06, 10-07, 10-08, 10-09, 10-10]
tech-stack:
  added: []
  patterns: [strict IndexedDB transaction completion, JSON-wire semantic digest, account-generation guards, explicit rejection fence]
key-files:
  created: [src/templates/api.ts, src/templates/api.test.ts, src/templates/pending.ts, src/templates/pending.test.ts, src/templates/TemplateCaptureDialog.tsx, src/templates/templates.css, tests/templates.spec.ts]
  modified: [src/templates/native.ts, src/canvas/BlockSuiteCanvas.tsx, tests/templates-recovery.spec.ts, server/templates/repository.ts, server/templates/templates.test.ts]
key-decisions:
  - Use one strict IndexedDB registry for capture and source-aware insertion identities, replacing insertion session storage.
  - Hash the exact JSON-serialized native payload before claiming its immutable operation.
  - Keep the capture dialog outside writable-only controls while binding its lifetime to its original runtime.
  - Accept omitted derived container bounds while retaining primitive geometry and complete-reference validation.
requirements-addressed: [TPL-02]
requirements-completed: []
requirements-scope: Capture and durable client intent only; full TPL-02 remains open for subsequent plans.
actuals:
  tokens: 17543
  tasks: 2
  commits: 4
commits: 4
plan_head_before: 644bdc7918e17f97358cd0fd6f4a1f5e4d0ba2fb
plan_head_after: 441b1c148c9a19bc4ab4fd5362e2e6c23465905e
duration: 34min measured from first RED commit; preparation excluded
completed: 2026-11-11
coverage:
  - id: D1
    description: Exact minimal intent is durably owned before transport and reconciled without automatic resubmission.
    requirement: TPL-02
    verification:
      - kind: unit
        ref: src/templates/pending.test.ts
        status: pass
      - kind: unit
        ref: src/templates/api.test.ts
        status: pass
      - kind: e2e
        ref: tests/templates.spec.ts
        status: pass
    human_judgment: false
  - id: D2
    description: Reviewed capture preserves native content and publishes private standalone images.
    requirement: TPL-02
    verification:
      - kind: e2e
        ref: tests/templates.spec.ts
        status: pass
      - kind: integration
        ref: server/templates/templates.test.ts
        status: pass
    human_judgment: false
---

# Phase 10 Plan 05: Capture Dialog and Durable Client Intent Summary

**Users can review a frozen selection or whole-board capture and save a private native template, with strict cross-tab ownership and original-operation recovery before another submission.**

## Accomplishments

- Added `TemplatePendingStore` with strict IndexedDB transactions. A claim becomes successful only after transaction completion; quota, abort and existing ownership prevent outgoing mutation. Records contain only version, account, original operation, kind, source/destination/template identities, revisions, epoch and digest. Names, native content and pixels remain in memory. Notifications contain only an invalidation marker; unresolved ownership has no timeout.
- Added `TemplateOperation` states for preparing, submitting, unknown, acknowledged and definitively rejected outcomes. Passive lookup and reconnection refresh status without submission. Deliberate Check status can send the exact rejection fence. Only a matching terminal result resolves the exact journal entry; stale callbacks cannot populate another runtime/account.
- Migrated source-aware insertion recovery from session storage to the same strict registry. The native insertion/history path retains its original atomic apply, echo handling and receipt assertions. Existing recovery tests now inspect the actual minimal IndexedDB records.
- Added the E5 capture dialog and writable-canvas entry: explicit selection/Whole board scope, frozen preview, included-content summary, exclusions, required unchecked omission acknowledgement, preserved name on refresh, 1–120 trimmed Unicode-code-point validation, IME handling, and visible preparation/save errors.
- Locked editing and dismissal during submission or uncertainty. Pre-submit Escape and Discard template draft close the draft; focus returns to the invoker. Initial focus waits for the editable field. The modal uses the fullscreen container when present, contains keyboard focus and isolates canvas input. Read-access loss clears protected content and URLs; its lifetime is bound to the original runtime. Read-authorized editor downgrades can preserve the dialog outside the writable-only toolbar.
- Published required images through immutable server staging and independent template media. The successful native-image browser case proves two owned image records, removal of the completed stage and unchanged source content.
- Retained confirmed template identity and revision in a typed gallery handoff for Plan 10-06.

## Task Commits

| Task | Stage | Commit | Result |
| --- | --- | --- | --- |
| 10-05-01 | RED | `4dab8ea` | Durable ownership, storage failure and passive status behavior |
| 10-05-01 | GREEN | `f7ae976` | Strict registry, exact client operations and native recovery integration |
| 10-05-02 | RED | `8c01012` | Authenticated reviewed capture, omission/name handling and refresh recovery |
| 10-05-02 | GREEN | `441b1c1` | Capture UI, independent image staging and native admission correction |

Four task commits are measured from the persisted plan ledger. Token actuals are realized committed diff characters divided by four, rounded up. Twelve implementation/test files changed. Duration is measured from the first RED commit at 19:35:57 UTC to summary measurement at 20:09:49 UTC; initial preparation is excluded. The parent owns global planning updates and the separate metadata commit.

## Verification

Final implementation candidate: `441b1c148c9a19bc4ab4fd5362e2e6c23465905e`. Tests ran against the actual working tree with the preserved pre-existing changes; those unrelated changes were excluded from the task commits.

| Check | Command | Observed result |
| --- | --- | --- |
| Required task 1 postcommit tracer | `npm test -- src/templates/pending.test.ts src/templates/api.test.ts` | 11/11 passed on `f7ae976` before task 2 implementation |
| Final client regression | `npm test -- src/templates` | 32/32 across four files, zero skips; includes the final 12 operation/storage cases |
| Final server regression | `npm run test:server -- server/templates/templates.test.ts server/templates/receipts.test.ts server/templates/insertion.test.ts server/storage/template-backup.test.ts server/storage/backup.test.ts server/storage/restore.test.ts --maxWorkers=1` | 116/116 across six files, zero skips, 53.05 seconds |
| Final production browser gate | `DALI_TEST_PORT_OFFSET=600 npm run test:browser -- tests/templates.spec.ts tests/templates-native.spec.ts tests/templates-recovery.spec.ts tests/templates-capture.spec.ts --project=prod --workers=1 --grep '@10-01\|@10-02\|@10-04\|@10-05'` | 13/13, zero skips, 1.2 minutes on the final unchanged candidate |
| Static checks | `npm run typecheck`; `npm run typecheck:server`; `git diff --check` | Passed |
| Rendered review | Synthetic desktop 1440px and mobile 390px captures; overflow and initial focus assertions | Inspected; field/control styling matches existing tokens and narrow content fits |
| Impeccable detector | Changed capture component and stylesheet | Empty finding list |

The five new browser cases cover private save and unchanged source content; omission acknowledgement, Unicode/IME editing, refresh and focus restoration; unknown-operation recovery after reload; actual same-account tabs, IndexedDB quota failure and passive reconnection; and complete required-image staging. Existing native capture, cropped image companions, hidden descendants, peer content, Undo/Redo, late echo and navigation recovery remain in the combined gate. Production browser startup built the candidate successfully; existing chunk-size/dynamic-import warnings remain.

## TDD Gate Compliance

- Task 1's actual target asserted one outgoing original mutation and observed zero before implementation. Its targeted TAP report passed the runtime classifier with `RED_EVIDENCE_OK`, then the RED commit preceded GREEN. The initial aggregate report contained a multiline diagnostic rejected by the classifier; it was retained and replaced by an actual targeted rerun, without editing its output.
- Task 2's authenticated browser reached the intended missing Save as template control assertion. An actual JUnit rerun passed the classifier with `RED_EVIDENCE_OK`; its RED commit preceded UI implementation.
- The native-geometry integration regression additionally reproduced HTTP 400 instead of 201 before the narrow validator correction. Final selected server/client/browser suites have no skipped tests. Targeted RED discovery skips are confined to the historical RED evidence.

## Deviations from Plan

1. **[Rule 2 — Critical integration] Unified existing insertion ownership.** The orchestrator extended ownership to `src/templates/native.ts` (native insertion transport) and `tests/templates-recovery.spec.ts` (original-operation browser recovery). The session-only registry was replaced by strict IndexedDB claims and asynchronous recovery reads. Commit: `f7ae976`.
2. **[Rule 1 — Bug] Hash the transmitted native representation.** Native optional properties can exist with `undefined` values, which JSON transport omits. Hashing the in-memory object produced a different receipt digest. Preparation now normalizes the wire representation before hashing; the focused regression and real unknown-save lookup pass. Commit: `441b1c1`.
3. **[Rule 1 — Bug] Admit native derived geometry.** Actual captured groups, mind maps and connectors omit persisted `xywh`, because their bounds derive from children/endpoints. The orchestrator authorized the narrow server validator/test extension. Those three kinds can omit bounds; provided bounds still require finite nonnegative geometry, primitive bounds remain mandatory, and unresolved references still reject. Publication, staging, insertion and verified backup/restore regressions pass. Commit: `441b1c1`.

No dependencies were installed, no new architecture approval was required, and no authentication gate occurred. The pre-existing comment-control effect remains unstaged; unrelated source changes and dirty JSON planning state were preserved.

## Retained Failed Evidence

- The first capture run saved successfully but failed its privacy assertion because the test omitted the expected-account header. That header was supplied while retaining the required 404 denial. The first omission fixture attempted an unadmitted direct live mutation; a subsequent native drawing fixture raced its unfinished action. The final fixture selects a known admitted native connector and endpoint, preserving the omission, IME, name, refresh and dismissal assertions.
- The first unknown-save recovery exposed the wire-digest discrepancy described above. Its original 409 and failure remain retained; the corrected recovery passes.
- The expanded gate initially passed 11/13. The new staged-image case exposed the derived-bounds validator bug. An existing held-response test also observed zero local Undo entries instead of one. That history test passed unchanged in the focused diagnostic and both subsequent combined runs. No deterministic cause was established for the history failure.
- The next combined run passed 12/13, including all five new capture cases and the held-response case. The older cropped-image regression timed out at 120 seconds and reported context-close failure during cleanup. The available report does not establish whether every preceding assertion completed. No timeout or assertion was weakened.
- The single authorized unchanged full repeat passed 13/13. The previous history failure and cropped-image timeout remain historical failed evidence with unresolved causes; this final passing run establishes the recorded candidate result without claiming either intermittent cause was fixed.

Raw reports, classifier records, failed context and synthetic screenshots are retained in local ignored/temporary evidence outside publishable planning content.

## Known Stubs and Planned Integration

- **Intentional Plan 10-06 handoff:** `src/canvas/BlockSuiteCanvas.tsx` (capture entry and gallery event) dispatches `dali:open-template-gallery` with `TemplateGalleryHandoff` from `src/templates/api.ts` (typed saved identity): `{ tab: 'mine', templateId, revision }`. The visible Open My templates action closes capture after this callback; the gallery/event consumer belongs to Plan 10-06. That integration remains open and must be connected before phase completion. Parent-owned defect-ledger bookkeeping is requested for this seam.
- **Preserved native proof compatibility:** the existing source-less selected-capture proof remains until Plan 10-06 replaces the production Templates entry with source-aware gallery calls. This boundary was explicitly retained by the orchestrator. Capture publication and source-aware insertion use strict durable ownership; the older proof path is not evidence for personal-gallery insertion completion.

These are explicit next-plan boundaries. Full TPL-02 remains open. Native physical fullscreen/IME interaction, cross-engine behavior and whole-phase human/visual acceptance remain later verification obligations; the current browser evidence is the production Chromium project.

## Threat Review and Next Plan Readiness

No new endpoints, packages or durable server schema were introduced. Minimal account-scoped storage, runtime callback guards, preview URL cleanup, strict claims and exact receipt matching address T-10-10/T-10-11 within the declared trust boundaries. The narrow existing-envelope validation change is covered by positive native capture and negative geometry/reference tests.

Plan 10-06 can consume the typed gallery event and confirmed identity; later template-management plans can reuse the registry/status lifecycle. Global ROADMAP/STATE updates remain parent-owned. No deployment, external identity-provider approval or broader milestone acceptance is claimed.

React effect cleanup documentation ([React — Synchronizing with Effects](https://react.dev/learn/synchronizing-with-effects)), consulted through Context7, informed stale asynchronous callback handling. The approved E5 contract and existing Dali token/control implementation supplied the visual authority.

## Self-Check: PASSED

All seven created implementation/test files and this summary exist. All four task commits are ancestors of the recorded implementation head. The measured count and before/after heads match the persisted plan ledger. No task commit deletes tracked files. Stub scans found the explicitly documented next-plan gallery/proof boundaries and no additional implementation placeholders. The original unrelated comment-control hunk remains the only unstaged canvas diff.
