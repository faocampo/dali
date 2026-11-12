# Plan 10-09 execution checkpoint

Status: task 1 candidate remains uncommitted; its strict browser gate is blocked. Task 2 has not begun. No requirement or phase completion is claimed.

## Approved scope and ownership

The approved [10-09-PLAN.md](10-09-PLAN.md) (authority transitions and complete mutation recovery) remains the execution contract. D10-S1 and the Phase 10 UI decisions remain approved. This record preserves the bounded repair checkpoint without changing those decisions.

Baseline: `2f9ff5d8fde540c0c8348804772e5133c2407cc3`. The orchestrator recorded that baseline in the plan ledger and owns global state, roadmap, requirement and defect-ledger updates. All unrelated dirty collaboration, comments, durability and planning-state work remains preserved. The pre-existing comment-effect change in `src/canvas/BlockSuiteCanvas.tsx` must remain excluded from template commits.

## Committed RED evidence

| Commit | Test and observed failure | Classification |
| --- | --- | --- |
| `e3da535` | Open authorized capture disappeared when an Editor became a Viewer. The intended visible-dialog assertion failed after the preview and entered name had been established. | RED_EVIDENCE_OK |
| `a537a53` | Direct template operation accepted a late receipt after the same account's session revision changed; direct status also lacked a default current-account guard. Both assertions executed and failed. | RED_EVIDENCE_OK |

Unchanged raw JUnit and classifier records remain in external temporary evidence. The installed pure `classifyRedEvidence` and `buildRedEvidenceRecord` functions produced both classifications. This follows the repository privacy boundary and the preceding plan's explicit external-evidence adjustment; no parser, wrapper, report or assertion was altered to obtain the verdict.

Evidence basenames: `dali-10-09-tracer-red-permitted.xml`, `dali-10-09-tracer-red-record.json`, `dali-10-09-tracer-red-verdict.json`, `dali-10-09-authority-red.xml`, `dali-10-09-authority-red-record.json`, `dali-10-09-authority-red-verdict.json`. The first restricted browser startup failed with loopback EPERM before tests; that result is retained separately and was not accepted as RED.

## Uncommitted implementation candidate

- `src/templates/api.ts` (operation authority and capture-memory types): default operation guard binds account, authenticated phase, expiry and session revision; memory-only draft types and explicit preview revocation.
- `src/templates/TemplateCaptureDialog.tsx` (capture lifecycle): preserves a frozen authorized capture and name across read-retained role transition; restores the draft for a reauthorized runtime; clears it on dismiss and confirmed publication.
- `src/App.tsx` (board lifetime): owns the draft only in memory across the existing runtime rebuild, clears it on session/source loss, navigation and failed reauthorization, and passes it to the current canvas.
- `src/canvas/runtime.ts` (access subscription): identifies the existing explicit Viewer role-change transition as read-retained while preserving the existing pause, native retirement and fresh-runtime authorization flow.
- `src/canvas/BlockSuiteCanvas.tsx` (template host integration): restores capture only for the same account, board and recovery epoch and passes memory ownership to capture/replacement surfaces.
- `src/templates/TemplateGallery.tsx` (private list/detail): captures session generation, subscribes to existing session/access changes, clears old fields and private previews, and supplies replacement draft ownership.
- `src/templates/TemplateDetail.tsx` (native detail): repeats authority validation after the built-in digest await.
- `src/templates/create-board.ts` (new-board coordinator): binds direct creation/status to current session generation across asynchronous preparation, publication and returned outcomes, and checks session expiry.
- `server/templates/access.test.ts` (new server coverage): role matrix, current permission after awaited publication, creator-scoped lists/details/receipts, retained Owner limits and standalone source independence.
- `tests/templates-access.spec.ts` (expanded browser coverage): downgrade retention, source-read clearing, navigation, retained Owner restrictions, held private response after sign-out, and strict-console negative coverage.
- `tests/follow-me-fixtures.ts` (denial evidence): candidate response-correlated accounting for deliberately denied live requests. This fixture change remains blocked and must be repaired before publication.

