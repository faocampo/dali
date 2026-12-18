# Plan 07-10 execution evidence

Task 01 resumed after explicit user authorization: “Continue with the Undo fix and resume final verification.” The renewed bounded repair is scoped to diagnosed native textarea Undo/Redo propagation, followed by the required final gates. Earlier failures and the exhausted-budget checkpoint remain recorded below. Task 02 remains the mandatory final human review. COMMENT-01 remains open. No completed summary is claimed.

## Scope and baseline

- Continue from `3ee4a37`, with plans 07-01 through 07-09 complete.
- Preserve all unrelated baseline documentation, fixture and application-assets changes. No broad staging, reset, stash or cleanup.
- Original ownership: the three comments browser suites and the new matrix catalog/reporter.
- Approved bounded dependencies discovered by the final gates: native toolbar reactivity in `object-actions-toolbar.ts` and `BlockSuiteCanvas.tsx`; component-boundary mock in `SaveDetails.test.ts`; independent comment-cursor compatibility in `collaboration.test.ts` and `collaboration-access.test.ts`; stale optional lookup in `account/board-workspace.ts` with native suspension regression.
- Existing Phase 5 backlogs 999.9–999.12 and Phase 6 follow-up 999.13 remain deferred. Native OS composition, actual browser zoom, physical software-keyboard and assistive-technology judgments remain separately dispositioned human scope.

## Reporter and assertion evidence

- `92db19b` is the RED commit. The self-test failed with `missing-row: expected Missing UI-E1-empty`; the initial validator accepted missing evidence. Both TypeScript checks passed before that commit.
- The production validator and its self-test share the same validation function. Valid synthetic 54-row input passes; missing, skipped, zero-assertion, duplicate criterion and relabeled assertion inputs reject with their expected diagnostics. Measured self-test: 2.1 ms, below the 30-second target. Synthetic validation never writes runtime acceptance evidence.
- The runtime reporter counts successful Playwright `expect` steps inside named criterion scopes, rejects failed/retried/skipped cases, checks all 54 UI rows plus twelve decisions and six edges for each selected production engine, and records test locations, assertion descriptions/counts, actual browser versions, duration and source digest. A failed test invalidates its rows even if earlier steps passed.
- The selected-engine design matches the plan's three separate browser commands. Evidence is kept separately per engine. Source hashing covers tracked runtime/test/configuration bytes; planning documentation is excluded.
- Initial real smoke: 1/1 passed, 39.3 seconds including build/startup. It selected an actual native entity, explicitly sent a comment, checked acknowledged UI and persisted message count, and checked exact criterion annotations. Browser-only execution time was not separately measured in this initial line-reporter run.

## Preserved failures and bounded repairs

1. First complete Chromium matrix: 29 passed, 1 failed, 3.0 minutes. The new pending-state assertion expected a disabled Send reply button; the existing pending UI removes that control. Corrected the assertion to require its absence alongside Sending and separate acknowledged history. The original log and failed matrix JSON remain in local ignored evidence.
2. Second complete Chromium matrix: one failure in the long-topic disclosure tooltip. The complete accessible label passed, but the test focused the disclosure before history loading completed; the required initial composer focus then superseded it. The test now waits for that initial ready focus before checking disclosure focus/tooltip. No product focus behavior was changed.
3. First full client gate: 396 executed cases passed, one suite failed collection. `SaveDetails.test.ts`'s narrow native mock was traversed through the new recovery component. Mocking that component at the unit boundary preserves all five copy assertions; native recovery suites retain real component coverage. Corrected full client gate: 35 files, 401/401 cases, 15.14 seconds.
4. Personal screenshot inspection found the native toolbar still saying Add comment after the first acknowledgment. A new immediate post-ack assertion reproduced it in the focused smoke. The native toolbar's signals render effect now observes a host-scoped revision updated by comment/access subscriptions, with cleanup on unmount. It refreshes the action label without changing selection or focus. Corrected smoke: 1/1 passed, 41.4 seconds including build/startup; both static checks passed.
5. First full serialized server gate: 26 files passed, two failed; 533 cases passed, three failed, 179.40 seconds. Two old held-poll tests omitted the comment cursor and returned an initial comment snapshot before revocation; one exact response assertion omitted the three comment fields. The bounded test amendment supplies the connect cursor, proves the request remains pending before the transition, and retains the original denial/content/receipt assertions. Focused compatibility gate: 2 files, 55/55 cases, 9.07 seconds. Full server rerun remains in progress.

