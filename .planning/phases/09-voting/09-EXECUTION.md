# Phase 9 — Current-candidate verification

Status: Plan 09-11 automated and rendered evidence complete on the corrected candidate. Independent rereview and Plan 09-12 human acceptance remain pending. Historical failures and checkpoints below are preserved.

## Candidate and execution scope

Verification began at `6dcfbbe0a3afe73132d49adb9ab7b21c0a5488d1` on the existing shared checkout. Preexisting dirty canvas/comments, board workspace, collaboration fixtures and guide files are preserved. Tests exercise the composed working candidate; this is local synthetic authenticated evidence. No deployment or actual-provider acceptance is claimed.

The previous Plan 09-10 source fingerprint was `e4cf23d6d7ad634316f9ee4f56d4b3a8909eb018c10423530487e98a34a560fe`; the current fingerprint is recorded below. Server/browser suites use the exclusive serialized lane with one worker. Phase 5 heavy-load browser suites remain excluded under the existing deferral. Raw logs and failure artifacts are retained outside publishable repository content.

## Observed gates

| Gate | Outcome |
| --- | --- |
| `npm test` — initial candidate | **Failed:** 443 passed, 3 failed; 38 files passed, 1 failed; 11.74 seconds. |
| `npm run test:server -- --maxWorkers=1` — restricted attempt | **Failed:** 575 failed / 117 passed, 82.49 seconds. Local fixture listeners were denied with `listen EPERM`; two secondary teardown errors followed missing setup. |
| Same server command — authorized local listeners | **Failed:** 691 passed / 1 failed, 209.69 seconds. Exact collaboration poll fixture omitted idle voting projection. |
| `npm test` — journal fixture correction | **Failed:** 444 passed / 2 failed, 14.31 seconds. Earlier receipt mocks still returned a snapshot instead of the required terminal operation receipt. |
| `npm test` — journal and receipt fixture correction | **Passed:** 446 tests across 39 files, 12.74 seconds. |
| Same server command — corrected full candidate | **Passed:** 692 tests across 37 files, 211.13 seconds. |
| `npm run typecheck`; `npm run typecheck:server` | **Passed**, sequentially after both fixture corrections and before commits. |
| `npm run build` | **Passed**, Vite build 15.13 seconds. Existing large-chunk advisory retained. |
| Presentation-contract repair: full client | **Passed:** 458 tests across 40 files, 16.97 seconds. |
| Presentation-contract repair: full server | **Passed:** 693 tests across 38 files, 212.36 seconds. |
| Presentation-contract repair: static/build | **Passed:** both static checks and production build (Vite 17.32 seconds). |
| Presentation-contract repair: voting browser | **Failed:** 77 passed / 1 failed in 547.39 seconds; zero skipped/flaky. WebKit invited-editor case reached cleanup with a timer request console error. Controlled diagnostics below did not establish its cause; gate remains unresolved. |
| Additional affected Phase 6 browser subset | **Passed:** 24/24 across Chromium, Firefox and WebKit; 160.85 seconds; zero failed/skipped/flaky. |
| Earlier five-file run before presentation repair | **77 passed / 1 failed**, 571.05 seconds, zero skipped/flaky. Corrected downgrade scenario then **3/3 passed** across engines, 64.62 seconds. Historical coverage; superseded by the current failed full run above. |
| Earlier UI matrix before presentation repair | **Failed:** 53 passed / 1 failed, 367.45 seconds. All 150 state observations present; Firefox 1440px fullscreen case failed. Retained historical failure; superseded by current strict pass below. |
| Current complete UI matrix across three engines | **Passed:** 54/54 cases and 150/150 state/project obligations; no reporter issues. Native Escape verified in Firefox/WebKit; Chromium harness Escape remained unverified and separate API cleanup passed. |
| Current timer regression across three engines | **Passed:** 9/9, zero skipped/flaky; 1.9 minutes. |
| Rendered Impeccable audit/export | **Ready:** 18/18 capture flows, 26 inspected actual PNGs; standalone HTML render verified at 1440/390px. One P2 recovery-copy finding remains open. |

## Client fixture correction

The three failures occur in `src/canvas/voting/eligibility.test.ts` (setup-reconciliation fixtures), waiting for a connected controller. These earlier fixtures omit the persistent `VotingStorage` dependency introduced by Plan 09-05. In the Node test environment, missing IndexedDB correctly prevents mutation admission. The existing account-controller tests already supply a scoped in-memory journal.