No dependency, schema, service endpoint or persistent draft store was added. The original live-source authorization behavior remains intact.

## Verification already observed

| Check | Result and limit |
| --- | --- |
| Original unchanged downgrade tracer | 1/1 passed after implementation, including the retained name and exact original preview URL. |
| Direct operation client tests | 10/10 passed after default generation fencing. |
| Affected client template/catalog suite | 37/37 passed. |
| Access/template/receipt server suites | 23/23 passed with serialized workers. |
| Browser and server TypeScript | Passed after correcting the optional capture-state type. The later browser build also passed compilation. |
| Expanded browser run | 3/5 passed; strict cleanup rejected deliberately induced 404 and 401 messages. Earlier cleanup also masked an incorrect logout status assertion. |
| Expanded browser plus new-board regression | 7/9 passed; source-revocation evidence failed while reading a response body after context closure, and logout expected 200 instead of its actual 204 contract. All three adjacent new-board tests passed. |
| Latest bounded rerun | 7/9 passed in 3.1 minutes. Source revocation timed out at 120 seconds reading the aborted poll body; sign-out failed because the browser had no response body after navigation. |

Commands retained with raw logs externally:

```text
npm test -- src/templates/api.test.ts
npm test -- src/templates src/boards/template-catalog.test.ts
npm run test:server -- server/templates/access.test.ts server/templates/templates.test.ts server/templates/receipts.test.ts --maxWorkers=1
npm run typecheck
npm run typecheck:server
DALI_TEST_PORT_OFFSET=600 npm run test:browser -- tests/templates-access.spec.ts --project=prod --workers=1 --reporter=list,junit
DALI_TEST_PORT_OFFSET=600 npm run test:browser -- tests/templates-access.spec.ts tests/templates-new-board.spec.ts --project=prod --workers=1 --reporter=list,junit
git diff --check
```

The final browser evidence basenames are `dali-10-09-access-final.log`, `dali-10-09-access-final.xml`, `dali-10-09-access-final2.log`, and `dali-10-09-access-final2.xml`. Source and tests stayed frozen during each run. Failed results remain preserved.

## Blocking issue and continuation

The current fixture tries to inspect `response.json()` for an already-issued live poll after deliberate read revocation. The application aborts its old transport as part of access loss. Closing the context first makes body inspection fail; awaiting that body first instead reaches the test timeout. The source-revocation scenario therefore has no strict passing result.

The bounded repair cycles are exhausted. A continuation needs a renewed Fix and retry disposition before further implementation or repair. A concrete candidate is to establish a routed poll barrier **before** revocation, let previous authorized polls settle, then capture and verify the exact denied server response before releasing it to the browser. Match account, exact route, status and response body; preserve bounded one-response console correlation and the negative unrelated-error assertion. This is a proposal, not verified behavior.

Do not commit the task-1 candidate as complete until the whole authority matrix and relevant static checks pass. Then rerun the tracer after its GREEN commit before task 2.

Task 2 still requires real browser evidence for create, rename, replace, delete, new-board and insertion across both lost-response sides, refresh, duplicate activation, tab races, storage failure, reconnect, stale versions/missing required images, delayed originals and restored epochs, with all three production engines. No new task-2 tests or implementation were created. Source inspection suggests that a deleted template card may leave an uncertain deletion inaccessible after reload; establish RED before implementing any recovery entry. That observation remains unverified.

The current candidate also needs final lifecycle review for retained replacement drafts and direct new-board calls. Existing passing adjacent tests establish their bounded scenarios only.

## Sources

