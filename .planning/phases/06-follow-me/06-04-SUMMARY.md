---
phase: 06-follow-me
plan: "04"
subsystem: collaboration
tags: [presentation, fullscreen, authority, native-editing]
requires:
  - phase: 06-03
    provides: Exact connection retirement and fresh session authority
provides:
  - Fenced ephemeral presenter election and explicit enrollment
  - Real user-activated canvas fullscreen with reachable exit controls
  - Safe native editor completion and composed mutation inhibition
affects: [06-05, 06-06, 06-07]
tech-stack:
  added: []
  patterns: [Attempt tombstones, Scoped inhibitor tokens, Fullscreen admission controller]
key-files:
  created:
    - server/boards/presentation.ts
    - src/canvas/account/presentation.ts
    - src/header/PresentationControls.tsx
  modified:
    - server/boards/collaboration.ts
    - server/boards/collaboration.test.ts
    - server/boards/presentation.test.ts
    - src/canvas/account/live-source.ts
    - src/canvas/account/presentation.test.ts
    - src/canvas/account/mutation-guard.ts
    - src/canvas/account/mutation-guard.test.ts
    - src/canvas/account/reservations.ts
    - src/canvas/BlockSuiteCanvas.tsx
    - src/header/Participants.tsx
    - src/header/participants.css
key-decisions:
  - Render presentation controls directly inside the mounted fullscreen root.
  - Keep invitation layout inside the existing reserved status area to preserve independent camera dimensions.
requirements-completed: []
actuals:
  tokens: 13561
  tasks: 2
  commits: 4
plan_head_before: d7f6206b0cf5963b47f968209ab54d443ade4ca2
plan_head_after: 25cf4182c7e7e4fc54b5990c58ea0ff6de45d41a
duration: approximately 12min
completed: 2026-10-20
status: complete
---

# Phase 6 Plan 4: Start and Join Presentation Summary

**One freshly authorized writer owns an explicitly joined presentation; real canvas fullscreen retains reachable Stop/Leave controls while completed native edits remain saved and local mutations are inhibited.**

## Accomplishments

- Added a synchronous ephemeral registry with random presentation IDs, 15-second provisional expiry, idempotent Start, exact confirmation/release fences and cancellation tombstones bounded to 64 attempts per connection. Confirmed presentations alone reach invitations.
- Added all six authenticated live presentation actions, exact bounded request fields, same-board/account/session connection checks and fresh Owner/Editor eligibility. Snapshot delivery revalidates the source session/role and uses the completed broker disconnect subscription for immediate retirement. Presentation versions participate in the existing poll wake hash independently of durable revisions.
- Added matching client transport methods and validated presentation snapshots with post-parse runtime/connection checks.
- Added a scoped controller that requests fullscreen during the initiating click, completes native editing, inhibits local mutation, obtains server admission and confirms ownership before declaring active mode. Start/Join prevent duplicate entry and expose cancellation; exit, cancellation and late responses retain attempt fences.
- Mounted compact presentation controls directly inside the canvas root, including pending cancellation, Stop/Leave and fullscreen exit recovery. The header exposes writer Start, explicit Join and Viewer role explanation.
- Exposed the reservation lifecycle's safe editing completion. Native selection completion, captured work, pending release and synchronization finish before inhibition. Scoped inhibitor tokens protect guarded mutations even if another lifecycle updates the native readonly flag; releasing a token rechecks current authority. Authorized remote hydration remains functional.
- Successful enrollment replaces the actor's prior ordinary follow. A failed pending enrollment retains ordinary following; joined manual navigation leaves first. Presenter navigation remains available.

## Task Commits

1. `21412b6` — test(06-04): specify presentation admission and authenticated lifecycle.
2. `5c8ea5d` — feat(06-04): admit fenced presentations with fresh authority.
3. `3e9e649` — test(06-04): cover duplicate entry and scoped presentation inhibition.
4. `25cf418` — feat(06-04): enter opt-in fullscreen with safe editor suspension.

