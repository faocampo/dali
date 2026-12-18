---
phase: "06"
slug: "follow-me"
status: approved
reviewed_at: "2026-10-20T10:21:17Z"
shadcn_initialized: false
preset: none
created: "2026-10-20"
---

# Phase 6 — UI Design Contract

FOLLOW-01 adds ordinary avatar-based following and a separately joined, single-presenter fullscreen mode. Decisions D-01–D-14 in [06-CONTEXT.md](06-CONTEXT.md) (accepted follow, presentation, disconnection and authority behavior) are binding. Visual choices below are implementation defaults within the accepted discretion. Covered states mean specified behavior; execution must provide runtime evidence.

## Native-review amendment — 2026-10-20

The user's six native-review requests supersede the earlier following-banner and duplicated-account presentation below. The implementation uses one header avatar per account; participant names appear in hover/focus tooltips. The followed avatar carries a violet eye badge and doubles as Stop following, with a 44px target and visible keyboard focus. The current-account avatar shows a unique-person follower count, including follow chains and deduplicated tabs. Disconnected participants stop contributing immediately when presence updates.

Present uses the existing 18px outlined icon family and violet-tinted action styling. Invitations keep the participant announcement and Join action concise, with fullscreen details available to assistive technology. Fullscreen uses compact controls, a presenter avatar and follower badge; joined participants see the followed avatar and Leave. Controls use existing 12/13/14px type tokens and 8/12/16px spacing. No additional package or replacement design system is introduced.

Presenter edits must be acknowledged and delivered live to viewers. Entry still finishes pending edits before admission, and joined participants remain in viewing mode. The existing authority and cancellation boundaries continue to apply. New movement regression coverage bounds snap correction to four CSS pixels across zoom levels; Alt/Option bypasses snapping.

## Sources and Scope

