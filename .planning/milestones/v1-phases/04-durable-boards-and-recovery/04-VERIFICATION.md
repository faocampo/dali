---
phase: 04-durable-boards-and-recovery
verified: 2026-10-07T20:40:55Z
status: passed
score: 5/5 carried-forward truths verified within accepted scope (includes regression override)
covered_files: [".dockerignore",".planning/phases/04-durable-boards-and-recovery/04-01-PLAN.md",".planning/phases/04-durable-boards-and-recovery/04-01-SUMMARY.md",".planning/phases/04-durable-boards-and-recovery/04-02-PLAN.md",".planning/phases/04-durable-boards-and-recovery/04-02-SUMMARY.md",".planning/phases/04-durable-boards-and-recovery/04-03-PLAN.md",".planning/phases/04-durable-boards-and-recovery/04-03-SUMMARY.md",".planning/phases/04-durable-boards-and-recovery/04-04-PLAN.md",".planning/phases/04-durable-boards-and-recovery/04-04-SUMMARY.md",".planning/phases/04-durable-boards-and-recovery/04-05-PLAN.md",".planning/phases/04-durable-boards-and-recovery/04-05-SUMMARY.md",".planning/phases/04-durable-boards-and-recovery/04-06-PLAN.md",".planning/phases/04-durable-boards-and-recovery/04-06-SUMMARY.md",".planning/phases/04-durable-boards-and-recovery/04-07-PLAN.md",".planning/phases/04-durable-boards-and-recovery/04-07-SUMMARY.md",".planning/phases/04-durable-boards-and-recovery/04-08-PLAN.md",".planning/phases/04-durable-boards-and-recovery/04-08-SUMMARY.md",".planning/phases/04-durable-boards-and-recovery/04-09-PLAN.md",".planning/phases/04-durable-boards-and-recovery/04-09-SUMMARY.md",".planning/phases/04-durable-boards-and-recovery/04-10-PLAN.md",".planning/phases/04-durable-boards-and-recovery/04-10-SUMMARY.md",".planning/phases/04-durable-boards-and-recovery/04-11-PLAN.md",".planning/phases/04-durable-boards-and-recovery/04-11-SUMMARY.md",".planning/phases/04-durable-boards-and-recovery/04-12-PLAN.md",".planning/phases/04-durable-boards-and-recovery/04-12-SUMMARY.md",".planning/phases/04-durable-boards-and-recovery/04-13-PLAN.md",".planning/phases/04-durable-boards-and-recovery/04-13-SUMMARY.md",".planning/phases/04-durable-boards-and-recovery/04-14-PLAN.md",".planning/phases/04-durable-boards-and-recovery/04-14-SUMMARY.md",".planning/phases/04-durable-boards-and-recovery/04-15-PLAN.md",".planning/phases/04-durable-boards-and-recovery/04-15-SUMMARY.md",".planning/phases/04-durable-boards-and-recovery/04-16-PLAN.md",".planning/phases/04-durable-boards-and-recovery/04-16-SUMMARY.md",".planning/phases/04-durable-boards-and-recovery/04-17-DIAGNOSIS.md",".planning/phases/04-durable-boards-and-recovery/04-17-PLAN.md",".planning/phases/04-durable-boards-and-recovery/04-17-SUMMARY.md",".planning/phases/04-durable-boards-and-recovery/04-CONTEXT.md",".planning/phases/04-durable-boards-and-recovery/04-PREREQUISITE-REFRESH.md",".planning/phases/04-durable-boards-and-recovery/04-REVIEW-DISPOSITION.md",".planning/phases/04-durable-boards-and-recovery/04-REVIEW-FIX.md",".planning/phases/04-durable-boards-and-recovery/04-REVIEW.md",".planning/phases/04-durable-boards-and-recovery/04-SECURITY.md",".planning/phases/04-durable-boards-and-recovery/04-UAT.md",".planning/phases/04-durable-boards-and-recovery/04-UI-REVIEW.md",".planning/phases/04-durable-boards-and-recovery/04-VALIDATION.md",".planning/phases/04-durable-boards-and-recovery/COVERAGE.md","Dockerfile","deploy/kubernetes/base/deployment.yaml","deploy/kubernetes/base/kustomization.yaml","deploy/kubernetes/base/network-policy.yaml","deploy/kubernetes/base/service.yaml","deploy/kubernetes/base/storage.yaml","deploy/kubernetes/overlays/example/ingress.yaml","deploy/kubernetes/overlays/example/kustomization.yaml","deploy/nginx.conf","docs/deployment.md","docs/local-role-testing.md","docs/operations.md","docs/recovery-acceptance.md","package.json","playwright.config.ts","scripts/deployment-smoke.mjs","scripts/dev-server.ts","scripts/dev-startup.test.mjs","scripts/dev.mjs","scripts/install.sh","scripts/production-smoke.mjs","scripts/recovery-drill.mjs","server/app.ts","server/auth/oidc.test.ts","server/boards/access.test.ts","server/boards/actions.test.ts","server/boards/actions.ts","server/boards/blobs.ts","server/boards/change-footprint.ts","server/boards/collaboration.test.ts","server/boards/collaboration.ts","server/boards/documents.ts","server/boards/grants.test.ts","server/boards/grants.ts","server/boards/history-provenance.test.ts","server/boards/history-provenance.ts","server/boards/imports.ts","server/boards/library.test.ts","server/boards/operation-receipts.test.ts","server/boards/presence.test.ts","server/boards/presence.ts","server/boards/recovery-baseline.test.ts","server/boards/recovery-baseline.ts","server/boards/recovery-forks.test.ts","server/boards/recovery-forks.ts","server/boards/recovery.test.ts","server/boards/reservations.test.ts","server/boards/reservations.ts","server/boards/routes.ts","server/operator.ts","server/preflight.test.ts","server/storage/backup-scheduler.test.ts","server/storage/backup-scheduler.ts","server/storage/backup-validation.ts","server/storage/backup.test.ts","server/storage/backup.ts","server/storage/database.ts","server/storage/durability.test.ts","server/storage/lifecycle.ts","server/storage/operations-drill.test.ts","server/storage/recovery-state.ts","server/storage/restore.test.ts","server/storage/restore.ts","server/storage/write-admission.test.ts","server/storage/write-admission.ts","server/testing/application-assets.ts","server/testing/durability-child.ts","server/testing/recovery-dataset.ts","src/App.tsx","src/assets/fonts/README.md","src/assets/fonts/bebasneue/BebasNeue-Regular.ttf","src/assets/fonts/bebasneue/OFL.txt","src/assets/fonts/lora/Lora-Italic[wght].ttf","src/assets/fonts/lora/Lora[wght].ttf","src/assets/fonts/lora/OFL.txt","src/assets/fonts/orelegaone/OFL.txt","src/assets/fonts/orelegaone/OrelegaOne-Regular.ttf","src/assets/fonts/poppins/OFL.txt","src/assets/fonts/poppins/Poppins-Bold.ttf","src/assets/fonts/poppins/Poppins-BoldItalic.ttf","src/assets/fonts/poppins/Poppins-Italic.ttf","src/assets/fonts/poppins/Poppins-Regular.ttf","src/auth/AuthBoundary.tsx","src/auth/session.ts","src/boards/BoardActionDialog.tsx","src/boards/BoardLibrary.tsx","src/boards/ShareBoardDialog.tsx","src/boards/import-local.ts","src/boards/operations.ts","src/boards/pending-recovery.css","src/boards/pending-recovery.test.ts","src/boards/pending-recovery.ts","src/canvas/BlockSuiteCanvas.tsx","src/canvas/ConnectorQuickAdd.tsx","src/canvas/DrawingPalette.tsx","src/canvas/LayersInspector.tsx","src/canvas/ObjectContextMenu.tsx","src/canvas/RecoveryStateView.tsx","src/canvas/RecoveryVersionDialog.tsx","src/canvas/SelectionInspector.tsx","src/canvas/StickyNoteTool.tsx","src/canvas/ViewportControls.tsx","src/canvas/account/acknowledged-update.test.ts","src/canvas/account/acknowledged-update.ts","src/canvas/account/blob-source.test.ts","src/canvas/account/blob-source.ts","src/canvas/account/board-meta.test.ts","src/canvas/account/board-meta.ts","src/canvas/account/board-workspace.ts","src/canvas/account/deferred-creation.ts","src/canvas/account/doc-source.test.ts","src/canvas/account/doc-source.ts","src/canvas/account/history-footprint.test.ts","src/canvas/account/history-footprint.ts","src/canvas/account/import-identities.ts","src/canvas/account/live-reconnect.test.ts","src/canvas/account/live-recovery.ts","src/canvas/account/live-source.test.ts","src/canvas/account/live-source.ts","src/canvas/account/local-capture.ts","src/canvas/account/mutation-guard.test.ts","src/canvas/account/mutation-guard.ts","src/canvas/account/outbox.test.ts","src/canvas/account/outbox.ts","src/canvas/account/personal-history.test.ts","src/canvas/account/personal-history.ts","src/canvas/account/presence.ts","src/canvas/account/recovery-baseline.test.ts","src/canvas/account/recovery-baseline.ts","src/canvas/account/recovery-choice.test.ts","src/canvas/account/recovery.test.ts","src/canvas/account/recovery.ts","src/canvas/account/reservations.ts","src/canvas/account/title-intent.test.ts","src/canvas/account/title-intent.ts","src/canvas/arrangement.ts","src/canvas/blocksuite-editor.ts","src/canvas/canvas-fonts.ts","src/canvas/connector-labels.ts","src/canvas/connector-text-orientation.ts","src/canvas/export-board.ts","src/canvas/export-dispatch.test.ts","src/canvas/extensions.ts","src/canvas/formatting-controls.ts","src/canvas/image-input.ts","src/canvas/image-visual-edits.ts","src/canvas/leave-policy.ts","src/canvas/mindmap-keyboard.ts","src/canvas/object-actions-toolbar.ts","src/canvas/presentation-export.ts","src/canvas/recovery-archive.test.ts","src/canvas/recovery-archive.ts","src/canvas/recovery-version.css","src/canvas/resize-affordance.ts","src/canvas/runtime.ts","src/canvas/save-status.test.ts","src/canvas/save-status.ts","src/canvas/shape-text-editor.ts","src/canvas/sticky-note-tool.css","src/canvas/sticky.ts","src/header/BoardTitleMenu.tsx","src/header/ExportDialog.tsx","src/header/Header.tsx","src/header/LeaveRecoveryDialog.tsx","src/header/MenuIcon.tsx","src/header/Participants.tsx","src/header/SaveDetails.test.ts","src/header/SaveDetails.tsx","src/header/participants.css","src/header/save-details.css","src/index.css","tests/access-boundaries.spec.ts","tests/access-fixtures.ts","tests/accessibility-access.spec.ts","tests/account-workspace.spec.ts","tests/backup-fence.spec.ts","tests/board-access.spec.ts","tests/board-actions.spec.ts","tests/board-library.spec.ts","tests/board-roles.spec.ts","tests/board-sharing.spec.ts","tests/board-title.spec.ts","tests/browser-fixtures.ts","tests/canvas-arrangement.spec.ts","tests/canvas-editing.spec.ts","tests/canvas-feedback.spec.ts","tests/canvas-interaction-refinements.spec.ts","tests/collaboration-fixtures.ts","tests/collaboration-fork-native.ts","tests/collaboration-fork.spec.ts","tests/collaboration-formatting-race.spec.ts","tests/collaboration-history-reconnect.spec.ts","tests/collaboration-history-reservation.spec.ts","tests/collaboration-history.spec.ts","tests/collaboration-offline-editing.spec.ts","tests/collaboration-pointer-race.spec.ts","tests/collaboration-presence.spec.ts","tests/collaboration-recovery-boundaries.spec.ts","tests/collaboration-recovery-restore.spec.ts","tests/collaboration-recovery.spec.ts","tests/collaboration-reservations.spec.ts","tests/collaboration.spec.ts","tests/community.spec.ts","tests/connector-labels.spec.ts","tests/connector-orientation.spec.ts","tests/design-system.spec.ts","tests/durability-fixtures.ts","tests/durable-restart.spec.ts","tests/editing-followups.spec.ts","tests/export-refresh.spec.ts","tests/fixtures.ts","tests/freehand-width.spec.ts","tests/image-export.spec.ts","tests/image-import.spec.ts","tests/library-recovery-fixtures.ts","tests/library-recovery.spec.ts","tests/local-board-import.spec.ts","tests/local-recovery.spec.ts","tests/menu-sharing-refinement.spec.ts","tests/mindmap-accessibility.spec.ts","tests/mindmap-collapse.spec.ts","tests/mindmap-compatibility.spec.ts","tests/mindmap-copy.spec.ts","tests/mindmap-export.spec.ts","tests/mindmap-formatting.spec.ts","tests/mindmap-keyboard.spec.ts","tests/mindmap-layout.spec.ts","tests/mindmap-node-copy.spec.ts","tests/mindmap-properties.spec.ts","tests/mindmap-workflow.spec.ts","tests/mindmap.spec.ts","tests/note-resize-refinement.spec.ts","tests/oidc-provider.ts","tests/operational-recovery.spec.ts","tests/recovery-archive-fixtures.ts","tests/recovery-archive.spec.ts","tests/recovery-fixtures.ts","tests/recovery-navigation.spec.ts","tests/recovery-pagehide.spec.ts","tests/recovery-ui-matrix-reporter.ts","tests/recovery-ui-matrix-support.ts","tests/recovery-ui-matrix.spec.ts","tests/restored-board.spec.ts","tests/restored-viewer.spec.ts","tests/rotation-note-colors.spec.ts","tests/save-details-fixtures.ts","tests/save-details.spec.ts","tests/save-font-regressions.spec.ts","tests/save-status-fixtures.ts","tests/save-status.spec.ts","tests/session-recovery.spec.ts","tests/shape-text-lifecycle.spec.ts","tests/sticky-shadow.spec.ts","tests/sticky-tool.ts","tests/test-ports.ts","tests/text-placement.spec.ts","tests/topic-focus-new-board.spec.ts","tests/ui-refinements.spec.ts","tests/viewer-recovery-status.spec.ts","tsconfig.production.json"]
covered_digest: "v2:sha256:3f6f13356f4018558b7d82a417c848d8a829b3f7d00ffe2176f730715ec1e5b5"
behavior_unverified: 0
decision_coverage: {honored: 15, total: 15, not_honored: []}
re_verification:
  previous_status: passed
  previous_score: "4/5; final gate accepted by explicit deferral"
  gaps_closed: []
  gaps_remaining: []
  regressions: []
