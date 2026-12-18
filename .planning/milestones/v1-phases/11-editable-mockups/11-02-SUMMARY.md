---
phase: 11-editable-mockups
plan: "02"
subsystem: canvas
tags: [mockups, blocksuite, geometry, collaboration, history, playwright]
requires:
  - phase: 11-01
    provides: Marked native screen identity, canonical insertion and authenticated reservation/history wrappers
provides:
  - All eight screen boundaries preserve descendant sizes, relative offsets and membership
  - Complete screen movement respects descendant locks and cancellation
  - Native text editing, independent component resizing and ordinary-frame control coverage
affects: [11-04, 11-05, 11-06, 11-07, 11-08, 11-09]
tech-stack:
  added: []
  patterns:
    - Marker-scoped native frame resize adaptation with captured unique descendant closure
    - Absolute origin translation for leaves with derived group bounds
    - Reserved native temporary geometry restored on cancelled screen movement
key-files:
  created:
    - src/mockups/geometry.ts
    - src/mockups/geometry.test.ts
  modified:
    - src/mockups/frame.ts
    - tests/mockups-native.spec.ts
key-decisions:
  - Preserve the installed ordinary-frame interaction and specialize only marked mockup screens.
  - Translate leaf bounds once from the captured origin; let native groups derive their bounds.
  - Reuse the existing complete reservation and personal-history scope for resize and movement.
  - Test private frame previews before release and actual native admitted mutations after release.
requirements-completed: []
coverage:
  - id: D11-02-origin
    description: Origin-moving screen resize preserves complete descendant geometry, peer convergence and one-step history
    requirement: DESIGN-01
    verification:
      - kind: automated_ui
        ref: tests/mockups-native.spec.ts#@11-02-origin
        status: pass
      - kind: unit
        ref: src/mockups/geometry.test.ts
        status: pass
    human_judgment: false
  - id: D11-02-handles
    description: Every handle, shrink/move, grouped leaves, cancellation, lock denial and independent editing preserve screen semantics
    requirement: DESIGN-01
    verification:
      - kind: automated_ui
        ref: tests/mockups-native.spec.ts#@11-02-handles
        status: pass
    human_judgment: false
actuals:
  tokens: 9597
  tasks: 2
  commits: 11
commits: 11
plan_head_before: 0a416f0b4c164efefbdd8f9738c5b59918036ce5
plan_head_after: 4a4584c4faedd02502f8a64ee4279bb1422dee1b
duration: 607min elapsed including the bounded checkpoint pause
completed: 2026-11-16
status: complete
---

# Phase 11 Plan 02: Native Screen Geometry and Gestures Summary

**Mockup screens preserve child dimensions, relative offsets and membership through every resize handle and movement, with complete lock denial, cancellable native drags and ordinary-frame behavior retained.**

## Accomplishments

- The native frame interaction is specialized only for the mockup marker. Fixed-origin resize changes screen dimensions; origin-moving resize translates the captured child closure by the absolute origin delta. Each leaf moves once, while groups derive their bounds from leaves. Geometry validation rejects invalid numbers, missing descendants, repeated traversal cycles and overflow.
- Shrinking a screen preserves membership even when children lie beyond its boundary. Subsequent movement carries those children with their original offsets. Expansion over an imported reference image and a note preserves their independent geometry and membership.
- Screen movement validates every native-expanded target for lock status, current identity, finite bounds, write access and reservation coverage. A locked child denies the entire move. Escape and pointer cancellation restore temporary geometry without a history operation or peer emission.
- Actual native double-click editing, toolbar font styling, long Unicode text and independent component resizing remain available. Two-level native groups preserve leaf geometry. An independent ordinary frame retains native world-coordinate and boundary-derived membership behavior, with exact Undo.
- Complete graph observations verify one local and one peer emission per committed resize. Northwest resize also verifies one-step Undo/Redo and durable reload. No new library, endpoint or storage format was introduced.

## Task Commits

1. Task 1 RED — `aa1f8d7`: expose northwest screen resize offset loss.
2. Task 1 implementation — `06af6f4`: preserve screen children through origin resize.
3. Bounded checkpoint evidence — `51a1d54`: retain invalid fixture attempts and precise continuation point.
4. Task 2 RED and fixture repair — `68f491d`: verify screen gestures and expose locked child movement.
5. Task 2 implementation — `4a4584c`: protect complete screen moves and cancellation.

The persisted per-plan ledger measures **11 commits** from its recorded base to the final source head: five belong to this plan and six are interleaved catalog commits on the shared checkout. The measured value is retained. The **9,597-token** actual is the realized diff character count divided by four, rounded up, across the four owned source/test files. The 607-minute elapsed interval runs from the first RED commit to the final source commit and includes the checkpoint pause; it does not represent continuous execution time.

## Verification

| Check | Result | Scope |
| --- | --- | --- |
| Complete production Chromium native suite | **14/14 passed**, zero failures/errors/skips | Eight gesture cases plus six insertion, duplication, clipboard, template and ordinary identity regressions |
| Pure geometry tests | **2/2 passed** | Unique nested leaves, origin translation, fixed origin, missing children, cycles, invalid bounds and overflow |
| Client TypeScript | Passed | Complete client compilation |
| Server TypeScript | Passed | Complete server compilation |
| Whitespace and staged privacy review | Passed | Owned source/tests and synthetic fixtures |
| Task 1 post-commit tracer feedback | **1/1 passed** | Native northwest resize with peer/history/reload assertions before handle expansion |

