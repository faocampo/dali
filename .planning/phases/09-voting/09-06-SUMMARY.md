---
phase: 09-voting
plan: "06"
status: complete
subsystem: voting
tags: [privacy, recipient-cursors, authorization, live-delivery, logout]
requires:
  - phase: 09-05
    provides: Durable immutable voting intent and exact receipt recovery
provides:
  - Recipient-private voting projection and public/personal live cursors
  - Commit-time and held-poll authority verification across implemented actions
  - Board/account cleanup and authenticated connection retirement before logout
affects: [09-07, 09-10, 09-11]
tech-stack:
  added: []
  patterns: [recipient-specific-poll-comparison, idempotent-awaitable-retirement]
key-files:
  created: [server/boards/voting-privacy.test.ts, server/boards/voting-access.test.ts, tests/voting-access.spec.ts]
  modified: [server/boards/collaboration.ts, server/boards/voting.ts, src/canvas/account/live-source.ts, src/canvas/account/live-source.test.ts, src/canvas/account/voting.ts, src/canvas/runtime.ts, tests/voting.spec.ts]
key-decisions:
  - Compare public voting revision and only the authenticated recipient's private revision within the existing bounded poll loop.
  - Preserve exact actor-bound receipts and acknowledged ballots after write loss while enforcing current authority on all new actions.
  - Await idempotent authenticated connection retirement before session revocation; retain the protected disconnect endpoint.
requirements-completed: []
duration: 22 minutes from first task commit to final implementation commit; preceding reading and RED preparation were not separately measured
completed: 2026-11-06
actuals:
  tokens: 17601.5
  tasks: 2
  commits: 6
commits: 6
plan_head_before: 1ef6e3a8a95ddf7b4a3c0945e180b1d6ff511ee4
plan_head_after: 75b2676429b3a3ff1ea58b1efdb6fbe784e51dbc
---

# Phase 9 Plan 6: Recipient-private live delivery and access transitions Summary

Live voting now delivers each account's authorized projection with separate public and personal cursors. Another participant's Join/Add/Remove leaves observers' payloads and held polls unchanged. Current access checks protect actions and delivery, and real logout waits for authenticated connection retirement before revoking the session.

## Accomplishments

- Added voting projections to connection admission and live polls. The existing bounded polling loop compares only public lifecycle revision and recipient-owned private revision. Private ballots introduce no broker notification or public activity counter. Owner and Viewer polls remain pending across another participant's Join/Add/Remove, then return the unchanged complete response at normal timeout. Public Start reaches a waiting Viewer before timeout.
- Reused strict voting decoding for live delivery, including rejection of extra nested private metadata. Account/board/document/epoch lifetime checks fence delivery. A second authenticated browser context with direct voting GET blocked receives its own Join/Add/Remove through live polling, while Owner and Viewer panel HTML remains identical.
- Verified complete GET bodies/headers for Owner, Viewer and an uninvited Editor, exact repeated action responses, and minimal receipts before and after another participant's actions. Receipt lookup remains account/tab/document/epoch/digest bound.
- Executed Start/Join/Add/Remove across five real commit-barrier faults: write downgrade, revocation, system Viewer, logout and epoch replacement. All deny the pending action without changing durable ballots. Five corresponding held-poll cases deliver only current-authority metadata or a minimal denial. Replacement logins cannot reuse an earlier session's live connection.
- Added recovery-epoch checks to voting and participant reads. A denied mutation clears protected client snapshot/participant data before receipt reconciliation, including when receipt lookup also loses authority. Write downgrade preserves acknowledged ballots and exposes observation controls; existing VotingControls access-scope handling was retained and verified.
- Verified real browser board replacement with a held poll response, account replacement with a held acknowledged action response, and Editor-to-Viewer transition in Chromium, Firefox and WebKit.
- Repaired an actual logout race found by strict browser console checks: live cleanup was fire-and-forget, allowing session revocation before authenticated disconnect completed. Disposal now exposes one completion promise, uses an independent bounded transport, and participates in runtime preservation before logout.

## Task Commits

1. Task 09-06-01: `0b69d72` (recipient projection RED), `99b1992` (private live delivery and authenticated browser tracer).
2. Task 09-06-02: `e2a12f4` (epoch/access RED), `b288294` (awaitable retirement RED), `75b2676` (current access and logout ordering, expanded verified tests).
3. Intermediate checkpoint documentation: `82cdb62`.

The measured six-commit interval includes that checkpoint documentation and excludes this final documentation commit. Actual tokens are realized diff characters divided by four over the recorded base-to-implementation interval. Ten source/test files changed; the earlier checkpoint record also appears in that measured interval. No tracked file deletions occurred.

## Validation