human_verification: []
deferred:
  - truth: Independent backup storage failure-domain and retention-capacity validation
    addressed_in: "Phase 999.6"
    evidence: Explicit user deferral on 2026-09-27, retained in REQUIREMENTS and roadmap.
  - truth: Complete stable-source regression and all recovery UI predicates pass before Phase 4 closes
    addressed_in: "Phase 999.7"
    evidence: Explicit user acceptance on 2026-09-29; historical full run remains 2051/2052 with one failure.
overrides_applied: 3
overrides:
  - must_have: Independent backup storage failure-domain and retention-capacity validation
    reason: User accepted scoped local Kubernetes validation and deferred independent infrastructure proof to backlog 999.6.
    accepted_by: user
    accepted_at: "2026-09-27"
  - must_have: Permitted Select image actions in Save details
    reason: User explicitly requested removal; stable labels, previews and image save status remain.
    accepted_by: user
    accepted_at: "2026-09-28"
  - must_have: Complete stable-source regression and all recovery UI predicates pass before Phase 4 closes
    reason: User validated Phase 4 and explicitly deferred the one remaining WebKit runtime-error case to backlog 999.7; failed evidence remains recorded.
    accepted_by: user
    accepted_at: "2026-09-29"
gaps: []
---

# Phase 4 — Verification report

