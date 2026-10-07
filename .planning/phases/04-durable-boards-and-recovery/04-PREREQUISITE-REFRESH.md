# Phase 4 prerequisite regression refresh

Updated: 2026-09-28T14:45:49Z
Status: **passed — complete corrected-source regression verified**
Current source/test revision: `5aefe81d00ca618c2985c8a4801131cdcb6044e6`.

The final full gate passed **1,960/1,960, zero failures or skips**, in 1.8 hours. Standalone access passed **126/126**. Both static checks passed after the final changes. Phase 1–3 canonical fingerprints were refreshed and each verification.status query returns **passed**. Earlier failed runs below remain historical.

The previous retry-ceiling halt below was superseded by the user's explicit `$gsd-autonomous --from 4` invocation. The resumed attempt and its corrections are recorded at the end.

The original cold Viewer recovery defect passes in all three production browser engines: two restored boards per engine, six scenarios, with native content, decoded images, zero browser mutations and unchanged server state. The complete prerequisite regression remains unaccepted because the latest full run failed two synthetic fixture cases. Both fixture corrections now pass focused validation; a successful full gate on the corrected revision remains outstanding.

## Latest complete browser run

Revision: `5388e7b03ae7b7f242e0820b1afd0110312ac99b`.
Command: `PLAYWRIGHT_BROWSERS_PATH=<existing-browser-cache> npm run test:browser`.
Single worker; 1,960 selected; **1,958 passed, two failed, zero skipped**, approximately 1.6 hours. The command built production assets.

| Project | Passed | Failed |
|---|---:|---:|
| Development Chromium | 463 | 0 |
| Production Chromium | 457 | 0 |
| Production Firefox | 455 | 2 |
| Production WebKit | 457 | 0 |
| Access Chromium | 126 | 0 |

Failures and corrections in `348de18`:

1. `board-roles.spec.ts`, Editor native editing: fixture navigation replaced the account before the original canvas mounted, cancelling bundled font loads in Firefox. Wait for the original native canvas mount before changing accounts. Strict console assertions remain enabled.
2. `session-recovery.spec.ts`, delayed image: the barrier expected every matching request to remain authorized during cookie replacement, including later requests legitimately returning 401. Capture and delay exactly the original authorized response; subsequent requests follow ordinary authorization. Preserve stale-content, server-state and request-cancellation assertions.

## Corrected-revision validation

- Both client and server TypeScript checks passed after the final fixture changes.
- `npm exec playwright test -- tests/board-roles.spec.ts tests/session-recovery.spec.ts --project=dev --project=prod --project=prod-firefox --project=prod-webkit --grep 'native creation typing|delayed .* from old cookie'`: **20 passed, zero skipped**, 1.7 minutes.
- `npm exec playwright test -- tests/board-roles.spec.ts tests/session-recovery.spec.ts --project=prod-firefox --grep 'editor native creation typing|delayed image from old cookie' --repeat-each=5`: **10 passed, zero skipped**, 1.4 minutes.
- An intermediate fixture edit incorrectly limited the barrier to GET, excluding POST document reads: **16 passed, four failed**. Removing that method restriction produced the passing final results above.
- Complete client units: **233/233**; serialized server tests: **311/311**, including actual representative backup/restore I/O, on application revision `5388e7b`. The subsequent commit changes only browser fixtures.
- Earlier focused deferred-measurement/quota validation: **16/16** across four projects. A separate **65-context WebKit authentication check passed**. The latest complete run also passed those formerly failing lifecycle cases.

Focused passes establish the stated corrections. They do not convert the failed full run into a passing gate. The named standalone `npm run test:access` and full `npm run test:browser` gate on the corrected revision remain pending.

## Retry history and stopping condition

| Attempt | Observed result | Correction |
|---|---|---|
| `a3a8020` | 1,921 passed, 19 failed, zero skipped | Recovery keyboard isolation, disposed retries, native acknowledgment and synthetic browser fixture corrections |
| `e906986` | 437 passed, two failed, one interrupted, 1,500 not run | Transaction revision receipts, durable title-intent advancement and focus ownership |
| `d0958e1` | 1,810 passed, two failed, 136 not run | Deferred native measurement fencing and shared WebKit context isolation |
| `5388e7b` | 1,958 passed, two failed, zero skipped | Account-transition fixture corrections in `348de18`; 30 focused/repeated cases now pass |

The invoked autonomous workflow requires a terminal `needs_human` halt after three unsuccessful fix-and-retry attempts at the same step. No further full-suite retry is started automatically. Canonical Phase 1–3 verification retains its historical acceptance evidence and stale fingerprints; this record adds no new human UAT requirement.

## Resume boundary