Final browser command:

```sh
DALI_TEST_PORT_OFFSET=400 PLAYWRIGHT_JUNIT_OUTPUT_FILE=.gsd/11-02-retry-final.xml npm run test:browser -- tests/mockups-native.spec.ts --project=prod --workers=1 --reporter=list,junit
```

The final report suite timestamp is `2026-11-16T12:49:34.096Z`, and total invocation time is 107.194 seconds including production startup/build. This candidate was committed as `4a4584c` without additional source edits. Tests used the shared candidate with unrelated dirty comments/collaboration work preserved. Production Chromium is the browser scope established here.

## TDD Gate Compliance

| Task | RED evidence and semantic assessment | GREEN evidence |
| --- | --- | --- |
| 11-02-01 | `.gsd/11-02-origin-red.xml`: actual northwest pointer resize left child world coordinates unchanged, so the planned relative-offset assertion failed. Structured record classified `RED_EVIDENCE_OK`; test commit `aa1f8d7` preceded implementation. | Shared screen-feedback 7/7 including the tracer, then post-commit origin feedback 1/1; final complete native suite 14/14. |
| 11-02-02 | `.gsd/11-02-retry-behavior-red.xml`: peer denial and native locking completed, then actual screen title drag moved the locked descendant and failed the explicit whole-screen denial assertion. Structured record classified `RED_EVIDENCE_OK`; test commit `68f491d` preceded the drag extension. | Final complete native suite 14/14, including all eight Plan 11-02 cases, both cancellation mechanisms and ordinary-frame control. |

The earlier socket failure, premature reservation/model barriers and nested-group fixture timeout were classified as invalid behavioral evidence. They did not authorize implementation. The user explicitly authorized a fresh bounded repair after the checkpoint. Failed reports and their semantic distinctions remain in [11-02-EXECUTION.md](11-02-EXECUTION.md) (full gate history and retained fixture failures). Ignored raw reports retain diagnostic host paths and were kept outside publishable commits.

## Decisions Made

- Adapt the pinned native interaction seam while preserving all unmarked frame paths. Official reference: BlockSuite, [edgeless data structure](https://github.com/toeverything/blocksuite/blob/main/docs/components/editors/edgeless-data-structure.md) (frame/group relationships). The exact installed 0.22.4 handlers and current Context7 documentation informed the seam.
- Keep frame-resize preview private until pointer release, when the existing wrapper can reserve all targets. Tests observe that lifecycle directly; they use native selection APIs only to prepare selection, then exercise real pointer gestures.
- Restore leaf temporary geometry before native drag completion on cancellation. Native transaction/history behavior owns the final commit, and derived groups follow leaves.
- Retain phase-wide DESIGN-01 as open for the remaining approved plans. Shared roadmap, state and requirement aggregation are assigned to the parent executor.

## Deviations from Plan

1. **[Rule 3 — Blocking fixture issue] Corrected event timing and supported native fixture actions.** The initial expanded helper awaited admission before the existing deferred frame wrapper requested it. Diagnostic hit-target inspection and local wrapper source established the actual release-time admission. Nested groups now use More → Group section, and the ordinary control starts from an independently drawn shape. Duplicate graph subscriptions were removed while retaining all atomicity assertions. Commit: `68f491d`.
2. **[Rule 1 — Bug] Added whole-screen drag lock and cancellation handling.** The native move path expanded a marked frame into descendants without denying the move for a locked child. The new marker-scoped interactivity extension preserves the reserved closure and restores abandoned geometry. Commit: `4a4584c`.
3. **[Rule 3 — Test cleanup] Awaited the exact expected denial console event.** The intentional peer-reservation POST 409 was correctly denied but reached the runtime error collector during cleanup. The test now matches its action, status, endpoint and exact console text, then removes exactly one expected owner error while preserving all unexpected errors. Commit: `4a4584c`.

## Deferred Issues and Limits

- The earlier fixture that drew an ordinary frame around an existing Dashboard child produced a local-versus-durable graph mismatch before resize. Its cause remains uninvestigated and is retained separately in the execution evidence. The approved ordinary-frame resize control uses a supported independent shape/frame fixture and passes. The observation was handed to the parent for the cross-phase defect register.
- Existing build warnings about chunk sizes, mixed dynamic/static imports and runtime environment flags remain outside this plan's changes.
- This plan adds no placeholder behavior, skipped tests or unrun required verification. It introduces no new security boundary beyond the reviewed native pointer-to-shared-document interaction.

## Next Phase Readiness

Plan 11-02 is complete. The approved selected-screen insertion and later collaboration/access matrices can build on the verified geometry and reserved native gesture behavior. The final test process has terminated, and the browser/build slot is released.

## Self-Check: PASSED

All declared created files exist, all five recorded plan commits are ancestors of the final source head, and the final JUnit report contains 14 test cases with zero failure, error or skipped nodes. Shared planning updates remain delegated to the parent executor.
