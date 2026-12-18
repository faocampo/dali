---
phase: 10-reusable-product-and-roadmap-templates
plan: "03"
subsystem: templates-storage
tags: [templates, sqlite, authorization, backup, receipts, expiry]
status: complete
requires:
  - phase: 10-01
    provides: Versioned native template envelope and insertion proof
  - phase: 10-02
    provides: Frozen capture and independently verified image manifest
provides:
  - Authenticated creator-private template publication, reads and independently owned media
  - Additive schema 15 with verified backup and version-aware restoration
  - Minimal durable operation outcomes and immutable 24-hour upload stages
affects: [10-04, 10-05, 10-07, 10-08, 10-09, 10-10]
tech-stack:
  added: []
  patterns: [synchronous publication transaction, immutable semantic digest, exact backup schema, durable expiry tombstone]
key-files:
  created:
    - server/templates/repository.ts
    - server/templates/routes.ts
    - server/templates/templates.test.ts
    - server/templates/receipts.ts
    - server/templates/receipts.test.ts
    - server/storage/template-backup.test.ts
  modified:
    - server/boards/routes.ts
    - server/storage/backup-validation.ts
    - server/storage/restore.ts
    - server/storage/backup.test.ts
    - server/storage/restore.test.ts
key-decisions:
  - Allocate migration 15 against the live migration ledger and freeze its backup schema independently.
  - Store native content and independently owned image rows without a source-board lifetime foreign key.
  - Use canonical native-content and image-manifest digests to bind immutable intent.
  - Retain terminal identity, revision, epoch, digest and outcome while deleting staged payload bytes.
requirements-addressed: [TPL-02]
requirements-completed: []
actuals:
  tokens: 25683
  tasks: 3
  commits: 6
commits: 6
plan_head_before: 807e936b9b6fb03564256bb7486d5b261d92e32c
plan_head_after: 5c8391c931cebee5f84b3c7c945d65aa5c5f59a0
duration: 34min
completed: 2026-11-11
coverage:
  - id: D1
    description: Creator-private complete publication and standalone required media
    requirement: TPL-02
    verification:
      - kind: integration
        ref: server/templates/templates.test.ts
        status: pass
    human_judgment: false
  - id: D2
    description: Verified schema, asset integrity and restored private templates
    requirement: TPL-02
    verification:
      - kind: integration
        ref: server/storage/template-backup.test.ts
        status: pass
    human_judgment: false
  - id: D3
    description: Held-request rejection and 24-hour expiry fences
    requirement: TPL-02
    verification:
      - kind: integration
        ref: server/templates/receipts.test.ts
        status: pass
    human_judgment: false
---

# Phase 10 Plan 03: Private Template Publication and Verified Backup Domain Summary

**Creator-private native snapshots and owned image bytes publish atomically, restore through the verified backup service, and retain minimal operation outcomes across source deletion and upload expiry.**

## Accomplishments

