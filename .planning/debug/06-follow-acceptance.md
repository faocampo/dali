---
status: resolved
trigger: Phase 6 exact-candidate acceptance failures during authorized autonomous execution
updated: 2026-10-20
---

# Phase 6 acceptance corrections

## Scope

Correct the retained-viewport failure after Stop and stale presence-copy assertion, restore the required local test-browser runtimes without deleting existing files, and diagnose the subsequent Firefox E4 geometry failure. Preserve Phase 5 deferrals and unrelated working changes. Repairs must retain approved D-01–D-14 and strict behavior assertions.

## Symptoms

- Expected: Stop retains the current camera; scoped presence regression passes; installed test browsers launch.
- Actual: Chromium Stop retains center, zoom and width but changes visible height from 633.125 to 650.3659228441755. Presence tracer expects a trailing period absent from approved copy. Firefox exits before assertions with an XPCOM error; WebKit executable is absent.
- Timeline: final Phase 6 gate on candidate 29116a3; prior focused checks passed.
- Reproduction: selectors and original failures are recorded in `../phases/06-follow-me/06-ACCEPTANCE.md`.
- Error: retained-camera equality, stale exact-text assertion, Firefox launch exit 255, missing WebKit runtime.

## Corrective task and verification

Diagnose before editing the camera behavior. Fix the smallest proved cause, keep meaningful retention assertions, update only the stale copy expectation, and rerun affected native tests plus both typechecks. Browser-runtime repair may use a fresh external cache and the installed pinned Playwright version; do not delete the previous cache or upgrade dependencies. Keep native acceptance pending. Record changes, exact candidate, failed evidence and remaining cross-engine touch limitations.

## Current Focus

bug_class: Bohrbug (requested-versus-native geometry mismatch in Firefox fullscreen)
hypothesis: Firefox native fullscreen changes the actual layout viewport to 1366 by 768 while the test compares against the stale requested 320 by 900 viewport.
test: Exact Firefox E4 overflow passes with native geometry attached; both typechecks pass.
expecting: Scoped test correction is committed; broader engine/reproducibility gates and the distinct E3 native Start issue remain with the acceptance executor.
next_action: Return corrected test candidate e904a30 with the separate E3 failure and explicit narrow-native/full acceptance limitations.
candidate_causes:
  - code: fullscreen strip escapes its containing root
  - code: the test compares against a stale requested viewport
  - environment: native fullscreen replaces the layout dimensions
and_gate: yes; native Firefox resizing combines with the stale requested-width oracle
reasoning_checkpoint:
  hypothesis: The E4 test falsely reports overflow because Firefox changes the native fullscreen layout to 1366 by 768 while the test still uses the requested width of 320.
  confirming_evidence:
    - Exact native application reproduction measures inner/root/fullscreen bounds at 1366 by 768 and strip right at 1350.
    - The pre-entry values are all 320 by 900; the requested size and emulated screen stay 320 by 900 after entry.
  falsification_test: A strip outside the actual fullscreen root, or a mismatch between root and inner viewport bounds, would disprove a pure stale-width test diagnosis.
  fix_rationale: Compare the strip to the independently measured native viewport and require the actual fullscreen root to match it and contain the controls. Retain strict requested-width assertions in ordinary narrow states.
  blind_spots: Firefox cannot retain the requested 320-pixel width in this native fullscreen environment; true 320/390-pixel native fullscreen and physical-device behavior remain manual acceptance items.
  candidate_causes:
    - code: incorrect strip positioning escapes its containing fullscreen root
    - environment: native Firefox fullscreen replaces the emulated layout dimensions
    - code: the test assumes requested viewport equals actual native fullscreen viewport
  and_gate: yes; Firefox native resizing and the stale requested-width oracle combine to cause the false failure

## Continued acceptance finding

The final Firefox sweep after the initial correction reports 37 passes, one E4 overflow failure and five unrun cases. At the requested 320 by 900 viewport, the assertion expects a right edge at most 305 pixels and observes 1350 after native fullscreen. Actual inner width, root bounds and screen dimensions were not captured in that run. The continuation below establishes a stale requested-width test oracle through native measurements. The previous correction and its evidence remain valid within their recorded scope.

## Evidence

