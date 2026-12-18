# Plan 10-10 execution checkpoint

Original checkpoint status: blocked on browser fixture correctness; 0/2 complete tasks. The authorized retry and final results are recorded below; this original failure record remains preserved.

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

## Authorized fixture repair and retry

The user explicitly selected fixing the Plan 10-10 fixture and retrying. Unsupported synthetic root maps were removed. Comments, timer and voting canaries now use acknowledged product endpoints; a draft uses the actual scoped IndexedDB schema and is read back. Comment reservation covers the native connector dependency set, and voting selects a card returned by the product eligibility function. Each native mutation is made under an acknowledged reservation, released, and compared against an authorized durable document pull before capture.

The seed creates measured text and brush content through native APIs, crops through the real UI, and synchronizes the note's rendered geometry under a native reservation. Capture then compares every serialized property against the acknowledged source, including rich deltas. Insertions compare exact copied properties with explicit identity remapping and one common translation; dimensions, hierarchy, styles and references remain exact. Native graph and original/processed pixel bytes survive independent edits, source/template deletion and actual child-process restart.

The restore case creates a real verified backup, removes owned live storage through the existing restore fixture, restores it with a fresh epoch, signs in through an empty browser context, reopens and edits all native kinds, and inserts/edits a fresh instance from the restored template. Original stale intents fail and new deliberate current-epoch operations succeed. Server coverage additionally advances the actual scheduler through the configured 30-day retention boundary and subsequent coverage publication, and asserts exact 24-hour staged expiry, minimal receipts, corruption/migration behavior and age fencing.

### Preserved retry diagnostics

- `dali-10-10-retry1-browser.log`: interrupted after the fixture failed to select the Pen submenu; no product RED claimed.
- `dali-10-10-retry1-pen.log`: lifetime passed; restore readiness raced native insertion completion.
- `dali-10-10-retry1-complete.log`: fixture comment reservation rejected with HTTP 409 because connector dependencies were omitted.
- `dali-10-10-retry1-reservations.log`: comment/timer setup succeeded; voting rejected the unlabeled, ineligible fixture shape with HTTP 409.
- `dali-10-10-retry1-eligible.log` and `dali-10-10-retry1-fidelity.log`: source fidelity exposed invented note height 140 versus native measured height 132.78125; moving the observation boundary alone did not repair the seed.
- `dali-10-10-retry1-measured.log`: complete lifetime passed; restore reached fresh insertion, then the added readiness proxy requiring persistent editor-host focus failed. The helper now waits for visible native selection controls and actual durable acknowledgment. All fidelity, editing, restart and restore assertions remain in place.
- `dali-10-10-retry1-server-final.log`: sandbox loopback EPERM; the authorized run below completed.

All outputs remain unchanged outside the repository. Earlier passing/intermediate server and static logs are also retained. Diagnostic runs used the previously described external config; final acceptance used the canonical full-build configuration.

### Final frozen-candidate verification

| Check | Result |
|---|---|
| Canonical browser command, both lifetime and restore files, production project, one worker, offset 600, list/JUnit reporters | 2/2 passed, zero skips, exit 0; 1.2 minutes including build/startup; lifetime 22.4 seconds, restore 12.6 seconds. |
| Canonical server command, both named files, one worker, TAP reporter | 10/10 passed, zero skips, exit 0. |
| Client typecheck | Passed, exit 0. |
| Server typecheck | Passed, exit 0. |
| Whitespace check | Passed, exit 0. |

Final outputs: `dali-10-10-retry1-canonical.log`, `dali-10-10-retry1-server-authorized-final.log`, `dali-10-10-retry1-types-final.log`, and `dali-10-10-retry1-server-types-final.log`. Commands match the canonical commands above, with list/JUnit and TAP reporters added. Source stayed frozen throughout each final run. Known runner/service PIDs were checked after completion and had exited.

This is behavioral acceptance of existing production implementation, with test-fixture corrections. No production source or dependencies changed. Prior Plan 10-09 scoped closure, backlog 999.18, manual/native acceptance and operator deployment gates remain separately scoped. Parent orchestration records commits and phase progression.