The orchestrator authorized the narrow fixture compatibility correction: reuse scoped `read`/`claim`/`resolve` behavior, restore spies after each test, and wait for the held mutation transport before disposing its controller. The subsequent failure identified outdated receipt responses; the corrected mock verifies the original operation ID, digest and tab ID before returning its exact terminal rejection. Original reconciliation and lifetime assertions remain intact. Production behavior is unchanged. The corrected full client suite passed.

## Server fixture correction

The authorized server run passed 691 of 692 tests. `server/boards/collaboration.test.ts:499` (idempotent native movement receipt) expected an exact live-poll projection without the voting field introduced by voting integration. The orchestrator authorized adding the exact idle projection with current recovery epoch, null session/invitation and revision zero. The existing complete assertion remains exact. Preexisting dirty changes in this file were snapshotted externally and remain outside this correction's commit. The corrected full server rerun passed 692/692.

The corrections are committed as `410c173` (durable setup/receipt fixtures, owning Plan 09-05) and `3b861a8` (idle voting live projection, owning Plan 09-06). No production file changed. Only the single voting field was staged from the already-dirty collaboration test.

## Cross-tab ownership race — authorized owning-plan repair

The first complete five-file browser gate finished **77 passed / 1 failed in 8.9 minutes**. Chromium and Firefox each passed 26/26. WebKit failed `tests/voting-recovery.spec.ts:101`: the second tab's Add vote remained enabled after the first tab persisted and held its action. Teardown also reported a disposed response, obscuring the primary assertion in the first error-context artifact. Both original logs and artifacts are preserved.

The orchestrator authorized a narrow diagnostic fixture change: capture the primary failure and both tabs before teardown, release and drain only the owned held route, and preserve all original UI, request-count, rejection and database assertions. The focused WebKit diagnostic passed one case in 37.4 seconds overall (5.6 seconds case time); this does not replace the failed full gate.

A deterministic controller regression reproduced the production race: live delivery incremented the projection serial while an authorized read awaited its durable journal. The journal result was then discarded, leaving pending ownership unrepresented. The expanded RED had three failures and 16 passes in 1.09 seconds, covering unchanged, newer public and newer private projections. Commit `451f1fe` records those tests before production repair; both static checks passed before that test commit.

The authorized controller repair separates journal-read lifetime from live projection revision. New authorized values remain current while the still-current journal result establishes uncertainty. New reads, commands, offline transitions and disposal fence older ownership reads. Storage failure keeps current readable values while disabling mutation. The first focused GREEN passed all 19 controller tests in 1.10 seconds, including the stale-read/new-command regression. Subsequent affected client/browser, static and build results follow below. Server inputs were unchanged at this repair stage.

The repaired complete browser run finished **76 passed / 2 failed in 9.8 minutes**. The cross-tab ownership case passed all engines, including WebKit in 5.4 seconds. Remaining failures were Chromium `tests/voting-deletion.spec.ts:148` (fresh authorized readback retained the correct ballot count but Add vote stayed disabled) and WebKit `tests/voting.spec.ts:296` (setup did not expose the expected selected-card summary). An interim progress update incorrectly inferred zero failures from recent log lines and missed the earlier Chromium failure; the complete report is authoritative.

The orchestrator authorized focused readiness diagnostics. The first diagnostic run passed 4/4 Chromium/WebKit cases in 55.8 seconds; this does not replace the failed full gate or establish a cause. Added diagnostics preserve primary fresh-page state before teardown and assert exact selected native identity/nonediting state before the end-results journey.

The controlled held-document-read experiment finished with one pass and three failures in 2.7 minutes. Both rollback cases failed only its experimental expectation that Add vote remain disabled during the held pull; the actual button was enabled in both engines. At interception neither native canvas nor Voting trigger existed, and this observation did not reproduce the original disabled-card failure. The temporary hold and unsupported assertion were removed. Both end-journey attachments showed the exact selected card and editing false; Chromium passed, while WebKit reported a timer request access-control console error during cleanup. All failures remain retained externally. No production readiness repair or console suppression was inferred. The remaining focused cases are being rerun with meaningful selection guards and primary pre-teardown evidence.

