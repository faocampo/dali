# Plan 07-06 execution record

Status: blocked at the task 2 correction limit; approved three-task scope and product decisions retained. Task 1 complete, task 2 implementation retained for diagnosis, task 3 pending.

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

All raw machine-specific artifacts remain ignored under `.gsd/07-06-*`. Unrelated edits and Phase 5/6 acceptance deferrals remain preserved.
