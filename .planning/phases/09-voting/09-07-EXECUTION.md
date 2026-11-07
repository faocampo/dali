# Plan 09-07 execution evidence

Scope: confirmed end/cancel, aggregate-only results, terminal races and durable retention. Synthetic identities and content only; unrelated work remains outside plan commits. Server/browser suites run serially with one worker.

## Task 1 test-first evidence

- The first server attempt could not open the synthetic OIDC listener in the restricted sandbox (`listen EPERM`). This is infrastructure evidence, not behavioral RED.
- The listener-capable rerun executed three terminal tests. All failed on the intended missing end/cancel behavior: HTTP 400 instead of the required 200 acknowledgment. The complete unchanged TAP report passed `tdd-red-evidence` with `RED_EVIDENCE_OK`; semantic review confirmed the authenticated fixture completed before the terminal assertion. Raw reports remain outside publishable content.
- Initial static checking found an unused fixture import and the test's cast across the intentionally unextended action union. The test-only correction removed the unused import and made the unknown boundary explicit. Both static checks passed before RED commit `508af57`.

## Task 1 implementation checks

- Initial implementation static checking found that TypeScript did not narrow the combined terminal action type from its two action literals. A structural discriminant now narrows the terminal branch; both static checks passed.
- Terminal server suite: 3/3 passed, 1.01 seconds including runner startup.
- Initial authenticated Chromium tracer: 1/1 passed, 26.9 seconds including startup. It verifies confirmation focus/Escape, end, durable refresh, Viewer results, deliberate fresh draft/back navigation, default allowance, and cancel without results.
- The tracer was then expanded to verify native card movement and saved comments after completion; subsequent outcome is recorded below.

The expanded tracer passed 1/1 in 28.5 seconds including startup, with native movement and a saved post-result comment. Task 1 was committed as `f2a8ef0` after both static checks passed.

## Task 2 server and client evidence

- Tests were added before any further production change. The first combined run passed 132/137 in 42.85 seconds. All terminal races, current-access barriers and corrupted-terminal backup cases passed against Task 1's implementation. This is test-only expansion of behavior already implemented in Task 1; these passing cases are not claimed as RED evidence.
- Five restore cases failed at setup, before restore: the existing synthetic shape omitted `shapeType`, which the earlier eligibility implementation requires. The new restore cases had reused that fixture. The fixture now supplies `rect`; post-restore reads explicitly use the newly issued epoch while old mutation epochs remain rejected. This is fixture repair attempt 1, without a production change.
- Focused restore rerun: 5/5 passed in 1.97 seconds; the 21 other cases were deliberately filtered out, then executed in the full group. Actual restore covers joined active ballots, ended aggregates, canceled state and zero-result completion after deletion. An earlier backup retains its point-in-time ballot despite later terminal cleanup. Minimal receipts survive actual restore.
- Complete required server group passed 138/138 in 45.57 seconds: results, access, backup and restore. It includes structural rejection of terminal personal metadata and malformed ranks. No cases were skipped in this complete group.
- Client voting/journal regression initially passed 19/20. The old pending-recovery fixture represented cancellation with active setup cards and omitted terminal results. It now supplies the approved aggregate-only DTO and terminal roster response while preserving exact-operation/no-resubmission assertions. This is fixture repair attempt 2, without a production change. Final client run passed 20/20 in 521 ms.
- Terminal races use signaled precommit barriers, real native document pushes and Undo: vote/end in both orders; end/cancel with either winner; delete/end in both orders; post-end Undo; delete/Undo/stale ballot; receipt-storage rollback for end/cancel. Historical aggregate/receipt retention, latest-session-only projection and all ten End/Cancel access faults execute.

The three-engine deletion matrix and final held-End-response tracer run after these checks; their outcomes are recorded below once available.

## Browser setup race and bounded repair

- First deletion matrix: five passed, the new Firefox case failed before Start while its invitation checkbox remained disabled with Loading participants, and three WebKit cases did not run. The runner also reported Firefox pagehide timeout, graphics and Juggler cleanup errors. These original errors remain retained; a later passing run does not establish each browser diagnostic's cause. Total run: approximately 2.7 minutes.
- A deterministic client test independently established a controller race: an identical live snapshot increments the request serial while the authorized roster is loading, so the roster response is discarded. The pending UI retains an old display name but has no current roster. This defect affects both initial and fresh-session setup.
- The first unchanged TAP report was rejected as `INVALID_RED` because Vitest emitted a multiline expected array the parser could not accept. The equivalent scalar account-ID assertion was rerun against unchanged production code and passed `RED_EVIDENCE_OK`. Both reports were preserved. RED commit: `69d4a99`.
- Repair attempt 3 ignores an identical live poll while a current writer's roster remains unresolved. New lifecycle revisions still advance the snapshot and retire obsolete work. The client voting/journal suite passed 21/21 in 620 ms. The focused Firefox result-deletion/Undo journey passed 1/1 in 30.3 seconds including startup. Both static checks passed.
- No arbitrary waits, forced clicks, retry settings, console suppression or weakened result assertions were introduced. The first Firefox failure artifact was retained outside publishable content before subsequent runs.

