---
phase: "11"
slug: editable-mockups
status: approved
shadcn_initialized: false
preset: none
created: "2026-11-15"
---
# Phase 11 — UI Design Contract

## Design System
Use the incumbent Dali CSS tokens and native canvas objects. Tool: none; no new component library or registry. Reuse inline stroke SVG conventions and `--dali-font`. Preserve the existing application shell. Polished, colorful styling applies to inserted mockup content as well as readable previews.

## Surfaces
| ID | Surface | Contract |
|---|---|---|
| E1 | Mockups toolbar button | Single 40px icon button, screen-layout icon, accessible name and tooltip Mockups; visible focus and selected state. |
| E2 | Mockups gallery dialog | Desktop compact 360px panel next to drawing toolbar; at narrow widths use a modal sheet bounded by the viewport. Screens and Components tabs, search, close button. Two-column preview grid, one column when needed. |
| E3 | Screen cards | Blank Desktop, Tablet and Phone; starters Dashboard, Sign-in and Product list. Each card has a visual preview, concise name and dimensions. Selecting shows a larger preview with explicit Insert screen action. |
| E4 | Component cards | Screen shell, Navigation, Panel, Button, Text input, Label and Image placeholder. Preview plus short name; explicit Add component action. Target line identifies selected screen or Canvas. |
| E5 | Insertion feedback | Pending action disables repeated submission. Close gallery on success, select inserted content and return focus to canvas. Explain fallback placement briefly when needed. Failure leaves selected item and search intact. |
| E6 | Canvas mockups | Ordinary editable frame and constituent objects. Moving frame carries contents; resizing frame retains component geometry. Double-click text editing uses existing toolbar. Screen boundary remains identifiable. |
| E7 | Reuse | Existing Templates capture/preview/save path accepts screens and components; no second personal-library surface. |

## Starter appearance
White/light surfaces, deep violet navigation, violet primary actions, lavender and teal supporting color, dark readable text and restrained rounded geometry. Synthetic editable content only. Color never carries status alone. Screen sizes proposed: desktop 1280×800, tablet 768×1024, phone 390×844 canvas units. Components remain ordinary objects; no screenshot substitutes for editable content. Avoid decorative detail that obscures manipulation handles.

## Spacing Scale
Use 4, 8, 12, 16, 24 and 32px for tool UI spacing. Gallery padding16, grid gap12, icon-label gap8. Controls have at least40px target size; compact icons retain generous invisible hit areas. Narrow layout must retain close/search/tab access without horizontal scrolling.

## Typography
Gallery title16px/600/1.25; body14px/400/1.5; card label13px/400/1.4; secondary12px/400/1.5. Canvas starter typography varies by hierarchy, remains editable and uses supported installed fonts.

## Color
Use `--dali-surface`, `--dali-ink`, `--dali-muted`, `--dali-line`, `--dali-accent`, `--dali-accent-soft` and existing focus tokens for tools. Accent identifies active tab, selected card, primary insertion and focus. Preserve visible contrast for enabled controls.

## Copywriting Contract
| State | Copy |
|---|---|
| Title | Mockups |
| Search | Search mockups |
| Screen action | Insert screen |
| Component action | Add component |
| Empty search | No matching mockups. Try another search. |
| Loading preview | Preparing preview… |
| Preview failure | Preview unavailable. Choose another item or retry. |
| Inserting | Adding to canvas… |
| Disconnected | Reconnect to add a mockup. |
| Read-only | Editing permission is required to add mockups. |
| Failed insertion | The mockup could not be added. Your selection is still available. Choose Insert screen or Add component to try again. |
| Uncertain insertion | Checking whether the mockup was added… |
| Crowded viewport | Added beside existing content. |

## UI Considerations
All surfaces require automated tests and a rendered visual review before closure. Surface and state coverage approved by the user on 2026-11-15. Technical validation remains required.

