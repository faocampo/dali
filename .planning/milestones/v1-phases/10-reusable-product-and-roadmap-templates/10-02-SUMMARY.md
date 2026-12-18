---
phase: 10-reusable-product-and-roadmap-templates
plan: "02"
subsystem: canvas
tags: [templates, capture, native-preview, images, blocksuite]
status: complete
requires:
  - phase: 10-01
    provides: Detached native materialization and reserved insertion
provides:
  - Frozen supported selection and whole-board capture with explicit findings
  - Independently verified original and processed image assets
  - Isolated native PNG thumbnails and textual fallback
affects: [10-03, 10-05, 10-06, 10-07, 10-10, 10-11, 10-12]
tech-stack:
  added: []
  patterns: [positive native property allowlist, synchronous frozen snapshot, memory-only native preview document]
key-files:
  created:
    - src/templates/capture.ts
    - src/templates/capture.test.ts
    - src/templates/assets.ts
    - src/templates/preview.ts
    - tests/templates-capture.spec.ts
  modified:
    - src/templates/types.ts
    - src/templates/native.ts
    - src/canvas/BlockSuiteCanvas.tsx
    - src/canvas/presentation-export.ts
    - tests/templates-native.spec.ts
key-decisions:
  - Freeze stored native content before the first asynchronous asset read.
  - Preserve required image bytes independently and block missing or inconsistent companions.
  - Render thumbnails through the same native materializer in an isolated memory-only document.
  - Scope constructed stylesheet copies to preview documents and restore native descriptors after rendering.
requirements-addressed: [TPL-02]
requirements-completed: []
actuals:
  tokens: 16170
  tasks: 2
  commits: 4
plan_head_before: 81dfd0e30772e937f76d636c2bea0a37f7ab545a
plan_head_after: bcf3d108f2c0bf9b82e3011132135d4a915897a2
duration: 46min
completed: 2026-11-11
coverage:
  - id: D1
    description: Frozen native closure, formatting, omissions and bounded validation
    requirement: TPL-02
    verification:
      - kind: unit
        ref: src/templates/capture.test.ts
        status: pass
      - kind: e2e
        ref: tests/templates-capture.spec.ts
        status: pass
    human_judgment: false
  - id: D2
    description: Owned image bytes, native preview and source-independent restored copies
    requirement: TPL-02
    verification:
      - kind: unit
        ref: src/templates/capture.test.ts
        status: pass
      - kind: e2e
        ref: tests/templates-capture.spec.ts
        status: pass
    human_judgment: false
---

# Phase 10 Plan 02: Frozen Supported Capture and Faithful Native Content Summary

**Frozen native capture preserves supported container graphs, rich text and independently verified image pixels, with native thumbnails rendered from the sanitized envelope.**

## Accomplishments

- `captureTemplateContent(host, selection)` freezes stored models before asynchronous work. Empty selection captures the stored board; selected groups, frame membership/geometric nesting, note/paragraph subtrees and mind-map branches close recursively. Collapsed descendants remain captured. Detached branch roots lose their outside parent.
- A positive kind/property allowlist retains shapes, text, freehand, notes, paragraphs, frames, groups, mind maps, internal connections, images and image-edit companions. Counts and typed findings disclose unsupported objects and omitted outside connections. Empty/unsupported-only content, stale identities, cycles, excessive depth/count/bytes, unsupported block versions and nonfinite geometry fail closed.
- Original and processed PNG/JPEG assets retain the existing content-hash identity. MIME, byte ceilings, SHA-256 and native raster decoding are checked. Every exposed byte array is an independent copy. Source authority is rechecked around asynchronous reads; image companions preserve crop, adjustment and restoration geometry.
- The preview creates a fresh memory-only native document from the admitted envelope and shares the insertion materializer. It uses the existing native presentation renderer, preserves alpha, bounds thumbnail size, and disposes its temporary document, canvas and iframe. A thumbnail failure preserves structured content and the textual summary; missing required pixels block preparation before optional rendering.
- The existing proof entry exercises actual capture when native objects are selected. It blocks unacknowledged omissions and exposes the generated thumbnail. The approved gallery, capture dialog, durable publication and final visual acceptance remain assigned to later plans.

## Task Commits

| Task | Stage | Commit | Result |
| --- | --- | --- | --- |
| 10-02-01 | RED | `cfd8c65` | Executable frozen-closure and detached-branch assertions |
| 10-02-01 | GREEN | `b32b455` | Stored native capture, exact closure and real-editor round trip |
| 10-02-02 | RED | `10569b5` | Owned-image and preview-fallback assertions |
| 10-02-02 | GREEN | `bcf3d10` | Verified assets, isolated native thumbnails and browser evidence |

The four implementation/test commits are measured from the persisted plan ledger. The final metadata commit is outside this interval. Token actuals use realized diff characters divided by four, rounded up. Duration measures the recorded TDD execution window beginning with test creation; initial context loading preceded that window.

## Verification

Final candidate `bcf3d10`:

- `npm test -- src/templates/capture.test.ts src/templates/placement.test.ts`: **20/20 passed** (16 capture/asset/preview cases and four placement cases).
- `npm run typecheck` and `npm run typecheck:server`: **passed**.
- `git diff --check`: **passed**.
- `npm run test:browser -- tests/templates-native.spec.ts tests/templates-capture.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --grep '@10-0[12]'`: **12/12 passed**, with zero skipped cases and no unexpected runtime errors. This is six capture cases plus six insertion-regression cases across Chromium, Firefox and WebKit.

