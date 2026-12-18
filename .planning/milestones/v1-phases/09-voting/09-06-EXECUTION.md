# Plan 09-06 execution evidence

Scope: recipient-private live voting delivery and current-authority lifetime checks. Synthetic identities and boards only. Existing unrelated working-tree edits were preserved. Test suites ran serially with one worker; no deferred load suite ran.

## Test-first evidence

- Task 1 initially could not start its synthetic OIDC listener inside the restricted sandbox (`listen EPERM`). This was fixture infrastructure evidence, not a behavioral RED. The authorized listener-capable run reached the assertion: the authenticated connection response lacked `voting`.
- A focused TAP report passed the GSD `tdd-red-evidence` classifier with `RED_EVIDENCE_OK`. One intermediate evidence-record creation had a Python syntax error; the missing record was rejected, then recreated from the unchanged runner report and validated. Raw output containing host paths remains outside publishable artifacts.
- Task 2's focused TAP run expected a stale recovery-epoch read to return 409 and observed 200. The classifier returned `RED_EVIDENCE_OK`. The remaining cases were excluded by the deliberate target filter for RED, then executed in the complete GREEN suite.

## Task 1 outcomes

- `npm run --silent test:server -- server/boards/voting-privacy.test.ts --maxWorkers=1`: 5/5 passed in 4.35 seconds before expansion.
- `npm run test:browser -- tests/voting.spec.ts --project=prod --workers=1 --grep @09-06`: 1/1 passed, 27.6 seconds including startup. A separate authenticated browser context receives Join/Add/Remove through live polling while direct voting reads are blocked. Owner and Viewer panel HTML remains identical.
- Browser startup first found an implicit `this` type in the new test spy. The explicit annotation repaired the fixture; both TypeScript checks subsequently passed.
- The initial RED commit contained one trailing blank line caught by the staged whitespace check. It was removed in the task's implementation commit; later staged checks are gating commands.

## Task 2 outcomes and retained failures

- The first combined access/privacy run passed 26/26 in 7.53 seconds; the expansion passed 33/33 in 9.28 seconds.
- The final server expansion passed 36/36 in 10.07 seconds. It covers all implemented Start/Join/Add/Remove actions across downgrade, revocation, system Viewer, logout and recovery-epoch replacement; held polls across the same five faults; actor/session/board/document/tab/digest scope; CSRF; Owner precedence; minimal receipts after write loss; client cleanup after denied mutation and denied receipt lookup; complete observer response comparisons and strict private metadata decoding.
- The first browser access matrix passed 6/6 in 58.3 seconds. It covered board exit with a held response and an actual Editor-to-Viewer transition in all three engines.
- Expanded coverage replaced board exit with an actual new board and added account replacement with a held acknowledged mutation response. This run passed 8/9; WebKit reported a live-disconnect 401 because the fixture cleared cookies before its old runtime retired. The assertion and console audit remain intact. The failed artifact was preserved outside publishable content.
- A follow-up fixture waited for a page response event for keepalive disconnect across navigation. Chromium passed two cases, then that wait reached the 120-second test timeout; six cases did not run. The timeout artifact was preserved. The fixture was replaced with the application's actual Sign out of Dalí flow before signing in as Viewer, retaining the held action response across replacement.
- A focused UI-sign-out attempt was interrupted after inspection identified an incorrect role selector for the native account disclosure. One Chromium case was interrupted and WebKit did not run. The selector now uses the same accessible label as existing account tests. No product assertion or console-error assertion was suppressed.
- The following focused attempt reached real sign-out, then waited for the alternative provider identity because the synthetic provider identity cookie remained. Dali sign-out deliberately preserves provider sessions. The established session-recovery fixture clears only `dali_fixture_identity` before selecting another identity. That final fixture correction is handed to the parent after the executor's fix-attempt limit; the known wait was terminated (exit 130), with Chromium interrupted and WebKit unrun.

## Historical checkpoint: Task 2 incomplete

