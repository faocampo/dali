---
phase: 01-editable-canvas-and-image-portability
reviewed: 2026-10-07T18:35:28Z
reviewed_head: ef2879c5dcc84eb60729894ccdb0190771e75f8f
depth: standard
iteration: 2
scope_source: all-five-phase-summary-key-files
files_reviewed: 24
files_reviewed_list:
  - LICENSE
  - README.md
  - package.json
  - playwright.config.ts
  - src/canvas/BlockSuiteCanvas.tsx
  - src/canvas/EdgelessToolbarDragHandle.tsx
  - src/canvas/SelectionInspector.tsx
  - src/canvas/arrangement.ts
  - src/canvas/export-board.ts
  - src/canvas/export-plan.test.ts
  - src/canvas/export-plan.ts
  - src/canvas/image-input.test.ts
  - src/canvas/image-input.ts
  - src/canvas/presentation-export.ts
  - src/canvas/runtime.ts
  - src/canvas/workspace.ts
  - src/header/ExportDialog.tsx
  - src/index.css
  - tests/canvas-arrangement.spec.ts
  - tests/canvas-editing.spec.ts
  - tests/community.spec.ts
  - tests/image-export.spec.ts
  - tests/image-import.spec.ts
  - vite.config.ts
findings:
  critical: 0
  warning: 0
  info: 0
  total: 0
status: clean
fix_status: independently_rechecked
fix_report: 01-REVIEW-FIX.md
historical_findings:
  critical: 5
  warning: 1
  total: 6
---

# Phase 1: Code Review Report

**Reviewed:** 2026-10-07T18:35:28Z

**Depth:** standard, bounded independent fix recheck

**Status:** clean for the assigned iteration-2 recheck

## Summary

CR-04, CR-05 and WR-01 are resolved in the current source at `ef2879c`. No new actionable finding was identified in the integrated export changes and their immediate interactions. The original 24-file scope is retained; this second pass reviewed the changes since the completed standard pass at `80b6a1c`, rather than claiming a second full unchanged-file audit.

The integrated changes are confined to the exporter, renderer return contract, export dialog and a new regression test file. The original findings and evidence remain verbatim in the appendix and in [01-REVIEW.iter2.md](01-REVIEW.iter2.md) (prior review backup).

## Narrative Findings (AI reviewer)

No open BLOCKER or WARNING remains in the assigned fix recheck.

| Finding | Independent disposition | Current source evidence |
| --- | --- | --- |
| CR-04 — final document/selection revision | Resolved | `src/canvas/presentation-export.ts:249-252` captures the exact host and plan revision; line 357 returns that assertion. `src/canvas/export-board.ts:257-262` checks it after PNG encoding and after final authorization immediately before dispatch. PDF performs the equivalent sequence at lines 273-278. No await separates final revision/access/cancellation checks from download dispatch. |
| CR-05 — PDF physical scale | Resolved | `src/canvas/export-board.ts:131-173` uses actual source scale for tile sizes and point conversion, with world-unit tile rounding before scaling. Lines 247-251 force PDF rendering to explicit 1× and disregard a PNG plan; line 273 supplies the renderer's actual scale. Screen DPR no longer participates. |
| WR-01 — authorization lifetime | Resolved | `src/canvas/export-board.ts:187-218` bounds both headers and body consumption with one ten-second abort race, propagates caller cancellation and cleans timer/listeners. Lines 184, 241, 261 and 277 guard cancellation through dispatch. `src/header/ExportDialog.tsx:31-36` aborts on close/unmount; lines 42-60 isolate each operation and preserve retry after ordinary errors. |

### Dialog lifecycle and retry trace

The panel's close button, Escape handler and backdrop dismissal invoke the supplied close callback. The dialog supplies its aborting wrapper; the parent then unmounts the dialog through `closeExport` in `src/header/Header.tsx:88-91`. Unmount cleanup also aborts operations when navigation removes the UI. Successful or failed canceled operations avoid later React state updates and cannot dispatch after cancellation because dispatch checks the same signal.

