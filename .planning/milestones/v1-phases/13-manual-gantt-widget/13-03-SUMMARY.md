---
phase: 13-manual-gantt-widget
plan: "03"
subsystem: canvas
requires: [13-01, 13-02]
provides: [gantt-release-checks]
requirements-completed: [GANTT-01, GANTT-02, GANTT-03, GANTT-04]
completed: 2026-12-15
---
# 13-03 — Gantt verification

The [editor tests](../../../../tests/gantt-editor.spec.ts) (calendar, gestures, drafts and keyboard input) and [board tests](../../../../tests/gantt.spec.ts) (persistence, access, history, reuse, export and recovery) exercised the application at `a7e9895`. The revision includes the fix for an extra Undo entry when double-clicking the chart in WebKit. Two identical tasks stay independently editable. A failed gallery preview can be retried.

## Results

All 66 Gantt scenarios passed across Chromium, Firefox 162 and WebKit. Another 20 regression checks passed across Chromium and WebKit. Both TypeScript checks and the production build passed, along with 689 client and 776 server tests. The [verification report](13-VERIFICATION.md) (requirement mapping, visual checks and diagnostic history) distinguishes browser assertions from inspection.

Firefox 153 exhausted its startup timeout. The project test runner completed all 22 original cases against an isolated Firefox 162 executable. There is no Phase 13 Firefox deferral. No browser dependencies changed. Earlier phase deferrals remain separate, including the multi-participant load test under backlog 999.9. Results cover local synthetic boards. See the [scheduling guide](../../../../USER_GUIDE.md#schedule-work) (chart creation, task dates and editing rules).

## Follow-up review

An isolated archive of `ae77671` reproduced all 86 browser results. Its server suite contains 774 cases. The working checkout also included two tests for the local asset service, accounting for the earlier 776. The [UI review](13-UI-REVIEW.md) (viewport measurements and six design criteria) exposed a hidden date correction during resize and an extra header row. Revision `3429a99` keeps the error with its field and the full compact header on two rows. It adds one editor case and one signed-in board case per engine. All 72 Gantt checks passed on the rebuilt application. The [code review](13-REVIEW.md) (scope and corrections) and [security review](13-SECURITY.md) (planned controls and evidence) record the findings.
