---
phase: 05-real-time-collaborative-editing
plan: "06"
status: complete
subsystem: collaboration
tags: [recovery, forks, authorization, images]
requires:
  - phase: 05-05
    provides: Isolated local candidates and fresh recovery comparison
provides:
  - Private durable whole-canvas forks with actor-scoped receipts
  - Explicit download and latest-version choices with atomic candidate resolution
  - Navigation fencing and exact owned journal cleanup
requirements-completed: []
affects: [05-07, 05-09]
tech-stack:
  added: []
  patterns: [immutable local fork, exact acknowledgment coverage, mounted latest handoff]
key-files:
  created: [server/boards/recovery-forks.ts, tests/collaboration-fork.spec.ts]
  modified: [src/canvas/runtime.ts, src/canvas/account/outbox.ts, src/canvas/RecoveryVersionDialog.tsx]
coverage:
  - id: PRIVATE-RECOVERY
    description: Whole local canvas and images become a private owned copy without changing shared content.
    verification:
      - kind: e2e
        ref: tests/collaboration-fork.spec.ts#@05-06-01
        status: pass
    human_judgment: false
  - id: LATEST-RECOVERY
    description: Download offer, latest loading, failures and cancellation preserve exact local candidates.
    verification:
      - kind: e2e
        ref: tests/collaboration-fork.spec.ts#@05-06-02
        status: pass
    human_judgment: false
  - id: NATIVE-ZOOM
    description: Native 200% browser zoom acceptance.
    verification:
      - kind: manual_procedural
        ref: User acceptance on 2026-10-08
        status: pass
    human_judgment: true
    rationale: User explicitly validated native zoom when authorizing this closeout.
---

# Plan 05-06: Private recovery copy and latest-version flow

Whole local canvases can be preserved as private owned copies or replaced locally by explicitly loading the latest shared version after a download offer.

## Implementation and validation

Forks preserve native maps, groups, connectors and original/edited image pixels while remapping internal identities. Current source authority is checked throughout staging and commit. Actor-scoped immutable receipts recover lost responses and reloads without duplicate copies. Original shared bytes and grants remain unchanged.

Latest hydration retains the selected local candidate until a fresh editor mounts successfully; cancellation, quota/network errors, permission changes and stale callbacks preserve work. Only exact selected/owned records are resolved. Commit `a28f292` prevents already-confirmed native submissions from generating phantom pending rows while retaining newer edits.

- Chromium **20/20** and fresh Firefox/WebKit **40/40**, zero skips/retries or unexpected errors.
- Complete client suite **304/304**; focused journal **32/32**; targeted server fork/action suites **21/21**.
- Client and server TypeScript checks passed.
- User validated native 200% zoom on 2026-10-08. Automated 320-pixel reflow and keyboard focus also passed.

The earlier 53/60 combined run and browser-cache setup failure remain recorded in [05-06-EXECUTION.md](05-06-EXECUTION.md) (full failure and correction history). Host sleep overlapped the prolonged timeouts; the fresh awake rerun passed without assertion or timeout changes.

## Boundaries and next step

COL-03 remains shared with the remaining access-transition and whole-phase acceptance plans. Phase 5 remains open. Proceed to 05-07 as explicitly authorized on 2026-10-08; preserve existing backlog deferrals.
