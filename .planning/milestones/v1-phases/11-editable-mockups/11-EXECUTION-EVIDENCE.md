# Phase 11 final verification

## User-approved scope

The native 200% zoom observations for Firefox and WebKit and physical accessibility observations are deferred in backlog 999.22. The same four overflow rows in each of those two engines must still complete their narrow-layout assertions. Chromium native zoom remains required.

## Current results

| Check | Recorded outcome |
| --- | --- |
| Frame selection, long-text editing, resize and pan | Three focused browser passes. The frozen UI rerun also passed this entire journey in each browser. |
| Original 48 UI scenarios | 48 passed across Chromium, Firefox and WebKit in the expanded candidate 5 run. |
| Earlier expanded UI run | 53 of 54 passed. The 42-state inventory recorded 118 passes and eight partial native-zoom results. Firefox denied the additional fullscreen-focus request. |
| Final standalone UI run | **54/54 passed**, with zero retries or skips. Assertion-bound checker accepted all 42 states per engine with only eight authorized partial native-zoom results. |
| Visual audit | Complete. The portable report includes 33 inspected synthetic screenshots. |
| Template capture, insertion and gallery regression | Six Chromium scenarios passed. |
| Client and server suites before clipboard repair | 550 client and 765 server tests passed. The server suite used a single worker and unchanged timeouts. Both static checks and both builds passed. |
| Native clipboard and ordinary frames after repair | Six isolated scenarios passed, including actual keyboard copy and paste in Chromium, Firefox and WebKit. |
| Firefox fullscreen focus | The trusted pointer activation of the focused Mockups control passed the fullscreen and focus assertions in all three browsers. |
| Revoked access and sign-out | Six focused scenarios passed across three browsers. Revocation cleanup accepts a connection-expired response only when it belongs to the revoked account, original connection, epoch and held request. |
| Client suite after clipboard repair | 553 client tests passed. |
| Refreshed gates | Both static checks, 765 single-worker server tests, and both builds passed on the isolated repair build. The subsequent note input change passed all 563 client tests and both client builds. |
| Firefox note replacement | An isolated test reproduced a genuine lost edit. Firefox supplied a sibling style node as an input target, while both browser selection endpoints and the native editor selection still covered the note. Correcting the event target range for this case let the native editor perform its ordinary admitted write. The corrected replacement test and the full reference-note coexistence journey then passed in all three engines (6/6). The note setup waits for the actual note and paragraph reservation. Selection, movement, saved contents and collaborator convergence are asserted. |
| Final comprehensive browser gate | **273/273 passed**, 91 per browser, with zero retries and skips. The integrity checker accepted all 42 states per browser within the approved zoom scope. |

The superseded broad run recorded 112 passes, nine failures, one interruption and 148 unrun cases. It included the earlier revocation, Firefox note replacement, and Firefox component-edit setup failures. A focused Firefox Panel rerun passed unchanged. A separate focused Firefox note replacement reproduced the lost edit on an otherwise empty board. A second 54-case UI run recorded 48 passes and six failures, during a large host clock jump. Both original results are retained. Only the final unchanged-source run can establish the comprehensive verdict.

The first server run lacked permission to bind local sockets. An authorized parallel run reached all tests, with five backup/restore timeouts. The single-worker rerun passed all 765 cases. Candidate 4 and subsequent failed runs remain available for diagnosis.

See the [UI check results](11-UI-CHECK-RESULTS.md) (per-browser surface and state coverage) and [rendered review](11-RENDERED-UI-REVIEW.md) (observed layouts and visual dispositions).

## Native clipboard compatibility repair

**Observed cause:** WebKit completed a real clipboard write but removed the empty HTML wrapper carrying the native surface snapshot. A same-origin control compared three actual browser clipboard transfers: a visible text-bearing div survived; an empty div carrying `data-blocksuite-snapshot` produced empty pasted HTML; the same snapshot div with visible text retained both the attribute and content. Trusted keyboard paste events and clipboard API observations were saved. The first control attempt was invalidated by application authentication navigation and retained separately; the isolated-document control completed successfully.