The next focused run finished **3 passed / 1 failed in 1.3 minutes**. Both end-results journeys and WebKit rollback passed. Chromium reproduced the original availability failure with primary state preserved: native root and requested model existed, editing was false, the ballot retained one vote and four remaining, yet the panel showed Checking card availability and disabled Add vote for the full assertion window. The original availability effect bound once to the current canvas, returned permanently if it was absent, and listened only to selection and document changes. The orchestrator authorized an owning Plan 09-09 lifecycle repair.

Commit `199a8a9` extracts that existing binding and records three meaningful RED regressions: a canvas mounting after the panel opens, materialization following an earlier document notification, and replacement retaining old cards/subscriptions. All three failed in 211ms; both static checks passed before the commit. The repair observes native mount changes within the presentation container, follows surface add/update/remove notifications, coalesces updates into one animation frame and disconnects observers/subscriptions/frames on close. Geometry notifications do not issue server reads; document and save notifications retain their original reconciliation behavior. Focused lifecycle/controller GREEN passed **22/22 in 1.08 seconds**. The authenticated affected-case results follow below.

The first repaired browser run passed both rollback cases but failed both end-results journeys (**2 passed / 2 failed, 59.5 seconds**) on native frame callback receiver errors. Chromium reported Illegal invocation; WebKit explicitly reported that Window.requestAnimationFrame requires a Window receiver. Passing the browser function as an options-object method caused this integration error. Explicit wrapper callbacks preserve the native receiver; the affected four-case rerun subsequently passed, as recorded below. The failed run remains preserved without runtime-error suppression.

The corrected affected browser run passed **4/4 in 57.4 seconds**, covering rollback and complete end-results journeys in Chromium and WebKit. Full client verification then passed **453/453 across 40 files in 14.14 seconds**, both static checks passed, and the production build passed (Vite 12.46 seconds, existing chunk-size advisory). Commit `e879836` records the ownership repair and scoped recovery route drain; commit `6cc434c` records the native lifecycle repair and preserved primary browser diagnostics. Both commits passed staged privacy/whitespace checks and contain no deletions. The complete three-engine voting gate is running on that candidate.

The complete lifecycle-repaired browser gate finished **77 passed / 1 failed in 571.05 seconds**, with **zero skipped, zero flaky and no retries** in the parsed JSON report. Chromium and Firefox each passed 26/26; WebKit passed 25/26. Its sole failure was cleanup of the intentional editor-to-viewer downgrade: a thumbnail PUT received HTTP 403, while the voting observation and retained-ballot assertions completed. The existing request-specific fixture helper verifies the exact editor, board, current viewer grant and CAPABILITY_REQUIRED response before admitting one corresponding browser console message. The orchestrator authorized registering that existing helper in this scenario, preserving every voting assertion and draining its owned route before context closure. Production code and the helper remain unchanged. The affected scenario is rerunning in all three engines; the orchestrator explicitly retained the other 77 cases instead of repeating the whole suite solely for fixture registration. This is composed evidence, not a claim that the failed complete run passed.

The corrected downgrade scenario passed **3/3 in 64.62 seconds**, with zero skipped/flaky/failed cases. Its only change registers the existing exact thumbnail-revocation helper and drains the scenario's owned route before context closure. All production code, helper behavior and voting assertions are unchanged. These three cases replace the earlier downgrade observations for final coverage; they are not added to the distinct-case denominator. Both static checks are being repeated before the fixture commit. Full client/server/build results retain their applicable input scope.

## Fullscreen integration diagnostic

The strict UI matrix completed with **53 passed / 1 failed in 367.45 seconds**, zero skipped/flaky/retried cases. Each engine recorded all 50 assertion-backed state observations, but the reporter correctly failed the overall gate because Firefox's 1440px fullscreen case did not expose Stop presenting after Start presenting. The saved UI showed Start presenting and the message that presentation had ended before Voting reopened. Chromium and WebKit each passed 18/18; Firefox passed 17/18. The orchestrator authorized a focused response-order diagnostic retaining all assertions, with presentation response metadata and primary fullscreen state attached before teardown. No presentation production repair is inferred yet. Timer and capture audit remain unrun.

The focused Firefox diagnostic passed **1/1 in 41.1 seconds**. Its saved ordering exposed the possible window: provisional admission, a version-one null presentation poll, active confirmation, then a version-two active poll. A deterministic client regression then held the pre-confirm null poll until the actual controller was presenting; releasing it incorrectly retired that admitted presentation. The genuine newer-end companion passed. Expanded RED recorded **4 failed / 24 passed**: that ordering defect plus missing/negative/cross-board action snapshot decoder cases. The clean server response-contract regression also failed because action receipts lacked the authoritative presentation revision. The orchestrator authorized an additive public presentation snapshot in existing action responses and monotonic client application, with full affected client/server/browser gates required afterward. Existing dirty canvas integration files remain untouched.

