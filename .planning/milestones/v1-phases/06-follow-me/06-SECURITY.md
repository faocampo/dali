---
phase: "06"
slug: follow-me
status: verified
threats_open: 0
asvs_level: 1
register_authored_at_plan_time: true
created: "2026-10-21"
---

# Phase 6 — Security

L1 source/contract review of the authored threat register. High is the blocking threshold. This is a mitigation-presence review, with focused automated evidence; it does not claim production penetration testing or replace native acceptance.

## Trust boundaries

Authenticated session to board/connection, peer metadata to browser UI, asynchronous fullscreen/camera responses to the current runtime, and synthetic evidence to repository publication.

## Threat register

| Threat | Category | Component | Severity | Mitigation evidence | Status |
|---|---|---|---|---|---|
| T-06-01 | Information disclosure | test fixtures | high | Synthetic account names and example domains; scoped teardown; screenshots/logs remain ignored; staged source privacy check | closed |
| T-06-02 | Tampering | verification oracle | medium | Native camera/fullscreen/revision assertions, retained failed runs and distinct injected refusal cases | closed |
| T-06-03 | Spoofing | presence publication | high | server/boards/presence.ts exact keys and server-owned origin; collaboration.ts current session and same-board membership | closed |
| T-06-04 | Denial of service | camera payload | medium | Finite numeric bounds, monotonic sequence validation; follow.ts 100ms coalescing and duplicate suppression | closed |
| T-06-05 | Tampering | navigation | medium | Native dispatcher detach before camera delta; camera/revision invariance and physical-trackpad human pass | closed |
| T-06-06 | Denial of service | follow graph | medium | FollowRegistry synchronous iterative cycle check, canonical source and per-connection retirement | closed |
| T-06-07 | Information disclosure | snapshot delivery | high | Stored session/role guards at fresh delivery; invalidated connections removed; client current-generation checks | closed |
| T-06-08 | Elevation of privilege | presentation routes | high | Fresh owner/editor guards, session connection ownership, exact attempt/presentation checks; Viewer start denied | closed |
| T-06-09 | Tampering | editing inhibition | high | Finish native editing; scoped inhibitor; current write authority on release; presenter edits retain normal reservation/save checks | closed |
| T-06-10 | Denial of service | presentation lifecycle | medium | 15-second provisional expiry; bounded ordered replay fence; cleanup retries/timeout and exact-connection interruption; successor acknowledgment prevents stale cleanup retirement | closed |
| T-06-11 | Tampering | async presentation | high | Root/attempt/generation guards; awaited camera admission; canceled late successes rejected; Stop/Leave fences; failure and successor regressions | closed |
| T-06-12 | Information disclosure | fullscreen recovery | high | Current-scope metadata purge; authorized invitation retained for focus only while scope is current; failed exit retains reachable neutral recovery | closed |
| T-06-13 | Spoofing | status UI | medium | React-escaped authorized names and controller-derived status. UI review C1 flags missing unavailable-camera explanation on disabled peer controls | open — below high threshold |
| T-06-14 | Denial of service | exit controls | medium | In-root 44px Stop/Leave/Cancel/Exit; focus/layout regressions; native Chromium/macOS user acceptance | closed |
| T-06-15 | Repudiation | acceptance evidence | medium | Candidate-specific acceptance, failed-run retention, scoped human metadata and explicit native Firefox/Safari limits | closed |
| T-06-SC | Tampering | dependencies | high | No new dependencies or installs in these repairs; package manifest/lockfile unchanged | closed |

## Accepted risks

No new accepted risks. T-06-13 remains an explicit non-blocking UI explanation warning, not a user-accepted risk. Inherited global-header overflow and Phase 5 deferrals retain their prior scope.

## Security audit

- Threats total: 16 distinct rows; repeated supply-chain rows consolidated.
- Closed: 15; open below threshold: 1; high/critical open: 0.
- Three lifecycle findings from code review were repaired and independently re-reviewed as resolved. The original findings and intermediate failed repair remain in 06-REVIEW.md.
- Client/server regressions and candidate-specific browser results are recorded in 06-ACCEPTANCE.md. The approved human evidence is Chromium on macOS only.
- Authorized metadata retention during exit does not bypass the current-scope check; scope-loss tests require protected names/invitations to be purged.

## Sign-off

All threats have a mitigation disposition. No blocking mitigation gap was found at L1 depth. Native platform and visual advisory limits remain in the acceptance/UI records.
