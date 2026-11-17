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
  - Preserve all bounded repair cycles and retain all unreached acceptance assertions.
requirements-completed: []
actuals:
  tokens: 11452
  tasks: 2
  commits: 19
commits: 19
plan_head_before: 7ff21c0ca8b72ea35be2fd62ee621f997a799b24
plan_head_after: 41cf60fd3526e554212d13db66ec6bf8d3ca3608
status: blocked
checkpoint_date: 2026-11-17
---

# Phase 11 Plan 06: Mockup Reuse and Export Checkpoint Summary

**Exact screen capture, independently editable reuse and native PNG backgrounds are verified; coexistence remains blocked because a correctly targeted note click retains the previous image selection.**

This is a checkpoint with **2/3 tasks complete**. DESIGN-01 and the plan remain open. Shared STATE, ROADMAP, REQUIREMENTS and WINDOWS updates belong to the parent executor; this checkpoint does not advance them.

## Tasks and commits

| Task | Status | Commits and evidence |
| --- | --- | --- |
| 11-06-01 — Independently editable Templates reuse | Complete | `70d86bc` capture RED; `e9c0c7a` independent reuse journeys; `83f9513` incomplete-content RED; `a5601e3` capture and required-content corrections. All three reuse cases pass. |
| 11-06-02 — Frame and selection export backgrounds | Complete | `e9c0c7a` downloaded-pixel RED; `9d57d00` native background rendering. All three export cases and both ordinary-frame controls pass. |
| 11-06-03 — Reference, comment and collaboration coexistence | Blocked | `d8a4fa0`, `5c9a0ad`, `2e30719` and `41cf60f` preserve the full incomplete journey and failure diagnostics. The latest focused run passes exact text-model checks, durable acknowledgement, editing exit, insertion history, screen movement and image movement, then fails exact note preselection. Later resize, native comments, concurrent movement and reopen remain unreached. |

The token actual is the character length of the realized diff across seven owned source/test files divided by four, rounded up. The measured nineteen-commit range includes nine owned implementation/test commits, five concurrent implementation/test commits and five earlier checkpoint-documentation commits. The base and end hashes define the exact range; subsequent documentation commits are outside it. Exact task-start duration was not recorded.

## Verified behavior

- Marked-screen capture follows explicit child/group closure, including outlying declared children, without adopting unrelated content merely located inside its bounds. Marker, formatting and ordinary-frame spatial capture remain preserved.
- A real screen is captured through Templates, saved and reopened, inserted twice, edited independently, synchronized to a peer, reopened again and duplicated through native controls. A selected component survives source-object deletion and reload, then produces two independently editable copies.
- E7 exercises an empty personal gallery, delayed capture thumbnail and content reads, definite save rejection with retained name/content, over-limit name validation and a valid 120-character name, and missing required children with explicit error/disabled insertion.
- Required native identity, parent, group, frame, connector and image-companion references are checked before readiness. Bounded traversal rejects cycles. Complete screens and blank screens remain usable without requiring an optional thumbnail.
- Frame and selected-object PNGs preserve opaque screen backgrounds, navigation and text pixels at 1×/2× with white and transparent settings. Selection padding retains expected outside transparency. Editing a native heading and regenerating produces changed text pixels. Blank screens preserve their designed background.

## Frozen verification

The latest focused coexistence candidate failed exact note preselection with all **504** input fingerprints unchanged. Its manifest is `.gsd/11-06-cycle4-pointer-manifest.json`; report, log and copied results remain in ignored local evidence under the corresponding cycle4-pointer prefix. Both TypeScript checks and the 33 owned unit tests pass on this candidate. No full regression was rerun after that focused failure.

The preceding authorized continuation's full candidate finished **42/43 passed**, zero skipped, in 4.3 minutes. All **504** source/server/test/script/root-configuration fingerprints matched after that run. The preserved manifest is `.gsd/11-07-resume-final-manifest.json`; the full report, log and copied results are retained under the corresponding resume-final prefix. The table below describes that earlier full candidate, before the latest fixture corrections. The earlier 39/42 checkpoint and every intervening failure remain preserved.

| Slice | Result |
| --- | --- |
| Owned reuse cases | 3/3 passed |
| Owned export cases | 3/3 passed |
| Owned coexistence case | 0/1; first-note durable acknowledgement failed |
| Inherited ordinary-frame export | 2/2 passed |
| Inherited native template capture | 2/2 passed |
| Related access cases, owned by 11-07 | 9/9 passed |
| Related recovery cases, owned by 11-07 | 14/14 passed |
| Related gallery UI cases | 9/9 passed |
| Focused capture/detail/export unit tests | 33/33 passed |
| Client and server TypeScript | Passed |
| Scoped diff/privacy review | Passed |

