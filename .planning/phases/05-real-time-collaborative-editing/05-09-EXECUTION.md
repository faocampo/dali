# Plan 05-09 execution evidence

On 2026-12-18 the user accepted Phase 5 with its documented limitations and discarded the 20-participant load test (999.9). Capacity remains unverified. See [verification](05-VERIFICATION.md) for the final scope.

## Historical record

## Status

In progress. Plan 05-08 prerequisite is complete at `101bb77`, documented at `a201f88`. Phase 5 acceptance remains open. No production capacity claim follows from local synthetic tests.

## Task 05-09-01 tracer

Created `tests/collaboration-load.spec.ts` (20 distinct signed OIDC accounts, native object edits, durable document comparison, cold service restart and an additional authorized account) and `tests/collaboration-ui.spec.ts` (compact roster keyboard/reduced-motion tracer).

Supporting fixture changes expose signed synthetic identity claims and test-process IPC metrics. The durability child samples process RSS, heap, concurrent HTTP requests and HTTP writable-buffer bytes. These are test observations, not production instrumentation or a complete internal queue model.

Initial Chromium result: 1 passed, 1 failed. The compact 320 CSS-pixel roster passed. The load test reached all 20 participants, completed round one, then timed out comparing transient mind-map widths in round two. No unexpected browser errors were collected. The test had frozen author geometry before deferred text measurement/layout completed. The corrected observation requires matching final text, changed movement bounds, all renderer states and all document hashes. No product code changed for this correction. Original failed evidence is retained separately from the retry.

Both static checks passed after the first tracer correction. Retry in progress; no load acceptance yet.

## Remaining gates

- Leading Chromium load tracer including durable equality and cold reopening.
- Expanded E1–E6 UI matrix, all three browser engines and complete regression.
- Explicit user acceptance of Phase 5 after reviewing evidence and exercising the required flows.

Prior accepted native 200% browser zoom remains user evidence. Any automated viewport dimensions are CSS-pixel layout coverage only. Independent storage/capacity, actual-provider and spoken assistive-technology deferrals remain unchanged.

## Retained diagnostic and second repair

The corrected tracer retry reached 20 participants but timed out on full-document hash agreement in round two; one browser reported HTTP 500. A diagnostic run completed all three coordinated editing rounds and admitted/edited with participant 21, then timed out comparing document hashes. Its server diagnostics located repeated HTTP 500 responses at the synthetic proxy's built CSS asset route (`fetch failed`). The timeout is not proof of persistent content divergence: the attempted diagnostic document reads also timed out, so no document differences were established.

Two focused transport tests failed before correction: 21 requests for the same immutable asset caused 21 upstream reads, and an upstream 503 was returned as 200. The fixture now coalesces successful hashed build assets with a 32 MiB / 128-entry lifetime bound, keeps HTML/dev modules fresh, preserves upstream status and avoids caching failures. Both focused tests pass. Client and server typechecks pass after correcting the new test's ESM import extension. This is the second bounded tracer repair; final retry is pending. It does not weaken strict browser errors or canvas/durable equality checks.

Measurements printed by unsuccessful runs (including slow round convergence) are diagnostic observations, not accepted performance results. Cold restart and all-account reopening remain unverified for this new 20-participant scenario.

## Final bounded retry and checkpoint

Final Chromium retry: **1 passed, 1 failed (4.9 minutes)**. Compact roster keyboard/reduced-motion test passed again. The load tracer completed rounds one and two, then failed the 30-second renderer-convergence predicate in round three. **No unexpected browser errors** occurred; the synthetic asset HTTP 500 did not recur. Failure-time snapshots from all 20 accounts have identical complete blocks JSON. Inspection confirms all 15 movement targets reached the third-round translation and all five mind-map labels contain round-three text. This distinguishes retained shared state from the failed native-renderer timing assertion; it does not prove the renderer deadline or cold persistence.

The 21st-user and cold-restart portions were not reached in the final retry. The preceding diagnostic run admitted and edited with account 21 but was still a failed run. No complete 20-user acceptance, latency percentile, full regression or Phase 5 acceptance is claimed.

