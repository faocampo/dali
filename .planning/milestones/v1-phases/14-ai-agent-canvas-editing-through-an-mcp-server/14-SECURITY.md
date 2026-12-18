---
phase: "14"
status: verified
threats_open: 0
register_authored_at_plan_time: true
asvs_level: 1
created: "2026-12-15"
---
# Phase 14 security review

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|---|---|---|---|---|---|---|
| T-14-01 | Unauthorized delegation or disclosure | OAuth and canvas read | High | Mitigated | Registered redirects, S256, resource binding, one-use code, per-session access, allowlisted projection | Closed |
| T-14-02 | Conflicting or repeated edits | Native board update | High | Mitigated | Revision, digest, current role, full footprint, reservation, recovery epoch and backup fence | Closed |
| T-14-03 | Unintended deletion | Review surface | High | Mitigated | Origin and account checks, same session, operation identity, exact revision, dependent objects, anti-framing | Closed |

## Evidence

The [server tests](../../../../server/mcp/routes.test.ts) (synthetic OAuth, direct HTTP and native operations) exercise callback and resource substitution, wrong proof key, expiry, replay, bad origin, demotion, revocation, backup failure, stale revisions and a second account trying to approve. The [browser tests](../../../../tests/agents.spec.ts) (account, participant and consent flows) exercise client display, distinct session sign-in, viewer limits, connected shape labels, deletion, Undo and disconnect.

The [agent editor](../../../../server/mcp/edits.ts) (candidate generation and undo) generates the update internally. The agent cannot supply native bytes. The [shared transaction](../../../../server/boards/documents.ts) (storage and conflict checks) authorizes inside the same synchronous write. The [proxy](../../../../deploy/nginx.conf) (discovery, framing and referrer policy) was inspected statically. Operator configuration, third-party clients and public deployment remain outside this audit.

No risk acceptance was used.
