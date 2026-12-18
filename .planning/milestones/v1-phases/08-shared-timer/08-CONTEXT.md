# Phase 8: Shared Timer - Context

**Gathered:** 2026-11-02
**Status:** Ready for UI design and planning

<domain>
## Phase Boundary
A facilitator runs one shared board timer. Participants see consistent remaining time, including after refresh, late join and service restart. Requirement TIMER-01.
</domain>

<decisions>
## Implementation Decisions

### Control and ownership — user accepted all four
- D-01: Any effective Owner or Editor can start; Viewers watch.
- D-02: One shared timer per board.
- D-03: Any Owner or Editor can pause, resume, adjust or stop it. Competing actions follow existing conflict rules; no silent merging or stale overwrite.
- D-04: The timer continues if its starter leaves; another Owner or Editor can manage it.

### Duration and actions — user accepted all four
- D-05: Presets 1, 5, 10 and 15 minutes; custom duration 1 second through 24 hours; default 5 minutes.
- D-06: Pause preserves remaining time; Resume continues that value for everyone.
- D-07: Provide +1 minute and custom remaining-time adjustment while running or paused, preserving running/paused status.
- D-08: Stop ends the countdown and retains a compact finished state. Explicit Restart uses the original duration. Expiry also requires explicit Restart.

### Display and continuity — user accepted all four
- D-09: Compact header countdown for all participants, also visible during presentations. Controls in a small responsive popover.
- D-10: Expiry produces a brief visual highlight and persistent compact “Time’s up” state. Completion sound is optional, off by default, with individual participant preference.
- D-11: Restore the same server-backed timer after refresh, late join or service restart, accounting for elapsed time. Late joining does not replay an earlier completion sound.
- D-12: During connection loss continue local countdown with a small connection-warning indicator, disable mutations, then synchronize on reconnection. Canceled/failed controls require a new click.

### Implementation discretion
Reuse established compact controls, logo-derived tokens, authenticated board capabilities, durable storage, exact operation reconciliation and explicit conflict handling. Resolve technical synchronization, safe numeric boundaries and test mechanisms during research. Preserve existing Phase 5/6 and 999.16 deferrals.
</decisions>

<code_context>
## Existing Code Insights
### Reusable Assets
- `src/header/Header.tsx` and `PresentationControls.tsx`: header and fullscreen control integration.
- `src/header/MenuIcon.tsx`, `ParticipantTooltip.tsx` and existing tokens: compact accessible controls.
- `server/boards/presentation.ts`, `collaboration.ts` and reservations: authenticated shared activity and conflict patterns.
- `server/boards/comments.ts`: durable operation receipts and current role checks.
### Established Patterns
Server-confirmed state, private local intent, no automatic replay after authority changes, effective Owner/Editor authorization and Viewer read-only behavior. Synthetic browser fixtures with serialized cross-engine testing.
### Integration Points
Header/fullscreen layout, board runtime lifecycle, authenticated service routes, SQLite migration/backup/restore, collaboration updates and role/account invalidation.
</code_context>

<specifics>
Compact low-clutter UI is a previously established preference. Use tooltips and icon controls where suitable; retain explicit accessible names. The timer must not obscure canvas content or force presentation participation.
</specifics>

<deferred>
## Deferred Ideas
Multiple simultaneous timers and additional facilitation capabilities are outside this phase. Existing backlog items remain unchanged.
</deferred>

## Native review refinements — 2026-11-06

User feedback supersedes the earlier presentation details of D-05/D-08/D-09/D-10:
- Group facilitation controls into a compact tools area, using icons and accessible tooltips; keep active countdown numbers visible.
- Use one custom minutes field for duration and adjustment; remove presets and separate hours/seconds fields. Fractional minutes remain available within the existing server duration limits.
- On confirmed completion, show a dismissible, subtly animated notice centered over the canvas. Respect reduced motion and preserve the no-replay rule for late joins/reconnection.
- Notify connected participants when a new shared timer starts.
- Return the timer trigger/setup to its idle appearance after stop/expiry. Retain explicit restart of the previous duration as a secondary action.
- Native review also reported nonworking mind-map child/sibling perimeter buttons and missing node text formatting. Repair and verify these regressions before the next handoff.

These refinements do not change timer persistence, authorization, conflict or receipt contracts. Phase 8 remains pending revised native acceptance.