Bounded repair history: (1) replace frozen transient text widths with renderer/document convergence; (2) repair synthetic immutable-asset transport, verified with 2/2 focused server tests. Both static checks passed. The two-repair workflow limit is reached. Await user direction before further attempts. Recommended continuation: record each participant's native renderer properties alongside its matching Yjs state, identify the delayed object and pending layout/lease, then distinguish a render scheduling defect from local test-host pressure. Keep the complete 20-user, account-21 and real cold-restart checks.

Current changes are uncommitted. Existing unrelated README/roadmap overview and new user documentation are preserved. Plan 05-08 remains complete at its recorded commits.

## Authorized continuation — 2026-10-15

User explicitly authorized continued diagnosis and all executable checks. Instrumented retry captured the failed renderer comparison: some participants still read rounded mind-map widths while others read the subsequent measured widths. Failure-time follow-up captures show every renderer matching its shared document and all documents equal. The new evidence locates the delay in settling/delivery, without establishing persistent corruption.

Inspection found optional full-board preview jobs could overlap within every editor after shared updates. A controlled scheduler test reproduced three renders starting before the first completed. The repair serializes preview work, coalesces edits to the latest revision, preserves stale/disposed checks and keeps preview errors separate from document acknowledgement. Scheduler tests 2/2 and both static checks pass. The original 20-user acceptance contract is being rerun without widening tolerances or removing checks.

## Continued diagnosis outcome — 2026-10-15

The serialized-preview retry passed round one then failed document convergence in round two. Additional transport/visible-status instrumentation captured failed saves and three rejected live polls. An isolation-only build with thumbnail generation disabled reached matching renderer properties and complete document hashes, but its final observation arrived after the 30-second polling deadline. That diagnostic build is not acceptance evidence; its temporary switch was removed.

The plan specifies bounded measured convergence without a 30-second latency threshold. The second renewed repair uses a 120-second convergence window while retaining content, save, strict browser-error, account-21 and cold-restart assertions. The normal-thumbnail final run passed all three 20-account editing rounds (approximately 46.4, 69.1 and 116.1 seconds including coordinated input, derived layout, polling and save checks). These are failed-run observations, not accepted latency percentiles.

The final run failed at the 21-person roster assertion. Account 21 authenticated and opened the board; all 21 captured complete documents matched. All original 20 participants showed Disconnected / Reconnect, and captured server responses were HTTP 409 with CONNECTION_EXPIRED. Their last successful poll deliveries and rejection deliveries were roughly 57 seconds apart. The broker's connection timeout is 30 seconds. This establishes the immediate failure mechanism; it does not distinguish client scheduling delay, server event-loop delay or host suspension/pressure. Cold restart was not reached. No content loss was demonstrated.

The renewed repair attempts (preview serialization and bounded convergence measurement) are exhausted under the node-repair workflow. Recommended next investigation: instrument client poll round trips and server event-loop delay together, then address the measured cause while retaining authorization fencing. Do not extend connection lifetime or silently reconnect pending edits as a workaround. Task 01, the full regression and human Phase 5 acceptance remain open.

Client unit suite: 310/310 passed. Both typechecks passed. Server unit suite: 439/439 passed (23 files); whitespace check passed. Changes remain uncommitted; unrelated documentation is preserved.

## Timing diagnosis authorized — 2026-10-16

User authorized continued automatic checks. Added bounded browser timer/long-task observations, request timing and server interval-delay sampling to test-only instrumentation. Running the complete normal-thumbnail Chromium tracer; connection lifetime and authorization policy remain unchanged.

Timing reproduction: normal build reported about 146 seconds of server timer delay, versus under 7 seconds in browser timer delays; strict HTTP 409 expiry errors failed the run before cold restart. CPU profiling remained test-only and wrote raw artifacts outside the repository. A subsequent profiled run retained 21 connected participants but failed the extra-edit convergence deadline. Its profile attributed approximately 33 seconds of sampled inclusive time to roster delivery, including 30 seconds in member lookup; instrumentation sampling accounted for about 1.5 seconds. Profile timings are diagnostic and include sampling limitations.

Repair 1 reused the roster identity prepared statement, preserving fresh rows. A regression failed before the fix and passes with immediate grant downgrade/revocation checks. The next normal run completed three rounds in about 34.2/47.9/41.2 seconds but still recorded a 43.8-second server timer delay and connection expiration.

