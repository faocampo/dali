---
phase: 11-editable-mockups
plan: "01"
subsystem: canvas
tags: [mockups, blocksuite, templates, clipboard, yjs, playwright]
requires:
  - phase: 10-reusable-product-and-roadmap-templates
    provides: Canonical native template admission, isolated previews, durable receipts and capture
provides:
  - Editable native Dashboard insertion through the authenticated Mockups action
  - Supported frame identity through native duplication, clipboard and Templates reuse
  - Rendered screen visibility after native Undo/Redo and editing
affects: [11-02, 11-03, 11-04, 11-08, 11-09]
tech-stack:
  added: []
  patterns:
    - Optional versioned metadata on the existing native frame model
    - Scoped native clipboard recreation and viewport identity repair
key-files:
  created:
    - src/mockups/MockupsTool.tsx
    - src/mockups/frame.ts
    - tests/mockups-native.spec.ts
    - tests/mockups-fixtures.ts
  modified:
    - src/canvas/BlockSuiteCanvas.tsx
    - src/canvas/extensions.ts
    - src/canvas/runtime.ts
    - src/templates/catalog.ts
    - src/templates/capture.ts
    - src/templates/capture.test.ts
    - server/templates/repository.ts
    - server/templates/templates.test.ts
key-decisions:
  - Preserve native affine:frame identity and accept only daliMockupScreen version 1 for screen semantics.
  - Retain the marker in the initial native recreation write and validate it independently at Templates admission.
  - Resolve stale marked-frame instances before the pinned viewport visibility pass after Undo/Redo.
requirements-completed: []
coverage:
  - id: D11-01-insertion
    description: Authenticated preview, atomic editable Dashboard insertion, native editing and durable reopen
    requirement: DESIGN-01
    verification:
      - kind: automated_ui
        ref: tests/mockups-native.spec.ts#@11-01-insert
        status: pass
    human_judgment: false
  - id: D11-01-roundtrip
    description: Renamed screens survive duplicate, system clipboard and Templates reuse with independent native children
    requirement: DESIGN-01
    verification:
      - kind: automated_ui
        ref: tests/mockups-native.spec.ts#@11-01-roundtrip
        status: pass
      - kind: integration
        ref: server/templates/templates.test.ts#@11-01
        status: pass
      - kind: unit
        ref: src/templates/capture.test.ts#retains only the supported screen marker
        status: pass
    human_judgment: false
  - id: D11-01-rendering
    description: Native screen surface remains painted after insertion, Undo/Redo and text editing
    verification:
      - kind: automated_ui
        ref: tests/mockups-native.spec.ts#actual compositor pixel assertions
        status: pass
    human_judgment: false
actuals:
  tokens: 13136
  tasks: 2
  commits: 4
commits: 4
plan_head_before: c615b14d71664f209fa30cf7b906d46e7256897d
plan_head_after: 0dcf332f6826f6d08d8626bc85aeb7717b64ca92
duration: 40min recorded implementation commit interval
completed: 2026-11-16
status: complete
---

# Phase 11 Plan 01: Native Editable Mockup Summary

**A colorful Dashboard is inserted as editable native content, persists through collaboration and reload, and retains screen identity through duplicate, system clipboard and Templates reuse.**

## Performance

- Recorded interval: 40 minutes from the first RED commit at `2026-11-16T01:57:33Z` to task completion. Earlier pre-commit setup time was not retained.
- Tasks: 2/2 complete; 12 source/test files changed across the plan.
- Actual token estimate: 13,136, measured as the realized committed diff character count divided by four and rounded up. Four implementation/test commits are measured from the persisted plan ledger to the recorded final source commit.

## Accomplishments

- The named Mockups action presents an actual isolated Dashboard preview, then uses existing canonical source admission and durable insertion receipts. Preview leaves the live document unchanged; insertion exposes one complete native graph locally, at the peer and in durable storage, with one Undo item.
- Native content remains editable after insertion and reload. The supported optional marker survives title rename, native duplication, system clipboard copy/paste, capture/save/preview/insert through Templates and subsequent editing. Every copy receives independent child identities and retains effective native content.
- An ordinary native frame stays unmarked through creation, duplication and reload. Unknown markers do not acquire screen semantics; capture omits them, and direct Templates input rejects malformed or unsupported values.
- Actual compositor-pixel assertions and inspected rendered output confirm that the white screen surface remains visible after Undo/Redo and editing.

## Task Commits

1. Task 1 RED — `c556cca`: missing authenticated Mockups entry.
2. Task 1 implementation — `57ff2df`: native Dashboard preview and insertion.
3. Task 2 and visual regression RED — `5a7716e`: hidden painted screen and native marker loss.
4. Task 2 implementation — `0dcf332`: native recreation, capture/admission validation and marked-frame visibility repair.

## Verification

