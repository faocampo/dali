# Phase 6 — UI Review

**Audited:** 2026-10-20
**Baseline:** [06-UI-SPEC.md](06-UI-SPEC.md) (approved UI contract, including both native-review amendments; latest amendment takes precedence).
**Screenshots:** Existing synthetic captures inspected; no new captures. Seven images reviewed from ignored `.gsd/native-acceptance-polish-final/`. The standard 1440×900 / 375×812 / 768×1024 capture set was not produced by this audit.
**Interaction captures:** off for this audit. Existing post-interaction captures were inspected; no interaction driver was launched.

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| Copywriting | 3/4 | Disabled peer actions retain an invitation to Follow without explaining unavailable camera state. |
| Visuals | 3/4 | Compact hierarchy is clear; an avatar tooltip overlaps invitation text in the supplied capture. |
| Color | 3/4 | Idle decoration fades identifying initials together with the avatar. |
| Typography | 3/4 | Follower-count text is 10px, below the amended 12/13/14px compact type palette. |
| Spacing | 3/4 | Fullscreen controls fit at 320px; ordinary header still clips the Share control's left boundary in the overflow capture. |
| Experience Design | 3/4 | Explicit follow/leave/recovery states are present; disabled-peer explanations and tooltip dismissal remain limited. |

**Overall: 18/24**

Scores describe the inspected surfaces and source. No Phase 6 task-blocking defect was established in this bounded review. The findings below are WARNINGs; they do not establish whole-product acceptance or reopen deferred Phase 5 implementation scope.

## Top 3 Priority Fixes

1. **Explain unavailable peer cameras** — A disabled avatar still promises Follow and cannot receive keyboard focus. Associate a readable “View unavailable” reason with that identity, exposed through an accessible non-disabled description mechanism. Preserve the avatar-only design. See `src/header/Participants.tsx:109–115,129–134`.
2. **Preserve idle identity contrast** — Fade the decorative ring/background independently of initials, leaving the text at full ink contrast. See `src/header/participants.css:59`.
3. **Use the compact metadata size for follower counts** — Replace the 10px badge type with the existing 12px metadata token; recheck badge bounds for multi-digit counts and native zoom. See `src/header/participants.css:64`.

## Detailed Findings

### Pillar 1: Copywriting (3/4)

**WARNING C1:** `src/header/Participants.tsx:109–115` renders “Follow {Name} · {role}” even when `cameraSessions` is empty and the button is disabled. The roster at lines 129–134 has the same missing reason. This conflicts with the contract's requirement for a readable explanation of unavailable actions. Add a state-specific reason while keeping names and roles available.

The amended short Present/Join/Leave labels and compact retry affordance are coherent. `src/header/PresentationControls.tsx:39–45,58–62` supplies full-screen explanation, action-specific cancellation, retry association and explicit exit. The inspected refused-entry and exit-recovery images use distinct, actionable copy. Removal of the old persistent following strip and always-present People label follows the amended contract.

### Pillar 2: Visuals (3/4)

**WARNING V1:** In `presentation-native-review-f19bd-eeps-the-invitation-aligned-prod/clean-invitation.png`, the dark peer tooltip covers part of the invitation announcement. The invitation itself remains aligned and Join stays visible. `src/header/ParticipantTooltip.tsx:11–16` bounds tooltips to the viewport but does not consider adjacent notices. Prefer an alternate placement when the preferred rectangle intersects an active status group; verify hover and keyboard focus independently.

The inspected follower-count and 320px fullscreen images show a clear canvas focal point, compact white control surfaces and violet eye badges. `src/header/Participants.tsx:93–119` prioritizes the followed peer, limits visible peers to three/two and adds conditional overflow. `src/header/AccountMenu.tsx:18–21` owns the single current-account avatar. Icon actions retain accessible labels.

### Pillar 3: Color (3/4)

**WARNING K1:** `src/header/participants.css:59` applies opacity `.55` to the entire idle avatar, including its 12px initials. With the declared ink on a white header, the composited ink-to-white ratio is approximately 4.08:1; the subtle avatar background changes the exact rendered ratio. This is a code-derived contrast concern, not a measured idle screenshot. The contract explicitly requires preserved contrast when Idle decoration fades. Keep initials opaque and reduce only decoration.

The stylesheet uses the existing violet, white, ink and warning tokens. Principal accent roles are active avatar fill/eye, follower badge, Present, Join, invitation icon, fullscreen controls and focus. These roles fit the amended styling; old neutral-Present restrictions are superseded. Seven inspected images show accent concentrated in controls with the canvas dominant. Exact 60/30/10 area distribution was not measured and is not asserted. Legacy cursor/skeleton literals remain in lines 37–42; this audit does not classify those inherited values as new Phase 6 defects.

### Pillar 4: Typography (3/4)

**WARNING T1:** `src/header/participants.css:64` uses `600 10px/1.2` for follower counts. The amended compact palette is 12/13/14px. The supplied `followers.png` shows a legible but notably tiny count compared with surrounding avatar initials. Use the metadata token and verify multi-digit counts.

Source distribution for the scoped chrome is 10px badge, 12px metadata/avatar/tooltip, 13px presentation and follow notices, 14px explanations, 16px roster names, and 20px roster heading; weights are 400 and 600. The 13px compact control size is explicitly permitted by the amendment. The existing 22px cursor marker is an icon-like glyph outside the new chrome type contract. Long-text captures preserve compact controls; they do not independently prove visibility of the full name because the tooltip is closed.

### Pillar 5: Spacing (3/4)

