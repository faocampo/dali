# Plan 11-05 execution evidence

## Scope and ownership

Approved keyboard, fullscreen, preview, action recovery and responsive gallery implementation. Source changes are confined to `src/mockups/MockupsTool.tsx`, `src/mockups/mockups.css` and new owned hunks in `src/canvas/BlockSuiteCanvas.tsx`; browser assertions are in `tests/mockups-ui.spec.ts`. Existing unrelated edits, including the canvas comments effect, remain untouched. Shared planning state and requirement aggregation belong to the parent executor.

## Preserved failing evidence

- `.gsd/11-05-focus-red.xml`: both focus targets executed and failed. Fullscreen entry made the search inactive; Tab from the narrow gallery's final action did not reach its first control. The unchanged JUnit report was classified `RED_EVIDENCE_OK` through `.gsd/11-05-focus-red.json`. Commit `2ceeaba` precedes implementation.
- `.gsd/11-05-focus-green.xml`: narrow keyboard insertion passed. Fullscreen focus preservation passed, then Escape following fullscreen exit failed to dismiss the dialog. Explicit handled Escape was added. `.gsd/11-05-focus-green2.xml` passed both complete keyboard journeys, including insertion inside fullscreen. Commit `b5bffa9` captures this task.
- `.gsd/11-05-states-red.xml`: unreadable image URLs produced no unavailable-preview alert; CSS zoom put the panel bottom at 1968 pixels in a 1000-pixel viewport. The preview target was classified `RED_EVIDENCE_OK` through `.gsd/11-05-states-red.json`. Both post-commit focus probes passed. Pending and definite-failure cases were masked by the fixture's strict handling of deliberately injected network diagnostics; those failures are preserved and are not claimed as independent valid RED evidence. Commit `0d8f95e` records the state probes.
- `.gsd/11-05-states-green.xml`: five of six cases passed (preview, pending close/reopen, both focus journeys, responsive geometry). The offline case ended on the exact injected `ERR_INTERNET_DISCONNECTED` diagnostic. The fixture now removes only named expected diagnostics; other runtime errors continue to fail. Offline UI state also subscribes directly to browser connectivity changes. Definite retry is exercised before the independent offline browsing assertion.
- `.gsd/11-05-complete-browser.xml`: 36 of 37 cases passed, including all 16 gallery and 13 destination cases. The read-only probe timed out because the canvas mounted the Mockups entry inside the writable-only drawing toolbar. Its final fixture cleanup also reached the timeout. The second bounded repair lifts the tool lifetime to the canvas and portals only its trigger into the existing toolbar slot or a compact viewer slot. Other drawing controls retain their existing permission boundary.

## Verification boundaries

Production Chromium is the browser used for this plan. CSS 200% scaling is explicitly recorded as CSS zoom; native browser zoom remains a separate verification scenario. The 320px and desktop gallery captures were inspected together: native colorful content remains visible, controls fit the panel, and the footer remains reachable. The Impeccable detector returned an empty finding list.

Plan 11-07 must test and complete presentation-inhibition UI authority. The new browsing slot is also present when presentation suspends drawing tools. Native insertion continues to reject a read-only store, while the gallery's current enabled-state calculation uses scope/live authority. The parent explicitly assigned the flag integration and its access probe to 11-07. This plan verifies ordinary viewer browsing and offline disabling; it does not claim the comprehensive access matrix.

The delayed-preview fixture waits until native thumbnail encoding is actually pending before releasing a null result. Transport uncertainty tests exercise both confirmed application and confirmed nonapplication, with deliberate reconciliation before any fresh insertion. Synthetic identities and content are used throughout.

## Documentation reference

