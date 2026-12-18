---
phase: "09"
slug: voting
status: verified
threats_open: 0
asvs_level: 1
created: "2026-11-10"
---

# Phase 9 — Security mitigation audit

## Scope and method

Inline closure audit of the 33 numbered threats and repeated dependency threat authored in the twelve approved plans. Active verify-post security hook and configured/default ASVS level 1 were checked. The register is deduplicated to 34 threats. This is an implementation-presence review with retained test evidence; it does not certify deployment security or replace final regression verification. Final voting UI delta: `0e445a2`, `61128a1`, `c906e77`, with the unrelated working-tree baseline preserved.

## Trust boundaries

| Boundary | Controls checked |
|---|---|
| Browser → voting routes | Session-derived actor, mutation/origin guard, current capability, document/epoch binding, bounded and exact input. |
| Native document → voting storage | SQL-transaction deletion/refund, generation checks, integer constraints and unique active session. |
| Server → recipient/live UI | Own ballot only, independent private cursor, final read authorization and current client scope. |
| Local pending journal → action/receipt | Immutable digest and scope, atomic ownership, exact receipt lookup and terminal rejection fence. |
| Board → copy/archive/restore | Whitelisted transfer and voting-free destinations; strict administrative backup validation and restored epoch. |
| Review evidence → repository | Synthetic captures and explicit revision, failed-run and human-scope accounting. |

## Threat register

All rows retain disposition **mitigate**. CLOSED means the planned mitigation exists in the inspected source/evidence at L1 depth.

| Threat | Severity | Mitigation evidence | Status |
|---|---|---|---|
| T-09-01 | high | `server/boards/voting.ts`: current session actor and transaction-time write/doc/epoch check; minimal writer roster. | CLOSED |
| T-09-02 | high | Same module: partial unique active index, exact-key parsers, atomic action and receipt. | CLOSED |
| T-09-03 | high | `server/storage/backup-validation.ts`: exact v14 schema and row invariants; `restore.ts`: versioned voting row counts. Backup/restore suites retained. | CLOSED |
| T-09-04 | high | `server/boards/voting-eligibility.ts`: exact native IDs, supported kinds, bounded geometry/text and fixture parity tests. | CLOSED |
| T-09-05 | high | `voting.ts`: writer-only roster route and ID/display-name projection; pending grants do not enter writers query. | CLOSED |
| T-09-06 | medium | `server/app.ts`: 16384-byte body bound; `voting.ts`: safe integers, 1–99 allowances; eligibility bounds IDs/text. | CLOSED |
| T-09-07 | high | `voting.ts`: join requirement, private revision CAS, generation check and derived remaining allowance. | CLOSED |
| T-09-08 | medium | `voting.ts`: canonical digest, actor/tab/epoch receipt key and minimal terminal receipt. | CLOSED |
| T-09-09 | high | `votingSnapshot`: explicit recipient projection with actor-filtered ballot query; privacy tests compare payloads. | CLOSED |
| T-09-10 | high | `server/boards/documents.ts`: committed native before/after identity diff and `commitVotingAvailability` inside document transaction. | CLOSED |
| T-09-11 | high | Availability generation increments; add/remove rejects stale generation even after Undo. Deletion/concurrency tests retained. | CLOSED |
| T-09-12 | medium | `src/canvas/account/voting.ts`: refund message compares only recipient own counts. | CLOSED |
| T-09-13 | high | `voting.ts`: transactional reconcile inserts a terminal rejection only when exact receipt is absent. | CLOSED |
| T-09-14 | high | Receipt query binds actor/document/epoch/digest; `src/canvas/voting/storage.ts` keys full scope and emits content-free invalidation. | CLOSED |
| T-09-15 | high | Storage claim uses atomic readwrite transaction; server own-revision CAS; suspended-tab recovery test family retained. | CLOSED |
| T-09-16 | high | `server/boards/collaboration.ts`: recipient-specific private cursor and snapshot; whole-response privacy tests retained. | CLOSED |
| T-09-17 | high | `voting.ts`: current actor/write authority and epoch rechecked after before-commit barrier. | CLOSED |
| T-09-18 | high | Live poll reauthorizes on every wake/final delivery; client controller and badges fence account/board/generation and dispose listeners. | CLOSED |
| T-09-19 | high | End/cancel deletes ballots, emits aggregate-only terminal projection and retains minimal acknowledgments. | CLOSED |
| T-09-20 | high | Terminal transition and totals share action transaction; deterministic race suites retained. | CLOSED |
| T-09-21 | high | Writer controls open explicit confirmation; route rechecks current authority; Viewer/access tests retained. | CLOSED |
| T-09-22 | high | `server/boards/voting-portability.test.ts`: raw transfer, source invariance and all seven empty voting destination tables asserted. Existing whitelist transfer path retained. | CLOSED |
| T-09-23 | high | Same suite asserts owner/editor transfers and Viewer denial, including restored epoch and system Viewer cases. | CLOSED |
| T-09-24 | medium | Existing public transfer/retention guidance and synthetic fixtures retained; no deployment details added by final UI delta. | CLOSED |
| T-09-25 | high | UI consumes own snapshot only and clears on scope changes; final observer/read-loss browser evidence retained. | CLOSED |
| T-09-26 | medium | `VotingControls.tsx`: Keep voting initial focus, busy gate and backdrop dismissal; nested focus browser regression retained. | CLOSED |
| T-09-27 | medium | Controller is scope-owned; shared tool events carry identity/tool selection; subscriptions and badge projection cleanup retained. | CLOSED |
| T-09-28 | high | `VotingBadges.tsx`: current-scope check, recipient counts and terminal totals; accessible strings derive from same projection. | CLOSED |
| T-09-29 | medium | Badge gesture cancellation and pointer-transparent overlay; locate checks exact object and explicit follow exit. | CLOSED |
| T-09-30 | medium | Existing strict UI reporter records observed assertions and failed/skipped/retried/missing obligations; historical 150/150 evidence retained. | CLOSED |
| T-09-31 | high | Execution/refinement records identify revision and source digests, distinct cases, preserved failures and unrun attempts. | CLOSED |
| T-09-32 | high | Saved synthetic results/management/chip PNGs independently inspected in this audit; no private organization content observed. | CLOSED |
| T-09-33 | medium | Final acceptance records exact user response, `c906e77`, Chrome/macOS scope and explicit remaining native deferrals. | CLOSED |
| T-09-SC | high | Final delta adds no package or lockfile change; audit installs nothing. | CLOSED |

## Accepted risks and verification limits

No new security risk was accepted by this audit. Existing native/operator/backlog deferrals remain recorded in [09-ACCEPTANCE.md](09-ACCEPTANCE.md) (scoped human disposition). Source-present closure does not turn unexecuted native checks into passes. The current orchestrator server regression reported failures during execution; its diagnosis and final result must be reconciled separately before phase advancement. No fresh full server pass is claimed here.

## Security Audit

| Date | Threats found | Closed at L1 | Open | Method |
|---|---:|---:|---:|---|
| 2026-11-10 | 34 | 34 | 0 | Inline source and retained-evidence audit; final UI delta introduces no endpoint/schema/auth surface. |

**Verdict: SECURED at the configured L1 mitigation-presence scope.** Independent final phase verification owns current regression readiness.

The parent subsequently classified the restricted server invocation as `listen EPERM` with secondary teardown failures (117 passed / 576 failed, 81.88 seconds) and started an authorized-loopback rerun. [09-CLOSURE.md](09-CLOSURE.md) (current regression ledger) owns its result. Both static checks passed. This source-presence audit does not supersede that ledger or the independent verification gate.