The measured four-commit interval ends at the final implementation commit; subsequent metadata commits are outside that interval.

## Verification

| Check | Result |
|---|---|
| Presentation registry, serialized | 8/8 passed |
| Authenticated presentation admission/lifecycle selector | 3 passed; 42 unrelated cases excluded by selector |
| Presentation, mutation guard, personal history and live-source client files | 41/41 passed |
| Native production Chromium `@06-04-01` and `@06-04-02`, one worker | 2/2 passed, 56.6 seconds including build/setup |
| Client and server TypeScript checks | Passed |
| Whitespace/privacy/deletion review | Passed; no tracked files deleted |

The native tests use actual browser fullscreen. They cover Owner Start, disabled competing writer Start, opt-in Viewer Join, unchanged independent viewer camera/focus, camera following, explicit Leave/Stop, visible fullscreen controls, hidden drawing controls, blocked Delete and native shape text retained through save and another user's reload. They do not replace physical-browser human acceptance or cross-engine verification.

Injected fullscreen unit tests separately cover request ordering, duplicate Start, refusal, cancellation at multiple completion orders, native-exit notification, immediate logical leave with pending browser exit and scope replacement. The mutation guard test proves that remote Yjs hydration still applies while local writes remain inhibited, including after readonly is changed externally and after authority is lost.

### Preserved failed evidence

The first native run passed the active-text case and failed Start/Join before enrollment: the inline invitation changed an independent viewer's visible height from 679 to 665 while center and zoom stayed unchanged. Moving the invitation into the reserved status strip preserved the full camera object; both original tests passed on the second run. No test assertion was weakened. The first static run also found controller return-type inference and narrowing errors; explicit controller typing resolved them before the final static gate.

## TDD Gate Compliance

- Task 1 RED ran the existing planned admission scaffold before implementation. Its explicit missing-registry assertion failed; unchanged TAP output and actual exit status are recorded in ignored `.gsd/06-04-01-red.json`. The classifier returned `RED_EVIDENCE_OK`. Semantic inspection confirmed execution of the planned capability assertion.
- Task 2 RED ran the existing planned fullscreen scaffold before implementation. Its explicit missing-controller assertion failed; unchanged TAP output and actual exit status are recorded in ignored `.gsd/06-04-02-red.json`. The classifier returned `RED_EVIDENCE_OK`.
- Supplemental route, duplicate-entry and inhibitor tests were added during implementation and committed separately from the source changes. Their individual RED states were not separately captured.
- Final GREEN is the focused server/client, native-browser and static evidence above.

## Deviations from Plan

1. **[Rule 2 — Critical] Authenticated route coverage:** expanded the existing collaboration route test file to verify all six actions, invalid fields, retry, cancellation, expiry and idle source authority loss using real authenticated HTTP requests.
2. **[Rule 2 — Critical] Reachable root controls:** added a small shared React control component and stylesheet rules; controls mount directly within the fullscreen root rather than through a portal. The same controls consume scoped state in the header.
3. **[Rule 1 — Bug] Invitation layout:** corrected the new invitation's layout after the native independent-camera assertion exposed a viewport-size change.

## Boundaries

FOLLOW-01 remains open for plans 06-05 through 06-07, lifecycle hardening, UI verification and explicit human acceptance. Phase 5 backlogs 999.9–999.12 remain deferred. The existing unrelated documentation, roadmap overview and fixture changes were preserved.

No dependencies, durable schemas or deployment configuration changed. The six new endpoints and local mutation boundary are covered by the plan's threat register. No additional threat surface or goal-blocking stub was introduced. No skipped-test declaration was added.

## Self-Check: PASSED

All fourteen source/test files exist. All four listed commits are ancestors of the recorded implementation HEAD. The measured commit count and diff-character estimate use the persisted per-plan base ledger.
