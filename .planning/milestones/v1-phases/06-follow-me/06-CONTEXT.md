# Phase 6: Follow Me - Context

**Gathered:** 2026-10-20
**Status:** Ready for research and UI planning
**Mode:** Autonomous discussion; all three decision areas accepted by the user.

<domain>
## Phase Boundary

Participants follow another participant's viewport and return to independent navigation (FOLLOW-01). Ordinary following and explicit presentation are separate modes. Phase 5 implementation is the foundation; the user authorized proceeding with verification deferred in backlogs 999.9–999.12. Preserve those exceptions and existing evidence.
</domain>

<decisions>
## Implementation Decisions

### Ordinary following
- **D-01:** Clicking a participant's avatar starts following that person's viewport at any time during collaboration, regardless of whether they are presenting. Any participant may follow; ordinary follow targets are not restricted to presenters or writers.
- **D-02:** Different participants may independently follow different people. The single-presenter restriction applies only to explicit presentation.
- **D-03:** Manual pan or zoom immediately stops following and allows independent navigation.
- **D-04 (amended by native review, 2026-10-20):** Show an eye badge on the followed avatar and a tooltip with the participant name. Clicking that avatar again stops following and keeps the current viewport. Use one header avatar per account, names in tooltips, and a unique-person follower count on the current account avatar.

### Explicit presentation
- **D-05:** Start presenting is a separate action. It enters full screen for the presenter and hides editing controls.
- **D-06:** Only Owners and Editors can present. Viewers may follow anyone and join presentations.
- **D-07:** Only one presenter may be active per board. Other participants' Start presenting control is disabled and identifies the current presenter; the presenter must stop before another person starts.
- **D-08:** Others see {Name} is presenting with Join. Each person opts in; no automatic enrollment.
- **D-09:** Join automatically requests full screen and starts following the presenter. Full screen is part of joining, not an optional additional action.
- **D-10 (amended by native review, 2026-10-20):** Hide editing tool rails in fullscreen and keep compact Stop presenting or Leave presentation controls available. Authorized presenter edits must use normal reservations, saving and live delivery to the audience. Admission finishes pending edits; joined participants retain presentation viewing mode. Fresh write authority still governs every presenter edit.
- **D-11:** Exiting full screen ends that person's presentation participation. For the presenter this ends the presentation; for a joined participant this leaves it.
- **D-12:** When presentation ends, end presentation-linked following and keep current viewports. Ordinary avatar-based following remains independent.

### Disconnection and authority
- **D-13:** Stop following when the followed participant disconnects. If the presenter disconnects, end the presentation and release joined followers from full screen. Rejoining requires an explicit action.
- **D-14:** Preserve existing board authorization, account isolation, permission-loss handling and session expiry. Research and plans must revalidate eligibility for presenter actions and avoid exposing revoked board state.

### Agent discretion
- Choose implementation details, layout and accessible semantics consistent with existing canvas/presence controls.
- Research platform fullscreen constraints, connection identity, follow cycles, different viewport sizes and event sequencing; surface consequential gaps rather than inventing approval.
- Browser refusal of fullscreen must be handled truthfully and safely; document the required failure behavior in UI planning without claiming the browser can be forced to grant fullscreen.
</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- src/header/Participants.tsx: participant avatars, roster, connection status and focus restoration.
- src/canvas/account/presence.ts: scoped client presence state and subscriptions.
- server/boards/presence.ts and server/boards/collaboration.ts: authorized live connections and ephemeral presence transport.

### Established Patterns
- Board/account-scoped state, fresh role checks, immediate removal of disconnected participants and synthetic multi-account tests.
- Existing logo-derived UI tokens and compact canvas controls; reduced-motion and keyboard support remain applicable.

### Integration Points
- Participant avatars initiate ordinary following; canvas viewport controller applies navigation.
- Explicit presentation needs board-wide arbitration, presentation enrollment, fullscreen lifecycle and authority fencing.
</code_context>

<specifics>
## Specific Ideas

The user described familiar collaborative-board behavior: avatar click follows without presentation; explicit presentation hides controls, enters fullscreen and offers Join to others. The described behavior is the contract; no third-party implementation or branding is required.
</specifics>

<deferred>
## Deferred Ideas

Phase 5 high-concurrency stability (999.9), roster viewport overflow (999.10), text-shape measurement verification (999.11), and remaining Phase 5 acceptance (999.12) remain deferred by user direction. Phase 6 must retain these provenance limits.
</deferred>

## Native acceptance amendments — 2026-10-20

The user accepted fullscreen participation, live changes, retained viewports, physical trackpad detachment, native 200% zoom, keyboard focus/tooltips and explicit participation in the prepared Chromium review windows on macOS. This scope does not imply native Firefox/Safari human review. They explicitly confirmed no automatic enrollment/re-enrollment and no trapped or falsely active presentation after exit failure.

The accepted UI has peer avatars plus the current-account avatar, with names/roles in accessible descriptions and tooltips. Remove the redundant always-present People button; use a conditional +N avatar only when peers overflow (three desktop, two compact), retaining the keyboard-accessible peer roster. An accessible group carries participant count; loading/retry remain compact and explicit. Remove the obsolete lingering exit instruction after successful exit. During a pending exit, show concise progress; an actual refusal retains a brief truthful status and the Exit full screen action. Stack notices vertically at the right edge so they cannot shift the invitation sideways. These latest user decisions supersede older People/disclosure and exit-copy prescriptions below or above.

## User closure decision — 2026-10-21

The user explicitly accepted the scoped prepared-Chromium/macOS human review together with the final automated follow-up, deferred remaining native browser/touch checks, accepted the unavailable original early test-discovery log as a historical evidence limitation, and authorized continuing to Phase 7.

This closes active Phase 6 acceptance on product `f69d677` with test follow-up `47108b7`. The final amendments are accepted through their recorded automated checks; no new human observation of those commits is asserted. Native Firefox/Safari and remaining physical-touch coverage stay unverified in backlog 999.13. The missing original Wave 0 collection/RED output remains unavailable; test-first commits and current collected behavior evidence are preserved, and this historical claim is not relabeled as proved.

This explicit scope amendment supersedes the earlier blocking native-platform/provenance disposition for active Phase 6 completion. Both participation prohibitions remain human-confirmed. Prior failures, the unproven original WebKit metadata-request console error, UI advisories and Phase 5 backlogs 999.9–999.12 retain their recorded scope.