- [REQUIREMENTS.md](../../v1-REQUIREMENTS.md) (FOLLOW-01 and existing board authorization requirements).
- [ROADMAP.md](../../v1-ROADMAP.md) (Phase 6 sequencing and deferred verification).
- [05-UI-SPEC.md](../05-real-time-collaborative-editing/05-UI-SPEC.md) (approved manual design system, presence and accessibility conventions).
- [tokens.css](../../../../src/styles/tokens.css) (live logo-derived typography, color and spacing).
- [Participants.tsx](../../../../src/header/Participants.tsx) (existing disclosure, roster, name fallback and focus restoration).
- [participants.css](../../../../src/header/participants.css) (existing compact presence layout).
- MDN, [Element.requestFullscreen](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen) (asynchronous request, rejection and transient user activation).
- MDN, [Document.fullscreenchange](https://developer.mozilla.org/en-US/docs/Web/API/Document/fullscreenchange_event) (detecting actual fullscreen state).

Phase 5 verification remains deferred under 999.9–999.12. Phase 6 must verify its changed surfaces and viewport behavior while preserving those limits. This document supplies no whole-phase Phase 5 acceptance claim.

## Design System

| Property | Value |
|---|---|
| Tool | none; existing manual logo-derived CSS system |
| Preset | not applicable |
| Component library | Existing React/HTML shell and native BlockSuite canvas |
| Icon library | Existing MenuIcon and inline SVG conventions |
| Font | `--dali-font`, bundled Dali UI/Inter and system fallback |

Design-system gate: repository scan found no components.json; the prior approved contract explicitly retains the manual system without initialization or new UI packages. Reuse that accepted choice. Package Component Inventory is omitted because Tool is none. The source files above are reuse seams.

## Spacing Scale

| Token | Value | Usage |
|---|---|---|
| space-1 | 4px | icon/label and metadata gaps |
| space-2 | 8px | inline action gaps and compact bar padding |
| space-4 | 16px | viewport gutters, new roster row and panel padding |
| space-5 | 24px | explanatory-panel padding |
| space-6 | 32px | larger layout separation |
| space-7 | 48px | touch-friendly rows when needed |
| phase-space-8 | 64px | page-level separation if needed |

Source: existing tokens and Phase 5 contract, restricted to the Phase 6 spacing scale of 4/8/16/24/32/48/64px. Preserve existing global tokens, including the global 12px token; new roster and panel padding uses 16px. New interactive targets are at least 44×44px; avatar graphics are 32px within the target. Control/panel/dialog radii are 8/12/16px. Geometry exceptions: 1px borders, 2px focus ring and 2px focus offset. Use existing popover shadow.

## Typography

New Phase 6 chrome uses exactly four sizes and two weights; authored document typography retains its existing values.

| Role | Size | Weight | Line height |
|---|---|---|---|
| Metadata | 12px | 400 | 1.5 |
| Button/status label | 14px | 600 | 1.5 |
| Body/participant name | 16px | 400 | 1.5 |
| Panel heading | 20px | 600 | 1.2 |

Source: Phase 5 contract. Status names truncate only in compact layouts, with full accessible text and a focus/hover tooltip. Explanations wrap. Action labels wrap and increase control height.

## Color

The approximate chrome balance is 60% workspace, 30% surfaced controls and 10% accent; canvas objects are excluded.

| Role | Value | Usage |
|---|---|---|
| Dominant (60%) | `--dali-workspace` #f7f6fa | workspace chrome |
| Secondary (30%) | `--dali-surface` #ffffff | roster, status strip and notices |
| Accent (10%) | `--dali-accent` #6840e8 | Join primary action, active following marker, focus ring |
| Accent soft | `--dali-accent-soft` #eee8ff | current follow target background |
| Text | `--dali-ink` #171126 | enabled text and icons |
| Supporting text | `--dali-muted` #6b6179 | role and explanatory copy |
| Warning | `--dali-warning` #865900 on #fff4da | connection/fullscreen failure notices |
| Destructive | `--dali-danger` #b12d52 | reserved for existing destructive actions; this phase introduces none |

Accent reserved for Join, active-follow indication and keyboard focus. Start presenting, Stop following, Stop presenting and Leave presentation use visible neutral buttons. Existing participant colors retain identity semantics and always accompany names/initials. Disable only unavailable actions, with a readable reason. Error notices use text and recovery actions.

## Layout and Interaction Contracts

### E1 — Participant avatars and roster (D-01, D-02, D-04, D-06)

Split the existing combined avatar/disclosure button into sibling controls: up to three visible participant avatar buttons and a separate People disclosure/overflow button. Avoid nested buttons. Each remote avatar button has accessible name `Follow {Name}` and a matching focus/hover tooltip; activation begins ordinary following. Own avatar is informational with You. Roster remote rows expose the same action through their avatar/name button. Role and Idle labels stay readable. Viewers can follow and be followed.

At narrow widths retain the compact People count disclosure; all remote follow actions remain available in its roster. Retain existing ordering and account deduplication. Popover width is min(320px, available viewport minus 32px), with internal vertical scrolling. Phase 6 changed avatar targets and follow labels must remain reachable; the pre-existing deferred overflow failure retains its backlog provenance.

Selected target has a soft accent background and text Following. Choosing a different target replaces the ordinary follow target; it never enrolls the user in presentation. Ordinary following changes only the viewport. Editing eligibility remains governed by existing role/reservation controls.

### E2 — Ordinary follow status (D-03, D-04, D-12, D-13)

Show a compact status strip beneath the header, aligned right with a 16px gutter: `Following {Name}` and Stop following. Reserve layout space so it does not cover header actions. Canvas remains the dominant surface. Starting follow closes the roster and moves focus to Stop following. Its visible button remains available while following.

Stop following immediately detaches remote viewport application, keeps the current center and zoom, and restores focus to the initiating avatar if mounted, otherwise the People disclosure. Manual canvas pan or zoom detaches before processing that gesture, then applies the user's gesture normally. This includes mouse/touch/keyboard canvas navigation and zoom controls. Browser page zoom and scrolling a roster are separate events and must not be misclassified as canvas navigation.

Programmatic camera updates and resize do not trigger manual-detach behavior. Remote viewport updates never steal keyboard focus or emit continuous live announcements. When the target disconnects, detach, keep the current view and announce the target-left copy once. Reappearance requires a fresh avatar activation. Presentation start/end by any participant does not change an ordinary avatar-based subscription by itself.

### E3 — Presentation action and invitation (D-05–D-09)

Place Start presenting in the header beside presence controls for effective Owners/Editors. Viewers receive a readable role explanation in the People panel. When another presenter is active, keep Start presenting visibly disabled with `{Name} is presenting` as its associated reason. Resolve simultaneous start attempts using authoritative ownership; show success only to the winner.

Everyone else sees one nonmodal invitation strip beneath the header: `{Name} is presenting` and Join. The invitation must not move the user's viewport or take focus. A person using ordinary follow may see both E2 and E3 in one wrapping strip with clearly separate action groups.

Join's description says it enters full screen. Invoke the browser request from that deliberate activation. While the attempt is pending, show Joining presentation… and Cancel joining; disable repeated Join submissions. Start uses Starting presentation… and Cancel presentation start. Pending operations may show temporary fullscreen with the compact status and the corresponding action-specific cancellation control while server confirmation completes.

Declare the mode active only after actual fullscreen success and current authoritative presentation confirmation. Refusal, unsupported fullscreen, stale presentation or denied authority rolls back the pending mode and any provisional presenter ownership. Preserve the current viewport, recover the normal permitted shell and show the specific failure copy. Cancel and later stale responses cannot activate the mode. There is no automatic retry; another deliberate click is required.

### E4 — Active fullscreen presentation (D-05, D-09–D-12)

Fullscreen root contains the canvas and a persistent compact top-right control strip inside 16px safe gutters. Presenter sees `Presenting` and Stop presenting; joined participant sees `Following {Name}` and Leave presentation. Keep these controls visible while idle. Hide editing toolbars, formatting panels, object editing affordances and mutation shortcuts for both roles. Finish an active local text-edit session through the existing safe editing lifecycle before activation; preserve pending changes and existing save/recovery semantics.

Presenter retains pan/zoom navigation and publishes its camera. Joined participants receive the presenter's camera. On explicit leave/stop, detach the relevant subscription first, request fullscreen exit, keep the current viewport and restore the ordinary shell when allowed by authority. Ordinary follow has its own mode; ending a presentation releases only presentation-linked following.

For a joined participant, deliberate canvas pan or zoom performs Leave presentation, requests fullscreen exit, and then applies the navigation gesture. This combines D-03's immediate return to independent navigation with D-11's fullscreen participation lifecycle. Browser page zoom and control-strip scrolling keep their normal browser/UI meanings. The presenter can pan/zoom continuously while presenting.

Native fullscreen exit, including browser/Escape behavior, triggers the same logical leave/stop through actual fullscreen state observation. Do not intercept or defeat the browser's exit mechanism. For a presenter, exit terminates the board presentation; joined participants are released and their clients request fullscreen exit. For a joined participant, exit affects only their participation.

Mode transitions invalidate pending callbacks and prevent old fullscreen events or stale presentation messages from restarting a session. Once stopped, re-entry always needs a new explicit action. Fullscreen request is asynchronous and requires user activation; its promise and fullscreenchange establish the real state. Source: MDN requestFullscreen and fullscreenchange references above.

### E5 — Connection, permission and mode recovery (D-13, D-14)

On detected local disconnect, stop consuming follow updates and leave presentation participation; display existing connection recovery controls with the phase-specific outcome. On presenter disconnect, end the presentation, release joined followers and request fullscreen exit. On ordinary target disconnect, use E2's detached outcome.

Role downgrade ends a presenter's authority and therefore the presentation. Viewer follow/join eligibility remains available after fresh access is established. Full revocation/account change/session expiry removes board-specific overlays and names alongside the existing protected-board replacement flow. Stop stale camera updates immediately; the replacement permission/session surface owns focus. Reconnection never silently restores follow or presentation.

If fullscreen exit fails, logical participation still ends. Keep a reachable neutral notice and Exit full screen action inside the remaining fullscreen root; instruct the user to use the browser's exit control. Never show Presenting or Following after logical termination. Access-removal content remains neutral even if the browser keeps fullscreen active.

## Copywriting Contract

| Element | Copy |
|---|---|
| Primary CTA | Start presenting |
| Remote avatar | Follow {Name} |
| Ordinary active state | Following {Name} / Stop following |
| Empty roster heading | Only you are here |
| Empty roster body | Invite someone using Share board. |
| Presence loading | People loading |
| Presence failure | People could not be loaded. Check your connection and try again. / Retry presence |
| Missing name | Participant |
| Viewport pending | Waiting for {Name}'s view… / Stop following |
| Viewport unavailable | This participant's view is unavailable. Try following them again. |
| Invitation | {Name} is presenting / Join |
| Invitation explanation | Join enters full screen and follows {Name}. |
| Start pending | Starting presentation… / Cancel presentation start |
| Join pending | Joining presentation… / Cancel joining |
| Presenter active | Presenting / Stop presenting |
| Joined active | Following {Name} / Leave presentation |
| Viewer role explanation | Owners and Editors can present. You can follow anyone or join a presentation. |
| Presenter conflict | {Name} is already presenting. Join their presentation or wait until it ends. |
| Fullscreen refused | Full screen could not start. Allow full screen in your browser, then try again. / Try again |
| Fullscreen unavailable | This browser cannot enter full screen. Use a browser that supports full screen to present or join. |
| Start failed | Presentation could not start. Check your connection and try again. / Try again |
| Join failed | The presentation could not be joined. Check your connection and try again. / Try again |
| Stale invitation | This presentation has ended. |
| Target left | {Name} left the board. You are navigating independently. |
| Presentation ended | The presentation ended. You are navigating independently. |
| Local connection lost | Following stopped because the connection was lost. Reconnect, then choose whom to follow. |
| Presenter permission lost | Your presentation ended because your editing access changed. |
| Fullscreen exit failed | Presentation participation ended. Use your browser's full screen control to exit. / Exit full screen |
| Destructive confirmation | None. Stop/leave/cancel are immediate reversible session actions and keep the current viewport. |

Try again reuses the exact failed action only while it remains eligible. Once a presentation has ended, remove Join retry and use the stale-invitation outcome. Names are plain escaped text from currently authorized presence data.

## Responsive and Accessibility Contract

- New controls use semantic buttons and lists with full accessible names. Avatar follow and People disclosure have separate keyboard stops. Tooltips appear on focus as well as hover.
- Status/invitation strips wrap into stacked groups at 320 CSS px and native 200% page zoom; reserve action width and let names truncate with full accessible text. Stop/leave always remains visible and reachable without horizontal scrolling.
- In fullscreen, allow the compact control strip to wrap; its status and actions remain inside the fullscreen root with an opaque white background. Keep pointer events limited to the strip so the canvas remains navigable.
- Use one polite live region for start, join, stop, leave, target loss and failure outcomes. Repeated viewport packets remain silent. Error messages associate with their action using descriptions.
- On success focus Stop presenting or Leave presentation. Normal exit restores the initiating header action or People disclosure; remote termination restores a stable canvas/header control. Permission replacement takes precedence.
- Use the existing 2px accent focus ring. Keep 44px minimum targets. Preserve full contrast on names and focus indicators when Idle decoration fades.
- Limit UI fade/disclosure transitions to 120ms. Reduced-motion removes interpolation and decorative transitions; camera following applies the latest coherent view without animated travel.
- Fullscreen hides editing entry points and prevents their keyboard/pointer mutation paths; ordinary follow preserves authorized editing. Finish/reservation-release behavior must be validated with an active editor.

## UI Considerations

Post-verification compiled probe completed on 2026-10-20 using `gsd-core/bin/lib/ui-consideration-probe.cjs`, invoking `proposeElements(elements)` and `analyzeCoverage(elements, resolutions)`. All five surfaces were manually classified under the autonomous kind-confirmation rule. The returned report was checked for valid items/coverage, nonzero applicable categories and exclusively explicit resolved items.

Engine result: 24 applicable element/category pairs, 24 resolved with explicit criteria, 0 backstop, 0 unresolved and 0 unclassified. The table groups the four matching E4/E5 resolutions into shared rows, yielding 20 display rows. Covered means the contract defines the state; implementation validation remains required.

| Element | Confirmed kinds |
|---|---|
| E1 | media (avatar initials), list-collection, interactive-control, static-content |
| E2 | static-content, interactive-control, nav |
| E3 | static-content, interactive-control |
| E4 | static-content, interactive-control, nav |
| E5 | static-content, interactive-control |

| Category | Element(s) | Status | Resolution / Reason |
|---|---|---|---|
| empty | E1 | ✅ covered | Only-self copy is shown only after presence resolves; loading never implies zero participants. |
| loading | E1 | ✅ covered | Reuse People loading and nonanimated placeholder rows; unknown targets cannot start following. |
| error | E1 | ✅ covered | Presence failure and Retry presence remain available; stale people are not presented as connected. |
| populated | E1 | ✅ covered | Each remote participant has an avatar follow action and role/idle text; own row shows You. |
| partial | E1 | ✅ covered | Missing names use Participant; incomplete viewport uses pending status before camera application. |
| overflow | E1 | ✅ covered | Compact disclosure gives access to all follow targets; roster scrolls within its existing constraints. |
| zero-one-many | E1 | ✅ covered | Self is informational; one remote target is directly actionable; overflow targets remain available in roster. |
| long-text | E1 | ✅ covered | Compact names truncate with full accessible name/tooltip; roster names wrap without clipping actions. |
| loading | E2 | ✅ covered | Viewport pending copy appears until a coherent target view arrives; Stop following remains usable. |
| error | E2 | ✅ covered | Unavailable/disconnected target detaches and retains current view with the matching copy. |
| overflow | E2 | ✅ covered | Follow status and stop action wrap in the reserved strip with 16px gutters. |
| long-text | E2 | ✅ covered | Target name can truncate; Stop following remains readable with full accessible status. |
| loading | E3 | ✅ covered | Explicit start/join pending state, duplicate prevention and Cancel presentation start / Cancel joining protect asynchronous admission. |
| error | E3 | ✅ covered | Fullscreen refusal, unsupported API, contention and stale invitation have distinct copy and rollback. |
| overflow | E3 | ✅ covered | Invitation and ordinary-follow groups wrap separately and remain distinguishable. |
| long-text | E3 | ✅ covered | Invitation name truncates accessibly; explanatory and error copy wraps. |
| loading | E4, E5 | ✅ covered | Logical exit detaches immediately; a failed/pending browser exit retains reachable exit controls. |
| error | E4, E5 | ✅ covered | Remote end, disconnect and permission loss remove active state; fullscreen failure retains recovery UI. |
| overflow | E4, E5 | ✅ covered | Fullscreen controls and recovery notices reflow at narrow widths with no horizontal scroll. |
| long-text | E4, E5 | ✅ covered | Status names expose full accessible text; notices and actions wrap with expanding height. |

## Planning Reconciliation

Research must bind a concrete viewport mapping and cycle-safe transport before execution: shared board coordinates, coherent center/zoom application across viewport sizes, origin/sequence fencing and a deterministic connection target per account. These are engineering choices within the accepted discretion; document them in research and plans. Follow identity must remain stable while active, rather than jumping among another person's tabs on unrelated activity; if the selected source disconnects, apply D-13 and require an explicit new follow action.

Research must preserve arbitrary participant targets, including Viewers, and prevent derived camera updates from feeding back endlessly through follow chains or cycles. It may choose transport details but must surface any proposed restriction on whom a user may follow. Viewport size differences must keep the followed center stable and provide coherent zoom without distorting authored objects; exact framing should be specified and verified with differing window sizes.

Joined manual navigation follows E4's explicit leave transition. A successful Join replaces an existing ordinary follow target with presentation-linked following; leaving keeps the current viewport and returns to independent navigation. A failed Join preserves any still-valid ordinary follow subscription. Starting presentation similarly ends the actor's prior ordinary follow after successful activation, allowing the presenter to control the shared camera. Other participants' ordinary follow subscriptions remain independent.

## Registry Safety

No registry blocks or new UI packages. Existing manual CSS and inline SVG conventions apply. Third-party registry vetting is not applicable.

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: PASS
- [x] Dimension 4 Typography: PASS
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS
- [x] Dimension 7 Inventory Provenance: PASS

**Approval:** Approved by independent checker on 2026-10-20 at 10:21:17 UTC; all seven dimensions passed. Post-verification compiled UI-consideration probe resolved all 24 applicable pairs explicitly. Runtime validation remains an execution obligation.

## Native acceptance amendments — 2026-10-20

The user accepted fullscreen participation, live changes, retained viewports, physical trackpad detachment, native 200% zoom, keyboard focus/tooltips and explicit participation in the prepared Chromium review windows on macOS. This scope does not imply native Firefox/Safari human review. They explicitly confirmed no automatic enrollment/re-enrollment and no trapped or falsely active presentation after exit failure.

The accepted UI has peer avatars plus the current-account avatar, with names/roles in accessible descriptions and tooltips. Remove the redundant always-present People button; use a conditional +N avatar only when peers overflow (three desktop, two compact), retaining the keyboard-accessible peer roster. An accessible group carries participant count; loading/retry remain compact and explicit. Remove the obsolete lingering exit instruction after successful exit. During a pending exit, show concise progress; an actual refusal retains a brief truthful status and the Exit full screen action. Stack notices vertically at the right edge so they cannot shift the invitation sideways. These latest user decisions supersede older People/disclosure and exit-copy prescriptions below or above.

## User closure decision — 2026-10-21

The user explicitly accepted the scoped prepared-Chromium/macOS human review together with the final automated follow-up, deferred remaining native browser/touch checks, accepted the unavailable original early test-discovery log as a historical evidence limitation, and authorized continuing to Phase 7.

This closes active Phase 6 acceptance on product `f69d677` with test follow-up `47108b7`. The final amendments are accepted through their recorded automated checks; no new human observation of those commits is asserted. Native Firefox/Safari and remaining physical-touch coverage stay unverified in backlog 999.13. The missing original Wave 0 collection/RED output remains unavailable; test-first commits and current collected behavior evidence are preserved, and this historical claim is not relabeled as proved.

This explicit scope amendment supersedes the earlier blocking native-platform/provenance disposition for active Phase 6 completion. Both participation prohibitions remain human-confirmed. Prior failures, the unproven original WebKit metadata-request console error, UI advisories and Phase 5 backlogs 999.9–999.12 retain their recorded scope.