| Category | Elements | Required behavior |
|---|---|---|
| Empty / zero-one-many | E2–E4 | Search zero, one and many results; retain tabs/search and expose concise empty state. |
| Loading | E2–E5 | Stable bounded preview area; no layout jump; accessible pending state and duplicate-action protection. |
| Error / partial data | E3–E5 | Failed preview never appears as a usable blank preview; retry preserves search/selection. Incomplete insertion must not produce partial visible content. |
| Overflow / long text | E2–E4 | Long names wrap within cards; tool panel scrolls internally; no offscreen actions at narrow widths or 200% browser zoom. |
| Permission / connectivity | E1–E7 | Recheck before mutation; loss while open preserves harmless browsing state and prevents insertion. Inherited uncertain-operation recovery requires reconciliation. |
| Target changes | E4–E6 | Revalidate selected screen at insertion. Removed or changed target must not silently place in a different screen. |
| Focus / dismissal | E1–E5 | Keyboard tabs and buttons; Escape closes top surface and returns focus; insertion returns canvas focus. Fullscreen portal stays within fullscreen root. |
| Movement / resize | E6 | Screen movement preserves relative child placement; boundary resize does not scale components; constituent editing remains reachable. |
| History / persistence | E5–E7 | One Undo removes insertion and Redo restores it. Save/reopen, duplicate, template capture and export preserve visual content. |
| Collaboration | E5–E7 | Existing conflict rules, read-only enforcement and image/reference independence remain intact. |
| Motion | E2–E5 | Short opacity transition only; reduced-motion disables it; no animated gallery reflow. |

## Registry Safety
No external UI registry or image assets required. Use synthetic built-in previews generated from the same editable content definition.

## Checker Sign-Off
Draft reviewed inline against accepted context. Seven dimensions: copy, visuals, color, typography, spacing, registry safety and inventory applicability have explicit contracts. State-probe classification is complete; implementation verification remains pending; this is not an implementation pass.

**Approval:** User approved the complete UI contract and state coverage on 2026-11-15. Implementation and verification remain pending.

## Contract precision follow-up

The selected large preview is the gallery visual anchor; insertion is the primary action. Tool chrome uses approximately 60% neutral surfaces, 30% supporting surfaces and 10% accent; inserted colorful designs retain their approved treatment. The 12px gallery gap is an explicit incumbent-token exception (`--dali-space-3`), preserved from the approved contract. A changed destination displays “The selected screen changed. Select a screen again or choose Canvas.” An uncertain action offers Check status; a definite failure permits deliberate retry. A populated gallery displays named preview cards under the active tab with the search value preserved.

## Generated state-probe resolution

The runtime probe classified all seven surfaces after explicitly identifying insertion feedback as static content and an interactive control. All 42 applicable rows below have explicit contract truths; tests must establish these truths before closure. This records specification coverage, not passing execution evidence.

