# Retrospective

## v1 · 2026-12-18

Matching browser replays by project, file and exact title made it possible to reconcile 291 prior nonpasses without losing the original failures. Recording the browser version also exposed the difference between the pinned Firefox failure and the comparison run.

The [audit](milestones/v1-MILESTONE-AUDIT.md) found six missing summary declarations, four template requirements with explicit deferrals and stale reports across 13 phases. For the next milestone, record requirement IDs at plan completion and refresh affected verification after shared code changes. Run release checks on a clean candidate so the tested tree matches the tag.

The [backlog](ROADMAP.md#backlog) preserves open work. The discarded load test remains outside that queue.
