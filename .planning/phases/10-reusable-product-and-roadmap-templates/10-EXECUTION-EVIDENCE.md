# Phase 10 current-candidate execution evidence

Status: automated work and rendered review complete; one nondeterministic timer-runtime finding and native acceptance remain open. The two template focus/status defects are corrected. Final sections bind the terminal candidate; earlier sections preserve historical runs.

## Candidate identity

Current source commit: `3cc549440f74c88120d46c01addbb4c74e4b0f65`, inventory `5beb207bbd2a2ca80f68fe90f66fc8b88fb03fc074f6439532ed0b8c4008cd3a`. Verification uses the shared working tree, including explicitly preserved collaboration/comments/durability edits and two pre-existing untracked tests. It does not claim isolated clean-checkout evidence.

The complete baseline at `2ede5d2` had canonical 478-file inventory SHA-256 `f3d46d7819695e0586f39cf9cfd916ec117212457c0f47e77e697b5b92c11e97`. The first bounded focus correction and prerequisite changes, committed as `1b3f6aa`, had inventory `9734c5aa41ba375c9df7fe88e4ea1ea4341dfd91ff310df3c648a6567fcb3a8a`. These are historical candidate stages. Raw inventories and logs remain outside this public repository. Planning-document updates do not change source identity. Final comparison checks every listed file and additional source/test files.

## Command ledger

| Command | Scope | Result |
|---|---|---|
| `npm test` | Entire client suite after ordinary-entry correction | 48 files, 514/514 passed, 16.68 seconds |
| `npm run typecheck` | Current browser source | Passed, exit 0 |
| `npm run typecheck:server` | Current server and browser-test types | Passed, exit 0 |
| `git diff --check` | Current tracked differences | Passed, exit 0 |
| `npm run build:production` | Corrected production server and UI | Passed, exit 0; UI build 11.94 seconds; existing chunk-size warning retained |
| `npm run test:server -- --maxWorkers=1` | Initial complete authorized server run | 46 files, 756/756 passed, 218.40 seconds |
| Same full server command | Final source candidate | 46 files, 756/756 passed, 225.08 seconds |
| `DALI_TEST_PORT_OFFSET=600 npm run test:browser -- 'tests/templates.*\.spec\.ts' --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --reporter=list,json` | Every template specification, including ordinary-entry regression | 396 cases in 14 files; 376 passed, 20 failed; zero skips/retries; exit 1; 2475.528 seconds |

Browser raw reports and output directories are external. No retry is counted as a new unique case. Standard JSON preserves project identity; the existing custom matrix reporter overwrites duplicate UI IDs across engines, so it is not the final multi-engine evidence instrument.

## Bounded ordinary-entry follow-up

Independent verification exposed disabled capture/insertion on ordinary newly created boards with live mode initially off. Test commit `5c35dfd` retains behavioral RED; correction and expanded regression commit `2ede5d2` retain explicit writable activation and content-free entry recovery.

| Run | Result | Classification |
|---|---|---|
| Initial two-case reproduction | 2 failed at ambiguous name locator | Invalid setup evidence; retained |
| Corrected reproduction | 2 failed at disabled Insert/Save | Genuine behavioral RED |
| First corrected three-engine run | 6/6 passed | Ordinary insertion and whole-board capture |
| Selected capture extension | 3 failed after single-object assertion passed | Test omitted required external-connection omission consent; retained |
| Extended five-scenario three-engine run | 14/15 passed | Nine ordinary-entry cases and five cancellation cases passed; Firefox failed only a console-count expectation after business assertions |
| Corrected cancellation run | 6/6 passed | Navigation and denied-reload/fresh-access boundaries in all engines |

The final two relevant runs establish **15 unique passing cases**, not 20. The console adjustment expects zero messages for the deliberately injected Firefox 404 and exactly one matching message in Chromium/WebKit. It removes only that exact validated injected message and leaves all unexpected errors subject to strict cleanup. Selected capture explicitly asserts Save disabled until omission consent, then verifies successful creation.

## Failure preservation and scope

The original restricted full-server attempt was interrupted with exit 130 after a direct loopback bind proved `EPERM`. Its 636 emitted failure lines are retained as an interrupted environment run, not a complete unique result count. The complete authorized rerun passed.

Five exact WebKit recovery cases remain user-deferred under backlog 999.18. Firefox fullscreen/detail closure and its downstream unreached assertions remain user-deferred under 999.19. All original tests remain enabled. Fresh outcomes will be reported exactly, including any newly failing or unrun case outside those exceptions.

