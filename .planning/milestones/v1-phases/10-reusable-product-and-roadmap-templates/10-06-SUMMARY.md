---
phase: 10-reusable-product-and-roadmap-templates
plan: "06"
subsystem: templates
tags: [react, blocksuite, yjs, templates, gallery, native-canvas]
status: complete
requires:
  - phase: 10-05
    provides: Reviewed private template capture and typed gallery handoff
provides:
  - Five approved editable exercises and preserved legacy starters in a canonical shared catalog
  - Searchable Built-in and My templates gallery with actual previews and deliberate reviewed insertion
  - Real gallery coverage for native composition, capture, private assets and pending insertion recovery
affects: [10-07, 10-08, template-verification]
tech-stack:
  added: []
  patterns:
    - Shared pure canonical envelopes and deterministic content digest across server and client
    - Fresh reviewed-version and asset validation before authenticated insertion
    - Native menu and editing-operation completion before test selection changes
key-files:
  created:
    - src/templates/catalog.ts
    - src/templates/TemplateGallery.tsx
    - src/templates/TemplateDetail.tsx
    - src/boards/template-catalog.test.ts
    - tests/templates-catalog.spec.ts
    - tests/templates-gallery.spec.ts
  modified:
    - src/boards/templates.ts
    - src/templates/templates.css
    - src/templates/native.ts
    - src/canvas/BlockSuiteCanvas.tsx
    - server/templates/insertion.ts
    - server/templates/insertion.test.ts
    - server/templates/repository.ts
    - server/templates/templates.test.ts
    - tests/templates-fixtures.ts
    - tests/templates-native.spec.ts
    - tests/templates-capture.spec.ts
    - tests/templates-recovery.spec.ts
    - tests/templates.spec.ts
key-decisions:
  - The server admits built-ins only through its canonical catalog; production proof exceptions and source-less insertion were removed.
  - Preview failure permits validated content, while unavailable required image bytes block insertion.
  - Personal management renders only with an implemented callback; Plan 10-08 owns that integration.
requirements-addressed: [TPL-01, TPL-02, ROAD-01, ROAD-02]
requirements-completed: []
coverage:
  - id: catalog
    description: Five approved exercises and legacy starters insert independently; roadmap native edits survive reload
    requirement: ROAD-02
    verification:
      - kind: unit
        ref: src/boards/template-catalog.test.ts
        status: pass
      - kind: e2e
        ref: tests/templates-catalog.spec.ts
        status: pass
    human_judgment: false
  - id: gallery
    description: Read-only review, active-tab search, actual previews and exact-version deliberate insertion
    requirement: TPL-01
    verification:
      - kind: e2e
        ref: tests/templates-gallery.spec.ts
        status: pass
      - kind: e2e
        ref: tests/templates-native.spec.ts
        status: pass
    human_judgment: false
  - id: capture-handoff
    description: Saved private templates open with focused cards and preserve native content and independent image bytes
    requirement: TPL-02
    verification:
      - kind: e2e
        ref: tests/templates-capture.spec.ts
        status: pass
      - kind: e2e
        ref: tests/templates.spec.ts
        status: pass
    human_judgment: false
actuals:
  tokens: 27360
  tasks: 2
  commits: 5
commits: 5
plan_head_before: ab3302044b040f1cba794ec0030d9291fdc504cc
plan_head_after: 87ed5ee69773e22db7c7489fa9125fa1936dbbcb
duration: 85min
completed: 2026-11-11
---

# Phase 10 Plan 06: Canonical editable exercises and reviewed template gallery

**Five approved product exercises and legacy starters now share an actual-preview gallery with private saved templates, exact-source insertion, and native roadmap editing verified through reload.**

## Accomplishments

- Added customer roles; PMF jobs, pains and gains; assumptions and findings; five-stage design sprint; and ordinary-object Now/Next/Later roadmap compositions with editable instructions and synthetic examples. Blank, Brainstorm, Mood Board and Storyboard remain available.
- Separated baseline-only board history reset from reusable template seeding. Built-in envelopes and content digests are shared by the client and server, with negative checks for unknown identities, altered versions, altered source digests and incompatible deltas.
- Implemented the compact Built-in/My templates gallery, active-tab search, settled counts, Back/query preservation, reset on reopen, keyboard tabs, responsive layout, actual thumbnails, textual detail and fullscreen portal. Browsing and previewing preserve board bytes and history.
- Added deliberate current-source insertion with fresh reviewed-version, asset and authority checks. Changed versions require fresh review; deleted personal entries return to the list with stable focus. Required media failure blocks insertion; thumbnail rendering failure retains validated insertion capability.
- Connected saved capture to My templates and focus on the saved card. Preserved pending insertion checks, original-operation recovery, independent image ownership, exact acknowledged IDs, one Undo, peer content and save-status distinction.
- Replaced the production proof entry and removed its native/server bypasses. Existing native, capture and recovery acceptance cases now use actual private publication and the gallery.

## Task commits and TDD gate compliance

| Task | RED | GREEN | Evidence |
| --- | --- | --- | --- |
| 10-06-01 canonical exercise catalog | `3525a85` | `2931d27` | Actual missing-exercise assertion classified from JUnit; unit tracer passed and was rerun 3/3 after commit before expansion. |
| 10-06-02 reviewed gallery | `73afe7d` | `87ed5ee` | Authenticated Templates activation failed the missing-dialog assertion before implementation; final gallery and integrated browser gates passed. |

