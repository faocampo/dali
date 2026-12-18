---
phase: 09-voting
plan: "10"
status: complete
subsystem: voting-ui
tags: [native-overlays, privacy, local-navigation, lifecycle, browser-matrix]
requires:
  - phase: 09-09
    provides: Responsive voting controls and persistent fullscreen controller
provides:
  - Recipient-scoped native card badges and exact ballot-row focus
  - Local collapsed-topic reveal with explicit follow exit and lifecycle restoration
  - Strict observed coverage of all 50 approved UI states in three production engines
affects: [09-11, 09-12]
tech-stack:
  added: []
  patterns: [single-controller-projection, local-native-render-adapter, executed-state-accounting]
key-files:
  created: [src/canvas/voting/VotingBadges.tsx, tests/voting-ui-matrix-support.ts, tests/voting-ui-matrix-reporter.ts]
  modified: [src/canvas/voting/anchors.ts, src/canvas/BlockSuiteCanvas.tsx, src/header/VotingControls.tsx, src/header/voting.css, tests/voting-ui.spec.ts, tests/follow-me-fixtures.ts]
key-decisions:
  - Project the existing recipient controller through scoped local state without a second controller or private custom-event payload.
  - Reveal only the native target ancestor path using reversible local descriptors and render-tree copies, preserving shared document bytes.
  - Yield badge pointer targets during native interactions and restore idle activation afterward.
  - Count executed rendered assertions in every required engine and reject absent, failed, skipped or retried outcomes.
  - Record actual native Escape outcomes separately from Fullscreen API cleanup verification.
requirements-completed: []
requirements-addressed: [VOTE-01, VOTE-03, VOTE-04]
duration: 99 minutes from retained RED run to implementation completion
completed: 2026-11-07
actuals:
  tokens: 23169.5
  tasks: 2
  commits: 3
commits: 3
plan_head_before: 204a0a9a4ad89b7feb356152571b0b3acf53e0e4
plan_head_after: e58cdd479bf2b98a2443fc2119b6782465b4114a
---

# Phase 9 Plan 10: Native voting badges and complete UI-state coverage Summary

Voting badges now follow exact native cards, expose only the current recipient's active counts or completed aggregate totals, focus the matching ballot row, and yield pointer input during canvas gestures. Locate reveals an exact collapsed topic locally and restores its native descriptors on shared updates, deletion, panel close and board departure. All 150 approved state/project obligations passed through executed browser assertions.

## Accomplishments

- Mounted the overlay beside existing canvas overlays, with board/account/access-generation fencing, finite native geometry, offscreen/collapsed suppression, selected-object priority and 40px/44px targets. Closed panels and revoked access remove badges.
- Reused the single installed voting controller through typed module-local projection. Authenticated Owner, Editor and observer assertions verify distinct private counts, observer eligibility-only copy, final aggregate equality, and read-loss cleanup.
- Added deliberate Stop following before Locate. The native reveal adapter overrides only required local visibility getters, preserves inherited setters, copies ancestor render details and restores the original descriptors/details. It does not write shared collapse metadata or invoke shared layout.
- Verified unchanged saved document bytes and native serialization during local reveal, actual second-client collapse updates, admitted native peer deletion, and exact restoration on retained native objects after SPA board departure.
- Preserved actual native drag, resize and comment interaction. A native active-interaction subscription makes badge targets pointer-transparent throughout a gesture; a subsequent badge click still focuses its exact row.
- Restored confirmation focus to its explicit initiating button across engines, including WebKit's mouse-focus behavior.
- Added all 50 approved state pairs, reached through authenticated setup, live state, scoped read barriers, real native actions and actual lifecycle changes. The reporter requires three exact production projects, successful nested assertions, zero skips/retries/errors and unchanged source fingerprints.

## Task Commits

1. `0d41bdd` — Task 1 RED: recipient badge and ballot-row focus requirement.
2. `3334d73` — Task 1 implementation: private native badges and deliberate local locate.
3. `e58cdd4` — Task 2: complete state accounting, native pointer preservation, explicit confirmation focus and verified lifecycle fixtures.

Commit count is measured from the persisted plan ledger before completion metadata. Actual tokens are realized committed diff characters divided by four. No tracked files were deleted. Only this plan's canvas import/mount hunks were staged; the preexisting comments effect and unrelated dirty files remain unstaged. Existing guide files were untouched. Parent owns STATE/ROADMAP updates.

## Validation

| Command or gate | Actual result |
| --- | --- |
| `npm run test:browser -- tests/voting-ui.spec.ts --project=prod --workers=1 --grep @09-10` | Task 1 completion probe: 9/9 passed in 53.7 seconds, including four matrix journeys and five native cases. |
| `npm run test:browser -- tests/voting-ui.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --reporter=./tests/voting-ui-matrix-reporter.ts` | Final source: 54/54 browser cases passed in 255 seconds; 18 per engine. All 150 state/project obligations passed; 50 unique rows and 90 executed nested matrix assertions per engine. Zero issues, skips or retries. |
| `node tests/voting-ui-matrix-reporter.ts --self-test` | Passed exact-50 catalog and missing/failed/declaration-only/reused-assertion rejection checks. This is synthetic validator evidence. |
| `npm run typecheck` followed by `npm run typecheck:server` | Both passed on the final source before the task commit. |
| `git diff --cached --check` and staged privacy review | Passed; only seven intended Task 2 files were staged. |
| Post-commit source-fingerprint comparison | Matched the passing matrix exactly. |