See [10-12-EXECUTION.md](10-12-EXECUTION.md) (chronological failures and bounded repair), [10-VERIFICATION.md](10-VERIFICATION.md) (independent requirements and decision coverage), and [10-SECURITY.md](10-SECURITY.md) (25 unique mitigation boundaries and scoped security review). Final rendered audit and native acceptance remain separate obligations.

## Complete browser baseline — terminal

Candidate `2ede5d2`, source inventory `f3d46d7819695e0586f39cf9cfd916ec117212457c0f47e77e697b5b92c11e97`: **396 unique cases, 376 passed, 20 failed, zero skipped, zero retries, zero unrun cases**, exit 1, 2475.528 seconds. All 478 inventoried files matched their pre-gate hashes after the run. Failed scenarios can still contain unreached downstream assertions; zero unrun cases does not imply every assertion ran.

| Engine | Unique | Passed | Failed | Skipped | Attempts |
|---|---:|---:|---:|---:|---:|
| Chromium | 132 | 131 | 1 | 0 | 132 |
| Firefox | 132 | 125 | 7 | 0 | 132 |
| WebKit | 132 | 120 | 12 | 0 | 132 |

All **42 UI-state tests in each engine (126 distinct project/case identities)** passed. The standard JSON reporter preserves engine identity. The custom matrix reporter's UI-ID aggregation is not used to calculate cross-engine coverage.

Five current failures match approved exceptions: Firefox fullscreen, and WebKit create/replace unapplied/committed recovery. The previously deferred WebKit committed-delete case passed this time; its historical failure and deferral remain recorded.

### Fifteen newly failing project/case identities

| Scenario | Chromium | Firefox | WebKit | Failed boundary |
|---|---|---|---|---|
| Original unapplied insertion recovery | Failed | Passed | Passed | Alert absent, gallery busy; pending/reload/reconciliation assertions unreached in Chromium |
| Rich native selection capture | Passed | Failed | Failed | Firefox reads original selection before insertion completion; WebKit saved-card handoff focus fails before insertion assertions |
| Personal revision/deletion | Passed | Failed | Passed | Final injected 404 console expectation; Firefox emits none |
| Lost rename response | Passed | Failed | Failed | Final injected Chromium ERR_FAILED console expectation |
| Placement and protected history | Passed | Failed | Failed | Editor-host focus; downstream protected history assertions unreached |
| Uncertain new-board reservation | Passed | Failed | Failed | Final injected Chromium ERR_FAILED console expectation |
| Lost new-board creation response | Passed | Failed | Failed | Final injected Chromium ERR_FAILED console expectation |
| Navigation clears capture | Passed | Passed | Failed | Strict teardown: library read interrupted by immediate next navigation |
| Callback after navigation | Passed | Passed | Failed | Strict teardown: interrupted blob/session reads and Load failed error; business assertions completed |
| Unknown save through refresh | Passed | Passed | Failed | Strict teardown: interrupted operation-status read; business assertions completed |

### Bounded diagnosis and correction

An external diagnostic copy initially failed module discovery and ran zero cases. Corrected discovery selected 18 unchanged scenarios with request/focus/IndexedDB timing instrumentation: **16 passed, 2 failed**, exit 1. Firefox's selection assertion reproduced. WebKit's unapplied-insertion scenario completed its business assertions but failed strict teardown on a blob-revocation diagnostic, adding one distinct unresolved lifecycle observation. Chromium's original recovery stall did not recur; no fix is claimed for that original failure.

The diagnostic focus sequence observed a canvas focus attempt while the modal was open, toolbar restoration after modal removal, then another canvas focus. The bounded product correction assigns final focus to modal cleanup, performs cleanup before paint, and focuses a saved card after its list has committed. Ordinary cancellation retains its initiating control; the explicit capture-to-gallery transfer lets the incoming modal own focus. Test corrections wait for actual insertion completion, preserve exact selection/focus assertions, use exact engine-specific intentional diagnostics, and wait for the existing authenticated-library landing barrier before a second navigation. Unexpected errors remain strict. The original unknown-save scenario is unchanged.

The first corrected uncommitted source inventory was `4cef7762480e69bd494b9ca4bfddca1e1373bcd5109fb4ce7b3127efeb053a8b`. Both static checks and whitespace validation passed before its targeted run. Targeted results remain separate from the complete baseline.

## Corrected targeted results

The targeted command retained all three projects, one worker and strict cleanup, with grep selecting `@10-12`, interaction, native/capture/catalog/gallery/management/new-board scenarios, navigation, original insertion recovery and unknown-save refresh. It selected **96 unique cases** and finished **90 passed / 6 failed**, zero skipped/retries, exit 1, **980.221 seconds**. Chromium was 31/32, Firefox 29/32 and WebKit 30/32.

