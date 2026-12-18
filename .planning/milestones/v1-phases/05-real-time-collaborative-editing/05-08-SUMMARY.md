---
phase: 05-real-time-collaborative-editing
plan: "08"
status: complete
subsystem: collaboration
tags: [mindmap, reservations, history, durability]
requires:
  - phase: 05-07
    provides: Authorized live editing and access transitions
provides:
  - Atomic native hierarchy operations and subset-only lease narrowing
  - Independent topic editing with deferred reserved layout
  - Native personal history and cold hierarchy/image persistence
requirements-completed: []
affects: [05-09]
tech-stack:
  added: []
  patterns: [atomic structural leases, shared topic measurements, serialized derived layout]
key-files:
  created: [src/canvas/account/mindmap-layout.ts, src/canvas/account/mindmap-layout.test.ts, server/boards/mindmap-concurrency.test.ts, tests/collaboration-mindmap.spec.ts]
  modified: [src/canvas/account/reservations.ts, src/canvas/account/deferred-creation.ts, src/canvas/account/live-source.ts, src/canvas/mindmap.ts, src/canvas/shape-text-editor.ts, server/boards/collaboration.ts, server/boards/reservations.ts]
coverage:
  - id: CONCURRENT-TOPICS
    description: Independent text sessions share measurements while positions remain stable until edits finish.
    verification:
      - kind: e2e
        ref: tests/collaboration-mindmap.spec.ts#text
        status: pass
    human_judgment: false
  - id: ATOMIC-MINDMAP-STRUCTURE
    description: Native hierarchy changes reserve dependent objects and preserve tree validity.
    verification:
      - kind: unit
        ref: server/boards/mindmap-concurrency.test.ts
        status: pass
      - kind: e2e
        ref: tests/collaboration-mindmap.spec.ts#@05-08-01
        status: pass
    human_judgment: false
  - id: MINDMAP-HISTORY-AND-REOPEN
    description: Personal Undo preserves later remote text; hierarchy and PNG survive a real service restart and fresh identities.
    verification:
      - kind: e2e
        ref: tests/collaboration-mindmap.spec.ts#@05-08-02
        status: pass
    human_judgment: false
completed: 2026-10-14
---

# Plan 05-08: Concurrent mind-map integrity

Native mind-map text, structural operations, personal history and durable reopening now have passing three-engine evidence. Shared requirement closure and Phase 5 acceptance remain with Plan 05-09.

## Commits

- `341caba` — task 01: hierarchy validation, reservation footprints and deferred layout tracer.
- `101bb77` — task 02: structural commands, lease narrowing, native replay, shared geometry, history/layout serialization and cold persistence verification.

## Implementation

Structural operations reserve the full affected map footprint atomically. Independent topic text retains a topic-only lease; acknowledged creation narrows its existing structural lease without permitting expansion or foreign token use. Background layout admission returns a busy result without granting a lease. Layout waits until text sessions finish and uses an untracked derived origin while persisting normally.

Admitted native drag replay retains host ownership through release, including pointer release over an external overlay. Live text measurements remain shared instead of using the native whole-tree local stash. Local boards retain native stashing. Map creation and its root form one valid transaction. Keyboard, inspector, collapse and paste operations preserve their captured target through asynchronous admission.

Explicit commands wait for an already-running local layout to release before taking a fresh lease. A deterministic native Undo test holds background admission and proved that the previous implementation dropped Undo. Remote conflict denials still settle once and are never queued for automatic replay.

## Verification

Verified implementation and tests: `101bb77`. Both TypeScript checks and staged whitespace checks pass.

| Gate | Result |
|---|---|
| Complete client suite | 308/308 |
| Complete serialized server suite | 437/437 |
| Combined Chromium | 30/30 |
| Combined Firefox | 30/30 |
| Combined WebKit | 30/30 |
| Browser skips/retries | 0/0 |

Final browser command: `npm exec playwright test -- tests/collaboration-mindmap.spec.ts tests/mindmap-edit-format.spec.ts tests/mindmap-keyboard.spec.ts tests/mindmap-workflow.spec.ts --project=prod --project=prod-firefox --project=prod-webkit`. Runtime: 7.9 minutes. This includes 42 collaboration cases and 48 existing local regressions. The runner used pinned browser builds, isolated fixture ports and process-scoped sleep inhibition.

The cold test stops the real service process, restarts it against retained SQLite, opens fresh authenticated contexts, and compares hierarchy plus image bytes. Firefox/WebKit branch-paste tests use captured clipboard payload delivery; this does not establish native OS clipboard behavior. Native 200% zoom remains separately user-accepted.

## Deviations and retained failures

- [Node Repair - DECOMPOSE] Task 02 was split into structural commands/conflicts, history/copy, and cold/cross-engine persistence. Supporting toolbar, keyboard, live-source and text-editor files were required beyond the original list.
- User approved D-07a: automatic arrangement waits until active topic edits finish. Structural ownership remains atomic.
- Earlier runs exposed host-target replay, local geometry stashing and layout/Undo races. The final repairs retain native operations and server authorization.
- A renewed combined gate passed 89/90 with a Chromium wait for a background-layout release timing out. Diagnostic runs were 7/8, 8/8 and 24/24; the failed trace had no editor background request. The completed-edit test now explicitly waits for the longer text's shared dimensions before ending editing and observing layout. The final 90-case run passes with that prerequisite.
- Missing cached WebKit binaries prevented six initial launches; pinned browser caches were restored. The historical WebKit board-list navigation console error did not reproduce in the current completed gates. Strict error capture remains enabled; this is no claim that unrelated backlog 999.7 is fixed.

See [05-08-EXECUTION.md](05-08-EXECUTION.md) (chronological red/green evidence and earlier checkpoints). No failed result was converted to a pass. No dependencies were added.

## Remaining acceptance

Plan 05-09 still must establish 20 distinct simultaneous authenticated participants, a twenty-first admission, the complete collaboration UI matrix and full regression, followed by explicit human acceptance. COL-01, CAN-03, MIND-05 and whole-phase closure are therefore not automatically marked complete here. Existing provider, assistive-technology, independent-storage and WebKit backlog dispositions remain unchanged.

## Self-Check: PASSED

Both task commits and declared new suites exist. All final selected gates passed. Public evidence uses synthetic identities and aggregate measurements. Unrelated documentation edits remain outside these commits.