Task 1 is committed and verified. Commits: `0b69d72` (RED), `99b1992` (recipient-private live delivery and authenticated tracer), `e2a12f4` (Task 2 RED/access matrix). Task 2 production and expanded tests remain uncommitted. Both `npm run typecheck` and `npm run typecheck:server` passed on the current working files. Whitespace checking passed.

Remaining exact fixture repair: after the signed-out heading in the account-replacement browser case, clear only the synthetic identity cookie with `await h.contexts.owner.clearCookies({ name: 'dali_fixture_identity' });`, then navigate to authentication and choose Viewer. Preserve the held acknowledged action response and all assertions.

Remaining validation: rerun focused account replacement in Chromium/WebKit, then all three access journeys in Chromium/Firefox/WebKit. The newest public-start held-poll case in the privacy suite has been authored and typechecked but has not run; rerun the combined server access/privacy suite (expected collection: 37 cases). Client live-source/live-reconnect/voting regression suites and wider existing voting server regression suites have not run during this plan. Final task-2 commit and completion summary are pending. No completion SUMMARY or phase-state advancement is written at this checkpoint.

Uncommitted owned files: `server/boards/voting-access.test.ts`, `server/boards/voting-privacy.test.ts`, `server/boards/voting.ts`, `src/canvas/account/voting.ts`, and `tests/voting-access.spec.ts`. Other pre-existing dirty files retain their original ownership.

## Authorized continuation and logout root cause

The parent applied the established provider-cookie reset and reran the actual UI logout case. Both Chromium and WebKit completed the behavioral assertions but failed the unchanged strict console audit on an actual `/live/disconnect` 401. This isolated a production ordering defect rather than a remaining synthetic login selector issue. The parent authorized narrow runtime/live-source cleanup integration.

`suspendAccessScope` aborted the live source, whose authenticated disconnect was fire-and-forget. Session preservation could finish and revoke the session before that request completed. Live-source disposal now exposes one idempotent completion promise, with an independent three-second transport timeout. Scope suspension includes that promise in preservation, ordering logout after connection retirement. The protected server endpoint and its authority checks are unchanged.

- The new disposal regression failed because `dispose()` returned `undefined` instead of a completion promise. Its unchanged TAP evidence passed `RED_EVIDENCE_OK`; commit `b288294` preserves the test-first step.
- The first client regression run passed 40/42; two older tests expected no cleanup signal. Their independence assertions now require a non-aborted independent timeout signal, retaining exact original-connection and one-request checks. Final client live-source/live-reconnect/voting run: **42/42 passed**, 748 ms.
- Actual UI logout/account replacement focused Chromium/WebKit run: **2/2 passed**, 35.5 seconds including startup, with strict console auditing intact.
- Expanded server regression command, including privacy, access, existing actions, concurrency, deletion and receipts: **80/80 passed**, 17.40 seconds. The 37 privacy/access cases are a subset of those 80, including the previously unrun public-start held-poll case.
- Both TypeScript checks passed after the runtime repair. Final three-engine access matrix and completion commit are recorded in the completion summary after they finish.

## Final verified outcome

The final command `npm run test:browser -- tests/voting-access.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --max-failures=1` passed **9/9**, approximately 1.3 minutes including startup. Each engine passed actual board replacement with a held old poll response, Editor write downgrade with durable ballot preservation, and real UI sign-out/account replacement with a held acknowledged action response. No skips, retries or unexpected console errors occurred in this final matrix.

Task 2 implementation and expanded tests are committed in `75b2676`. A trailing blank line in the new browser file was removed after the staged whitespace gate caught it; no executable statement changed after verification. Both TypeScript checks and all final focused regression gates passed. The historical checkpoint above remains as an attempt record and is superseded by this final outcome. The parent retains ownership of phase-wide STATE/ROADMAP/requirements updates.

## Subsequent plan obligations

Plan 09-07 must activate End and Cancel in the same action/access fault matrix. `lifecycleAccessCases` and `accessFaults` in the new access suite declare these cases; no implemented action is skipped. Terminal lifecycle behavior remains owned by that plan.

The prior Plan 09-05 WebKit timer console failure remains recorded in its summary and execution record. Its focused passing rechecks do not establish its original cause. This plan claims no timer repair or phase-wide acceptance.