Review the recorded retry history, then resume with `$gsd-autonomous --from 4` to run the remaining corrected-revision gate and refresh canonical prerequisite fingerprints. Continue with 04-15 reconciliation and 04-16 only after that gate passes. Phase 4 remains **14/16 plans complete**, with requirements unaccepted. Existing user deferrals remain: actual provider 999.4, assistive-technology speech 999.3, and independent storage/capacity 999.6.

The retained local Kubernetes image has not been redeployed with subsequent corrections; its measurements remain tied to its recorded revision. Public acceptance records use synthetic data and omit private operational artifacts. Unrelated working-tree changes are preserved.

## Explicit resumed attempt — 2026-09-28

At `e6466eb`, standalone access passed **126/126**. The resumed full browser matrix was interrupted after Firefox reported failures: **1,398 passed, two failed, one interrupted, 559 not run**. Development Chromium passed 463/463; production Chromium passed 457/457; Firefox passed 455 and failed two; WebKit passed 23 before interruption. The interrupted WebKit authorization case is not evidence of a product failure. No prerequisite acceptance or fingerprint is advanced from this incomplete run.

The failures have distinct fixture causes:

- The save-status retry test restored network success before native image hydration observed the injected failure. Call-stack instrumentation reproduced this race (four passes, one failure) and distinguished preservation, native image loading, and recovery verification. Waiting for the native error state before restoring transport retains the original single-retry assertion. Corrected validation passed **20/20** over four browser projects, five repetitions each.
- The delayed-image account-switch case completed its security assertions, then failed the strict error collector on the source's stale-lifetime cancellation. The fixture now tracks this exact error alongside transport aborts and permits it only after the deliberately injected identity change. Repeated cross-browser validation passed **36/36** over four projects, three repetitions of each delayed-resource scenario. Stale content, aborted requests, page errors, rejected writes and unchanged server-state checks remain intact.

Both TypeScript checks passed after these fixture corrections. Application source remains unchanged. A complete passing corrected-source gate remains required before Phase 4 acceptance reconciliation.

Corrections committed in `5aefe81`. A fresh complete one-worker `npm run test:browser` gate is running on that revision. Standalone access previously passed 126/126 in this resumed run; the full matrix also includes the access project. No acceptance is advanced while the full gate is pending.

## Final passing gate

`5aefe81d00ca618c2985c8a4801131cdcb6044e6`: `npm run test:browser` passed **1,960 selected / 1,960 passed / zero failed / zero skipped**, approximately 1.8 hours. Development Chromium: 463; production Chromium: 457; Firefox: 457; WebKit: 457; access Chromium: 126. The command built production assets and ran one worker. The original cold Viewer regression passes in every production engine, including both board scenarios per engine.

`npm run test:access`: **126/126** earlier in this resumed run. Both TypeScript checks passed after the final fixture edits. The unchanged application retains the recorded 233/233 client-unit and 311/311 serialized-server results at `5388e7b`. The final fixture corrections separately passed 20 image-retry and 36 account-transition cases. The prior retry halt and stale canonical prerequisite statuses are resolved by this complete gate. Phase 4 final UI/native acceptance remains pending.


## Autonomous prerequisite refresh — 2026-10-07

Candidate source: c0da28a (production database-path correction after independent review). Phase 04 retains 17 plans, 17 completion summaries and zero duplicate threat IDs. This is the stale-verification tail route; no executed plans are re-planned.

### Current source correction and review

Independent standard review found CR-01: a production configuration using volatile SQLite could report healthy backup coverage and readiness. c0da28a rejects volatile, relative and whitespace-padded database paths when production is selected, retaining explicit test injection and non-production fixtures. Six intended assertions reproduced before the correction. Independent re-review confirms the issue resolved with zero open findings across 44 cumulative reviewed files. 04-REVIEW-FIX.md and 04-REVIEW-DISPOSITION.md record exact disposition.

### Fresh bounded evidence

| Gate | Result |
|---|---|
| Preflight, OIDC and backup scheduler | 97/97 passed, three files |
| Durability, backup, selected restore, write admission, recovery epoch, representative local I/O | 176/176 passed, six files |
| Save-state, exact acknowledgment, outbox/recovery, document/image sources, archive, details, library marker client behavior | 135/135 passed, nine files |
| Frontend and server static checks | Passed |
| Production build and server fixture compile | Passed |
| Deployment manifest checker | MANIFEST_CHECK_PASS; static configuration only |

The representative local I/O drill restored 50 boards and 50 images (143,329,267 bytes) from the selected backup after loss of owned synthetic live storage. Its measured backup duration was approximately 5.09 seconds and restore duration 42.88 seconds in this local run. The directories share a host; independent failure-domain and capacity validation remain 999.6.

