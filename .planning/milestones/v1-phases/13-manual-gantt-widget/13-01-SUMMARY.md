---
phase: 13-manual-gantt-widget
plan: "01"
subsystem: canvas
requires: [12-technical-diagram-palettes]
provides: [manual-gantt-editor, native-gantt-chart]
affects: [13-02, 13-03]
key-decisions: ["D13-S1 approved. One native chart contains an ordered list of tasks."]
completed: 2026-12-15
---
# 13-01 — Native chart and task editor

The [editor](../../../../src/gantt/GanttEditor.tsx) (task fields, editing and correction) and [timeline](../../../../src/gantt/Timeline.tsx) (scrolling, movement and resizing) shipped locally in `868c810`. The user selected Option A on December 15. Revision `71d845b` adds the [chart binding](../../../../src/gantt/native.ts) (one reservation, immutable replacement, stale checks and personal history) and the [toolbar entry](../../../../src/gantt/GanttTool.tsx) (opening, selection and recovery). The board and template validators share the same versioned task schema.

Both type checks passed. The [calendar suite](../../../../src/gantt/calendar.test.ts) (21 arithmetic and input cases) and [board admission suite](../../../../server/boards/gantt.test.ts) (ordered list ownership and malformed records) passed. The [authenticated journeys](../../../../tests/gantt.spec.ts) (two Chromium production-build tests) verified save, reload, reader navigation, peer visibility and changed-draft protection. See [editor evidence](13-01-EXECUTION.md) (previous Chromium and WebKit results, Firefox startup failure and fixes).

The browser matrix and full regression gate remain in [13-03](13-03-PLAN.md) (final verification). This stage does not certify a release.