| Check | Result | Scope |
| --- | --- | --- |
| `DALI_TEST_PORT_OFFSET=400 PLAYWRIGHT_JUNIT_OUTPUT_FILE=.gsd/11-01-final-2.xml npm run test:browser -- tests/mockups-native.spec.ts --project=prod --workers=1 --grep @11-01 --reporter=list,junit` | 6/6 passed, zero skipped | Both insertion tracers, duplicate, real clipboard, real Templates and ordinary-frame control |
| `npm run test -- src/templates/capture.test.ts` | 22/22 passed | Capture fidelity and supported-marker filtering |
| `npm run test:server -- server/templates/templates.test.ts server/templates/insertion.test.ts` | 22/22 passed | Authenticated admission, malformed marker rejection and canonical insertion |
| `npm run typecheck` | Passed | Client and browser-test static checks |
| `npm run typecheck:server` | Passed | Server static checks |
| `git diff --check` | Passed | Whitespace validation |

The final browser suite timestamp is `2026-11-16T02:33:30.425Z`; the complete build/browser invocation took 57.1 seconds. The frame's unused padding is white in actual screenshot pixels after insertion, Redo and editing. The rendered screenshot was also inspected after the passing run.

Verification used the shared working candidate, including preserved unrelated comments/collaboration edits. It does not establish an isolated clean-checkout result. Source provenance:

- Final plan source commit: `0dcf332f6826f6d08d8626bc85aeb7717b64ca92`.
- SHA-256 across the 467 tracked and untracked non-ignored files under `src`, `server` and `tests`: `eaa88760630c44f4ca9f6f60c0919fdd824b12e327bf55d7ab3a23adf02eac5d`. Computation sorts unique repository-relative paths and hashes each path, a NUL, its current bytes and a NUL.
- SHA-256 of the shared tracked uncommitted source diff against that commit: `58339ee4c458e1110b2130db0ed3f7e6eb2ff45d60bbf645efcfb57c242503fc`.

Raw reports remain in ignored runtime output because framework diagnostics contain host paths. [11-01-EXECUTION.md](11-01-EXECUTION.md) (retained failures, repairs and final evidence) records unsuccessful attempts without relabeling them as passes.

## Decisions Made

- Keep the native frame flavour, model, defaults and native presentation/child remapping. The only supported marker is numeric version 1.
- Put the marker into the initial recreation write. A newly created native model is unavailable for lookup until its transaction completes.
- Scope the viewport identity repair to marked screens on the pinned BlockSuite version. The adapter uses a private native lifecycle seam, which requires revalidation when upgrading BlockSuite.
- Preserve exact visible content comparisons. The test observer normalizes native implicit font/lock defaults, sub-millionth coordinate translation noise, remapped identities/layer keys and rough-renderer seed metadata solely for General shapes. The pinned General renderer does not use that seed. Membership, unique child IDs, rich text, colors, typography, geometry and remaining native properties retain assertions.

## Deviations from Plan

### Auto-fixed Issues

1. **[Rule 2 — Missing critical functionality] Ordinary-board activation needed a Mockups return target.** Task 1 extended the existing runtime entry union and activation fence in `src/canvas/runtime.ts` (account/board runtime activation). The authenticated ordinary-board tracer verifies return to the chosen action. Commit: `57ff2df`.
2. **[Rule 1 — Bug] Native Undo/Redo left a stale cached frame model instance.** The viewport's later stale-instance pass hid the recreated view while child shapes stayed visible. Task 2 resolves current marked-frame instances before that pass in `src/mockups/frame.ts` (native screen adapters). Actual compositor pixels and inspected output verify the repair. Commit: `0dcf332`.
3. **[Rule 2 — Missing critical functionality] The server's independent Templates allow-list rejected supported screen metadata.** Task 2 extended `server/templates/repository.ts` (template input validation) and `server/templates/templates.test.ts` (authenticated marker regression) to admit exact version 1 and reject malformed/unknown values. The initial server assertion returned 400; the final server and real UI Templates paths pass. No endpoint, datastore or migration was added. Commit: `0dcf332`.

Implementation diagnostics also exposed duplicate dependency registration and a premature model update inside creation. Both were repaired within Task 2 before its passing gate. Test sequencing was corrected to use native Rename, observed selection, transient clipboard-read retry and real Fit to screen. The first final candidate passed 4/6; the two remaining observer/viewport sequencing failures and their narrow corrections remain recorded in the execution evidence.

## TDD Evidence

- Task 1 failed because the reachable Mockups action was absent before implementation.
- Task 2 failed because native duplication recreated a frame without its supported marker.
- The visual regression failed with a white-pixel fraction of zero after history and editing, despite a white computed background.
- The task RED evidence classifiers returned `RED_EVIDENCE_OK`. Socket permission failures and helper TypeScript startup errors are retained as infrastructure/static failures rather than behavioral RED.

## Scope and Next Step

This completes Plan 11-01 only. DESIGN-01 remains pending because full screen arrangement and the remaining phase obligations are shared across nine plans. The requirement completion command was intentionally omitted to preserve that approved boundary. Continue Plan 11-02 movement and non-scaling resize.

This gate exercised production Chromium. Later plans own the expanded catalog, component targeting, interaction/access matrices, exports and final human/visual acceptance. Earlier phase deferrals remain unchanged. No dependency was installed, no authentication gate occurred, and no blocking implementation stubs remain in this plan.

## Self-Check: PASSED

All four created source/test files and both execution artifacts exist. All four recorded implementation/test commits are ancestors of the final source HEAD. The persisted plan ledger measures four commits. No tracked files were deleted by the task completion commit; unrelated shared work remains preserved.
