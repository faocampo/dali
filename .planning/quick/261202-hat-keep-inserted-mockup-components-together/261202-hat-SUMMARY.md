---
status: complete
date: 2026-12-02
implementation: c60bd78
---

# Grouped mockup components stay together on drag

On a shared board in Chromium, the first drag moved all three parts of an inserted toggle. After clearing selection, dragging the thumb moved it 35 units right and 165 units up while the caption and track stayed in place. The native canvas selected the group for the move, but Dali had requested editing access only for the shape under the pointer. Its write guard admitted only that shape’s new position.

The pointer handler now reserves the selected group and its descendants for a group drag. It follows the active group when the user has entered a nested group to work on its contents. The change also applies to grouped components already saved on boards.

## Verification

| Check | Result |
| --- | --- |
| Drag from the label immediately after insertion, then clear selection and drag from the thumb or calendar detail | Passed for Toggle switch and Date picker in Chromium and WebKit. All three toggle parts and all five date-picker parts moved the same distance. |
| Collaboration and history | The second session received the same geometry. One Undo restored the entire previous position, Redo reapplied it, and reopening preserved it. |
| Existing interaction checks | Native text editing for both controls, insertion into a phone frame, and rejection of an insertion during a competing edit passed in both engines. |
| Automated totals | All 12 focused production-browser cases and all 300 mockup and canvas-account unit tests passed. Client and server TypeScript checks passed. |

One browser run timed out during preview-server startup before any cases executed. The complete run passed on fresh local ports with the same source and tests.

See the [browser regression](../../../tests/mockups-component-drag.spec.ts) (gallery insertion, pointer movement, history and persistence) and the [pointer handler](../../../src/canvas/account/reservations.ts) (selection and group reservation).
