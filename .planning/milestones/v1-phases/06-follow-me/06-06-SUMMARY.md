---
phase: 06-follow-me
plan: "06"
subsystem: collaboration-ui
tags: [follow, presentation, accessibility, fullscreen, responsive]
requires:
  - phase: 06-05
    provides: Attempt-fenced presentation lifecycle and fresh authority
provides:
  - Named keyboard roster actions and compact follow status
  - Separate wrapping follow and invitation groups
  - In-root cancellation, leave and exit-recovery controls
  - Executable evidence for all 24 approved UI state pairs
affects: [06-07]
tech-stack:
  added: []
  patterns: [Controller-owned recovery outcomes, Measured reserved status strip]
key-files:
  created: []
  modified:
    - src/header/Participants.tsx
    - src/header/PresentationControls.tsx
    - src/header/participants.css
    - src/canvas/BlockSuiteCanvas.tsx
    - src/canvas/account/presentation.ts
    - src/canvas/account/presentation.test.ts
    - tests/follow-me.spec.ts
    - tests/presentation.spec.ts
key-decisions:
  - Share a measured reserved strip for independently wrapping ordinary-follow and invitation groups.
  - Keep terminal presentation copy in the controller through asynchronous browser exit.
requirements-completed: []
actuals:
  tokens: 14103
  tasks: 2
  commits: 4
plan_head_before: f7ee6ca9003d9e67b65f085306ffc251f96417cc
plan_head_after: 287d1758dde20ea15aa114568f1355865c91f256
duration: approximately 22min
completed: 2026-10-20
status: complete
---

# Phase 6 Plan 6: Compact Follow and Presentation Controls Summary

**Keyboard-operable roster targets, separate wrapping Follow/Join groups and persistent fullscreen recovery controls pass all 24 approved state cases.**

## Accomplishments

- Combined each remote roster avatar and name into one semantic action. Preserved role, You and Idle text; unknown camera targets are disabled and missing names use Participant.
- Preserved informational self avatars and independent People disclosure. Loading uses nonanimated skeleton rows; stale people disappear from loading/error content. Self-only copy requires resolved presence containing the current account.
- Applied 44px targets, 32px avatar graphics, approved typography, focus rings, tokens and reduced-motion rules. Compact buttons expose complete names and focus/hover tooltips; roster names wrap.
- Reserved measured header space for ordinary follow and presentation invitation groups. Both remain separate and readable at 320 CSS pixels; long compact names truncate accessibly and explanations wrap.
- Added one polite header navigation announcement region. Camera packets do not change its content or move focus. Roster activation focuses Stop following; stopping restores the initiating mounted avatar or People.
- Kept presentation state in the existing controller. Pending Start/Join focus their specific cancellation action; active modes focus Stop/Leave; exit recovery focuses Exit full screen. Normal return restores an eligible Start/Join action or People, while protected-content replacement retains ownership of focus.
- Preserved error, remote-end, connection and permission outcomes through asynchronous fullscreen exit. Unavailable fullscreen and authoritative ended invitations cannot offer a stale retry.
- Rendered opaque fullscreen controls inside the mounted canvas root with safe gutters and wrapping text/actions. No package or new endpoint was introduced.

## Task Commits

1. `2dd252b` — test(06-06): require named keyboard roster follow action.
2. `211d2f1` — feat(06-06): complete accessible compact participant controls.
3. `5eb8fc1` — test(06-06): expose overlapping presentation and follow controls.
4. `287d175` — feat(06-06): keep presentation controls readable and recovery outcomes scoped.

The measured four-commit interval ends at the final implementation commit. Metadata commits are outside that interval. Actual tokens use realized diff characters divided by four.

## Verification

| Gate | Final result |
|---|---|
| Production Chromium `@06-06-01` and `@06-06-02`, one worker | 24/24 passed; 2.0 minutes including build/setup |
| Presentation, follow, live-source and mutation-guard client tests | 50/50 passed |
| Client TypeScript | Passed |
| Server TypeScript | Passed |
| Whitespace, scoped privacy and deletion review | Passed; no tracked deletion |
| Synthetic screenshot capture | 55 PNG artifacts in ignored browser results |

Commands:

- `npm exec playwright test -- tests/follow-me.spec.ts tests/presentation.spec.ts --project=prod --workers=1 --grep '@06-06-01|@06-06-02'`
- `npm test -- src/canvas/account/presentation.test.ts src/canvas/account/follow.test.ts src/canvas/account/live-source.test.ts src/canvas/account/mutation-guard.test.ts`
- `npm run typecheck`
- `npm run typecheck:server`

The final browser report is retained locally in ignored `.gsd/06-06-verified-ui.log`. Screenshots are under `test-results/` in each named case's output directory. Inspected representative 320px roster, simultaneous Follow/Join and fullscreen long-name renders, plus the in-root exit-recovery render. The screenshots show readable actions and separate groups. Their evidence is synthetic local UI, not operator data or human acceptance.

### 24-pair evidence map

Each row names an executable test in `tests/follow-me.spec.ts` or `tests/presentation.spec.ts`. All rows passed in the final run.

| Pair | Named selector suffix | Actual assertion/evidence |
|---|---|---|
| E1 empty | `@06-06-01 E1 empty` | Resolved self-only presence shows Only you are here |
| E1 loading | `@06-06-01 E1 loading` | Held live poll shows People loading, three skeleton rows, no follow target or empty-state claim |
| E1 error | `@06-06-01 E1 error` | Explicit malformed presence response shows Retry presence and removes stale follow actions |
| E1 populated | `@06-06-01 E1 populated` | Name/avatar button, role and You text, no nested button, 44px target, keyboard activation and focus return |
| E1 partial | `@06-06-01 E1 partial` | Synthetic empty stored display name becomes Follow Participant |
| E1 overflow | `@06-06-01 E1 overflow` | Three authenticated participants remain accessible in the bounded roster at 320/390/640/1280 |
| E1 zero-one-many | `@06-06-01 E1 zero-one-many` | Self-only, one remote and two remotes transition through actual board entry/exit |
| E1 long-text | `@06-06-01 E1 long-text` | Complete accessible name and wrapped roster content within safe gutters at four widths |
| E2 loading | `@06-06-01 E2 loading` | Real pending camera publication shows Waiting and usable focused Stop |
| E2 error | `@06-06-01 E2 error` | Actual source exit shows the exact target-left outcome |
| E2 overflow | `@06-06-01 E2 overflow` | Focused Stop and status stay within safe gutters without internal horizontal overflow at four widths |
| E2 long-text | `@06-06-01 E2 long-text` | Full accessible target with bounded compact status at four widths |
| E3 loading | `@06-06-02 E3 loading` | Actual native Start/Join with held successful server responses; distinct focused Cancel actions and late-response cancellation |
| E3 error | `@06-06-02 E3 error mocked-fullscreen refusal` | Explicitly injected refusal and missing API produce distinct real-controller copy; unsupported API removes retry |
| E3 overflow | `@06-06-02 E3 overflow` | Actual ordinary following plus invitation have disjoint bounds; invitation fits four widths |
| E3 long-text | `@06-06-02 E3 long-text` | Authorized long presenter name, accessible compact status and wrapping explanation at four widths |
| E4 loading | `@06-06-02 E4 loading mocked-fullscreen exit recovery` | Actual fullscreen with injected pending exit immediately replaces Leave with neutral reachable Exit |
| E4 error | `@06-06-02 E4 error mocked-fullscreen exit recovery` | Actual fullscreen with injected rejected exit retains neutral notice and Exit action |
| E4 overflow | `@06-06-02 E4 overflow` | Native Join/Leave at each of four widths; focused Leave remains inside the real fullscreen root |
| E4 long-text | `@06-06-02 E4 long-text` | Native fullscreen long-name status wraps and focused Leave stays readable at four widths |
| E5 loading | `@06-06-02 E5 loading mocked-fullscreen exit recovery` | Actual presenter departure plus injected pending follower exit retains neutral in-root recovery |
| E5 error | `@06-06-02 E5 error mocked-fullscreen exit recovery` | Actual presenter departure plus injected refused follower exit retains Exit and removes active participation |
| E5 overflow | `@06-06-02 E5 overflow` | Actual remote end and normal browser exit show recovery notice within safe gutters at four widths |
| E5 long-text | `@06-06-02 E5 long-text` | Long-name session termination removes active name/status and reflows neutral outcome at four widths |

