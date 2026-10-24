# Phase 7 Plan 01 — Execution in progress

Status: in progress. No tracer completion or requirement acceptance is claimed.

## Persisted-contract decision — 2026-10-23

The user explicitly stated: “Approve the contract.” This resolves checkpoint 07-01-01 with option `approve` before any comment migration or comment writes.

Approved contract: server-owned `comment_threads` unique on `(board_id,doc_id,entity_id)`; `comment_messages` with server sequence/version/tombstone and separate `origin_author_json`/`trusted_author_id`; account/tab/operation/payload-digest/epoch-bound `comment_receipts`; independent `comment_revisions`; and `comment_import_staging` keyed to the existing import operation. Use additive migration 12 if free, otherwise the next free ledger number.

Recovery adopts optional `comments.json` schemaVersion 1 with source scope, revision/coverage, acknowledged threads/messages, anchor map, historical attribution and separate private draft/submission sections; legacy archives remain accepted. Exact Unicode multiline bodies reject whitespace-only content and values exceeding 16,384 UTF-8 bytes. Pages contain at most 100 messages. The decoded companion is bounded to 8 MiB and 10,000 messages with explicit rejection preserving source work.

All twelve product decisions remain approved. Phase 5 backlogs 999.9–999.12 and Phase 6 native follow-up 999.13 remain deferred. COMMENT-01 awaits the full plan set and final phase verification.

## Execution evidence

Task 07-01-02 is pending RED-first native tracer execution.