## Current re-verification — 2026-10-07

**Status: passed within the previously accepted scope.** Source: `c0da28a`; refresh evidence: `23e9aae`. This verdict retains the three accepted overrides below. The score uses the five carried-forward consolidated truths; detailed plan clauses are mapped below rather than inflated into a new denominator. Four roadmap outcomes have implementation and behavioral evidence in the approved local scope. The fifth, complete-regression truth passes by explicit user override. The 999.6 storage attestation and removed Select image control remain accepted scope adjustments.

**Phase Goal:** As a member or deployment operator, I want to preserve saved boards and images across browsers and service interruptions and deploy and recover the service, so that work remains available and recoverable.

### User Flow Coverage

| Step | Expected | Current source and observed evidence | Status |
|---|---|---|---|
| Save a board and image | Visible Saved follows committed current content | `server/boards/documents.ts` and `blobs.ts` commit through guarded SQLite transactions; `src/canvas/runtime.ts:288` computes current document/image coverage; fresh nine native save-state scenarios pass | VERIFIED |
| Restart and sign in in a fresh browser | Authorized board and image bytes reopen without cached data | `tests/durable-restart.spec.ts:33` compares native content/image SHA-256 across SIGKILL and empty-origin browser context; both restart tests pass | VERIFIED |
| Preserve pending work through interruption | Pending/failed states remain distinct, exact receipts clear only matching work | `src/canvas/account/outbox.ts`, `recovery.ts`, `doc-source.ts`, `blob-source.ts`; fresh 135 client tests, all nine save-state and seven navigation scenarios pass | VERIFIED |
| Configure and start the service | Authenticated single-writer service uses persistent storage | `server/app.ts:26` rejects volatile/relative production paths; `Dockerfile`, manifests and deployment runbook remain wired; fresh 97 configuration/OIDC/scheduler tests and static manifest validation pass; retained accepted local Kubernetes/image exercise applies only to its original revision | VERIFIED within accepted local scope; independent storage override |
| Select backup, restore, then reopen | Exact documents/images and authorized access survive; old browser work is quarantined | `server/storage/restore.ts:35` requires explicit selection/fencing and fresh target, resets epoch/sessions before publication; fresh native selected-restore, representative restore and Viewer-first tests pass | VERIFIED within accepted local scope |
| Outcome | Work remains available and recoverable | Actual cold authenticated reopen and selected-restore evidence covers the user-story outcome; historical acceptance and explicit infrastructure/regression exceptions retained | VERIFIED within accepted scope |

