---
phase: 06-follow-me
plan: "03"
subsystem: collaboration
tags: [follow, topology, sessions, authority, lifecycle]
requires:
  - phase: 06-02
    provides: Ordinary following and native navigation
provides:
  - Canonical connection-scoped FollowRegistry with atomic cycle rejection
  - Exact multi-subscriber connection retirement contract
  - Server-only session binding and fresh outbound authority checks
  - Client parsing, camera validation and disconnected-intent fences
affects: [06-04, 06-05, 06-06, 06-07]
tech-stack:
  added: []
  patterns: [Ephemeral graph registry, exact connection identity, server-only session binding]
key-files:
  created: [server/boards/follow.ts]
  modified:
    - server/boards/presence.ts
    - server/boards/reservations.ts
    - server/boards/follow.test.ts
    - server/boards/collaboration.ts
    - server/boards/collaboration.test.ts
    - src/canvas/account/follow.ts
    - src/canvas/account/presence.ts
    - src/canvas/account/live-source.ts
    - src/canvas/account/live-source.test.ts
key-decisions:
  - Retire all dependent graph edges while retaining their last canonical rectangles.
  - Size-only camera changes update framing without increasing independent-navigation rank.
  - Bind each live connection to its original authenticated session and effective role; retire changed authority before outbound delivery.
requirements-completed: []
actuals:
  tokens: 12628
  tasks: 2
  commits: 7
plan_head_before: 7d2a943113f94efd5b2d4e16977fc26f19106542
plan_head_after: db9873efde0f0cce704add22f56064f8977a3acc
duration: approximately 12min
completed: 2026-10-20
status: complete
---

# Phase 6 Plan 3: Canonical Follow Graph and Authority Lifecycle Summary

**Pinned live connections propagate canonical camera rectangles through an acyclic graph, preserve views on exact retirement, and stop delivering camera state when the original source session or authority changes.**

## Accomplishments

- Extracted camera/edge state into `FollowRegistry`, with `setTarget`, `updateCamera`, `snapshot` and `retireConnection`. Synchronous iterative validation rejects two-node, three-node, concurrent and cross-board cycles before replacing the prior edge.
- Kept monotonic camera and intent fences, exact tab pinning, original root rectangles and independent-navigation ordering. Pointer traffic and size-only resizing cannot increase camera selection rank.
- Added `CollaborationBroker.subscribeDisconnect`. Multiple subscribers receive the exact retired connection once; unsubscribe removes only its listener. Explicit close, timeout sweep, same-tab replacement and abandoned-tab eviction all use this contract. A copied or stale connection cannot retire its replacement.
- Resolved dependent camera rectangles before removing graph edges. Clients recognize server-retired subscriptions, preserve their viewport and use the unavailable-view or target-left copy according to remaining account presence.
- Bound connections to server-only session identifiers and effective roles. Every outbound presence snapshot checks stored-session existence, account identity, expiry and fresh board access/role. Another user's poll retires a stale source even when that source sends no further request.
- Rechecked client scope after JSON parsing and after ephemeral state notification. Validated camera metadata before exposing participant names or applying camera state. Disconnection clears pending follow activation and camera publication; replacement removes scoped names and overlays.

## Task Commits

1. `f0b4a72` — test(06-03): require exact connection retirement subscriptions.
2. `2ac3313` — feat(06-03): stabilize canonical follow chains and exact retirement.
3. `f2c0381` — test(06-03): expose expired source sessions and stale parsing callbacks.
4. `7e4c0c6` — feat(06-03): fence follow delivery by current session and authority.
5. `db9873e` — test(06-03): require fresh connection after roster role changes.

Metadata commits `16683f3` and `fe24c1e` recorded the summary/state and the isolated roadmap progress hunks. The final measured count includes those two commits before this summary refresh.

## Verification

| Check | Result |
|---|---|
| Follow graph and presence server files, serialized | 20/20 passed |
| Authenticated route lifecycle selector | 5 passed; 37 unrelated cases excluded by selector |
| Existing roster role-change regression | 1 passed; 41 unrelated cases excluded by selector |
| Follow controller and live-source client files | 22/22 passed |
| Native production `@06-03-01`, one worker | 1/1 passed; 4.9 seconds test, 46.4 seconds including setup |
| Native production `@06-03-02`, one worker | 1/1 passed; 3.7 seconds test, 36.7 seconds including setup |
| Client and server TypeScript checks | Passed |
| Staged whitespace, privacy and deletion review | Passed; no tracked files deleted |

The first browser case uses three authenticated people, unequal native viewport sizes, a second tab, root movement through the chain and pinned-tab departure. The second uses native target departure and re-entry, checks the exact retained view and requires explicit following again. Session expiry/deletion, changed stored identity, grant revocation and role change are covered by authenticated route tests, including equal durable revisions with changed presence versions. Unit transport tests cover malformed cameras, stale parsing and retained publication-error semantics.

These are bounded Chromium and server/client checks. They do not add other-engine, physical-device, human or production acceptance.

## TDD Gate Compliance

- Task 1 RED: `notifies multiple exact retirement subscribers once and preserves replacements` executed and failed because the subscription API was undefined. The unmodified TAP report and actual exit status were captured in `.gsd/06-03-01-red.json`; the machine classifier returned `RED_EVIDENCE_OK`. Semantic inspection confirmed the failure was the intended retirement-contract assertion. The initial Git metadata write required sandbox escalation; the test commit preceded the implementation commit.
- Task 2 RED: `follow lifecycle retires expiry from another participant poll` executed and failed because an expired source remained in the outgoing roster. `.gsd/06-03-02-red.json` retains the actual TAP report and exit status; the classifier returned `RED_EVIDENCE_OK`. Semantic inspection confirmed that the observer was authorized and the source session was expired before its poll.
- Additional observed RED: the client parsing test called the old scope's authorization-loss callback after JSON parsing switched the scope. The post-parse fence makes the same assertion pass.
- GREEN: all named target behaviors pass in the final focused suites. No separate refactor commit was required.

Raw reports remain ignored local runtime artifacts because test output can include machine-specific paths. Summary evidence uses synthetic identities and relative paths.

## Deviations from Plan

1. **[Rule 2 - Critical] Authenticated integration tests.** Added source-session freshness coverage to `server/boards/collaboration.test.ts` and parsing coverage to `src/canvas/account/live-source.test.ts`, where the real route/session and transport contracts are available. The planned registry-only lifecycle cases cannot prove database session expiry.
2. **[Rule 2 - Critical] Own-edge retirement.** Passed the local connection identity through the existing presence installation so followers detect a server-retired dependent edge even when their immediate target still has a live connection.
3. **[Rule 1 - Bug] Existing roster expectation.** Updated the existing role-change test to require retirement followed by explicit reconnect before asserting the new role. Its old expectation assumed automatic reuse of a connection across authority replacement. The focused case and both static checks passed after this test-only adjustment.

## Boundaries

FOLLOW-01 remains open for presentation, full lifecycle/UI verification and final acceptance. Phase 5 backlogs 999.9–999.12 remain deferred. The deterministic phase assumption probe remains unresolved. Existing unrelated documentation and fixture changes were preserved.

No packages, endpoints, schema changes or new trust-boundary categories were introduced. The plan's T-06-06 and T-06-07 mitigations are implemented. No goal-blocking stubs or skipped test declarations were added.

## Self-Check: PASSED

All ten changed source/test files exist. The five task/test commits and two metadata commits are ancestors of the recorded final code HEAD. The seven-commit count is measured from the persisted plan ledger before this summary refresh.
