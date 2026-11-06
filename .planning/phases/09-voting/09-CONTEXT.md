# Phase 9: Voting - Context

**Gathered:** 2026-11-06
**Status:** UI and storage rules approved; ready for implementation planning

<domain>
## Phase Boundary
Facilitators run bounded voting on explicitly selected cards with invited participants and individual allowances, reveal results, then continue editing and discussion. Requirements VOTE-01 through VOTE-04. Phase 8 is accepted; earlier approved deferrals remain unchanged.
</domain>

<decisions>
## Implementation Decisions

### Session setup
- D-01: Any Owner or Editor can start and manage a session; one active voting session per board.
- D-02: The facilitator explicitly selects sticky notes, text-bearing shapes or mind-map topics before starting.
- D-03: Invite selected Owners/Editors; each explicitly joins. Viewers observe, preserving the system-wide read-only rule.
- D-04: Freeze the eligible-card list and invited participants once voting starts; cancel and create a new session to change them.

### Ballot rules
- D-05: Default to 5 votes per invited participant; the facilitator can assign a different allowance to each person before starting. Allowances stay fixed during voting.
- D-06: Allow a participant to put multiple votes on the same card, up to their remaining allowance.
- D-07: Participants can add or remove their own votes until voting ends; removing a vote restores that allowance. Spending every vote is optional.
- D-08: During voting, show each participant only their own votes and remaining allowance. After voting ends, reveal aggregate totals without identifying individual voters, including to facilitators.

### Results and continuity
- D-09: Any Owner/Editor can explicitly end voting and reveal results to everyone with board access. Confirm before ending; canceling a session discards its ballots without revealing results.
- D-10: Show a compact ranked list with vote totals and matching badges on eligible cards; ties share rank. Clicking a result locates its card. Keep completed results available after refresh, with a deliberate action to start a fresh session.
- D-11: Keep cards editable and movable. Deleting an eligible card during voting removes its votes and restores those allowances. Undo restores the card’s eligibility, but voters must cast again. After voting ends, retain its result as “Deleted card” if it is removed.
- D-12: Preserve confirmed votes and the session on the server. Refresh resumes an already-joined session; newcomers must explicitly join. Disable voting while disconnected or without writing permission. Reconcile uncertain requests before allowing another vote, and never automatically cast an unconfirmed new vote after reconnecting.

### Storage rules approved on 2026-11-06
- D-13: Board copies, file exports/imports and recovery forks carry canvas content without voting sessions, ballots or results. Full operator backup/restore preserves voting state.
- D-14: Ending voting preserves aggregate results and minimal action receipts while deleting personal ballots. Canceling deletes ballots without results. Completed aggregates and minimal receipts remain for the board lifetime, with only the latest session shown. Existing backups retain their point-in-time contents.
- Approval: the user explicitly selected “Approve both storage rules.” These dispositions settle research A2 and A3; preserve their durable-data reversibility rating without requesting the same approval again.

### Carried-forward constraints and implementation discretion
- Preserve effective Owner/Editor write authorization, Viewer read-only behavior, account isolation, current access checks and existing conflict rules. A new voting capability must not grant canvas-writing authority.
- Reuse the compact icon tools space, logo-derived design tokens, accessible tooltips, restrained feedback and fullscreen support from the accepted timer/presentation UI.
- Choose implementation details, bounded numeric validation, durable schema, exact receipt reconciliation and UI measurements during research and planning. Preserve ballot privacy across all routes, live payloads, recovery and results.
- Research object deletion/undo and concurrent votes against authoritative state; do not treat an optimistic client claim as proof of committed deletion. Define confirmation, cancellation, permission-loss and recovery behavior without silently changing the accepted decisions.
- Preserve all earlier backlog deferrals including 999.16. Apply the requested Impeccable visual audit with a visual output before phase closure.
</decisions>

<code_context>
## Existing Code Insights
### Reusable Assets
- `src/header/Header.tsx` (compact Board tools group), `MenuIcon.tsx` (icons) and timer controls (responsive popovers and lifecycle feedback).
- `src/canvas/selection-summary.ts` (stable object kinds, selection and visibility) and comment anchors (entity-linked canvas overlays).
- `server/boards/timer.ts` (durable shared state, permissions, revision conflicts and actor-bound receipts).
- Existing collaboration runtime and synthetic Owner/Editor/Viewer browser fixtures (live delivery and access transitions).
### Established Patterns
Authoritative server acknowledgments, exact-operation reconciliation, explicit fresh intent after failed or canceled actions, board/account lifetime isolation and serialized browser testing.
### Integration Points
Board tools, canvas selection/overlays, authorized live collaboration delivery, durable storage and document deletion/undo, backup/restore and copying/import boundaries.
</code_context>

<specifics>
The user accepted all four recommendations in each of three areas. Ballot totals remain private during voting even from facilitators; completed results never identify individual voters. No new visual design system or dependencies are selected by this discussion.
</specifics>

<deferred>
No new feature ideas were added. Existing deferred phases and backlog items retain their approved disposition.
</deferred>

<canonical_refs>
## Canonical references
- `.planning/PROJECT.md` (product scope and constraints).
- `.planning/REQUIREMENTS.md` (VOTE-01 through VOTE-04 acceptance requirements).
- `.planning/ROADMAP.md` (Phase 9 scope and ordered delivery).
- `.planning/phases/09-voting/09-DISCUSSION-LOG.md` (accepted recommendations and alternatives).
- `.planning/phases/08-shared-timer/08-CONTEXT.md` (shared-tool conventions, including final refinements).
- `.planning/phases/06-follow-me/06-CONTEXT.md` (explicit participation and fullscreen conventions).
</canonical_refs>
