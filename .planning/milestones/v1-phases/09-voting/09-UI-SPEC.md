---
phase: "09"
slug: voting
status: approved
approved: "2026-11-06"
shadcn_initialized: false
preset: none
created: "2026-11-06"
---

# Phase 9 — Voting UI Design Contract

## Authority and Scope

Implements D-01–D-12 in [09-CONTEXT.md](09-CONTEXT.md) (twelve accepted voting decisions), corroborated by [09-DISCUSSION-LOG.md](09-DISCUSSION-LOG.md) (accepted recommendations), and VOTE-01–VOTE-04 in [REQUIREMENTS.md](../../v1-REQUIREMENTS.md) (approved acceptance requirements). Presentation choices below are researcher defaults within those decisions. Product behavior takes precedence over visual defaults.

Sources inspected on 2026-11-06: [DESIGN.md](../../../../DESIGN.md) (logo-derived visual system), [tokens.css](../../../../src/styles/tokens.css) (canonical semantic values), [Header.tsx](../../../../src/header/Header.tsx) (Board tools composition), [timer.css](../../../../src/header/timer.css) (compact tools and popovers), [PresentationControls.tsx](../../../../src/header/PresentationControls.tsx) (explicit participation and fullscreen controls), [selection-summary.ts](../../../../src/canvas/selection-summary.ts) (canvas identity and visibility), [08-UI-SPEC.md](../08-shared-timer/08-UI-SPEC.md) (accepted timer contract and native amendment), and [07-UI-SPEC.md](../07-entity-comments/07-UI-SPEC.md) (entity panel, anchor and focus conventions). Existing acceptance deferrals remain unchanged. The final visual output and Impeccable audit remain phase-closure work.

## Design System

| Property | Value |
|---|---|
| Tool | none; existing manual application CSS tokens |
| Preset | Not applicable |
| Component library | Existing React components and native HTML semantics |
| Icon library | Existing MenuIcon SVG conventions; add a ballot/check glyph within that family |
| Font | var(--dali-font), locally bundled Dali UI / Inter |
| Initialization decision | Retain approved existing system; shadcn installation would change the accepted scope |
| Deferred system | Astryx remains backlog 999.15 |

No packaged component inventory is claimed. Reuse the Board tools group, tooltip behavior, native form controls, existing dialog focus/return behavior and canvas overlay transforms. Validate any new primitive against these contracts. No component or registry download is required.

## Spacing Scale

| Token | Value | Usage |
|---|---|---|
| --dali-space-1 | 4px | Icon-to-count gap, tightly related controls |
| --dali-space-2 | 8px | Row gaps, panel anchor offset, field inset, row vertical padding and subordinate group inset |
| --dali-space-4 | 16px | Panel padding and viewport gutters |
| --dali-space-5 | 24px | Setup section separation |
| --dali-space-6 | 32px | Empty-state vertical padding |
| --dali-space-7 | 48px | Available large section spacing; no forced blank space |

Use 40×40px compact header targets with fine pointers, 44×44px minimum with coarse pointers; voting row buttons and form fields are 44px high on all pointers. The visible glyph is 18px; target size remains independent of glyph size. Use existing 8px control, 12px panel and 16px dialog radii. Structural dimensions: 360px panel width, 440px confirmation maximum width, 16px outer gutters. These dimensions do not extend the spacing token scale. Existing Board tools container geometry stays inherited.

## Typography

Exactly three sizes and two weights for new voting chrome. Authored card text and existing neighboring controls retain their established styles.

| Role | Size | Weight | Line height |
|---|---|---|---|
| Supporting copy, state labels | 12px | 400 | 1.5 |
| Body, labels and controls | 14px | 400 | 1.5 |
| Counts, primary action labels | 14px | 600 | 1.5 |
| Panel/dialog heading | 16px | 600 | 1.25 |

