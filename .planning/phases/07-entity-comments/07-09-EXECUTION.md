# Plan 07-09 execution evidence

## Completed tasks

- Task 1: RED `ecd689d`, GREEN `f3b329a`. Corrected RED collected one failing atomic staging assertion; the preceding malformed native fixture failure is retained separately. Final service gate 3/3; final native archive import, restart and ordinary duplication gate 1/1 (6.0 seconds assertions, 30.7 seconds including setup). Both static checks passed.
- Task 2: RED `36dbfce`, GREEN `0f86115`. RED collected five cases with two intended failures. Expanded server backup/restore gate 66/66 across three files. Final native private fork, original authorship, unknown source records, lost commit and restart gate 1/1 (5.2 seconds assertions, 30.0 seconds including setup). Both static checks passed.

## Task 3 in progress

RED `eaab4b3` collected 26 controller/storage cases: 25 passed and the missing explicit restoration entry point failed. Implementation and expanded strict transaction fixtures pass 28/28 (361 ms). Both TypeScript checks passed after narrowing the controller's injected storage interface to its existing dependencies.

Native attempt 1 reached foreign-account import but the fixture omitted source read access; commit returned 404. The 120-second timeout and original runtime diagnostic are retained. Correction 2 gives that account read access to acknowledged source history while retaining assertions that private text and restoration actions are unavailable.

Native attempt 2 passed account isolation, injected storage failure retention, reload, explicit private restoration, selecting the recovered draft, filtering and reopening without sending. It then timed out at disabled Send reply. Imported boards retain `live_enabled=0`; the existing comments transport requires an opted-in live connection and reservation. This intersects the retained Phase 5 activation boundary. No production activation change has been made. Test-only activation would narrow the original user-facing acceptance, so it has not been applied.

Task 3 has no GREEN commit or final acceptance. Remaining native scope includes permission downgrade, revocation and account replacement during delayed restoration, offline fork, original submission reconciliation, and explicit send under authorized live activation. The final scoped regression/static checks and plan summary remain pending.

## Scope amendments

The orchestrator approved minimal import-local integration, reusable recovery-details wiring in the existing version dialog and save details, recovery-aware backup validation with paired malformed/valid cases, and strict storage transaction tests. These are bounded integration dependencies of the original three tasks. Historical attribution confers no current authority; private sections stay local and require verified same-account explicit restoration.

All failed evidence is retained in ignored local verification artifacts. Phase 5 backlogs 999.9–999.12 and Phase 6 native follow-up 999.13 remain deferred. COMMENT-01 remains open until phase verification.

## Blocking human decision: collaboration activation

Task 07-09-03 remains incomplete. The orchestrator confirmed this is a consequential activation decision and requested a checkpoint before further implementation. No completed plan summary or progress advancement is authorized by the partial evidence.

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

Await explicit user disposition. No automatic activation, fixture-only acceptance substitution, or further task implementation proceeds at this checkpoint. The current task's source and test edits remain uncommitted for continuation; completed task commits remain intact.
