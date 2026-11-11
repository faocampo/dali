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