**WARNING S1 — inherited boundary:** `follow-me--06-06-01-E1-overflow-prod/E1-overflow-320.png` shows the Share board button's left edge extending beyond the viewport. Peer avatars and the current account remain visible. `src/header/Header.tsx:135–140` composes Share, presentation, peers and account in one actions region, while `src/header/participants.css:84–89` only reduces peer gaps and hides the Present word. Retain this evidence under the existing global-header/Phase 5 overflow deferral; when that item is resumed, wrap the full action row and verify every target's viewport bounds. This review does not attribute the inherited defect to the new overflow logic.

New control targets have 44px minimum dimensions. The stylesheet uses 4/8/12/16px local spacing, 16px viewport gutters, 8/12/16px radii, and token shadows. The amendment permits compact 12px spacing. `src/header/participants.css:4,52,75,79` vertically stacks right-aligned notices and bounds fullscreen controls. The inspected E4 long-text 320px image keeps Leave inside the viewport. Badge optical offsets and borders are geometry details rather than unexplained layout-scale substitutions.

### Pillar 6: Experience Design (3/4)

**WARNING X1:** `src/header/ParticipantTooltip.tsx:18–25` registers placement on hover/focus/resize/scroll but no keyboard dismissal. `src/header/participants.css:69` sets `pointer-events:none`. A focused tooltip therefore remains above adjacent content until focus moves, and pointer travel into the tooltip cannot hold it open. Provide Escape dismissal that resets for the next activation and test persistence/placement where names are long. This is source-derived, with the overlap supported by V1's capture; no new keyboard replay was performed.

C1 also affects discoverability: disabled avatars are skipped by keyboard navigation. Preserve an accessible explanation without enabling a nonfunctional Follow action.

State coverage in inspected source includes compact loading/retry, empty peers, conditional overflow, pending camera follow, starting/joining cancellation, successful participation, stale/failed presentation notices and exit recovery. `src/header/PresentationControls.tsx:16–26` manages mode focus, and lines 58–62 retain Exit after logical termination. The supplied recovery image shows “Full screen is still open” plus Exit, rather than an active Following/Presenting claim. Destructive confirmation is inapplicable to the immediate reversible session actions.

The native acceptance amendment records explicit human passes in the prepared Chromium windows on macOS for fullscreen, live edits, navigation/exits, physical trackpad, native 200% zoom, keyboard/tooltips and deliberate participation. These recorded passes are retained. Native Firefox/Safari human review, physical-touch coverage and other unresolved device/platform items keep their prior scope. Firefox/WebKit automated runs in progress during this audit are not counted as completed evidence here.

## Evidence Coverage and Limits

The seven inspected existing captures were:

- `presentation-native-review-f19bd-eeps-the-invitation-aligned-prod/clean-invitation.png` — aligned invitation and overlapping hovered tooltip.
- `follow-me--06-06-01-E1-long-text-prod/E1-long-text-320.png` — narrow avatar header, tooltip closed.
- `follow-me--06-06-01-E1-overflow-prod/E1-overflow-320.png` — narrow header with two visible peers; this image alone does not exercise the +N roster.
- `presentation--06-06-02-E4-long-text-prod/E4-long-text-320.png` — joined fullscreen with reachable Leave.
- `collaboration-review-revie-91e58-eduplicated-follower-counts-prod/followers.png` — account follower badge and peer/current-account separation.
- `presentation--06-06-02-E5--87914-ed-fullscreen-exit-recovery-prod/state.png` — injected exit refusal with compact recovery.
- `presentation--06-06-02-E3-error-mocked-fullscreen-refusal-prod/refused.png` — injected entry refusal with retry.

All are synthetic local evidence under the directory named above. Git ignore coverage was verified before inspection (`.gitignore:22` ignores `.gsd/`). No images were copied or captured, so no new screenshot-storage gate mutation was needed. Read-only detection returned no responding service on ports 3000, 5173 or 8080. The active parent-owned test fixture and native review processes were left untouched.

Source and screenshot evidence are complementary: screenshot file names are not proof that every state assertion passed. This audit does not claim native 320px OS fullscreen, spoken assistive-technology acceptance, completed aggregate browser regression or production behavior. Phase 5 verification remains deferred under 999.9–999.12. The final verification owner must record the completed candidate-specific test results separately.

Registry check: no `components.json`; the contract declares no third-party registry blocks. Registry-source inspection is inapplicable.

## Files Audited

- [06-UI-SPEC.md](06-UI-SPEC.md) (approved design and latest native amendments).
- [06-CONTEXT.md](06-CONTEXT.md) (follow/presentation decisions).
- [06-06-SUMMARY.md](06-06-SUMMARY.md) (24 UI-pair evidence and historical limits).
- [06-07-PLAN.md](06-07-PLAN.md) (bounded automated and human acceptance obligations).
- [06-ACCEPTANCE.md](06-ACCEPTANCE.md) (current human report and historical execution evidence).
- [Participants.tsx](../../../../src/header/Participants.tsx) (peer actions, overflow, announcements and status positioning).
- [PresentationControls.tsx](../../../../src/header/PresentationControls.tsx) (invitation, mode controls and recovery).
- [ParticipantTooltip.tsx](../../../../src/header/ParticipantTooltip.tsx) (accessible descriptions and viewport placement).
- [participants.css](../../../../src/header/participants.css) (chrome layout, color, typography and responsiveness).
- [AccountMenu.tsx](../../../../src/header/AccountMenu.tsx) (current identity and follower count).
- [Header.tsx](../../../../src/header/Header.tsx) (composition and adjacent controls).
- [tokens.css](../../../../src/styles/tokens.css) (palette, typography and spacing tokens).

**Recommendation count:** 3 priority fixes; 2 additional Phase 6 recommendations (tooltip placement and dismissal); 1 retained inherited spacing recommendation. No implementation changes or requirement-status changes were made by this review.
