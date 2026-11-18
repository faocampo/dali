# Plan 11-08 execution evidence

## Scope and ownership

The immutable expected inventory is the approved 42 surface/state rows. Matrix support, reporter, verifier and UI/reuse assertions belong to this plan. Shared planning aggregation remains with the parent. Existing unrelated source and test changes are preserved. Reuse assertions were delegated with exclusive ownership of `tests/mockups-reuse.spec.ts`; browser/build execution remains serialized.

## Tracer and verifier

The verifier RED command `node scripts/verify-mockups-matrix.mjs --self-test` exited 1 because an incomplete synthetic report was accepted. The exact assertion failure remains in `.gsd/11-08-verifier-red.log`. This is a meaningful missing-row integrity failure. Commit `1c2f575` records the immutable inventory and rejection cases.

The implemented checker rejects missing/unknown/duplicate rows, reused assertion descriptions, missing successful expectation steps or completion annotations, terminal failures/skips/retries, unbound tests and mixed source/project/run identities. Self-tests passed for a valid synthetic 42-row report and 16 invalid fixtures. The reporter derives rows from actual runtime expectation steps and completion annotations, joined to terminal test outcomes; titles alone earn no coverage.

The first rendered E2-populated assertion passed, but the reporter failed because it assumed an optional public directory existed. That failure remains in `.gsd/11-08-tracer.log`. After correcting optional-directory discovery, the tracer passed 1/1 and scoped integrity passed. The full checker correctly reported the other 41 rows missing. Evidence remains in `.gsd/11-08-tracer-evidence.json`, `11-08-tracer-integrity.log` and `11-08-matrix-red.log`. Client static checking passed. Commit `62d382b` records the verified tracer.

## Complete candidate 1

The complete UI/reuse run terminated **18/23 passed, 5 failed**, with frozen input fingerprint unchanged. The full checker rejected nonpassing and missing matrix evidence. Original reports and screenshots are retained in `.gsd/11-08-matrix-candidate1-results/`; run and checker logs are separate.

Observed failures: injected unavailable-board HTTP 503 remained in the strict error collector; generated native text had a trailing space that the native editor trimmed; the native browser zoom profile inherited a device scale factor incompatible with null viewport; two assertions used a dimension selector matching several cards. These are recorded as fixture/assertion failures, not product regressions or accepted behavior gaps. Bounded repair batch 1 corrects their demonstrated causes without removing outcome assertions.

An inline pre-build fingerprint invocation initially hit an undefined argv path in the verifier's CLI guard. The fingerprint was captured with an explicit inline argv value before browser execution, and matched afterward. No source/test edits occurred during the run. The reusable module guard was corrected in the repair batch.

## Native interaction evidence boundaries

## Candidate 2 and expanded browser request

Candidate 2 terminated **21/23 passed, 2 failed**, with input fingerprint unchanged. Chromium native 200% browser zoom passed its factor, device-pixel-ratio and layout-width checks and produced screenshots. The two remaining failures were the actual missing component destination during empty search (destination markup lived inside the populated-only branch), and the second long-text editing interaction. The parent authorized the scoped MockupsTool change preserving the destination in both populated and empty component results. Native pointer coordinates were aligned to the actual viewport origin, matching the already-established terminal-gesture fixture convention; exact text/re-edit assertions remain.

The user expanded execution to all three production browsers and requested explicit unavailable results. The next reporter version records every expected row per project, timestamps, test errors and zoom evidence. Native zoom shortcut attempts in Firefox/WebKit are measured; if they do not establish actual 200% zoom, the corresponding overflow rows are marked uncheckable and the verifier rejects a complete-pass claim. Narrow visual error recovery additionally scrolls Retry into view and records its bounds and screenshot.

Before the all-browser run, the installed Node runtime stopped loading after external shared-library links changed. Matching previously installed libraries were still present. A temporary task-local runtime shim supplies those existing libraries to the same Node version; no package installation or system configuration change was performed. The original loader errors remain separate ignored logs. Static checking and verifier self-tests passed with that environment (17 rejected synthetic fixtures after adding uncheckable-outcome rejection).

Candidate 3 is frozen before a single invocation selecting Chromium, Firefox and WebKit. Its terminal results will be recorded separately; previous reports remain intact.

Candidate 3 completed Chromium **22/23** and began Firefox, then the externally maintained Node executable was removed and replaced during execution. The runner could no longer spawn workers; no worker remained and its log stopped after case 28. A graceful interrupt did not complete, so the confirmed stalled runner and its three orphaned isolated test servers were terminated. Exit 143 and unchanged source fingerprint are retained. Partial screenshots and error contexts are archived under `.gsd/11-08-all-browsers-candidate3-results/`; the reporter never reached its finalization hook, so this interrupted run has no complete matrix JSON. Firefox's completed cases are one pass and four failures; subsequent cases and WebKit remain unrun in that interrupted candidate. Anomalous reported durations during host suspension/runtime replacement are not interpreted as product latency. Both static checks passed after verifying the replacement runtime.