**Scope:** `src/canvas/native-clipboard.ts` adds a nonempty visible HTML fallback only when a native `blocksuite/surface` payload has no HTML content. Snapshot bytes remain unchanged. Existing rich text and image-only writes retain their payloads. Four import/lifecycle insertions in `src/canvas/BlockSuiteCanvas.tsx` install the wrapper after the mind-map clipboard wrapper and dispose it before that wrapper. The existing comments-subscription change in that file is unrelated and was preserved. Three boundary tests live in `src/canvas/native-clipboard.test.ts`.

`tests/mockups-native.spec.ts` now scopes browser permissions to the clipboard scenario, waits for the actual delegated native write to finish, and records trusted copy/paste event metadata. It retains exact renamed identity, independent child IDs, child geometry/text/style, further editing, peer convergence, and reload assertions. Firefox's single known pinned-native empty-SVG probe warning is recognized only after those assertions pass, with the precise warning prefix and current document location; other console errors remain fatal. No clipboard payload substitution or synthetic paste event is used by these mockup scenarios.

| Evidence | Result and limit |
| --- | --- |
| `.gsd/11-09-clipboard-native.log` and `.gsd/11-09-clipboard-ready.log` | Original native failure and write-readiness probe retained. Firefox completed all behavioral assertions; WebKit still pasted empty HTML before the product fix. |
| `.gsd/11-09-clipboard-control2-results/` | Same-origin native HTML control passed and isolated the empty-wrapper loss. |
| `.gsd/11-09-clipboard-green.log` | First fixed-source run completed all behavioral assertions in three engines, but WebKit failed strict timer console cleanup. An imported fixture also changed during that run, so it is diagnostic evidence only. No timer error suppression was added. |
| `.gsd/11-09-clipboard-isolated.log` / `.xml` / `-results/` | **6/6 passed:** native keyboard clipboard roundtrip and ordinary-frame duplication/reload in Chromium, Firefox, and WebKit. |
| `.gsd/11-09-clipboard-mindmap.log` / `.xml` / `-results/` | **15/15 passed:** existing mind-map copy, topic/empty-destination branch paste, locked-destination rejection, and malformed-branch atomicity across three engines. The existing Firefox/WebKit mind-map helper explicitly simulates payload routing; these regression passes do not establish their native clipboard integration. |
| `.gsd/11-09-clipboard-isolated-manifest.json` | All **811 isolated source/test/build files** matched after both successful runs. Shared fixture edits could not affect the copied inputs. |
| Static, unit, build checks | Both client/server typechecks passed; three new unit tests passed; isolated Vite production bundle built successfully. Earlier full-suite results remain labeled as preceding this repair. |

The native mockup roundtrip proves browser keyboard clipboard behavior in the tested engines. Physical inter-application OS clipboard use remains outside this automated evidence. All earlier failed reports and the original cropped visual captures remain preserved. The parent owns final integration, broad gate disposition, and commits; this section does not advance phase acceptance.


## First complete 273-case run

The source fingerprint matched at the start and finish. The run completed 255 cases successfully and recorded 18 failures. All 126 UI rows retained their approved individual results, but the run-wide checker rejected the nonpassing suite as designed. The earlier standalone 54-case UI and fullscreen run remains separately verified.

Eight Firefox scenarios exceeded the overall test timeout. Other Firefox outcomes included a browser launch timeout, four native text-editor entry failures, and one pointer cancellation failure. System sleep and wake events overlapped the long timeouts. The active Mac idle-sleep assertion did not prevent those sleep transitions. The short edit and cancellation failures are being investigated separately.