Both tasks used real executable RED evidence. Initial report-format classification and sandbox listener failures were distinguished from actual behavior failures. Raw evidence remains outside the public repository.

The persisted ledger measures five commits between the recorded boundaries. This includes the intervening parent documentation synchronization commit `ee2433b`; four commits belong to the task RED/GREEN sequence. Actual token cost is `ceil(109440 changed-diff characters / 4) = 27360` across the 19 owned source/test files. Elapsed time is approximately 85 minutes from the first classified RED evidence through completion, including the checkpoint and approved retry.

## Verification

| Verification | Final result |
| --- | --- |
| `npm run typecheck` | Passed on final source. |
| `npm run typecheck:server` | Passed on final source. |
| `npm test -- src/templates src/boards/template-catalog.test.ts` | 35/35 passed across five files. |
| `npm run test:server -- server/templates/templates.test.ts server/templates/insertion.test.ts --maxWorkers=1` | 21/21 passed after removing proof exceptions; includes explicit rejection of the old proof ID. |
| Earlier six-file template, receipt, insertion, backup and restore regression | 118/118 passed. The later affected-server run above covers the final boundary change. |
| Catalog browser with `--repeat-each=2` | 2/2 passed without instrumentation. |
| Combined gallery/catalog/native/capture/recovery/capture-dialog browser run | 16/16 passed with port offset 600 and one worker, in 1.7 minutes. |
| Staged whitespace and added-line privacy review | Passed before the task commit. |
| Desktop and narrow screenshot inspection | Actual preview compositions contained at 1280px and 390px, without horizontal overflow. Synthetic evidence is outside the repository. |

The combined command was:

```text
DALI_TEST_PORT_OFFSET=600 npm run test:browser -- tests/templates-gallery.spec.ts tests/templates-catalog.spec.ts tests/templates-native.spec.ts tests/templates-capture.spec.ts tests/templates-recovery.spec.ts tests/templates.spec.ts --project=prod --workers=1
```

All eight nonblank built-ins insert through their real detail action. The roadmap test changes Unicode text, shape position, goal color, icon color and arrow thickness through native controls, then verifies the exact saved graph after reload. That complete workflow passed four consecutive runs, including the final combined suite.

## Deviations and repaired integration issues

1. **[Rule 2 — Missing critical validation] Canonical server admission.** Added the shared catalog boundary and negative tests in the insertion service. Removed the old production proof ID exception and source-less insertion branch. No new endpoint or dependency was introduced.
2. **[Rule 1 — Native compatibility] Connector endpoint property.** Corrected the catalog to the pinned native `rearEndpointStyle` property after actual gallery insertion rejected the earlier property. All eight catalog insertions now pass.
3. **[Rule 1 — Native compatibility] Captured brush pressure and geometry.** Actual capture produced finite three-component points with pressure. Validation now admits length two or three, bounds pressure to [0,1], and retains invalid length/type/nonfinite rejection. Replay transforms stored relative points into native creation coordinates so the constructor restores exact bounds and relative pressure points. The browser proves both original and copied strokes retain exact coordinates and pressure.
4. **[Rule 1 — Preview layout] Contained actual compositions.** Screenshot inspection exposed cropped thumbnails; contained positioning now preserves the complete native composition at desktop and narrow widths.
5. **[Rule 3 — Acceptance integration] Real gallery fixtures and native editing sequence.** Adapted existing proof-based tests to actual private publication and gallery insertion while retaining graph/media/history/recovery assertions. The roadmap test now finishes each prior gesture, explicitly closes native color menus and uses the thickness control's input-commit contract. It retains native keyboard replacement and exact model assertions.

## Checkpoint, approved retry and retained evidence

The integrated roadmap text check initially failed after correct editor targeting and selection. Execution paused at the bounded workflow retry checkpoint. The user explicitly approved Fix and retry. `10-06-EXECUTION.md` preserves the original checkpoint and subsequent resolution.

Renewed diagnostics observed the native input handler reaching Y.Text operations and a successful run where the expected object's live reservation admitted both mutations. The final test fixes menu/gesture sequencing and immediate thickness Enter/blur interaction. No mutation-guard or production input change remains. Those traces support the corrected harness sequencing; they do not establish a separate production guard defect.

Earlier failed runs and the final passing logs remain retained outside the repository. An existing cropped-image case intermittently timed out at an unstable/detached Crop control, then passed in the final combined suite. Its cause remains unknown. Earlier held-response Undo-count evidence from the prior plan is also retained by the orchestrator. No assertion was removed to classify these runs as passing.

## Scope and next integration

This plan completes the shared canvas gallery and its insertion path. Plan 10-07 owns new-board/library entry integration. Plan 10-08 owns personal template management; the gallery exposes a typed optional callback and renders Actions only when that behavior is provided. These are explicit later-plan boundaries, with no visible inert controls. Completion here does not assert verification of the phase's entire 42-state UI inventory.

The final stub scan found no blocking placeholder UI or unimplemented source in this plan's completed scope. The server changes stay within existing authenticated endpoints and source validation boundaries. Unrelated dirty work and the preexisting canvas comment-entry effect were preserved outside task staging. The parent orchestrator owns global STATE, ROADMAP, requirement and defect-ledger updates.

## Self-Check: PASSED

The four task commits are ancestors of the recorded final HEAD. All created source/test files exist. The ledger boundaries and five-commit count were measured directly. Final static, affected server, unit and browser evidence supports this plan's scoped completion.
