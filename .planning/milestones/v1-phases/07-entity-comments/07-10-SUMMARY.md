---
phase: 07-entity-comments
plan: "10"
status: complete
subsystem: comments-acceptance
requirements-completed: [COMMENT-01]
completed: 2026-11-02
---

# Plan 07-10: Comments acceptance

Completed both the assertion-matrix task and mandatory human checkpoint, with the explicit WebKit Undo exception 999.16.

## Delivered

Persistent native-entity discussions, author actions, live reading/drafts, recovery and current authorization are covered by the preceding nine completed plans. Final UI refinements provide compact grouped author/avatar headings, hidden deleted rows, stable draft feedback, transient send feedback, footer actions, accessible icon-only toolbar entry and deliberate panel dismissal.

## Verification evidence

- Revised complete browser matrix: 107 passed, four failed in 13.3 minutes. Chromium 37/37, Firefox 37/37, WebKit 33/37.
- Two recovery fixture failures were corrected with unchanged product source; repeated follow-up passed 24/24 across the three engines in 4.3 minutes. Raw failures remain recorded.
- Composed reports cover 72 criterion IDs per engine. Two original WebKit composer Undo failures remain explicitly deferred.
- Revised client suite: 401/401. Earlier full serialized server prerequisite: 536/536; revision scopes remain in the execution record.
- Both TypeScript checks passed again on 2026-11-02. No new full regression was run for this documentation-only closure.
- Synthetic desktop/narrow visual report and rendered review were inspected. User approved final refinements on 2026-11-02; earlier native review scope is Chrome on macOS.

## Threat dispositions and limits

T-07-27: preserve raw failed matrix, scoped composed follow-up and user-confirmed exceptions. T-07-28: review artifacts use synthetic identities/content; local operational metadata stays ignored. T-07-SC: no dependency installations during this acceptance follow-up. Both bespoke draft/recovery prohibitions are human-confirmed. No private artifacts or runtime host paths are published by this record.

Actual total execution cost was not tracked; individual measured runs are recorded above and in [07-10-EXECUTION.md](07-10-EXECUTION.md) (execution chronology, failed attempts and acceptance).

## Next

Phase 8: Shared Timer. Preserve all prior deferred validation, including 999.16.