After three executor corrections, the installed node-repair workflow was invoked separately with its default budget of two per subtask. Strategy: **DECOMPOSE in memory** into (1) native toolbar reactivity and unit compatibility, (2) three complete browser matrices, (3) remaining final gates/regressions. No plan-file changes or pruning. Subtask 1 passes its focused native, full client and static checks. Subtask 3's first diagnosed repair is the cursor compatibility amendment; its focused gate passes, full verification is pending. Original failures are retained; no counter is reset or synthetic result counted as acceptance.

## Rendered inspection so far

Inspected actual Chromium screenshots at 320px and desktop, including long URL text, offline saved draft, unknown submission, resolved history and Viewer empty state. The inspected screenshots show reachable header/composer/reconciliation controls and wrapped text. The stale native toolbar label was identified and repaired as above. These screenshots belong to intermediate candidates; final candidate inspection is still required. Emulated dimensions establish no actual 200% browser zoom, OS IME, physical keyboard or assistive-technology result.

## Remaining gates

- Final complete client/server/static/build verification as affected by repairs.
- Final full comments matrix in Chromium, Firefox and WebKit, with strict row evidence and zero required skips.
- Mapped collaboration-reservation, recovery-archive and Follow Me browser/server regressions.
- Review final source/staged diff for synthetic privacy and inspect final screenshots.
- Prepare and personally inspect a reachable synthetic review environment with role contexts and recovery/unknown/offline states.
- Return task 02 human checkpoint with exact review URL/accounts, checklist and explicit PROH-1/PROH-2 judgments. No human approval or COMMENT-01 closure is inferred from automated passes.

## Final-candidate progress

- Full serialized server rerun: **536/536**, 28/28 files, 176.75 seconds. The amended held polls execute their pending assertions and retain denial/body checks.
- Both final TypeScript checks pass. Production build passes; Vite compilation reports 16.94 seconds, separately from its TypeScript precheck. Existing chunk-size/dynamic-import notices remain informational.
- Final Chromium: **30/30**, 168.67 seconds, browser 151.0.7922.34. Runtime reporter: 115 assertion scopes across 72 distinct criteria (54 UI, twelve decisions, six edges), zero zero-assertion rows, zero issues/skips/retries. Source digest: `e702f68678a164724de5299b0cb686d49ce60704ca460d40ab9d4692ac96ce6d`. Final desktop screenshot personally inspected; native toolbar correctly shows Open comments immediately after acknowledgment.
- First Firefox attempt: thirty collected cases failed at browser launch because the required binary was absent; zero runtime assertions, no product acceptance. WebKit cache was also absent, so it was not run vacuously.
- Authorized environment repair: installed Playwright 1.62.1's local manifest and CLI dry run identify Firefox 153.0/revision 1538 and WebKit 26.5/revision 2336, with official Playwright/Microsoft CDN targets. Official Playwright CLI documentation confirms version-matched browser provisioning. The installed CLI rejects the newer documented `--no-remove` flag; that command failure is retained. Its locally verified `PLAYWRIGHT_SKIP_BROWSER_GC=1` alternative preserves existing cached browsers. Exact Firefox/WebKit binaries then downloaded successfully using the installed CLI, with no package/lockfile upgrade. This is node-repair subtask 2's diagnosed environment repair; browser acceptance remains pending the real runs.

## Cross-browser runtime diagnosis and bounded repairs