- Registered authenticated template list, detail, media, create and staging routes from the existing board registrar. Responses use `no-store`; current session, expected member, CSRF/origin, source Owner/Editor capability, revision, recovery epoch and durable-write admission govern publication. The existing system Viewer retained-Owner exception remains bounded to its source board, with global new-board creation separately denied.
- Added migration 15 with templates, owned media, operation receipts, upload stages and staged media. Member ownership cascades support the account lifetime. Source board identities in receipts are historical authorization context without a source-lifetime foreign key. Source deletion leaves confirmed templates and bytes readable only by their creator.
- Exported pure `validateTemplateEnvelope`, `validateTemplateIntent` and `templateIntentDigest` admission functions. Validation bounds object count, depth, content bytes, geometry, native properties, rich-text deltas, identity closure, dependency ordering, frames, containers, mind maps, image companions and the exact required-image manifest. PNG/JPEG bytes use the existing raster, size and content-hash validation.
- Bounded direct requests at 12 MiB and native object content at 8 MiB. Larger media uses server-issued staging with exact size/MIME/hash manifests, existing 16 MiB per-image and 256 MiB aggregate ceilings, immutable stage identity, and complete-data validation before atomic publication. Successful publication removes staged payloads and stores a minimal acknowledgement.
- Extended exact table/schema validation, integrity checks and manifest counts for schema 15. Backup verification checks content, image bytes/hashes, stage manifests and receipts together. Supported versions 8–14 retain their version-specific schema; restore reports explicitly normalize template counts to zero before application startup performs the additive migration. Restore retains the existing new-epoch and session-invalidation behavior.
- Added creator-scoped operation status and deliberate reconciliation for create/rename/replace/delete identities. Unknown lookup leaves the operation pending. Reconciliation atomically records definitive nonapplication before a held original can publish. Every identity component and semantic digest must match an existing operation. Confirmed minimal outcomes remain available after source/template payload deletion.
- Added 24-hour stage expiry at startup, the scheduled deadline and authenticated request/commit boundaries. Expiry removes staged content and images while retaining durable minimal tombstones. Expired identities cannot recreate stages or publish through direct replay. Committed receipts survive subsequent expiry processing.

## Task Commits

| Task | Stage | Commit | Result |
| --- | --- | --- | --- |
| 10-03-01 | RED | `5a0c5df` | Authenticated private publication and admission assertions |
| 10-03-01 | GREEN | `e1b99d7` | Creator-private native payload, owned media and staged publication |
| 10-03-02 | RED | `3b00583` | Real verified template backup and restore assertions |
| 10-03-02 | GREEN | `883a33e` | Schema 15 integrity, legacy compatibility and restore coverage |
| 10-03-03 | RED | `f1399aa` | Unknown-outcome, held-request and expiry assertions |
| 10-03-03 | GREEN | `5c8391c` | Durable reconciliation and stage-expiry fences |

Actual commit count is measured from the persisted plan ledger. Token actuals are realized diff characters divided by four, rounded up; they use the estimate scale. Duration covers the observed execution interval from the first retained RED report to summary measurement; initial source/context loading preceded that interval. The parent owns the separate planning metadata commit.

## Verification

Final implementation candidate: `5c8391c931cebee5f84b3c7c945d65aa5c5f59a0`. The verification environment includes preserved pre-existing dirty source and test changes; the results describe that actual working tree.

| Command | Observed result |
| --- | --- |
| `npm run test:server -- server/templates/templates.test.ts --maxWorkers=1` | 8/8 passed; mandatory post-commit tracer also passed 8/8 on `e1b99d7` |
| `npm run test:server -- server/storage/template-backup.test.ts server/storage/backup.test.ts server/storage/restore.test.ts --maxWorkers=1` | 89/89 passed in 46.95 seconds after the schema-expectation fixture correction |
| `npm run test:server -- server/templates/receipts.test.ts --maxWorkers=1` | Initial seven receipt/race cases passed; final additional receipt-backup case is included in the combined gate below |
| `npm run test:server -- server/templates/templates.test.ts server/templates/receipts.test.ts server/storage/template-backup.test.ts server/storage/backup.test.ts server/storage/restore.test.ts --maxWorkers=1` | **105/105 passed**, five files, zero skips, 49.81 seconds; includes all eight final receipt cases |
| `npm run typecheck` | Passed |
| `npm run typecheck:server` | Passed |
| `git diff --check` | Passed |

The tests use actual authenticated application routes, synthetic identity providers, real SQLite backups, verified publication and fresh-target restoration. They exercise creator ACLs, effective source roles, held authority loss, operation reuse, malformed native content, independent pixels, incomplete stages, corrupt assets/manifests/receipts, missing ownership, restored private reads, stale epochs, deliberate rejection, expiry races and terminal-payload minimization. Existing backup interval, age fence, retention and restore tests remain in the selected regression.

## TDD Gate Compliance

