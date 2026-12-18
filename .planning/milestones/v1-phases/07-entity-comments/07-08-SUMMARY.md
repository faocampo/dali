---
phase: 07-entity-comments
plan: "08"
status: complete
subsystem: recovery
tags: [comments, archives, identity-mapping, immutable-intent]
requires:
  - phase: 07-06
    provides: Native entity identity and retained-anchor comment state
provides:
  - Synchronous attributed comment recovery capture with scoped private intent
  - Bounded optional comments companion validation
  - Deterministic merged native identity maps and durable prepared digest
affects: [07-09, 07-10]
tech-stack:
  added: []
  patterns: [frozen recovery envelope, one-to-one identity maps, immutable prepared intent]
key-files:
  created: []
  modified: [src/canvas/runtime.ts, src/canvas/recovery-archive.ts, src/canvas/export-board.ts, src/canvas/comments/controller.ts, src/canvas/comments/types.ts, src/canvas/recovery-archive.test.ts, src/boards/import-local.ts, src/boards/operations.ts, src/canvas/account/import-identities.ts, src/canvas/account/outbox.ts, src/canvas/account/outbox.test.ts]
key-decisions:
  - Cold or unopened history has unavailable coverage; selected cached history remains partial.
  - Persist source intent before metadata allocation and prepared bytes/maps/envelope/digest before uploads.
requirements-completed: []
requirements-addressed: [COMMENT-01]
duration: 11min
completed: 2026-10-25
actuals:
  tokens: 20148
  tasks: 2
  commits: 4
plan_head_before: c8cfd673cf51b45d0173f11deafb6e5fb0fcc80e
plan_head_after: 2e4ee48f60e99f7cb7b3adb42f25fd89588d25a5
---

# Phase 7 Plan 8: Recovery capture and deterministic identity mapping Summary

Recovery archives freeze available attributed history with native content and separate private drafts/submissions, then validate and remap their identities into immutable prepared recovery intent.

## Accomplishments

- The currently authorized controller captures known acknowledged rows, revision, explicit partial/unavailable coverage, same-account drafts including memory-only storage failures, and immutable unknown submissions. Selection changes retain available history; access/account changes clear it. Native content and comments freeze synchronously before asset awaits. Final handoff rechecks authority.
- Recovery-only archives contain schemaVersion 1 comments.json with exact Unicode bodies, historical nullable author metadata, live/hidden anchor classification and distinct source-scoped private sections. Ordinary editable exports omit the companion. Existing recovery download access is independent of native dirty state.
- Archive decoding accepts legacy files, rejects duplicate or nested companions and malformed records, and bounds compressed input, decoded content, 10,000 messages and 16,384 UTF-8 bytes per body. Live anchor, thread, message, author, private scope and identity collisions are checked.
- Surface remapping preserves connector endpoints, group children, mind-map topic parent relationships and image bytes. The native block middleware exports its completed map. Merging requires every native identity exactly once, assigns retained hidden anchors distinct deterministic IDs, and keeps group conversations on the group. Source snapshots remain unchanged.
- Durable source and prepared payloads survive retries. Source validation precedes destination allocation; destination-dependent maps and native bytes are durably persisted with the remapped envelope and digest before document or asset upload. Prepared payload changes, digest tampering and quota failures cannot replace the retained intent.

## Task Commits

| Task | RED | GREEN |
|---|---|---|
| 07-08-01 attributed frozen recovery capture | `d2c6ceb` | `763e64d` |
| 07-08-02 bounded parser and deterministic maps | `04b3ab8` | `2e4ee48` |

## Validation Results

- Task 1 RED: 19 collected, 17 passed and two expected missing-capability assertions failed, 410 ms. Task 2 RED: 22 collected, 21 passed and one missing-parser assertion failed, 531 ms. Both machine artifacts classified RED_EVIDENCE_OK; tests were committed before implementation.
- Task 1 initial completion: 39/39, 410 ms. Final capture/controller gate: **42/42**, 476 ms (24 archive cases plus 18 controller cases).
- Task 2 initial gate: 54/54, 440 ms; expanded gate: 57/57, 590 ms. Final parser/outbox gate: **57/57**, 518 ms (24 archive cases plus 33 outbox cases). The archive cases overlap the capture gate; total distinct final cases are 75.
- Final client TypeScript, server TypeScript and diff whitespace checks pass. No required case skipped. The runtime emits its existing experimental localStorage warning; these unit tests use explicit storage doubles.
- Intermediate static diagnostics: an unused import after removing read-time remapping was removed; a trailing blank line after extracting the pure remapper was removed. Original ignored logs are retained. No browser/platform acceptance is claimed by these focused unit gates.

## Deviations from Plan

- **Rule 2, approved dependency amendment:** comments/types.ts expresses scoped private drafts, retained anchor state and nullable historical authors without changing schemaVersion or trust semantics.
- **Rule 3, approved test amendment:** outbox.test.ts reuses the strict transaction double to prove prepared-byte/map/envelope immutability and quota retention.
- **Rule 3, approved integration ordering:** the existing idempotent destination allocation supplies board/document IDs. Source snapshot, companion and source digest persist first. Allocation may persist a title-bearing descriptor, asset manifest and idempotent receipt, but no native document, comment or private payload. Prepared destination bytes/maps/envelope/digest then persist before any staging upload. No service API changed.
- **Rule 3, testability:** the pure surface identity remapper lives beside recovery mapping helpers and remains re-exported from operations.ts; ordinary callers keep the same interface.

## Threat Dispositions

- T-07-20: byte/count bounds, duplicate-name rejection, strict scoped records, one-to-one maps, immutable persistence and digest verification are exercised by the focused cases.
- T-07-21: same-account current capture and final authorization checks cover account switch, expiry, unavailable storage and delayed assets.
- T-07-22: imported historical author/account values remain claims. This plan assigns no permissions from them; server provenance handling belongs to the consuming recovery flow.

## Limits and Next Integration

Unopened history is explicitly unavailable; a selected cache never implies complete board history. Private source operation identities and digests remain original for later reconciliation. Plan 07-09 consumes the parsed outputs and prepared envelope for user-visible comment recovery import/staging. Ordinary duplicate paths omit comments. COMMENT-01 remains open until the full plan set and final review. Native OS input composition, actual 200% zoom and assistive-technology review remain existing final human obligations. Phase 5 backlogs 999.9–999.12 and Phase 6 follow-up 999.13 remain deferred.

Actual token cost is 80,592 realized source-diff characters divided by four. Commit count is measured from the persisted ledger before documentation commits. Duration measures the first RED commit through final task commit, rounded to minutes. No authentication gate or new dependency installation occurred. No goal-blocking stubs were introduced.

## Self-Check: PASSED

All four task commits are ancestors of HEAD; all eleven changed source/test files exist. Required focused gates and both static checks pass. Unrelated working-tree changes remain preserved.