### Observable Truths

| # | Carried truth / roadmap contract | Status | Evidence |
|---|---|---|---|
| 1 | After service restart, an authorized member opens saved board and all images in another authenticated browser with no prior cache (SAVE-01) | VERIFIED | Cold SIGKILL and planned-restart tests pass; real file-backed WAL/FULL database, exact native content/hash assertions and denied unrelated account |
| 2 | User distinguishes pending, acknowledged saved, and failed document/image storage (SAVE-02) | VERIFIED | Raw current logs: all nine save-status cases; stale acknowledgment, unrelated image, combined failure, initial document wait and identity-change boundaries; independent named reducer test passed |
| 3 | Operator follows documented configuration/startup and opens authenticated board (OPS-01) | VERIFIED within accepted scope | Real production configuration validation, startup/lifecycle wiring and retained local image/Kubernetes acceptance; 999.6 is PASSED (override), accepted by user 2026-09-27 |
| 4 | Operator backs up/restores documents and images; authorized member reopens intact content (OPS-02) | VERIFIED within accepted scope | Fresh 176 server cases and native selected/representative/cold-Viewer restore; exact image bytes/access relationships; external failure-domain/capacity portion retains 999.6 override |
| 5 | Complete stable-source regression and all recovery UI predicates pass before closure | PASSED (override) | User accepted Phase 4 on 2026-09-29 and deferred the remaining WebKit runtime-error case to 999.7. Historical result remains 2,051/2,052; fresh selected cases do not replace the complete gate |

