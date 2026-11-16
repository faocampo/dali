---
phase: 11-editable-mockups
plan: "06"
subsystem: canvas
tags: [mockups, templates, capture, export, native-content, checkpoint]
requires:
  - phase: 11-05
    provides: Native mockup gallery and independent insertion lifecycle
provides:
  - Exact marked-screen capture closure without adopting overlapping references
  - Required native template closure validation before preview readiness
  - Opaque designed screen backgrounds in frame and selection PNG exports
affects: [11-07, 11-08, 11-09]
tech-stack:
  added: []
  patterns: [Required content validation precedes optional thumbnail rendering]
key-files:
  created: [src/templates/TemplateDetail.test.ts, tests/mockups-reuse.spec.ts, tests/mockups-coexistence.spec.ts]
  modified: [src/templates/capture.ts, src/templates/capture.test.ts, src/templates/TemplateDetail.tsx, src/canvas/presentation-export.ts]
key-decisions:
  - Preserve explicit screen membership and the inherited spatial behavior of ordinary frames.
  - Reject incomplete native references before readiness while retaining optional-thumbnail fallback for complete content.
  - Stop coexistence fixture repair at the three-attempt boundary and retain all unreached acceptance assertions.
requirements-completed: []
actuals:
  tokens: 10390
  tasks: 2
  commits: 10
commits: 10
plan_head_before: 7ff21c0ca8b72ea35be2fd62ee621f997a799b24
plan_head_after: 44aedc9deccab6f09db9fe1b4dfecba9492aa929
status: blocked
checkpoint_date: 2026-11-16
---

# Phase 11 Plan 06: Mockup Reuse and Export Checkpoint Summary

**Exact screen capture, independently editable reuse and native PNG backgrounds are verified; coexistence remains blocked by a native-note focus assertion in its test fixture.**

This is a checkpoint with **2/3 tasks complete**. DESIGN-01 and the plan remain open. Shared STATE, ROADMAP, REQUIREMENTS and WINDOWS updates belong to the parent executor; this checkpoint does not advance them.

## Tasks and commits

| Task | Status | Commits and evidence |
| --- | --- | --- |
| 11-06-01 — Independently editable Templates reuse | Complete | `70d86bc` capture RED; `e9c0c7a` independent reuse journeys; `83f9513` incomplete-content RED; `a5601e3` capture and required-content corrections. All three reuse cases pass. |
| 11-06-02 — Frame and selection export backgrounds | Complete | `e9c0c7a` downloaded-pixel RED; `9d57d00` native background rendering. All three export cases and both ordinary-frame controls pass. |
| 11-06-03 — Reference, comment and collaboration coexistence | Blocked | `d8a4fa0` preserves the full incomplete journey and failure diagnostics. Later geometry, native comments, peer-history, concurrent movement and reopen assertions remain unreached. |

The token actual is the character length of the realized diff across seven owned source/test files divided by four, rounded up. The measured ten-commit range includes six owned commits and four concurrent Plan 11-07 commits in the shared checkout. The base and end hashes define the exact range; documentation commits are outside it. Exact task-start duration was not recorded.

## Verified behavior

- Marked-screen capture follows explicit child/group closure, including outlying declared children, without adopting unrelated content merely located inside its bounds. Marker, formatting and ordinary-frame spatial capture remain preserved.
- A real screen is captured through Templates, saved and reopened, inserted twice, edited independently, synchronized to a peer, reopened again and duplicated through native controls. A selected component survives source-object deletion and reload, then produces two independently editable copies.
- E7 exercises an empty personal gallery, delayed capture thumbnail and content reads, definite save rejection with retained name/content, over-limit name validation and a valid 120-character name, and missing required children with explicit error/disabled insertion.
- Required native identity, parent, group, frame, connector and image-companion references are checked before readiness. Bounded traversal rejects cycles. Complete screens and blank screens remain usable without requiring an optional thumbnail.
- Frame and selected-object PNGs preserve opaque screen backgrounds, navigation and text pixels at 1×/2× with white and transparent settings. Selection padding retains expected outside transparency. Editing a native heading and regenerating produces changed text pixels. Blank screens preserve their designed background.

## Frozen verification

The final combined candidate finished **39/42 passed**, zero skipped. All **504** source/server/test/script/root-configuration fingerprints matched after the run. The preserved manifest is `.gsd/11-07-completion-manifest.json`; the full report, log and copied results are retained in ignored local evidence under the corresponding completion prefix.

| Slice | Result |
| --- | --- |
| Owned reuse cases | 3/3 passed |
| Owned export cases | 3/3 passed |
| Owned coexistence case | 0/1; fixture focus assertion failed |
| Inherited ordinary-frame export | 2/2 passed |
| Inherited native template capture | 2/2 passed |
| Related access cases, owned by 11-07 | 9/9 passed |
| Related recovery cases, owned by 11-07 | 12/13 passed |
| Related gallery UI cases | 8/9 passed |
| Focused capture/detail/export unit tests | 33/33 passed |
| Client and server TypeScript | Passed |
| Scoped diff/privacy review | Passed |