Commands: `npm run test:server -- server/preflight.test.ts server/auth/oidc.test.ts server/storage/backup-scheduler.test.ts`; `npm run test:server -- server/storage/durability.test.ts server/storage/backup.test.ts server/storage/restore.test.ts server/storage/write-admission.test.ts server/storage/operations-drill.test.ts server/boards/recovery.test.ts --maxWorkers=1`; `npm test -- src/canvas/save-status.test.ts src/canvas/account/acknowledged-update.test.ts src/canvas/account/outbox.test.ts src/canvas/account/recovery.test.ts src/canvas/account/doc-source.test.ts src/canvas/account/blob-source.test.ts src/canvas/recovery-archive.test.ts src/header/SaveDetails.test.ts src/boards/pending-recovery.test.ts`; `npm run typecheck`; `npm run typecheck:server`; `npm run build:production`; `npm run server:build`; `node scripts/deployment-smoke.mjs --check-manifests`.

Initial sandboxed server execution failed with localhost listen EPERM (173 failures, three non-socket passes); the identical authorized localhost rerun passed all 176. An initial browser invocation selected no cases because variadic project arguments consumed the positional files; corrected argument placement ran the intended suite. These tooling failures are retained separately from product evidence.

### Required tail hooks and prior-phase regression

- Code review: independent source review, authorized correction and independent re-review completed.
- Security: all 18 plan-authored mitigations rechecked at configured L1; zero open threats, permitted L1 short-circuit; 04-SECURITY.md updated.
- Nyquist: requirement/task mapping audited; no new missing automated coverage. 04-VALIDATION.md remains nyquist_compliant false for the user-accepted 999.7 exception.
- UI review: `--auto` workflow reuses the existing accepted artifact. No new visual-score claim or removal of the accepted WebKit exception.
- Regression: same-day Phase 01/02/03 evidence retained for unchanged implementation, plus independent bounded c0da28a impact review and current 97-case configuration/OIDC/scheduler gate. Earlier phase covered-file lists were preserved and extended; canonical status queries pass for all three.
- The roadmap goal was normalized to the validator's user-story syntax while preserving the existing member/operator capability and recoverability value. `user-story validate` returns valid. No executed phase scope or approved requirement changed.

Historical acceptance on 2026-09-29, the 2,051/2,052 complete-run result, seven scoped judgments, native acceptance and explicit 999.6/999.7 exceptions remain intact. The retained Kubernetes deployment evidence keeps its original revision; no new deployment, real provider, production storage or real backup operation was performed.


### Native Chromium result

24/24 passed in 3.2 minutes, zero retries/skips. Scope: backup freshness fencing; SIGKILL and planned restart with cold authentication; operational safety contracts; all seven navigation/title/leave cases; representative restored native canvas; selected restore and old-work quarantine; cold Viewer-first restore without writes/runtime errors; all nine current save-status cases. Fresh fixture databases were created in owned temporary directories. A dedicated Phase 4 browser config and output directory kept prior phase artifacts intact.

Command: `DALI_TEST_PORT_OFFSET=1100 PLAYWRIGHT_BROWSERS_PATH=<browser-cache> npx playwright test tests/durable-restart.spec.ts tests/save-status.spec.ts tests/restored-board.spec.ts tests/restored-viewer.spec.ts tests/recovery-navigation.spec.ts tests/backup-fence.spec.ts tests/operational-recovery.spec.ts --config .gsd/phase4-refresh.config.ts --project=refresh-chromium`.


### Firefox/WebKit and final pre-verification checks

14/14 passed (seven each), zero retries/skips, 53 seconds. Selected behaviors: Saved-to-library creates no pending records; Stay/Escape retain pending work; empty Save Details keyboard focus/time; fifty failed-image labels fit narrow/short viewports; individual-image retry; older acknowledgment cannot save newer edits; initial empty-board document waiting. This bounded sample preserves the independently tracked 999.7 full-matrix exception.

Command: `DALI_TEST_PORT_OFFSET=1100 PLAYWRIGHT_BROWSERS_PATH=<browser-cache> npx playwright test tests/save-status.spec.ts tests/recovery-navigation.spec.ts tests/save-details.spec.ts --config .gsd/phase4-refresh.config.ts --project=refresh-firefox --project=refresh-webkit --grep 'manual retry confirms|older document acknowledgment|valid empty board|returning to the library after Saved|Stay and Escape|saved empty board opens|fifty failed images' --output=.gsd/phase4-crossbrowser-results`.

Decision coverage reports 15/15 honored. The active API-coverage pre-verification gate passes: the phase coverage matrix declares no new external API integration. Global learnings are disabled by default; no phase LEARNINGS artifacts qualify for graduation. No Phase 04-resolving pending todo was identified. Final goal verification follows these observed gates.