React, [createPortal reference](https://react.dev/reference/react-dom/createPortal): changing the destination DOM node recreates portal content; events follow the React tree. Retrieved through Context7 before implementing the stable movable portal container and dialog shortcut boundary.

## Bounded checkpoint: final run and remaining work

`.gsd/11-05-final-browser.xml` terminated with exit 1: **48 passed, 4 failed, 0 skipped**, across 52 production Chromium cases. Breakdown: gallery 16/16, target 13/13, native 13/14, UI 6/9. Viewer browsing and confirmed nonapplication reconciliation passed. The live browser/build handle is terminal; no further verification was started.

1. Native expansion over imported references failed because pointer down on the resize handle produced no `.live-creation-preview rect`. The new fallback notice uses a top-left feedback overlay that can intercept the fitted handle. The third bounded repair adds `pointer-events: none`, neutral ink and a six-second lifetime specifically to the noninteractive success notice. **This repair is unverified.** It was written after the run's production build, so this report cannot validate it.
2. Applied insertion reconciliation closed the gallery and returned editor focus, but the selected native ID list was empty. The current selection code filters receipt IDs against models available at callback time. Investigate receipt delivery/model availability and selection lifetime without permitting a fresh retry after acknowledged application.
3. The reopened fullscreen keyboard sequence stayed on Screens with search `button`, so Add component was absent. The fixture focuses a tab immediately after reopen without awaiting enabled state during pending-identity lookup. This is a possible fixture readiness race, not an established root cause; retain the complete keyboard requirement and establish the causal boundary before repair.
4. The delayed/missing-thumbnail probe timed out at 120 seconds; Chromium emitted shared-image mailbox diagnostics and context teardown timed out. This probe passed in the preceding 37-case run. Preserve both records and investigate the timeout without relaxing assertions. The pointer-transparency assertion was added after the production build and requires a fresh frozen-candidate run.

Task 2 reached the three-repair ceiling (offline state/fixture, read-only tool lifetime, success-notice interaction). No further repair, rebuild, task-2 implementation commit or completion/state advance was performed. The current source/test modifications remain uncommitted for continuation. Early test files were extended while earlier browser runs were active; embedded source excerpts can therefore reflect later line numbers. Original reports remain unchanged. Continuation must freeze both source and tests for the next verification run.

## Continuation ownership

## Authorized repair continuation: second bounded checkpoint

## Authorized reopening continuation

### Final terminal result

The frozen complete run terminated successfully: **66/66 passed**, zero failures or skips, in 5.5 minutes (handle 51373, exit 0). Exact breakdown: gallery 16, native 14, target 13, UI 9, reservation regressions 4 and mind-map keyboard regressions 10. The 499-file source/server/test/script/configuration manifest matched after execution. Final build hashes are retained separately. Client 89/89, server 30/30 and both static checks passed. The final UI detector returned no findings; desktop and 320px screenshots were inspected. Source implementation is committed as `037288f8ba12b767066ba4b414db698743f3138c` after scoped privacy review; the unrelated canvas comments effect remains unstaged. Earlier checkpoint sections below are historical failed evidence and do not describe the final result.

Presentation-inhibition authority remains mandatory in 11-07. Native browser zoom remains unrun and distinct from the tested CSS scaling approximation. Broader browser integration remains assigned to 11-08/11-09. Shared planning aggregation belongs to the parent.

The user authorized fixing reopening and running the full suite. Two diagnostic runs retained the failing assertion and recorded focus, native event trust, React handlers and open-state transitions. The trigger remained focused. Its Enter keyup was trusted, but the subsequent keydown was synthetic; no keypress, click or gallery-open transition occurred. An 80ms key dwell reproduced the same result, ruling out the proposed zero-delay explanation for these observations.

The existing document-capture reservation handler intercepted Enter whenever canvas models remained selected. Its local-navigation exemption included dialogs and voting/comments controls but omitted Mockups. It cancelled the original event, acquired an object lease and replayed a synthetic keydown. That replay cannot perform the browser's native button activation. The parent extended ownership to the single selector hunk in `src/canvas/account/reservations.ts`; adding `.mockups-tool` preserves the existing explicit insertion mutation boundary. The regression additionally asserts zero `/live/reserve` requests during reopening and tab navigation.

The first frozen verification attempt stopped before browser execution because a removed diagnostic left an unused test parameter. The TypeScript error and original manifest remain in `11-05-reopen-repair1` evidence. Removing that parameter produced `11-05-reopen-repair1b`: **4/4 passed**, including pending recovery, both focus tests and delayed-preview reopening. Temporary trace instrumentation was removed before the complete candidate freeze. No acceptance assertion was removed or relaxed.

The complete candidate manifest covers source, server, tests, scripts and root TypeScript/JSON configuration. Affected client tests passed **89/89**. The initial server attempt failed with sandbox `listen EPERM`; the authorized local-socket rerun passed **30/30**. Server static checking passed. These are distinct preserved outcomes.

Playwright, [Keyboard API documentation](https://github.com/microsoft/playwright/blob/v1.62.1/docs/src/api/class-keyboard.md) (press/down/up and optional key dwell), retrieved through Context7 during event-order diagnosis. Product behavior was established from actual trusted-event traces and the repository's reservation handler.

The user explicitly authorized fixing all four failures and rerunning. Diagnostic and repair runs retained original assertions and preserved separate reports. Each candidate's five-file SHA-256 manifest was checked after its terminal run. No source or test edits occurred during those runs.

- Diagnostic: two passed, two failed. Native resize and fullscreen readiness passed; applied recovery focus and delayed preview failed.
- Repair 1: serialized gallery preview completion before insertion/focus, stopped hidden/busy preview scheduling, added confirmed receipt retention and model readiness checks, and narrowed the missing-thumbnail fault to one gallery encoder (board thumbnails excluded). Two passed, two failed. The previous 120-second preview/teardown timeout became a reproducible post-insertion keyboard reopening failure.
- Focus diagnostic: instrumented selection and focus without weakening assertions. Receipt-model availability and modal focus restoration required separation.
- Repair 2: removed the broad workspace synchronization wait, validated actual receipt models, restored selection after editor focus, and isolated trigger keydown/up propagation. Two passed, two failed. All 20 receipt IDs existed and were selected; focus ended on the trigger after editor focus was invoked. Delayed preview still failed keyboard reopening.
- Repair 3: synchronously closed the native dialog before the outer focus callback and isolated trigger keypress propagation. **Two passed, one failed, zero skipped, 58 seconds.** Confirmed recovery passed in 3.5 seconds and fullscreen in 4.1 seconds. The focused filter selected three UI cases; native resize was verified on the preceding two candidates. The delayed-preview case passed failure/retry/insertion, notice pointer transparency and editor focus, but the subsequent focused-trigger Enter did not yield a gallery. Screens tab assertion failed at test line 247. Process handle 83217 is terminal, exit 1.

Final frozen candidate:

| File | SHA-256 |
| --- | --- |
| `src/mockups/MockupsTool.tsx` | `ddb92177593b1ec42a314cf059b8acc843dd21231f2002eca6267c3427afd0f8` |
| `src/mockups/mockups.css` | `986313d6d75756c17abd54b5550cd3a3547d626e39227b582b4204355c95edd4` |
| `src/canvas/BlockSuiteCanvas.tsx` | `c75e6596687ee66c4d7eb535e9e0b1c2f12cf15da712379472ed30f6f6837730` |
| `tests/mockups-ui.spec.ts` | `b4215d8fe564e95af43d19cccc0c9eb26d2916a54b90c86acddeeca15bc7afc7` |
| `tests/mockups-native.spec.ts` | `0a31c908e37cc72b827735e4570c3b7738ca70ab3b252b5225c0eaf7c5653cc3` |

These hashes identify the owned candidate and test boundaries, not a comprehensive checkout hash. Full 52-case and fresh unit/server-static verification remain unrun because the third bounded repair still failed. Production builds included client TypeScript checks. No completion claim or source commit is made. All diagnostic reports remain ignored local evidence with synthetic fixtures; publishable documentation excludes host paths and raw runtime evidence.

Next proposed bounded repair: capture trigger focus immediately before Enter, native/React keydown-keypress-keyup and click dispatch, default prevention and open-state transitions. Repair the established boundary, preserve ordinary button activation, then freeze and run focused plus full regression and relevant static/unit/privacy checks. No additional implementation or test run was started at this checkpoint.

- Own pending source: `src/mockups/MockupsTool.tsx`, `src/mockups/mockups.css`, `tests/mockups-ui.spec.ts`, and only the mockups-slot hunks in `src/canvas/BlockSuiteCanvas.tsx`.
- Preserve the unrelated pre-existing `installCommentEntry` effect hunk in that canvas file; it belongs to the parent.
- Preserve all other dirty files and existing review servers. Use the approved isolated browser port offset for future verification.
- Shared STATE, ROADMAP, WINDOWS and requirement updates belong to the parent. DESIGN-01 remains open. Record the four unresolved outcomes, unverified notice repair, native-browser zoom gap and required 11-07 presentation-inhibition case in the shared defect register.