Capture browser assertions use real authenticated native selections and the production capture/materialization path. They cover formatted text, note subtrees, freehand, groups, collapsed maps, negative selection scope, frame/image capture, native PNG alpha, crop/companion geometry, original/processed byte equality, source-image deletion, fresh-host reload, reset and source-size restoration. The insertion regression retains complete local/peer/server graph emissions, placement, personal history and protected Undo/Redo assertions.

Unit checks additionally cover frozen state during delayed asset reads, access loss, stale/dangling identities, cycles, geometry/depth/count/byte ceilings, unsupported versions, unsupported-only content, sanitized omission findings, metadata/overlay exclusion, corrupted pixels/MIME, missing images and thumbnail fallback.

## TDD Gate Compliance

Both tasks have ordered RED then GREEN commits. The runtime classifier returned `RED_EVIDENCE_OK` for both actual TAP-flat reports. Task 1 failed its intended object-count assertion (zero versus three); Task 2 failed its intended asset-count assertion (zero versus one), with an additional empty-summary failure. The tracer's exact unit verification passed again after its GREEN commit. No selected test was skipped.

The initial nested-TAP report was rejected by the classifier. An actual TAP-flat rerun with scalar behavioral assertions supplied the accepted evidence; the rejected report was retained. Raw operational evidence remains outside publishable history.

## Deviations from Plan

### Auto-fixed Issues

1. **[Rule 2 — Correctness] Extended the shared native adapter for supported capture kinds.** Notes/paragraphs require native block text and parent identities; groups require native rich-text titles. The shared materializer now serves insertion and preview. Files: `src/templates/native.ts`, `src/templates/types.ts`. Commits: `b32b455`, `bcf3d10`.
2. **[Rule 3 — Integration] Added a narrow production entry and explicit-host native-render seam.** Actual browser round trips and native thumbnails require callable production integration. The existing proof entry now invokes capture/preview, while the presentation renderer accepts an explicit isolated host and preserves its existing default-host guards. Files: `src/canvas/BlockSuiteCanvas.tsx`, `src/canvas/presentation-export.ts`. Commits: `b32b455`, `bcf3d10`.
3. **[Rule 1 — Preview isolation] Isolated the temporary editor and copied document-owned styles.** Sharing the source document caused selector collisions. Moving to an iframe exposed Lit's cached constructed stylesheet ownership restriction. Browser probes established that Chromium retains the original shadow-root realm, while Firefox/WebKit use the destination realm. Temporary adapters cover both prototypes, copy only styles for registered preview documents, and restore descriptors after rendering. File: `src/templates/preview.ts`. Commit: `bcf3d10`.
4. **[Rule 3 — Fixture setup] Corrected admitted source preparation and explicit built-in selection.** Native fixture additions after collaboration activation were correctly rejected; setup now seeds before activation and asserts stored identities. The earlier built-in history proof explicitly clears selection before its built-in seed. All original fidelity/history assertions remain. Files: `tests/templates-capture.spec.ts`, `tests/templates-native.spec.ts`. Commits: `b32b455`, `bcf3d10`.

## Retained Failed Evidence

- The first browser launch stopped at a new test's frame-property typing error; the explicit native type corrected it before rerun.
- The initial native capture fixture failed with an unresolved identity because unreserved live additions had been rejected. The corrected fixture passed its original capture assertions.
- The first combined preview gate failed 12/12 due to shared-document selector collisions and the built-in fixture selection mismatch.
- The iframe gate failed 12/12 on constructed stylesheet document ownership. A first scoped fix passed Chromium but left eight Firefox/WebKit failures. The final two-realm ownership repair passed all 12 original cases.

These failures remain recorded as failed attempts. Earlier intermediate passes do not substitute for the final combined gate.

## Decisions and Scope

- No dependencies were installed. Native behavior is pinned to BlockSuite 0.22.4 and the existing document/image ceilings.
- Source comments, drafts, participant/access records, timer state and voting state never enter the allowlisted envelope or the isolated preview document.
- `TPL-02` is addressed by this capture slice. Its complete reusable-template workflow remains open until later publication, management, insertion and UI plans are verified. Prior phase deferrals remain unchanged.
- Unrelated dirty source, comments, tests and the pre-existing JSON state file were preserved. Only owned integration hunks were committed from the dirty canvas component.
- Roadmap progress was updated through the SDK to 2/12. Markdown state was advanced directly to Plan 10-03 to preserve the explicitly excluded dirty JSON state file; its existing older-phase entries and all deferrals remain intact.

## Implementation Sources

- BlockSuite documentation, [snapshot/data synchronization](https://github.com/toeverything/blocksuite/blob/main/docs/guide/data-synchronization.md) and [Text delta API](https://github.com/toeverything/blocksuite/blob/main/packages/docs/api/@blocksuite/store/classes/Text.md), consulted through Context7. Installed 0.22.4 serializer/model source supplied the version-specific markers and native conversion contract.
- Lit documentation, [component lifecycle and document adoption](https://lit.dev/docs/components/lifecycle/) and [static/shared styles](https://lit.dev/docs/components/styles/), consulted through Context7 for the stylesheet-ownership diagnosis. Three-engine browser probes and the final runtime gate establish the implemented behavior.

## Next Plan Readiness

Plan 10-03 can consume the versioned captured envelope and independently owned asset manifest. Later UI plans must retain omission acknowledgement, distinguish required-image failure from thumbnail fallback, and use the existing isolated native preview API. Full Phase 10 acceptance remains open.

## Self-Check: PASSED

All created implementation/test artifacts exist, and all four recorded task commits are ancestors of the final implementation head. The recorded commit count and before/after heads match the persisted ledger.
