---
phase: 01-editable-canvas-and-image-portability
fixed_at: 2026-10-07T18:31:00Z
review_path: .planning/phases/01-editable-canvas-and-image-portability/01-REVIEW.md
iteration: 1
findings_in_scope: 3
fixed: 3
skipped: 0
status: all_fixed
independent_recheck: passed
independently_verified_at: 2026-10-07
independently_verified_revision: ef2879c5dcc84eb60729894ccdb0190771e75f8f
---

# Phase 1: Code Review Fix Report

## Independent verification closure — 2026-10-07

**Current disposition:** CR-04, CR-05 and WR-01 are independently verified closed at `ef2879c`. The source re-review is clean, and actual browser behavior now supplements the fixer's mocked unit evidence. No new human acceptance or risk waiver was recorded.

| Finding | Independent runtime evidence | Status |
|---|---|---|
| CR-04 | Held real PNG encoding and final authorization, changed native document, observed zero stale downloads, error and refreshed 300×100 preview, then decoded red-pixel retry. Both cases pass in Chromium/Firefox/WebKit. | VERIFIED CLOSED |
| CR-05 | Actual downloaded PDF parsed after PNG 4× → PDF switch at DPR 1/2: one 841.89×595.28-point A4 page and 150×75-point artwork transform in its serialized stream. Both cases pass in all three engines. | VERIFIED CLOSED |
| WR-01 | Actual Close and parent Header unmount abort pending authorization; releasing the real response produces zero late downloads, followed by successful reopened PNG export in each engine. Source and integrated unit evidence also cover the ten-second headers/body deadline. | VERIFIED CLOSED |

The six permanent [export-refresh.spec.ts](../../../../tests/export-refresh.spec.ts) (export race, cancellation and PDF serialization regressions) cases pass in all three production engines: **18/18**. Another 31 Phase 1 Chromium capability cases and one bounded allocation probe pass, totaling **50/50** browser cases; eight named export-plan unit cases, updated TypeScript and whitespace checks also pass. Full commands, failed browser-launch attempts and limits are preserved in [01-VERIFICATION.md](01-VERIFICATION.md) (independent bounded runtime refresh). Application source is unchanged from the integrated fixes; only synthetic test coverage and reports were added.

The following initial fixer disposition is dated historical evidence from before independent verification. Its “requires human verification” wording is superseded for these three findings by the observed runtime evidence above; all earlier findings and failed attempts remain preserved.

## Initial fixer disposition — 2026-10-07, before independent verification

Current refresh pass 1 fixes CR-04, CR-05 and WR-01. Each has an atomic commit. All three change logic and retain status **fixed: requires human verification** pending the independent review and verification pass.

## Fixed Issues

### CR-04: Reject stale presentation downloads

**Commit:** `1ff98d4`
**Files modified:** `src/canvas/export-board.ts`, `src/canvas/presentation-export.ts`, `src/canvas/export-dispatch.test.ts` (new focused regression file).

The raster result exposes its synchronous captured-host/document/selection assertion. PNG and PDF callers invoke it after encoding and immediately after final authorization before dispatch. Existing access assertions remain. Controlled encoder and authorization promises reject revision changes with zero downloads; a fresh retry succeeds.

### CR-05: Preserve PDF physical geometry

**Commit:** `fffc248`
**Files modified:** `src/canvas/export-board.ts`, `src/canvas/presentation-export.ts`, `src/canvas/export-dispatch.test.ts`.

PDF tiling and points conversion use the actual raster scale. World-unit tile sizes are rounded before scaling so pagination remains stable. The PDF export path selects explicit 1x rendering, independent of hidden PNG scale/plan settings. A 200 by 100 object yields 150 by 75 points at DPR 1/2 and raster scale 1/4. A 2200 by 1600 object yields nine pages at both scales and both DPR values.

### WR-01: Bound authorization and cancel dismissed exports

**Commit:** `ef2879c`
**Files modified:** `src/canvas/export-board.ts`, `src/header/ExportDialog.tsx`, `src/canvas/export-dispatch.test.ts`.

Each authorization has a ten-second deadline covering headers and body consumption, plus an abort race and fetch signal. The dialog owns a per-operation controller, guards duplicate submission, aborts on close/unmount and avoids state updates after cancellation. Every dispatch checks cancellation and access synchronously. Timeouts produce a recoverable error and refreshed preview through the existing error path.

## Verification

Per-fix verification ran in the **isolated review-fix worktree** using the main checkout's installed dependencies; no dependency symlink or database was created. After fast-forward integration to `ef2879c`, ordinary `npm run typecheck` and the same 14 focused tests also **passed in the main checkout**. The temporary worktree, merged branch and recovery sentinel were cleaned up; existing planning changes were preserved.

