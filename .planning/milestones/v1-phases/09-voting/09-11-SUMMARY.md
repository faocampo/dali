---
phase: 09-voting
plan: "11"
subsystem: testing
tags: [voting, playwright, privacy, recovery, accessibility, visual-review]
requires:
  - phase: 09-08
    provides: Voting portability boundaries
  - phase: 09-10
    provides: Native badges and strict UI-state matrix
provides:
  - Current composed-candidate automated evidence with preserved failed runs
  - Corrected voting ownership, native lifecycle, presentation ordering and UI contract regressions
  - Authenticated rendered audit and standalone synthetic comparison export
affects: [09-12, independent-verification, native-acceptance]
tech-stack:
  added: []
  patterns: [ownership-fenced reconciliation, authoritative presentation revisions, measured rendered provenance]
key-files:
  created: [.planning/phases/09-voting/09-EXECUTION.md, .planning/phases/09-voting/09-UI-REVIEW.md, .planning/phases/09-voting/09-VISUAL-REVIEW.html, src/canvas/voting/observe.ts, src/canvas/voting/observe.test.ts, server/boards/presentation-response.test.ts, tests/voting-accessible-names.ts]
  modified: [.planning/phases/09-voting/09-VALIDATION.md, src/canvas/account/voting.ts, src/canvas/account/live-source.ts, src/header/VotingControls.tsx, server/boards/collaboration.ts, tests/voting-ui.spec.ts]
key-decisions:
  - Preserve the composed dirty baseline and identify every final source fingerprint.
  - Apply owning-plan corrections with meaningful RED evidence and affected full reruns.
  - The final complete voting run satisfies the current gate; retain the earlier intermittent failure with unknown cause and no timer-fix claim.
  - Keep independent rereview and explicit native/product acceptance separate from plan completion.
requirements-completed: [VOTE-01, VOTE-02, VOTE-03, VOTE-04]
coverage:
  - id: automated-evidence
    description: Current voting privacy, receipt, access, portability and UI regression evidence
    verification:
      - kind: e2e
        ref: tests/voting.spec.ts; tests/voting-deletion.spec.ts; tests/voting-recovery.spec.ts; tests/voting-access.spec.ts; tests/voting-portability.spec.ts
        status: pass
      - kind: automated_ui
        ref: tests/voting-ui.spec.ts; strict matrix 150/150
        status: pass
    human_judgment: false
  - id: rendered-review
    description: Actual synthetic voting captures and reviewed standalone export
    verification:
      - kind: automated_ui
        ref: 09-VISUAL-REVIEW.html; 26 current captures and two historical comparisons
        status: pass
    human_judgment: true
    rationale: Plan 09-12 retains explicit native and product visual acceptance.
actuals:
  tokens: 529497
  tasks: 2
  commits: 15
plan_head_before: 6dcfbbe0a3afe73132d49adb9ab7b21c0a5488d1
plan_head_after: 41bfb10afb1f9959ac602df219ce85f99f257708
duration: 153min
completed: 2026-11-07
status: complete
---

# Phase 9 Plan 11: Current-candidate verification and rendered review

**Voting verification passes on the corrected composed candidate, with 165 distinct browser cases, a complete 150-obligation UI matrix and an inspected standalone synthetic visual review.**

This completes Plan 09-11 evidence preparation. Independent rereview and Plan 09-12 native/product acceptance remain pending. Requirement IDs above describe this plan's coverage; the orchestrator retains responsibility for phase-level requirement and state updates.

## Results and provenance

Implementation/capture revision: `54f1c730d09b702e09c766ea2d7e88fa4686445c`.

- Tracked source SHA-256: `e9ea64343169a562417e6bdbae543d9d141e73d761b72b34587b129de24ab91c`.
- Composed source SHA-256: `0db3942e6992cfab1da22db4bfd35d42c319ef799572729dfe507c44041fd158`.
- The composed fingerprint includes preserved preexisting dirty source and two preexisting untracked test inputs. Phase 5 heavy-load browser work remains excluded under its existing deferral.

| Gate | Result |
|---|---|
| Full client | 459/459; 40 files; 16.07s |
| Full server | 693/693; 38 files; 212.36s; retained because server inputs did not change after this pass |
| Client/server static checks | Passed, including final pre-commit checks |
| Production build | Passed; Vite 10.61s; existing large-chunk advisory retained |
| Five-file voting browser gate | 78/78 across Chromium/Firefox/WebKit; 504.06s |
| Strict UI browser gate | 54/54; 150/150 obligations; 270 matrix assertions plus focused contract assertions; 248.70s |
| Timer browser regression | 9/9 across three engines; 88.47s |
| Additional presentation regression | 24/24; 160.85s; retained unchanged presentation owning inputs |
| Capture flows | 18/18; 74.17s; repeat existing UI cases and are excluded from distinct counts |
| Standalone export | 28 decoded images and valid anchors; no external requests, page errors or horizontal overflow at 1440/390px, including expanded accessible-name details |

All final browser groups have zero skips, retries and flaky cases. Current voting/UI/timer reruns cover 141 distinct cases; the retained additional presentation subset supplies 24, totaling 165. The 150 state obligations and capture flows are not added as extra cases.

The original complete run's **77/78 WebKit timer-console failure is preserved**. Its cause remains unknown. The subsequent complete current run passed all 78 cases; the orchestrator confirmed that this satisfies the current runtime gate. No timer-source fix, console suppression or user deferral is claimed.

## Deliverables