Repair 2 batches active roster identities into one bound SQL query per delivery, instead of one query per participant. Scalar presence publication remains freshly authorized. A 20-account unit regression covers one fresh batch, foreign-board isolation, viewer decoration and immediate revoked-connection removal. Focused collaboration/presence/access suites pass 51/51 and both typechecks pass. Full normal Chromium tracer and compact UI are running. All required convergence, strict runtime-error and cold-restart assertions remain. Extra-edit convergence now uses the same bounded 120-second window as initial rounds.

Final Chromium after batching: **2/2 passed in 4.3 minutes**, with no required skips/retries or unexpected browser errors. Twenty authenticated accounts performed 60 native edits across three rounds; account 21 joined and performed edit 61. Every account matched rendered content and full document state, authoritative SQLite matched, then the real service was killed/restarted and all 21 fresh account contexts reopened matching content and image bytes. Compact roster keyboard/reduced-motion check passed. Three round-level convergence samples yielded p50 41.36 seconds / p95 58.80 seconds (input and layout included); these are local synthetic workload observations. Peak sampled server timer delay was 10.14 seconds.

Full client 310/310, serialized server 441/441, and both typechecks pass. Cross-browser load/UI verification is running. This completes the leading Chromium tracer obligations; UI matrix/full regression and explicit Phase 5 acceptance remain open.

## Cross-browser expansion and held-poll regression

Committed the independently verified preview/roster performance work at `6d4f853`. First Firefox/WebKit expansion: 2 compact-UI passes and 2 load failures. Both primary failures were a reservation wait expiring before mouse positioning completed; asynchronous rejection then interfered with diagnostics/teardown. Firefox also recorded native graphics diagnostics, retained without suppression. The fixture now awaits mouse positioning before registering the reservation wait, observes mouse-down and response together, and applies a load-only 60-second reservation wait (ordinary interaction checks retain 10 seconds).

A subsequent Chromium repeat again reached account 21 but reported connection expiry and a 44.7-second server timer delay. Thus the earlier complete pass is retained, while reliable load acceptance remains open. A deterministic server regression reproduces the underlying expiry case by advancing the injected connection clock 31 seconds while an authorized HTTP poll remains open: prior code returns 409. Proposed/coded correction holds that connection while the server owns the poll, releases on completion/close, keeps idle expiry and immediate explicit revocation, and retains reauthorization on each delivery. Focused validation is in progress. No phase acceptance is claimed.

The held-poll regression failed with HTTP 409 before the correction and passes afterward. Independent focused verification: 53/53, including idle expiry, explicit disconnect and revocation. An overlapping server/browser run produced 18 timeout failures and is retained as failed evidence. The old browser run was interrupted and its owned process tree terminated; no unrelated applications were stopped. Subsequent isolated focused run completed in 7.39 seconds.

Final isolated Chromium with held-poll correction: **1 passed / 1 failed (4.6 minutes)**. Compact roster passes. Load fails during round two waiting 60 seconds for reservation; diagnostics record approximately 43.06 seconds of server timer delay and CONNECTION_EXPIRED responses. The correction covers the deterministic open-poll case but does not establish reliable 20-user operation across inter-poll gaps. The earlier full Chromium pass remains historical evidence, superseded for current acceptance by this failed repeat. Cold restart was not reached in the final run.

Cross-browser limits: the first Firefox/WebKit run passed both compact-UI checks but failed both load checks. After fixing premature response-wait handling, Firefox failed native mind-map editor focus in round one (19 successful reservation responses, no rejected API requests). WebKit's subsequent slow load was interrupted before completion while a newer server correction was being prepared. Neither engine has current full load acceptance.

The renewed bounded repair/verification gate is reached. Next investigation must separate server synchronous execution/storage delay and inter-poll transport gaps using correlated low-level timings or an isolated load runner. No timeout-policy waiver, infrastructure capacity guarantee, full regression, or Phase 5 acceptance is claimed.

Final isolated regression after the held-poll fix: **443/443 server tests** across 23 files passed, followed by both typechecks. Client product source remains at its verified **310/310** result. Held-poll correction committed as `53a5fb7`; preview/roster corrections are `6d4f853`. No test processes remain running. Load and UI diagnostic fixtures remain uncommitted; unrelated documentation is preserved.

## User disposition — 2026-10-16

