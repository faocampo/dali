---
phase: 13
slug: manual-gantt-widget
status: passed
nyquist_compliant: true
wave_0_complete: true
---
# Validation strategy

The [verification report](13-VERIFICATION.md) (requirement evidence, browser results and reproduction) records 66 passing Gantt checks across Chromium, Firefox 162 and WebKit, plus 20 passing Chromium and WebKit regression checks. The Firefox run used the project runner and an isolated executable.

Run each focused test as its task lands. Check client and server types before commits. Run affected browser journeys in Chromium, Firefox and WebKit on the tested build, then review the complete requirement matrix against saved objects and the visible result. Report failures and unexecuted rows separately.

| Stage | Requirements | Observable evidence |
| --- | --- | --- |
| 13-01 editor | GANTT-01–03 | Unit dates and gestures, browser creation and correction, pinned timeline, Today, input and pointer edits, cancellation, read-only and narrow layouts. |
| 13-01 board | GANTT-01, GANTT-04 | Validated live insertion, save acknowledgement and cold reopen. Reject malformed, stale and unauthorized values. |
| 13-02 | GANTT-02–04 | Editable starter, independent capture, second participant, personal history, keyboard, export, lost acknowledgement, recovery. |
| 13-03 | All | Recheck 30 states from the [UI contract](13-UI-SPEC.md#ui-considerations) (observable state inventory). Record named suites, engines, scope and unverified cases. |

Focused commands use `npm test -- src/gantt`, `npm run typecheck`, `npm run typecheck:server`, `npm run test:server` and `npm run test:browser -- tests/gantt.spec.ts`. Run in isolated, synthetic fixtures. Physical input or native platform observations require a real observation or explicit deferral.