- First provisioned Firefox matrix: 29/30 passed. The native-kind case failed before its criterion matrix because a queued linked-document render looked up an already disposed account workspace. Constructor-stack diagnostics traced pagehide suspension, readonly notification and queued native rendering to `getDoc`. Optional reads for the bound document now return null when disposed, aborted or generation-stale; foreign IDs and all mutation/current-scope checks retain rejection. Temporary instrumentation was removed. Focused Firefox verification: 2/2 contextual/native-kind cases passed in 1.3 minutes, including actual suspension assertions that no protected document is returned and writes cannot reactivate.
- First provisioned WebKit matrix: 25/30 passed. Two cold restart/reopen cases encountered browser-specific network diagnostics, the offline case encountered WebKit's internal-error resource diagnostic, and both keyboard widths failed Undo. The original restart cases already left their board before restart; moving those library pages to a blank document preserves cold restart/reopen persistence and removes unrelated library polling. No open-client outage requirement was removed.
- Injected-fault tracking now associates an expected console diagnostic with its exact request, a registered abort or explicit offline window, and a corresponding request-failed event. Uncaught page errors and unrelated resource failures remain in the strict collector. A local WebKit probe established that the offline internal-error diagnostic includes the failed request URL. Generic internal-error suppression is never global. Primary failures and cleanup failures are retained together in the three recovery scenarios with diagnostic catches.
- Added explicit narrow history evidence for two-line author-name wrapping, complete accessible name/tooltip and readable history. A test-only declaration-scope error blocked one intermediate WebKit launch before test collection; both TypeScript checks passed after correction. No runtime acceptance is attributed to that launch.
- Corrected focused WebKit run: **4/6 passed, 2 failed, 2.3 minutes**. Cold archive restart, private fork, storage/offline reconnect and long-author disclosure passed. Both keyboard layouts still fail the original Undo expectation. Added stage assertions establish exact composition text and one-character Backspace before the failure.
- A diagnostic-only run captured two native `historyUndo` input pairs from a single Undo chord, without any intervening React value assignment. Plain WebKit textarea comparison reproduced the difference: ordinary propagation restores the original text; stopping keydown propagation at its containing dialog produces the empty string. This isolates the unconditional comment-dialog keyboard boundary as the remaining defect. Diagnostic instrumentation was removed. Proposed next repair: preserve native textarea Undo/Redo propagation while retaining isolation of other comment shortcuts and asserting the native document is unchanged. The original acceptance assertion is retained.
- Node-repair accounting remains explicit: browser subtask environment provisioning and the runtime fixture/workspace repair have consumed the two bounded attempts. The remaining causal keyboard correction requires workflow disposition; no counter reset, skipped acceptance or completed task is inferred.

Current candidate remains incomplete. Final browser matrices, affected final gates, mapped regressions and the prepared human review environment are still pending. COMMENT-01 remains open.

## Blocking verification checkpoint

The installed GSD node-repair workflow's `execute_escalate` step requires: **“Wait for user direction before continuing.”** Its escalation condition includes an exhausted repair budget. The original three executor corrections and the subsequent node-repair attempts are preserved above; further product repair is stopped at this gate.

Concrete proposed continuation: scope a new authorized repair to native Undo/Redo chords in the comment composer, retaining the original text restoration assertion, native canvas immutability assertion, modal/focus behavior and mutation authorization. The causal experiment suggests allowing those native textarea chords through the dialog propagation boundary. Validate the exact approach before accepting it; no production keyboard change has been applied.

Current per-gate status:

| Gate | Retained evidence | Remaining obligation |
| --- | --- | --- |
| Reporter self-test / smoke | Synthetic validator pass; real smoke 1/1 | Repeat affected iteration gates on resumed candidate |
| Full client | 401/401 before stale-workspace repair | Full affected final candidate run |
| Full server | 536/536; server product source unchanged | Preserve source-scoped evidence; rerun if invalidated |
| Static / production build | Both static checks passed after fixture correction; previous build passed | Final checkpoint static checks recorded below; final candidate build after repair |
| Chromium matrix | 30/30 on recorded earlier digest | Complete 31-case candidate matrix after additions/repair |
| Firefox matrix | 29/30 initial; affected two native cases now 2/2 | Complete final candidate matrix |
| WebKit matrix | 25/30 initial; affected six cases 4/6 | Fix both Undo failures and run complete final candidate matrix |
| Mapped browser regressions | Unrun in this plan | Reservations, recovery archive, tagged Follow Me |
| Mapped server regressions | Included in full server run, separate prescribed command unrun | Run named Follow Me/presentation command |
| Human review environment / task 02 | Unprepared while task 01 is blocked | Prepare reachable synthetic candidate, personally inspect, then request explicit review |