**Score: 5/5 carried truths, including the explicit regression override; zero newly behavior-unverified truths in the accepted scope.**

### All-plan coverage and artifact/wiring checks

All 17 PLAN and 17 SUMMARY artifacts were inspected for contract, files, recorded verification and deviations. Every PLAN-declared artifact exists. Summaries were used for traceability; raw current test output and source establish the refreshed evidence. Previously accepted unchanged clauses retain their historical tests and human disposition.

| Plan | Must-have clauses covered | Source/wiring and behavioral evidence | Disposition |
|---|---|---|---|
| 01 | SAVE-01, retry idempotency and commit/crash boundaries | `database.ts` WAL/FULL; document/blob guarded commit; `durability.test.ts`, cold restart cases | VERIFIED |
| 02 | Authorized epoch comparison; stable restart / rotated restore epoch | `recovery-state.ts` → routes and transport headers → client receipt check; `recovery.test.ts`, selected restore | VERIFIED |
| 03 | Independent capture, complete baseline, exact IDs and concurrent pending records | `local-capture.ts` → runtime → `outbox.ts`; fresh outbox and document/blob tests | VERIFIED |
| 04 | Outage editing, authority-before-journal, storage pause; E4 empty/loading/error/populated/overflow/long-text | `RecoveryCoordinator` → runtime mutation guard → `RecoveryStateView`; fresh recovery tests plus retained local-recovery/UI evidence and accepted focus correction | VERIFIED |
| 05 | Full current acknowledgment, stable saved age, per-image errors and retry | Transport callbacks → runtime coverage → `save-status.ts`; named independent test and nine fresh native cases | VERIFIED |
| 06 | Complete scoped archive, paused export, missing-image failure; all E3 clauses | `recovery-archive.ts` → runtime export/download; fresh archive unit cases and retained native roundtrip/error tests | VERIFIED |
| 07 | Deliberate details, coalesced retry/download, image labels; E1/E2 clauses | `Header.tsx` → `SaveDetails.tsx` → runtime callbacks; fresh details unit and two-engine narrow/fifty-image checks; retained full UI evidence | VERIFIED in accepted scope; Select image PASSED (override); five historical WebKit predicates retain 999.7 exception |
| 08 | Leave warning, native unload, title replay, storage pause; all E5 clauses | `title-intent.ts`/outbox → runtime; `App.tsx`/leave policy → dialog; seven fresh native cases; previously accepted native warning/zoom | VERIFIED |
| 09 | Account-scoped pending cards, exact clearing, isolated errors; all E6 clauses | Authorized library list → pending-recovery inspection → card marker; fresh pending unit and Saved-to-library browser tests; retained fifty-card coverage | VERIFIED |
| 10 | Complete verified publication, last-good set, live-owned connection | `app.ts` scheduler → `backup.ts` → database backup/validation/digest/fsync/COMPLETE; fresh backup tests | VERIFIED locally; independent failure-domain PASSED (override 999.6) |
| 11 | 15-minute cadence, 45-minute alert, 60-minute fence, 30-day retention, serialized restart and repair | `BackupScheduler` → transaction admission; fresh scheduler/write-admission tests and real backup-fence browser scenario | VERIFIED |
| 12 | Explicit selected restore, fresh destination, access reconciliation, measured bounds, session/epoch reset | `operator.ts` → restore/verify CLI → `restore.ts`; fresh restore tests and cold selected-native restore | VERIFIED within accepted local scope |
| 13 | Production package and external generic configuration | Pinned Docker targets → production compiler/server entry → `readConfig` → persistent database; CR-01 fixed and independently re-reviewed; fresh configuration checks | VERIFIED; retained image evidence keeps original revision |
| 14 | Single durable writer, restricted manifests, TLS/secrets, maintenance procedure | Kustomize deployment/PVC/service/network resources and runbook; independently rerun static manifest check; retained local cluster runtime | VERIFIED within accepted local scope; 999.6 override |
| 15 | Measured loss, capacity, recovery/maintenance time, explicit selection and browser fencing | Fresh representative I/O drill and native restore; 50 boards/50 images, 143,329,267 bytes; separate simulated-clock fence test | VERIFIED locally; independent capacity/failure-domain PASSED (override 999.6) |
| 16 | 36 UI pairs, 15 decisions/four requirements, explicit provider/speech/Phase 5 boundary | Matrix reporter and coverage map; historical Chromium/Firefox 36 each, WebKit 31; native/scoped human acceptance retained | PASSED (override for complete matrix, 999.7); other traceability VERIFIED |
| 17 | Real focus stage, unacknowledged replay fixture, strict error investigation, full stable-source gate | Retained focus/pagehide corrections and strict collector; fresh narrow cross-engine behavior; historical failure retained verbatim below | Focus/fixture checks VERIFIED; complete gate PASSED (override 999.7) |

