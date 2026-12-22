# Floating canvas controls and reliable save feedback

The drawing tools occupy the left rail. The centered bottom bar contains Templates, Diagrams, Mockups, Gantt and Mind maps. Grid and history controls sit at lower left, and zoom sits at lower right. The [design guide](../../../DESIGN.md) (surface patterns and responsive behavior) describes placement and the new-object palette.

## Save investigation

A 320 × 620 Chromium run reproduced the warning in one of four ordinary attempts using a synthetic board. The test did not inject a service error. The server returned successful responses. An edit arrived after the previous batch had started saving. The private-board journal treated the next pending entry as an exception and a native save callback reported a failure. A later retry succeeded. No missing edits were observed in this reproduction.

To isolate the ordering, the [compact canvas test](../../../tests/canvas-studio-layout.spec.ts) (shape properties and save receipts) holds the actual successful response for the dashed outline, sets opacity to 50%, then releases the first receipt. The original build reported a failure in this sequence. The [save coordinator](../../../src/canvas/account/recovery.ts) (ordinary save, recovery and retry states) and [runtime](../../../src/canvas/runtime.ts) (authorization, journal replay and coverage) now keep the write active as newer batches arrive. Each next batch requires fresh access checks. The header stays at “Saving…” until the latest changes are confirmed. The controlled sequence also checks the saved style and geometry after reload.

## Narrow screens

At 320 CSS pixels the original properties panel was about 362 pixels tall. Fill, Opacity and Outline now open individually. Tests verified that each section fits within 120 pixels and the collapsed header fits within 48 pixels. The compact panel replaces the floating formatting toolbar until closed. Dragging the shape moves the panel to the opposite edge. A single tap on the properties button reaches the original control even when WebKit would send a later click to an adjacent selection handle.

## Local verification

| Check | Result |
| --- | --- |
| Chromium regression run after save and layout changes | 111/111 passed across editing, keyboard controls, save details, stalls, outages, recovery, Undo, shadows, connectors and fullscreen. This run preceded the final touch adjustment. |
| Final Chromium and WebKit checks | 22/22 passed, 11 per browser. These included the 320 × 620 receipt sequence and the 320 × 568 drag, recolor and focus checks. |
| Touch emulation with a fresh reader | 6/6 additional repetitions passed. The reader shared authentication cookies only. It saw one 150 × 110 shape with a dashed outline and 50% mint fill from the server. |
| [Save status checks](../../../tests/save-status.spec.ts) (receipt ordering and genuine failure cases) | A response held for 15 seconds still raised the warning. An earlier receipt could not confirm newer edits. Image failures and interrupted requests kept their retry paths. |
| Static and unit checks | Client and server type checks passed. All 696 unit tests passed. The production build and Astryx built-output check passed. |

Firefox automation stalled before the first page opened, as tracked in [999.24](../../ROADMAP.md#phase-99924-firefox-studio-test-browser-fails-to-launch-backlog) (browser startup). The touch checks used emulation. Physical devices and production deployments were outside this verification.
