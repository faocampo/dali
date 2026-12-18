---
audit_acknowledged:
  milestone: v1
  at: 2026-12-18
  status: unknown
---

# Swimlane insertion, editing and UML

## Reported insertion failure

On the released build, one editor opened **Design handoff** while a second editor moved an existing shape during submission. The board service rejected the stale insertion with `409 TEMPLATE_BASELINE_CHANGED`. The reservation handler displayed a template error on the canvas, and the diagram panel independently offered to check the operation. This reproduces both messages in the report. The original session’s response is unknown.

Holding the inserting tab’s incoming live update reproduced a second failure on retry. The service returned `409` twice because both attempts used the same stale board state. An explicit retry now requests the missing document updates before placing the diagram. It still checks the authoritative board at commit if another collaborator edits again.

The normal mixed-board case also succeeded. An editor inserted an Opportunity solution tree and Workshop registration, reopened the board at 50% zoom, then inserted Design handoff. A second editor saw all three items, and all persisted after reopening.

## Changes

- Diagrams presents one inline message. A confirmed rejection explains the cause and offers **Try again**. An uncertain write offers **Check status**, verifies the original operation identity, and retains the pending action when confirmation is unreadable. The conflict regression confirms that one deliberate retry creates exactly one handoff.
- Each swimlane has an editable horizontal title band. Select a lane and activate **+** to insert another row below it. Crowded rows and their contents shift down to make room. One Undo restores the layout.
- Drawing, placing or dragging a shape highlights the destination lane. Members move with the lane. Shared-board changes survive reopening, and compound symbols keep their internal ownership. Side-arrow creation, Duplicate and Paste use the new shape’s destination.
- **Diagrams → UML** offers Class, Interface, Actor, Use case, Association, Dependency and Composition. The Library checkout example has editable class compartments and labeled relationships.

## Verification

The isolated production build contained the diagram changes and the previously published source. The implementation commit is `188b39c`.

| Check | Result |
| --- | --- |
| Client and server type checks, production compilation | Passed |
| Complete client tests | 667 passed |
| Server tests | The full run passed 768 tests. One additional ordinary-shape transfer regression passed in a four-case membership run. |
| Production diagram matrix | 138 passed on the broad run. The one Chromium clipboard timing failure passed in the corrected focused run. All 139 applicable cases have passing evidence across runs. |
| Final delayed-peer retry, mismatched receipt recovery, and single/multiple shape copy and paste | All nine passed across Chromium, Firefox and WebKit. Both insertion checks verify original operation identity and the exact write count. |
| Native shape side arrows, duplicate, and mind-map copying | 15 Chromium regressions passed |
| Existing template and mockup insertion recovery | Six Chromium regressions passed |
| Impeccable and visual review | The scoped detector reported no findings. Browser captures show the inline recovery message at desktop and narrow widths, distinct swimlane title bands, and the exported UML example. |

The broad run’s Chromium clipboard failure occurred while the operating system was replacing the clipboard item. The test now waits for the requested source IDs. A later UI run timed out on receipt recovery in Chromium and WebKit with the dialog already closed. The test could try to click **Check status** a third time while the dialog was closing. The final test waits for either closure or an explicit “Waiting for the canvas” state before interacting again.

Chromium exercised the operating-system clipboard and native 200% browser zoom. Firefox and WebKit exercised clipboard payload routing through a simulated clipboard. The native Chromium zoom case was skipped by design in those two engines.

[Mixed-board and concurrent-edit checks](../../../tests/mixed-diagram-insertion.spec.ts) (successful handoff and delayed-editor retry) · [Canvas gesture checks](../../../tests/diagram-gestures.spec.ts) (membership, lane insertion and Undo) · [Palette checks](../../../tests/technical-diagrams.spec.ts) (UML, collaboration, export and template reuse).