### Required Artifacts, Key Links and Data Flow

| Boundary | Actual data source → consumer | Three-level and data-flow result |
|---|---|---|
| Durable content | `board_documents.update_bytes` / image rows → authorized HTTP pull/blob routes → account sources → native canvas | Exists, substantive, wired, FLOWING; cold browser tests exclude cache-only proof |
| Visible save state | Exact transport receipt/current Yjs coverage → runtime events → reducer → Header/SaveDetails | Exists, substantive, wired, FLOWING; old/unrelated receipts do not acknowledge current work |
| Browser recovery | Current authorized scope → IndexedDB journal/checkpoint → coalesced replay → matching receipt deletion | Exists, substantive, wired, FLOWING; journal test assertions cover immutable IDs and retained work |
| Library marker | Server-authorized board list + matching-account journal inspection → pending map → card text | Exists, substantive, wired, FLOWING; inspection error is distinct from empty records |
| Backup | Live owned SQLite connection → real snapshot → structural/hash validation → flushed complete set | Exists, substantive, wired, FLOWING; fixed returns do not substitute for persisted bytes |
| Restore | Explicit verified selected set → fresh DB → session invalidation/epoch rotation → cold authorization/render | Exists, substantive, wired, FLOWING; verified selected state is preserved against old browser journal |
| Deployment | External configuration → production entry → persistent DB/scheduler → readiness; manifests mount live/backup storage | Exists, substantive, wired; runtime scope remains the accepted local deployment plus current software checks |

### Behavioral Spot-Checks and Probe Execution

| Check | Result and scope | Status |
|---|---|---|
| Independently run `npm test -- src/canvas/save-status.test.ts -t 'current document coverage establishes server saved time'` | One selected passed; 20 unselected cases reported skipped by name filter. Verifies current coverage and preserved prior save age, 177 ms | PASS |
| Independently run `node scripts/deployment-smoke.mjs --check-manifests` | `MANIFEST_CHECK_PASS (static configuration only)` | PASS |
| Raw current server output | Six files / 176 passed, covering durability, backup, restore, write admission, recovery and local I/O drill | PASS, orchestrated current run inspected |
| Raw current client output | Nine files / 135 passed, scoped to status, receipts, sources, journal/recovery/archive/details/markers | PASS, orchestrated current run inspected |
| Raw current Chromium output | 24/24, 3.2 minutes, zero retries/skips; named scenarios mapped above | PASS, orchestrated current run inspected |
| Raw current Firefox/WebKit output | 14/14, seven per engine, 53 seconds, zero retries/skips | PASS, selected scope only |
| Production configuration correction | 97/97 configuration/OIDC/scheduler; both static checks, production build and fixture compile recorded in refreshed review evidence | PASS, reviewed evidence scope |

No shell `probe-*.sh` is declared by these phase plans. Deployment manifest probe was executed directly. No broad suite was repeated during this verifier pass. Local representative backup/restore durations were about 5.09/42.88 seconds; these measure same-host synthetic I/O, with infrastructure independence explicitly deferred.