User requested parking the remaining issue and moving on, citing suspected local computing-resource limits. Captured backlog 999.9 for high-concurrency expiry/server-delay diagnosis and Firefox/WebKit load verification. The prior await-direction checkpoint is superseded. Continue Plan 05-09 task 02 with ordinary functional/UI coverage; load reruns are deferred. Preserve the unverified status of the full load gate and obtain human phase acceptance after remaining active work.

## Remaining functional/UI execution — 2026-10-16

Continued task 02 on base `b3db50f`, preserving existing diagnostic fixtures and unrelated public-document drafts. Added two bounded runtime scenarios to the existing compact-roster check: held reservation progress with an authenticated long-name conflict at 320 CSS pixels, and interrupted live polling followed by held deliberate reconnect with duplicate-request prevention. The 28-row evidence map is in [05-ACCEPTANCE.md](05-ACCEPTANCE.md) (scenario-level coverage and human-review limits).

Initial browser launch needed loopback permission. Chromium compact roster passed; Firefox/WebKit initially failed before execution because their default cache lacked binaries. The existing alternate pinned browser cache resolved that environment issue without installing dependencies.

The first reservation assertion reached the expected HTTP 409 conflict but the new test had not declared that exact protocol response. It now checks only the specific synthetic board reservation endpoint and exact 409 console text, retaining all other runtime errors. An intermediate three-engine run passed six reservation/roster cases and failed three new reconnect cases because the fixture held board metadata instead of the actual live-connect request. The fixture now holds the real endpoint and waits for its request before asserting duplicate prevention. These failures are retained as test-development evidence; no product fix or error suppression was needed.

Full ordinary regression inventory: 2,691 browser/project cases across 87 files, excluding `collaboration-load.spec.ts` per backlog 999.9. Execution is serialized, with first-failure stopping to avoid cascading failures. No full-gate pass is claimed before completion.

Fresh bounded UI gate: **9/9 passed** across Chromium, Firefox and WebKit in 1.2 minutes. Full client **310/310**, serialized server **443/443**, both typechecks and whitespace check passed. First full ordinary browser attempt stopped at **29 passed, 1 failed, 2,661 not run** in 1.8 minutes (the fail-fast reporter additionally reported one outside-test error without a separate stack). The failure in `tests/board-access.spec.ts:209` expected the pre-Phase-5 denial heading; the snapshot displayed the approved E6 access-removal heading and actions with the canvas hidden. Updated that exact expected heading, preserving all native-canvas, image and canary-removal assertions. Focused cross-browser verification precedes the next full attempt. This is an integration-test adjustment for the approved Phase 5 permission-transition UI.

The exact access assertion repair passed **4/4** (development Chromium and production Chromium/Firefox/WebKit) in 49.8 seconds. The second full attempt stopped at **79 passed, 1 failed, 2,611 not run** in 3.8 minutes. `tests/board-roles.spec.ts:302` could not find the expected image-export failure dialog; the snapshot showed an E6 read-only notice and the dialog had been dismissed. Investigation found that the recovery coordinator's routine Viewer write-denial was treated as a new authorization loss even when the authenticated role was unchanged. The runtime now preserves the mounted Viewer UI on that same-role result while retaining read-only state; actual changed roles and access errors without a role still suspend and replace it. The original failing export/identity case and all live downgrade/revocation cases form the targeted security regression. No load check was rerun.

## Functional/UI repair checkpoint

The Viewer correction passed **21/21** targeted production browser cases across Chromium, Firefox and WebKit in 2.8 minutes, including the original export/identity failure and all six live access-transition cases per engine. Corrected client source passed **310/310** tests in 11.14 seconds and both typechecks. Server source is unchanged from **443/443**.

The final full ordinary attempt stopped at **220 passed, 1 failed, 2,470 not run**, **12.2 minutes**, zero test retries/skips. Both repaired cases passed. Failure: `tests/collaboration-presence.spec.ts:128`, `participant presence: layout`, development Chromium. After changing the viewport from 1280px to 640px and opening the roster, its immediate bounding-box right edge measured **1074.5625px**, exceeding **640px**. The prior 390px assertions passed. The cause remains unverified: inspect positioning/layout timing and persistent viewport containment before choosing a repair. Do not replace the measurement with a passing assumption.

The fail-fast reporter additionally reports one outside-test error without a separate stack. Raw local runner logs and the generated failure-context document remain outside publishable evidence; this record preserves the synthetic measurements and exact scenario. The test's compact screenshot was not reached; its earlier narrow screenshot is pre-failure evidence only.

