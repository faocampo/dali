---
phase: 07-entity-comments
plan: "01"
subsystem: comments
tags: [sqlite, native-canvas, receipts, playwright]
status: complete
requires:
  - phase: 06-follow-me
    provides: Scoped authenticated canvas runtime and collaboration broker
provides:
  - Durable selected-entity comment send and paginated history
  - Native owner and Viewer conversation entry with scoped panel
  - Additive schema 12 and baseline backup compatibility
affects: [07-02, 07-03, 07-04, 07-05, 07-06, 07-07, 07-08, 07-09, 07-10]
tech-stack:
  added: []
  patterns: [Synchronous guarded SQLite transactions, Semantic digest receipts, Mounted per-entity conversation state]
key-files:
  created: [server/boards/comments.ts, src/canvas/comments/CommentsPanel.tsx, src/canvas/comments/comments.css, tests/comments.spec.ts]
  modified: [server/boards/collaboration.ts, src/canvas/BlockSuiteCanvas.tsx, server/storage/backup-validation.ts, server/storage/backup.test.ts]
key-decisions:
  - User explicitly approved the persisted contract before migration or comment writes.
  - Native Viewer clicks select a conversation locally while retaining read-only document behavior.
  - Baseline backup schema compatibility accompanies migration 12; full recovery validation remains in subsequent plans.
requirements-completed: []
requirements-addressed: [COMMENT-01]
actuals:
  tokens: 15483
  tasks: 2
  commits: 3
plan_head_before: a6d733c153b709091c4b6c81d86d702f9e50d1d3
plan_head_after: 3bf8630cca82e75300bcee83875af352d86ae6a2
duration: 15 min
completed: 2026-10-24
coverage:
  - id: durable-native-tracer
    description: Actual send, native movement, cold reopen, restart and authorized Viewer reading
    requirement: COMMENT-01
    verification:
      - kind: e2e
        ref: tests/comments.spec.ts#@07-01-02
        status: pass
    human_judgment: false
  - id: exact-persistence-boundaries
    description: Exact receipts, single-thread ordering, Unicode limits and 100-message pagination
    verification:
      - kind: e2e
        ref: tests/comments.spec.ts#@07-01-02
        status: pass
    human_judgment: false
  - id: backup-compatibility
    description: Schema 12 publication, populated comment preservation and legacy upgrades
    verification:
      - kind: integration
        ref: server/storage/backup.test.ts
        status: pass
    human_judgment: false
  - id: conversation-presentation
    description: Compact right conversation panel and selected-object entry
    verification:
      - kind: automated_ui
        ref: test-results/comments--07-01-02-native--22340-ed-reads-and-exact-receipts-prod/native-comments.png
        status: pass
    human_judgment: true
    rationale: Synthetic Chromium screenshot inspected; full changed-UI and native human acceptance remain assigned to 07-10.
---

# Phase 7 Plan 01: Durable selected-entity tracer Summary

**Authorized participants can send and read exact multiline comments attached to native entity identities across movement, reopening and service restart, with atomic receipts and bounded history.**

## Persisted-contract approval

The user explicitly stated **“Approve the contract.”** Checkpoint 07-01-01 resolved to `approve` on 2026-10-23. The decision was recorded and committed in 07-01-EXECUTION.md and the superseding PREFLIGHT entry before production migration or writes.

The approved contract uses unique board/document/entity threads, ordered versioned messages with historical attribution separated from trusted author identity, epoch/account/tab/operation/digest-bound receipts, independent comment revisions, and import-operation-bound staging. Migration **12** was free and is now assigned. Recovery companion version **1**, the **16,384 UTF-8 byte** body limit, **100-message** page limit, and **8 MiB / 10,000-message** companion limits remain the agreed contract. Companion import/export implementation belongs to later plans. All twelve product decisions remain settled.

## Accomplishments

- The existing broker registers authenticated history and send routes. Each synchronous send transaction rechecks current capability, durable admission, recovery epoch, native anchor and reservation. Server-derived author, timestamp and sequence commit with the exact receipt and independent revision.
- A database uniqueness constraint enforces one conversation per board/document/entity. Repeated matching operations return identical receipts; changed semantic payloads conflict. Concurrent accepted first sends become ordered messages on one thread.
- The native selected-object entry opens a compact right panel, yielding the other inspector. The panel renders escaped multiline text with parsed HTTP(S) links, supports explicit Send, Viewer history, loading/rejection/uncertain states, and retains mounted drafts and original uncertain operation identity. Viewer clicks use local native hit-testing because Hand mode does not create an editing selection.
- Migration 12 remains compatible with backup publication. Populated comment bodies and receipt identities survive a real SQLite backup, oversized stored text is rejected, and genuine version 8–11 databases upgrade repeatedly without altering native documents or grants.

## Task commits

1. **07-01-01, approval record:** `8768bc4` — persisted-contract decision and in-progress state.
2. **07-01-02, RED:** `6af5ea0` — failing native tracer before production implementation.
3. **07-01-02, GREEN:** `3bf8630` — production API, panel, migration compatibility and passing tracer.

The measured ledger covers those three commits through `plan_head_after`; closeout documentation follows separately. Actual tokens use realized diff characters divided by four, rounded upward. Duration is approximate wall time from initial context loading through closeout.

