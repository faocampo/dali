---
phase: 06-follow-me
plan: "01"
subsystem: testing
tags: [vitest, playwright, follow, presentation]
requires:
  - phase: 05-real-time-collaborative-editing
    provides: Synthetic authenticated fixtures, native shapes and ephemeral presence
provides:
  - Four executable RED contract files
  - Bounded synthetic native-browser fixture and ten discoverable selectors
affects: [06-02, 06-03, 06-04, 06-05, 06-06, 06-07]
tech-stack:
  added: []
  patterns: [Named missing-capability assertions, deferred request barriers, native camera observations]
key-files:
  created:
    - src/canvas/account/follow.test.ts
    - src/canvas/account/presentation.test.ts
    - server/boards/follow.test.ts
    - server/boards/presentation.test.ts
    - tests/follow-me-fixtures.ts
    - tests/follow-me.spec.ts
    - tests/presentation.spec.ts
  modified: []
key-decisions:
  - Keep FOLLOW-01 and native acceptance open; Wave 0 establishes test readiness only.
  - Preserve unexpected module failures as runner failures; label only absent intended modules as missing capabilities.
requirements-completed: []
actuals:
  tokens: 13063
  tasks: 2
  commits: 3
plan_head_before: a6aecad88d1a218ce0bd6c04b795ae01ede401ee
plan_head_after: 190ae96c4b0b3d8fd42a7cf301507716a872e590
duration: approximately 12min
completed: 2026-10-20
status: complete
---

# Phase 6 Plan 1: Wave 0 Follow Me Contracts Summary

**Collected camera/topology/fullscreen contracts produce attributable missing-capability RED results; 37 bounded native scenarios expose all ten subsequent selectors.**

## Accomplishments

- Added camera, gestures, topology, lifecycle, admission, fullscreen, races and authority groups. Real existing presence APIs reject the new camera fields; absent future modules fail inside named tests instead of breaking collection.
- Injected registry clocks and independent fullscreen promise, actual-root, safe-editing and admission barriers. Assertions inspect resulting camera, ownership and mode state.
- Added synthetic OIDC contexts, owned cleanup, strict console/page error checks, native gfx camera reads, durable revision reads and controllable live-request barriers.
- Added native Start/Join/Stop/Leave, Viewer source/consumer, manual input, pinned-tab chain, source loss, permission loss and 24 named E1–E5 state-pair scenarios. Refusal and exit-recovery injection cases carry explicit mocked-fullscreen labels.
- Existing dirty documentation and fixture work was preserved. No packages or production files changed.

## Task Commits

1. `7a1f0f4` — test(06-01): add executable camera and presentation contracts.
2. `e774b65` — test(06-01): distinguish missing capabilities from module failures.
3. `190ae96` — test(06-01): scaffold bounded native follow acceptance scenarios.

## Verification Evidence

| Command | Result | Runner duration |
|---|---|---|
| `npm test -- src/canvas/account/follow.test.ts src/canvas/account/presentation.test.ts` | Exit 1; 2 collected files, 13 named RED tests, zero passing | 232 ms |
| `npm run test:server -- server/boards/follow.test.ts server/boards/presentation.test.ts --maxWorkers=1` | Exit 1; 2 collected files, 16 named RED tests, zero passing | 423 ms |
| `npm exec playwright test -- tests/follow-me.spec.ts tests/presentation.spec.ts --project=prod --list` | Exit 0; 37 tests in 2 files | Inventory only |
| `npm run typecheck` | Exit 0 | Passed |
| `npm run typecheck:server` | Exit 0 | Passed |
| `git diff --check` and staged privacy scan | Passed | Scoped files only |

Earlier RED runs collected the same counts in 220 ms client and 443 ms server. A browser-fixture typecheck caught native center being an `IPoint`; corrected observations to `.x`/`.y`, then both typechecks passed.

### Exact RED names

Client camera/gestures:

- D-01 contains the canonical rectangle at unequal aspect ratio and outer scale
- D-04 stop retains view and fences subsequent camera updates
- suppresses duplicate origins, clamps zoom and fences disposed scope
- D-03 detaches synchronously before the same manual navigation delta
- remote application and resizing retain the chosen source