Vote counts, allowances and ranks use tabular numerals. Counts remain 14px; hierarchy comes from weight and placement. Card labels use at most two visual lines with a keyboard/touch-accessible full label disclosure; accessible button names always contain the full label. Explanations and errors wrap with overflow-wrap:anywhere. Numeric fields never silently truncate a value.

## Color

The 60/30/10 allocation describes approximate voting chrome balance, excluding authored canvas content; accent is an upper visual budget.

| Role | Value | Usage |
|---|---|---|
| Dominant (60%) | --dali-surface #FFFFFF | Main voting panel, dialog, card rows |
| Secondary (30%) | --dali-surface-subtle #F4F1F8 | Setup summaries and quiet state areas |
| Accent (10%) | --dali-accent #6840E8 | Start voting, Join voting, focused controls and active voting tool |
| Accent ink / tint | #4E2AA5 / #EEE8FF | Personal selected-vote badges and active tool background |
| Text / secondary text | #171126 / #6B6179 | Primary content / metadata |
| Divider / field boundary | #E4DEEB / #91859F | Row separation / form boundaries |
| Warning | #865900 on #FFF4DA | Disconnection and unconfirmed-operation status |
| Destructive | --dali-danger #B12D52 | Cancel-session confirmation action |
| Error | --dali-danger #B12D52 on #FFF0F4 | Validation or failed-action message, accompanied by text |

Accent is reserved for the primary Start/Join action, active tool, own selected vote badges and keyboard focus. Add/remove vote buttons, locate-card actions, rankings, end-voting action, close and retry controls are neutral. Result totals use plum ink on white; winning cards do not receive decorative trophies or bright fills. No participant-specific colors encode voting behavior. Use existing shadows and focus tokens. Disabled controls retain readable adjacent explanations. State is always conveyed by text or accessible names as well as color.

## Layout and Interaction Contracts

### E1 — Compact voting tool and entry (D-01, D-08–D-10)

Add one ballot icon button in the existing Board tools group alongside Timer and Present. Its accessible name is Voting; expose aria-expanded and a tooltip with current status. The glyph stays the same across lifecycle states. A small neutral status dot may indicate an invitation or results, with equivalent tooltip text. The header contains no live vote totals, participant completion count, large CTA or progress bar. Keep the hit target stable during load and recovery. Writers can open setup when no active session exists. Viewers can inspect active-session status and completed results; idle inspection explains the facilitator role.

Activation opens E2, E3, E4 or E7 according to acknowledged session state and personal membership. Receiving an invitation or results never steals focus or automatically opens the panel. Closing the panel does not leave a session, end voting or discard confirmed votes. Loading, connection and failure states preserve the single trigger and route to E8. Escape closes the topmost local overlay before exiting any containing surface.

### E2 — Setup form with explicit card and participant selection (D-01–D-05)

Use a 360px nonmodal panel anchored 8px below the tool on desktop, clamped to the visible viewport with 16px gutters and a scrollable body. Header: Voting and Close voting. Sections, in order: Cards, Participants, privacy explanation. Footer: Start voting. The primary visual focus is the selected-card summary and the single Start voting action.

When opened, copy the current explicitly selected eligible objects into the draft. Eligible kinds are sticky notes, text-bearing shapes and individual mind-map topics. A selected group/container does not silently include children. Mixed selection retains only eligible objects and shows the excluded count plus the supported-kind explanation. The draft lists each eligible object once with its kind, readable label, Locate card and Remove card from session. Untitled supported objects use Untitled sticky note, Untitled shape or Untitled topic. Unsupported empty shapes remain excluded. Reopening after an explicit close retains the local setup draft within the current board/account lifetime; board/account change clears it.

Add selected cards is an explicit neutral action; it merges the current eligible canvas selection into the draft without duplicates. Selection changes alone never rewrite a populated draft. Empty selection disables that action with the selection guidance. On narrow modal layouts, Select cards on canvas closes the panel and returns focus to the canvas; reopening preserves the draft and permits Add selected cards. Start is disabled with zero eligible cards, zero invited participants, invalid allowances, unresolved membership/card data, no write access, disconnected state or pending submission.