## Verification

| Gate | Result |
|---|---|
| Native RED with JUnit report | 1 required failure, 0 skips; absent selected-object comment control |
| GSD RED evidence classifier | `RED_EVIDENCE_OK`, semantic inspection confirmed planned assertion |
| Initial native GREEN | 1/1 passed, 45.0s |
| Final native tracer feedback gate, including 100/101 pagination | 1/1 passed, 0 failures/skips/errors, 61.52s |
| Receipt and backup focused regression | 30/30 passed across 2 files, 14.64s |
| `npm run typecheck` | passed |
| `npm run typecheck:server` | passed |
| `git diff --check` | passed |
| Synthetic Chromium screenshot | rendered and inspected; readable panel, multiline body, safe link and reply composer |

Browser command: `DALI_TEST_PORT_OFFSET=2100 npm exec playwright test -- tests/comments.spec.ts --project=prod --workers=1 --grep @07-01-02` with JUnit reporting. Server command: `DALI_TEST_PORT_OFFSET=2200 npm run test:server -- server/boards/operation-receipts.test.ts server/storage/backup.test.ts --maxWorkers=1`. Browser setup builds production assets and the synthetic service. These runs include the pre-existing uncommitted fixture changes recorded in PREFLIGHT; those unrelated files remain outside this plan's commits.

Local raw evidence is retained under ignored `.gsd/comments-red-evidence.json`, `.gsd/comments-red.xml`, `.gsd/comments-green.xml`, `.gsd/comments-tracer-gate.xml`, their console logs, and `.gsd/comments-backup-final.log`. Raw reports contain runtime details and remain excluded from publishable history.

## TDD Gate Compliance

RED preceded all production changes and has its own test commit. The actual JUnit report recorded one executed target failure on `expect(...).toBeVisible()` because the comment entry did not exist. The classifier accepted that unchanged report; semantic assessment confirmed no fixture/load failure or skip. GREEN and the repeated tracer feedback gate passed. No separate refactor was needed.

## Deviations from Plan

**[Rule 2 — correctness] Migration/backup compatibility moved forward.** The exact-schema backup validator would reject new comment tables immediately, affecting backup publication and durable write admission. Updated schema 12 admission, bounded comment-row validation and counts in `server/storage/backup-validation.ts`, and adjusted the genuine legacy schema fixtures in `server/storage/backup.test.ts`. Added populated backup evidence. Full restore, migration failure and aggregate recovery work remain assigned to 07-02. Committed in `3bf8630`; WINDOWS 34 records the resolved adjustment.

**[Rule 1 — bug] Viewer conversation entry.** The first GREEN run passed the owner send/move/reopen/restart sequence and then failed Viewer entry. Added local hit-tested conversation selection without document mutation in `CommentsPanel.tsx`. The final native test passes owner and Viewer reading after restart. Committed in `3bf8630`.

The component-specific stylesheet is required to deliver the planned right-side panel using existing design tokens. No package was added.

## Issues encountered and retained scope

The first test launch found occupied default fixture ports; the existing port-offset setting resolved it. A test-only native model union narrowing diagnostic was corrected before the valid RED run. The first backup regression retained four failing version-11 assumptions; corrected legacy fixtures and final 30/30 evidence supersede that result. Original local failure logs remain retained. Node experimental localStorage, FORCE_COLOR and Lit development-mode warnings did not fail the final checks.

There are no goal-blocking stubs in this tracer. Durable local draft storage and reload reconciliation remain 07-03; author actions/resolution 07-04; live comment delivery 07-05; full anchor/context-menu/marker support 07-06; full responsive/keyboard polish 07-07; portable recovery 07-08/09; full browser and human acceptance 07-10. The current mounted-state draft copy makes no claim of durable local persistence. This plan establishes the lasting modules those plans extend.

COMMENT-01 remains open until the entire phase and final human review pass. Phase 5 backlogs 999.9–999.12 and Phase 6 native follow-up 999.13 retain their prior deferrals. No deployment, provider, load, cross-browser or whole-phase acceptance is claimed.

## Threat dispositions

- **T-07-01:** Session-derived identity and transaction capability guard; Viewer and foreign-board writes rejected in native tracer.
- **T-07-02:** Unique thread identity, server ordering and atomic semantic-digest receipt; duplicate/conflict/concurrent cases pass.
- **T-07-03:** Exact bounded Unicode text, whitespace/oversize rejection, escaped React output and safe links; native boundary assertions pass.
- **T-07-SC:** Existing installed dependencies reused; no installation.

The added routes and schema are the plan's declared trust surfaces; no additional unplanned external surface was introduced.

## Next plan readiness

Ready for 07-02 and 07-03 in the approved dependency sequence. Plan 07-02 must extend the baseline backup work already present, preserving schema-12 identity and the exact published counts. No requirement checkbox is marked complete by this summary.

## Self-Check: PASSED

Created production/test files exist; all three task commits are ancestors of HEAD; evaluation-scope resolves this plan's three commits on the current branch. Native acceptance conditions, final tracer feedback, focused server tests, both static checks and whitespace checks passed. Staged source privacy and ownership checks passed; no tracked files were deleted.