Two bounded repairs are used: approved-heading integration assertion and same-Viewer recovery remount correction. **Task 05-09-02 remains incomplete** at E1 overflow/full regression. **Task 05-09-03 human acceptance has not begun.** No complete Plan 05-09 summary or requirement closure is claimed. Load remains parked in 999.9. Next action requires disposition of the repair checkpoint, then correlated viewport, trigger, roster and animation-frame measurements in the failing scenario. Preserve all prior passing/failed evidence and unrelated files.

Verified source/test changes committed as `05f6eba`. The synthetic checks ran with the preserved uncommitted diagnostic fixture changes; these are not represented as a clean-checkout full pass. WINDOWS entries 23/24 retain the failed E1 truth and unrun ordinary regression. No unexpected deletions, private content or new dependency was included in the verified-change commit.


## User disposition — viewport issue deferred, 2026-10-16

User moved the E1 roster viewport failure to backlog 999.10 and requested GSD Next. The repair checkpoint is dispositioned; no fix or passing rerun is claimed. Continue remaining ordinary verification with this exact known failure recorded as an approved exception. The 2,470 unrun cases and human Phase 5 acceptance remain pending. High-concurrency backlog 999.9 remains deferred.

## Ordinary regression continuation — 2026-10-16

Resumed after disposition commit `a92277d`. Preserved the prior handoff by moving it to [05-09-HANDOFF-2026-10-16-VIEWPORT-DEFERRED.md](05-09-HANDOFF-2026-10-16-VIEWPORT-DEFERRED.md) (resolved checkpoint and deferred viewport evidence). Excluded only `collaboration-load.spec.ts` and the exact `participant presence: layout` title. The new inventory contains **2,687 cases across 87 files**: four layout project instances are excluded in addition to the previously deferred load suite.

All **220 prior passing cases** matched the new inventory by full project, file and title; committed source/test content is unchanged since `05f6eba`, and the existing diagnostic fixture edits are preserved. The exact matching list is [05-09-REGRESSION-PASSED-PREFIX.txt](05-09-REGRESSION-PASSED-PREFIX.txt) (previous passing cases, SHA-256 `a0829871d58f946819c765cd91e0f275b56dc4e9d270215e7193486141b334fb`). These cases retain their earlier passing evidence rather than being waived. Playwright inventory confirms **2,467 remaining cases across 86 files** using:

```sh
npm exec playwright test -- --grep-invert 'collaboration-load.spec.ts|participant presence: layout$' --test-list-invert .planning/phases/05-real-time-collaborative-editing/05-09-REGRESSION-PASSED-PREFIX.txt --workers=1 --max-failures=1
```

Execution uses the existing installed browser cache. No test assertion, retry policy or error capture was weakened. Combined ordinary acceptance remains pending until the selected remainder completes; human phase acceptance remains a separate checkpoint.

The resumed run stopped at **184 passed, 1 failed, 2,282 not run in 12.7 minutes**, with zero test skips/retries (the fail-fast reporter again also reported one outside-test error without a separate stack). Combined with the unchanged prior prefix, **404 distinct cases passed**. The failure was `tests/local-recovery.spec.ts:231`, `different-account fresh authority never opens local recovery storage`: it expected the earlier denial heading, while the snapshot showed the approved E6 access-removal heading, recovery explanation, Back to boards and Check access. Updated only this account-change expectation; initial board denial retains its distinct heading and expired sessions retain theirs. The checks for absent editor, zero push requests and zero recovery-storage opens remain intact. This is bounded repair 1 of the renewed continuation; focused verification covers all three authority outcomes across all configured projects before resuming.

The repaired authority cases passed **12/12 in 47.7 seconds** across development Chromium and production Chromium/Firefox/WebKit. Both typechecks and whitespace validation passed. Committed as `32bc306`; no product source changed, so the prior client/server results remain applicable. Resumed the remaining **2,283 cases** using the same exclusions and worker/fail-fast flags, with `--test-list-invert .planning/phases/05-real-time-collaborative-editing/05-09-REGRESSION-PASSED-404.txt`. That cumulative identity list has SHA-256 `bfba01c95261505152782e5c554e4cea8187b1602ad7d8511981b0b6e515360e`. The repaired case is included again; focused verification is additional evidence rather than being double-counted in the cumulative gate.