- Firefox E4 exact reproduction fails again: before Join, requested viewport, inner dimensions, root client dimensions and emulated screen all equal 320 by 900. After Join, actual inner/root/fullscreen element equal 1366 by 768 while requested viewport and emulated screen remain 320 by 900. The strip bounds are x=962.8333129882812, y=16, width=387.16668701171875, height=78, right=1350: exactly 16 pixels inside the actual fullscreen root. Raw synthetic geometry is retained in ignored local logs.
- Context7 Playwright API documentation states that setViewportSize updates viewport and screen emulation; actual native measurements establish that these requested/emulated values do not describe this Firefox fullscreen layout. No product source changed for this reproduction.
- Bounded native-runtime experiments: reapplying setViewportSize after entry exits native Firefox fullscreen; requesting a 320 by 900 headless screen at launch produces an actual 500 by 900 fullscreen root. Neither experiment establishes 320-pixel native fullscreen coverage. Preserve ordinary 320/390-pixel layout checks and leave true narrow native fullscreen acceptance explicit and pending.
- Corrected bounded Firefox selection: E3 overflow passes all four actual ordinary widths (320, 390, 640, 1280); E3 long-text fails at the unchanged Start/fullscreen predicate before the modified geometry branch. Native owner fullscreen remains false through the 20-second predicate timeout. Result: one pass, one failure, four unrun; E4 and E5 corrected cases were not executed. This distinct failure stops the correction loop for supervisor disposition.
- Both client and server TypeScript checks pass with the uncommitted E4 test correction. Product source remains at the earlier corrected candidate. Raw reproduction, bounded-runtime measurements, corrected-run log and copied error context remain ignored local artifacts.
- Supervisor bounded the continuation to exact Firefox E4 overflow only and retained E3 long-text native Start as a separate acceptance issue. That exact case passes in 15.9 seconds (65.8 seconds including setup/reporting): all four requested-width iterations have actual inner/root/fullscreen size 1366 by 768, native fullscreen contains the controls, and the strip right remains 1350 with no horizontal overflow. Requested widths 320/390/640/1280 are recorded separately and do not count as four native fullscreen sizes.
- Scoped commit e904a30 contains only the corrected presentation browser test. Both typechecks and whitespace checks pass. Staged review found generic native geometry and synthetic evidence only; no host paths, credentials, organization data or production settings were added. Product source and unrelated dirty files remain unchanged.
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
- Product strip escapes Firefox native fullscreen: measured right edge is exactly 16 pixels inside the actual fullscreen root; root and inner viewport agree.
- Reapply viewport after fullscreen to retain narrow native coverage: the isolated experiment observes native fullscreen exit on that resize.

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

## E4 continuation resolution — scoped correction complete

root_cause: Firefox native fullscreen changes the actual inner viewport and fullscreen root to 1366 by 768 while the test compares against the stale requested width of 320. The strip remains exactly 16 pixels inside the actual fullscreen root.
oracle_type: derived (controls are contained by the actual native fullscreen root; ordinary narrow layouts retain exact requested dimensions)
fix: Test-only correction captures and attaches actual geometry, verifies root/viewport agreement and native fullscreen containment, retains 15-pixel horizontal margins and overflow checks, and adds vertical fullscreen containment. E3/E5 ordinary narrow dimensions remain exact.
files_changed:
  - tests/presentation.spec.ts
code_commit: e904a30
verification:
  target_test: { result: pass, evidence: exact native Firefox E4 overflow passes all four iterations with actual root and viewport geometry attached }
  mutation_check: { result: skipped, reason_if_skipped: no Stryker configuration }
  no_op_deletion: { result: pass, deletion_justified_by_rca: true, evidence: replace proved stale dimension with independent measured native bounds; preserve margins and horizontal overflow; add root and vertical checks }
  adjacent_tests: { result: fail, evidence: E3 overflow passed; E3 long-text failed before changed code at native Start/fullscreen predicate; E4/E5 four cases unrun }
  revert_and_reconfirm: { result: not_run, evidence: original exact E4 failure reproduced with native geometry and corrected exact case passes; supervisor bounded follow-up to that one run and delegated remaining reproducibility acceptance }
  typechecks: { result: pass, evidence: client and server TypeScript checks }
  guardrail_verdict: scoped_target_verified; broader_acceptance_pending
debug_disposition: resolved for the scoped E4 test correction under supervisor direction; separate E3 native-entry failure, cross-engine refresh and remaining reproducibility acceptance belong to the executor. Human Phase 6 acceptance remains pending.
native_narrow_boundary: Ordinary 320/390-pixel UI remains directly measured. True 320/390-pixel native fullscreen remains pending manual/platform acceptance.

Sources: [Playwright Page.setViewportSize](https://playwright.dev/docs/api/class-page#page-set-viewport-size) (requested viewport and screen emulation) and retained native measurements above.
