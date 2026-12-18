# Phase 13: Manual Gantt Widget - Discussion Log

> Audit trail for reviewers. [Context](13-CONTEXT.md) (accepted decisions) guides delivery.

**Date:** 2026-12-15
**Phase:** 13-Manual Gantt Widget
**Areas discussed:** Saved dates, calendar navigation and date editing

## Saved dates

| Option | Effect | Selected |
| --- | --- | --- |
| Calendar dates | Everyone sees the same dates across time zones. | ✓ |
| Inclusive days | Count both dates and weekends. Reject reversed ranges before saving. | ✓ |

Both rules were approved on 2026-12-02.

## Calendar and editing

| Option | Effect | Selected |
| --- | --- | --- |
| 1A | Previous and Next show fixed periods. | |
| 1B | Scroll across period boundaries and jump to Today. | ✓ |
| 2A | Change dates only through fields. | |
| 2B | Use fields or drag and resize bars. | ✓ |

The user chose 1B and 2B on 2026-12-15 and requested automatic continuation and testing.

## Decided autonomously

[auto] [Calendar] — Q: "How will fields and gestures agree on day counts?" → Selected: "Share integer calendar-day arithmetic across fields, gestures and rendering." (reversible technical — decided autonomously: local functions can be replaced behind tests)
[auto] [Verification] — Q: "How will date behavior be checked?" → Selected: "Exercise leap days, month and year boundaries, weekends, daylight-saving transitions, and distant time zones." (reversible technical — decided autonomously: the matrix extends existing test fixtures)

## the agent's Discretion

Routine implementation and tests within the accepted decisions.

## Deferred Ideas

Plane task linkage remains separate.

## D13-S1 — Approved 2026-12-15

The user chose Option A. Store one native chart with an ordered task list and reserve the entire chart during each edit. Separate native objects for individual rows were the alternative.