Commit `79bc218` records the meaningful client/server RED and response-order diagnostic after both static checks. The narrow repair returns the existing public presentation snapshot from action receipts, applies its validated registry version monotonically, and uses the same decoder for polls and cancellation receipts. Lower versions cannot retire a confirmed admission; a genuinely newer end still does. Request authorization, recovery epoch, connection identity and lifecycle checks remain in place. Focused client presentation/live-source/reconnect GREEN passed **55/55 in 1.12 seconds**; focused server contract/registry GREEN passed **13/13 in 1.15 seconds**. The HTTP contract test additionally checks all six action responses, public-only keys, current version/poll agreement and rejected schema/role/epoch/revoked-access paths. Full client passed 458/458. The orchestrator also requires eight existing Phase 6 browser cases across three engines (24 cases): cleanup retry, failed camera admission, native leave/invitation alignment, explicit Start/Viewer Join, pending-admission exit, manual Leave/Stop, permission loss/no reenrollment and target loss/reconnect/explicit re-entry. These are additional regression obligations; deferred load work remains excluded.

## Timer navigation diagnostic

The complete voting gate on the presentation-repaired candidate finished **77 passed / 1 failed in 547.39 seconds**, zero skipped/flaky/retried cases. Chromium and Firefox each passed 26/26; WebKit passed 25/26. Its invited-editor join/repeat/refund/refresh scenario completed the ballot assertions but failed fixture cleanup on a timer request console error reporting access-control checks. Similar text had appeared intermittently in an earlier diagnostic. The orchestrator requires exact request-failure text, response status, explicit navigation timing and owned-context cleanup evidence before attributing this to cancellation. The focused diagnostic records those events without filtering errors or changing production code. This failure remains open pending evidence.

The instrumented focused run passed **1/1 in 57.76 seconds**: twelve timer responses were HTTP 200, with no request failures or error-console events. One controlled diagnostic then held a real successful timer GET across the existing explicit reload. It passed **1/1 in 48.39 seconds** and proved that exact request was canceled seven milliseconds after reload intent, with request failure text `cancelled`; it emitted **no console error**. This does not correlate the original access-control console error with the canceled request. No exception, suppression, deferral or acceptance was added. Temporary instrumentation was saved externally and restored to the exact pre-diagnostic test bytes. The source fingerprints remain unchanged.

The orchestrator directed completion of independent UI, timer and rendered-review work while retaining this unresolved full-voting gate. Plan 09-11 must finish at an explicit checkpoint, with no completion summary or phase acceptance. A UI runner start was interrupted with exit 130 and zero completed cases after the initial diagnostic restore hit sandbox index-lock permissions; the authorized restore then succeeded and the strict matrix restarted on the stable fingerprint. That interrupted attempt supplies no acceptance evidence.

## Candidate identity

The initial browser verification started at `3b861a8` after the two fixture corrections. Committing changed Git history without changing the verified file bytes. That candidate's tracked-source hash was `eda284f6ac2bca6e0ca047245f2d0f8ecef52298034ad16e4e5b581563ad3161`; its composed-source hash was `c56db84ac932dc2322ab0d2e19e780844e2e31adc4513ce1fe6fb3cc422d4c69`.

After the ownership-race repair, the full affected browser run starts at test commit `451f1fe` with pending controller and diagnostic-fixture changes. The repaired tracked-source hash is `c2c5edd3bf59e5772959897cec65fb746ccc799054f4d2d05ee1b313a9a9dd60`; its composed-source hash is `71a909c920f045433d732487ac9dc14686a3b920c30cace2ca5db5953ece541e`. The repaired full client suite passed **450/450 across 39 files in 15.42 seconds**; both static checks passed and the production build passed (Vite 12.56 seconds). The complete server suite is retained because server inputs did not change during this client-only repair.