- Tier 1: affected source sections and surrounding code reread for each finding.
- Static: full TypeScript check passed before each atomic commit using an external temporary config extending the worktree config and mapping BlockSuite declaration paths to the existing main installation. Initial ordinary `npm run typecheck` failed because worktree-relative declaration paths found no local dependencies and TypeScript traversed upstream raw sources; no source/config change was made to mask this environment failure. The integrated checkout's standard typecheck subsequently passed.
- `npm test -- src/canvas/export-dispatch.test.ts src/canvas/export-board.test.ts`: **14 passed** (12 new focused cases, 2 existing access regression cases). Earlier per-fix runs passed 4 and 7 tests.
- New coverage: held encoder revision change plus retry; held final authorization revision change; DPR 1/2 and raster 1/4 PDF dimensions/page count; prior PNG 4x to PDF options; first/final authorization headers/body deadlines with abort and retry; first/final authorization cancellation with delayed response release; cancellation during encoding.
- `git diff --check`: passed. Scoped source diffs, test fixtures and outgoing commits reviewed for public-repository privacy.
- Existing tests were preserved. No browser, full-suite, PDF serialization/pixel fidelity, native collaboration or actual dialog close/unmount runtime claim is made by these mocked unit tests. Parent independent verification should exercise actual dialog error/preview/retry and close/unmount behavior on fresh synthetic storage.
- Historical failure evidence, approved deferrals and the source review are unchanged.

No findings skipped. Report remains uncommitted for the orchestrator.

## Prior fix report (verbatim archive)

````markdown
---
phase: 01-editable-canvas-and-image-portability
fixed_at: 2026-09-11T20:19:00Z
review_path: .planning/phases/01-editable-canvas-and-image-portability/01-REVIEW.md
iteration: 1
findings_in_scope: 5
fixed: 5
skipped: 0
status: all_fixed
independent_recheck: pending
---

# Phase 1: Code Review Fix Report

Five assigned findings have individual commits. The three review blockers and two security follow-ups are implemented; independent review remains pending. Logic changes retain the fixer classification **fixed: requires human verification**.

## Fixed issues

### CR-01: Preserve native placement during image edits

**Commit:** `9200c6c`
**Status:** fixed: requires human verification
**Files:** `src/canvas/image-visual-edits.ts`, `tests/image-visual-edits.spec.ts` (new regression file).

Recover uncropped geometry from current native placement and previous crop settings before subsequent adjustments and reset. The inspector geometry writer uses the same inverse calculation. Regression drives actual native move/resize handles, adjusts brightness, then resets and checks the restored extent.

### CR-02: Independent history for copied images

**Commit:** `807866d`
**Status:** fixed: requires human verification
**Files:** `src/canvas/image-visual-edits.ts`, `src/canvas/arrangement.ts`, `tests/image-visual-edits.spec.ts`.

Lookup only returns records owned by the requested image. Native duplication and legacy source remapping reconcile independent records before an owner's history changes, preserving base pixels and deriving each image's placement. Copy only persisted schema values, excluding BlockSuite reactive signals. Regression invokes the actual Duplicate action, adjusts and resets the copy, verifies the original remains unchanged, and then resets the original independently.

### CR-03: Use native image geometry for rotation

**Commit:** `3d5c79d`
**Status:** fixed: requires human verification
**Files:** `src/canvas/image-visual-edits.ts`, `src/canvas/SelectionInspector.tsx`, `tests/image-visual-edits.spec.ts`.

Read native `xywh` for edit base capture, replacement sizing and inspector geometry. Preserve fractional coordinates in the inspector. Visual bounds still position controls. Regressions at 90° and 37° verify geometry apply, brightness, transformed crop offsets, reset and replacement aspect ratio.

### T03SIZE: Bound all exposed image input routes

**Commit:** `a569c05`
**Status:** fixed
**Files:** `src/canvas/image-input.ts`, `src/canvas/image-visual-edits.ts`, `src/canvas/SelectionInspector.tsx`, `tests/image-import.spec.ts`, `tests/image-visual-edits.spec.ts`.

Plain-text SVG documents enter the supported-format rejection path before native rasterization. Replacement reuses PNG/JPEG header preflight and decoded dimension validation, retaining the 16 MiB, 16 megapixel and 8192-pixel-per-side budgets. The adapter returns validated dimensions, avoiding another decoding allocation. Regressions verify rejection before decoding, retained edited pixels/history, successful retry, and ordinary text/native object clipboard behavior.

### T03RACE: Guard replacement after asynchronous work

**Commit:** `010a276`
**Status:** fixed: requires human verification
**Files:** `src/canvas/image-input.ts`, `src/canvas/image-visual-edits.ts`, `src/canvas/SelectionInspector.tsx`, `tests/image-visual-edits.spec.ts`.

Replacement captures its host/store/image identity and checks current board, connectivity, editability and source identity after validation and again after blob storage. The final check and model transaction have no asynchronous gap. Regressions change active-board identity during storage and actually leave the board while replacement is pending; both retain the original image, and retry succeeds after a recoverable board mismatch.

## Verification

All gates ran in the **main checkout**, with `workflow.use_worktrees=false`.

- `npm run typecheck`: passed before commits.
- `npm run build`: passed through the Playwright production-server setup.
- `npm test -- src/canvas/image-input.test.ts`: 14 passed.
- `npx playwright test tests/image-visual-edits.spec.ts tests/image-import.spec.ts`: **64 passed** across development Chromium, production Chromium, production Firefox and production WebKit. Fixtures reject unexpected console and page errors.
- `git diff --check`: passed. Each source fix has an individual commit using the synthetic contributor identity.

The broad existing suite was not repeated. Archive re-import was outside the assigned user scope: the legacy source-remapping fallback is preserved through independent-record reconciliation, but no archive round-trip regression was added. No additional alignment-specific regression was added; native movement/resize and the shared geometry recovery are covered. Actual OS clipboard integration is exercised in Chromium; other engines use explicitly constructed clipboard events.

The reports are left uncommitted for the orchestrator. The original review preserves its findings and records implemented/pending-independent-recheck status.
````
