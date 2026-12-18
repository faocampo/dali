---
phase: 05-real-time-collaborative-editing
plan: "07"
status: complete
subsystem: collaboration
tags: [authorization, revocation, recovery, viewer]
requires:
  - phase: 05-06
    provides: Private fork and latest-version recovery choices
provides:
  - Fresh effective-role handoff to the authorized Viewer canvas
  - Revocation teardown with preserved local work and explicit access checks
  - Restored-write consent and live invalidation of open recovery choices
requirements-completed: []
affects: [05-08, 05-09]
tech-stack:
  added: []
  patterns: [role-bearing live polls, isolated recovery authorization checks, typed denial propagation]
key-files:
  created: [tests/collaboration-access.spec.ts, server/boards/collaboration-access.test.ts]
  modified: [src/App.tsx, src/canvas/runtime.ts, src/canvas/account/recovery.ts, src/canvas/account/board-workspace.ts, src/canvas/account/live-source.ts, src/canvas/account/doc-source.ts, server/boards/collaboration.ts]
coverage:
  - id: LIVE-ACCESS-TRANSITIONS
    description: Downgrade preserves gesture and image work while Viewer receives authoritative updates.
    verification:
      - kind: e2e
        ref: tests/collaboration-access.spec.ts#@05-07-01
        status: pass
    human_judgment: false
  - id: REVOKED-RECOVERY
    description: Revocation hides content; restoration requires consent and renewed downgrade closes the choice.
    verification:
      - kind: e2e
        ref: tests/collaboration-access.spec.ts#@05-07-02
        status: pass
    human_judgment: false
  - id: ACCESS-COMMIT-BOUNDARIES
    description: Grant commit and rollback, held delivery, write admission, expiry and sign-out enforce current authority.
    verification:
      - kind: unit
        ref: server/boards/collaboration-access.test.ts
        status: pass
    human_judgment: false
---

# Plan 05-07: Active access transitions

Active participants now move to a fresh authorized Viewer canvas after downgrade while pending local gesture and image records remain preserved. Full revocation hides the canvas and recovery dialogs, focuses the access-removal heading, and offers Back to boards and Check access. Restored writers explicitly choose restoration for an unchanged board or fork/latest for a divergent board.

## Commits

- `22cbd41` — leading tracer: effective-role delivery and preserved Viewer handoff.
- `44a713a` — revocation screen, explicit access recovery, isolated-choice authorization checks and integrated regressions.

## Implementation

- Live polls include the effective role after transactional authorization. Grant rollback cannot expose an uncommitted role. Existing server reservation release and presence filtering remain in use.
- Runtime authorization loss freezes capture and fences obsolete callbacks. Fresh role checks also handle a denied write arriving before the live role response.
- Recovery choices have a serial authorization check because isolated candidates intentionally lack document subscriptions. A second downgrade closes the dialog and loads the authorized Viewer canvas. Every recovery action retains its own authorization check.
- The recovery coordinator preserves denial causes so queued replay distinguishes readable downgrade from full revocation.
- The E6 surface retains local work, supports loading/error/retry, focuses its heading, and reflows at 320 CSS pixels. Restored access never silently overwrites the shared canvas.

## Verification

Verified application/test source: `44a713a`. Both TypeScript checks and staged whitespace checks pass.

| Gate | Result |
|---|---|
| Complete client suite (`npm test`) | 305/305 |
| Complete serialized server suite (`npm run test:server -- --maxWorkers=1`) | 422/422 |
| Integrated Chromium | 25/25 |
| Integrated Firefox | 25/25 |
| Integrated WebKit | 25/25 |
| Browser skips/retries | 0/0 |

The 75-case native matrix covers active downgrade with pending gestures/images; revoked content and focus; access-check loading/error and narrow layout; unchanged and divergent restoration; renewed downgrade during a dialog; fork revocation at stage/document/image/commit; download/latest revocation; queued replay authorization/baseline/reservation/commit; session expiry; Viewer and revoked recovery; cross-tab logout through BroadcastChannel and storage fallback; delayed old-account document/image/thumbnail responses; and replay commit revocation. Runtime-error collectors remain strict, with expected denied-resource errors scoped to the deliberate boundary.

Browser command: `npm exec playwright test -- tests/collaboration-access.spec.ts tests/collaboration-fork.spec.ts tests/collaboration-offline-editing.spec.ts tests/session-recovery.spec.ts tests/authentication.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --grep '@05-07|source revocation|lost-at-|recovery retains original|cross-tab logout|delayed (document|image|thumbnail) from|role revocation at replay|absolute UI expiry'`. Final runtime: 9.1 minutes. The test runner used its installed browser cache, an isolated port offset and process-scoped sleep inhibition.

The unchanged server content passed its full serialized suite before the final client-only coordinator repair. Final client tests and both typechecks ran after that repair. No server code changed afterward.

## Deviations from Plan

- Reused existing grant, presence, reservation and recovery UI infrastructure. Effective-role plumbing required changes in the workspace, document-source and live-source adapters beyond the named plan list.
- Split the leading tracer into actual pending gesture and pending image scenarios after the original combined fixture failed to establish an image behind a held gesture request.
- [Node Repair - RETRY] Corrected unused fixture/import declarations and held-route completion ordering. Preserved failed results in [05-07-EXECUTION.md](05-07-EXECUTION.md) (chronological failures, repairs and verification).
- Expanded testing found two implementation gaps: recovery dialogs lacked ongoing access checks, and the coordinator dropped denial causes. Both received repairs and passing native evidence; the latter also has a failing-then-passing unit regression.
- Updated earlier browser assertions to the approved E6 copy and preservation/check-access actions. Existing journal, authoritative-byte, content-hiding and runtime-error assertions remain enforced.

## Historical failures and limits

The parallel full server run passed 421/422, with an existing restore test exceeding its five-second timeout under parallel execution. The complete serialized rerun passed 422/422 without increasing that timeout. The failed browser matrix and an interrupted intermediate run remain recorded; final acceptance uses the complete 75-case run.

Native 200% zoom remains explicitly user-accepted in Plan 05-06. The 320 CSS-pixel check here is separate automated layout evidence. Phase 5, shared requirement closure and the 20-participant acceptance gate remain open. Plans 05-08 and 05-09 remain; existing independent-storage, real-provider and assistive-technology deferrals are unchanged.

## Self-Check: PASSED

Both task commits exist; declared new suites and this summary exist. All selected final gates passed with no browser skips/retries. No dependencies were added. Public artifacts contain synthetic scenarios and aggregate evidence.
