# Plan 07-10 execution evidence

Task 01 is blocked at the exhausted node-repair budget, awaiting explicit user direction for the diagnosed WebKit keyboard defect. Task 02 remains the mandatory final human review. COMMENT-01 remains open. No completed summary is claimed.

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

Ignored `.gsd/07-10-*` artifacts retain reporter RED/GREEN, smoke, both intermediate Chromium logs and failed matrix JSON, toolbar RED/GREEN, client initial/final, server initial/final, cursor compatibility and static logs. They may contain local operational diagnostics and are not publishable repository artifacts. This document records only organization-neutral outcomes.