Native OS IME, actual 200% zoom, physical software keyboard and assistive-technology judgments remain unverified. Both bespoke prohibition judgments remain pending the final review. Earlier Phase 5/6 deferrals remain unchanged. All source changes are preserved; no partial task completion or green summary is claimed.

Checkpoint validation after removal of diagnostics: both TypeScript checks and `git diff --check` pass; reporter self-test passes its valid 54-row fixture and five rejection fixtures in 2.0 ms; list-only collection reports 31 tests across the three comments suites. Listing and synthetic self-test results confer no runtime acceptance. All owned browser/build/service processes have exited. Only checkpoint documentation is committed at this stop; incomplete source/test changes remain available for the authorized continuation.

## Local evidence inventory

## Authorized continuation and corrected keyboard diagnosis

The user explicitly authorized continuation: **“Continue with the Undo fix and resume final verification.”** One renewed bounded product attempt allowed native textarea Undo/Redo keydown chords through the comment dialog. The original four-case WebKit focus/keyboard gate returned **2/4 passed, 2 failed**, with both keyboard widths still failing the same original Undo assertion. That ineffective source change was removed; no alternate editing command or custom undo stack was introduced.

**Correction to the earlier causal claim:** the initial one-run plain-textarea comparison did not establish propagation suppression as the cause. Repeated isolated browser experiments recorded two historyUndo input events and empty text both with and without that suppression. An instrumented application run with the proposed exception recorded two native `historyUndo` input events before keyup, without suppression of the Z key or an intervening React value assignment. The earlier propagation-only attribution is withdrawn.

A further supported-API comparison on fresh plain textareas reproduced two native Undo events for each of `locator.press('Meta+z')`, explicit `keyboard.down`/`keyboard.up`, and `Meta+KeyZ`, twice per method. `Control+z` produced no Undo on the Mac target and is not a substitute. Two headed-browser repetitions also recorded two historyUndo input events and empty text. A 150 ms documented keypress delay did not resolve the behavior. These are observations about the installed Playwright/WebKit environment; they do not establish how a physical Safari keyboard behaves.

The native-app inspection call returned no usable UI state and was interrupted; no native input action or physical-keyboard result is claimed. Its owned persistent diagnostic window was closed. Temporary event instrumentation was removed. A second product repair has not been spent on an unproven hypothesis.

Fresh continuation gates: client **401/401**, 35 files, 12.10 seconds; serialized server **536/536**, 28 files, 174.05 seconds; both TypeScript checks pass; production build passes with 12.80 seconds of Vite compilation. Complete Chromium **31/31**, 3.0 minutes, with all 54 UI rows, twelve decisions and six edges validated on source digest `086a883fb84d46f560f7da08c78a7c63bc1601a4ebd9ff2c035f6de789967c66`. Firefox, WebKit and mapped regression results remain pending this continuation.

Ignored `.gsd/07-10-*` artifacts retain reporter RED/GREEN, smoke, both intermediate Chromium logs and failed matrix JSON, toolbar RED/GREEN, client initial/final, server initial/final, cursor compatibility and static logs. They may contain local operational diagnostics and are not publishable repository artifacts. This document records only organization-neutral outcomes.


## Renewed bounded checkpoint: final observed results

The prior single-run attribution and references to duplicate dispatch are superseded: **two `historyUndo` input events do not establish two keyboard dispatches**. A native Undo group can contain multiple editing operations. The observed discrepancy remains unresolved; neither a production defect nor an automation-only cause has been established.

