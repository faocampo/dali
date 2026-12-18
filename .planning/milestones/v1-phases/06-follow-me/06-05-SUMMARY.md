---
phase: 06-follow-me
plan: "05"
subsystem: collaboration
tags: [presentation, fullscreen, cancellation, authority]
requires:
  - phase: 06-04
    provides: Presentation admission, native fullscreen and scoped mutation inhibition
provides:
  - Attempt and root-owned fullscreen cleanup
  - Join cancellation tombstones and exact enrollment release
  - Fresh enrollment authority and readable role replacement
affects: [06-06, 06-07]
tech-stack:
  added: []
  patterns: [Root ownership fences, Join attempt tombstones, Neutral recovery metadata]
key-files:
  created: []
  modified:
    - server/boards/collaboration.ts
    - server/boards/presentation.ts
    - server/boards/presentation.test.ts
    - src/canvas/BlockSuiteCanvas.tsx
    - src/canvas/account/live-source.ts
    - src/canvas/account/presentation.ts
    - src/canvas/account/presentation.test.ts
    - src/header/PresentationControls.tsx
    - tests/presentation.spec.ts
key-decisions:
  - Keep Join and Leave attempt IDs backward-compatible while every current client sends its exact attempt.
  - Deliver still-readable role changes through existing runtime replacement before any protected snapshot content.
requirements-completed: []
actuals:
  tokens: 8334
  tasks: 2
  commits: 4
plan_head_before: 2f5dc14928221923317ab7c5715b0d9818bfb040
plan_head_after: 4d03fb8c060328593a16807bd6b33561e764b50f
duration: approximately 11min
completed: 2026-10-20
status: complete
---

# Phase 6 Plan 5: Presentation Lifecycle Summary

**Canceled attempts cannot retire successor presentations; exact Join enrollment cleanup and fresh authority remove obsolete participation while preserving independent navigation.**

## Accomplishments

- Fenced retirement to the captured attempt. A delayed confirmation can no longer retire the currently active successor.
- Recorded actual fullscreen entry when the request promise resolves as well as through native events. A later native exit permanently retires the pending attempt.
- Added root ownership across controller replacement, fenced asynchronous exit completion, and prevented another entry while that root's browser exit remains pending. Synchronous exit refusal retains reachable recovery.
- Applied cancellation tombstones to Join, including cancellation before admission. Join/Leave carry the attempt identity; stale Leave/cancel cannot remove a successor enrollment on the same presentation.
- Purged presentation metadata when a live connection becomes unavailable. Invalid scopes reject stale names/invitations; recovery stays neutral. Retry appears only while the exact failed action remains eligible.
- Revalidated enrollment authority during delivery and pruned ownership before confirmation eligibility checks. A denied provisional claim cannot revive when a role is later restored.
- Delivered readable role replacement through the existing client authority path before presence/document delivery, preserving the fresh Viewer runtime flow.
- Verified that native manual pan leaves presentation and applies the same gesture, keeps the detached viewport, and leaves another participant's ordinary follow independent of Stop presenting.

## Task Commits

1. `db2f6c4` — test(06-05): expose stale confirmation and fullscreen observation races.
2. `51117b0` — fix(06-05): fence fullscreen cleanup and delayed presentation confirmation.
3. `854a51c` — test(06-05): cover revoked enrollment and provisional authority retirement.
4. `4d03fb8` — fix(06-05): retire presentation authority and fence joined attempts.

The measured four-commit interval ends at the final implementation commit. Metadata commits are outside that interval.

## Verification

| Gate | Final result |
|---|---|
| Race selector in presentation controller | 7 passed, 4 unrelated cases excluded at task 1 |
| Presentation, live source, mutation guard and follow client files | 44/44 passed |
| Server authority registry and authenticated presentation routes, serialized | 9 passed; 47 unrelated cases excluded by selector |
| Production Chromium `@06-05-01` and `@06-05-02`, one worker | 4/4 passed, 49.3 seconds including build/setup |
| Client and server TypeScript checks | Passed |
| Whitespace, scoped diff/privacy and deletion review | Passed; no tracked deletion |

Three browser cases use actual fullscreen: pending-admission native exit, manual-pan leave with independent ordinary follow, and presenter permission loss. One case explicitly mocks fullscreen refusal and proves ordinary following survives failed Join without automatic retry. These results retain their distinct provenance and do not replace human acceptance or cross-engine verification.

The authority unit selector includes revoked enrollment pruning, downgrade between claim and confirm, exact Join cancellation/release, presenter expiry, downgrade and disconnect. Existing live-source generation parsing and scoped mutation-inhibitor tests pass in the focused client set.

### Preserved failed evidence

- Task 1 RED: delayed old confirmation changed the successor from presenting to idle; promise-observed fullscreen entry failed to retire on a later exit event.
- Task 2 RED: delivery retained a revoked enrollment; a denied provisional claim became confirmable after role restoration.
- The initial task 2 TAP classifier rejected a multiline array diagnostic. The assertion was expressed as an equivalent enrollment-count check, the actual tests were rerun, and the new untouched report passed classification.
- The first authenticated server rerun was blocked by local-socket `EPERM`; the unchanged gate passed with local-socket permission.
- The first integrated native run passed 3/4. The downgrade case met its behavior assertions but failed the strict console gate on a 409. Delivering readable role changes before obsolete-connection handling fixed the production path; all four original assertions and strict console checking pass.
- Existing build chunk warnings remain outside this plan.

## TDD Gate Compliance

Both task RED records were captured from real TAP runs in ignored `.gsd/06-05-01-red.json` and `.gsd/06-05-02-red.json`. The machine classifier returned `RED_EVIDENCE_OK` before the corresponding implementation. Semantic inspection confirmed the target behavior assertions executed and failed for the intended lifecycle defects. Each task has a RED test commit followed by its GREEN implementation commit.

Supplemental client metadata-purge coverage was also observed failing before its fix; supplemental Join token coverage was added during implementation. No separate machine RED claim is made for those supplemental checks.

## Deviations from Plan

1. **[Rule 2 — Critical] Attempt identity integration:** updated the canvas integration to send Join/Leave attempt IDs. The existing transport alone could not distinguish delayed cleanup from a successor Join to the same presentation.
2. **[Rule 2 — Critical] Eligible retry rendering:** updated the existing presentation control to consume the controller's exact retry eligibility. This prevents an obsolete invitation from offering a retry.
3. **[Rule 1 — Bug] Readable role delivery:** the native authority gate exposed obsolete-connection handling taking precedence over runtime role replacement; fixed the existing poll route.

## Remaining Acceptance Boundaries

FOLLOW-01 remains open for plans 06-06 and 06-07, UI/cross-engine evidence and human acceptance. The two descriptor-less prohibitions in this plan remain **flagged-unverified**: no silent enrollment/re-enrollment and no trapped or falsely active participation. Focused tests provide evidence without disposing those global verification rows. The unresolved fallback requirement row and remaining edge probes retain their existing verification status.

Phase 5 backlogs 999.9–999.12 remain deferred. No dependency, durable schema or deployment change was made. The attempt, authority and fullscreen metadata changes stay within T-06-11/T-06-12's planned surfaces. No goal-blocking stub or skipped-test declaration was introduced. Unrelated dirty documentation, fixture work and roadmap overview edits were preserved.

## Self-Check: PASSED

All nine changed source/test files exist. All four task commits are ancestors of the recorded implementation HEAD. Actuals were measured from the persisted per-plan base ledger and realized diff.
