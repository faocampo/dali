# Phase 5 acceptance evidence

On 2026-12-18 the user accepted Phase 5 with its documented limitations and discarded the 20-participant load test (999.9). Capacity remains unverified. See [verification](05-VERIFICATION.md) for the final scope.

## Historical record

[December 17 replay](05-09-REGRESSION-RETRY.md) (291 previously failing cases with passing evidence, 72 collaboration checks and remaining human review). Load remains deferred to 999.9.

Status: in progress. Task 05-09-03 requires explicit human review. No whole-phase acceptance or requirement closure is recorded here.

See the [December verification summary](05-09-SUMMARY.md) (current cross-browser results and open acceptance checks). The following sections preserve the October runs.

## Scope and provenance

Base revision for the remaining UI work: `b3db50f` (user-approved load deferral); prior product corrections: `6d4f853` and `53a5fb7`. Verified UI/runtime changes are committed as `05f6eba`. The tests also used the preserved uncommitted diagnostic fixture changes; those remain explicit working-tree provenance. Existing public-document drafts are unrelated.

Backlog 999.9 retains high-concurrency stability, server-delay/connection-expiry diagnosis, and Firefox/WebKit load verification. The historical complete Chromium load pass and subsequent failed repeat remain in [05-09-EXECUTION.md](05-09-EXECUTION.md) (diagnosis and exact limitations). Load tests are excluded from the active regression. Local resource contention is an unconfirmed explanation.

## UI state evidence map

These 28 rows map the approved contract to executable assertions. A mapped scenario is not a fresh pass until its run is recorded below. Paths are relative to the repository root.

| Surface/state | Executable evidence |
|---|---|
| E1 empty | `tests/collaboration-ui.spec.ts`, compact roster: only-self copy before editor joins |
| E1 loading | `tests/collaboration-presence.spec.ts`, loading: held live poll, People loading and roster placeholder state |
| E1 error | presence suite, failure: malformed publication, explicit Retry presence, successful poll cannot clear publication failure |
| E1 populated | presence suite, tracer/idle: names, Viewer filtering, You/Idle markers |
| E1 partial | presence suite, partial: blank display name becomes Participant without account/email disclosure |
| E1 overflow | **October observation:** presence layout at 640px measured right edge 1074.5625px. Compact UI passed at 320px; many/layout historical evidence does not close this failure. |
| E1 zero-one-many | presence suite, tabs/many: account deduplication, avatar overflow and complete roster |
| E1 long-text | presence suite, layout: long synthetic display name and horizontal containment |
| E2 loading | UI suite, reservation progress: held real reservation request and unchanged shape |
| E2 error | UI suite, reservation progress: genuine conflicting reservation retains shape and names holder |
| E2 overflow | UI suite, reservation progress: 320px status containment; presence tracer: projected pointer-transparent overlays |
| E2 long-text | UI suite, reservation progress: long authenticated holder name wraps without horizontal clipping |
| E3 loading | UI suite, held reconnect: Checking access and disabled duplicate action |
| E3 error | UI suite, connection failure: interrupted poll, Disconnected and deliberate reconnect; history suite, conflicting-step/redo-conflict |
| E3 overflow | UI suite, connection failure: narrow connection container remains within its width |
| E3 long-text | UI suite, connection failure: rendered connection status wraps; recovery choice text reflow is independently covered below |
| E4 loading | `tests/collaboration-fork.spec.ts`, acknowledged: held commit, Creating private copy, duplicate prevention |
| E4 error | fork suite, lost-response-after-reload: retained candidate, error, operation receipt recovery without duplicate copy |
| E4 overflow | fork suite, E4 E5 keyboard focus and 320px reflow: contained dialog, reachable buttons and trapped focus |
| E4 long-text | same E4/E5 reflow scenario: actual explanation and actions remain unclipped |
| E5 loading | fork suite, latest offer cancels safely / navigation cancels held download/latest: progress, retained candidate and disabled duplicates |
| E5 error | fork suite, failed download / failed latest network/quota: retry/back and exact retained archive |
| E5 overflow | fork suite, E4 E5 keyboard focus and 320px reflow: contained download offer and reachable actions |
| E5 long-text | same E4/E5 reflow scenario: complete discard explanation and action labels reflow |
| E6 loading | `tests/collaboration-access.spec.ts`, check-error: held access check and disabled duplicate request |
| E6 error | access suite, check-error: hidden canvas, actionable error, retained work and restoration |
| E6 overflow | access suite, check-error: 320px document containment while access is checked |
| E6 long-text | access suite, check-error: actual access-removal and recovery explanation within narrow document |