The second continuation stopped at **213 passed, 1 failed, 2,069 not run in 9.5 minutes**, zero test skips/retries, again with the fail-fast outside-test summary and no separate stack. **617 distinct ordinary cases have passed.** The failure was `tests/session-recovery.spec.ts:371`, native topic recovery focus `at end`: the test waited for a replay push, but the snapshot already showed Saved, Editing resumed and the focused native topic. Its setup did not prevent normal acknowledgment before expiry and did not assert that replay work existed. Bounded repair 2 explicitly rejects initial document pushes with the existing synthetic offline response and asserts a nonempty journal before/after expiry. The subsequent real successful push remains held until acknowledgment release; composition blocking, editor absence before acknowledgment, exact selection restoration, continued editing and single native mount assertions are unchanged. Focused verification is required before committing this repair.

All **15 focused native-focus cases passed in 1.2 minutes**, including the access project, and both typechecks/whitespace validation passed. Committed as `230fa24`. Continued with **2,071 selected cases**, using [05-09-REGRESSION-PASSED-616.txt](05-09-REGRESSION-PASSED-616.txt) (SHA-256 `2a3795aaa0a006d3b79b4288cc93a8d5dca6d1a71f03259037efabb7047e0c56`) for the same `--test-list-invert` argument. The ordinary inventory reconciles as **616 excluded prior passes + 2,071 selected = 2,687**. One of the 617 earlier passes is deliberately rerun: the international-label test slices an emoji surrogate pair in its title, so UTF-8 reporter output cannot round-trip that exact title through the list filter. It is omitted from the exclusion list and must not be counted twice. The repaired native-focus cases also run again. No product source changed.

## Renewed ordinary-regression checkpoint

The third continuation stopped at **7 passed, 1 failed, 2,063 not run in 40.3 seconds**, zero test skips/retries; the fail-fast reporter also emitted its outside-test summary without a separate stack. All three repaired native-focus variants passed again. Six passes were new and one was the deliberate international-label repeat, producing **623 distinct ordinary passes, one observed unresolved failure and 2,063 unrun cases** across the 2,687-case active inventory. This combines verified prefixes and continuations, not a single uninterrupted full pass.

The remaining failure is development Chromium `tests/shape-text-lifecycle.spec.ts:83`, `@recovery-lifecycle deferred native shape measurement respects writable destination`. Its queued measurement callback and CRUD-write assertions passed, but the Yjs update count was **0**, expected greater than zero. The same run passed the read-only and detached controls. Whether this indicates a test expectation/timing defect or a product behavior defect remains **unproven**. No repair or assertion change was attempted. Next diagnosis should correlate the queued callback, CRUD mutation and Yjs transaction notification in this exact test before choosing a correction.

Two renewed bounded repairs are exhausted. Task **05-09-02 remains incomplete** and task **05-09-03 human acceptance has not begun**. Load 999.9 and viewport 999.10 remain parked and were not rerun. No test process remains running. The original failure logs and generated error contexts are retained locally; public evidence contains only synthetic descriptions. No screenshot was generated for this failure. Existing diagnostic fixtures and unrelated documentation remain uncommitted and intact. No plan-completion summary, requirement closure or push is performed.

WINDOWS entry 25 records the new unresolved measurement truth; entry 24 retains the incomplete full regression. The ledger's pre-existing rendered row 23 disagreed with its authoritative JSON waiver; its table was regenerated from the JSON before adding the new entry, preserving the approved 999.10 disposition.


## User-authorized advance to Phase 6

The user requested parking the text-shape measurement failure and continuing with the next phase. Backlog 999.11 tracks the failure; 999.12 tracks the remaining 2,063 ordinary cases and explicit human acceptance. Phase 5 is verification-deferred, not verified complete. Existing 623 distinct passing results and all failed evidence are preserved. No further Phase 5 tests or repairs are active; resume explicitly through `$gsd-execute-phase 5`. Begin Phase 6 Follow Me discussion.

## December cross-browser verification

The [Plan 05-09 summary](05-09-SUMMARY.md) (working-tree provenance, current browser outcomes and open acceptance criteria) continues the October record above. The user retained the 20-participant native editing workload in backlog 999.9.