Participants lists currently authorized Owners/Editors with labeled invitation checkboxes, initially unchecked. The facilitator participates only by selecting their own invitation and explicitly joining after start. Each checked row exposes Votes for {name}, an integer input defaulting to 5; use 1–99 inclusive as the bounded UI default. Blanks, fractions and out-of-range entries remain editable and display inline validation; preserve the attempted value and never silently clamp it. Server validation must enforce the same range. The range is an implementation-discretion default, not an additional product decision. Show the user's existing readable account label; use Participant unavailable when metadata is incomplete and disable invitation until identity/authority is resolved. Membership loading is separate from the known selected cards. Present a name filter when the roster exceeds eight people; filtering never clears selections. Display Invited: {n}, which reports setup selection only.

Start revalidates eligibility, current membership and authority. If another writer starts first, retain no competing active form: show the authoritative session and the conflict explanation. If a card was deleted or an invitee lost write access before submission, retain the draft, flag affected rows and require review before a fresh Start voting action. Successful start freezes cards, invitees and allowances. Setup closes into E3/E4 for the actor's actual join state; creation never implicitly joins the creator.

### E3 — Invitation and observation (D-03, D-04, D-08)

For an invited, unjoined writer, show Voting is open, {n} eligible cards, Your allowance: {n} votes, the privacy explanation and Join voting. Invitation is persistent in the panel; the icon tooltip announces Voting invitation. Explicit Join issues one request and transitions only after confirmation. Already-joined users resume E4 after refresh. If joining is unconfirmed, use E8 and keep voting disabled. A new arrival never receives implicit membership.

Uninvited writers see You are observing this vote and the fixed-invitation explanation. Viewers see the read-only observation copy. Both can inspect eligible card labels and locate cards, with no personal-ballot controls. Any currently authorized Owner/Editor can access E6 management actions irrespective of invitation or join state. Viewer mode offers no session mutations. Show no live total, voter identities, joined/spent counts, per-person status, progress percentage or “everyone finished” hint. Allowed public counts during voting are eligible cards; a joined participant can additionally see their own allowance, own votes and own remaining count. Facilitator management never unlocks other ballots.

### E4 — Personal ballot panel (D-06–D-08, D-12)

Panel header: Voting and Close voting. Under it, show {remaining} of {allowance} votes remaining followed by Only you can see your votes until voting ends. The personal remaining count and card list are the visual focus. A semantic list uses frozen session order during voting; receiving edits or casting votes never sorts it by other participants' activity. Each row contains an eligible-card label/locate action, Own votes: {n}, Remove vote and Add vote buttons. Screen-reader labels include the full card label, action and confirmed own count. Multiple votes on one card use the same add control repeatedly within the allowance. Add is disabled at zero remaining; Remove is disabled at zero own votes. An exhausted allowance keeps removals available and shows the documented all-votes-placed copy.

Keep confirmed numbers unchanged until the server acknowledgment arrives. A pending row displays Saving vote… and a stable-size spinner/status slot; block all further ballot mutations for this account/session until that outcome is known, while retaining reading, locating and canvas editing. A confirmed removal updates the row and remaining allowance together. A rejected request preserves acknowledged values and supplies an explicit fresh action after reconciliation. No optimistic number, animation, toast or accessibility announcement may imply an unconfirmed vote is saved. Participants may stop with votes remaining; there is no required Submit ballot or Finish all votes step.

Canvas editing and moving remain ordinary operations outside vote hit targets. Closing the panel or changing selection never casts, removes or submits anything. Changes to a card's text update its label without changing its identity or eligibility. If a currently eligible card becomes visually empty, retain its frozen eligibility and use the appropriate Untitled fallback.

### E5 — Canvas badges, deletion, undo and locating (D-10–D-12)

