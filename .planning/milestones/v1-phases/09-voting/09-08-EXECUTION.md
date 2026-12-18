# Plan 09-08 execution evidence

Status: plan execution complete. Phase-wide acceptance remains open.

## Scope and preserved work

The approved plan covers canvas-only duplicate, editable archive and recovery-fork transfers. Existing unrelated working changes remain outside this work. The two public guides were complete pre-existing untracked files; the parent authorized preserving their contents and keeping only the voting additions as a separately reviewable patch, with the complete guides unstaged.

## Attempts

- Initial server run: three fixture setups failed because sandboxed localhost listening was denied. No behavior assertion ran; this is infrastructure evidence.
- Authorized server rerun: 3/3 passed in 1.10 seconds. Each active/completed/canceled source exercised duplicate, import and recovery-fork endpoints; all seven destination voting relations were empty, source voting rows/document bytes unchanged, and a deliberate new destination session succeeded. Existing transfer allowlists already enforce this boundary; no artificial regression was introduced.
- Initial browser startup: the new native-card helper lacked its closing brace. TypeScript rejected the test; this is fixture evidence. The brace was corrected and both static checks passed.
- First rendered browser attempt: archive export/byte inspection succeeded; the duplicate did not expose the expected recovery-copy status. The test was corrected to follow the existing ordinary-copy library navigation contract.
- Next rendered attempt: the Duplicate board dialog exposed `Snapshot reader cannot write or fetch outside its captured documents.` Source inspection identified the captured reader inheriting `liveSupported`, causing live transport initialization through its captured-document-only fetch adapter. The parent authorized a narrow ownership extension to `src/boards/operations.ts` (ordinary duplicate orchestration). Its snapshot reader now explicitly disables live support/enabling. The pre-existing workspace adapter edits remain untouched.
- Independent recovery-fork browser run: divergent and unknown local-version cases both passed in Chromium (2/2, 30.8 seconds including startup). They used actual interrupted live transport, retained local native changes, real private-copy staging/commit, fresh identities, idle destination voting and editable/reopened content. All seven voting relations and source document bytes remained unchanged.

## Recovery route mapping

`RecoveryVersionDialog` (native version-choice controls) accepts divergent, unknown, unchanged and restored reasons. Divergent/unknown/unchanged offer Create private copy. Restored means restored editing permission and instead offers Restore pending edits. A changed server recovery epoch is fenced before the version-choice flow and exposes Download recovery copy / Open restored board through `RecoveryStateView` (recovery-state controls). It must be checked through recovery-download/import and fresh-epoch endpoint validation, not mislabeled as direct private-copy UI.

## Evidence boundary

Original failed reports are retained outside publishable repository content. No Phase 5 heavy-load or deferred acceptance work was run. The parent owns STATE/ROADMAP/requirement bookkeeping and later phase verification.

## Committed tracer and expansion

- Task 1 commit: `cddea0a`, `fix(09-08): isolate canvas copies from live voting transport`. Complete Chromium tracer passed 4/4 in 37.0 seconds. Its committed feedback gate reran server 3/3 (1.17 seconds) then Chromium 4/4 (36.7 seconds), before expansion.
- Expanded server suite passed 19/19 (3.47 seconds). Eighteen lifecycle/role/epoch combinations cover 48 committed transfers, with all seven voting relations empty in the fresh destination, source voting/document preservation and deliberate new destination sessions. The restored cases call the actual epoch-reset helper, reauthenticate and reject the old epoch; this tests restored-epoch semantics, without claiming a new full backup/restore run. The remaining case checks Viewer copy/export/fork denial and system-Viewer import denial without staging side effects.
- Expanded browser attempt 1 passed two Chromium copy/archive journeys, including a committed but unconfirmed source voting receipt; it then failed the comment-copy assertion because the reloaded thread had not been loaded into the captured recovery companion. Fixture repair 1 explicitly opens and reads that thread before interruption.
- Expanded browser attempt 2 again passed those two journeys; the recovery-fork image assertion compared against a newly randomized canary. Fixture repair 2 retains and compares the original uploaded byte buffer. The preserved comments assertion passed in that run.
- Expanded browser attempt 3 passed seven Chromium journeys, including both comment/image forks and Editor/original-owner/Viewer controls. The changed-epoch case timed out at the wrong save-status locator. Its rendered snapshot shows `Changes waiting to save, Open save details`. Fixture repair 3 uses that exact control with a bounded visibility assertion. No timeout was extended. Graphics mailbox and teardown diagnostics remain retained without claiming a diagnosed graphics fix. Sixteen Firefox/WebKit cases did not run after the stop-on-failure gate.
- Both complete public guides remain unstaged. Their original contents are exact prefixes of the updated files, every local Markdown link resolves in the current workspace, and the voting-only unified patch is retained outside the repository for parent integration. Existing linked untracked guides were not published.

## Final results

The fourth expanded browser attempt passed all 24 cases, eight journeys in each of Chromium, Firefox and WebKit, in 3.2 minutes. It had no skipped or retried cases. Both final static checks passed after the last locator edit. The 19-case server suite remains current: no server changes followed it. Task 2 committed as `85750da`, `test(09-08): verify private voting across role and recovery transfers`.

The eight browser journeys per engine are active voting with a committed/unconfirmed source receipt through duplicate/archive import; completed voting through duplicate/archive import; divergent and unknown native private forks with captured comments and exact local image bytes; Editor, original-owner/system-Viewer and Viewer role controls; and changed-server-epoch recovery download/import. Destination native edits persist, all seven voting relations are empty before a new session, source rows/document bytes remain unchanged, unrecognized voting archive companions are ignored, and source pending receipts stay scoped to their original board.

The dialog's unchanged reason is not a separate currently reachable fork trigger: equal known baselines auto-replay before the choice branch, as covered by the existing collaboration-recovery scenarios. The server fork matrix also creates destinations against unchanged source content. Restored permission remains a restore-pending-edits action, while the changed-server-epoch browser journey uses the supported recovery-download/import path. Epoch manipulation in that browser fixture exercises the fencing and transfer boundary; actual whole-database restore evidence remains the prior plan's storage suite.

No new dependency, endpoint or schema was introduced. The only production edit disables live transport in an immutable duplicate snapshot reader. The two complete pre-existing guides remain intentionally uncommitted under the parent's scope instruction; their approved voting additions are present and separately reviewable. Source/test commits are complete, with no unexpected tracked deletion or goal-blocking stub.
