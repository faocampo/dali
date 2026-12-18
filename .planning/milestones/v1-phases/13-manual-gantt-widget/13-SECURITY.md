---
phase: "13"
slug: manual-gantt-widget
status: verified
threats_open: 0
register_authored_at_plan_time: true
asvs_level: 1
created: "2026-12-15"
---

# Phase 13 security review

This review covers the three controls identified during planning. It checks the implementation and the local tests for those controls. The configured blocking threshold is high. Deployment settings and external identity providers are outside this review.

## Trust boundaries

| Boundary | What crosses it | Enforcement |
| --- | --- | --- |
| Editor to shared board | Task identity, title, day range, color and ordered chart data | Current write access, chart reservation, identity and schema checks |
| Shared board to personal template | Independent chart objects | Admission checks before insertion, independent copies and an operation receipt |
| Browser to test evidence | Synthetic tasks, test roles and exported pixels | Isolated test boards, local output and summarized findings |

## Threat register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
| --- | --- | --- | --- | --- | --- | --- |
| T-13-01 | Tampering and elevation of privilege | Task changes | high | mitigate | Validate stored charts, check current write access and reject stale changes under reservation. | closed |
| T-13-02 | Tampering and replay | Reusable charts | high | mitigate | Validate captures and reconcile the original insertion identity before allowing another write. | closed |
| T-13-03 | Information disclosure and elevation of privilege | Browser verification | high | mitigate | Exercise viewer, demotion and recovery paths on synthetic boards. Review the public evidence separately from local test output. | closed |

## Evidence

- **T-13-01.** The [task validator](../../../../src/gantt/calendar.ts) (date round trips, inclusive ranges and allowed colors) feeds the [chart validator](../../../../src/gantt/model.ts) (version, shape type and unique task IDs). The [server admission path](../../../../server/boards/change-footprint.ts) (native object validation) and [board tests](../../../../server/boards/gantt.test.ts) (invalid data and ownership cases) cover malformed writes. The [chart mutation](../../../../src/gantt/native.ts) (identity, lock and write checks) rechecks the object after acquiring its reservation. The [document commit](../../../../server/boards/documents.ts) (transactional board access, reservation and history checks) verifies the write on the server.
- **T-13-02.** The [template repository](../../../../server/templates/repository.ts) (saved object validation) uses the same chart validator. The [template tests](../../../../server/templates/gantt.test.ts) (invalid captures and independent starters) cover malformed dates, duplicate IDs, unexpected properties and unsupported versions. The [insertion handler](../../../../src/templates/native.ts) (original operation identity and receipt) reconciles an uncertain write. The lost-acknowledgement journey checks a single submission and a single chart after reload.
- **T-13-03.** The [authenticated board tests](../../../../tests/gantt.spec.ts) (viewer navigation, two writers, role loss, recovery and peer-safe Undo) verify that revocation leaves saved tasks unchanged. The [fixture](../../../../tests/follow-me-fixtures.ts) (synthetic accounts and reservation response checks) checks the affected object, actor and rejection before consuming one matching browser error. The [verification report](13-VERIFICATION.md) (local results and limits) contains aggregate outcomes. Screenshots, databases and logs stay local.

## Accepted risks log

No accepted risks.

## Security audit trail

| Audit date | Threats total | Closed | Open | Method |
| --- | --- | --- | --- | --- |
| 2026-12-15 | 3 | 3 | 0 | Inline level 1 source review and synthetic regression tests |

## Sign-off

All three planned threats have verified mitigations. The plan summaries identified no additional threat flags. No exception or transfer was used.
