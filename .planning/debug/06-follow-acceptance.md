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

bug_class: bohrbug (reproduced native WebKit console assertion during deliberately ordered cancellation)
hypothesis: The fixture rejects WebKit's resource error for the intentionally canceled start, although the exact request is correctly rejected with PRESENTATION_RETIRED.
test: Native WebKit exact D11 and Chromium exact D11/E3 loading pass; both typechecks and negative allowance-boundary checks pass.
expecting: Scoped test candidate 028fbcd is ready for remaining executor acceptance; prior failures and human acceptance boundaries remain recorded.
next_action: Return scoped candidate 028fbcd and its debug evidence to the acceptance executor.
reasoning_checkpoint:
  hypothesis: Deliberate cancel-before-start tombstones the attempt, and WebKit emits a resource console error for that required 409 rejection which the fixture currently treats as unexpected.
  confirming_evidence:
    - Both retained native WebKit runs fail only in strict console teardown after behavior assertions.
    - Trace records identical cancel/start bodies, cancel 200 followed by start 409 with exact PRESENTATION_RETIRED body, and one resource error located at the start URL.
    - Registry cancel stores retired attempts; start explicitly rejects them; route maps the error to 409; controller ignores a late rejection after retirement.
  falsification_test: A different response code/body/request, an unrelated resource error or a late active presentation would invalidate the allowance and must fail.
  fix_rationale: Assert the cancellation protocol directly and permit at most one matching browser resource message for that exact rejected request; retain all other error checks and behavior assertions.
  blind_spots: Console messages expose URL rather than Request identity; allowance also requires the same page, a bounded count and registration after cancellation before releasing the held request. Other native acceptance cases remain executor-owned.
  candidate_causes:
    - code: missing server cancellation fence permits late activation
    - code: test does not distinguish a deliberately induced protocol rejection from unexpected errors
    - environment: WebKit reports the expected HTTP rejection as a browser resource console error
    - data: an unrelated attempt or authorization failure returns the conflict
  and_gate: yes; deliberate cancel-before-start, WebKit resource reporting and unconditional fixture rejection combine to cause the false failure

## Continued acceptance finding

The final Firefox sweep after the initial correction reports 37 passes, one E4 overflow failure and five unrun cases. At the requested 320 by 900 viewport, the assertion expects a right edge at most 305 pixels and observes 1350 after native fullscreen. Actual inner width, root bounds and screen dimensions were not captured in that run. The continuation below establishes a stale requested-width test oracle through native measurements. The previous correction and its evidence remain valid within their recorded scope.

## Evidence

- D11 trace and source diagnosis: cancel and delayed start carry identical connection/attempt bodies. Cancel returns 200 before start returns 409 with exact `{"code":"PRESENTATION_RETIRED"}`. The sole error is a WebKit resource message at that start URL. Server registry cancellation intentionally tombstones the attempt; the HTTP route translates the rejection to 409; the controller discards late outcomes after retirement.
- D11 knowledge-base recall: no local knowledge base or project skill directory; SBFL remains unavailable because no per-test coverage spectrum exists. Relevant common patterns are error classification and asynchronous ordering. Existing RED evidence was retained and reused.
- Context7 current Playwright reference confirms `ConsoleMessage.location()` supplies the resource URL and `Response.request()` supplies the matching Request; `waitForResponse` can bind to request identity before release.
- Corrected exact native WebKit D11 passes: one test, zero failures/skips, 9.7 seconds scenario and 58.1 seconds including build/setup. Both client and server typechecks and whitespace checks pass. Original two failing runs remain retained.
- Direct negative checks executed the actual fixture matcher and response validator: duplicate errors, no allowance, pre-registration errors, another page, another URL, another status, page errors, a mismatched Request, wrong body/code/extra field, wrong method and wrong endpoint remain rejected. Exactly one matching response/resource error is allowed. These are isolated fixture checks, separate from native acceptance.
- Native Chromium exact D11 and adjacent E3 loading pass using the existing pinned runtime: two tests, zero failures/skips, 49.0 seconds runner. Initial wrong-cache launch failure is preserved separately. Scoped test commit `028fbcd` contains only the two owned test files; staged privacy and whitespace review pass.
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
- Missing D11 server fence: registry source and the exact trace both show the canceled attempt is rejected before admission.
- Unrelated D11 conflict or authorization error: trace body is exactly PRESENTATION_RETIRED and cancel/start request bodies match.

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