The original post-insertion focus and saved-card handoff assertions passed in all engines, including downstream fidelity, independent selection and protected history. Intentional network diagnostic expectations passed; the lost-new-board Firefox case later failed at a different font-download cleanup boundary.

| New targeted failure | Evidence and disposition |
|---|---|
| Chromium rename/delete completion | Final My templates tab focus inactive; preceding rename, validation, delete and empty-list assertions passed. **Open blocker.** Nested management modal cleanup and refreshed-list commit have separate unordered focus boundaries. |
| Firefox and WebKit frame/image capture | 120-second timeout after initial insertion. The test directly changed selection before insertion completion. Final test-only barriers now wait for exact modal absence and Saved before initial image selection and after copied insertion, with Crop visibility asserted explicitly. |
| Firefox lost new-board response | Functional assertions completed; strict cleanup found a downloadable-font error during reload. Final test-only barriers wait for `document.fonts.ready` before both reloads and final close. |
| WebKit unknown-save refresh | Functional assertions completed; strict cleanup again found an interrupted operation-status read. **Open blocker.** Original test remains unchanged; no diagnostic suppression or new deferral. |
| Firefox fullscreen | The previously approved 999.19 exception; downstream assertions remain unreached. |

The final prerequisite command selected the frame/image and lost-new-board scenarios across all three engines: **6/6 passed**, zero skips/retries, exit 0, **86.712 seconds**. All original pixel, image-companion, source-deletion, reload, original-operation and no-duplicate assertions remained. Its source inventory is `9734c5aa41ba375c9df7fe88e4ea1ea4341dfd91ff310df3c648a6567fcb3a8a`.

Taking the latest result per targeted identity yields **93 passing / 3 failing across 96 identities**. This is a union of the 96-case run and its six-case follow-up, not a single passing 96-case execution. Two failures are new unresolved blockers; one is the approved Firefox fullscreen exception. No new exception has been authorized.

The earlier Chromium recovery stall and the diagnostic WebKit blob-revocation error subsequently passed their unchanged behavioral assertions. Their exact causes remain unproven; they are retained as historical lifecycle flakiness, never silently described as fixed. The four approved WebKit create/replace failures from the full baseline were outside the targeted grep and remain failed baseline evidence.

The rendered audit contains 21 exported synthetic captures from seven representative UI states, each at desktop, narrow width and CSS 200% scale. That sample is distinct from all 126 full-run UI assertions. The fresh corrected-source Chromium UI run passed **42/42**, zero skips/retries, exit 0, **168.841 seconds**; it does not repeat Firefox/WebKit's entire UI matrix. [10-VISUAL-REVIEW.html](10-VISUAL-REVIEW.html) (self-contained rendered audit gallery) contains those fresh captures. Native physical input/fullscreen/touch/zoom remains unobserved. The prepared native-review helper is not launched while automated blockers remain, and no fresh review URL is claimed.

## Intermediate checkpoint checks

- Entire client suite: **48 files, 514/514 passing, 16.09 seconds**.
- `npm run typecheck` and `npm run typecheck:server`: exit 0.
- `npm run build:production`: exit 0; UI build 17.50 seconds; existing chunk/dynamic-import warnings retained.
- `git diff --check`: exit 0.
- Complete server gate remains **46 files, 756/756 passing, 225.08 seconds**. The later patch changes browser UI/test files only, so server checks were not repeated without a server-source change.
- Final file-set and content comparison: **478 files, zero changed hashes, zero added source/test/configuration files** against inventory `9734c5aa41ba375c9df7fe88e4ea1ea4341dfd91ff310df3c648a6567fcb3a8a`.

### Exact bounded browser commands

All commands use the existing installed engines and local synthetic fixture; no packages were installed. Reporter files and output directories are configured externally.

```sh
DALI_TEST_PORT_OFFSET=600 npm run test:browser -- 'tests/templates.*\.spec\.ts' --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --grep='@10-12 |@10-11-interaction|@10-01 |@10-02 |@10-06 |@10-08 |@10-07 |navigation clears capture memory|refresh deliberately resolves the original|a callback after navigation|unknown save freezes' --reporter=list,json
DALI_TEST_PORT_OFFSET=600 npm run test:browser -- tests/templates-capture.spec.ts tests/templates-new-board.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --grep='captures a native frame|reconciles a lost personal-template creation' --reporter=list,json
DALI_TEST_PORT_OFFSET=600 npm run test:browser -- tests/templates-ui.spec.ts --project=prod --workers=1 --reporter=list,json
```