| Command | Final relevant result |
|---|---|
| `npm test -- src/canvas/account/live-source.test.ts src/canvas/account/live-reconnect.test.ts src/canvas/account/voting.test.ts` | 42/42 passed, 748 ms |
| `npm run --silent test:server -- server/boards/voting-access.test.ts server/boards/voting-privacy.test.ts server/boards/voting.test.ts server/boards/voting-concurrency.test.ts server/boards/voting-deletion.test.ts server/boards/voting-receipts.test.ts --maxWorkers=1` | 80/80 passed, 17.40 s; includes all 37 privacy/access cases |
| `npm run test:browser -- tests/voting.spec.ts --project=prod --workers=1 --grep @09-06` | 1/1 authenticated live tracer passed, 27.6 s including startup |
| `npm run test:browser -- tests/voting-access.spec.ts --project=prod --project=prod-webkit --workers=1 --grep 'account replacement' --max-failures=1` | 2/2 actual logout regressions passed after root-cause repair, 35.5 s |
| `npm run test:browser -- tests/voting-access.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --max-failures=1` | Final 9/9 passed, approximately 1.3 min; three distinct journeys per engine, zero skips/retries |
| `npm run typecheck` then `npm run typecheck:server` | Both passed before final production commit |
| `git diff --check`, staged whitespace check and public-content review | Passed before final production commit |

The privacy/access cases are a subset of the 80 server cases; focused account reruns are a subset of the nine-case matrix. Repetitions are not additional distinct coverage. The live tracer preceded the later retirement repair; the final access matrix, 42 client regressions, 80 server regressions and static checks include that repair. A final whitespace-only change removed a trailing blank line from the new browser test.

## TDD Evidence and Retained Failures

- Authenticated connection admission initially lacked its voting projection. The exact failing TAP assertion passed `RED_EVIDENCE_OK` before implementation.
- A stale-epoch voting read initially returned 200 instead of 409. That exact TAP failure passed `RED_EVIDENCE_OK` before the read guards.
- The continuation's live-disposal test initially observed `undefined` instead of a completion promise. Its TAP evidence passed `RED_EVIDENCE_OK` before the retirement repair.
- Initial restricted-sandbox listener denial, an evidence-record creation syntax error, and an implicit test-spy `this` type were fixture/tooling failures; they were not treated as behavioral RED evidence. Their corrections and original outcomes are retained in the execution record.
- Initial browser access coverage passed 6/6. Expansion passed 8/9 and exposed a disconnect 401 during premature cookie replacement. A navigation response-event wait then timed out after two passes, leaving six cases unrun. Two focused attempts were interrupted for identified fixture prerequisites. Existing synthetic-provider cookie reset and the labeled account disclosure were retained in the final real sign-out journey.
- After those fixture corrections, the parent's focused Chromium/WebKit check still failed strict console auditing with actual disconnect 401s. This established the production logout-ordering defect. Its authorized repair passed both focused cases and the complete final matrix without suppressing errors.
- The first client expansion passed 40/42 because two older disposal tests required no signal. They now assert an independent, non-aborted timeout signal while retaining original-connection and exactly-once assertions; final 42/42 passed.
- The prior Plan 09-05 WebKit timer console failure remains documented, with its focused passing rechecks and unestablished cause. This plan claims no timer repair.

[09-06-EXECUTION.md](09-06-EXECUTION.md) (attempt history, checkpoint, authorized continuation and final outcomes) preserves the public-safe evidence. Raw artifacts with host paths remain outside publishable content.

## Deviations from Plan

**[Rule 1 — Bug] Await connection retirement before logout.** Real account-switch verification exposed a session-revocation race. The parent explicitly authorized extending the narrow cleanup integration into `src/canvas/runtime.ts` and `src/canvas/account/live-source.test.ts`. Disposal remains idempotent and bounded; the server authorization boundary is unchanged. Verified by the new disposal regression and actual logout in all three browser engines. Commit: `75b2676`.

**[Rule 3 — Verification fixture] Use the actual account lifecycle and existing synthetic identity reset.** Native account disclosure selection and provider-session handling were aligned with existing account tests. Failed and interrupted attempts remain visible; the final test retains the held old action response and strict console audit. Commit: `75b2676`.

## Remaining Phase Scope

Plan 09-07 must activate End/Cancel against the same access-fault matrix. The access suite declares `lifecycleAccessCases` and `accessFaults`; every currently implemented action ran. End/cancel lifecycle APIs, aggregate results, the full visual matrix, independent phase verification and final human acceptance remain assigned to subsequent plans. VOTE-01 through VOTE-04 remain open at phase level.

No goal-blocking stub or unrun required plan verification remains. No new endpoint, schema or security surface beyond T-09-16 through T-09-18 was introduced. The parent orchestrator retains STATE/ROADMAP/requirements-update ownership for the shared sequential checkout. Earlier approved deferrals remain unchanged.

## Self-Check: PASSED

All ten changed source/test files and the execution record exist. All six interval commits are ancestors of the recorded implementation HEAD. Implementation is committed, final checks passed, and unrelated working-tree changes remain outside the plan commits.
