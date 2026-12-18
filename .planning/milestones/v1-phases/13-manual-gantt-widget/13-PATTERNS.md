# Integration patterns

| Concern | Current example | Gantt application |
| --- | --- | --- |
| Dialog lifecycle | [Diagram dialog](../../../../src/diagrams/DiagramDialog.tsx) (fullscreen and focus) | Isolate editor input from canvas shortcuts. Restore the trigger on dismissal. |
| Native drawing | [Shape renderers](../../../../src/canvas/classical-shapes.ts) (canvas and DOM) | Share calendar geometry between visible, preview and export paths. |
| Access | [Diagram operations](../../../../src/diagrams/operations.ts) (checks and reservations) | Re-read the target and authority after waiting for a reservation. |
| Portable content | [Template catalog](../../../../src/templates/catalog.ts) (stable source definitions) | Use the existing capture, insertion, receipt and independent-ID paths. |
| Verification | [Diagram browser tests](../../../../tests/technical-diagrams.spec.ts) (synthetic boards and saved snapshots) | Inspect shared state, reopen and rendered content. |
