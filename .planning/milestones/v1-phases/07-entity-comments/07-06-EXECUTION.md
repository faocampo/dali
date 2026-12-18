# Plan 07-06 execution record

Status: all three tasks complete. Final evidence supersedes the historical checkpoint and pending-run entries below. Approved product decisions retained.

## Scope adjustments

The executor and orchestrator reviewed a minimal twelfth-file addition: `src/canvas/comments/CommentsPanel.tsx` (shared open callback and native lifecycle selection). The panel owned private selection/open state and exposed no entry interface. This is a bounded dependency adjustment within the existing three tasks, preserving all accepted behavior.

The existing live metadata snapshot caps thread summaries at 100. Task 1 adds an authorized bounded metadata index in the already-owned `server/boards/comments.ts` (thread index and selectable validation) to support complete marker discovery. Each page rechecks board authorization; tests cover pagination and revocation. Record this endpoint in the summary threat flags.

## Task 1

- RED `c17062a`: selectable linked-document read fails 404 instead of 200; 16 existing service cases pass. Unchanged JUnit classified RED_EVIDENCE_OK.
- GREEN `2c73d27`: selectable-only identity validation, native dependency leases, lifecycle subscriptions and bounded marker index.
- 15 anchor tests pass; 19 service tests pass in 8.17 seconds; both TypeScript checks pass.
- An initial unit expectation mistakenly included a native bound method in the returned geometry value. Corrected to assert the four geometry numbers; implementation did not change for this test correction.

## Task 2

- First native RED attempt exits before collection: empty JUnit, zero tests, 29.9 seconds. Diagnostic retry reports webServer exit 2; independent static check identifies missing GfxModel bounds narrowing in the new test. The type guard is corrected and both static checks pass. No RED acceptance is inferred from either startup failure.
- Corrected native RED proves the missing contextual menu entry with one collected failing case; JUnit classified RED_EVIDENCE_OK. Committed as `08c1083`.
- First GREEN run collected one case: owner entry passed, Viewer keyboard reopening failed because read-only native selection was cleared. Reader-local identity and host focus lifecycle now preserve the validated selection for keyboard entry. Both static checks pass after the correction.
- The existing recovery tests receive the approved test-only compatibility amendment: select the visible `.comment-entry` control because native toolbar and inspector now expose additional legitimate entries with the same accessible labels. All recovery assertions remain.
- Retry collected two failing cases: Viewer keyboard reopening (24.6 seconds), and native-kind matrix timeout (120 seconds). The Viewer failure is traced to the document-level read-only input guard intercepting Shift+F10. The matrix reached a selected linked-document card and its visible native comment action; the exact timeout step was masked by cleanup and receives bounded per-entity instrumentation.
- Approved dependency amendment adds `mutation-guard.ts` and its focused test. RED `1fbd1a4` proves Shift+F10 interception (one failure, ten passes). The correction allows unmodified Shift+F10 navigation and retains Delete, duplicate, paste, undo and ordinary character blocking; all eleven guard tests pass. No broader input permission changes.
- Third correction cycle final native gate: one passed (owner/Viewer context menu and Shift+F10, 4.6 seconds), one failed (kind matrix, 21.1 seconds); total runner time 1.0 minute. The matrix error collector reports two `owner: Cannot read properties of undefined (reading 'observe')` errors. Cleanup masks the earlier active assertion. The fixture's native model construction and contextual action path require focused diagnosis; no exact cause is claimed.
- Both static checks and all eleven shortcut guard tests pass. Task 2 production edits remain uncommitted because the required native matrix fails. Task 3 has not started. No complete summary, phase advancement or COMMENT-01 acceptance is recorded.

## Resume point

Diagnose the native entity matrix runtime errors while retaining the successful owner/Viewer case and shortcut guards. The test constructs native shape, grouped child, group, connector, drawing, frame, sticky, text, linked document, mind-map container/topic and image, then opens toolbar and keyboard entry for each identity. Per-entity steps and a bounded response wait are present, but cleanup errors currently supersede the primary failure. Preserve the error collector and original assertions while improving diagnostics. Complete task 2 before marker task 3, then run plan verification and create the completed summary.

## Bounded node repair

The orchestrator invoked the workflow's separate node-repair stage with budget two. DECOMPOSE, in memory only: validate authentic native fixtures and capture primary errors; verify contextual opening for each valid kind; run the original task gate. No plan edits or pruning.

Repair 1 identifies an invalid frame fixture: the schema requires a native Text title, and the frame title widget calls `model.props.title.yText.observe`. Supplying a string removes that yText value. The fixture now retains the schema's native default title. Group string titles remain valid because the group model explicitly converts them into Y.Text. Added browser stack capture and an explicit fixture-hydration assertion while preserving original entry assertions and the runtime error collector. Verification pending.

Repair 1 verification removes both runtime errors and passes fixture hydration. The first eight entity entry iterations complete; linked-document iteration nine times out waiting for a history read. A temporary callback diagnostic proves the linked click never reaches the toolbar action. Installed reservation handling intercepts native toolbar clicks and rejects linked documents through the intentionally narrower canvas-write allowlist.

Repair 2 adds the approved `reservations.ts` dependency adjustment: comment opening joins copy as lease-free navigation. The comment controller's send/mutation lease and authorization path remain intact. The matrix explicitly asserts opening does not request a native mutation lease. Temporary diagnostics are removed. Final original gate pending.

Node repair completed: original task 2 gate passes 2/2 in 51.6 seconds (contextual owner/Viewer case 4.4 seconds; full native matrix 7.0 seconds). Both static checks pass. GREEN `a15bfa6`. The temporary task 2 blocker is resolved. All original assertions and the runtime collector remain.

## Task 3

RED `10d76de`: one real native case fails at the absent marker after successful authenticated fixture and comment operations; JUnit classified RED_EVIDENCE_OK. A fixture bounds narrowing diagnostic was corrected before the RED runner; both static checks passed before the test commit.

Implementation uses paged authorized metadata plus live revisions, native geometry/lifecycle subscriptions, one 44-pixel target per open entity, selected-entity overlap precedence, and account-local visibility. Native coverage includes movement, zoom/pan, resolve/reopen, persisted preference and copied foreign-account preference isolation, group/child overlap, ungroup/undo and mind-map collapse. First GREEN native run pending. Anchor unit tests pass 15/15.

## Final evidence

Task 3 GREEN `f93c3d3`. Focused marker native gate passes 2/2 in 52.8 seconds. Authentic block-title fixtures revealed six label failures with nine passes; RED `7995d62` preserves the regression and the corrected reader passes all fifteen anchor cases. Final anchors/controller/guard regression passes 44/44 in 414 milliseconds; both static checks pass. Final full native comments and recovery gate passes 11/11 in 1.9 minutes, with no skipped cases. Task 2's temporary blocker is resolved. Completion is recorded in `07-06-SUMMARY.md`; COMMENT-01 and earlier phase deferrals retain their existing acceptance boundaries.

All raw machine-specific artifacts remain ignored under `.gsd/07-06-*`. Unrelated edits and Phase 5/6 acceptance deferrals remain preserved.
