---
phase: 17-shape-shadow-controls
verified: 2026-12-17
status: passed
requirements: [SHD-01, SHD-02]
---
# Shape shadow verification

| Scope | Automated evidence |
| --- | --- |
| SHD-01 | [Shadow controls](../../../../tests/shape-shadow.spec.ts) (keyboard sliders, color, Escape, Apply, compact polygon editing and locked shapes) and [live reservations](../../../../tests/classical-shapes.spec.ts) (competing writer blocks Apply, release permits retry, reload preserves change) |
| SHD-02 | [Model tests](../../../../src/canvas/shape-shadow.test.ts) (360 angles, transparency endpoints, legacy colors and bounds) and [export and history](../../../../tests/shape-shadow.spec.ts) (saved offsets, blur, color, PNG width and pixels, Remove and Undo) |
| Regression coverage | [Shape interactions](../../../../tests/classical-shapes.spec.ts) (connections, resizing, duplicate and native formatting) and [export refresh](../../../../tests/export-refresh.spec.ts) (document changes, cancellation and scale changes) |

Both TypeScript checks and the production build passed. Astryx Doctor reported 25 passes with zero warnings or failures. All 694 client tests passed. The focused server suites covering reservations, templates and insertion passed 45/45 after allowing local test listeners. The initial sandbox denied loopback binding.

The three production browser suites passed 21/21 in Chromium and 21/21 in WebKit. The compact preview and exported shadow were also inspected visually. Local checks used synthetic fixtures in the working checkout. Firefox launch remains deferred under 999.24. Physical input and production deployment were outside these automated checks.
