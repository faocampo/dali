---
phase: 06-follow-me
plan: "02"
subsystem: collaboration
tags: [presence, camera, native-navigation, follow]
requires:
  - phase: 06-01
    provides: Executable camera and gesture contracts plus authenticated native fixtures
provides:
  - Authorized camera sessions and monotonic cycle-safe follow intents
  - Pinned avatar following with native contain-rectangle camera application
  - Immediate detach through native gestures, controls and canvas keyboard navigation
affects: [06-03, 06-04, 06-05, 06-06, 06-07]
tech-stack:
  added: []
  patterns: [Canonical model rectangles, native event provenance, scoped ephemeral controller]
key-files:
  created: [src/canvas/account/follow.ts]
  modified:
    - server/boards/presence.ts
    - server/boards/follow.test.ts
    - src/canvas/account/live-source.ts
    - src/canvas/account/presence.ts
    - src/header/Participants.tsx
    - src/header/participants.css
    - src/canvas/ViewportControls.tsx
    - src/canvas/BlockSuiteCanvas.tsx
    - src/canvas/blocksuite-editor.ts
    - tests/follow-me-fixtures.ts
    - tests/follow-me.spec.ts
key-decisions:
  - Expose every authorized live connection with a nullable camera so an uninitialized target can show pending status.
  - Reserve ordinary-follow status space to preserve the native viewport when Stop removes its controls.
  - Install native dispatcher observers after native handlers because this pinned dispatcher prepends newly added handlers.
requirements-completed: []
actuals:
  tokens: 13112
  tasks: 2
  commits: 2
plan_head_before: a3b2d89e88699939dba356c00feebd1bdee7237e
plan_head_after: e8231b42172760294b9ed79eb17d1ed0c508519c
duration: approximately 15min
completed: 2026-10-20
status: complete
---

# Phase 6 Plan 2: Ordinary Follow and Native Navigation Summary

**Authenticated avatar following carries Viewer cameras through ephemeral presence, contains the source rectangle across different viewport sizes, and detaches before native navigation without document writes.**

## Accomplishments

- Added exact-key camera/follow validation, bounded finite coordinates and dimensions, native zoom limits, safe monotonic sequences, server-derived camera origin, same-board readable target checks and cycle rejection. Camera-only publication preserves cursor/selection, and Viewer cursor decoration remains filtered.
- Exposed all authorized live tabs as camera sessions, including pending cameras. Follow chooses independent-navigation rank with a stable connection-ID tie-break and pins the result.
- Added the rejecting `BoardLiveSource.updateFollowPresence` API. Existing presence snapshots already deliver before the durable-revision early return; this path now carries cameras without document mutations.
- Added scoped follow installation, subscriptions, pending/active/unavailable state, nonanimated rectangle containment, resize reapplication, 100 ms coalescing, single-flight camera publication and duplicate/derived publication suppression.
- Split remote avatar actions from People disclosure. Roster activation, Viewer source/consumer, Stop focus restoration and current-view preservation work through the production browser path.
- Added `beforeManualCanvasNavigation` and the future `onPresentationManualNavigation` hook. Native wheel, pan, pinch and Pan-tool drag dispatch detach before movement. Canvas keyboard zoom/fit and all explicit viewport controls invoke the same hook.

## Task Commits

1. `993a026` — feat(06-02): follow authorized participant cameras from avatars.
2. `e8231b4` — feat(06-02): detach following before native canvas navigation.

## Verification Evidence

| Check | Result |
|---|---|
| `npm test -- src/canvas/account/follow.test.ts -t camera` | 3 passed; 2 gesture cases excluded by selector |
| `npm test -- src/canvas/account/follow.test.ts -t gestures` | 2 passed; 3 camera cases excluded by selector |
| `npm test -- src/canvas/account/follow.test.ts` | 5/5 passed |
| `npm run test:server -- server/boards/follow.test.ts server/boards/presence.test.ts --maxWorkers=1` | 18/18 passed |
| Production `@06-02-01` tracer | Passed; repeated feedback gate also passed before navigation expansion |
| Production `@06-02-01\|@06-02-02`, one worker | Final 12/12 passed, no skipped cases, approximately 1.1 minutes |
| Both TypeScript checks | Passed after final source changes |
| Diff whitespace and staged privacy review | Passed; unrelated dirty files excluded |

The final native matrix covers Viewer source and consumer, asymmetric window containment, Stop retention/focus, wheel, Hand, Space-drag, middle-drag, zoom preset, fit control, keyboard reset, native keyboard fit, automated two-finger pan/pinch, outer CSS scale, resizing and People-panel scrolling. Each navigation case checks changed native camera, later source-camera fencing and unchanged durable revision.

Touch evidence uses Chromium CDP input dispatch through the real native editor. Physical touch-device acceptance, browser-owned page-zoom acceptance and other-engine touch injection remain later acceptance work. The added CDP cases require a portable input adapter before running the same selectors on Firefox/WebKit. No mock fullscreen or presentation implementation was added.

## RED / GREEN Evidence

- Initial camera run collected three named failures on `MISSING CAPABILITY: scoped follow controller`; the server worker observed nine named follow failures on rejected new presence fields. Existing Wave 0 tests were already committed. Final focused contracts pass.
- The native wheel RED test failed because Stop following remained present after wheel input. After native dispatch hooks, the same test passes alongside nine other navigation gestures/commands.
- The initial tracer found a real status-layout resize after Stop. Reserving status-strip space fixed it.
- A later tracer failure showed the fixture assuming visible avatars at a responsive width where the approved interaction uses People. The helper now opens the roster as needed.
- First expanded navigation run: 8 passed, 3 failed. Hand activation moved the pointer to the toolbar before drag; two final-camera checks sampled native smoothZoom mid-animation. Corrected canvas pointer placement and assertions for the exact requested final zoom. Final matrix: 12 passed.
- A machine-parsed `tdd-red-evidence` artifact was not recorded for this execution. The observed RED assertions above were inspected directly; no classifier success is claimed.

## Deviations from Plan

1. **[Rule 1 - Bug] Reserve status layout.** Added scoped participant CSS so removing Stop does not resize the native camera. Found by the real tracer; fixed in `993a026`.
2. **[Rule 3 - Blocking] Bind responsive/native fixtures.** Updated the shared Follow helper to use the narrow-layout roster, located the Viewer session by connection rather than array position, and corrected native drag/animation observations. Assertions retain the original behavior obligations.
3. **[Rule 2 - Critical] Explicit pending sessions.** Every authorized live connection appears even before its first camera, permitting the required pending target state.

## Boundaries and Follow-up

FOLLOW-01 remains open: this plan delivers the ordinary-follow tracer and navigation slice. Plan 06-03 still owns graph extraction, broker retirement notifications, stored-session freshness and additional client snapshot/lifecycle hardening. Later plans own presentation and final responsive/accessibility/device acceptance.

The deterministic FOLLOW-01 assumption probe remains **unclassified / unresolved / verification=null**; these implementation tests do not silently resolve that probe.

Phase 5 backlogs 999.9–999.12 remain deferred. Existing documentation and fixture changes outside this plan were preserved. No package installs, schema changes, new endpoints or tracked-file deletions occurred.

## Known Stubs

None preventing this plan's ordinary-follow goal. The presentation-navigation registration hook is intentionally consumed by plan 06-04.

## Self-Check: PASSED

All twelve changed source/test files exist. Both task commits are ancestors of HEAD. Commit count is measured from the persisted plan ledger before the documentation commit.