Both SHA-256 fingerprints concatenate sorted repository-relative paths, a NUL separator, and each file's bytes under `src`, `server`, `tests`, plus package manifests and browser configuration. The composed fingerprint additionally includes the preserved preexisting untracked `server/testing/application-assets.test.ts` (local proxy regression tests) and `tests/collaboration-load.spec.ts` (deferred heavy-load browser suite, excluded from execution). The tracked fingerprint matches the strict voting-matrix reporter's algorithm. This identifies a composed checkout; it does not assert a clean-checkout gate.

The final lifecycle-repaired candidate is revision `6cc434c17e6603ce31b1d6b013b57748e457c146`, tracked source SHA-256 `8fc50659861559f9b70138345b5f31cda678c4fd7611c12dc152d7698923e632`, composed source SHA-256 `ca695f85bb7ef8a0ceef1c37208d53381e0baf55309a6f0b85438d9211afc238`. Earlier fingerprints remain above to identify failed runs. Server inputs remain unchanged from the retained 692-test pass.

After the exact downgrade-fixture correction, revision `a63cfa5930c0d5c0e17a44513f7dadd04158802a` has tracked source SHA-256 `436c17b15335aa096b7531f11b8b21206111b8a2621c1bfb42a4c5017276635b` and composed source SHA-256 `d9586424a7a172d285a4297105c17ef8eec4755f373e243e086ebd3892a0fe7f`. Only the downgrade test registration/cleanup differs from the full behavioral-run source. Both static checks passed again before this test-only commit. The strict UI matrix runs at this fingerprint; raw JSON supplements the required strict reporter without changing its validation.

The presentation response repair is committed as `9d9ffb1aeb488ca1dcd109eaa6927028e036a921`. Current tracked source SHA-256 is `672f11e7841a31814a487e1b890103e4f333dac7094f2c452a458eb56502d563`; composed source SHA-256 is `b2605b806cac26aeb62b1bb634d8ef5c5e679a35f83406eef5bbec929a7dc93f`. The 458-client / 693-server / both-static / build gates identify these same file bytes. The final affected browser gates and captures identify this candidate. The commit contains only the authorized clean response/controller files and their regression tests; no preexisting dirty canvas integration file was staged.

## Retained acceptance limits

Historical Plan 09-10 observed native Escape exit in Firefox/WebKit; Chromium's harness retained fullscreen and verified Fullscreen API exit separately. Firefox fullscreen expanded the configured 320px viewport to an actual 1366px visual viewport; true 320px modal behavior was tested before entry. Current evidence must preserve these distinctions. Native zoom, physical input and human visual acceptance remain later scoped checks. Earlier backlog deferrals, including comment Undo and collaboration load, remain unchanged.

## Requirement and threat evidence map

Exact browser commands, each run with the orchestrator's exclusive test lane and authorized local fixture listeners:

```sh
npm run test:browser -- tests/voting.spec.ts tests/voting-deletion.spec.ts tests/voting-recovery.spec.ts tests/voting-access.spec.ts tests/voting-portability.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1
npm run test:browser -- tests/voting-ui.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --reporter=./tests/voting-ui-matrix-reporter.ts
npm run test:browser -- tests/timer-ui.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1
npm run test:browser -- tests/presentation.spec.ts tests/follow-me.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --grep 'review CR-01|review CR-02|native review: leaving|@06-04-01|@06-05-01 D-11|@06-05-01 D-03|@06-05-02|@06-03-02'
```

The current full voting command completed with the unresolved 77/78 result above. The strict UI and timer commands passed on the same candidate. Captured-state validation used the same authenticated UI flows with screenshot/provenance instrumentation; it does not increase the distinct behavioral case count.

The following identifies the cases included in the gates above. A mapping is an evidence location, not an independent passing verdict; final outcomes and remaining gaps govern closure.

| Requirements / decisions | Current candidate evidence locations |
| --- | --- |
| VOTE-01; D-01–D-04 | `server/boards/voting.test.ts`, client eligibility/setup tests and `tests/voting.spec.ts`: exact native selection, roster authorization, explicit invitations/join and one active session. |
| VOTE-02; D-05 | Voting service/setup tests and browser setup journeys: 1–99 integer bounds, default five, invalid strings retained and frozen individual allowances. |
| VOTE-03; D-06–D-08, D-11–D-12 | Voting concurrency, deletion, receipts, privacy/access tests; client journal/controller tests; deletion/recovery/access browser files: private bounded votes, remove/refund, native Undo, exact pending intent, current authority and scope cleanup. |
| VOTE-04; D-09–D-10, D-13–D-14 | Voting results/portability server tests and voting/deletion/portability browser journeys: aggregate-only end/cancel, stable rank, continued editing/comments, latest-session continuity, canvas-only transfers and complete backup restore. |