While voting is open and the panel is open, render a compact ballot badge on visible eligible cards. Joined participants see their own confirmed count, explicitly named Your votes: {n}; observers see only Eligible card. Avoid adding plus/minus buttons to every canvas object: badge activation opens/focuses that card's E4 row. When the panel closes, hide active-voting badges to return space to editing. After completion, opening E7 shows total badges; closing it hides them locally while results remain available through E1.

Anchor badges to the lower-right visible object bounds with 8px offset, leaving the existing upper-right comment marker and native resize handles usable. Use the existing canvas transform, never persisted screen coordinates. Maintain 40px fine-pointer / 44px coarse-pointer hit regions; overlapping badges prioritize the selected object deterministically. The list always provides an accessible alternative. Hide anchors for offscreen or locally collapsed descendants; no child votes are painted onto a parent. Locate reveals the exact eligible card in the local view, expands a local collapsed ancestor if needed, and pans/zooms enough to show the card above controls; reduced motion makes this immediate. It does not alter shared card geometry or silently leave a followed presentation. If following prevents local navigation, offer the existing explicit Stop following action before locating.

On a provisional local deletion, suppress unsafe vote interaction for that card and show Checking card availability…; only authoritative deletion confirmation refunds votes. Then remove the card's active ballot controls, update the participant's own remaining allowance and announce only their own refund. Never expose how many votes were refunded to others. Undo restores eligibility after authoritative confirmation, with zero restored ballots; show the recast explanation. A rejected/rolled-back deletion restores the last authoritative state without fabricating a refund. If every eligible card is deleted, keep the session active with the no-remaining-cards state and retain management actions; never end automatically.

After voting ends, a subsequently removed card retains its final count/rank with Deleted card as its label. Render it as a non-locatable row with the deletion explanation; no stale title disclosure is needed. Completed results never change totals in response to later document deletion. Restored available cards can regain their locate action after authoritative availability is known.

### E6 — End and cancel confirmations (D-01, D-09)

Writers see a quiet Manage voting disclosure at the bottom of the panel, containing End voting and Cancel voting. These are secondary controls while the ballot is open. Each opens a centered modal within the active fullscreen root when applicable. Title, consequence text and two explicit actions are required. Initial focus is Keep voting. Contain Tab/Shift+Tab; Escape acts as Keep voting before submission. Backdrop click must not confirm an action.

End voting confirmation explains finality and reveal to everyone with board access, without disclosing participation or spending statistics. Confirm action: End and show results. Cancel voting confirmation explains that ballots will be discarded with no results; confirm action: Cancel voting, styled danger. Submission disables duplicate actions and displays Ending voting… or Canceling voting…. A dismissed pending dialog never cancels an issued request: E8 tracks its receipt and prevents contradictory mutations. After a definitive failure, return to the latest authoritative session and require fresh intent. If another writer ends/cancels first, close the stale confirmation and show that confirmed outcome. Confirmed end opens E7 only for the actor; others receive a polite results-available notice without focus capture. Confirmed cancel clears ballot UI and displays Voting canceled; no totals appear.

### E7 — Completed ranked results (D-09–D-11)

All authorized board readers can open Voting results after confirmed end, including after refresh. Use the same compact panel. Primary focus: ranked rows with readable card label, aggregate vote total and Locate card. Include cards with zero votes. Sort descending by total; ties share competition rank (1, 1, 3), and frozen session order breaks visual ordering within a tie. Accessible row names explicitly say Rank {rank}, {label}, {n} votes. Total badges on available eligible cards match the list and are named Total votes: {n}. Display no individual voter names, personal-ballot breakdown or attribution tooltip.

Zero total votes renders the No votes were cast summary above eligible-card rows at rank 1 and zero votes. A session with no remaining cards and no retained result rows uses the no-result-cards empty state. Pending results never briefly render a false empty list or zero totals. Missing card text uses the kind fallback; authoritative deletion uses Deleted card. Deleted rows retain their count/rank but have no locate action. Movement, editing and comments remain available after voting.