All six owned reuse/export cases passed again on the preceding full frozen candidate. The latest focused candidate changed only the coexistence fixture and has fresh unit/static checks. The tests use real native/UI mutations and synthetic service fixtures. This is local shared-checkout evidence, with preserved unrelated changes; no clean-checkout CI or release claim is made.

Rendered visual review inspected the saved long-name gallery PNG at 1280×800: bounded preview loading area, reachable search/tabs/close/actions and inherited two-line title clamp. The native-note diagnostic PNG was also inspected. A completed coexistence presentation image could not be produced because that journey did not reach its final screenshot.

## Deferred Issues — Blocking checkpoint

### Latest authorized cycle

The user authorized correcting the reservation wait and continuing. Three corrections were exercised:

1. Select the visible target, verify the exact native selected ID, correlate successful reservation request objectIds with the requested ID, and wait for editing-access status to clear before dragging.
2. Require the exact typed text in the peer's native model before Escape, preventing the existing acknowledgement helper from comparing two still-empty snapshots.
3. Move the real pointer and require native pointer-position convergence before the click; wait for the initial creation lease to release before starting note editing.

The final run passes creation release, both exact text-model checks, durable acknowledgement, editing exit, insertion undo/redo, screen movement and image movement. At the note, DOM hit testing identifies its native mask, the current viewport maps to model point [78,78] inside its [-130,-130,260,260] bounds, native hit testing identifies the requested note, and the native pointer-position barrier passes. Nevertheless, the click retains the previous image's selection. The exact preselection assertion fails before note drag/reservation is attempted.

This narrows the remaining investigation to native click handling or reservation replay. It supersedes the earlier inference that generic response correlation alone would resolve movement. No production cause is established and no fourth correction was attempted after the bound. Commit `41cf60f` preserves the correlation, stronger readiness assertions and lease/hit-test diagnostics. Later resize, comments, concurrent movement, reload and viewer assertions remain required and unexecuted.

### Earlier reservation-diagnostic cycle

After the user authorized fixing the remaining case, three corrections were exercised:

1. Combine native inner Escape, exact acknowledgement and explicit editing exit. This passed initial persistence but exposed the note mask intercepting populated-text re-entry.
2. Reenter through the visible note container, preserving the inner caret check. Both edits, exact acknowledgement, editing exit, insertion undo/redo and independent screen/image movement passed; note movement still failed.
3. Wait for the exact peer text in the owner's local model before image upload, after an observation-only diagnostic run exposed an echo-convergence race in the existing acknowledgement helper.

The final pointer diagnostic reaches the note movement. `elementsFromPoint` identifies the note's native mask, but the successful `/live/reserve` response accepted by the helper contains the previous image's ID. Selection is empty and editing=false when that generic response wait resolves. The requested note bounds remain unchanged. This proves that the helper has not established admission of the requested note gesture. Correlating reservation object IDs and observing native admission is the next candidate, still unexecuted after the three-correction bound. No fourth fix or assertion weakening was applied. Commit `2e30719` preserves the exact diagnostic and improved entry/exit/convergence sequence.

The source implementation is unchanged during this cycle. A product-defect claim requires further evidence; later resize, comments, concurrent movement, reopen and viewer assertions remain open.

### Previous authorized cycle

The user authorized a new bounded correction cycle on 2026-11-17. Three corrections were exercised:

1. Observe outer editable focus plus an inner DOM caret. Both note edits and peer-history preservation passed, followed by screen and image movement. Independent note movement failed while the peer's native editing state remained true after Escape.
2. Explicitly exit editing with Select, editor-host focus and Escape, then verify editing=false. Exiting immediately after typing left the local note text absent from the durable snapshot, and the original acknowledgement assertion failed.
3. Await durable acknowledgement before that explicit exit. The same acknowledgement failed while the inner editor was still active. The final 43-case run therefore stopped coexistence before later checks.

The observed successful first-run text sequence includes Escape from the inner editing session before acknowledgement. A next candidate would retain that proven Escape and acknowledgement, then separately end native editing. This sequence remains **unexecuted** because the renewed three-correction bound is exhausted. No fourth correction or weakened assertion was applied. The continuation test state is committed as `5c9a0ad`; the parent owns the mandatory continuation decision and shared defect register.

### Earlier checkpoint history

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

All seven owned source/test files and both planning artifacts exist. All nine listed owned implementation/test commits are ancestors of the recorded implementation head. Scoped task commits delete no tracked files. Owned source/test changes are committed. The successful self-check confirms this checkpoint's evidence and files; it does not mark Task 11-06-03 or the plan complete.
