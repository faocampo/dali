# Plan 07-09 execution evidence

## Completed tasks

- Task 1: RED `ecd689d`, GREEN `f3b329a`. Corrected RED collected one failing atomic staging assertion; the preceding malformed native fixture failure is retained separately. Final service gate 3/3; final native archive import, restart and ordinary duplication gate 1/1 (6.0 seconds assertions, 30.7 seconds including setup). Both static checks passed.
- Task 2: RED `36dbfce`, GREEN `0f86115`. RED collected five cases with two intended failures. Expanded server backup/restore gate 66/66 across three files. Final native private fork, original authorship, unknown source records, lost commit and restart gate 1/1 (5.2 seconds assertions, 30.0 seconds including setup). Both static checks passed.

## Task 3 completed

RED `eaab4b3` collected 26 controller/storage cases: 25 passed and the missing explicit restoration entry point failed. Implementation and expanded strict transaction fixtures pass 28/28 (361 ms). Both TypeScript checks passed after narrowing the controller's injected storage interface to its existing dependencies.

Native attempt 1 reached foreign-account import but the fixture omitted source read access; commit returned 404. The 120-second timeout and original runtime diagnostic are retained. Correction 2 gives that account read access to acknowledged source history while retaining assertions that private text and restoration actions are unavailable.

Native attempt 2 passed account isolation, injected storage failure retention, reload, explicit private restoration, selecting the recovered draft, filtering and reopening without sending. It then timed out at disabled Send reply. Imported boards retain `live_enabled=0`; the existing comments transport requires an opted-in live connection and reservation. This intersected the retained Phase 5 activation boundary. At that checkpoint no production activation change was made. Test-only activation would narrow the original user-facing acceptance, so it was not applied.

Task 3 GREEN is `f91d93e`. Final full recovery native suite passed 9/9 in 1.7 minutes; subsequent private-proof tightening passed all seven affected native cases in 1.0 minute. Those cases cover ordinary/recovered activation, unchanged inactive flags on read/restore, activation retry with identical identity, one committed send after lost response and reload, explicit original-submission reconciliation, offline fork, draft filtering/resolution/reopening, storage failure, and restoration/activation cancellation on downgrade, revocation, account replacement and navigation. The two existing unknown/offline regression cases remain supported by the preceding full run.

Final server backup/import/restore suite passed 66/66 in 32.23 seconds. Capture/controller/outbox/storage suite passed 87/87 in 564 ms; the final bounded local-record refinement passed 10/10 storage cases in 322 ms. Both final TypeScript checks and whitespace checks passed. No required case was skipped.

### Bounded node repair and retained failures

The executor fix counter reached its limit across the initial interface correction, foreign-source fixture correction and activation work. The default-enabled node repair workflow decomposed the remaining task in memory into activation lifecycle, private transition evidence and the original full gate; no task or plan acceptance was pruned.

- Activation run failed after 22.8 seconds because the native selection subscription cleared the target after remount. Repair 1 restores the native entity selection before normal selection synchronization; the native case then passed 1/1 in 8.2 seconds (59.1 seconds with setup).
- A new unit assertion initially assumed reauthorization reused a cleared controller scope. The corrected assertion performs fresh authorized selection before continuing the durable operation; 29/29 controller/storage cases passed.
- Expanded transition run passed the fork case but failed the archive case after 5.0 seconds because it observed the preexisting Check again control before retry submission. Repair 1 awaits the actual committed response interception and enabled reconciliation control; the complete transition case passed in 10.4 seconds (42.4 seconds with setup).
- The final scoped review removed a private trust shortcut: source read permission plus uploaded account/document claims cannot prove ownership of private draft bytes. Exact local capture records now work across browser tabs, with 32-record and 8 MiB bounds; failed persistence retains only current-page proof. Forged source/account claims remain privately inaccessible even when acknowledged history imports. No native failure occurred after this tightening.

## Scope amendments

The orchestrator approved minimal import-local integration, reusable recovery-details wiring in the existing version dialog and save details, recovery-aware backup validation with paired malformed/valid cases, and strict storage transaction tests. After the user resolved activation, the orchestrator approved App/runtime/CommentsPanel lifecycle dependencies and their tests. These are bounded integration dependencies of the original three tasks. Historical attribution confers no current authority; private sections stay local and require verified same-account explicit restoration.

All failed evidence is retained in ignored local verification artifacts. Phase 5 backlogs 999.9–999.12 and Phase 6 native follow-up 999.13 remain deferred. COMMENT-01 remains open until phase verification.

## Resolved human decision: collaboration activation

The orchestrator confirmed this was a consequential activation decision and requested a checkpoint before further implementation. Checkpoint `e3ed484` preserved the incomplete state and failed evidence. The user subsequently selected option 1, as recorded below, and execution completed under that authorization.

Authority and implementation references:

- [05-01-SUMMARY.md](../05-real-time-collaborative-editing/05-01-SUMMARY.md#remaining-phase-obligations), lines 27 and 94: “Keep collaboration activation gated” and “Ordinary boards retain existing behavior while activation is gated.”
- [05-02-EXECUTION.md](../05-real-time-collaborative-editing/05-02-EXECUTION.md), lines 39 and 166: keep ordinary activation gated; no general live-board activation claimed after the scoped gate passed.
- [05-03-EXECUTION.md](../05-real-time-collaborative-editing/05-03-EXECUTION.md), line 56: “General collaboration activation remains gated.”
- `server/boards/collaboration.ts:61`: migration defaults the persisted flag to zero. `server/boards/routes.ts:197` and `server/boards/imports.ts:180` omit it when creating ordinary and recovered boards.
- `server/boards/routes.ts:51`: both descriptor flags derive exclusively from the persisted flag; no separate configuration policy enables them.
- `src/canvas/account/board-workspace.ts:96`: the live source is constructed only for a supported descriptor. `src/canvas/comments/CommentsPanel.tsx:83` requires a connected live source; its mutation path acquires the existing reservation before sending.
- `server/boards/collaboration.ts:146–157`: the existing explicit connect endpoint accepts activation only after mutation-boundary protections, current read authorization and a fresh transactional write check. `src/canvas/account/live-source.ts:263` requests that activation when an existing live source starts for a writer.

| Option | Concrete behavior | Consequence |
| --- | --- | --- |
| Activate on explicit comment Send | A currently authorized writer choosing Send on an ordinary or recovered board activates the existing live transport, reauthorizes, acquires the required reservation, and submits the immutable operation. | Removes the activation gate for that explicit action; requires lifecycle, retry and all ordinary/recovered-board acceptance coverage. |
| Add explicit Enable collaboration action | An authorized writer first enables collaboration through a visible action using the existing endpoint, then reviews and sends the retained draft. | Preserves explicit activation consent with an additional user action; requires approved wording, placement and current-authority checks. |
| Separate comments transport | Comments gain a distinct connection/reservation lifecycle without activating native document collaboration. | Larger architectural change requiring planning and revised transport/lifecycle verification. |

The user explicitly selected option 1 on 2026-10-25: a currently authorized writer choosing comment Send may activate collaboration through the existing protected transport. This resolves the activation decision for ordinary and recovered boards. Opening history, restoring a draft, reconnecting, filtering, resolving and reopening do not authorize a new send. Interrupted submissions retain their immutable identity and explicit reconciliation path.

Execution resumed with the existing task 3 changes preserved. The implementation must establish fresh authority and the existing reservation before submission, fence account/role changes across activation, and retain the original draft on failure. Native acceptance must exercise the visible Send action on a default inactive board rather than preactivate a fixture. Completed tasks 1 and 2 remain intact.
