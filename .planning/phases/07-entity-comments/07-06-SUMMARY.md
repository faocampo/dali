---
phase: 07-entity-comments
plan: "06"
status: complete
subsystem: comments
tags: [native-anchors, contextual-entry, markers, authorization]
requires:
  - phase: 07-05
    provides: Independent authorized comment delivery and scoped reading state
provides:
  - Exact selectable native anchor validation and lifecycle identity
  - Authorized contextual toolbar, context-menu and keyboard comment entry
  - Native open-thread markers and account-local visibility preference
affects: [07-07, 07-08, 07-10]
tech-stack:
  added: []
  patterns: [selectable-only anchor validation, lease-free comment navigation, scoped marker metadata]
key-files:
  created: [src/canvas/comments/anchors.ts, src/canvas/comments/anchors.test.ts, src/canvas/comments/CommentMarkers.tsx]
  modified: [server/boards/comments.ts, server/boards/comments.test.ts, src/canvas/BlockSuiteCanvas.tsx, src/canvas/ObjectContextMenu.tsx, src/canvas/SelectionInspector.tsx, src/canvas/object-actions-toolbar.ts, src/canvas/comments/CommentsPanel.tsx, src/canvas/account/mutation-guard.ts, src/canvas/account/mutation-guard.test.ts, src/canvas/account/reservations.ts, src/header/ViewMenu.tsx, tests/comments.spec.ts, tests/comments-recovery.spec.ts]
key-decisions:
  - Validate selectable comment anchors independently from native canvas mutation admission.
  - Treat opening comments as read navigation; preserve independent authorization and leases for mutations.
  - Discover markers through an authorized paged metadata index and retain current native identity and visibility.
requirements-completed: []
requirements-addressed: [COMMENT-01]
actuals:
  tokens: 21750
  tasks: 3
  commits: 9
plan_head_before: 69eca57a9817976cabcd21f6a9e5b6cf6d1c3a01
plan_head_after: f93c3d369acef94661b3c8c98f79e87715f2658d
duration: "40 minutes"
completed: 2026-10-24
coverage:
  - id: native-anchor-identity
    description: Selectable primitives and blocks retain exact identities; internal records reject and hidden history survives lifecycle changes.
    requirement: COMMENT-01
    verification:
      - {kind: unit, ref: "src/canvas/comments/anchors.test.ts#@07-06-01", status: pass}
      - {kind: integration, ref: "server/boards/comments.test.ts", status: pass}
    human_judgment: false
  - id: contextual-entry
    description: Native toolbar and keyboard entry target exact entities; Viewer menus expose readable comments and no object mutation actions.
    requirement: COMMENT-01
    verification:
      - {kind: e2e, ref: "tests/comments.spec.ts#@07-06-02", status: pass}
    human_judgment: false
  - id: marker-lifecycle
    description: One open-thread marker follows native geometry, grouping and collapse, with account-local visibility and selected overlap precedence.
    requirement: COMMENT-01
    verification:
      - {kind: e2e, ref: "tests/comments.spec.ts#@07-06-03", status: pass}
    human_judgment: false
---

# Phase 7 Plan 6: Native anchors, contextual entry and markers Summary

Selectable native entities retain independent conversations; authorized contextual controls and accessible open-thread markers open the exact entity through movement, grouping, collapse and viewport changes.

## Accomplishments

- Shared anchor resolution supports shapes, native text, drawing, connectors, groups, mind maps/topics, images, text blocks, sticky notes, frames and selectable linked/synced documents. Infrastructure and internal records reject. Native block titles use their authentic `props.title` representation; primitive labels retain full text.
- Server reads validate selectable identity against the authorized document. An isolated document copy normalizes linked-document dependency traversal for comment reservations without changing canvas write admission. Removed entities retain their hidden thread and undo restores the original identity.
- Contextual toolbar and context menu share a current-scope open callback. Stale selection invalidates captured menus. Viewers get readable context-menu and keyboard entry with no canvas mutation controls. Shift+F10 remains read navigation while mutation shortcuts stay blocked. Comment opening needs no mutation lease; sending still uses the comment controller's authorized lease path.
- Markers render one speech-bubble button per visible open thread, with 20-pixel artwork, a 44-pixel target, full accessible object label and count one irrespective of replies. Native model, selection, viewport, resize and scroll subscriptions update geometry. Selected entities win overlapping hit targets; other overlay areas pass pointer gestures through.
- Authorized paged metadata discovers threads beyond the bounded live snapshot. Current scope fences asynchronous results and overlays. Removed, resolved, offscreen and collapsed-descendant markers hide. View-menu preference is keyed by current account and persists locally, with a session fallback if storage is unavailable.

## Task Commits

| Commit | Evidence/change |
|---|---|
| `c17062a` | Task 1 RED: selectable anchors beyond mutation admission |
| `2c73d27` | Task 1 GREEN: identity validation, dependency closure and bounded metadata index |
| `08c1083` | Task 2 RED: contextual entry |
| `1fbd1a4` | Focused RED: Viewer keyboard navigation with mutation prohibitions |
| `ce2ed7c` | Preserved task 2 blocker and continuation evidence |
| `a15bfa6` | Task 2 GREEN after bounded node repair |
| `10d76de` | Task 3 RED: native markers and scoped preference |
| `7995d62` | Authentic native block-title regression |
| `f93c3d3` | Task 3 GREEN: marker lifecycle and full native regression |

