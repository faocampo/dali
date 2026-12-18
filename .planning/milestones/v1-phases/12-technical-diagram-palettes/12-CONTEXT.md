# Phase 12 — Technical Diagram Palettes

**Gathered** 2026-11-23
**Status** Product decisions accepted. Ready for the UI contract and planning.

<domain>

## Phase Boundary

Deliver DIAG-01 and DIAG-02. Board editors can explain a product flow, a message sequence, work across owners, or a system architecture with editable diagram symbols. Moving connected objects keeps the arrows attached to their intended endpoints.

</domain>

<decisions>

## Implementation Decisions

### Palette contents

- **D-01 · Product flow.** Include start/end, action, decision, input/output and labeled arrows. Offer trapezoid, oval, pentagon and rounded rectangle variants for entities or concepts.
- **D-02 · Sequence.** Include participants, lifelines, activations, calls and returns. A labeled, subdivided rectangle represents a conditional block. Message arrows have solid lines and response arrows have dashed lines. Both support editable labels.
- **D-03 · Swimlanes.** Include named horizontal lanes, activities and arrows crossing between lanes. Users can add and remove lanes.
- **D-04 · C4.** Include person, software system, container, component, boundary and labeled relationship.

### Editing sequence diagrams and swimlanes

- **D-05 · Conditions.** New conditional frames start with two labeled sections, `if` and `else`. Users can rename, add and remove sections.
- **D-06 · Participants.** When a participant moves horizontally, its lifeline follows. Attached messages and responses retain their vertical order.
- **D-07 · Lane membership.** Dropping an activity into a different lane assigns it to that lane. Moving a lane carries its activities and preserves their attached arrows. Lane ownership here describes the diagram, independently of board access.
- **D-08 · Lane removal.** For a populated lane, the user can choose another remaining lane for its activities or keep them on the canvas. One Undo restores the lane and its contents.

### Creating and connecting diagrams

- **D-09 · Entry.** One Diagrams tool contains four palettes. Every palette offers individual symbols and one small, editable example.
- **D-10 · Placement.** Choose a symbol, then click the canvas to place it. The newly placed symbol is selected and ready to name or move.
- **D-11 · Connections.** Drag from source to target. The target highlights before release. Drag either endpoint to reattach it while preserving its label and style.
- **D-12 · Deletion.** Deleting a connected symbol removes its attached arrows in the same action. One Undo restores the symbol, the arrows, their labels and their original connections. D-08 governs the explicit remove-lane action.

### Implementation discretion

Choose synthetic examples, visual details and internal representations consistent with these decisions and the existing Dalí design system. Use existing authorization, persistence, recovery and personal history behavior.

</decisions>

<code_context>

## Existing Code Insights

### Reusable assets

- [Drawing palette](../../../../src/canvas/DrawingPalette.tsx) (native shape choices, line styles and keyboard-accessible toolbar controls).
- [Classical geometry](../../../../src/canvas/classical-shape-geometry.ts) (trapezoid and pentagon definitions).
- [Connector labels](../../../../src/canvas/connector-labels.ts) (label placement along native connector paths).
- [Template materialization](../../../../src/templates/native.ts) (native graph insertion and identity remapping) and [template capture](../../../../src/templates/capture.ts) (portable selection content).

### Established patterns

Use the existing canvas drawing toolbar and focus conventions. Preserve the native board interaction model for selecting, moving, editing and saving objects. A populated lane removal must distinguish diagram membership from deleting a connected symbol.

### Integration points

Native selection and connection endpoints, compound object movement and deletion, Undo/Redo, authenticated collaboration, durable reopen, template round trips and PNG export. The [connector regression](../../../../tests/classical-shapes.spec.ts) (polygon attachment after movement and rotation) and [quick-add regression](../../../../tests/canvas-feedback.spec.ts) (connector creation and Undo) establish the existing shape behavior.

</code_context>

<specifics>

## Specific Ideas

Each example should make the palette recognizable on insertion. Useful examples include a decision with labeled branches, a solid request and dashed return within an `if` frame, work handed across two lanes, and a person using a software system within an architectural view.

</specifics>

<deferred>

## Deferred Ideas

None raised in this discussion.

</deferred>