Supplemental controller tests exercise named presenter contention, stale invitation, Start failure, Join failure, and connection/permission outcome preservation through delayed browser exit. These are controller tests with an injected fullscreen adapter, not native browser proof. Existing authority tests and the prior native role-downgrade scenario retain their earlier evidence scope.

### Preserved failed evidence

- Task 1 RED: the actual roster button contained only initials, so the required participant-name action assertion failed.
- Task 2 RED: simultaneous ordinary follow and presentation invitation bounds overlapped at 390px.
- Initial ordinary UI run: 10/12 passed; two held-response teardown races produced `Route is already handled`. Waiting for resolved presence/camera state before teardown fixed the fixture sequencing; the next run passed 12/12.
- First full UI run: 20/24 passed. Unsupported fullscreen still exposed Try again; cancellation-before-request-delivery produced expected server 409s in the strict console gate; two cases attempted a browser-window resize while fullscreen.
- Corrected the product retry eligibility. Cancellation cases now hold successful real server admission responses and verify cancellation before their late delivery. Fullscreen size cases deliberately Leave, resize, then Join again. Console errors remain strictly checked.
- Second full UI run: 23/24 passed. The target-left regex matched both the visible notice and its new polite announcement. The assertion now selects the exact visible sentence.
- Final unchanged-candidate run: 24/24 passed. No skipped or retried browser cases.
- Existing build chunk warnings are unchanged and outside this plan.

## TDD Gate Compliance

Both real JUnit RED reports were captured in ignored `.gsd/06-06-01-red.xml` and `.gsd/06-06-02-red.xml`, with command/exit/target/expected/actual records in the corresponding JSON files. The machine classifier returned `RED_EVIDENCE_OK` for both targets before their implementations.

Semantic assessment: task 1 executed against an authenticated native board and failed the intended name-action assertion; task 2 executed native presentation plus ordinary following and failed the intended disjoint-layout assertion. Neither RED depended on fixture setup failure or absent test discovery. Each task has a RED commit followed by its GREEN implementation commit. Supplemental outcome/copy cases were added during task 2; no separate RED claim is made for them.

## Deviations from Plan

1. **[Rule 2 — Critical] Controller outcome preservation:** minimally extended `presentation.ts` and its unit tests, beyond the listed UI files. The existing controller erased outcome copy after asynchronous exit, so UI-only strings could not truthfully represent the approved states. The canvas integration passes connection/permission reasons; current authority and existing cleanup fences remain in control.
2. **[Rule 3 — Blocking] Native test mechanics:** held successful admission responses rather than pre-server requests for canceled late-completion evidence, and used explicit Leave/resize/Join for native fullscreen width checks. Chromium rejects resizing a fullscreen window. Both corrections retain real server/controller behavior.
3. Presentation controls and the in-root mount already existed from prior plans; this plan refined their layout, focus and copy rather than duplicating the extraction.

## Limits and Deferred Verification

- FOLLOW-01 remains open for plan 06-07 aggregate verification and human acceptance. No requirement-completion mutation is applied by this UI subplan.
- No native page-zoom, spoken assistive-technology or physical device/OS acceptance is claimed. Native 200% zoom retains its earlier explicit acceptance scope.
- Firefox/WebKit and aggregate gesture verification remain for 06-07. The inherited touch-pan/pinch scenarios use Chromium CDP and do not constitute Firefox/WebKit touch evidence.
- Phase 5 remains verification-deferred under 999.9–999.12. The changed control bounds passed here; the prior global roster/header overflow, load, measurement and remaining acceptance cases retain their backlog provenance.
- Synthetic screenshots are ignored local evidence. Unrelated documentation, fixture and roadmap work was preserved.
- No functional stubs or new threat surfaces were introduced. Loading skeletons are intentional resolved-state UI, not missing implementations.

## Self-Check: PASSED

All eight implementation/test paths exist. All four recorded commits are ancestors of the final implementation HEAD. The measured ledger interval contains four commits; the final UI report contains 24 passes and the focused client report contains 50 passes. Privacy, whitespace and deletion checks passed.