The measured interval contains nine commits, including the intermediate checkpoint. Realized diff is 86,998 characters, rounded up after division by four for the estimate-compatible token measure. Completion documentation follows this measured interval.

## Validation Results

| Gate | Result |
|---|---|
| Task 1 anchor tests | 15/15 passed |
| Task 1 service tests | 19/19 passed in 8.17 seconds; retained evidence, server source unchanged afterward |
| Task 2 original native gate after repair | 2/2 passed in 51.6 seconds; contextual case 4.4 seconds, native kind matrix 7.0 seconds |
| Task 3 focused native gate | 2/2 passed in 52.8 seconds; geometry/preference case 7.0 seconds, lifecycle case 5.9 seconds |
| Final client anchors/controller/mutation-guard regression | 44/44 passed in 414 milliseconds |
| Final comments and recovery Chromium regression | 11/11 passed in 1.9 minutes: nine comment cases and two recovery cases |
| Both TypeScript checks and diff whitespace check | Passed before task commits |

The final native run covers prior durable movement/reopen/restart, uncertain response and newer drafts, storage failure/reconnect, author edits/deletion, resolve/reopen and partial pagination, live reading anchors, and delayed revoked reads, alongside the new native kinds and markers. All collected cases passed with zero skips. Existing build chunk/dynamic-import and runtime environment warnings remain; no warning-free or cross-browser/assistive-technology acceptance is implied. Raw machine-specific reports remain ignored under `.gsd/07-06-*`.

## TDD Evidence

- Task 1's linked-document read returned 404 instead of 200; existing service cases passed. JUnit classified RED_EVIDENCE_OK before implementation.
- Task 2's corrected native baseline collected one real case and failed on the absent contextual comment action; JUnit classified RED_EVIDENCE_OK. A later focused shortcut RED had one failure and ten passes, then all eleven passed after the navigation exception.
- Task 3's native baseline failed on the absent marker after successful authenticated setup and comment operations; JUnit classified RED_EVIDENCE_OK. Authentic nested block-title fixtures subsequently exposed six label failures with nine passes; the final anchor suite passes all fifteen.

## Deviations from Plan

### Approved bounded dependencies

The eleven-file manifest expanded to sixteen source/test files while retaining three sequential tasks. The orchestrator approved the shared CommentsPanel request interface; recovery-test locator scoping for multiple legitimate comment entries; the read-only input guard and focused regression; and the reservation-handler navigation exception. Each is required by the approved behavior. No package, schema, infrastructure or product-decision change was introduced.

### Auto-fixed issues and node repair

- [Rule 3 - Blocking] Initial native RED setup failed before collection (empty JUnit, then webServer exit 2). Independent typechecking found a missing bounds type guard in the new test. Corrected before the genuine RED run; zero-case attempts provide no acceptance evidence.
- [Rule 1 - Bug] Viewer keyboard reopening required reader-local identity/focus lifecycle and the document-capture Shift+F10 exception. Write shortcuts remain covered by the focused regression.
- [Node Repair - DECOMPOSE] Task 2 reached the executor correction limit and was recorded as incomplete. The separate workflow-authorized repair decomposed it in memory into native fixture validity, contextual opening and the original final gate; all substeps passed. PLAN.md remained unchanged and no required assertions were pruned.
- Repair 1 replaced an invalid frame string title with the schema's native Text default. The frame title widget consumes `props.title.yText.observe`; this removed both runtime errors. Native group strings remain valid because their model converts them to Y.Text.
- Repair 2 diagnosed linked-document toolbar clicks intercepted by canvas mutation reservation admission. Comment opening now follows the existing read-navigation exception. The matrix explicitly confirms no mutation lease is requested when opening; the original task gate passes for every seeded native kind.
- [Rule 1 - Bug] Final label review replaced flattened block-title test fixtures with authentic nested properties and updated the anchor reader. Full labels are retained in panel title/accessibility text and marker names.

Original failures and the intermediate checkpoint remain in the execution record. The task 2 blocker is resolved by the final passing gates.

## Threat Dispositions

| Threat | Evidence |
|---|---|
| T-07-14 | Selectable-only identity tests, rejected infrastructure, retained hidden identity and both reservation arrival orders |
| T-07-15 | Viewer native menu contains only readable entry; composer is absent; shortcut mutation prohibitions pass |
| T-07-16 | Current-scope checks on reads/results/overlays, per-page authorization and revocation service tests, account-keyed preference isolation |
| T-07-SC | Installed dependencies reused; no package changes |

## Threat Flags

| Flag | File | Description |
|---|---|---|
| threat_flag: network-endpoint | server/boards/comments.ts | New bounded thread metadata index rechecks current board access on every page; pagination and revoked-page reads are tested. |

## Known Stubs

None blocking this plan. Empty marker/index state represents loading, unavailable metadata or no visible open thread, with contextual access remaining available.

## Next Plan and Acceptance Boundary

Continue approved Plan 07-07. COMMENT-01 stays open until final phase verification and human review. Phase 5 deferrals 999.9–999.12 and Phase 6 native follow-up 999.13 remain unchanged. This plan records scoped automated evidence only.

## Self-Check: PASSED

All three created source/test artifacts and this summary exist. All nine recorded commits are ancestors of the current HEAD. The measured ledger interval matches nine commits and ends at the verified task 3 implementation. No tracked files were deleted by the task commits.
