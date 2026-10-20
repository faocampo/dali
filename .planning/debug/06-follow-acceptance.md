---
status: resolved
trigger: Phase 6 exact-candidate acceptance failures during authorized autonomous execution
---

# Phase 6 acceptance corrections

## Scope

Correct the retained-viewport failure after Stop and stale presence-copy assertion, then restore the required local test-browser runtimes without deleting existing files. Preserve Phase 5 deferrals and unrelated working changes. Repairs must retain approved D-01–D-14 and strict behavior assertions.

## Symptoms

- Expected: Stop retains the current camera; scoped presence regression passes; installed test browsers launch.
- Actual: Chromium Stop retains center, zoom and width but changes visible height from 633.125 to 650.3659228441755. Presence tracer expects a trailing period absent from approved copy. Firefox exits before assertions with an XPCOM error; WebKit executable is absent.
- Timeline: final Phase 6 gate on candidate 29116a3; prior focused checks passed.
- Reproduction: selectors and original failures are recorded in `../phases/06-follow-me/06-ACCEPTANCE.md`.
- Error: retained-camera equality, stale exact-text assertion, Firefox launch exit 255, missing WebKit runtime.

## Corrective task and verification

Diagnose before editing the camera behavior. Fix the smallest proved cause, keep meaningful retention assertions, update only the stale copy expectation, and rerun affected native tests plus both typechecks. Browser-runtime repair may use a fresh external cache and the installed pinned Playwright version; do not delete the previous cache or upgrade dependencies. Keep native acceptance pending. Record changes, exact candidate, failed evidence and remaining cross-engine touch limitations.

## Current Focus

bug_class: Bohrbug (deterministic layout transition; runtime failures are environment faults)
hypothesis: Feeding status-strip measurements into header padding resizes the canvas on both Stop and invitation insertion.
test: Completed strict native camera and actionability checks for the final candidate in Chromium, Firefox and WebKit.
expecting: Scoped automated corrections are resolved; human Phase 6 acceptance and broader cross-engine coverage remain separate acceptance work.
next_action: Return the completed correction to plan 06-07 acceptance; no further debug action is pending. Retain this resolved record at its original path.
candidate_causes:
  - code: dynamic header padding changes canvas size when follow controls disappear
  - code: a late accepted camera packet changes the stopped camera
  - environment: browser resize observation is delayed
  - data: stale expected presence copy differs by punctuation
and_gate: no; the header geometry alone would account for the camera-extent symptom
reasoning_checkpoint:
  hypothesis: The measured status strip changes header padding, so any difference between idle and active content height resizes the native canvas.
  confirming_evidence:
    - Native before/after measurements show exactly 86-to-68 padding and an 18-pixel canvas increase.
    - Reverted baseline also fails independent Viewer invitation retention; Join description and Editor conflict copy add variable height.
  falsification_test: If settled native canvas dimensions or camera still change when the strip no longer writes header padding, the geometry hypothesis is incomplete.
  fix_rationale: Anchoring the nonmodal strip immediately below the header preserves header access and removes the layout feedback; available-height scrolling keeps long content reachable.
  blind_spots: Narrow wrapping, native pointer hit testing and cross-engine overlays require explicit browser coverage; physical-device touch remains unverified.
  candidate_causes:
    - code: strip-to-header height feedback
    - environment: delayed resize observation changes when the post-click test snapshot is captured
  and_gate: no; observation timing explains the old test variability, while the geometry defect itself is deterministic

## Evidence