The focused native input diagnostic failed with the same repeated-edit assertion. Its event record proves that the second same-point double-click began 166.5 ms after the first. Installed BlockSuite's native ClickController groups same-point pointer events within 500 ms and emits doubleClick only at pointer count two; the second test gesture was consequently clicks three/four. Both gestures were replayed through the reservation boundary. Repair batch 3 waits for the measured native pointer interval to reach 500 ms before starting a new editing gesture, retains focus and exact text assertions, and adds exact revised-text verification. The temporary diagnostic logging was removed. This is a test gesture correction rather than a product edit.

The final batch also makes injected HTTP 503 evidence portable: it awaits the exact descriptor response and recovery UI, removes only actually observed console messages containing 503 from that exact response URL, and keeps every other runtime error subject to the existing strict collector. Engines that emit no HTTP-error console message no longer wait for Chromium's wording.

Candidate 4 freezes all inputs before a single invocation across the three production projects. The selected scenarios include every matrix row plus state regressions; interrupted legacy native/export journeys remain separately recorded. Client mockup unit tests passed 18/18, relevant insertion/receipt/lifetime server tests passed 29/29, both static checks passed, and verifier self-tests passed valid 42-row evidence plus 17 rejected fixtures. An initial server filter matched no files (recorded exit 1); the actual server suites were then selected explicitly. No source/test edits are permitted during the candidate 4 run.

Candidate 4 terminated exit 1, **41/48 tests passed**, with all source fingerprints unchanged. Per-project test passes: Chromium 15/16, Firefox 14/16, WebKit 12/16. Matrix passes: 39/42, 34/42, 30/42 respectively. The exact nonpassing rows, actual zoom mechanism and evidence limits are recorded in `11-08-SUMMARY.md` (blocked checkpoint) and the archived JSON. All three narrow Retry reachability probes passed. The terminal native-canvas stack identifies frame-title interception by the selected-rect overlay; the proposed late resize-response wait was not the observed timeout. Exact long-text and revised-text scopes completed in all three engines, but their test subsequently timed out and the strict reporter rejects all associated row passes. Three repair batches are exhausted; work stops at the bounded checkpoint with Task 2 uncommitted and the complete final evidence preserved.

Chromium native zoom is exercised with an isolated synthetic persistent profile and a locally generated extension calling `chrome.tabs.setZoom(2)` in automatic per-tab mode. The probe checks the returned factor, doubled device pixel ratio and reduced layout viewport. CSS zoom and pinch scaling do not satisfy this probe. No dependency or registry package is added. Other engines retain explicit native-zoom capability limitations pending final integration; no simulated native result is claimed.

Native fullscreen uses the real Fullscreen API. The inherited CSS scaling probe remains separately labeled. All identities and content are synthetic, and raw local artifacts remain ignored.

## Documentation

- Playwright, [Chromium extension testing](https://github.com/microsoft/playwright/blob/v1.62.1/docs/src/chrome-extensions-js-python.md): persistent context, Chromium channel and service worker access, retrieved through Context7.
- Chrome for Developers, [Tabs API](https://developer.chrome.com/docs/extensions/reference/api/tabs): native tab zoom factor and automatic/per-tab settings.
- Playwright, [Mouse API](https://github.com/microsoft/playwright/blob/v1.62.1/docs/src/api/class-mouse.md) and [Keyboard API](https://github.com/microsoft/playwright/blob/v1.62.1/docs/src/api/class-keyboard.md): double-click pointer sequence and immediate input-only insertText semantics, retrieved through Context7 for the native editing diagnosis.

## Authorized continuation after candidate 4

The user approved another repair and rerun. Firefox and WebKit native 200% browser zoom, physical touch, spoken screen-reader output, and operating-system accessibility scaling are deferred. Narrow-screen reachability, focus, and Chromium native zoom remain required. These deferrals carry no passing result.

The native canvas scenario now exits child selection through Select and Escape before fitting the viewport and clicking the frame title. In the focused three-engine run, each browser completed both long-text edits, frame selection, boundary resize, child-geometry and membership comparisons, and pan/zoom reachability. All three passed on their first attempt. The original failed run remains archived.

## Completed UI gate

Candidate 7 passed all 54 selected scenarios with one worker and no retries. The strict checker accepted all 42 expected rows per project within the approved zoom scope. Source digest `83e7448fe8b17e154cb39c094c350fdbc28c7b50220b31025c722b0f0d0d1e2e` matched before and after run `702b6baf-b8a6-4e11-a8b0-5954670df36b`. The focused fullscreen activation scenario passed in each browser. The [per-browser checklist](11-UI-CHECK-RESULTS.md) records the exact eight partial results.