### Requirements Coverage

| Requirement | Plans | Status | Evidence |
|---|---|---|---|
| SAVE-01 | 01–04, 06, 12, 15–17 | SATISFIED within accepted scope | Actual cold restart, exact content/image bytes, epoch quarantine and current-authority recovery |
| SAVE-02 | 02–09, 11, 15–17 | SATISFIED within accepted scope | Matching receipts drive status, retained pending work, failure variants, navigation and library markers; 999.7 retained |
| OPS-01 | 11, 13–16 | SATISFIED within accepted scope | Persistent production configuration, package/manifests/runbook and retained local deployment; 999.6 retained |
| OPS-02 | 02, 10–12, 15–17 | SATISFIED within accepted scope | Real verified snapshots, explicit fresh-target restore, sessions/epoch reset, measured local drill and native reopen; 999.6 retained |

No Phase 4 requirement is orphaned. Phase 5 collaboration completion is outside this verification.

### Decision Coverage

Fresh canonical query: **15/15 honored**, none unhonored. “All trackable CONTEXT.md decisions are honored by shipped artifacts.”

### Test Quality, Anti-Patterns and Prohibitions

No `TBD`, `FIXME`, `XXX` debt marker or disabled `it/test/describe.skip/todo` was found in the PLAN-declared artifacts. No missing declared artifact was found. Reviewed restart/restore tests assert native content, exact image hashes, cleared cold browser origins, access denial and retained journal bytes; assertions exceed mere HTTP status/existence. Synthetic expected image bytes and content specifications are provided independently of the backup/restore implementation. No circular expected-output generator was identified in those checked flows.

Seven judgment-tier prohibitions retain explicit user acceptance from 2026-09-28, confirmed again by phase acceptance 2026-09-29: no silent old-work replay over selected restore; no cache-only durability proof; no dispatch/local/export/unrelated-success Saved claim; no clearing pending work on download/leave/restore-open; no private operator evidence in public artifacts; no automatic restore choice/early traffic reopen; no simulated/static-only RPO/RTO claim. Their implementations and current scoped tests were rechecked. No new prohibition judgment is silently substituted for that recorded human disposition.

Independent review's CR-01 was reproduced, corrected at `c0da28a`, then independently re-reviewed with zero open findings across 44 files. ASVS L1 retains 18 closed threats and its permitted short-circuit. Nyquist remains `nyquist_compliant: false` for the accepted complete-matrix exception. UI auto-review retains the accepted 22/24 sampled score and two minor typography/spacing items; this pass makes no new visual audit claim.

### Advisory (New Scope, Unevidenced)

None. No additional blocker or regression was established.

### Human Verification Required

None within the previously accepted Phase 4 scope. Native zoom/tab-close and seven scoped judgments retain their explicit acceptance and original environment limitations. Independent storage/capacity (999.6), full WebKit matrix fix (999.7), actual provider (999.4), and spoken assistive technology (999.3) remain explicit backlog work. The historical Kubernetes image retains its original revision; no new deployment, real-provider result or production recovery timing is asserted.

### Gaps Summary

No active Phase 4 gaps remain under the existing user acceptance. The failed historical full-run evidence and deferrals remain below as the audit trail. Canonical `verification.status .planning/phases/04-durable-boards-and-recovery` returns `passed` and “Verification passed — continue.” Covered files preserve every previous entry and extend through the current shared-source dependencies; this fingerprint is drift tracking, not a claim that Phase 5 is complete.

## Historical verification and accepted exception — 2026-09-29

**Status: passed within user-accepted scope, with an explicit regression deferral.** User accepted Phase 4 as validated on 2026-09-29 and explicitly deferred the remaining WebKit Save Details runtime-error fix to backlog 999.7. The observed full run remains 2,051/2,052 passed, one failed, zero skips/retries; this is acceptance with an explicit exception.

## Consolidated goal checks

| Truth | Result | Evidence and scope |
|---|---|---|
| Saved documents and images survive restart and cold authorized reopen | Verified within local tested scope | SQLite restart, cold restored-board and restored-Viewer checks pass in the current full run; retained operational scope is in 04-15-SUMMARY.md |
| Saved/pending/failed state follows current acknowledged content | Core behavior verified; final recovery UI regression unresolved | 236 client tests and current save-status suites pass; WebKit details-cardinality error remains |
| Operators can deploy the documented service | Verified with approved scope exception | Retained local Kubernetes validation; independent storage/capacity deferred |
| Selected backup restores content and access before traffic reopens | Verified with approved scope exception | Retained 311 serialized server passes, current native restore/Viewer suites and earlier selected-backup local drill |
| Complete current-source regression and UI acceptance pass | Deferred by user to 999.7 | 2,051/2,052 full-run passes; five WebKit predicates lack passing evidence; G-04-38 |