- Initial acceptance evidence records exact stable center, zoom and width with an 18 CSS pixel equivalent visible-height increase.
- Source inspection: follow.stop clears target/latest before any asynchronous command. The status-strip observer writes measured height plus 8 pixels; CSS reserves only 68 pixels by default.
- Knowledge-base recall: no local knowledge-base file or configured project agent skills. Prior Phase 5 deferrals remain separately recorded.
- SBFL skipped: browser suite has no available per-test coverage spectrum.
- Current Playwright documentation restricts newCDPSession to Chromium. Its documented portable pan/pinch adapter dispatches untrusted DOM touch events, which cannot establish native input acceptance.
- Native instrumentation: before Stop header=139, strip=78, padding=86, viewport=661 CSS pixels; after Stop header=121, strip=16, padding=68, viewport=679. Center=(600,200), zoom=1.0440276406712734 and world width remain equal. World height changes from 633.125 to 650.3659228441755.
- The instrumented original test passed because its post-click baseline was captured after the layout change. The underlying before/after defect remains; the strengthened regression compares against the pre-Stop camera after two rendering frames.
- Installed package restored its exact Firefox 1538 and WebKit 2336 binaries to a fresh external cache. Existing cache is preserved.
- Strengthened regression RED: strict pre-Stop deep equality fails on world height 633.125 -> 650.3659228441755 after rendering frames. No tolerance or dimension assertion was removed.
- First focused correction gate: original Stop regression and scoped presence tracer both pass. Added boundary test catches a remaining 1px shrink at 320px: wrapped text inherits 14px/1.5 = 21px line height, so the wrapped reservation is 86+21+8=115px. Corrected from the initial 114px estimate; original failed evidence retained.
- Both client and server TypeScript checks pass. Five relevant client suites pass 55 tests (four files/45 plus mutation-guard/10).
- Corrected 115px narrow reservation: native Stop and boundary cases pass, including exact canvas rectangle and full camera at all eight widths. Complete Chromium Phase 6 run is in progress.
- Complete Chromium run: 28 passed, 1 failed, 17 unrun. All ordinary following, ten native gestures, reconnect and twelve E1/E2 UI states pass. Newly reached presentation `@06-04-01` fails on invitation insertion: independent center=(280,60), zoom=1 and width=1280 remain exact, but height changes 661 -> 635. Baseline comparison pending; no assertion was weakened.
- Revert comparison: original CSS and exact old presence expectation reproduce all three failures. Invitation also fails on the baseline. Its Join description and Owner/Editor conflict text can grow with names and wrapping, so a larger fixed reservation does not solve the full geometry class.
- Root correction revised: keep the same nonmodal wrapping strip beneath the header, remove the feedback from strip height into header padding, and bound its scroll height to available viewport space. Empty strip hit testing passes through to the canvas; visible controls remain interactive. This directly implements the approved invitation no-viewport-movement requirement.
- Root correction passes all 46 selected Chromium cases, including 45 Phase 6 cases and the scoped presence tracer. Screenshot inspection confirms the independent Viewer invitation is readable at 320px; the Owner follow strip can cover the native Hand control at that width. Preserve the existing toolbar gutter for editable boards and add a trial-click actionability assertion before accepting the final layout.
- Final toolbar-gutter candidate passes six focused cases in Chromium and the restored native Firefox runtime: scoped presence tracer, strict pre-Stop retention, eight-width retention boundaries, E2 overflow, E2 long text with native Hand actionability, and native Start/opt-in Join with independent Viewer and Editor full-camera equality. No tolerances or camera dimensions were removed.
- Both TypeScript checks pass again after the final toolbar-gutter rule and actionability assertion. The earlier 46-case Chromium pass precedes this final narrow layout adjustment; final-candidate native coverage is recorded separately.
- Restored native WebKit also passes all six focused cases. Final source/test candidate `126ed71` therefore passes 18/18 focused native cases across Chromium, Firefox and WebKit, with zero failures or skips in those selected cases.
- Reviewed the five staged source/test diffs for the public privacy boundary: synthetic participant names only, with no host paths, credentials, private organizational data or production configuration. The scoped correction commit contains only those five files. No dependency manifest, old runtime cache, unrelated working file or Phase 5 deferred backlog was changed by this correction.

## Eliminated

- Late camera packet changes the stopped camera: the whole observed change is accounted for by the 18-pixel header shrink; source center and camera zoom remain exact.

## Resolution

