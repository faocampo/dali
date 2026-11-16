# Plan 11-06 execution evidence

Status: blocked checkpoint, two of three tasks complete. DESIGN-01 remains phase-wide; no plan completion or acceptance claim.

## Initial capture RED

The new exact-screen-membership unit test failed because capture included an unrelated reference object located inside the screen bounds. Expected IDs were child, group, outsideChild and screen; actual IDs additionally included reference. The target ran; other 22 capture tests passed.

The first evidence-record creation command had a syntax error. Its corrected TAP record was rejected by the classifier because the runner's multiline diagnostic YAML did not parse as supported TAP. The unchanged target was rerun with JUnit output; the classifier returned RED_EVIDENCE_OK. Original TAP, stderr, JUnit and JSON records are retained in ignored local evidence.

Commit `70d86bc` contains the failing test. The scoped correction excludes spatial inference for marked screens while preserving explicit group closure, formatting, marker and ordinary-frame spatial capture. The focused suite then passed 23/23.

## Initial frozen browser run

Four production Chromium tests ran against 502 frozen source/server/test/script/config files; all fingerprints matched afterward. Both reuse tests passed: two independent screen copies with editing, reload and native duplicate; selected component capture, source object deletion, reload, two copies and independent editing.

Both export tests failed at the intended screen background assertion: downloaded frame and selection PNG pixels were transparent RGBA (0,0,0,0), expected opaque white (255,255,255,255). Dimensions passed before the failure. JUnit classifier returned RED_EVIDENCE_OK. Commit `e9c0c7a` records these tests. A later navigation-pixel expectation was corrected against the actual catalog color before implementation verification; this assertion was unreached in the initial RED and does not authorize the production fix.

The correction includes the marked frame in its exact-frame scope and paints its resolved native background beneath constituents, avoiding editor title/border rasterization. Ordinary frame scope is unchanged. The first static check identified the native background's structured Color type; the correction now resolves it through the installed ThemeProvider.getColorValue API. Both client/server TypeScript checks and 25/25 focused capture/export unit tests passed.

Export production commit: `9d57d00`. Frame and selection export cases each validated 1×/2× output, white/transparent settings, opaque background/navigation pixels, native heading pixels and a regenerated export after real label editing. The blank native screen case also passed. Both inherited ordinary-frame controls passed.

## Follow-up execution history

The next combined production Chromium run finished 15/20 passed in 4.8 minutes with all 503 frozen fingerprints unchanged. The seven owned cases returned five passes: both reuse journeys and all three export cases. Both ordinary-frame controls and both inherited native capture regressions passed. The nine access cases owned by Plan 11-07 returned six passes and three failures; their diagnosis remains with that plan.

Owned failures remain retained in the full JUnit report, log and copied test-results directory. The E7 fixture used 122 characters although the existing name limit is 120; Save correctly remained disabled. The corrected fixture explicitly asserts this validation before entering a 120-character name. The coexistence test entered peer text immediately after double-click without awaiting native editor focus; the expected text never reached the snapshot. The next fixture adds an explicit contenteditable-focus barrier before typing. Neither failure authorizes an additional product correction. Original assertions remain.

An intermediate access status update incorrectly inferred presentation passed from a partial log tail. The full log showed its failure; the parent and owning agent were corrected immediately. Terminal counts above are authoritative.

The 41-case combined candidate then finished 37 passed / 4 failed with unchanged frozen inputs. The E7 test reached a genuine required-content defect: removing declared screen children produced an optional-preview fallback with insertion enabled. The parent authorized the scoped extension to TemplateDetail and its focused unit tests. Both the unchanged browser assertion and seven new unit reference/cycle/identity cases produced classified RED evidence. Complete/blank-screen control passed. Commit `83f9513` preserves RED; `a5601e3` implements bounded required closure validation before thumbnail readiness and the earlier capture fix. Optional thumbnail failure remains permitted for complete content. Focused client tests passed 33/33, both static checks passed, and E7 passed the subsequent four-case browser diagnostic.

Coexistence remains incomplete. Its initial note-entry readiness passed earlier runs, while populated-note reentry failed. Two fixture corrections added focus readiness and then an exact text target with focused editable-descendant observation. The next failure-only probe stopped at initial note readiness before reaching its inner diagnostics. Diagnostics were subsequently moved to the outer catch and persisted to explicit JSON/PNG paths before cleanup. No native editing defect is claimed until the actual focus/selection evidence is inspected. Later image/note geometry, comment, toolbar, concurrency and reopen assertions remain unreached.

Shared planning files and unrelated working changes remain under the parent executor. Existing ordinary-frame ownership mismatch and oversized request-body failures remain recorded by the parent; this plan does not clear them.

## Terminal checkpoint

The final frozen combined run finished 39/42 passed with all 504 input fingerprints unchanged. All six owned reuse/export cases and all four inherited capture/export controls passed. Coexistence stopped at its initial strict inner-editor focus assertion after the third fixture correction. Actual before-cleanup evidence shows the outer editable note container has focus and the text caret is inside the inner editor; readonly is false and native editing is true. The remaining assertion should model that native focus/caret ownership, but the repair bound has been reached. No fourth correction was attempted.

Task 1 corrections are committed as `a5601e3`, Task 2 as `9d57d00`; `d8a4fa0` preserves the incomplete coexistence fixture and explicit diagnostic paths. The terminal focused unit check passed 33/33 and both static checks passed. The saved long-name gallery image and note diagnostic image were inspected. Shared planning completion remains with the parent; no requirements are marked complete.

## Documentation lookup

Context7's BlockSuite result did not expose the requested color method. The pinned installed 0.22.4 ThemeProvider implementation and native frame renderer establish the method signature and color semantics used here. BlockSuite documentation: https://github.com/toeverything/blocksuite/blob/main/docs/components/editors/edgeless-editor.md.