All six owned reuse/export cases passed again on the final frozen candidate. The final unit/static checks ran after that candidate's source and tests were fixed. The tests use real native/UI mutations and synthetic service fixtures. This is local shared-checkout evidence, with preserved unrelated changes; no clean-checkout CI or release claim is made.

Rendered visual review inspected the saved long-name gallery PNG at 1280×800: bounded preview loading area, reachable search/tabs/close/actions and inherited two-line title clamp. The native-note diagnostic PNG was also inspected. A completed coexistence presentation image could not be produced because that journey did not reach its final screenshot.

## Deferred Issues — Blocking checkpoint

The coexistence fixture exhausted three repair attempts:

1. Add a focus barrier before native note typing after the initial immediate typing failed to reach the peer snapshot.
2. Target the actual populated note text and check for a focused editable descendant after the outer-container focus assertion failed.
3. Click the visible inner native editor to place the caret, then require that inner element to be focused.

The third attempt reveals the precise remaining fixture error. After clicking `.inline-editor`, native behavior places **focus on the outer `.edgeless-note-page-content`** and the **DOM caret inside `.inline-editor`**. The model is selected, editing is true and readonly is false. The current test incorrectly requires the inner editor itself to own focus. Earlier failures had BODY focus and no caret; the last click fixes that prerequisite but the assertion still targets the wrong node.

Required continuation: use the observed outer editing-host focus plus a caret inside the intended inner editor as readiness, retain all original content/convergence/undo/geometry/comment assertions, then run the complete coexistence journey. Any newly exposed shared production defect must be assigned to its owning module. No further repair was attempted after the bounded limit.

The failed reports and explicit before-cleanup JSON/PNG are retained at `.gsd/11-07-completion-test-results/` under the coexistence case directory. The independent Plan 11-07 recovery-dismissal and pending-gallery failures remain that plan's blockers; their intermittent passing diagnostic does not establish a root cause. The parent's existing ordinary-frame ownership mismatch and oversized-request-body findings remain untouched.

## Deviations from Plan

- **[Rule 1 — Bug] Capture closure:** excluded spatial inference for marked screens after a failing unit assertion proved unrelated-reference adoption.
- **[Rule 2 — Missing required validation] Template readiness:** the parent authorized the scoped extension to TemplateDetail and its new unit test file after genuine browser RED proved incomplete screen references were treated as optional preview failure. Required-content validation now precedes readiness; complete content retains the inherited optional-thumbnail fallback.
- **[Rule 1 — Bug] Export background:** exact downloaded-pixel assertions proved transparent screen backgrounds. Marked native frame backgrounds now render below constituents using the pinned native theme color resolver; ordinary-frame behavior remains covered by unchanged controls.
- **[Rule 3 — Fixture corrections] E7 and coexistence:** the initial long-name fixture exceeded the existing 120-character limit. It now explicitly verifies that boundary before saving a valid long name. Coexistence readiness corrections and their failures remain recorded above.
- Independent export work was verified during the ongoing E7 tracer investigation to share serialized build slots. The reuse task was not marked complete until the full E7 state sequence passed; all production corrections had genuine target-assertion RED first.

## RED evidence and retained failures

Capture membership, missing export background and incomplete required-template references each have actual failed target assertions with `RED_EVIDENCE_OK` classification. The first capture TAP record was rejected by the parser; the unchanged target was rerun with JUnit and classified successfully. The initial evidence-record creation syntax failure is retained and never treated as RED. The partial-content browser failure and seven focused unit failures preceded the validation implementation.

No implementation stubs or new security-relevant endpoints, credentials, schema changes or external dependencies were introduced. Required unrun coexistence assertions must remain visible in the parent's defect ledger; they are not accepted deferrals.

## References

- [11-06-EXECUTION.md](11-06-EXECUTION.md) (run chronology, failed evidence and corrections).
- BlockSuite, [Edgeless editor documentation](https://github.com/toeverything/blocksuite/blob/main/docs/components/editors/edgeless-editor.md) (native canvas, frame and collaboration architecture), retrieved through Context7. The exact `ThemeProvider.getColorValue` signature was verified in the pinned installed 0.22.4 source after the documentation lookup did not expose that method.

## Self-Check: PASSED

All seven owned source/test files and both planning artifacts exist. All six listed owned commits are ancestors of the recorded implementation head. Scoped task commits delete no tracked files. Owned source/test changes are committed. The successful self-check confirms this checkpoint's evidence and files; it does not mark Task 11-06-03 or the plan complete.