- [09-EXECUTION.md](09-EXECUTION.md) (commands, current results, failed history, fingerprints and threat/requirement reconciliation).
- [09-VALIDATION.md](09-VALIDATION.md) (planned task map reconciled to current full-suite evidence).
- [09-UI-REVIEW.md](09-UI-REVIEW.md) (bounded Impeccable audit, three corrected P2 obligations and remaining native limits).
- [09-VISUAL-REVIEW.html](09-VISUAL-REVIEW.html) (26 current authenticated PNG captures, two explicitly historical before comparisons, measured accessible names and image provenance).

All 26 refreshed original screenshots and both HTML renders were visually inspected. The audit scores the observed surface 16/20, with zero unresolved blocking visual findings. It does not certify all WCAG combinations or native hardware behavior. The export uses synthetic accounts/content only, embeds all images, and contains no operator paths or deployment configuration. Raw logs and diagnostic artifacts remain outside published repository content.

## Task commits

| Task | Final commit | Deliverable |
|---|---|---|
| 09-11-01 | `058a186` | Passing current-candidate evidence and validation reconciliation |
| 09-11-02 | `41bfb10` | Refreshed rendered audit and comparison export |

The preliminary blocked checkpoint is retained in `576dc57`. Owning-plan repair commits are listed below. No unrelated dirty files were staged; no tracked files were deleted by these commits.

## Deviations and owning-plan repairs

| Classification | Observed issue and repair | Commits / evidence |
|---|---|---|
| Rule 3 — fixture compatibility | Setup tests omitted durable storage/exact receipts; a live-poll fixture omitted idle voting. Reused scoped storage and exact receipt assertions; staged only the owned field in the already-dirty collaboration test. | `410c173`, `3b861a8`; corrected full client/server runs |
| Rule 1 — ownership race | Same/new live projections invalidated a pending journal read. Separate ownership lifetime preserves pending intent while accepting fresh projections and retaining access/scope fences. | RED `451f1fe`; repair `e879836`; controller and full recovery/browser coverage |
| Rule 1 — native lifecycle | A fresh or replaced native canvas left voting eligibility stale. Scoped mount/surface subscriptions and coalesced frame updates rebind with cleanup; browser callbacks preserve their Window receiver. | RED `199a8a9`; repair `6cc434c`; lifecycle/unit/browser coverage |
| Rule 3 — precise fixture accounting | Intentional writer downgrade needed the existing exact thumbnail-denial observer and owned-route drain. Status/body/account assertions remain intact. | `a63cfa5`; affected case across all engines and subsequent complete gates |
| Rule 1 — presentation ordering | An older null poll could retire newly confirmed admission. Existing actions now return a strictly decoded public presentation revision consumed monotonically with poll snapshots. | RED `79bc218`; repair `9d9ffb1`; client/server contract and 24 presentation browser cases |
| Rule 1 — approved UI obligations | E8 mixed failure/loading, E3 omitted eligible-card count/privacy, E4 names omitted confirmed own count. Added fenced read progress, missing invitation copy and exact count-bearing names with anchored test selectors. | RED `1f3e444`; repair `54f1c73`; client 459/459, voting 78/78, strict UI 54/54, refreshed actual captures |

The execution report retains every observed failed run, including the restricted server-listener attempt, deterministic RED results, failed first callback integration, intermediate browser failures, interrupted zero-case UI launch and secondary errors during deliberately failing UI cases. No failure was converted into a silent skip or timeout increase.

## Measurement and scope

The recorded verification window begins with the first saved full-client log at `2026-11-07T03:19:39Z` and ends at `2026-11-07T05:52:26Z`, approximately 153 minutes. It includes diagnostics and reruns, not deployment.

Actual token estimate is **2,117,985 realized diff characters / 4, rounded up = 529,497**, over 22 task-owned files through `plan_head_after`. Embedded original PNG data dominates this artifact-based measurement; it is not a model token-usage claim. The ledger measures **15 commits** from the recorded base through the recorded head, including one intervening parent-owned public-documentation commit (`513a819`); 14 commits belong to this execution. The final SUMMARY metadata commit is outside that measured endpoint.

## Threat flags

| Flag | File | Disposition |
|---|---|---|
| schema-boundary | `server/boards/collaboration.ts` | Existing presentation action responses gained the public authoritative snapshot. Strict decoding, exact public-key contract tests, role/epoch/revocation cases and full server regression verify the boundary; no new endpoint or private ballot data was added. |

No dependency or manifest changes were introduced. Stub scan found no blocking placeholder or unpopulated production data flow in the changed implementation. Null/empty states remain deliberate loading, scope-retirement or authorized terminal states.

## Remaining review

Independent rereview must assess the corrected evidence before the next plan. Plan 09-12 retains native browser zoom, physical pointer/touch/keyboard, Chromium native Escape and explicit visual/product acceptance. Firefox/WebKit native Escape passed; Chromium harness Escape retained fullscreen while API cleanup passed. Firefox narrow fullscreen can expand beyond its configured width; separate actual 320px modal tests establish narrow geometry. Existing assistive-technology backlog 999.3 remains unchanged.

State, roadmap, verification-report and phase requirement updates are reserved to the orchestrator. This executor did not start Plan 09-12 or record human acceptance.

## Self-Check: PASSED

All four report artifacts exist, final task commits are ancestors of HEAD, the source hashes match the final strict matrix/capture candidate, and final static/whitespace/privacy checks passed. The complete failed-run history and native limitations remain explicit.