Client fullscreen/races/authority:

- D-05 requests fullscreen synchronously and requires actual root plus safe editing and server success
- D-09 refused fullscreen never joins or inhibits and requires another deliberate activation
- D-11 cancellation after fullscreen wins over every delayed success
- D-11 cancellation after admission wins over every delayed success
- D-11 cancellation after neither wins over every delayed success
- native exit during admission cancels permanently even if request later resolves
- D-12 logical leave is immediate while browser exit remains pending
- D-14 scope replacement fences late admission and purges protected names

Server camera/topology/lifecycle:

- D-01/D-06 publishes Viewer camera with server-owned origin while filtering cursor decoration
- preserves cursor/selection on camera-only updates and rejects malformed numbers and unknown keys atomically
- D-02 carries the original rectangle through a three-node chain and rejects two/three-node cycles
- pins an exact tab and ignores late intents, duplicate camera sequence and unrelated pointer activity
- serializes simultaneous cycle-closing intents and rejects cross-board targets
- D-13/D-14 disconnect retires pinned source and never re-enrolls on reconnect
- D-13/D-14 expiry retires pinned source and never re-enrolls on reconnect
- D-13/D-14 replacement retires pinned source and never re-enrolls on reconnect
- D-13/D-14 revocation retires pinned source and never re-enrolls on reconnect

Server admission/authority:

- D-06/D-07 admits one writer, denies Viewer and publishes only confirmed presentation
- cancel-before-start tombstones attempts; stale release cannot stop a successor
- provisional admission expires at fifteen seconds and cannot be confirmed afterward
- rejects cross-board Join without changing current owner
- D-13/D-14 downgrade retires the owner at fresh delivery without automatic re-entry
- D-13/D-14 session-expiry retires the owner at fresh delivery without automatic re-entry
- D-13/D-14 disconnect retires the owner at fresh delivery without automatic re-entry

### Browser inventory

| Tag | Cases |
|---|---:|
| @06-02-01 | 1 |
| @06-02-02 | 5 |
| @06-03-01 | 1 |
| @06-03-02 | 1 |
| @06-04-01 | 1 |
| @06-04-02 | 1 |
| @06-05-01 | 2 |
| @06-05-02 | 1 |
| @06-06-01 | 12 |
| @06-06-02 | 12 |

## Deviations from Plan

- [Rule 1 - Bug] Restricted missing-module conversion to the exact intended module. Other dependency/setup exceptions remain visible. Committed separately as `e774b65`.
- [Rule 1 - Bug] Fixed native camera center type during browser fixture static validation before task 2 commit.
- Future controller modules have no existing callable signatures. The test-local viewport/fullscreen dependency contracts make assertions executable and injectable; later implementation plans may bind these adapters to their actual native installation seams while preserving each behavioral assertion. Server authority callback tests represent freshly resolved eligibility; actual session/HTTP validation belongs to later server integration work.
- FOLLOW-01 is deliberately left open because this approved Wave 0 plan establishes RED and discovery readiness. Production behavior, native browser execution, full race permutations and native-device acceptance still require the later plans.

## Evidence Limits

No browser was launched for this plan. The 37 discovered scenarios have no runtime pass claim. Native touch/pinch, browser zoom, supported-browser fullscreen and final acceptance remain the later execution/human gates. Phase 5 backlogs 999.9–999.12 remain deferred. The unclassified FOLLOW-01 probe and descriptor-less prohibitions retain their unresolved verification disposition.

No production stubs were added; missing production capabilities are intentional Wave 0 dependencies on plans 06-02 through 06-05. No test is skipped or marked todo. Unit dynamic-import catches are restricted to absent intended modules and do not convert arbitrary setup failures into RED acceptance.

## Self-Check: PASSED

All seven planned test files exist. All three task commits are ancestors of the recorded final task HEAD. The commit count is measured from the persisted plan ledger; the actual token estimate is realized diff characters divided by four.
