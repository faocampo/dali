---
phase: 07-entity-comments
plan: "04"
subsystem: comments
tags: [authorization, versioning, pagination, native-ui, tdd]
status: complete
requires:
  - phase: 07-03
    provides: Durable private drafts and exact terminal reconciliation
provides:
  - Trusted-author editing and author/Owner deletion with stable message order
  - Versioned resolve/reopen and explicit resolved-history filtering
  - Identity-bound bounded history pages and safe exact text rendering
affects: [07-05, 07-06, 07-07, 07-10]
tech-stack:
  added: []
  patterns: [Durable terminal version rejection, Sequence-plus-identity cursors, Current-capability author controls]
key-files:
  created: [server/boards/comments.test.ts]
  modified: [server/boards/comments.ts, server/storage/backup-validation.ts, src/canvas/comments/CommentsPanel.tsx, src/canvas/comments/controller.ts, src/canvas/comments/storage.ts, src/canvas/comments/storage.test.ts, src/canvas/comments/types.ts, tests/comments.spec.ts, tests/comments-recovery.spec.ts]
key-decisions:
  - Historical attribution never establishes edit authority; current trusted authorship and effective writer capability govern edits.
  - Resolve and reopen use expected thread versions and durable terminal receipts; replying requires explicit reopen.
  - Known browser offline state immediately disables comment publication while the established transport independently completes its disconnect transition.
requirements-completed: []
requirements-addressed: [COMMENT-01]
actuals:
  tokens: 16586
  tasks: 2
  commits: 4
