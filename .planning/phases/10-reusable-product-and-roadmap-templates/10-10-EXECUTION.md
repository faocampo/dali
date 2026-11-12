# Plan 10-10 execution checkpoint

Status: blocked on browser fixture correctness; 0/2 complete tasks. No completion summary or requirement advancement. Candidate tests remain uncommitted.

Baseline: `46b286fc8150a40b6b40e8e91151d1020a0ad0bd`. No production source changed. Existing unrelated working-tree edits were preserved. Prior Plan 10-09 scoped closure and backlog 999.18 were outside this execution.

## Candidate work

- `tests/templates-fixtures.ts`: rich lifetime seed with nested groups, nested and overlapping frame geometry, multilevel collapsed map, styled text, images and original pixels; helpers create measured text/freehand natively, crop through the UI, capture a selection with an external connector, inspect owned pixels and edit every native kind.
- `tests/templates-lifetime.spec.ts`: intended source/copy edits, replacement/deletion, real child-process restart, fresh authorized graph/pixel inspection and further edits.
- `tests/templates-restore.spec.ts`: intended actual backup restore after owned live-storage loss, fresh authorized inspection/editing and old-epoch rejection/new-epoch success.
- `server/templates/lifetime.test.ts`: exact 24-hour staging boundary, payload removal, nonreplayable expiry result, retained minimal committed receipt, replacement/deletion cleanup and surviving board-owned pixels.
- `server/storage/template-backup.test.ts`: historical verified backup retains deleted live template bytes, and a real backup scheduler's aged coverage fences template writes without mutating existing receipts/content.

The browser files describe intended assertions. The failing runs did not reach their restart, restore or cold-edit acceptance gates.

## Evidence

| Gate | Observed result |
|---|---|
| Initial browser launch | Loopback EPERM before discovery; infrastructure failure. |
| Authorized initial browser run | Lifetime timeout because synthetic boards had live collaboration disabled. Remaining restore case interrupted; exit 130. |
| Initial server run | 8/9 passed. The failing test incorrectly expected HTTP 409 from an expired stage commit. The implemented route returns HTTP 200 with the original `acknowledged: false` expiry result. Corrected to assert that exact tombstone and absence of recreated staging. |
| Final server run | 9/9 passed, zero skips, exit 0. Includes five existing migration/backup/corruption/restore cases and four new lifetime/storage cases. |
| Second canonical browser run | 0/2 passed. Hand-authored rich seed insertion rejected. |
| Temporary diagnostic config with TypeScript extension | No tests discovered due external-config CommonJS/ESM resolution. Not behavioral evidence. |
| ESM diagnostic and response replay | Native insertion returned `TEMPLATE_DELTA_MISMATCH`; submitted delta had no admissible footprint. |
| Corrected ownership diagnostic | 0/2 passed. Footprint became admissible; source geometry mismatch remained for hand-authored text/stroke geometry. |
| Final native-source diagnostic | 0/2 passed, zero skips, exit 1. Lifetime seed inserted with HTTP 201, then capture remained preparing while board reported Save failed. Restore case timed out at 120 seconds and cleanup also reported missing browser context; its failure location remains unresolved. |
| Final client typecheck | Passed, exit 0. |
| Final server typecheck | Passed, exit 0. |
| Final whitespace check | Passed, exit 0. |

Commands:

```sh
DALI_TEST_PORT_OFFSET=600 npm run test:browser -- tests/templates-lifetime.spec.ts tests/templates-restore.spec.ts --project=prod --workers=1 --grep @10-10
DALI_TEST_PORT_OFFSET=600 npm run test:browser -- tests/templates-lifetime.spec.ts tests/templates-restore.spec.ts --project=prod --workers=1 --grep @10-10 --reporter=list,junit
npm run test:server -- server/storage/template-backup.test.ts server/templates/lifetime.test.ts --maxWorkers=1 --reporter=tap
npm run typecheck
npm run typecheck:server
git diff --check
```

Diagnostics used the same production artifacts and a temporary external ESM Playwright config that removed rebuild commands, retained the original services/projects, and set absolute test/server directories externally. The single-case and two-case commands added `--config=$EXTERNAL_DIAGNOSTIC_CONFIG`; these are diagnostic evidence, not substitutes for a final canonical run. Source remained frozen during each run. No dependencies were installed.

Unmodified outputs remain outside the repository under these basenames: `dali-10-10-browser-initial.log`, `dali-10-10-browser-initial-authorized.log`, `dali-10-10-server-initial.log`, `dali-10-10-server-second.log`, `dali-10-10-browser-second.log`, `dali-10-10-browser-diagnostic.log`, `dali-10-10-browser-diagnostic-esm.log`, `dali-10-10-browser-response.log`, `dali-10-10-browser-footprint.log`, `dali-10-10-browser-hierarchy.log`, `dali-10-10-browser-native-source.log`, `dali-10-10-types-final.log`, `dali-10-10-server-types-final.log`, and `dali-10-10-diff-final.log`. Earlier static outputs also remain external. Reports were not edited or sanitized into purported RED evidence.

## Test defects and bounded repair stop

Three runtime fixture repairs were attempted:

1. Enable synthetic live boards before opening native editors, consistent with existing template fixtures.
2. Correct invented multiple ownership: a child was assigned to both frames and groups. Preserve overlapping geometry while giving each native entity a single direct parent.
3. Create measured text and freehand through native APIs and crop the image through the UI instead of supplying invented measured bounds or crop pixels.

The final lifetime helper still writes arbitrary `synthetic-*` root Y.Maps to represent excluded comments, drafts, participants, access, timer and voting metadata. These maps are not supported product collaboration state. The board's Save failed state occurs before the capture warning checkbox appears. The metadata injection is a fixture defect and a concrete suspect for the stalled capture; causality has not been isolated. The restore case's timeout also requires isolation before attributing it to the product.

The executor stopped further repairs at the workflow's three-attempt limit. No assertion was weakened to accept failed capture or unconfirmed insertion. No production failure, valid product RED, GREEN implementation, restart acceptance, actual browser restore acceptance, or phase completion is claimed. Passing initial server behavior was characterized against existing production implementation; no artificial failure was introduced.

## Continuation

Use supported product APIs or actual registered collaboration schemas for exclusion canaries. Observe successful acknowledgment of every source mutation before opening capture. Isolate the restore fixture timeout with bounded step evidence and preserve its original error. Then complete the existing strict native graph/delta/geometry/reference/pixel and independent-edit assertions, real restart and actual restore, current creator access, minimal restored receipt/stale-intent checks, and final canonical browser/server commands. Add exact captured-source fidelity assertions where currently only reload equality is checked. Retention evidence currently proves the old verified set remains alongside the current set; the configured retention boundary itself has not been advanced in the new tests.

Keep original failures and unrelated working-tree changes. Parent orchestration owns global state/roadmap/requirements and any subsequent disposition. This checkpoint creates no completed plan artifact.

## Self-check

All five candidate test files exist. Production files `server/templates/repository.ts` and `server/storage/restore.ts` are unchanged. No task commits were made. Final static checks passed. All runner sessions from this execution terminated.