The final machine report is generated at `test-results/voting-ui-matrix.json` (ignored synthetic browser evidence). Its source SHA-256 is `e4cf23d6d7ad634316f9ee4f56d4b3a8909eb018c10423530487e98a34a560fe`. The run started at `3334d73` with pending Task 2 edits; after committing `e58cdd4`, the complete measured source fingerprint remained identical. Validation used the shared working checkout, including its preserved unrelated preexisting changes.

Rendered assertions cover widths 1440/707/390/320, short visual viewports, long/unbroken text, accessible names, keyboard traps, reduced motion, confirmed counts, stale confirmation retirement, exact native deletion, follow navigation, scope cleanup and pointer usability. Desktop fullscreen geometry additionally compares the badge's actual DOM bounds to the native selected rectangle's actual DOM bounds, requiring the 8px lower-right offset within 0.01px precision. Synthetic screenshots were inspected; a transient fullscreen position prompted that stronger independent assertion.

## Fullscreen Evidence Boundaries

| Engine | Observed native Escape result | Verified cleanup |
| --- | --- | --- |
| Chromium (`prod`) | Harness Escape retained fullscreen; native keyboard exit remains unverified. | Truthful presenting state and unchanged camera, then actual Fullscreen API exit, single controller and retained ballot. |
| Firefox (`prod-firefox`) | Native Escape exited fullscreen. | Presentation cleanup, unchanged camera, single controller and retained ballot. |
| WebKit (`prod-webkit`) | Native Escape exited fullscreen. | Presentation cleanup, unchanged camera, single controller and retained ballot. |

Firefox's native fullscreen expanded a requested 320px viewport to an observed 1366px visual viewport. Fullscreen assertions use that actual viewport and require native ancestry; genuine 320px modal assertions execute before entry. Its screenshot capture may remain cropped to the requested width. Native browser zoom, Chromium's real keyboard exit and the later scoped human disposition remain for Plan 09-12. This summary records completion of Plan 09-10's automated scope; phase-wide acceptance remains pending.

## TDD and Execution History

The initial authenticated RED case failed on the missing recipient badge. Additional actual failures established follow/local-reveal behavior, cross-engine focus, and badge interference with native resizing before their corrections. The canonical machine RED-evidence classifier was not run. Initial production edits began after observed RED but before its test commit; the exact prescribed commit timing was not followed. Matrix preparation also began before Task 1's implementation commit. These are process deviations; full formal TDD-gate compliance is not claimed.

Failed and interrupted logs, machine reports and available artifacts are retained outside publishable repository content. The execution record preserves their detailed chronology. Complete runs progressed through 41/51, 52/54 and 52/54 passing cases; a later run was interrupted for a deterministic helper-readiness error. The fifth complete run passed 54/54 and 150/150; the sixth final-source run repeated that success after adding the independent rendered-geometry assertion. Repeated subsets are not added to the final distinct case count.

An early wrong-label failure artifact was overwritten before capture; its original console log remains. Early sandbox listener failures executed zero browser cases and received no RED credit. The orchestrator renewed bounded correctness investigations after the documented checkpoint; no human approval was fabricated.

## Deviations and Corrections

- **Rule 1 — Native pointer boundary:** WebKit tracing showed resize moves reaching a badge outside the editor host. The owned overlay now yields pointers during the installed native interaction and restores idle activation. All three engines passed actual resize and subsequent badge activation.
- **Rule 1 — Confirmation return focus:** Capture the initiating End/Cancel button explicitly instead of assuming the mouse focused it. The existing exact focus assertion passed in every engine.
- **Rule 3 — Fixture lifecycle:** Hold both authorized GET and live projections for unknown authority. Use admitted native Delete for live deletions. Leave through SPA navigation with actual disconnect/library acknowledgments and bounded UI readiness. Drain only registered revocation-helper pages' route handlers before context disposal, preserving exact status/body/grant checks and strict unexpected-error rejection.
- **Authorized ownership extension:** `tests/follow-me-fixtures.ts` contains the narrowly request-correlated revoked-read helper and its teardown sequencing. It introduces no broader console allowance.
- **Native adapter investigation:** Direct peer model mutations bypassed collaboration admission and did not prove accepted deletion. The corrected native keyboard command passed the original adapter. Temporary instrumentation and the speculative extra removal subscription were removed.

## Remaining Scope and Risks

The local reveal adapter is coupled to the installed native model descriptors and render-tree representation. Its restoration and shared-byte invariants are covered by actual browser tests; an upstream model upgrade requires rerunning those checks. No dependencies, network endpoints, production authorization paths or schemas were added. No blocking implementation stubs remain in this plan.

Plans 09-11/09-12, independent verification, visual review and scoped human acceptance remain separate. Phase 5 heavy-load work and the deferred comment Undo work were not reopened. Requirements are addressed here and remain unmarked until phase-level acceptance.

## Self-Check: PASSED

All nine changed source/test files and both execution records exist. Commits `0d41bdd`, `3334d73` and `e58cdd4` are ancestors of HEAD. The measured three-commit ledger and source fingerprint agree with the recorded implementation. Documentation privacy checks and whitespace checks passed. STATE/ROADMAP ownership remains with the parent orchestrator.