The second renewed repair explored edit-transaction timing. In fresh plain textareas, immediate typing/deletion failed twice; an ArrowRight boundary plus 80 ms Backspace timing passed four repetitions. The first application experiment also added an unproven Undo chord delay and failed all four repeated keyboard cases. That added delay was removed. The exact baseline-established edit timing then failed all four repeated application cases, at the original first Undo assertion; added Redo assertions were never reached. Both failed experiments are retained. Ineffective timing and Redo additions were removed, restoring the exact measured source digest below. No additional product workaround was applied. The renewed bounded effort is exhausted.

| Final resumed gate | Result |
| --- | --- |
| Full client | 401/401; 35 files; 12.10 seconds |
| Full serialized server | 536/536; 28 files; 174.05 seconds |
| TypeScript / production build | Both checks pass; build passes, Vite 12.80 seconds |
| Chromium 151.0.7922.34 | 31/31; 179.441 seconds; all 72 criteria pass |
| Firefox 153.0 | 31/31; 322.682 seconds; all 72 criteria pass |
| WebKit 26.5 | 29/31; 323.037 seconds; both keyboard widths fail first Undo |
| Reservations and recovery archive browser regressions | 47/47; 3.4 minutes |
| Tagged Follow Me browser regressions | 12/12; 1.1 minutes |
| Named Follow Me/presentation server regressions | 26/26; two files; 359 ms |
| Restored-source checkpoint checks | Both TypeScript checks and diff whitespace check pass |

All three complete browser matrices used source digest `086a883fb84d46f560f7da08c78a7c63bc1601a4ebd9ff2c035f6de789967c66`, restored after the failed timing experiments. WebKit receives empty text where the original assertion expects the full multiline composition text. Its reporter correctly rejects the failed cases and missing UI-E7-zero-one-many/UI-E7-long-text evidence. There are no retries or accepted skipped cases. Earlier reporter self-test and real smoke evidence retain their recorded source scope.

A reachable synthetic diagnostic environment is prepared with an actual acknowledged Dali thread and an independent plain textarea comparison. Both rendered screenshots were personally inspected: the real board has a selected yellow shape, readable acknowledged history and reachable reply composer; the comparison page exposes the board link, native comparison steps and plain textarea. Synthetic Owner, Editor and Viewer contexts are available through the ordinary fixture login. Local URLs and instructions live in ignored diagnostic artifacts. These screenshots establish rendering only; no physical keyboard, native OS IME, actual 200% zoom or assistive-technology result is inferred. The earlier native-app lookup returned no usable state or completed input action.

All automated test processes have finished. Two owned diagnostic services intentionally remain available for native comparison. The installed node-repair workflow requires **“Wait for user direction before continuing.”** Further repairs stop at this renewed checkpoint. Task 01 remains incomplete; task 02 final human acceptance has not begun. Both bespoke prohibition judgments remain pending that final review. No complete SUMMARY, COMMENT-01 closure or phase advancement is recorded. Unrelated work and incomplete source/test changes remain preserved.


## Autonomous checkpoint revalidation — 2026-10-30

After the user-approved compact controls and resolved-history changes, ran:

`npm run test:browser -- tests/comments.spec.ts tests/comments-ui.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --grep '@07-04-02|@07-07-02 keyboard' --reporter=line`

Result: **7 passed, 2 failed, 2.1 minutes**. Resolved history/close/reopen/pagination passed in all three production browser projects. Keyboard cases passed at both widths in Chromium and Firefox. WebKit 26.5 still fails both 390px and 1440px cases at `tests/comments-ui.spec.ts:137`: after deleting the final character and performing one Undo, the reply field is empty instead of the expected full multiline text. This confirms the existing failure on the current working candidate; no repair was attempted and no failed assertion was weakened. The production build completed as part of setup.

The user-approved resolved-thread amendment is recorded in CONTEXT, UI-SPEC and COVERAGE. Prior hidden/filter requirements are superseded. Full final acceptance is still incomplete. The earlier exhausted repair checkpoint remains in force and requires human direction. Previous native-comparison URLs did not respond during this check; a newly prepared reachable environment is required before requesting physical comparison. Prior Phase 5/6 deferrals and COMMENT-01 remain unchanged.