Detailed task/decision/UI mappings remain in COVERAGE.md, 04-VALIDATION.md and the acceptance report. The four phase requirements are accepted within the recorded scope and explicit deferrals.

## Runtime evidence

| Gate | Observed result |
|---|---|
| Both TypeScript checks | Passed after lifecycle correction |
| Client unit suite | 236/236 passed, 20 files |
| Serialized server suite | Retained 311/311 passes; server source unchanged by these corrections |
| Production build in browser startup | Passed |
| Repeated cross-engine recovery/lifecycle gate | 88/88 passed, zero skips/retries, 8.4 minutes |
| Complete browser gate at 3e9d68b | 2,051 passed, one failed, zero skipped/retried, 2,052 selected, 1.9 hours |
| Recovery matrix | Chromium and Firefox: 13 scenarios/36 predicates each; WebKit: 12 passing scenarios/31 predicates |
| Native zoom and tab-close checks | User-reported pass; browser/version unspecified |
| Seven scoped judgments | Explicit user acceptance retained |

Full-run revision: `3e9d68b71290988112a51742d227b6fbdf795d9c`. Source digest: `bf8e75b776bd8eab87457ad855560f0a8fcd9c19236eb2cfadd27c9793f4fc5d`, including pre-existing tracked package-script changes. The source remained stable. Reporter exit was nonzero and acceptance was withheld. No full regression process remains active.

## Failure diagnosis and corrections

The prior label/outage fixture issues were corrected in c06600b. Cursor-notification focus theft and invalid clock-install ordering were corrected in 6296526. Pagehide failed to cancel active account-board requests; 3e9d68b now suspends the scope, aborts requests and preserves pending work before fresh authorization on persisted pageshow. All dedicated regressions and both previously failing reload cases pass in the current full run.

The remaining failure is `tests/recovery-ui-matrix.spec.ts:233` in production WebKit. The 50-image Save Details assertions completed, but unexpected blob-read and session-read access-control page errors failed the strict collector. Blob frames reach the account source from canvas rendering; session frames reach recovery retry after an image failure. The exact promise/lifecycle cause remains unresolved. WebKit lacks passing E1/overflow, E1/long-text, E2/overflow, E2/zero-one-many and E2/long-text evidence as a result.

Historical results remain in [04-17-DIAGNOSIS.md](04-17-DIAGNOSIS.md): e93b933 returned 2,029/2,036; 6296526 stopped with 1,604 passes, two failures, one interrupted and 429 unrun. Focused success has never replaced the complete gate. No allowlist, retry, skip or weakened assertion was introduced.

## Artifacts and wiring

| Boundary | Source and consumer | Verification |
|---|---|---|
| HTTP acknowledgment to durable bytes | documents.ts to database.ts | WAL/FULL, failed-write and cold-restart tests |
| Local edits to retained authorized replay | outbox.ts to recovery.ts/runtime.ts | IndexedDB scope, abort, quota, migration and replay tests |
| Exact acknowledgment to visible status | document/blob sources to save-status.ts and SaveDetails | Current-content coverage and late-receipt tests |
| Page hide to request cancellation | session.ts to suspendAccessScope and recovery disposal | Fail-first AbortSignal/read-only/journal assertions; reload and persisted restoration |
| Recovery download to private import | recovery-archive.ts to current-authority handoff | Decoded archive and image-byte round trips |
| Backup to selected restore | backup.ts to restore.ts/operator.ts | Integrity, digest, session reset, epoch rotation and cold access |
| Test evidence to acceptance | Predicate attachments to strict reporter | Current gate correctly withheld acceptance |

## Requirements and retained limits

SAVE-01, SAVE-02, OPS-01 and OPS-02 are accepted by the user within the scope and deferrals recorded here. Decision coverage remains 15/15, including the explicit Select image override. The earlier 18-threat review retains its source scope; the pagehide delta was reviewed inline for cancellation, retained records, read-only enforcement, fresh authorization and stale-transition fencing. No new access bypass was identified. This scoped review does not supersede the failed runtime gate.

The previous focus blocker is corrected; the original visual sample retains its two minor typography/spacing differences and 22/24 sampled score. The WebKit error is an accepted deferred follow-up in 999.7.

Independent storage/capacity remains 999.6, actual-provider acceptance 999.4, and spoken assistive technology 999.3. The retained Kubernetes image predates subsequent corrections; current browser fixtures establish their own source scope. No cluster redeployment or production recovery timing is claimed.

Phase 4 is closed under explicit user acceptance. Phase 5 discussion awaits confirmation of the proposed next steps.