React — Synchronizing with Effects ([https://github.com/reactjs/react.dev/blob/main/src/content/learn/synchronizing-with-effects.md](https://github.com/reactjs/react.dev/blob/main/src/content/learn/synchronizing-with-effects.md)), fetched through Context7, supports ignoring stale asynchronous callbacks after effect cleanup. Repository source and the retained test reports supply the application-specific evidence above.

## Completion addendum

The final bounded run exited 1 with 7/9 passed in 3.1 minutes. The source-revocation failure reports `response.json: Test ended` at the exact denied-body check after the 120-second timeout. The sign-out failure reports `Network.getResponseBody: No data found for resource with given identifier` at its denied-body check. All three existing new-board cases and the unrelated-console negative case passed. No test process remains running. No task completion or GREEN implementation commit is recorded.

No Firefox/WebKit cases or task-2 mutation matrix were run. They remain unfulfilled obligations, not deferrals or passing evidence. Current requirement completion remains unchanged.

## User-authorized retry — authority response barriers

The user explicitly selected Fix and retry, renewing the bounded repair cycle. The earlier checkpoint and failed reports above remain historical evidence.

The denial fixture now waits for an exact next live-poll route before the deliberate source/session revocation, reads the actual service response through `route.fetch()` before browser delivery, verifies account, exact route, denial status/body and the revoked grant where applicable, then delivers it. Each proved denial permits at most one matching console resource message. The unrelated-console negative assertion remains unchanged. Sign-out additionally waits for poll delivery before broadcasting its session signal. The existing voting caller retains immediate installation through the default unheld mode.

Renewed verification evidence:

- First restricted browser/server startup attempts failed with loopback EPERM before useful behavior evidence; retained separately.
- First permitted browser retry: 8/9 passed. Source read loss passed; sign-out failed at route delivery with `Route is already handled!`. This failure remains preserved.
- Second permitted browser retry: 9/9 passed, including strict unrelated-console rejection and all three adjacent new-board cases.
- Affected client suite: 37/37 passed. Serialized affected server suite: 23/23 passed. Browser/server TypeScript and whitespace checks passed.
- The final compatibility candidate passed 10/10 in 2.1 minutes: the same nine cases plus the existing voting fixture caller. Both static checks passed again on this candidate. The narrow task-1 GREEN commit and subsequent tracer feedback gate are next.

External evidence basenames: `dali-10-09-access-retry1-permitted.xml`, `dali-10-09-access-retry2.xml`, `dali-10-09-access-final3.xml`, with matching logs; `dali-10-09-client-retry1.log`, `dali-10-09-server-retry1-permitted.log`, and final static-check logs. Source remains frozen during each run. Task 2 has not started.

Playwright documentation — Route.fetch ([https://github.com/microsoft/playwright/blob/main/docs/src/api/class-route.md](https://github.com/microsoft/playwright/blob/main/docs/src/api/class-route.md)), fetched through Context7, documents fetching and inspecting the independent API response before fulfilling the browser route.

Task 1 GREEN: `85c7d31`; trailing-blank-line cleanup: `1866af4`. The unrelated comment-effect hunk remains outside both commits. The required post-commit tracer command passed 6/6 in 1.8 minutes on the committed authority candidate (`dali-10-09-postcommit-tracer.xml` and matching log). Task 2 is now authorized to expand; its first new test probes recovery of a committed deletion after refresh removes the original card.

## Task 2 recovery execution

RED `d34fcee` proves a committed deletion with an unreadable acknowledgement becomes unreachable after refresh removes its card. The actual Check pending template deletion assertion failed; the unchanged fresh JUnit report was classified `RED_EVIDENCE_OK` through the installed pure classifier. External evidence: `dali-10-09-recovery-red.xml`, `dali-10-09-recovery-red-record.json`, and `dali-10-09-recovery-red-verdict.json`.

The first candidate adds validated account-scoped enumeration of minimal pending records and gallery recovery controls independent of live cards. Its Chromium gate passed 11/13; both new-board cases failed a test locator that also matched the background library input. The locator was scoped to the actual template detail dialog, preserving all behavioral assertions.

Expanded Chromium verification passed 22/25: all twelve six-kind before/after-commit cases, all six quota/transaction-abort cases, delete/new-board/insertion tab races and the deletion-entry regression passed. Create, rename and replacement tab races exposed a second real gap: the losing form prevented duplicate submission but failed to adopt the original pending identity and expose Check status. This unchanged report was classified `RED_EVIDENCE_OK`; supplemental test-only commit `8176fe6` preserves the matrix. Evidence: `dali-10-09-recovery-green2.xml`, `dali-10-09-tab-race-red-record.json`, and `dali-10-09-tab-race-red-verdict.json`.

The uncommitted repair carries the existing immutable pending identity in an explicit claim-conflict error, rechecks current account authority after reading it, and lets capture/management forms recover that original operation. The unit suite passes 38/38, including account-scoped enumeration and malformed-owner rejection; static checks pass. The next browser candidate adds version-conflict, required-image and real delayed-request barrier checks. Full three-engine verification and restored-epoch coverage remain open; task 2 has no GREEN commit or completion claim.

## Task 2 terminal checkpoint — bounded retry exhausted

The expanded Chromium candidate passed 39/40 (`dali-10-09-recovery-green3.xml`). All six cross-tab races, quota/abort cases, version conflicts, required-image failures and delayed original requests passed. The remaining new-board case read IndexedDB during navigation and failed with `Execution context was destroyed`. An explicit destination URL and visible-canvas barrier now precedes that read. This was the third bounded repair in this task: scoped board-name locator, pending-claim handoff, then navigation barrier.

The final frozen candidate adds six synthetic restored-epoch rejection cases and content-free invalidation assertions. It ran the entire plan command, with environment-only port isolation and external reports:

```sh
DALI_TEST_PORT_OFFSET=600 PLAYWRIGHT_JUNIT_OUTPUT_FILE=/tmp/dali-10-09-recovery-three-engine.xml npm run test:browser -- tests/templates-recovery.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --grep @10-09 --reporter=list,junit
```

Terminal result: exit 1; 130/138 passed, 8 failed, zero skipped, 14.6 minutes. Chromium passed 44/46, Firefox 45/46 and WebKit 41/46. The unchanged JUnit and matching log are retained externally as `dali-10-09-recovery-three-engine.xml` and `dali-10-09-recovery-three-engine.log`.

| Engine | Failing case | Observed failure |
|---|---|---|
| Chromium | Delete, unapplied response then refresh | Existing `seedCollaborationShapes` setup did not reach `Saved, Open save details` before its timeout; template actions had not started. |
| Chromium | Create, restored-epoch rejection | Strict console cleanup detected an actual source-board thumbnail 409 during the synthetic epoch switch. |
| Firefox | Create, cross-tab race | Pending row disappeared between the length assertion and subsequent read; `original.kind` was undefined. The routed original also returned 200 where the first-create assertion expected 201. Request/receipt ordering remains unresolved. |
| WebKit | Create and replacement, both before/after-commit refresh cases | Strict console cleanup detected operations-status requests reported as blocked by access-control checks. Four cases failed. |
| WebKit | Delete, committed response then refresh | Strict console cleanup detected a blob resource error. |

The account/route/body console safeguards and unrelated-console negative assertion remain intact. No additional fixes or reruns followed the terminal gate. These failures are unresolved, including those that may involve fixture ordering; no passing claim is inferred from the underlying assertions reaching cleanup.

The final affected client suite passed 38/38, the serialized affected server suite passed 53/53, both TypeScript checks passed and whitespace validation passed. Evidence basenames: `dali-10-09-recovery-final-client.log`, `dali-10-09-recovery-final-server.log`, and final static-check logs. The browser candidate stayed frozen throughout the full gate.

Task 1 remains complete at `85c7d31` plus formatting commit `1866af4`, with its post-commit tracer passed. Task 2 retains test-only RED commits `d34fcee` and `8176fe6`; its candidate implementation and latest expanded tests remain uncommitted. No task-2 GREEN commit or completed-plan SUMMARY is warranted. Requirements remain unchanged.

Continuation requires a renewed Fix and retry disposition under the executor's three-attempt limit. Investigate the Firefox original-operation ordering first, then reproduce exact WebKit status/blob lifecycle failures and correlate the Chromium thumbnail denial without broad console allowances. Preserve the complete 138-case matrix, failed evidence, original identity/account checks and strict console guard. The synthetic epoch cases establish client ownership retention against a changed fixture epoch only; actual backup/restore acceptance remains a separate later gate.