Writers receive a neutral New voting session action below results. It deliberately opens a fresh E2 draft with current explicit selection and unchecked participants; starting the new session uses fresh allowances and votes. Viewers have no restart action. Do not invent a history browser or promise deletion of prior completed records; durable-session/history storage is research-owned. Keep the completed view available until a new session actually starts, with Back to results while preparing its draft.

### E8 — Loading, receipt recovery, access and lifecycle feedback (D-12)

Loading reserves the icon and panel frame, shows Loading voting… and disables mutation. Do not infer idle, joined, allowance or results until the corresponding authorized data is known. Partial metadata can use label fallbacks; missing ballot/session authority blocks dependent actions. Failed fetch shows the load-error copy and Retry loading. Known authorized content may remain visible with an explicit stale/connection label while disconnected; mutation stays disabled.

Distinguish three outcomes: pending acknowledgment (Saving…), unknown outcome (Checking…), and confirmed failure (Could not save…). Unknown outcomes retain exact-operation reconciliation and a Check status action; that action queries the original receipt and never casts a new vote. Refresh resumes server-confirmed membership and ballots. Reconnection alone never resubmits an unconfirmed mutation as fresh intent. If a request is confirmed unapplied, render the latest authoritative ballot and ask for a new deliberate action. Keep old pending work scoped to the original board, account and session; changing any of these removes its visible UI and prevents delivery into the new scope.

Loss of writing permission removes mutation controls immediately after access revalidation, while continued read authority permits observation/results. Loss of board access clears protected labels, ballots, counts and overlays and yields to the existing access boundary. Reconnect revalidates current access before showing protected data. A session ended/canceled while offline wins over stale personal controls. Announce state transitions once through a polite live region; never broadcast other participants' votes, identities or counts. Errors are local to the panel, wrap, and remain until resolved or explicitly dismissed where safe.

## Responsive, Fullscreen and Accessibility Contract

| Viewport | Required composition |
|---|---|
| 1440px | 360px anchored nonmodal panel, 16px viewport gutters; keep canvas and adjacent controls usable; list body scrolls while heading and footer remain reachable |
| 707px | Same 360px nonmodal panel, clamped horizontally; header tools may wrap as the existing header allows; no overlap with participant controls or timer popover |
| 390px | Modal sheet, width 358px with 16px gutters; full available height minus gutters, internal scrolling and sticky heading/footer; one column setup, readable wrapping rows |
| 320px | Modal sheet, width 288px; row title occupies its own line above vote controls; allowance fields remain 44px high; footer actions stack; no horizontal document scrolling |
| Fullscreen | Same session/store and surfaces mounted within the fullscreen element; use one compact tools cluster, positioned clear of presentation exit/follow controls; at narrow widths place cluster above bottom safe area and sheet above it |

Switch to the modal sheet below 600px. Match the visual viewport during software keyboard use; allow the body to scroll to every invalid field. At 200% zoom, apply the equivalent narrow layout. Avoid simultaneous tool popovers: opening Voting closes other local tool popovers with draft-safe behavior. Do not hide an existing comments draft; when the panels would overlap, comments yields its visible slot and remains recoverable by its own trigger. No new fixed header text consumes title/participant space.

Desktop panel opening focuses its heading; explicit validation failure focuses the first invalid field. Narrow sheets and confirmations use dialog semantics, accessible titles and contained focus; background is inert while modal. Desktop remains nonmodal. Close restores focus to the initiating control or the canvas host if it no longer exists. Remote updates preserve focus unless its target disappears; then focus the nearest surviving row or panel heading and announce the change. Escape closes nested confirmation, then sheet/panel; canvas shortcuts do not consume text entry or dialog keys. Enter/Space activates focused buttons; checkboxes remain native; no global single-key voting shortcut. Pointer targets never intercept drag/pan outside their bounds.

