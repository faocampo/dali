---
phase: "08"
slug: shared-timer
status: approved
reviewed_at: 2026-11-04
shadcn_initialized: false
preset: none
created: 2026-11-02
---

# Phase 8 — Shared Timer UI Design Contract

Uses the twelve user-approved decisions in [08-CONTEXT.md](08-CONTEXT.md) (timer behavior contract). The user approved this contract as written on 2026-11-04, including the three surfaces and their state coverage.

## Design System

| Property | Value |
|---|---|
| Tool | none; existing application CSS tokens |
| Component library | Existing React controls and native HTML |
| Icons | Existing MenuIcon SVG conventions; timer glyph if needed |
| Font | var(--dali-font), existing bundled Dali UI font |
| Token source | src/styles/tokens.css, inspected 2026-11-02 |

## Spacing Scale

4px icon gaps; 8px compact control gaps; 16px popover padding; 24px section separation. Header controls 32px minimum height on fine pointers, 44px on coarse pointers. Popover 320px wide, clamped to viewport minus 16px on each side; internal scrolling when necessary. Controls use 8px radius, popover 12px. Targets and field labels remain reachable at native 200% zoom.

## Typography

| Role | Size | Weight | Line height |
|---|---|---|---|
| Supporting copy | 12px | 400 | 1.5 |
| Body and controls | 14px | 400 or 600 | 1.5 |
| Popover heading | 16px | 600 | 1.25 |
| Countdown detail | 20px | 600 | 1.2 |

Header countdown uses 14px semibold tabular numerals and reserved width. Display MM:SS below one hour and H:MM:SS at one hour or more. Announce state transitions, never every tick.

## Color

White dominant surfaces; subtle #f4f1f8 secondary areas; ink #171126 and muted #6b6179. Violet #6840e8 is reserved for Start/Resume/Restart, selected presets and focus. Paused uses text and icon distinction; connection warning uses #865900 with #fff4da. Color alone never conveys state. Preserve existing high-contrast focus rings.

## Surfaces and Interaction

- E1 — Header timer status/action button: idle timer entry for writers; active/paused/finished countdown visible to all authorized participants, also in fullscreen presentation. The same timer state backs both layouts. Tooltip supplies full status. Viewers can inspect state and their own sound preference, with no timer mutation controls.
- E2 — Timer control popover/form: duration presets, labeled hours/minutes/seconds inputs, Start; while active, Pause/Resume, +1 minute, custom remaining-time Apply, and Stop; finished state provides Restart. Stop produces “Timer stopped”; expiry produces “Time’s up.” Restart uses original duration. Custom adjustments preserve running/paused status and validate the accepted range. Escape/outside click closes without issuing a command; focus returns to the trigger when still available. Do not trap focus on desktop. Narrow layout stacks fields/actions and keeps them within viewport bounds.
- E3 — Inline connection/expiry feedback and personal sound setting: fixed-space connection icon with explanatory tooltip; brief 650ms completion highlight, suppressed by reduced-motion preference; persistent finished text. Sound toggle is off by default and labeled “Completion sound.” Never imply sound playback succeeded if browser policy blocks it. No completion replay on late join. Errors stay local to the controls; do not shift the countdown or canvas.

## Copywriting Contract

| State/action | Copy |
|---|---|
| Idle heading | Timer |
| Idle prompt | Choose a duration |
| Primary actions | Start timer; Resume; Restart |
| Other controls | Pause; +1 min; Apply; Stop timer |
| Paused | Paused |
| Finished | Time’s up / Timer stopped |
| Loading | Loading timer… |
| Offline tooltip | Connection lost. Countdown is estimated until reconnected. |
| Conflict | The timer changed. Review the latest time and try again. |
| Unknown command result | Timer update unconfirmed. Reconnecting to check its status. |
| Validation | Enter a duration between 1 second and 24 hours. |
| Access loss | Your access changed. Timer controls are unavailable. |

## UI Considerations

User-confirmed classification: E1 status/action, E2 popover/form and E3 feedback/preference. The following are resolved explicit acceptance criteria for each applicable surface:

- Empty: no timer does not imply loading; show writer setup entry only once server state is known.
- Loading: reserve trigger space; never show a fabricated running countdown.
- Error/partial: distinguish known estimated countdown from unavailable state; disable mutations while disconnected or authority is unknown.
- Populated: render running, paused, stopped and expired states distinctly, with a single timer per board.
- Overflow/long text: clamp popover and tooltips, wrap messages and preserve reachable controls at 320px and 200% zoom.
- Zero/one/many: one authoritative timer; multiple participants and tabs never create duplicate header timers or competing countdowns.
- Focus/motion: keyboard-visible focus; no per-second live announcements; reduced motion removes the blink; opening controls never navigates the canvas.
- Pending command: disable repeat submission; retain exact operation identity for reconciliation. A lost response may be reconciled but never blindly replayed as a new command.

## Registry Safety

No new UI packages or registries. Astryx migration remains separately deferred.

## Native review amendment — 2026-11-06

The user's latest visual directions take precedence over earlier E1/E2 completion/setup copy. E1 uses an icon tools group (Timer and Present) and one labeled custom Minutes input. Active E2 retains readable countdown numbers and current shared controls; adjustment uses minutes. Stopped/expired timers return to the idle icon and setup form, with a secondary Restart previous timer action. E3 completion is a nonmodal, dismissible canvas-centered notice with brief arrival motion and no focus capture; reduced motion removes the arrival animation. A transient start notice anchors to the timer for already-connected participants, without replay on initial load/reconnection. Existing personal sound and authority safeguards remain.
