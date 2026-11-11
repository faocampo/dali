---
phase: 10-reusable-product-and-roadmap-templates
plan: "01"
subsystem: canvas
tags: [templates, blocksuite, yjs, collaboration, history]
status: complete
requires:
  - phase: 05-durable-collaboration
    provides: Existing native document transport, reservations and personal history
provides:
  - Detached native template preparation and synchronous reserved insertion
  - Native graph, asset, history, placement and peer evidence across three engines
affects: [10-02, 10-03, 10-04, 10-06]
tech-stack:
  added: []
  patterns: [detached native workspace, prepared Yjs delta, existing tracked history origin]
key-files:
  created:
    - src/templates/types.ts
    - src/templates/native.ts
    - src/templates/placement.ts
    - src/templates/placement.test.ts
    - tests/templates-fixtures.ts
    - tests/templates-native.spec.ts
  modified:
    - src/canvas/BlockSuiteCanvas.tsx
key-decisions:
  - Prepare native frame child identities before publication to avoid live frame-manager mutation.
  - Preserve the existing padded image hash identity used by the recovery journal.
  - Keep template insertion inside the existing creation reservation and personal history manager.
requirements-addressed: [TPL-02, ROAD-02]
requirements-completed: []
actuals:
  tokens: 9972
  tasks: 2
  commits: 4
commits: 4
plan_head_before: 6ac5b2e766fb64747ba92a8f2d358c8668d42125
plan_head_after: 5939c3a983a1da97cd76bf3f360976d0f918b46d
duration: 35min
completed: 2026-11-11
---

# Phase 10 Plan 01: Native Atomic Insertion Proof Summary

**A complete native composition is prepared off-board, admitted through the existing authenticated transport as one graph, and removed/restored by personal Undo/Redo while preserving independent peer work.**

## Delivered behavior

- The versioned envelope and adapter preserve styled text, a group, a frame, a collapsed mind map and its hidden descendant, an internal connector, and an adjusted image with independently retained original bytes. Native constructors generate the destination identities and references are remapped during preparation.
- Preparation uses a detached native workspace. Required images are decoded and hash-checked before destination writes. The final document delta is applied synchronously under the existing creation reservation using the destination document's tracked history origin.
- Frame child associations are completed in preparation. The final tracer observes exactly one complete local emission, one complete peer update, and one accepted document push, including an 800 ms window covering two cycles of the existing 350 ms deferred-layout scheduler plus animation frames.
- A corrupt-raster preparation leaves the destination document, history stacks, stored image rows and document emissions unchanged. A deliberate subsequent action succeeds.
- Placement finds a visible vacancy with 32 model-pixel clearance or places the composition beside existing content. The fallback fits locally, announces its placement, selects inserted visual objects and restores canvas focus. Existing geometry is preserved.
- Immediate Undo removes the composition and Redo restores its identities. A held peer lease produces the existing protected-history feedback. After release, Undo preserves an independent peer edit and prior local history. Reset edits restores the original image source; Undo restores the adjusted image and companion state.
- Acknowledged browser reload preserves native content, exact rich-text deltas, hierarchy, connector references and image-edit metadata.

## Task commits

| Task | Commit | Result |
|---|---|---|
| 10-01-01 RED | `0e32b6a` | Authenticated Templates action and complete native graph test |
| 10-01-01 GREEN | `83eb64c` | Detached preparation, native admission and faithful graph |
| 10-01-02 RED | `d5e2994` | Occupied placement and collaborative history assertions |
| 10-01-02 GREEN | `5939c3a` | Placement, local feedback and three-engine history proof |

Both RED reports returned `RED_EVIDENCE_OK`. Task 1 failed on the absent writable Templates action. Task 2 failed on the planned placement assertion: frame x=40 instead of x≥592. These were actual authenticated-browser assertion failures. The initial sandbox listener failure was excluded from RED evidence. Raw reports, classifier records and failed-run logs are retained in operator-local temporary evidence outside publishable repository content.

## Verification

The final tested source is committed as `5939c3a983a1da97cd76bf3f360976d0f918b46d`. The browser runs also included preserved pre-existing working-tree changes in comments, test fixtures and collaboration infrastructure; this is evidence for that actual working tree, rather than an isolated clean checkout.