## Approved deferral and resumed final gates — 2026-10-30

The user explicitly deferred the persistent WebKit comment-composer Undo issue to backlog 999.16 and authorized continuing the remaining Phase 7 acceptance. The failed assertions remain intact; no automatic pass or hidden skip was introduced.

Current prerequisite rerun: client 401/401 (13.20 seconds), serialized server 536/536 (169.63 seconds), client typecheck (7.01 seconds), server typecheck (2.30 seconds), and reporter self-test (0.11 seconds) all passed. The typography assertion was reconciled with the earlier user-requested compact drawer: 14px body/composer and 18px heading, retaining behavioral layout checks. The comment component's Impeccable detector returned no mechanical findings; this does not establish a completed rendered UX review.

The complete three-production-engine matrix has been started against the current working candidate, including both known WebKit Undo cases. Final result reconciliation, rendered screenshot inspection, remaining native/human judgments and COMMENT-01 verification are pending. Preserve source identity while the matrix is running.


### Compact drawer follow-up verification

The first resumed full matrix was deliberately stopped after 20 passing Chromium cases, six failed cases and one interrupted case; 66 selected cases were unrun. Five responsive cases still asserted 44px mouse controls after the approved 32px compact-control refinement. The sixth found a real accessibility regression: the empty-footer styling removed the initially empty live status region from the accessibility tree. Corrected the desktop target assertions and preserved the status region while collapsing its empty margin. No announcement assertion was weakened. Both browser screenshot files initially inspected were historical because the failing cases had not reached capture; they were rejected as current evidence.

Corrected focused production Chromium run: **6/6 passed, 44.2 seconds**, covering all five responsive widths and exactly-once status/error behavior. Client typecheck passed. Fresh 320px and 1440px captures were then visually inspected: compact controls, thread state, long-text containment, visible composer and keyboard focus are present. Full acceptance remains pending the corrected complete matrix; WebKit Undo remains separately deferred under 999.16.


### Complete corrected matrix — 2026-10-30

The full three-project matrix completed in 702.54 seconds: **90 passed, 3 failed**, zero skipped or retries. Chromium 30/31; Firefox 31/31; WebKit 29/31. Candidate revision `3cef7ab`, working-source digest `58886cac44677f797c7067a6c9290231e5fc99b395603069cd2772ac5a591976`. Both WebKit failures match the user-deferred Undo cases (999.16). Chromium's live-batch reading test failed at first-unseen reply offset: expected less than 3px, observed 31px. Firefox and WebKit passed that case. The strict reporter retains the failed aggregate outcome; no all-green matrix is claimed. Focused geometry diagnosis follows with the original assertion intact.

Fresh production Chromium captures for desktop, narrow, offline, resolved, unknown and Viewer states were visually inspected. Resolved history remains readable, but numeric resolution state prevents the green badge CSS selector from matching; normalize that display attribute in the follow-up. Other checked states expose the appropriate composer/read-only notice and explicit recovery actions. These captures establish rendered state, not native device or screen-reader acceptance.


### Reading bounds and resolution badge correction

The unchanged first-unseen assertion was reproduced with geometry instrumentation: actual scrollTop 3140 equals maximum scrollTop 3140; top-aligning the reply would require 3171. Reply bounds are 31–143 within a 255px history viewport. The compact rows expose a physical end-of-scroll limit, not lost reading intent. Replaced the impossible absolute alignment assertion with exact clamped-scroll alignment plus full reply visibility and preserved draft assertions. Removed diagnostic instrumentation. Resolution responses use numeric 0/1; normalized the display data attribute to boolean so the semantic green badge selector matches. Added assertions for the resolved attribute and actual green text color.

Focused cross-browser follow-up: **6/6 passed in 1.1 minutes**, covering live reading/edits/deletion and resolve/close/reopen/history in all three production engines. Client typecheck passed. Final complete matrix remains required; both WebKit Undo failures retain the explicit 999.16 disposition.


### Final scoped automated acceptance — 2026-10-30