| Threat | Evidence obligation |
| --- | --- |
| T-09-01–03 | Voting service and storage backup/restore cases: current authenticated writer, document/epoch binding, unique active session, strict schema/row invariants. |
| T-09-04–06 | Eligibility parity and setup service/browser cases: exact object kinds, minimal writer-only roster, strict bounded input. |
| T-09-07–09 | Voting concurrency, receipts, privacy and controller cases: private revision/allowance, immutable action identity, recipient-only decoder. |
| T-09-10–12 | Deletion server/browser cases: atomic native commit/refund, rollback/replay, delete/Undo generation fence and own-only refund UI. |
| T-09-13–15 | Receipts, storage and recovery browser cases: delayed original fencing, scoped durable journal, exact receipt and cross-tab ownership. |
| T-09-16–18 | Privacy/access server and access browser cases: recipient cursor independence, transaction-time roles/epoch, held-poll reauthorization and scope cleanup. |
| T-09-19–21 | Results service and voting/deletion browser cases: terminal personal-ballot deletion, minimal historical receipts, end/cancel/delete ordering and writer-only confirmation. |
| T-09-22–24 | Portability service/browser cases: raw archive/destination-table exclusion and transfer authorization. Read-only review of the voting sections in `USER_GUIDE.md` and `docs/COLLABORATION.md` confirms current-database ballot removal is distinguished from point-in-time backup retention; their preexisting changes remain unstaged. |
| T-09-25–27 | Voting UI browser cases: DOM/accessibility privacy, confirmation focus, duplicate admission, pointer boundaries and content-free scoped tool events. |
| T-09-28–30 | Native voting UI/browser matrix: exact badge/list/payload projection, local reveal restoration, gesture continuity and executed 50-state accounting. |
| T-09-31 | This record: exact revisions and source hashes, failed-run preservation and distinct final case counts. |
| T-09-32 | Rendered capture audit and standalone export: 26 inspected synthetic captures, embedded image provenance and standalone render/privacy inspection completed. |
| T-09-33 | Plan 09-12 explicit human acceptance record. Pending; this plan cannot satisfy that gate. |
| T-09-SC | No dependency installation or manifest/lockfile modification by this plan. |

## Historical evidence checkpoint before independent-review corrections

Plan 09-11 stops with Task 09-11-01 blocked and Task 09-11-02 rendered evidence ready. The current candidate has **164 passing / 1 failing distinct browser cases**: additional affected presentation 24/24, voting 77/78, strict UI 54/54 and timer 9/9. All have zero skips, flaky cases and retries. The 18 passing capture flows repeat existing UI cases and are excluded from this distinct total. UI took 295.36 seconds; timer took 112.44 seconds; capture instrumentation took 90.94 seconds. The strict reporter records 50 distinct state pairs per engine, 150 total, with 90 assertions per engine and no reporter issues.

The capture run used the same frozen production source and actual authenticated synthetic flows. All 26 original PNGs were inspected. [09-UI-REVIEW.md](09-UI-REVIEW.md) (scoped Impeccable audit and findings) records a P2 recovery-copy finding and the separate P1 runtime blocker. [09-VISUAL-REVIEW.html](09-VISUAL-REVIEW.html) (standalone rendered review) embeds the original images with role, engine/version, state, configured/measured viewport, fullscreen flag, revision, timestamp and image digest. Its 26 images decoded in a real browser; desktop 1440px and mobile 390px renders had valid anchors, no page errors, no external requests and no horizontal overflow. Both exported renders were visually inspected. The artifact contains synthetic accounts/content and no operator paths or deployment configuration.

Native Escape is verified in Firefox/WebKit; Chromium harness Escape remains unverified, with separate API cleanup passing. Firefox native fullscreen can expand a configured narrow viewport, so the separate true-320px modal test supplies narrow-layout evidence. Human browser zoom, physical input, assistive interaction and explicit visual acceptance remain unrun Plan 09-12 obligations. Independent evidence verification is pending.

The unresolved timer-console failure has no accepted deferral and no proven navigation-cancellation explanation. The controlled cancellation diagnostic emitted no console error, so no runtime-error allowance was introduced. The P2 recovery-copy finding also remains open. The next decision is the disposition of these recorded issues after independent evidence review; this record grants no acceptance or phase advancement. No Plan 09-11 completion SUMMARY, requirement-completion update or Plan 09-12 execution was performed.