A request timeout aborts the authorization helper's controller, not the dialog operation controller. Consequently the dialog catch path still publishes the timeout error and increments `previewVersion`, its memo recomputes the plan, and finally clears operation ownership and re-enables controls. A stale-plan rejection takes the same refresh path. A fresh retry creates a new controller. Duplicate invocation is fenced synchronously by the operation ref before React's disabled state renders.

Cancellation does not immediately stop every raster/PDF computation already underway; the bounded renderer/encoder work can finish in the background, after which the final cancellation checks prevent download. This is consistent with the resolved late-dispatch finding and is not a new correctness finding.

## Validation and limits

- Independently read the three integrated commits `1ff98d4`, `fffc248` and `ef2879c`, changed source and surrounding call sites.
- Inspected `src/canvas/export-dispatch.test.ts` (controlled revision, scale, deadline, cancellation and retry regressions) and `src/canvas/export-board.test.ts` (existing access guard regressions). These are supplementary evidence for the unchanged original scope.
- The orchestrator reports integrated standard typecheck and 14 focused tests passing. This reviewer inspected their assertions and mocks but did not rerun the same already-passing commands.
- Independently ran `git diff --check 80b6a1c..ef2879c`: passed.
- Browser validation of actual dialog close/unmount, error/preview/retry, downloaded pixels, PDF serialization and native collaborative updates remains with the separate runtime verifier. Mocked function tests do not establish those browser behaviors.
- No source modifications or commits were made by this review. Current finding counts represent open issues only. Six historical findings retain fixed dispositions; no waiver or deferral was introduced.

## Prior review evidence (verbatim archive)

The previous complete review is fenced with five backticks so its nested historical appendix and finding headings remain data rather than current findings.