The final corrected-product evidence covers 96 targeted identities plus 42 distinct Chromium UI identities. The six-case prerequisite follow-up is a subset of the 96. The remaining 258 identities retain the earlier complete-baseline observations; they were not rerun as a final all-engine matrix. No entire-phase green run is claimed.

## Subsequent bounded repairs

The two new blockers above were investigated within the approved execution workflow. They were not deferred. The delete contract in UI-SPEC E6 requires a surviving card, or the **My templates heading** when empty. The previous tab assertion was corrected to that approved contract; its three-engine RED run failed 3/3 because the heading was absent. Two operation-lifetime RED tests failed while ten existing API tests passed. These tests were committed separately as `7b6db1b`; both static checks passed before that commit.

The first product repair passed five of six focused browser cases. The unchanged unknown-save scenario passed in all three engines, including WebKit's original strict error collection. Firefox and WebKit deletion focus passed; Chromium still failed. A diagnostic captured Chromium focusing the old, still-connected Preview button before refreshed rows removed it; final focus was BODY with the gallery open. The second repair retains deletion focus intent until committed personal rows exclude the deleted ID, then focuses the next/previous card or heading. All three original deletion-focus cases subsequently passed.

The WebKit trace located the status request precisely during document retirement: `beforeunload`, followed eight milliseconds later by an operation-status fetch and its access-control page error, followed four milliseconds later by `pagehide`. The fresh document's later explicit reconciliation returned 200. The fix gates automatic reconciliation on current live connectivity and online state, and gives each operation an abortable dialog/document lifetime. Late transport/JSON results cannot release pending identity or show success. Preflight result admission uses the original action lifetime across awaited preparation; those preflight fetches retain their existing transport behavior. Persisted restoration reconstructs preparing/submitting/unknown operations from the same pending identity for status-only recovery.

Independent security review found two lifecycle edges in the first repair: preparation borrowing a replacement controller after restoration, and a pending journal claim retaining an aborted operation. Both were tightened before final acceptance. The API suite now passes **13/13**, including held transport, held decoding and held journal ownership. Independent verifier and security auditor found no remaining source blocker in these bounded changes. An initialization/reconciliation overwrite hypothesis remains unproven and unchanged; it is not asserted as the cause of the observed WebKit failure.

The second browser command selected six management cases: three original deletion scenarios passed and three newly added restoration probes failed on an incorrect retained-dialog expectation. Global session reauthorization deliberately closes stale dialogs. The new test now waits for the held preflight response, verifies stale closure and fresh gallery state, and asserts zero mutation requests and unchanged storage. This correction preserves the observed failures and does not weaken any original scenario. The separate original unknown-save cases remain required in all engines.

The first restoration test correction waited for a retired response's `finished()` event. Chromium timed out at that barrier; Firefox completed both probes. The run was interrupted with exit 130 after **three passes, one failure and two unrun WebKit cases**. The runner's two skipped entries mean interruption/unrun, not accepted skipped coverage. The test now waits for its controlled route delivery, then observes stale closure and fresh authorized gallery state. This third probe passed **6/6** across all engines, with zero skips/retries/unrun. Product source did not change between these test-barrier probes. The original delete cases plus this final run yield **nine passing focused identities**; this is a union of two runs.

The subsequent candidate contains 478 source/test/configuration files; after the final test-barrier correction its canonical file-hash inventory SHA-256 is `5beb207bbd2a2ca80f68fe90f66fc8b88fb03fc074f6439532ed0b8c4008cd3a` (the preceding test candidate was `36d0193399a2282f37ffc0bf33fb983e00b0df6a03c15e5c0a3f81a95f17b682`). It includes the shared preserved changes and the bounded lifecycle/focus repair. Source identity is rechecked after terminal gates. The remaining 39 cases in the four affected specs run across all engines, excluding only those nine passing focused cases. Fresh visual/interaction results follow when terminal.

The 39-case affected regression finished **38 passed / one failed**, zero skips/retries/unrun, **324.498 seconds**: Chromium 13/13, Firefox 13/13, WebKit 12/13. The sole failure was the WebKit frame/cropped-image case's strict identity-context cleanup: one background board `/timer` access-control error. Its template image bytes, independent companions, source-object deletion, reload, reset and size-restoration assertions completed. This differs from the earlier selection timeout and the corrected template operation-status error. It is retained as a separate new runtime finding, without suppression, product-timer changes or an implied deferral. One unchanged external request-timing probe is prepared after the final UI/interaction gate.

The final six-case focused command passed in **76.867 seconds**. Exact final repair commands, with reporter paths configured externally:

```sh
npm test -- src/templates/api.test.ts
DALI_TEST_PORT_OFFSET=600 npm run test:browser -- tests/templates-management.spec.ts tests/templates.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --grep='unknown save freezes|page restoration cannot resume' --reporter=list,json
DALI_TEST_PORT_OFFSET=600 npm run test:browser -- tests/templates-management.spec.ts tests/templates.spec.ts tests/templates-capture.spec.ts tests/templates-gallery.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --grep-invert='rename cancel validation Unicode|unknown save freezes|page restoration cannot resume' --reporter=list,json
DALI_TEST_PORT_OFFSET=600 npm run test:browser -- tests/templates-ui.spec.ts tests/templates-interaction.spec.ts --project=prod --workers=1 --reporter=list,json
```

The inverse selector avoids recounting the nine focused project/case identities as additional coverage. It excludes no unverified case from these four affected specifications. Original approved failure scenarios remain enabled in their original specifications and retain the full-baseline results and explicit deferrals.

## Final rendered and distinct-coverage accounting

The exact Plan 10-12 UI/interaction command passed **48/48**, zero skips/retries/unrun, **182.612 seconds**: all 42 Chromium UI states and six interaction cases. The final export contains 21 fresh synthetic captures at desktop, narrow width and CSS 200%, bound to source commit `3cc549440f74c88120d46c01addbb4c74e4b0f65` and inventory `5beb207bbd2a2ca80f68fe90f66fc8b88fb03fc074f6439532ed0b8c4008cd3a`. Physical browser zoom and input remain separate manual evidence. The final Impeccable source detector exited zero without reported findings; actual rendered review is recorded separately.

The final repair's standard browser commands cover **96 distinct project/case identities: 95 passed, one failed** (nine focused identities + 39 other affected identities + 48 UI/interaction identities). The failed identity is the WebKit frame/image timer-cleanup case above. This is a union of bounded commands, not a single 96-case run, and not a replacement for the original full 396-case gate.

Across all standard runs, the original 396 identities plus three new restoration identities give **399 unique identities**. Latest standard observations divide into 96 final-repair cases (95 pass/one fail), 57 prior-correction cases (56 pass/one approved Firefox failure), and 246 retained full-baseline cases (242 pass/four approved WebKit failures). Summing these yields 393 passing observations and six failures across **different candidate stages**; this arithmetic does not establish a green current-candidate phase matrix. The WebKit committed-delete case remains a historical approved exception even though the complete baseline passed it. External diagnostics remain separately attributed and add no unique scenario coverage.

## Single timer diagnostic disposition

One external copy of the unchanged WebKit frame/image scenario added only request and document-lifecycle timestamps. It passed **1/1**, zero skips/retries, **45.209 seconds**, with original functional assertions and strict runtime-error collection intact. All five observed timer GETs returned 200; the post-reload timer GET completed 436 milliseconds before the final context-close marker. The trace recorded the expected canceled live poll on reload, with no timer page error. Instrumentation can affect timing, so this result does not establish the cause or repair the earlier error.

The original failed standard run remains authoritative evidence of a **nondeterministic runtime verification limitation**. No timer implementation or error filtering was changed, and no new deferral was assumed. This diagnostic is a repeated observation of an existing identity, not additional unique coverage or a replacement green 39-case run. Final acceptance must retain its explicit disposition along with the earlier nonreproduced Chromium recovery stall and WebKit blob-revocation diagnostic.

## Terminal candidate checks and handoff

- Complete final client suite: **48 files, 517/517 passed, 15.14 seconds**, zero failed/skipped.
- Both final typechecks: exit 0. Production build: exit 0, Vite **15.02 seconds**; existing large-chunk/dynamic-import warnings retained.
- Whitespace check: exit 0. Final source inventory comparison: **478 files, zero changed hashes, zero added/removed source/test/configuration files** against `5beb207bbd2a2ca80f68fe90f66fc8b88fb03fc074f6439532ed0b8c4008cd3a`.
- Complete server evidence remains **756/756 across 46 files**, 225.08 seconds; the subsequent owned changes are browser source/tests, with no server-source change requiring another full server run.
- Independent rendered audit: **GSD 16/24, Impeccable 14/20**, eight non-blocking warnings. Eight changed final captures were directly inspected; thirteen match previously inspected captures exactly.
- A persistent external synthetic native-review environment is running with Owner, Editor and Viewer windows, verified by the parent. Its fresh URL is supplied only in the live handoff. Native physical fullscreen Escape, IME, touch/software keyboard and actual browser 200% zoom remain unobserved.

No complete-phase result, clean-checkout claim, timer fix, additional accepted deferral or human acceptance is inferred from these checks.