plan_head_before: 2d5cce31b3450baa913fcbc3f24d8d6a3068ce78
plan_head_after: b392cebc6b74ebcc47d61b99aef01baa0060588b
duration: 28 min
completed: 2026-10-24
coverage:
  - id: trusted-author-lifecycle
    requirement: COMMENT-01
    verification: [{kind: integration, ref: server/boards/comments.test.ts#@07-04-01, status: pass}, {kind: browser, ref: tests/comments.spec.ts#@07-04-01, status: pass}]
    human_judgment: false
  - id: resolved-paged-history
    requirement: COMMENT-01
    verification: [{kind: integration, ref: server/boards/comments.test.ts#@07-04-02, status: pass}, {kind: browser, ref: tests/comments.spec.ts#@07-04-02, status: pass}]
    human_judgment: false
---

# Phase 7 Plan 4: Author actions and single-thread resolution Summary

Current authors can edit or delete their messages, Owners can moderate deletion, and writers can resolve/reopen the original thread with durable version checks, chronological history and explicit resolved filtering.

## Accomplishments

- Edit authority requires current writing capability and the trusted local author binding. Owner moderation permits deletion of others' messages while preserving edit ownership. Historical names and missing trusted bindings grant no edit permission. Viewer/downgrade and system-Viewer creator-Owner behavior use existing authoritative access rules.
- Edits preserve ID and sequence, advance version and disclose Edited. Deletion waits for acknowledgment before rendering Comment deleted, preserves replies, and leaves one reusable thread after all messages are deleted. The native confirmation initially focuses Keep comment; editing does not move or otherwise modify the native canvas.
- Version conflicts and invalid cross-thread/cross-board message references become exact durable rejected receipts. Attempted text remains recoverable and acknowledged content is refreshed. The client leaves prior content visible during pending deletion.
- Resolve/reopen checks expected thread version and current Owner/Editor authority under the existing reservation boundary. Terminal receipts retain thread snapshots; resolved sends are explicitly rejected. Reopen preserves history and identity.
- The panel defaults to hiding resolved history, offers explicit Show resolved and Reopen, retains the successful Resolve outcome until the next open/selection, and uses one shared pending/unknown operation lifecycle.
- Chronological pages contain at most 100 messages. Cursors bind sequence and message identity to the requested thread. Tests reach all 201 messages, reject forged cursors, and retain the first 100 readable messages through a failed next-page response. Unicode, whitespace and multiline bodies remain exact; only safe HTTP(S) links render as links.

## Task Commits

| Task | RED | GREEN |
|---|---|---|
| 07-04-01 — Author edit/delete and Owner moderation | `39a0199` | `7057526` |
| 07-04-02 — Resolve/filter/reopen and bounded history | `44f3e70` | `b392ceb` |

## Verification

| Gate | Result | Duration |
|---|---|---|
| Task 1 native lifecycle plus tracer/recovery | 4/4 passed | 5.6 min |
| Task 1 isolated service/backup/restore | 78/78 passed | 75.53 s |
| Final storage/controller | 18/18 passed | 410 ms |
| Final service/backup/restore | 84/84 passed | 68.67 s |
| Final real foreign-scope lifecycle service rerun | 13/13 passed | 4.07 s |
| Final rebuilt native lifecycle/tracer/recovery | 5/5 passed | 2.3 min |
| Client and server TypeScript; diff/privacy | Passed | Before task commits |

Server command: `npm run test:server -- server/boards/comments.test.ts server/boards/comment-receipts.test.ts server/storage/backup.test.ts server/storage/restore.test.ts --maxWorkers=1`. Native command: `npm exec playwright test -- tests/comments.spec.ts tests/comments-recovery.spec.ts --project=prod --workers=1 --grep '@07-(04-0[12]|03-03|01-02)'`. Synthetic listeners/browser execution required sandbox escalation. Final required cases have zero skips. Existing localStorage, Lit development, FORCE_COLOR and build chunk/import warnings remain recorded.

## TDD Gate Compliance

- **Task 1 RED:** seven real service assertion failures, zero fixture errors. The main author-edit case expected 200 and received unsupported-action 400. The unchanged JUnit report and semantic assessment passed `RED_EVIDENCE_OK` before implementation.
- **Task 1 GREEN:** seven new cases passed, then the complete isolated regression and four native cases passed. A separate draft regression initially had an invalid unchanged digest; after repairing that fixture, its assertion reproduced an acknowledged edit deleting a coincidentally identical reply draft. The corrected send-only draft-clear rule passes the final 18 client cases.
- **Task 2 RED:** 12 cases executed with eight passes and four intended failures on resolution and sequence-only cursors. `RED_EVIDENCE_OK` passed before implementation. Native cases were written before their implementation.
- **Task 2 GREEN:** 12 initial lifecycle cases passed. A thirteenth case verifies backup refusal for forged lifecycle receipt version, state, thread, revision and unexpected message fields. Real foreign-thread and foreign-board references are also rejected without changing those messages.
- **REFACTOR:** no separate cleanup commit was required.

## Retained Failed Evidence

The first broad server run, concurrent with a browser build, passed 70/78; eight cases hit their existing five-second timeout and one cleanup also reported ENOTEMPTY. Its unchanged isolated rerun passed 78/78. No causal explanation is established; logs remain preserved.

The intermediate task 2 native run passed 4/5 and failed the prior offline recovery assertion because Send remained enabled after browser offline while transport still reported connected. Publication now observes both browser connectivity and transport authority. The fixture retains its disabled-Send assertion, then waits for the real Reconnect control before restoring connectivity. Its 30-second transition wait accommodates the existing 20-second server poll; product timeouts and mutation assertions are unchanged. The final source rebuild passed all five cases, including recovery and both new lifecycle scenarios. Successful receipt-reconciliation UI changes made after the intermediate build are included in that final rebuild.

Details are retained in [07-04-EXECUTION.md](07-04-EXECUTION.md) (execution and correction history). Raw machine-specific logs and reports remain in ignored `.gsd/07-04-*` files.

## Interfaces and Decisions

Message responses now expose the separate trusted author binding and edited timestamp. Thread-changing acknowledgments expose the authoritative thread snapshot. Existing send receipts and historical backups remain valid. Thread versions advance with content/lifecycle changes, and all action identities continue to use the original exact receipt namespace.

The cursor is `sequence:messageId`, validated against the requested thread before returning the next bounded page. Clients treat it as opaque. A malformed or foreign cursor returns a query error; a later-page failure keeps already displayed messages.

## Deviations from Plan

- **[Rule 1 — Backup compatibility]** Extended exact receipt validation for durable version/author/scope rejections and acknowledged resolve/reopen snapshots. Existing acknowledged message bindings, scope, digest and revision constraints remain. Real publication and forged-field rejection cases pass. File: `server/storage/backup-validation.ts`; commits `7057526`, `b392ceb`.
- **[Rule 1 — Draft preservation]** Restricted local draft deletion to acknowledged sends, preventing edit acknowledgment from removing a separate reply draft with identical text/version. Added a direct regression. Files: `src/canvas/comments/storage.ts`, `storage.test.ts`; commit `7057526`.
- **[Rule 2 — Typed interface]** Extended the existing types with edited timestamps and acknowledged thread snapshots, required by the planned UI and lifecycle state. File: `src/canvas/comments/types.ts`; both GREEN commits.
- **[Rule 1 — Immediate offline gating]** Browser connectivity now fences comment publication independently of the eventual transport disconnect. Updated the existing recovery fixture to await the actual disconnect before invoking Reconnect. Files: `src/canvas/comments/CommentsPanel.tsx`, `tests/comments-recovery.spec.ts`; commit `b392ceb`.

## Threat Dispositions

| Threat | Evidence | Disposition |
|---|---|---|
| T-07-09 — Author/moderator elevation | Trusted author/current writer matrix, Owner-only foreign deletion, missing trusted binding, real foreign thread/board denial, Viewer downgrade and creator-Owner exception | Mitigated for this plan |
| T-07-10 — Concurrent mutation | Expected message/thread versions, existing reservations, exact terminal rejection and draft retention | Mitigated for this plan |
| T-07-11 — Bounds/rendering | 100-row identity-bound cursors, 201-message traversal, byte/whitespace rejection, safe native links and partial-load retention | Mitigated for this plan |
| T-07-SC — Dependencies | Installed stack reused without additions | Mitigated |

No unplanned endpoint/schema trust surface or blocking stub remains. Markers, live refresh/reading-anchor behavior and broader lifecycle/recovery work remain with their subsequent assigned plans. COMMENT-01 and Phase 7 remain open for full verification and human review. Phase 5 backlogs 999.9–999.12 and Phase 6 native follow-up 999.13 are preserved.

## Self-Check: PASSED

All ten changed source/test files exist and all four task commits are ancestors of HEAD. The persisted plan ledger measures four commits and 66,341 diff characters, divided by four and rounded up for actual tokens. Unrelated user edits are excluded.
