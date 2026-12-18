# Phase 9 discussion log

Date: 2026-11-06. The user replied “Accept all four recommendations” separately for each area.

## Session setup

### Session control

Accepted: Any Owner or Editor can start and manage a session; one active voting session per board.

Alternative offered: Only the session starter manages it.

### Eligible cards

Accepted: The facilitator explicitly selects sticky notes, text-bearing shapes or mind-map topics before starting.

Alternative offered: Permit any individually selectable canvas object.

### Participants

Accepted: Invite selected Owners/Editors; each explicitly joins. Viewers observe, preserving the system-wide read-only rule.

Alternative offered: Explicitly allow invited Viewers to cast votes without editing canvas content.

### Locking setup

Accepted: Freeze the eligible-card list and invited participants once voting starts; cancel and create a new session to change them.

Alternative offered: Allow the facilitator to add cards and participants during voting.

## Ballot rules

### Vote allowance

Accepted: Default to 5 votes per invited participant; the facilitator can assign a different allowance to each person before starting. Allowances stay fixed during voting.

Alternative offered: Require a separate allowance for every participant, with no default.

### Votes per card

Accepted: Allow a participant to put multiple votes on the same card, up to their remaining allowance.

Alternative offered: At most one vote per participant per card.

### Changing votes

Accepted: Participants can add or remove their own votes until voting ends; removing a vote restores that allowance. Spending every vote is optional.

Alternative offered: Votes become final immediately after casting.

### Ballot privacy

Accepted: During voting, show each participant only their own votes and remaining allowance. After voting ends, reveal aggregate totals without identifying individual voters, including to facilitators.

Alternative offered: Show live aggregate totals to everyone during voting.

## Results and continuity

### Ending a session

Accepted: Any Owner/Editor can explicitly end voting and reveal results to everyone with board access. Confirm before ending; canceling a session discards its ballots without revealing results.

Alternative offered: End automatically when everyone has spent their allowance.

### Results display

Accepted: Show a compact ranked list with vote totals and matching badges on eligible cards; ties share rank. Clicking a result locates its card. Keep completed results available after refresh, with a deliberate action to start a fresh session.

Alternative offered: Show only temporary totals on the canvas.

### Card changes

Accepted: Keep cards editable and movable. Deleting an eligible card during voting removes its votes and restores those allowances. Undo restores the card’s eligibility, but voters must cast again. After voting ends, retain its result as “Deleted card” if it is removed.

Alternative offered: Prevent editing and deleting eligible cards while voting is open.

### Refresh and connection loss

Accepted: Preserve confirmed votes and the session on the server. Refresh resumes an already-joined session; newcomers must explicitly join. Disable voting while disconnected or without writing permission. Reconcile uncertain requests before allowing another vote, and never automatically cast an unconfirmed new vote after reconnecting.

Alternative offered: Require everyone to rejoin after every refresh or reconnection.

## Storage dispositions — 2026-11-06

After reviewing the concrete portability and retention proposal, the user answered “Approve both storage rules (Recommended).” D-13 and D-14 in the context record the accepted rules. UI approval remains recorded separately.