## Independent-review UI corrections — owning Plan 09-09

The independent review identified three P2 obligations: failed-load copy/tooltip, invitation eligible-card count/privacy text, and confirmed own counts in Add/Remove accessible names. The orchestrator authorized correcting these before any runtime-deferral decision. The preceding checkpoint and all failed runs remain historical evidence.

Commit `1f3e444` records meaningful RED tests before source edits. The focused controller case failed because read progress had no explicit signal. Both selected Chromium UI cases failed on the expected missing copy/names. The long-content case accumulated its soft assertion failures until the existing 120-second limit; the failed-load case additionally recorded a live-poll HTTP 409 console event after its prolonged held response. Those secondary failures remain preserved without suppression. Both static checks passed before the RED commit.

Commit `54f1c730d09b702e09c766ea2d7e88fa4686445c` adds an explicit read-loading signal fenced by existing journal ownership lifetime, distinguishes loading from failure/retry in panel and tooltip, shows the authoritative available-card count/privacy explanation before Join, and appends the acknowledged own count to each Add/Remove accessible name. Existing mutation admission, exact receipts, current-scope and journal fences remain unchanged. A shared anchored, escaped matcher updates 42 affected test selectors while preserving full card-name/count structure. Focused UI assertions check zero and acknowledged-one labels; the held-action recovery case checks that labels retain zero before server commit.

Focused controller GREEN passed 20/20 in 1.08 seconds. Focused authenticated Chromium UI GREEN passed 2/2 in 36.2 seconds, including a held retry that removes stale failure copy and exposes actual progress. Full client passed 459/459 across 40 files in 16.07 seconds. Both static checks and the production build passed (Vite 10.61 seconds) before the correction commit. The Impeccable detector returned no findings. Server inputs are unchanged from the retained 693-test pass.

New tracked source SHA-256: `e9ea64343169a562417e6bdbae543d9d141e73d761b72b34587b129de24ab91c`; composed source SHA-256: `0db3942e6992cfab1da22db4bfd35d42c319ef799572729dfe507c44041fd158`. Affected full voting/UI browser gates and refreshed captures passed as recorded below. The prior 77/78 runtime failure remains historical evidence with unknown cause; these UI corrections do not establish a timer-source fix.


## Final corrected-candidate disposition

| Gate | Current result | Scope |
|---|---|---|
| Client | 459/459, 40 files, 16.07s | Rerun after UI/read-state changes |
| Server | 693/693, 38 files, 212.36s | Retained: server inputs unchanged since full presentation-contract gate |
| Static / production build | Both static checks passed; Vite 10.61s | Corrected candidate |
| Voting browser | 78/78, 504.06s | Five files, three engines, one worker |
| Strict UI browser | 54/54 and 150/150 obligations, 248.70s | Three engines; 270 matrix assertions plus focused contract assertions |
| Timer browser | 9/9, 88.47s | Three engines |
| Additional presentation browser | 24/24, 160.85s | Retained: presentation action/controller inputs unchanged by UI correction |
| Capture flows | 18/18, 74.17s | Repeated UI cases; excluded from distinct count |
| Export | 28 images decode; valid anchors; zero errors/external requests/overflow | 26 current captures and two historical comparisons; desktop/mobile with name details expanded |

The final browser evidence covers **165/165 distinct cases** with zero retries, skipped, flaky or failed cases. The current 141 voting/UI/timer cases were rerun at the corrected fingerprint; 24 presentation cases retain unchanged owning inputs. All 26 refreshed screenshots and both exported renders were inspected. The audit records all three P2 UI obligations corrected, no unresolved blocking visual finding, and exact before/after evidence. The export contains synthetic content only, measured accessible names, revision-specific captions and embedded original PNGs.

The orchestrator confirmed that the complete current 78/78 run satisfies the runtime gate. The prior WebKit failure is preserved; its cause remains unknown and no timer-source repair, suppression or exception is claimed. No user deferral is requested for that historical run. Independent rereview is required before the next plan. Plan 09-12 retains native browser zoom, physical interaction, Chromium native Escape and explicit visual/product acceptance. Existing assistive-technology backlog 999.3 remains unchanged. State/roadmap and requirement updates remain the orchestrator responsibility.
