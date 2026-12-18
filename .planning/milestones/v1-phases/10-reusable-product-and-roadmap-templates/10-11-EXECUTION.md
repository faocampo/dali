# Plan 10-11 execution evidence

## Scope and provenance

Execute [10-11-PLAN.md](10-11-PLAN.md) (42 approved UI obligations and template/canvas interaction acceptance) against [10-UI-SPEC.md](10-UI-SPEC.md) (approved template surfaces and states). Starting revision: `885e3f4`. Preserve unrelated collaboration/comments/durability work, including the pre-existing comment-entry effect in the canvas host. Existing recovery exceptions in backlog 999.18 remain deferred; this plan does not rerun or close them.

Tests use authenticated synthetic identities, native canvas content, actual template APIs and scoped response barriers. Raw logs, screenshots, browser error contexts, JSON manifests and diagnostic traces are retained outside the public repository. Public evidence below contains synthetic behavior and repository-relative references only.

The state matrix has one independently identified test for every UI-01–UI-42 row. Its reporter records expected, ran, passed, failed, skipped and unrun separately, together with browser, candidate revision, candidate diff digest and per-row artifacts. Responsive evidence covers 1440, 707, 390 and 320 CSS pixels. CSS 200% scaling is explicitly labeled; native browser zoom, physical fullscreen Escape, native IME candidate selection and touch-keyboard review remain separate final-review obligations.

## Preserved initial evidence

| Run | Result | Interpretation |
|---|---|---|
| Interaction startup 1 | No tests ran | Sandbox denied local fixture binding; authorized escalation enabled the local service. |
| Interaction startup 2 | No tests ran | Build encountered a test-authoring compile window; compile errors corrected before behavioral execution. |
| Initial interaction Chromium | 2 passed, 4 failed, 0 skipped | Real heading-focus and voting-popover-yield failures. Two fixture assumptions corrected as described below. |
| Initial bounded UI matrix | 17 passed, 8 failed, 17 unrun, 0 skipped | Stopped at the explicit diagnostic maximum of eight failures. Unrun rows remain unrun. |

Initial matrix failures:

- **UI-05:** Personal-empty guidance differed from the approved contract.
- **UI-07:** Fetch-failure guidance differed from the approved contract.
- **UI-10:** Gallery rendered three columns at 707px rather than the required two.
- **UI-12:** The first measurement assumed a numeric computed line-height; inherited `normal` made its arithmetic unsuitable. The corrected assertion explicitly verifies the approved 14px/21px typography, two-line clamp and rendered height. This initial failure is not presented as independent proof of clipping.
- **UI-13:** Clearing the board-name field still created a board using the template name. This was an actual validation defect.
- **UI-15:** Unsupported-version feedback used generic content-unavailable wording.
- **UI-17:** Missing/incomplete required-image feedback differed from the approved recovery guidance; the preceding thumbnail-only failure assertions passed and allowed valid content use.
- **UI-25:** Empty capture lacked the approved next-action guidance.

Initial interaction fixture corrections:

1. Active presentation intentionally suspends editing and removes template mutation entries. The original scenario attempted a hidden entry. The corrected test verifies this safety behavior, stops presentation, then enters actual native fullscreen through a trusted click to exercise editable template portals separately. Presentation safety was preserved.
2. A native shape fixture treated `String(undefined)` as nonempty text. Selection now requires actual non-null native text before starting the real voting session. No artificial eligible card is injected.

RED test commits: `7743dcc` (state matrix and reporter), `361ac42` (interaction scenarios). Both static checks and whitespace validation passed before these commits.

## First repair candidate

Changes included explicit blank-board-name validation, exact feedback copy, approved responsive grid thresholds and typography, gallery heading focus, topmost Escape handling, scoped tool-panel yielding, and singular capture counts.

| Gate | Result |
|---|---|
| Complete Chromium UI matrix | **41/42 passed**, 0 skipped, 0 unrun |
| Complete three-engine interaction matrix | **15/18 passed**, 0 skipped |
| Browser TypeScript | Passed |
| Server TypeScript | Passed |
| Whitespace | Passed |

Remaining UI failure: **UI-26** showed “Preparing template content…” during a held save POST instead of “Saving template…”. The operation reference changed after the busy render without a reactive phase transition. The second candidate adds an explicit submission state.

Remaining interaction failures: exact gallery/capture invoker focus restoration in WebKit, and native fullscreen retention after detail closure in Firefox. Explicit focus of the actual entry control addresses the WebKit behavior. A focused second-candidate run passed **5/6** and retained the Firefox failure. Its event trace shows fullscreen present when detail became ready and an exit during the close-click interval; further cause analysis is recorded below when complete.

Rendered desktop/narrow inspection also found the long detail title compressed beside navigation and the board-name label missing the specified inset/type treatment. The second candidate reflows narrow detail headings, applies the approved field inset and preserves card focus outlines. These are contract-scoped refinements; full phase visual audit remains Plan 10-12.

## Final verified UI task

Task 10-11-01 is committed as `50422c4` (`fix(10-11): satisfy template UI state contract`). Its committed scope includes capture feedback/counts/submission status, detailed content/asset feedback, explicit blank-board-name validation, responsive geometry/typography/focus outlines, gallery copy, and rendered assertion follow-up.