`````markdown
---
phase: 01-editable-canvas-and-image-portability
reviewed: 2026-10-07T18:16:36Z
reviewed_head: 80b6a1c5fc11c3360378d699fe0ba80ac6c6ab00
depth: standard
scope_source: all-five-phase-summary-key-files
files_reviewed: 24
files_reviewed_list:
  - LICENSE
  - README.md
  - package.json
  - playwright.config.ts
  - src/canvas/BlockSuiteCanvas.tsx
  - src/canvas/EdgelessToolbarDragHandle.tsx
  - src/canvas/SelectionInspector.tsx
  - src/canvas/arrangement.ts
  - src/canvas/export-board.ts
  - src/canvas/export-plan.test.ts
  - src/canvas/export-plan.ts
  - src/canvas/image-input.test.ts
  - src/canvas/image-input.ts
  - src/canvas/presentation-export.ts
  - src/canvas/runtime.ts
  - src/canvas/workspace.ts
  - src/header/ExportDialog.tsx
  - src/index.css
  - tests/canvas-arrangement.spec.ts
  - tests/canvas-editing.spec.ts
  - tests/community.spec.ts
  - tests/image-export.spec.ts
  - tests/image-import.spec.ts
  - vite.config.ts
findings:
  critical: 2
  warning: 1
  info: 0
  total: 3
status: issues_found
historical_findings:
  critical: 3
  resolved_at_prior_recheck: 3
---

# Phase 1: Code Review Report

**Reviewed:** 2026-10-07T18:16:36Z
**Depth:** standard
**Files reviewed:** 24
**Status:** issues_found

## Summary

The current versions of all existing paths recorded in the five Phase 1 summaries were reviewed, with deduplication and lockfile exclusion. No listed path was missing or ignored. This stale-evidence refresh deliberately uses all five summaries rather than narrowing to summaries changed since the previous review. The source now includes later account and collaboration integrations. Related callees were inspected to establish the export and mutation boundaries.

Two incorrect export behaviors and one export recovery weakness remain open. The original three image-edit findings retain their historical resolved status and verbatim evidence in the appendix. New identifiers start at CR-04 to preserve their identity. This report is a source review, with focused executable function probes; it makes no new browser-matrix or phase-acceptance claim.

## Narrative Findings (AI reviewer)

## Critical Issues

### CR-04: PNG downloads omit the final document and selection revision check

**Classification:** BLOCKER
**File:** `src/canvas/export-board.ts:231-235`
**Related files:** `src/canvas/presentation-export.ts:247-250`, `src/canvas/presentation-export.ts:352-355`, `src/header/ExportDialog.tsx:38-44`

**Issue:** The renderer checks the frozen plan revision before and after rasterization, then returns a canvas. PNG encoding and a second authorization round trip happen afterward. The caller's `assertCurrent` checks account/board/generation access only; `confirm` checks access and title only. Neither compares document or selection revision before `downloadBlob`. A collaborator can move/delete/edit selected content while encoding or final authorization is pending, and the application still downloads the stale pixels and reports success. This violates the Phase 1 plan 01-04 requirement to detect document/selection changes before dispatch and refresh or reject stale output.

**Evidence:** An isolated Node probe transpiled and executed the current `exportBoardFile` function with a successful synthetic access response and a renderer result. Its encoder callback advanced a synthetic document revision from 1 to 2. Both authorization requests succeeded and the download callback ran once with the revision-1 plan. Source inspection confirms the native document/selection check is private to the renderer and is never called by the post-encoding dispatch path. The probe exercises caller sequencing; it does not claim a full collaborative browser reproduction.

**Fix:** Return a synchronous plan-validity assertion with the raster result, or expose a helper bound to the exact captured host and plan. Invoke it after encoding and after the final authorization await, immediately before the download dispatch. Preserve the existing access checks. Add a regression that holds the encoder callback or final authorization response, changes the document/selection, then releases it and asserts zero downloads, refreshed preview/error, and successful retry.

### CR-05: PDF page geometry uses screen DPR instead of the actual render scale

**Classification:** BLOCKER
**File:** `src/canvas/export-board.ts:135-161`
**Related files:** `src/canvas/export-board.ts:223-227`, `src/header/ExportDialog.tsx:38`, `src/canvas/presentation-export.ts:245`

**Issue:** Presentation rendering now creates pixels at the explicit source scale (default 1), independently of screen DPR. PDF pagination still multiplies tile dimensions by `window.devicePixelRatio` and divides output dimensions by it. The same 200 × 100 world-unit board therefore prints at 150 × 75 points on DPR 1 but 75 × 37.5 points on DPR 2. Selecting PNG 4× and then switching the same dialog to PDF also retains the hidden `scale=4`, expanding the printed object to 600 × 300 points on DPR 1. Larger boards consequently change page count and physical text size across devices or prior format settings.

**Evidence:** A focused probe executed the current `canvasPdf` function after TypeScript transpilation, substituting a PDF sink that recorded the unchanged production `drawImage` arguments:

| Screen DPR | Render scale | 200 × 100 object in PDF points |
| --- | --- | --- |
| 1 | 1 | 150 × 75 |
| 2 | 1 | 75 × 37.5 |
| 1 | 4 | 600 × 300 |

This directly exercises the production pagination math; raster content and PDF serialization were stubbed. PDF is an exposed path in the Phase 1 export source, although IMG-02 acceptance specifically concerns image output.

**Fix:** Pass the actual raster source scale to `canvasPdf` and use it consistently for tiling and pixel-to-point conversion. Choose an explicit PDF raster scale independently of hidden PNG options, or preserve raster quality while dividing by that same scale. Add checks that physical geometry/page count remain equal across DPR 1/2 and across PNG-to-PDF format switches.

## Warnings

### WR-01: Export authorization can leave the dialog preparing indefinitely

**Classification:** WARNING
**File:** `src/canvas/export-board.ts:185-192`
**Related file:** `src/header/ExportDialog.tsx:34-49`

**Issue:** Both authorization requests use an unbounded `fetch` and body read, with no abort signal or deadline. If either request remains pending, the finite font/image/encoding timeouts cannot help: `performDownload` never reaches catch/finally, controls stay disabled and the dialog offers no retry. Closing the dialog also leaves the pending operation alive, allowing a delayed response to dispatch a download after the export UI has been dismissed.

**Evidence:** Both the first call at line 197 and final confirmation at line 199 await the same unbounded helper; no enclosing timeout or cancellation exists. The dialog unmount cleanup handles focus only and does not cancel `performDownload`.

**Fix:** Thread a per-export AbortController from the dialog, combine it with a bounded request deadline, and retain the deadline through response-body consumption. Abort on dialog close/unmount and verify the signal before download dispatch. Add delayed-response and close-during-authorization cases proving a recoverable error or cancellation and zero late downloads.

## Evidence and limits

- Read-only source review; no source fixes or commits.
- No external reviewer lane or structural pre-pass was supplied.
- Two isolated function probes described above ran successfully and exposed the reported behavior.
- No full unit, build, browser, actual-provider or operating-system clipboard suite was run by this reviewer. Those belong to the separate verification lane.
- Full current source scope is the required frontmatter list. The summary lists cover 25 unique paths before excluding `package-lock.json`.
- Repository paths are relative to comply with the publication privacy boundary.
- Prior clean status applied to its original fix recheck at `010a276`; it is preserved below and does not override this refresh.

## Prior review evidence (verbatim archive)

The complete previous report follows in a fenced block so its resolved finding headings remain historical evidence and cannot be mistaken for current open findings by disposition tooling.

````markdown
---
phase: 01-editable-canvas-and-image-portability
reviewed: 2026-09-11T20:20:38Z
original_reviewed: 2026-09-11T20:02:24Z
reviewed_head: 010a276
depth: standard
files_reviewed: 49
files_reviewed_list:
  - index.html
  - package.json
  - playwright.config.ts
  - scripts/gen-blocksuite-paths.mjs
  - src/App.tsx
  - src/boards/BoardLibrary.tsx
  - src/boards/catalog.ts
  - src/boards/operations.ts
  - src/boards/preferences.ts
  - src/boards/templates.ts
  - src/canvas/BlockSuiteCanvas.tsx
  - src/canvas/EdgelessToolbarDragHandle.tsx
  - src/canvas/FrameBorderOverlay.tsx
  - src/canvas/LayersInspector.tsx
  - src/canvas/SelectionInspector.tsx
  - src/canvas/arrangement.ts
  - src/canvas/blocksuite-editor.ts
  - src/canvas/chrome-drag.ts
  - src/canvas/export-board.ts
  - src/canvas/export-plan.test.ts
  - src/canvas/export-plan.ts
  - src/canvas/extensions.ts
  - src/canvas/image-input.test.ts
  - src/canvas/image-input.ts
  - src/canvas/image-visual-edits.ts
  - src/canvas/presentation-export.ts
  - src/canvas/resize-affordance.ts
  - src/canvas/runtime.ts
  - src/canvas/save-status.test.ts
  - src/canvas/save-status.ts
  - src/canvas/selection-summary.test.ts
  - src/canvas/selection-summary.ts
  - src/canvas/sticky.ts
  - src/canvas/text.ts
  - src/canvas/workspace.ts
  - src/header/ExportDialog.tsx
  - src/header/Header.tsx
  - src/header/links.ts
  - src/main.tsx
  - src/vite-env.d.ts
  - tests/canvas-arrangement.spec.ts
  - tests/canvas-editing.spec.ts
  - tests/community.spec.ts
  - tests/fixtures.ts
  - tests/image-export.spec.ts
  - tests/image-import.spec.ts
  - tests/image-visual-edits.spec.ts
  - tsconfig.json
  - vite.config.ts
findings:
  critical: 0
  warning: 0
  info: 0
  total: 0
historical_findings:
  critical: 3
  warning: 0
  info: 0
  total: 3
status: clean
fix_status: independently_rechecked
fix_report: 01-REVIEW-FIX.md
---

# Phase 1: Code Review Report

Review range: `0259451..1065eb9`. Standard review covered the listed application, test, and configuration files, with focused cross-module tracing of image edits, arrangement, input, and export. The upstream import is part of this range. Binary assets, generated type-path mappings, and planning artifacts were excluded. CSS and documentation were outside this bounded behavioral review.

## Narrative Findings (AI reviewer)

**Final verdict at `010a276`: clean for the assigned fix recheck.** All three original blockers are resolved. No new finding was identified in the focused changes. Frontmatter counts represent open findings; the three original findings and their original source coordinates are preserved below as historical evidence.

The initial review reproduced three BLOCKER findings in isolated Chromium contexts using synthetic image data and the actual application modules. Those reproductions used native store mutations to isolate the relevant model transitions; they were API-level browser reproductions, rather than full pointer-driven end-to-end tests.

### Independent fix recheck

The recheck inspected commits `9200c6c`, `807866d`, `3d5c79d`, `a569c05`, and `010a276`, including changed source and the focused browser regression assertions. It traced the native SVG clipboard recognizer to confirm the interception targets its accepted SVG-document path. The cumulative file list adds the new image-edit regression file; the second pass was confined to the fix changes and their immediate callers.

| Finding | Independent conclusion and current evidence |
| --- | --- |
| CR-01 | Resolved. `uncroppedGeometry` derives base geometry from current native `xywh` and prior crop settings; both apply and reset use it (`src/canvas/image-visual-edits.ts:210`, `:300`, `:355`). The regression drives native movement and resizing before adjustment and reset. |
| CR-02 | Resolved. Lookup requires exact image ownership, and reconciliation creates independent schema-only metadata records with per-image geometry before mutation (`src/canvas/image-visual-edits.ts:126`, `:136`). The Duplicate caller reconciles its result. The regression checks two records, unchanged original pixels/geometry, and independent reset. |
| CR-03 | Resolved. Apply, replacement, and inspector initialization deserialize native `xywh` (`src/canvas/image-visual-edits.ts:300`, `:390`; `src/canvas/SelectionInspector.tsx:78`). Regressions cover 90° and 37° geometry apply, adjustment, crop/reset, and replacement. |
| T03SIZE | Assigned security follow-up checked. Replacement reuses PNG/JPEG header and decoded-size validation; plain-text SVG documents are intercepted before native rasterization (`src/canvas/image-input.ts:40`, `:121`; `src/canvas/image-visual-edits.ts:384`). Regression assertions check rejection before decoding, retained image state, and retry. |
| T03RACE | Assigned security follow-up checked. Replacement captures host/store/model/source identity and checks current ownership and editability after each asynchronous boundary, with no asynchronous gap before mutation (`src/canvas/image-visual-edits.ts:370-395`). Regressions cover board identity change and host disconnection during blob storage. |

The parent execution reported 64 focused browser cases passing across four projects, 14 focused input units, typecheck, and production build. This independent pass reviewed the implementation and regression oracles and ran `git diff --check 1065eb9..010a276` successfully; it did not rerun the browser suite or start a server. Archive round-trip behavior and alignment-specific regression coverage remain unverified in this bounded pass, as recorded in [01-REVIEW-FIX.md](01-REVIEW-FIX.md) (fix evidence and coverage limits). The verdict applies to the assigned defects and changes, not a new whole-repository review.

### CR-01: Image adjustments overwrite placement changes made through native canvas tools

**Fix status:** RESOLVED — implemented in `9200c6c`; independently rechecked at `010a276`.

**Classification:** BLOCKER
**File:** `src/canvas/image-visual-edits.ts:248-251`
**Related paths:** `src/canvas/image-visual-edits.ts:298-311`, `src/canvas/image-visual-edits.ts:345-371`, `src/canvas/arrangement.ts:199-202`

**Issue:** After the first visual edit, subsequent edits always reuse stored `baseX/baseY/baseWidth/baseHeight`. Only the custom `updateImageGeometry` path updates that state. Native movement, resize, and alignment update the image's `xywh` independently. Applying brightness, contrast, another crop, or reset subsequently restores stale geometry and discards those later arrangement changes.

**Observed reproduction:** Create a 200 × 100 image at `[100,100,200,100]`. Apply brightness 10 and a 10% left crop; its geometry becomes `[120,100,180,100]`. Update the native image geometry to `[520,500,180,100]`, then apply brightness 20 with the same crop. The actual result returns to `[120,100,180,100]`; the expected position remains `[520,500,180,100]`.

**Fix:** Before applying or resetting visual edits, derive the uncropped base geometry from the current native `xywh`, current rotation, and previous crop percentages. Centralize that inverse-crop calculation and reuse it from the inspector. Alternatively, synchronize edit metadata transactionally for every native geometry-change path. Preserve later movement and resize when changing pixel adjustments.

**Regression validation:** Crop, then move/resize with native handles and align with another object; changing brightness and resetting edits must preserve the latest arrangement while restoring the appropriate uncropped extent.

### CR-02: Duplicated edited images share mutable edit metadata

**Fix status:** RESOLVED — implemented in `807866d`; independently rechecked at `010a276`.

**Classification:** BLOCKER
**File:** `src/canvas/image-visual-edits.ts:125-133`
**Related paths:** `src/canvas/image-visual-edits.ts:280-283`, `src/canvas/image-visual-edits.ts:298-311`, `src/canvas/arrangement.ts:36-44`

**Issue:** When an image has no exact metadata record, `getImageVisualEdit` returns any record with the same `processedSourceId`. Native image duplication shares the source blob but creates a distinct image identity. The fallback therefore returns the original image's mutable metadata for the duplicate. Editing the duplicate rewrites the original record's `imageId`; resetting or replacing the duplicate deletes the original record entirely. The original loses its base-image/reset history, and the duplicate can jump to the original's saved geometry.

**Observed reproduction:** After creating and editing an image, create a second native image using its processed source at `[700,100,180,100]`. Both calls to `getImageVisualEdit` return the same metadata ID. Resetting the copy moves it to `[100,100,200,100]` and leaves `getImageVisualEdit(originalId)` null. This isolates the source-sharing transition used by native duplication.

**Fix:** Make metadata ownership strictly per image ID. When duplicating or importing images, create or remap an independent metadata record for each resulting image and translate its base geometry to that image's placement. If a source-based fallback is required for legacy imports, use it only to clone/reassociate state safely; never return another live image's mutable record for update or deletion.

**Regression validation:** Use the actual Duplicate action on a cropped image, then adjust, replace, and reset each copy independently. Assert independent metadata IDs, retained original base pixels and settings, and preserved individual placement. Include board archive re-import because ID remapping is another route into the fallback.

### CR-03: Rotated image edits treat visual bounds as unrotated geometry

**Fix status:** RESOLVED — implemented in `3d5c79d`; independently rechecked at `010a276`.

**Classification:** BLOCKER
**File:** `src/canvas/image-visual-edits.ts:197-198`
**Related paths:** `src/canvas/image-visual-edits.ts:248-260`, `src/canvas/image-visual-edits.ts:323-336`, `src/canvas/SelectionInspector.tsx:77-84`

**Issue:** `elementBound` is the axis-aligned bounding box after rotation, while native `xywh` describes the unrotated rectangle. Applying the first visual edit captures that rotated bounding box as base geometry, then writes it back as `xywh` while retaining rotation. The replacement path and inspector geometry initialization make the same assumption. Even a brightness-only edit resizes or distorts a rotated image.

**Observed reproduction:** A native image with `xywh = [100,100,200,100]` and rotation 90° has `elementBound = [150,50,100,200]`. Applying brightness 10 with all crop percentages zero changes `xywh` to `[150,50,100,200]` while keeping rotation 90°. Expected: unchanged geometry for a pixel-only adjustment.

**Fix:** Deserialize the image's native `xywh` for geometry editing, base-state capture, and replacement sizing. Use `elementBound` only for visual positioning of controls and bounds calculations. Apply crop offsets around the unrotated rectangle's center using the rotation transform exactly once.

**Regression validation:** Check 90° and non-right-angle images through brightness-only editing, zero-change geometry apply, crop/reset, and replacement. Assert native geometry and visible aspect ratio against the intended transformation.

## Review evidence and limits

The three original reproductions ran against `1065eb9` through the local Vite application with fresh synthetic browser contexts. The temporary initial-review server was stopped. The parent workflow's earlier unit/build/browser results were context only; this review did not rerun that full suite.

The apparent unmatched `ctx.save()` in the native export canvas branch was investigated and excluded: the pinned BlockSuite `CanvasRenderer._renderByBound` ends with `ctx.restore()`. No structural pre-pass was supplied.

The review changes only this artifact. No source files were modified and no commits were created.
````

_Reviewer: gsd-code-reviewer_
`````

_Reviewer: gsd-code-reviewer_