Every task has a behavioral RED commit before implementation and a GREEN commit after verification. The runtime classifier returned `RED_EVIDENCE_OK` for each target:

1. Authenticated create reached its planned assertion and returned 404 instead of 201 because the template endpoint was absent.
2. Authenticated template creation succeeded, then real backup publication failed instead of reporting verified schema 15 because the backup validator still supported the earlier schema.
3. Authenticated operation lookup returned 404 instead of the defined 200 unknown response before any publication or cancellation occurred.

The initial Task 1 aggregate TAP-flat report contained a multiline object diagnostic that the classifier rejected as malformed. A scalar assertion and an actual targeted reporter rerun supplied valid RED evidence. The rejected report and actual rerun were retained. Targeted RED discovery excludes other cases by name; all final selected tests executed without skips. Raw reports and classifier records remain in local temporary evidence outside publishable repository content.

## Deviations from Plan

1. **[Rule 3 — Integration] Updated two existing historical-schema fixtures.** Allocating migration 15 made the synthetic failed migration probe require version 16. Legacy fixtures now remove the new empty template tables and ledger entry before constructing versions 8–13, and current-schema expectations assert version 15. Ownership was explicitly extended to `server/storage/backup.test.ts` and `server/storage/restore.test.ts`. The original access/content/restore assertions remain intact. Commit: `883a33e`.

No dependencies were installed. There were no authentication gates or architectural approval requests; D10-S1 was already approved.

## Retained Failed Evidence

- Task 1's original aggregate RED report was rejected by the evidence classifier; its authenticated 404 assertions remain recorded. A fresh targeted TAP report passed the classifier.
- The first Task 2 combined regression passed 87/88 cases. Its sole failure was a historical voting-backup test expecting current schema 14 after migration 15. Updating that current-version expectation preserved its schema-tampering checks. The subsequent full selected regression passed 89/89, and the final combined gate passed 105/105.

## API and Next-Plan Readiness

- Direct create accepts `operationId`, `kind: create`, `sourceBoardId`, `sourceRevision`, `epoch`, trimmed name and the versioned envelope. Wire image bytes are canonical base64; internal admission also accepts native byte arrays.
- Detail returns the stored envelope with `{key, mime, size}` image manifests. Required bytes are fetched through creator-scoped `/api/templates/:templateId/media/:key`.
- Staging begins at `/api/templates/stages`; image upload uses `/api/templates/stages/:operationId/media/:key`; final publication uses `/api/templates/stages/:operationId/commit`.
- Status uses `/api/templates/operations/:operationId?digest=...`. Reconciliation posts only the operation's immutable kind/account-derived scope, source/target identities, expected revisions, epoch and digest to `/api/templates/reconcile`.
- Rename, replace and delete publication/UI remain assigned to Plan 10-08; this plan provides their shared immutable reconciliation identities. Gallery, capture dialog, insertion recovery and complete browser acceptance remain assigned to later approved plans. Full TPL-02 and Phase 10 acceptance remain open.
- No deployment, physical backup independence, operator capacity, new native-browser or UI acceptance is claimed. Prior deferrals remain unchanged. Unrelated dirty files and JSON planning state were preserved. Parent-owned global roadmap/state updates follow this summary.

## Source Reference

Better SQLite3 13.0.3 API documentation ([https://github.com/wiselibs/better-sqlite3/blob/v13.0.3/docs/api.md](https://github.com/wiselibs/better-sqlite3/blob/v13.0.3/docs/api.md)), consulted through Context7, confirms synchronous transaction callbacks, exception rollback and nested savepoint behavior. Pinned native model source supplied color, note and connector property structures; existing repository authority, image and backup services supplied the integration contracts.

## Self-Check: PASSED

All six created implementation/test files and this summary exist. All six task commits are ancestors of the final implementation head. The measured commit count and before/after heads match the persisted ledger. Stub and skipped-test scans found no outstanding placeholders in the plan-owned implementation and tests. The introduced endpoints and durable file access remain within the plan's declared threat model.