Verification used the frozen shared working-tree candidate, including the explicitly retained uncommitted Task 2 changes and pre-existing unrelated work. The post-commit run confirms unchanged candidate behavior after the narrow Task 1 commit; it is not a claim that a clean checkout of that commit was tested in isolation. Candidate revision/diff fingerprints are retained with the external matrix evidence.

| Final check | Observed result |
|---|---|
| Canonical Chromium state matrix | **42/42 passed**, zero failed/skipped/unrun |
| Post-commit tracer plus affected gallery/new-board regression | **47/47 passed**: all 42 state cases repeated, plus five existing gallery/new-board cases |
| Template client unit tests | **35/35 passed** |
| Catalog client unit tests | **3/3 passed** |
| Browser and server TypeScript | Both passed |
| Whitespace | Passed |
| Scoped Impeccable detector | No findings |
| Scoped desktop/320px rendered inspection | Completed; narrow title reflow and field inset confirmed |

The final state manifest contains 42 unique IDs. Every row retains four width screenshots, a CSS-200%-scaling screenshot, responsive measurements and its assertion record. Actual rendered text contrast and focus-ring geometry/clipping are asserted. The full visual audit and native inputs remain later review obligations.

Commands used (evidence destinations are supplied externally):

```sh
npm run test:browser -- tests/templates-ui.spec.ts --project=prod --workers=1 --grep @10-11-matrix --reporter=list,./tests/templates-ui-matrix.ts
npm run test:browser -- tests/templates-ui.spec.ts tests/templates-gallery.spec.ts tests/templates-new-board.spec.ts --project=prod --workers=1 --grep '@10-11-matrix|@10-06|@10-07' --reporter=list,./tests/templates-ui-matrix.ts
npm run test -- src/templates
npm run test -- src/boards/template-catalog.test.ts
npm run typecheck
npm run typecheck:server
git diff --check
```

## Remaining interaction checkpoint

The final complete interaction gate ran with unmodified browser primitives and passive event tracing:

```sh
npm run test:browser -- tests/templates-interaction.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --grep @10-11-interaction
```

Result: **17/18 passed**, zero skipped; Chromium **6/6**, Firefox **5/6**, WebKit **6/6**. Both WebKit exact-invoker focus failures are corrected. Task 10-11-02 remains incomplete.

**Exact residual:** In Firefox, actual native fullscreen activation, template-gallery portal containment and detail readiness succeed. After activating **Close templates**, `document.fullscreenElement` is `null`; the assertion in `tests/templates-interaction.spec.ts` (fullscreen eligibility/portal scenario) fails. The later capture and insertion assertions in that Firefox scenario remain unreached. Chromium and WebKit execute those later assertions successfully.

Bounded diagnostics retained:

- Passive fullscreen/focus phase chronology reproduces the exit during the detail-close interval.
- Tracing did not observe an unexpected application `exitFullscreen()` call before the exit.
- Offscreen preview-frame removals retained fullscreen synchronously in the observed trace; a causal connection is unproven.
- Minimal native dialog show/close, removal while open, close-after-removal, and iframe append/removal probes retained fullscreen. These successful minimal probes do not establish that the actual application path is correct.
- The richer application trace records fullscreen exit near dialog removal; the removal may follow portal reparenting caused by fullscreen exit. Temporal proximity does not establish causality.
- Diagnostic method/prototype overrides were removed before the final 18-case gate. No speculative fullscreen workaround was applied.

Concrete continuation: preserve the failing assertion and isolate the actual Firefox action/portal transition using a browser trace with DOM snapshots and the existing passive chronology. Compare trusted pointer activation with the same real native fullscreen root; check root identity, focus restoration and portal lifecycle. A headed/native Firefox observation can distinguish an automation limitation from a user-visible failure, but neither explanation is currently established.

The initial active-ballot interaction case inserted Roadmap during setup, then proved modal pointer isolation, retained timer/ballot state and restored voting controls. The bounded expanded follow-up performs an actual second insertion while both the ballot and timer are active: **3/3 passed across Chromium, Firefox and WebKit**, zero skipped, exit 0. It verifies fresh native objects and selection, preservation of original objects and exact ballot/session/timer records, zero accidental votes, and working timer plus original-card locate/vote controls afterward. This supplements the preserved 17/18 full-run result; it does not turn the Firefox fullscreen failure into a pass.

```sh
npm run test:browser -- tests/templates-interaction.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --grep 'modal pointer and insertion preserve live ballot and running timer'
```

Task 2 candidate changes remain uncommitted deliberately: gallery focus/Escape handling; explicit canvas/library entry focus; scoped template tool-panel yielding; corresponding interaction tests. The pre-existing unrelated comments effect remains preserved. Full-phase requirements, Plan 10-12 and earlier deferrals remain unchanged. No new failure is assigned to backlog 999.18, and no scoped acceptance or new deferral is inferred.

[10-12-PLAN.md](10-12-PLAN.md) (independent verification and final human review) remains the later phase gate. This checkpoint does not claim plan or phase completion.


## User disposition — 2026-11-13

The user explicitly deferred the Firefox fullscreen issue to backlog 999.19 and authorized final Phase 10 verification. This supersedes the preceding blocker disposition request. Plan10-11 is scoped closed with the exact17/18 result retained. The later Firefox capture/insertion assertions remain unverified. Current static checks passed again before the narrow interaction commit; unrelated comments changes remain excluded. Proceed Plan10-12 without re-asking this disposition.