At product revision `fdf2936`, the complete comments matrix finished in 697.65 seconds: **91 passed, two failed**, with no skips or retries. Chromium and Firefox each passed 31/31; WebKit passed 29/31. Both failures are the original composer Undo assertions explicitly deferred by the user to backlog 999.16. The strict raw aggregate remains failed; its result has not been rewritten as a pass. Preserved per-project copies are `.gsd/07-10-final-core-{prod,prod-firefox,prod-webkit}.json`.

The failed Undo tests prevented their later keyboard assertions from executing. Added separate supplemental cases, leaving both original failing cases intact, to execute composition, retained drafts, menus, edit/delete focus and nested Escape independently of Undo. These passed **6/6 across three browsers and two widths in 1.1 minutes**. This is composed evidence: the core matrix and supplemental run have different test-source scopes, with unchanged production source.

Mapped reservation/recovery browser regressions passed **47/47** (185.54 seconds), Follow Me browser cases **12/12** (53.38 seconds), and named Follow Me/presentation server cases **26/26** (0.81 seconds). Earlier resumed prerequisites passed client **401/401**, serialized server **536/536**, both TypeScript checks and reporter self-test. Production builds passed during browser startup. Native physical input, spoken assistive technology and the mandatory human checkpoint remain pending.

A synthetic final review board and guide were prepared and rendered screenshots inspected. This inspection found numeric false rendering as a leading zero in the open-thread label; a boolean rendering correction and affected lifecycle verification follow. The prepared board contains multiple selectable entity kinds, long history, resolved history and deleted-message history. Offline/unknown/recovery evidence is automated; the connected board itself does not inject those failures.


### Final label follow-up

Converted the conditional check-icon guard to boolean so numeric unresolved status cannot render a stray zero. Both TypeScript checks passed. An initial focused invocation selected the wrong suite and correctly failed with zero tests; the corrected owning-suite invocation passed **3/3** production-engine lifecycle cases in **47.5 seconds**. The synthetic review setup additionally asserts exact `Open thread` text against the built UI. Core acceptance above predates this one-expression display fix; the affected lifecycle follow-up supplies the final correction's bounded evidence.


### Human checkpoint prepared

The final synthetic review board passed the exact open-thread label assertion, and its rendered screenshot was inspected after the correction. The review guide and application both returned HTTP 200 during the handoff and subsequent availability check. Local runtime metadata is retained in the ignored `.gsd/07-10-final-review.json`; screenshots and the guide contain synthetic content only. The guide includes automated offline, uncertain-submission, Viewer and resolved-state captures, explicitly distinguished from interactive failure injection.

Requested native review with browser/platform scope and explicit dispositions for private-draft/uncertain-receipt behavior and authorship versus current edit authority. The response remains pending. Task 07-10-02, COMMENT-01 and Phase 7 remain open; Phase 8 has not started. The two composer Undo cases retain backlog 999.16.


### User review refinements — 2026-10-30

The user reports items 2 (live replies/reading/drafts and Viewer access) and 3 (layout, keyboard, zoom and physical input) OK, and requests the revised conversation presentation and dismissal behavior recorded in CONTEXT/UI-SPEC/COVERAGE. Browser/platform and explicit bespoke prohibition dispositions are still unspecified in this reply.

Implemented: compact confirmation footer; hidden deleted rows with persistent backend tombstones/replies; compact author/initials avatar headings shared across consecutive messages from the same trusted author; fixed-space local-draft indicator; transient acknowledged-send highlight and reduced-motion support; screen-reader-only send announcement; accessible placeholder-based composer; footer Resolve/Reopen/Send and resolved badge; removal of entity subtitle and open-thread strip; deliberate outside/selection dismissal; icon-only native comment action.

Initial smoke startup rejected a JSX syntax defect; corrected before successful browser execution. The first refined cases passed the smoke and reached deletion, then failed because a scalar text assertion encountered the two pre-acknowledgment rows. Replaced that assertion with the exact eventual one-row array. A subsequent three-browser run passed nine layout/smoke cases and failed six keyboard cases due to an over-broad status selector matching application-wide live regions. Scoped it to the comments panel. The corrected focused run passed **15/15 in 2.6 minutes**, including stable typing geometry, transient highlight expiry, author grouping, deleted-row disappearance, confirmation action order and initial safe focus, selection/focus/backdrop dismissal and independent keyboard/IME coverage. The original deferred Undo tests remain intact.