| Surface | Category | Status | Truth |
|---|---|---|---|
| E1 | loading | covered (explicit) | Stable preview bounds and accessible pending state; repeated insertion is disabled until outcome is known. |
| E1 | error | covered (explicit) | Use Copywriting Contract recovery text, preserving search and selection; uncertain actions require Check status before retry. |
| E1 | long-text | covered (explicit) | Long names wrap inside cards; labels and actions remain readable without horizontal overflow. |
| E2 | empty | covered (explicit) | Search retains controls and displays the specified empty-state copy. |
| E2 | loading | covered (explicit) | Stable preview bounds and accessible pending state; repeated insertion is disabled until outcome is known. |
| E2 | error | covered (explicit) | Use Copywriting Contract recovery text, preserving search and selection; uncertain actions require Check status before retry. |
| E2 | populated | covered (explicit) | Named preview cards appear under the active tab with the current search preserved. |
| E2 | partial | covered (explicit) | Unavailable previews show explicit failure; incomplete insertion cannot expose partial content. |
| E2 | overflow | covered (explicit) | Panel scrolls internally with reachable controls at narrow width and 200% zoom. |
| E2 | zero-one-many | covered (explicit) | Zero, one and many matching entries preserve grid alignment, keyboard reachability and target indication. |
| E2 | long-text | covered (explicit) | Long names wrap inside cards; labels and actions remain readable without horizontal overflow. |
| E3 | empty | covered (explicit) | Search retains controls and displays the specified empty-state copy. |
| E3 | loading | covered (explicit) | Stable preview bounds and accessible pending state; repeated insertion is disabled until outcome is known. |
| E3 | error | covered (explicit) | Use Copywriting Contract recovery text, preserving search and selection; uncertain actions require Check status before retry. |
| E3 | populated | covered (explicit) | Named preview cards appear under the active tab with the current search preserved. |
| E3 | partial | covered (explicit) | Unavailable previews show explicit failure; incomplete insertion cannot expose partial content. |
| E3 | overflow | covered (explicit) | Panel scrolls internally with reachable controls at narrow width and 200% zoom. |
| E3 | zero-one-many | covered (explicit) | Zero, one and many matching entries preserve grid alignment, keyboard reachability and target indication. |
| E3 | long-text | covered (explicit) | Long names wrap inside cards; labels and actions remain readable without horizontal overflow. |
| E4 | empty | covered (explicit) | Search retains controls and displays the specified empty-state copy. |
| E4 | loading | covered (explicit) | Stable preview bounds and accessible pending state; repeated insertion is disabled until outcome is known. |
| E4 | error | covered (explicit) | Use Copywriting Contract recovery text, preserving search and selection; uncertain actions require Check status before retry. |
| E4 | populated | covered (explicit) | Named preview cards appear under the active tab with the current search preserved. |
| E4 | partial | covered (explicit) | Unavailable previews show explicit failure; incomplete insertion cannot expose partial content. |
| E4 | overflow | covered (explicit) | Panel scrolls internally with reachable controls at narrow width and 200% zoom. |
| E4 | zero-one-many | covered (explicit) | Zero, one and many matching entries preserve grid alignment, keyboard reachability and target indication. |
| E4 | long-text | covered (explicit) | Long names wrap inside cards; labels and actions remain readable without horizontal overflow. |
| E5 | loading | covered (explicit) | Stable preview bounds and accessible pending state; repeated insertion is disabled until outcome is known. |
| E5 | error | covered (explicit) | Use Copywriting Contract recovery text, preserving search and selection; uncertain actions require Check status before retry. |
| E5 | overflow | covered (explicit) | Panel scrolls internally with reachable controls at narrow width and 200% zoom. |
| E5 | long-text | covered (explicit) | Long names wrap inside cards; labels and actions remain readable without horizontal overflow. |
| E6 | empty | covered (explicit) | Blank screen frames remain selectable and accept components. |
| E6 | loading | covered (explicit) | During board initialization, existing canvas loading state blocks editing until native models are ready. |
| E6 | error | covered (explicit) | A native insertion or edit failure retains a truthful error and does not expose partially inserted objects. |
| E6 | partial | covered (explicit) | Missing or unauthorized content follows existing recovery behavior without silently substituting empty mockups. |
| E6 | overflow | covered (explicit) | Canvas pan and zoom reach every component; screen resize preserves component size and relative placement. |
| E6 | long-text | covered (explicit) | Long canvas text remains editable and wraps or expands using native text behavior without becoming unreachable. |
| E7 | empty | covered (explicit) | Inherited Templates empty behavior remains intact when capturing or inserting mockup content; exercise this state with native screen/component content. |
| E7 | loading | covered (explicit) | Inherited Templates loading behavior remains intact when capturing or inserting mockup content; exercise this state with native screen/component content. |
| E7 | error | covered (explicit) | Inherited Templates error behavior remains intact when capturing or inserting mockup content; exercise this state with native screen/component content. |
| E7 | partial | covered (explicit) | Inherited Templates partial behavior remains intact when capturing or inserting mockup content; exercise this state with native screen/component content. |
| E7 | long-text | covered (explicit) | Inherited Templates long-text behavior remains intact when capturing or inserting mockup content; exercise this state with native screen/component content. |