Use visible 2px violet focus outlines with 2px offset and keep them unclipped. Tooltips appear on hover and focus; full-label disclosure is reachable by keyboard and touch. Form inputs have persistent labels and errors connected with aria-describedby; counts and state summaries have explicit text. Keep normal text at 4.5:1 contrast and meaningful boundaries/focus at 3:1, verifying actual rendered colors. Respect prefers-reduced-motion: remove panel settling, spinner rotation and smooth locate animation; retain a static progress indicator and status text. Default entry may use the existing 160ms settling animation. No celebratory motion, automatic sound or per-vote broadcast is introduced.

## Copywriting Contract

| Element/state | Exact copy |
|---|---|
| Primary setup CTA | Start voting |
| Empty setup heading | Select cards to vote on |
| Empty setup body | Select sticky notes, shapes with text, or mind-map topics on the canvas, then add them here. |
| Mixed selection | {n} unsupported objects were excluded. Choose sticky notes, shapes with text, or mind-map topics. |
| Empty participant selection | Choose at least one participant to invite. |
| Empty roster | No eligible participants are available. Check board access before starting. |
| Empty roster search | No participants match this name. Clear the filter to see everyone. |
| Allowance validation | Enter a whole number from 1 to 99. |
| Setup privacy | Each participant sees only their own votes. Everyone sees totals after voting ends. |
| Setup changed | Some cards or participants changed. Review the marked rows before starting. |
| Start conflict | Another voting session has started. Open the current session to continue. |
| Invitation CTA | Join voting |
| Invitation note | Join to use your {n} votes. You can change your votes until voting ends. |
| Observer heading | You are observing this vote |
| Observer explanation | Invitations are fixed for this session. You can see the results when voting ends. |
| Viewer explanation | You can view the selected cards and final results. Voting requires an invited Owner or Editor. |
| Viewer idle | An Owner or Editor can start a voting session. |
| Personal summary | {remaining} of {allowance} votes remaining |
| Personal privacy | Only you can see your votes until voting ends. |
| Exhausted allowance | All your votes are placed. Remove a vote to move it to another card. |
| Unspent votes | You can leave votes unused. |
| No remaining cards | All eligible cards were deleted. An Owner or Editor can end or cancel voting. |
| Personal refund | A card was deleted. {n} of your votes were returned. |
| Restored eligibility | This card is eligible again. Previous votes were removed; cast your votes again if you choose. |
| End title | End voting and reveal results? |
| End body | Voting will close for everyone. Aggregate totals will be visible to everyone with board access. Votes cannot be changed afterward. |
| End confirm / dismiss | End and show results / Keep voting |
| Cancel title | Cancel this voting session? |
| Cancel body | All ballots in this session will be discarded. Results will not be revealed. |
| Cancel confirm / dismiss | Cancel voting / Keep voting |
| Cancellation outcome | Voting canceled |
| Results notice | Voting ended. Results are available. |
| Results CTA | View results |
| Results empty total | No votes were cast. |
| Results empty cards | No cards remain in these results. Start a new voting session to choose cards. |
| Deleted result | Deleted card |
| Deleted explanation | This card was deleted. Its final vote total is retained. |
| Fresh-session action | New voting session |
| Loading | Loading voting… |
| Load failure | Voting could not be loaded. Retry loading to get the latest session. |
| Load retry | Retry loading |
| Pending vote | Saving vote… |
| Unconfirmed | Your vote update is unconfirmed. Checking its status before you can vote again. |
| Unknown management/join | This action is unconfirmed. Check its status before trying again. |
| Receipt action | Check status |
| Confirmed unapplied | Your vote was not saved. Review your votes and choose again. |
| Conflict | Voting changed. Review the latest session before choosing again. |
| Offline | Connection lost. Voting is paused on this device until connection and access are restored. |
| Write access loss | Your access changed. Voting controls are unavailable. |
| Missing card pending check | Checking card availability… |
| Missing locate target | This card cannot be located yet. Check again after the canvas updates. |