Additional functional evidence: reservations cover cancellation and held object operations; history covers conflict-safe personal Undo/Redo; recovery suites cover candidate isolation, replay boundaries, source integrity and restore epochs; fork tests compare shared source bytes and copied original image hashes; access tests cover live downgrade, revocation, restored permission and repeated loss. Mind-map tests cover native structural operations and cold persistence.

## Human review retained

Review reservation clarity, recovery-choice comprehension, crowded overlay/formatting-menu visibility and the complete collaborative workflow. Native 200% browser zoom was explicitly user-accepted for Plan 05-06 on 2026-10-08; automated half-size viewports are CSS reflow evidence only. Presence-specific native zoom and final visual clarity remain part of phase review. Spoken assistive-technology and real-provider acceptance remain in their existing backlogs.

## October checks

Fresh focused UI check: **9/9 passed**, three cases in each of Chromium, Firefox and WebKit, **1.2 minutes**, zero skips/retries. Command: `npm exec playwright test -- tests/collaboration-ui.spec.ts --project=prod --project=prod-firefox --project=prod-webkit`, using the existing pinned browser cache. Client suite: **310/310 passed** in 22.30 seconds. Serialized server suite: **443/443 passed** in 160.32 seconds. Both TypeScript checks and whitespace validation passed.

Full ordinary browser command: `npm exec playwright test -- --grep-invert 'collaboration-load.spec.ts' --max-failures=1`. All configured projects are included; the selected inventory is 2,691 cases. Final bounded attempt: **220 passed, 1 failed, 2,470 not run**, **12.2 minutes**, zero test skips/retries. Failure is the development Chromium E1 layout case at `tests/collaboration-presence.spec.ts:128`. No full regression pass is claimed.

Two verified integration repairs precede this final attempt: the access test now expects the approved E6 heading (4/4 focused browser passes), and unchanged Viewer recovery authorization no longer remounts the canvas/dismisses export UI (21/21 focused browser passes). Corrected client source passed 310/310 and both typechecks. The 443/443 server result remains applicable to unchanged server source. See [05-09-EXECUTION.md](05-09-EXECUTION.md) (all failed attempts, repairs and current checkpoint).

Task 02 remains incomplete; task 03 human acceptance has not begun. Neither the row mapping nor the bounded passing suites imply completion of the 28-row cross-browser gate. The earlier viewport checkpoint was dispositioned below; the latest measurement checkpoint is recorded in the continuation results.

An initial compact roster run passed Chromium; Firefox/WebKit failed at launch because the default browser cache lacked their executables. The existing alternate cache contains the pinned engines and is used for subsequent runs. This launch failure provides no browser behavior evidence. Intermediate test-development failures and their corrections remain in the execution record.


## User disposition — viewport issue deferred, 2026-10-16

User moved the E1 roster viewport failure to backlog 999.10 and requested GSD Next. The repair checkpoint is dispositioned; no fix or passing rerun is claimed. Continue remaining ordinary verification with this exact known failure recorded as an approved exception. The 2,470 unrun cases and human Phase 5 acceptance remain pending. High-concurrency backlog 999.9 remains deferred.

## October continuation results

After both approved exclusions, the active inventory is **2,687 cases**. Exact project/file/title lists preserve prior passing prefixes. The three resumed runs reported **184 passed / 1 failed / 2,282 unrun**, **213 passed / 1 failed / 2,069 unrun**, and **7 passed / 1 failed / 2,063 unrun**. With the original 220 passes and one deliberate repeated international-label case deduplicated, current ordinary evidence is **623 distinct passes, one unresolved observed failure and 2,063 unrun cases**. This is cumulative evidence, not a completed full-browser gate.

Two scoped test repairs passed focused checks: approved changed-account heading, **12/12** across four projects (`32bc306`); explicit pending native text before replay/focus verification, **15/15** across five projects (`230fa24`). Both typechecks and whitespace validation passed after each. Product source is unchanged, retaining client **310/310** and server **443/443** evidence.

Current failure: development Chromium `tests/shape-text-lifecycle.spec.ts:83`, writable deferred measurement. A CRUD call occurred but zero Yjs updates were observed; read-only and detached controls passed. Test-vs-product cause is unproven. Two renewed repairs are exhausted; further diagnosis requires checkpoint disposition. All test processes have completed. See [05-09-EXECUTION.md](05-09-EXECUTION.md) (exact commands, counts, identity-list hashes and retained failed evidence).


## User-authorized advance to Phase 6

The user requested parking the text-shape measurement failure and continuing with the next phase. Backlog 999.11 tracks the failure; 999.12 tracks the remaining 2,063 ordinary cases and explicit human acceptance. Phase 5 is verification-deferred, not verified complete. Existing 623 distinct passing results and all failed evidence are preserved. No further Phase 5 tests or repairs are active; resume explicitly through `$gsd-execute-phase 5`. Begin Phase 6 Follow Me discussion.
