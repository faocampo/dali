---
phase: 10-reusable-product-and-roadmap-templates
plan: "10"
subsystem: testing
tags: [templates, lifetime, restore, retention, native-canvas]
status: complete
requires:
  - phase: 10-09
    provides: "Scoped recovery closure with five WebKit cases deferred to 999.18"
provides:
  - "Rich native independent-copy lifetime evidence through actual process restart"
  - "Actual backup restore, fresh insertion, expiry, retention and age-fence evidence"
affects: [10-11, TPL-02]
tech-stack:
  added: []
  patterns: ["Acknowledged native mutations before capture", "Real service lifecycle fixtures"]
key-files:
  created: [tests/templates-lifetime.spec.ts, tests/templates-restore.spec.ts, server/templates/lifetime.test.ts]
  modified: [tests/templates-fixtures.ts, server/storage/template-backup.test.ts]
key-decisions:
  - "Characterize existing production behavior; correct unsupported test data without changing validation"
  - "Preserve failed fixture evidence and use canonical full-build checks for final acceptance"
requirements-covered: [TPL-02]
requirements-completed: []
actuals:
  tokens: 13808
  tasks: 2
  commits: 3
actuals_basis: "Token estimate is ceiling of 55,229 realized code-diff characters / 4, as required by the GSD estimate scale; model token usage is unavailable. Commit count includes the preserved checkpoint."
plan_head_before: 46b286fc8150a40b6b40e8e91151d1020a0ad0bd
plan_head_after: 72bf7b6d18192520605748e63dd20fe754d932c6
completed: 2026-11-12
---

# Phase 10 Plan 10: Standalone lifetime and restored-template acceptance

Two rich native instances remain independently editable after source changes, source/template deletion and a real service restart; a verified backup restores editable content and supports a fresh instance under the new epoch.

## Delivered behavior evidence

The synthetic composition contains nested groups, nested and overlapping frames, a collapsed multilevel map, styled multi-run text, freehand, a note and paragraph, internal/external connectors, and a cropped image with original and processed pixels. Native editing and cropping are acknowledged against the durable document before capture. Saved properties are compared with source properties; copied properties use explicit identity remapping and a single translation while preserving dimensions, styles, rich deltas and native references. Fresh authorized clients compare complete durable graphs and image bytes, then edit all eleven represented native kinds.

Real comment, timer and voting endpoints supply exclusion canaries; the local draft uses the actual scoped draft schema. Saved content and preview alternative text exclude those canaries. The external connector is omitted through the supported-content confirmation flow. This is payload and preview-description evidence, rather than a separate OCR or pixel-level thumbnail privacy audit.

The restore fixture publishes a verified backup, removes its owned live storage, performs actual restore, changes epoch, and reopens through an empty browser context. It verifies the restored graph and original/processed pixels, edits every native kind, creates another board, and inserts and edits a fresh instance from the restored saved template. Old-epoch intents fail; deliberate current-epoch operations succeed. Server tests verify current creator access, minimal restored receipts, populated previous-schema migration, corruption rejection and existing backup-age fencing.

Storage tests inspect synthetic records to prove superseded/deleted live template payload removal while board-owned pixels survive. Abandoned stages expire at exactly 24 hours with payload/media removal and a nonreplayable tombstone; committed minimal receipts remain replayable. A real scheduler with injected wall/monotonic clocks retains a historical deleted-template backup at the configured 30-day boundary, then removes it after the next coverage publication beyond that boundary.

## Commits

- `d16a4fa` — preserved the original blocked fixture checkpoint and failure evidence.
- `6b3efce` — independent rich lifetime and live-storage acceptance tests.
- `72bf7b6` — actual restore, backup retention and age-fence acceptance tests.

The measured range from the recorded baseline through the final task commit contains three commits. Production files `server/templates/repository.ts` (template persistence) and `server/storage/restore.ts` (restore implementation) were unchanged. Shared unrelated collaboration/comment/durability work was preserved.

## Verification

```sh
DALI_TEST_PORT_OFFSET=600 npm run test:browser -- tests/templates-lifetime.spec.ts tests/templates-restore.spec.ts --project=prod --workers=1 --grep @10-10 --reporter=list,junit
npm run test:server -- server/storage/template-backup.test.ts server/templates/lifetime.test.ts --maxWorkers=1 --reporter=tap
npm run typecheck
npm run typecheck:server
git diff --check
```

- Canonical browser: 2/2 passed, zero skips, exit 0; 1.2 minutes including full build/startup. Lifetime took 22.4 seconds; restore took 12.6 seconds.
- Server: 10/10 passed, zero skips, exit 0, after authorized loopback execution. The sandbox EPERM attempt remains preserved separately.
- Both typechecks and whitespace check passed. Parent removed only extra trailing blank lines from the new server test before committing; executable source remained the verified candidate.
- Test sessions terminated and known runner/service PIDs had exited.

Unmodified final outputs remain external under `dali-10-10-retry1-canonical.log`, `dali-10-10-retry1-server-authorized-final.log`, `dali-10-10-retry1-types-final.log`, and `dali-10-10-retry1-server-types-final.log`. The execution record preserves original and retry failures with their exact classifications. No private raw operational evidence was copied into the repository.

## Deviations and TDD evidence

New tests were created before any production implementation. Existing production behavior satisfied the final assertions, so no production fix was needed and no artificial failing implementation was introduced. Initial failures were invalid fixtures, readiness assumptions or environment restrictions; they are not valid product RED evidence. The successful run is characterization and acceptance evidence, not a claimed RED-to-GREEN production change.

The initial bounded attempt stopped at a fixture checkpoint. The user explicitly authorized fixing that fixture and retrying. Unsupported root maps were replaced with supported state APIs and actual local draft schema. Correct native reservation dependencies and eligible voting cards repaired HTTP 409 setup failures. Native measurement replaced invented text/stroke/note bounds. A readiness proxy requiring persistent editor-host focus was replaced by visible native selection controls plus durable acknowledgment; all lifecycle and content assertions remain enforced. Intermediate diagnostics used an external config against unchanged built assets; final acceptance ran the canonical full-build configuration.

## Remaining scope

This summary closes Plan 10-10's two tasks. TPL-02 remains subject to the phase's remaining verification and manual/native gates; parent orchestration owns requirement progression. Plan 10-09's five deferred WebKit cases remain in backlog 999.18 and were not rerun. The results apply to synthetic local services and the production browser project, with operator/deployment acceptance separately scoped. Historical backup retention is verified independently from live deletion; physical secure erasure is outside these assertions.

## Self-Check: PASSED

All five test files exist. Both task commits and the checkpoint commit are present in the recorded ancestry. Final canonical checks passed. No new dependency, production endpoint, schema or placeholder was introduced. The execution record retains the failed attempts and authorized retry disposition.