| Command | Result |
|---|---|
| `DALI_TEST_PORT_OFFSET=600 npm run test:browser -- tests/templates-native.spec.ts --project=prod --workers=1 --grep @10-01` | Task 1 complete tracer passed; mandatory post-commit tracer gate passed 1/1 on `83eb64c` |
| `DALI_TEST_PORT_OFFSET=600 npm run test:browser -- tests/templates-native.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --grep @10-01` | Final matrix: 6/6 passed, zero skipped, approximately 1.3 minutes |
| `npm test -- src/templates/placement.test.ts src/canvas/account/personal-history.test.ts src/canvas/account/history-footprint.test.ts src/canvas/mindmap-state.test.ts` | 4 files, 25 tests passed |
| `npm run typecheck` | Passed |
| `npm run typecheck:server` | Passed |
| `git diff --check` | Passed |

The browser harness performed its configured production build. Each engine ran both the atomic graph/failure/fidelity case and the placement/protected-history/image-restoration case. Tests initiate insertion and history actions with ordinary browser controls; native helpers seed or inspect models and select an image for its existing controls.

## Retained failures and fixes

1. The sandbox rejected the identity-provider listener before any test executed. The parent ran the authorized command; an occupied default port required the existing test-port offset of 600.
2. Initial asset hashes omitted base64 padding. The recovery journal requires the established padded identity. Matching that format resolved the observed Editing paused state.
3. Selecting the nonvisual image-edit companion caused native `xywh`/`isLocked` errors. Selection now includes native visual models while retaining the companion in the graph and history.
4. A 74-byte follow-up changed the frame's child map. Inspection identified the native frame manager's image association. Preparing/remapping the full frame relationship eliminated the follow-up without relaxing the single-emission assertion.
5. The corrupt-image test initially retried while its expected retained error was visible. It now dismisses that error through the existing control before the deliberate retry.
6. The first three-engine matrix passed 5/6. WebKit inspected the image-edit companion before asynchronous Undo restored it. The test now waits for that observable restoration and still requires exact fidelity equality; the final matrix passed 6/6. Production behavior was unchanged for this timing correction.

## Scope and follow-on work

This completes the mandatory A2 native insertion proof. The shared gallery, arbitrary capture policy, personal-template service, durable operation receipts, uncertain-outcome reconciliation, backup/restart acceptance and full UI matrix remain assigned to dependent plans. The current scoped action instantiates one functional synthetic composition. No complete Phase 10 requirement is marked fulfilled by this proof alone.

The synthetic browser service uses the existing SQLite fixture database and real signed authentication, authorization, document admission and asset transport. Browser reload is proven here; persistent-disk service restart and operator deployment acceptance remain outside this plan's evidence.

No dependencies were added, no source files were deleted, and no implementation stubs were found. No new endpoint, authentication mechanism, storage schema or file-access boundary was introduced. Existing dirty work, including the pre-existing canvas comment subscription hunk and planning JSON state, was preserved. The parent owns global planning-state advancement and the final documentation commit.

## Metrics

Two tasks completed, four measured task commits, seven changed files. The realized committed diff contains 39,887 characters; `ceil(chars / 4)` is 9,972 tokens on the plan estimate's scale. The 35-minute interval is measured from the captured pre-edit baseline to completion bookkeeping. The metadata commit is separate from the measured task-commit range.

## Source basis

Pinned native behavior was inspected in the installed BlockSuite 0.22.4 source, especially frame association, store history origins and native serialization. Current documentation was consulted through Context7: BlockSuite ([https://github.com/toeverything/blocksuite](https://github.com/toeverything/blocksuite)) and Yjs document updates/history ([https://github.com/yjs/docs/blob/main/api/document-updates.md](https://github.com/yjs/docs/blob/main/api/document-updates.md), [https://github.com/yjs/docs/blob/main/api/undo-manager.md](https://github.com/yjs/docs/blob/main/api/undo-manager.md)). Installed source governed the actual pinned API signatures.

## Self-Check: PASSED

All seven delivered source/test files exist. All four task commits are ancestors of the recorded final revision. The measured commit count is four. The final owned diff has no file deletions or whitespace errors.