Apply correct singular/plural forms: 1 card / {n} cards, 1 vote / {n} votes, 1 participant / {n} participants, 1 unsupported object was / {n} unsupported objects were. Refund zero uses A card was deleted; it never claims a returned vote. Viewer empty-results copy omits Start a new voting session. Full labels remain accessible when the visible form is shortened.

## UI Considerations

Researcher-authored explicit state requirements below are ready for the actual UI-consideration probe. The actual UI-consideration probe ran on 2026-11-06 across E1–E8: 50 applicable states, zero unclassified elements. All 50 have concrete proposed resolutions below; the user approved the contract and state coverage on 2026-11-06. The independent checker passed all seven dimensions after a bounded spacing correction. No rendered verification is claimed. The orchestrator must replace/normalize coverage rows from actual probe output. Covered means specified here, not implementation tested. No backstop or unresolved product behavior is introduced by these rows.

### Element-kind mapping for probe input

| ID | Element description | Explicit elements |
|---|---|---|
| E1 | Voting icon navigation button and lifecycle tooltip | nav, interactive-control, static-content |
| E2 | Setup form with eligible-card and participant lists, filter and allowance inputs | form, list-collection, interactive-control, static-content |
| E3 | Invitation action and observer eligible-card list with privacy guidance | interactive-control, list-collection, static-content |
| E4 | Personal ballot list with own count and add/remove controls | list-collection, interactive-control, static-content |
| E5 | Canvas badge control and locate navigation with availability feedback | interactive-control, nav, static-content |
| E6 | End/cancel confirmation form with action buttons and consequence text | form, interactive-control, static-content |
| E7 | Ranked results list with locate controls and fresh-session navigation | list-collection, interactive-control, nav, static-content |
| E8 | Recovery status content with retry and receipt-check buttons | interactive-control, static-content |

| Category | Element(s) | Status | Resolution / Reason |
|---|---|---|---|
| empty | E2 | ✅ covered | Empty card selection, invited selection, roster and filter each use their documented copy; Start remains unavailable until valid. |
| empty | E3, E4 | ✅ covered | An open session whose cards were all deleted displays the no-remaining-cards state with authorized management actions. |
| empty | E6 | ✅ covered | Confirmation always contains the current session consequence and explicit actions; unavailable session data blocks confirmation and shows E8. |
| empty | E7 | ✅ covered | Zero votes retains eligible rows with zero counts; zero result cards uses the dedicated empty state, with role-specific next action. |
| loading | E1, E2, E3, E4, E5, E6, E7, E8 | ✅ covered | Reserve surface geometry, use operation-specific pending copy and disable dependent mutations; absent authoritative data never becomes a fabricated zero/idle state. |
| error | E1, E2, E3, E4, E5, E6, E7, E8 | ✅ covered | E8 distinguishes fetch failure, confirmed unapplied action, uncertain receipt, conflict and access loss; locate failure uses its own copy; controls require fresh intent after definitive rejection. |
| populated | E2 | ✅ covered | Selected cards and checked invitation rows show readable labels, removals and per-person allowance; more than eight roster rows enables filtering. |
| populated | E3, E4 | ✅ covered | Observer list contains eligible labels only; joined ballot uses stable-order rows with confirmed personal counts and allowance-limited add/remove actions. |
| populated | E7 | ✅ covered | Descending aggregate totals, shared competition ranks and stable tie ordering; deleted rows retain totals with locate disabled. |
| partial | E2 | ✅ covered | Known cards remain readable during roster loading; unresolved identity/authority disables selection/start; invalid allowance retains attempted input and inline error. |
| partial | E3, E4, E7 | ✅ covered | Missing text uses kind fallback; missing authority or ballot state blocks dependent interaction; loading results never suggests zero votes. |
| partial | E6 | ✅ covered | Missing/replaced session or changed authority prevents confirmation and returns the user to the current known state. |
| overflow | E1, E2, E3, E4, E5, E6, E7, E8 | ✅ covered | Clamp panels/tooltips to viewport; scroll list/body content; preserve reachable heading/actions and unclipped targets at 320px and 200% zoom. |
| zero-one-many | E2, E3, E4, E7 | ✅ covered | Zero states are explicit; one row has singular labels; many rows scroll without hiding controls; zero-valued vote rows remain meaningful and visible. |
| long-text | E1, E2, E3, E4, E5, E6, E7, E8 | ✅ covered | Messages wrap, card titles use two-line visible labels with full-label disclosure and accessible names; unbroken strings wrap; buttons reflow without clipped labels. |

