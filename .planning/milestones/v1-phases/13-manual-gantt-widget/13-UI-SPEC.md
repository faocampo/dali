---
phase: "13"
slug: manual-gantt-widget
status: reviewed
created: "2026-12-15"
shadcn_initialized: false
preset: none
---
# Phase 13 — Gantt interface

## Design System

Use the existing Dalí components, local Inter family, semantic [tokens](../../../../src/styles/tokens.css) (colors, spacing and type) and [controls](../../../../src/styles/controls.css) (field, button and focus defaults). Follow the [design guide](../../../../DESIGN.md) (canvas and dialog conventions) and [phase context](13-CONTEXT.md) (approved interaction and date rules).

## Surfaces

- E1. Gantt chart toolbar button opens the selected widget or starts a new chart. A close button returns focus to the trigger.
- E2. Task form with a name input, Start and End date fields, color selector, Save task and Cancel buttons. Remove task acts on the current row.
- E3. Timeline navigation has a Today button, keyboard scrolling and a month heading. Day columns scroll horizontally with task names pinned.
- E4. Task list displays colored, labeled bars. Drag the middle to move a task or drag either edge to resize it. A task button also opens the date fields.
- E5. Gantt template card in Templates offers a preview image and uses the existing insertion and new-board actions.

## Layout and hierarchy

The chart is a single movable canvas object. Its compact view shows the task names, calendar and bars. Open it for a wider editing surface with a timeline and a focused task form. A new empty chart offers Add task. A read-only chart still supports navigation. Opening a chart starts at its first scheduled work or today for an empty chart.

Keep the task column visible when scrolling. Use a single grid for the axis, weekend shading, today line and all rows. Render bar labels inside when space permits and next to short bars when needed. Show full dates and duration for the active task. In a narrow view stack fields and keep horizontal overflow inside the timeline. Constrain height, allow vertical scrolling and keep the close control accessible at 200% zoom.

## Spacing and typography

Use 4, 8, 12, 16, 24, 32 and 48px steps. Use 8px between related controls, 16–24px padding, 40px toolbar buttons and 44px form targets. Use 8px controls and 16px dialog corners. Set titles in 20px semibold, text in 14px regular and metadata in 12px regular with tabular date figures. Use 1.5 body and 1.2 heading line heights.

## Color and icons

Use white for the main surface, subtle tinted backgrounds for date bands, ink for names, muted ink for secondary text and violet for focus, selection and the primary action. Use named high-contrast violet, teal, blue, amber and rose task colors. Pair color with the task name. Apply danger ink to errors and removal. Use small inline line icons for the Gantt tool, add and close. No new runtime assets or remote registry.

## Copywriting Contract

- Empty state — “No tasks yet” and “Add a task to start your timeline.” Primary action “Add task”.
- Date correction — “End must be on or after Start.” Keep entered values and focus the faulty field. Blank names require “Enter a task name.” One day uses singular wording.
- Dragging previews dates and day count. Snap to whole days, maintain at least one day and preserve duration when moving. Escape, pointer cancellation and lost capture discard a gesture. Releasing commits one change. A keyboard or touch user can edit the same values through fields.
- Scrolling or choosing Today changes only the local view. Today refers to the participant’s local calendar day. Calendar labels use the stored date in every time zone. Respect reduced motion.
- Use the existing board feedback and personal Undo. If the underlying chart changed, keep the draft separate and offer to reload. Announce lost access and prevent further writes. Keep a pending insertion tied to its original action. Return focus after dismissal and provide a visible 2px keyboard focus ring. Keep the chart visible in board fullscreen.

## Design review

Inline review covered copy, visuals, color, typography, spacing, registry safety and inventory provenance. The tool and task form derive from GANTT-01. The grid and gestures derive from GANTT-02, GANTT-03 and choices 1B and 2B. The gallery derives from GANTT-04. All controls use local components. Browser, access and display assertions remain for execution.

## UI Considerations

The UI probe identified 30 applicable states on five surfaces. Each row specifies an explicit acceptance check.

| Surface | State | Required behavior |
| --- | --- | --- |
| E1 | loading | Keep the trigger disabled until the board host is ready. |
| E1 | error | Show an access or connection explanation and retain a way to close. |
| E1 | long-text | Use an accessible name and tooltip on the icon. |
| E2 | empty | An empty form offers a start date, end date and editable name. |
| E2 | loading | Prevent resubmission during a pending action. |
| E2 | error | Use field-specific correction copy. Preserve values and announce errors. |
| E2 | populated | Editing preloads the selected task and its named color. |
| E2 | partial | An incomplete draft never changes a saved task. |
| E2 | overflow | Stack inputs when needed and scroll the editor vertically. |
| E2 | zero-one-many | Adding the first task replaces the empty state. Removing the last restores it. |
| E2 | long-text | Keep the whole name editable even when the chart abbreviates it. |
| E3 | loading | Hold the displayed range steady while applying a change. |
| E3 | error | Clamp the visible window to supported calendar dates. |
| E3 | overflow | Keep horizontal scrolling inside the timeline and the task names pinned. |
| E3 | long-text | Keep the visible month and year legible in narrow layouts. |
| E4 | empty | Show the empty state from the copywriting section. |
| E4 | loading | Retain confirmed rows until the next chart is available. |
| E4 | error | Cancel a lost pointer gesture and preserve the previous dates. |
| E4 | populated | Position each colored and labeled bar from its two dates. |
| E4 | partial | Clip partially visible bars at the viewport. Resizing is available at real endpoints only. |
| E4 | overflow | Maintain row and axis alignment during scrolling. |
| E4 | zero-one-many | Allow a single day and multiple tasks with identical dates or names. |
| E4 | long-text | Show the full name in the form and accessible row name. |
| E5 | empty | Keep the existing empty gallery and search reset available. |
| E5 | loading | Render preview loading in the card without moving gallery actions. |
| E5 | error | Present preview failures in the gallery with retry. Reconcile uncertain insertions first. |
| E5 | populated | Display a synthetic editable schedule with distinct colors. |
| E5 | partial | An unresolved preview cannot insert the wrong selection. |
| E5 | overflow | Constrain the preview to the card and retain existing vertical scrolling. |
| E5 | zero-one-many | Filtering to a single card preserves the insert and create actions. |
