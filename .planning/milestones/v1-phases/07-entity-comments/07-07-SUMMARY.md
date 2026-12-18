---
phase: 07-entity-comments
plan: "07"
status: complete
subsystem: comments
tags: [responsive-layout, keyboard, accessibility, feedback]
requires:
  - phase: 07-06
    provides: Authorized native comment entry and markers
provides:
  - Responsive nonmodal panel and narrow native modal sheet
  - Scoped keyboard navigation, focus restoration and visible tooltips
  - Stable status announcements and truthful operation feedback
affects: [07-08, 07-09, 07-10]
tech-stack:
  added: []
  patterns: [visualViewport geometry, native dialog modality, independent comment keyboard navigation]
key-files:
  created: [tests/comments-ui.spec.ts]
  modified: [src/canvas/comments/CommentsPanel.tsx, src/canvas/comments/comments.css, src/canvas/comments/CommentMarkers.tsx, src/canvas/account/reservations.ts, tests/comments.spec.ts]
key-decisions:
  - Keep browser viewport and synthetic composition evidence separate from final native platform acceptance.
  - Comment keyboard navigation bypasses native canvas reservation dispatch while comment submissions retain their own authorization and leases.
requirements-completed: []
requirements-addressed: [COMMENT-01]
actuals:
  tokens: 16701
  tasks: 2
  commits: 4
plan_head_before: a9c95d3988b5af1e0fbef07c3f2db5389e5edea9
plan_head_after: efcf4ca01c75816e69dc839581a645dd7b0d5360
duration: "37 minutes"
completed: 2026-10-25
coverage:
  - id: responsive-conversation
    description: Named widths, modal boundary, long content and every tested operation state retain reachable controls.
    requirement: COMMENT-01
    verification:
      - {kind: e2e, ref: "tests/comments-ui.spec.ts#@07-07-01", status: pass}
    human_judgment: false
  - id: keyboard-and-feedback
    description: Keyboard navigation preserves native document data; nested dismissal, status outcomes, persistence errors and conflicts retain usable state.
    requirement: COMMENT-01
    verification:
      - {kind: e2e, ref: "tests/comments-ui.spec.ts#@07-07-02", status: pass}
      - {kind: e2e, ref: "tests/comments.spec.ts", status: pass}
    human_judgment: false
---

# Phase 7 Plan 7: Responsive conversation panel and keyboard access Summary

The comments panel adapts to the visual viewport, uses native modality below 768px, and preserves keyboard focus, drafts and native canvas data through comment operations.

## Accomplishments

- Desktop uses a 360px nonmodal panel below the application header; narrow screens use a native modal sheet with 16px gutters, inert background and actual visualViewport dimensions. Existing shared inspector yielding remains connected without additional source changes.
- Header, bounded history and growing three-line composer retain reachable controls. Typography, control/panel radii, borders, focus and marker treatments use the existing visual system. Long URLs wrap, authors expose full text and labels disclose through focus/hover tooltips.
- New conversations focus the enabled composer after both history and draft restoration. Existing conversations focus Comments. Closure restores the initiator or native host. Menu keyboard navigation, nested Escape and Keep-first confirmation preserve drafts and restore surviving actions or the heading after deletion.
- A stable polite region reports loading and outcomes without per-keystroke repeats. Persistence failures remain alerts and never claim saved drafts. Version-conflict edits retain their text; delete rejection and uncertain changes use approved copy. Current authority still removes protected UI.
- Comment keyboard events stay outside native mutation dispatch. Real comment sends keep their existing current authorization, immutable submission, synchronization and reservation path. Browser tests compare the native document before and after multiline entry, synthetic composition and text-edit shortcuts.

## Task Commits

| Task | RED | GREEN |
|---|---|---|
| 07-07-01 responsive conversation states | `3fdfc52` | `707ddb0` |
| 07-07-02 keyboard and operation feedback | `e0969ce` | `efcf4ca` |

## Validation Results

- Task 1: 7/7 native Chromium cases passed in 54.1 seconds across 320, 390, 767, 768 and 1440px, including constrained height, offline saved draft, loading, errors, partial history, resolved and uncertain-send states. Synthetic 320/1440 screenshots inspected.
- Task 2: 4/4 focused native cases passed in 44.1 seconds. Final combined run also passed all eleven UI cases, including zero/multiple selection, real version conflicts, delete rejection and uncertain-change copy.
- Combined comment/UI/recovery regression: 21/22 passed in 3.9 minutes; a redundant helper entry click timed out after the panel already followed selection. The corrected helper and all six callers then passed in 56.7 seconds. All 22 distinct cases therefore have passing evidence; this is combined evidence rather than a single 22/22 result.
- Final client and server TypeScript checks and diff whitespace check pass. Required cases have no skips. Runtime collection remains strict apart from the explicitly injected offline network error. Existing build warnings are retained in logs.
- Service implementation is unchanged; prior 19/19 service evidence remains scoped to the preceding plan. No broader service or browser matrix is claimed here.

## Deviations from Plan

1. **[Rule 3 — Blocking dependency]** The orchestrator approved `reservations.ts` keyboard exclusions for explicit comment UI outside the native host. The existing document-capture handler swallowed Enter before browser button activation. Native write allowlists and comment submission authorization/leases remain intact. Verified by keyboard sending, native document equality and existing comment regressions. Commit `efcf4ca`.
2. **[Rule 3 — Test compatibility]** The orchestrator approved `tests/comments.spec.ts` label/menu-role and resolved-composer updates, then removed a redundant entry click for an already-open panel. Actual canvas clicks and original behavior assertions remain; writable selection identity is asserted. Commits `707ddb0`, `efcf4ca`.
3. **[Rule 1 — Focus]** Narrow focus fallback and asynchronous restoration ordering required bounded fixes. A Reopen fixture reload also needed to await its actual receipt. Task 1 used two correction cycles; task 2 used three including final helper compatibility. Full failed evidence is preserved in the execution record and ignored raw artifacts.

## TDD Gate Compliance

Both tasks committed test-only RED before implementation. Task 1's corrected explicit missing-dialog assertion and task 2's inactive-composer assertion were independently classified `RED_EVIDENCE_OK`. The initial task 1 locator timeout is retained as unsuccessful baseline evidence, not accepted RED. GREEN counts above are actual collected cases.

## Threat Dispositions

- T-07-17: scoped comment keyboard handling plus native document equality and real authorized submission evidence.
- T-07-18: current-authority visibility remains enforced; combined revocation/delayed-history regression passes. Stable status text avoids repeated render announcements.
- T-07-19: all named widths and constrained-height cases verify wrapping, contained scrolling and reachable controls.
- T-07-SC: installed dependencies reused; no package installation or new service surface.

## Acceptance Boundaries

Native OS input-method composition, actual browser 200% zoom, touch/software-keyboard interaction and assistive-technology judgment remain assigned to Plan 07-10 human review. Browser resizing and synthetic composition events do not establish those platform judgments. COMMENT-01 remains open until the full phase verifier and human review. Phase 5 deferrals 999.9–999.12 and Phase 6 native follow-up 999.13 remain unchanged.

## Known Stubs

None. Empty state values represent live controller states; all rendered conversation content remains wired to the authorized controller. No new network endpoint, schema or trust boundary was introduced.

## Self-Check: PASSED

All four listed commits are ancestors of the recorded final product head; created test and both execution/completion documents exist. The measured commit ledger contains four commits and realized diff cost is 16,701 estimated tokens (characters divided by four, rounded up).
