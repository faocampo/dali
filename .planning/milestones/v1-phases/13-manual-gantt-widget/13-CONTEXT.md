# Phase 13: Manual Gantt Widget - Context

**Gathered:** 2026-12-15
**Status:** Verified on 2026-12-15

<domain>
## Phase Boundary

GANTT-01 through GANTT-04 cover a manually edited Gantt widget, its calendar, labeled colored bars and an independently reusable template. Board editors can schedule tasks and reopen the saved chart. Readers can explore it. See [requirements](../../v1-REQUIREMENTS.md#roadmap-compositions-and-gantt-widget) (accepted outcomes) and [roadmap](../../v1-ROADMAP.md#phase-13-manual-gantt-widget) (sequence).

</domain>

<decisions>
## Implementation Decisions

### Shared chart
- D13-S1 approved 2026-12-15. Option A stores an ordered list of tasks on one native chart. Collaborators take turns editing that chart under its existing board reservation. Task IDs are local to the chart. Changing the saved unit would require migration of boards and templates.

### Saved dates
- Save calendar dates that display identically for collaborators in every time zone. Approved 2026-12-02 — **Reversibility:** one-way — converting between dates and instants would reinterpret tasks in saved boards and templates.
- Count both endpoints and every intervening day, including weekends. Matching dates mean one day. Correct a reversed range before saving. Approved 2026-12-02 — **Reversibility:** costly — changing the meaning of endpoints changes existing schedules, labels and bar widths.

### Calendar and editing
- Use a continuous horizontally scrolling calendar and a Today control. The user selected 1B on 2026-12-15.
- Provide editable date fields and direct manipulation. Drag a bar to reschedule it and resize either end to adjust its dates. The user selected 2B on 2026-12-15.

### Decided autonomously
- [Calendar] Q: "How will fields and gestures agree on day counts?" → Selected: "Share integer calendar-day arithmetic across fields, gestures and rendering." — local functions can be replaced behind tests.
- [Verification] Q: "How will date behavior be checked?" → Selected: "Exercise leap days, month and year boundaries, weekends, daylight-saving transitions, and distant time zones." — the matrix extends existing test fixtures.

### the agent's Discretion
Routine implementation follows the existing canvas, keyboard, collaboration, access and recovery conventions. A new durable contract requires separate consideration during planning.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- [Template catalog](../../../../src/templates/catalog.ts) (shared starter definitions) and [native materialization](../../../../src/templates/native.ts) (insertion and reconciliation).
- [Canvas renderer](../../../../src/canvas/classical-shapes.ts) (canvas and DOM drawing) and [design system](../../../../DESIGN.md) (visual and interaction conventions).

### Established Patterns
- [Concurrent editing decisions](../05-real-time-collaborative-editing/05-CONTEXT.md) (reservations, Undo and recovery) and [template decisions](../10-reusable-product-and-roadmap-templates/10-CONTEXT.md) (capture, ownership and independent copies) apply.

### Integration Points
- [Canvas host](../../../../src/canvas/BlockSuiteCanvas.tsx) (tool placement and board lifecycle), [board validation](../../../../server/boards/change-footprint.ts) (object ownership and admission) and [template validation](../../../../server/templates/repository.ts) (supported properties).

</code_context>

<specifics>
## Specific Ideas

June 3 through June 5 occupies three days. June 3 alone occupies one. Dragging across a weekend or changing time zone preserves those durations.

</specifics>

<deferred>
## Deferred Ideas

Plane linkage remains deferred. Automatic dependency scheduling and spreadsheet features are outside this phase.

</deferred>