root_cause: Status-strip measurements feed back into header padding, changing the native canvas size when Stop removes controls or an invitation adds wrapping content. The presence tracer also retains punctuation superseded by the approved copy.
oracle_type: specified (D-04 keeps the current viewport, including visible world extents)
fix: Anchor the nonmodal status strip beneath the header, preserve the editable canvas toolbar gutter, and bound scrolling to remaining viewport height. Strengthen Stop against its pre-click full camera and canvas rectangle, and verify independent Viewer and Editor cameras before Join. Match the exact approved presence heading without a trailing period.
files_changed:
  - src/header/participants.css
  - src/header/Participants.tsx
  - tests/follow-me.spec.ts
  - tests/presentation.spec.ts
  - tests/collaboration-presence.spec.ts
code_commit: 126ed71
verification:
  target_test: { result: pass, evidence: final candidate passes six focused cases each in native Chromium, Firefox and WebKit; 18 total with zero failures or skips }
  mutation_check: { result: skipped, reason_if_skipped: Stryker is not installed or configured }
  no_op_deletion: { result: pass, deletion_justified_by_rca: true, evidence: remove proved header-height feedback and replace it with a bounded nonmodal overlay; controls preserved and camera oracle strengthened }
  adjacent_tests: { result: pass, evidence: five client suites pass 55 tests; root correction passes all 46 Chromium cases before the final toolbar-gutter adjustment; final candidate passes the focused adjacent cases and both typechecks }
  revert_and_reconfirm: { result: pass, bug_returned_on_revert: true, fixed_on_reapply: true, evidence: reverting the initial correction to original CSS and original presence expectation reproduces all three failures; replacing the layout feedback with the root correction makes all three pass }
  guardrail_verdict: accepted
human_acceptance: pending; automated correction verification does not complete Phase 6 native human acceptance
debug_disposition: resolved; scoped corrections are committed, pinned browser runtimes are restored, and focused native verification passes in all three engines. The separate plan 06-07 acceptance gate owns broader coverage and human acceptance.

## Prevention

Why not caught: the original Stop assertion captured its camera baseline after the click, allowing the layout transition to occur before comparison; invitation insertion also changed status-strip height.

Guard: the corrected native regressions compare the full camera and canvas rectangle before and after Stop across eight viewport widths, assert complete independent Viewer and Editor cameras before Join, and check native Hand actionability in narrow layouts.

## Reproduction and verification commands

Use the installed pinned package and the appropriate existing or isolated browser cache. The final six-case selector ran separately for `prod-chromium`, `prod-firefox` and `prod-webkit`, with one worker and the first-failure bound:

```sh
node node_modules/@playwright/test/cli.js test \
  tests/follow-me.spec.ts tests/presentation.spec.ts tests/collaboration-presence.spec.ts \
  --project=prod-chromium \
  --grep '@06-02-01|@06-04-01|@05-03-01|@06-06-01 E2 (overflow|long-text)' \
  --workers=1 --max-failures=1
npm test -- src/canvas/account/follow.test.ts src/canvas/account/presentation.test.ts src/canvas/account/live-source.test.ts src/canvas/account/mutation-guard.test.ts src/canvas/account/personal-history.test.ts
npm run typecheck
npm run typecheck:server
```

The complete earlier Chromium root-correction gate selected both Phase 6 spec files and the presence tracer, producing 46 passes. It preceded the final toolbar-gutter rule and its native Hand trial-click assertion. The final candidate has the focused three-engine coverage recorded above.

## Runtime and native-touch disposition

Installed Playwright remains 1.62.1; dependency manifests and old browser cache are untouched. The isolated installation uses the revisions from its bundled browser manifest.

Native multi-touch remains available to this test harness only through Chromium CDP. The complete Chromium root-correction run passes both native touch cases. The focused final-candidate runs select five Phase 6 cases and the presence tracer per engine; the other 40 Phase 6 cases per engine, including both CDP touch selectors, are outside those focused runs. Portable DOM dispatch would generate untrusted synthetic events, so it was not substituted for native touch evidence. Full Firefox/WebKit Phase 6 coverage and physical-device touch acceptance remain pending.

Sources: [Playwright browser installation](https://playwright.dev/docs/browsers) (version-bound runtime caches), [Playwright touch-event guidance](https://playwright.dev/docs/touch-events) (synthetic pan/pinch limitations), and [Playwright CDP session API](https://playwright.dev/docs/api/class-browsercontext#browser-context-new-cdp-session) (Chromium-only protocol support).
