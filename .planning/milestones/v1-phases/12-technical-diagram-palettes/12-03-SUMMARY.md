---
phase: 12-technical-diagram-palettes
plan: "03"
requirements: [DIAG-01, DIAG-02]
---
# Palette and properties

The Diagrams tool opens a searchable gallery. Users can place a single symbol with the pointer or keyboard, insert it at the center of the view, or add a complete example. Properties expose named objects, endpoint selectors, conditional sections and lane membership. Viewers can browse previews. Narrow and short windows use a scrollable body and reachable actions.

The [interface suite](../../../../tests/technical-diagrams-ui.spec.ts) (native zoom, fullscreen, keyboard connections, reconciliation and stale lane choices) and the [integration suite](../../../../tests/technical-diagrams.spec.ts) (three widths, pointer and keyboard placement and permissions) cover the controls. See the [verification report](12-VERIFICATION.md) for browser and platform scope.
