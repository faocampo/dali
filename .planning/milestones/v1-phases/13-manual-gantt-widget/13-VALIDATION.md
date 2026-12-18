---
phase: 13
slug: manual-gantt-widget
status: validated
nyquist_compliant: true
wave_0_complete: true
---
# Validation strategy

## Test infrastructure

Vitest exercises the client calendar and server admission rules. Playwright runs the controlled editor and signed-in boards with a local identity fixture. The initial evidence below was followed by a separate rerun on the isolated source of `3429a99`. Both TypeScript checks and the production build passed, along with 689 client tests, 774 server tests and all 72 Gantt browser cases.

The [verification report](13-VERIFICATION.md) (requirement evidence, browser results and reproduction) records 66 passing Gantt checks across Chromium, Firefox 162 and WebKit, plus 20 passing Chromium and WebKit regression checks. The Firefox run used the project runner and an isolated executable.

Run each focused test as its task lands. Check client and server types before commits. Run affected browser journeys in Chromium, Firefox and WebKit on the tested build, then review the complete requirement matrix against saved objects and the visible result. Report failures and unexecuted rows separately.

## Initial stage coverage

| Stage | Requirements | Observable evidence |
| --- | --- | --- |
| 13-01 editor | GANTT-01–03 | Unit dates and gestures, browser creation and correction, pinned timeline, Today, input and pointer edits, cancellation, read-only and narrow layouts. |
| 13-01 board | GANTT-01, GANTT-04 | Validated live insertion, save acknowledgement and cold reopen. Reject malformed, stale and unauthorized values. |
| 13-02 | GANTT-02–04 | Editable starter, independent capture, second participant, personal history, keyboard, export, lost acknowledgement, recovery. |
| 13-03 | All | Recheck 30 states from the [UI contract](13-UI-SPEC.md#ui-considerations) (observable state inventory). Record named suites, engines, scope and unverified cases. |

Focused commands use `npm test -- src/gantt`, `npm run typecheck`, `npm run typecheck:server`, `npm run test:server` and `npm run test:browser -- tests/gantt.spec.ts`. Run in isolated, synthetic fixtures. Physical input or native platform observations require a real observation or explicit deferral.

## Per-task validation

| Task | Requirement | Evidence | Result |
| --- | --- | --- | --- |
| 13-01.1 | GANTT-01–03 | [Calendar tests](../../../../src/gantt/calendar.test.ts) (inclusive dates, clipping and gestures) and [editor tests](../../../../tests/gantt-editor.spec.ts) (draft, field, drag, keyboard and resize cases) | Passed |
| 13-01.2 | D13-S1 | [Approved storage decision](13-CONTEXT.md) (one native chart with ordered tasks) and [reservation checks](../../../../server/boards/gantt.test.ts) (whole-chart exclusion) | Approved and tested |
| 13-01.3 | GANTT-01, GANTT-04 | [Board journeys](../../../../tests/gantt.spec.ts) (one chart saves, reopens and remains navigable for a viewer) | Passed |
| 13-02.1 | GANTT-04 | [Template tests](../../../../server/templates/gantt.test.ts) (capture validation and independent starters) and the gallery, new board and receipt journeys | Passed |
| 13-02.2 | GANTT-02–04 | Board journeys for a held reservation, permission loss, peer-safe Undo, fullscreen and exported pixels | Passed |
| 13-03.1 | GANTT-01–04 | [Verification](13-VERIFICATION.md) (three engines, regression coverage and visual checks) | Passed |

## Manual observations and sign-off

The UI review exposed a gap in resize coverage. The original editor kept focus on an input that could scroll entirely out of sight. Two added cases exercise resize after validation and a signed-in board with the full header. Both passed in all three engines. Local inspection confirmed the labels on the exported chart. Physical keyboards, touch hardware, native zoom and assistive speech were outside these automated checks. No product requirement was waived.

## Validation Audit 2026-12-15

| Metric | Count |
|---|---|
| Gaps found | 1 |
| Resolved | 1 |
| Escalated | 0 |
