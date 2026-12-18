---
phase: 13-manual-gantt-widget
plan: "02"
subsystem: templates
requires: [13-01]
provides: [gantt-starter, gantt-capture, gantt-collaboration]
affects: [13-03]
completed: 2026-12-15
---
# 13-02 — Reusable charts and shared editing

Revision `762df26` adds a [launch schedule](../../../../src/gantt/starter.ts) (four tasks with fixed dates), brings chart data through [capture](../../../../src/templates/capture.ts) (portable selection fields) and [insertion](../../../../src/templates/native.ts) (independent copies), and keeps the editor mounted through fullscreen transitions. The [preview renderer](../../../../src/gantt/render.ts) (compact chart, thumbnail and PNG drawing) places text beside short bars. The chart may have a valid swimlane owner. The existing ownership validator checks that relationship.

## Evidence

The [production journeys](../../../../tests/gantt.spec.ts) (authenticated boards with synthetic users) passed eleven scenarios in each of Chromium and WebKit. They exercised new boards, selected-object capture, copy isolation, cold reopen, a lost insertion response, explicit conflict and permission denial, a drag with one Undo and Redo, peer-safe history, fullscreen, double-click and PNG pixels. The [template checks](../../../../server/templates/gantt.test.ts) (content, digest and admission) and [board checks](../../../../server/boards/gantt.test.ts) (reservation targets and malformed records) passed all five cases. Both type checks passed.

## Corrections

- The new-board form required a dialog-scoped locator. Concurrent browser workers collided on the shared test server port. Subsequent runs used one worker.
- The [shared fixture](../../../../tests/follow-me-fixtures.ts) (per-account browser diagnostics) verifies the expected writer, account, object ID, response code and status before consuming one matching conflict log. All other runtime errors still fail the check. On demotion the editor unmounts, so the test now verifies read-only status, absence of the save control, and unchanged stored tasks.
- A history test reloaded while a release was pending. It now waits for explicit confirmation that the peer's change was preserved. WebKit could exit fullscreen before delivering Escape. The editor keeps its draft and focus across that transition. The test verifies the transition and presses Escape again only when the browser consumed the key. The grid measures after it can scroll, avoiding repeated origin changes while the dialog is hidden.

The [verification plan](13-03-PLAN.md) (three-engine release evidence) owns the remaining Firefox startup check. The tests use local synthetic data and do not establish deployment status.