Final verification additionally holds an acknowledged End response, dismisses the pending confirmation and panel, verifies duplicate End is disabled, then releases the original response and expects actor-only results reopening. This exercises the original issued request through dismissal.

## Execution checkpoint: nested Escape while End is pending

The final complete deletion matrix passed **9/9** in approximately **1.1 minutes**, across Chromium, Firefox and WebKit, with no skips or retries. Each engine passed active deletion/refund, rejected deletion/readback, and completed deletion retaining rank/total with authoritative Undo restoring locate.

The subsequent held-End-response Chromium tracer failed at `tests/voting.spec.ts:324`: after Escape dismissed the pending confirmation, the expected disabled End voting button was absent. The captured page shows the Voting panel collapsed. The End request had reached the server and was acknowledged; its response remained deliberately held. The assertion remains unchanged. The request's later timeout and route cleanup error are retained alongside this failure. The previous tracer without this held-response expansion passed; it does not establish this newly exercised behavior.

Likely investigation point: `src/header/VotingControls.tsx` has a document-capture Escape handler that checks whether the event target is inside a dialog before collapsing the panel. The submitted confirmation disables its focused action. If focus moves to the body, the outer handler may act on the same Escape as native dialog cancellation. This is a hypothesis to verify, not a completed repair.

The executor stopped further fixes at the three-attempt limit. No additional approval is required for this implementation repair; the parent owns continuation. The parent explicitly requested checkpoint documentation only, with no completion summary or roadmap/state advancement.

Verified production repair committed as `d8d7de3`: the two-line duplicate-live-poll guard in `src/canvas/account/voting.ts`. Its deterministic RED test is committed in `69d4a99`; client suite 21/21, focused Firefox 1/1, full deletion matrix 9/9 and both static checks passed after the guard. The expanded required server group passed 138/138 before this client-only guard. Both static checks were repeated successfully immediately before the repair commit. No tracked files were deleted.

Remaining uncommitted owned test work: `server/boards/voting-access.test.ts`, `server/boards/voting-results.test.ts`, `server/storage/backup.test.ts`, `server/storage/restore.test.ts`, `tests/voting-deletion.spec.ts`, and `tests/voting.spec.ts`. The first five passed their required checks; the last contains the failed held-response expansion and earlier passing post-results edit/comment flow. Preserve all unrelated dirty files.

Queued existing-server regression files did **not** run because the shell chain stopped on the tracer failure: voting, voting-concurrency, voting-deletion, voting-receipts and voting-privacy. Remaining continuation work: repair nested Escape, rerun the held-response tracer, run the queued server regressions and relevant static checks, commit Task 2, create the completion summary, then let the parent advance phase metadata. No Phase 09-08 work began.

## Authorized continuation: nested Escape repair

The parent diagnosed and repaired the nested Escape behavior by suspending the outer panel's document-capture Escape handler for the lifetime of a confirmation. The effect now depends on both panel-open state and confirmation state. Native dialog cancellation owns Escape while the confirmation exists, even when the disabled submission control no longer owns focus. This avoids relying on the event target to determine overlay ownership.

The parent's focused actual held-response Chromium tracer passed 1/1 in 28.8 seconds including startup. The executor resumed with ownership of this narrow repair and the retained test changes. Both TypeScript checks passed again. The previously queued five voting server regression files passed **50/50** in **11.85 seconds**. The three-engine terminal tracer result and final commit are recorded below after verification.

The historical checkpoint above remains an accurate attempt record, superseded only by the subsequent verified completion. Prior failed browser diagnostics and the earlier Plan 09-05 timer console issue retain their original evidence boundaries.

## Final verification

The final command `npm run test:browser -- tests/voting.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --grep @09-07 --max-failures=1` passed **3/3** in **52.6 seconds**. All three engines verified pre-submission Escape, held acknowledged End with duplicate submission disabled, dismissal of the submitted confirmation while retaining the outer panel, dismissal of that panel while the issued request remains tracked, actor-only result reopening after response release, Viewer results without restart, refresh, native card movement, saved comments, fresh unchecked invitations/default allowance, Back to results, and confirmed cancellation without totals.

The complete verified scope is 138 terminal/access/backup/restore server cases, 50 additional voting server regressions, 21 client cases, nine deletion browser cases and three terminal browser cases. Focused reruns are subsets of these totals. Both static checks and owned-file whitespace/privacy review passed before the final source commit. No test skips, retries, assertion suppression or unresolved required verification remains. The parent retains phase-wide metadata ownership and later-phase acceptance gates.

## Implementation adjustments

- The durable action union also lives in `src/canvas/voting/storage.ts`; its narrow extension is necessary for end/cancel to use the existing journal and digest protocol.
- The previous backup validator required a result for every frozen setup card. Approved end semantics exclude cards deleted before completion. The validator now requires a result for every available terminal card. Terminal availability reconciliation only updates cards with frozen results, so Undo cannot invent an excluded result; setup rows remain retained.

The parent retains phase-wide state, roadmap and requirement-update ownership. Prior acceptance deferrals and the unestablished Plan 09-05 timer console failure remain unchanged.