## D11 continuation resolution — deliberate cancellation response

root_cause: The deliberate cancel-before-start scenario correctly retires its attempt and returns 409/PRESENTATION_RETIRED. WebKit emits a resource console error for this rejection; the fixture unconditionally rejected that expected message.
oracle_type: specified (D-11 canceled admission cannot activate after native fullscreen exit; server retired-attempt contract)
fix: Bind the held request to its actual Request object. Require cancel 200 with identical connection/attempt data before release, then require the exact held start response to be POST at the owned board endpoint with status 409 and exact PRESENTATION_RETIRED JSON. Permit at most one resource console message with the same owned page and exact URL after registration. Preserve all page errors, unrelated resource errors, duplicate errors and original behavioral assertions; additionally assert fullscreen remains exited after the rejection.
files_changed:
  - tests/follow-me-fixtures.ts
  - tests/presentation.spec.ts
code_commit: 028fbcd
verification:
  target_test: { result: pass, evidence: native WebKit exact D11; 1 pass, zero failures/skips, 9.7 seconds scenario and 58.1 seconds runner }
  mutation_check: { result: skipped, reason_if_skipped: Stryker is not configured; direct negative fixture-boundary checks pass separately }
  no_op_deletion: { result: pass, deletion_justified_by_rca: true, evidence: replace unconditional rejection only for one validated deliberate response; retain all behavioral assertions and strengthen request ordering }
  adjacent_tests: { result: pass, evidence: bounded native Chromium exact D11 and E3 loading using the existing pinned runtime; two passes, zero failures/skips, 49.0 seconds runner }
  revert_and_reconfirm: { result: bounded_counterfactual, evidence: original native RED reproduced twice before correction; direct matcher replay without the allowance retains the error and with the precise allowance accepts it; redundant native revert run omitted under the scoped execution instruction }
  typechecks: { result: pass, evidence: client and server TypeScript checks and whitespace check }
  guardrail_verdict: scoped_target_verified; broader_acceptance_pending
human_acceptance: pending; this scoped test correction does not establish Phase 6 native human acceptance
debug_disposition: resolved for the scoped test correction under supervisor direction; keep this original session path and return the exact candidate for remaining executor acceptance

Native logs are retained in ignored `.gsd/06-07-webkit-d11-correction.log` and `.gsd/06-07-d11-chromium-existing-cache.log`. An initial optional Chromium invocation used the fresh Firefox/WebKit cache and failed at launch because that cache has no Chromium executable; no assertions ran, and its one unrun adjacent case remains recorded in `.gsd/06-07-d11-chromium-adjacent.log`. The existing default cache contains the installed pinned Chromium revision; no browser installation, dependency update or cache deletion was required.

Why not caught: the browser fixture stored only error text and treated an intentionally induced HTTP rejection as an unexpected application error. The scenario also did not await cancellation acknowledgment and the final delayed response.

Recurrence guard: the D11 native regression now asserts exact request identity, cancel/start body equality, ordering, status, response body and final independent state; the fixture checks page, endpoint, registration boundary and one-message maximum.

Sources: [Playwright ConsoleMessage.location](https://playwright.dev/docs/api/class-consolemessage#console-message-location) (console resource location), [Playwright Response.request](https://playwright.dev/docs/api/class-response#response-request) (exact corresponding Request), and [Playwright Page.waitForResponse](https://playwright.dev/docs/api/class-page#page-wait-for-response) (install the response predicate before releasing the request).