Three WebKit journeys completed their board assertions and failed the runtime error check with a timer or session resource message. A fourth scenario sampled the owner's graph before it contained a peer contribution which was already durable. The next fixture revision explicitly observes that contribution before comparing saved contents and preserving it through Undo. A controlled navigation probe canceled an authorized timer read cleanly and the successor fetched successfully. A separate active-page denial produced an actual HTTP 403 and was caught by the strict check. The probe did not reproduce the original wording.


The original Firefox Panel trace identified a missing second pointer-down in the native view. The ordered-input control delivered both down/up pairs and a native double-click to the intended model. Ordered Panel and Button edits reached durable storage and a peer. An interrupted Text input probe never reached the canvas. The full revised gallery, pointer-cancel identity, peer-observation and runtime-error checks still require an unchanged-source run.

Power history confirmed repeated lid-closure sleep during browser verification. The earlier full 273-case result and the later interrupted targeted probes remain recorded. Raw traces stay in the ignored evidence directories.

## Affected-case verification

All **28 affected cases passed** in a single uninterrupted rerun with one worker. Every one of the 18 previously failed scenarios was included. The additional cases exercised changed input helpers and pointer handling in the other engines.

- An ordered native double-click entered the intended leaf editor. The tests verified the revised text, durable save and collaborator convergence.
- The actual mouse pointer ID was 0 in Firefox and 1 in Chromium and WebKit. Matching the cancellation to that pointer removed the temporary resize before mouse release. All three engines preserved geometry, history and the peer's copy.
- WebKit observed the incoming peer object before taking the saved-state comparison. Undo removed the owner's insertion while preserving the peer object.
- In the three previously affected WebKit journeys, all 79 observed timer and session reads returned HTTP 200 and finished. Each of those real boards reloaded, and no request failure or runtime error was recorded through context closure. The earlier resource messages remain in the original report. Their cause could not be established from these traces.
- The transport collector was temporary and removed from the shared source. The final full run uses the ordinary test fixture and retains strict runtime-error checks.

The comprehensive confirmation below uses the regular fixture after the temporary collector was removed.

The first follow-up full run exposed a second issue in the newly instrumented cancellation test. Chromium sent the drag pointer-down before the test finished installing its observer. The wait for that event timed out, with the resize metadata already written. That superseded run ended with 49 passes, one timeout, one interruption and 222 unrun. Registering the observer before the mouse press fixed the race. The revised cancellation case passed once in each production engine with all geometry and peer assertions.


## Final unchanged-source confirmation

Run `1d08d0a9-70eb-465b-985b-72b02595ce6a` passed all **273/273 scenarios**, 91 per production browser. The report recorded no skips or retries. Digest `be93a7011e487c2ea043cbe74d97ce5f0277ac17745ae5d13779ef329e94fda6` matched the starting source, the ending source and the shared working tree. The client and server sources (232 and 86 files) and all 325 built browser files matched the copy used for the successful static, unit and production-build checks. The current tests also passed the client typecheck. The candidate includes existing shared-tree changes, which retain their original ownership.

| Gate | Terminal result |
| --- | --- |
| Client and server static checks, ordinary and production builds | Passed |
| Client unit suite | 563/563 |
| Serial server suite | 765/765 |
| Mockup journeys in Chromium, Firefox and WebKit | 273/273 |
| UI integrity | 42 rows per engine, 118 fully verified and eight partial solely for the approved native zoom exception |
| Subsequent template capture, gallery and native insertion regression | 6/6 Chromium |
| Rendered review | 33 inspected synthetic screenshots in the portable visual report |

Local evidence includes `.gsd/11-09-full11.log`, `.gsd/11-09-full11-matrix.log`, `.gsd/11-09-final11-templates.log`, and the unchanged-source report inside the candidate's test results. Earlier ambiguous WebKit timer and session messages did not recur in either the instrumented affected cases or this full run. Their original cause is unconfirmed. The only new Phase 11 deferrals are the native zoom and physical accessibility checks listed in backlog 999.22.