### Domain-specific acceptance requirements

- Privacy: inspect UI, accessible names, live announcements, DOM attributes and incoming authorized payloads for own-ballot-only state during voting and aggregate-only results afterward. Facilitator inspection uses the same privacy boundary.
- Recovery: hold a vote response, disconnect, refresh and reconnect; confirmed numbers stay distinct from pending feedback, receipt checks retain original intent, and no new vote is auto-cast.
- Deletion: concurrent delete/vote converges on authoritative availability and own refund; undo restores eligibility with recast required; completed deleted-card totals remain stable.
- Access: downgrade/revoke during setup, join, vote, pending receipt and results; authorized observation survives write loss, protected content clears on board-access loss.
- Interaction: verify keyboard focus, reduced motion, target overlap with comment markers/resize handles, canvas editing, simultaneous timer/presentation controls, fullscreen mounting and all four requested widths with synthetic content.
- Visual evidence: produce actual rendered before/after or state captures for the critical surfaces and requested Impeccable review before phase closure. Research defaults, static mockups and this draft provide no browser acceptance claim.

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|---|---|---|
| None | None | Not applicable; existing manual system retained, no shadcn initialization or third-party blocks |

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: PASS
- [x] Dimension 4 Typography: PASS
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS
- [x] Dimension 7 Inventory Provenance: PASS / not applicable with Tool: none

**Approval:** seven-dimension checker passed; actual probe confirms all 50 proposed state resolutions. The user approved the contract and state coverage on 2026-11-06, including all eight surfaces, 50 state resolutions and the 1–99 vote allowance bound (default 5). This is a design contract; implementation and rendered acceptance remain future work.

## Native review amendment — 2026-11-07

The user requests a compact voting panel with consolidated icon controls and canvas-first voting: click an eligible shape to vote and show a numbered indicator beside it. Indicator clicks must perform a meaningful voting action with feedback; all counters stay below menus. Keep a compact accessible keyboard alternative, existing private/confirmed-count semantics and explicit Join. Notify invited participants that voting is available. Keep editing available without accidental votes during drag or text editing. The header must remain a single fixed-height row, moving excess controls into an accessible overflow surface. This supersedes the earlier locate-first ballot composition; storage and authorization contracts remain unchanged. See [09-NATIVE-REFINEMENTS.md](09-NATIVE-REFINEMENTS.md) (reported outcomes, ownership and verification plan). Revised implementation and visual acceptance remain pending.

### Vote control simplification — user-requested refinement

- Show each eligible card name once as wrapping text; remove its expandable duplicate.
- Remove the Vote/Edit mode switch. Joined participants click eligible shapes to vote, drag to move, and double-click to edit. Native editing, resize and drag gestures cancel deferred click votes.
- Use one compact connected vote capsule centered below each eligible shape. A short stem anchors it to the shape; minus removes a vote and the count/plus action adds one. Confirmed votes receive violet emphasis. Use the same component in ballot rows.
- Preserve explicit Join, private counts, server confirmation, pending/uncertain disabling, permissions, keyboard labels, and overlay ordering. The compact remaining-votes status stays available.
- This amendment follows direct user feedback; revised native acceptance remains open.