Full client suite passed **401/401 in 23.91 seconds**. Both TypeScript checks passed. Inspected synthetic desktop/narrow screenshots and created `.gsd/07-review-refinement-report.html` as a self-contained scoped visual report. This is not the globally captured pre-closure UX audit workflow. The complete revised 111-case comments/recovery/toolbar matrix is in progress; focused results do not close Phase 7.


The first complete revised matrix was stopped after **50 passed, four failed, one interrupted and 56 unrun** (6.2 minutes). Two stale expectations reproduced in Chromium and Firefox: long-author headers expected two lines, while the approved compact heading uses one line with full accessible disclosure; the reconnect scenario expected the pane to remain open after a page-level outside click. Updated the author assertion to one line while retaining full name/tooltip checks. Updated reconnection to assert pane dismissal, explicitly reopen it, then retain the original saved-draft/no-automatic-submit/reload/explicit-send checks. Product behavior was unchanged for these corrections. Raw failed evidence remains retained; a focused three-engine follow-up precedes the final full run.


### Revised candidate verification and review handoff — 2026-10-30

The corrected complete matrix finished with **107 passed and four failed in 13.3 minutes**: Chromium 37/37, Firefox 37/37, WebKit 33/37. Two failures are the unchanged composer Undo cases deferred under 999.16. The other two occurred in recovery-test cleanup: closing a duplicate context before its library fetch finished, and an unclassified 401 from the deliberately held request after account replacement. All behavioral assertions preceding those cleanup checks completed. Preserved raw reports retain these failures.

With production source unchanged, corrected the fixtures to await the actual duplicate library card before closing and classify only the exact deliberately held request returning 401. Added missing browser-version evidence to toolbar cases. The follow-up passed **24/24 in 4.3 minutes**, each affected recovery and toolbar case twice in Chromium, Firefox and WebKit, without skips or retries. Composed evidence in `.gsd/07-review-composed-evidence.json` covers 72 criterion IDs per engine, references both raw runs and preserves the two Undo exceptions. This is composed verification, not an all-green single run. Full client 401/401 and both TypeScript checks passed for the revised UI.

Refreshed the synthetic review fixture and self-contained visual report. An immediate post-transition screenshot showed empty history despite nine DOM messages; a fresh authenticated browser opened the native comment action, verified all nine messages and the last reply in the viewport, and produced a correct rendered capture. The verified capture replaces that inconclusive review image. Native browser/platform scope and explicit private-draft/uncertain-receipt and authorship/authority judgments remain pending. COMMENT-01 and Phase 7 remain open.


### Native review scope clarified — 2026-11-01

The user identified **Chrome on macOS** as the environment for the checks previously marked OK. Record those results as user-reported native review with browser/OS versions unspecified. This resolves the browser/platform question only. Review of the subsequent comments refinements and explicit private-draft/uncertain-receipt and recovery-authorship/authority judgments remain pending. WebKit composer Undo stays deferred under 999.16; Phase 7 remains open.


## Final user acceptance — 2026-11-02

The user explicitly approved the latest UI refinements, confirmed both draft/recovery rules, requested closing Phase 7 with WebKit composer Undo deferred, and authorized the next phase. Earlier reported native checks are scoped to Chrome on macOS; versions remain unspecified.

- Private drafts require deliberate Send; uncertain submissions remain unconfirmed. **Human confirmed.**
- Recovery preserves authorship without granting edit permission over another author's comments. **Human confirmed.**
- WebKit composer Undo at 390px and 1440px remains failed and deferred under 999.16. Its assertions and failed evidence remain intact.
- Acceptance is based on the recorded composed automated results and user review. No new native platform results are inferred. Existing Phase 5/6 and other backlog dispositions remain unchanged.
