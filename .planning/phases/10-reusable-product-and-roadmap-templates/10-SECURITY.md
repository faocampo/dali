---
phase: 10-reusable-product-and-roadmap-templates
status: complete
security_verdict: SECURED
asvs_level: 1
block_on: high
threats_open: 0
nonblocking_open: []
---

# Phase 10 security verification

Independent `gsd-security-auditor` review found all 18 high-severity declared mitigations implemented at their actual boundaries. All 25 unique threats are closed at ASVS level 1 after final evidence-integrity review. This security verdict leaves functional and native phase acceptance open. The repeated T-10-SC entry is counted once.

## Audited snapshot

Initial candidate: `0764cec78cc48f9c3c601a66fade836fd6fa08fd` plus the shared working tree. The auditor independently matched its source diff SHA-256 `0e51a88d52990feb63e9710eb7721dc5a624448b3f65757511cc38c525692266`. Final scoped review binds commit `3cc549440f74c88120d46c01addbb4c74e4b0f65` plus preserved unrelated changes to inventory `5beb207bbd2a2ca80f68fe90f66fc8b88fb03fc074f6439532ed0b8c4008cd3a`. The auditor independently matched all 478 source files, zero added/removed files and all 21 final capture hashes. Raw evidence confirms client 517/517, retained server 756/756, API lifetime 13/13, final standard repair union 95/96, UI/interaction 48/48 and the separately attributed timer diagnostic 1/1. The original timer failure and pending physical observations remain explicit.

## Unique threat register

The independent auditor subsequently reviewed the bounded operation-lifetime repair based on `7b6db1b`. The original action signal is captured before asynchronous preparation, checked after each awaited boundary, and passed explicitly into the operation. Aborted requests retain exact pending identity and reject late transport or decoded receipts. Preparing operations interrupted during journal acquisition are reconstructed as unknown operations for status-only recovery. Existing session reauthorization continues to close stale surfaces. The auditor confirmed both intermediate lifecycle gaps addressed and returned **SECURED**, with no remaining blocking security finding in this repair scope. The held-response, held-decoding and held-claim API checks pass 13/13. This source review does not independently certify browser outcomes or native acceptance.

Paths below identify inspected implementation and substantive test assertions. Runtime results remain governed by [10-EXECUTION-EVIDENCE.md](10-EXECUTION-EVIDENCE.md) (candidate-bound command results, when complete).

| Threat | Severity | Status | Implementation boundary and negative/behavioral evidence |
|---|---|---|---|
| T-10-01 | high | Closed | `src/templates/native.ts:138,180` detached preparation and reservation; `server/templates/insertion.ts:126` complete fresh native footprint; `tests/templates-native.spec.ts:10,73` failed preparation and complete local/peer/server graphs. |
| T-10-02 | high | Closed | `native.ts:51,181` current writable generation; `insertion.ts:108` transactional destination/epoch checks; `server/templates/insertion.test.ts:126` altered identities and roles rejected. |
| T-10-03 | high | Closed | `server/templates/repository.ts:7,51,118,180,184` bounded content, graph and bytes; `src/templates/capture.test.ts:97` and `server/templates/templates.test.ts:121,163` count/depth/cycle/asset rejection. |
| T-10-04 | high | Closed | `src/templates/capture.ts:9,106,124` allowlisted frozen content; `preview.ts:40,89` detached rendering; `capture.test.ts:80` private state absent from capture and renderer input. |
| T-10-05 | high | Closed | `server/templates/routes.ts:17,48,52,58,74,97,122,143` creator scope, no-store and transactional reauthorization; `templates.test.ts:62,107,134` and `access.test.ts:72` cross-account media and held-request authority loss. |
| T-10-06 | high | Closed | `repository.ts:230` transaction-only publication; `routes.ts:73,142` atomic content/assets/receipt; `server/storage/backup-validation.ts:165,167,173` exact schema/content; `template-backup.test.ts:63,86` real restore and corruption rejection. |
| T-10-07 | high | Closed | `repository.ts:210` semantic digest; `server/templates/receipts.ts:23,70` expiry cleanup plus durable terminal fences; `receipts.test.ts:73,131,147` held original and exact 24-hour races. |
| T-10-08 | high | Closed | `insertion.ts:107,145` transactional authorization/assets/document/receipt; `server/boards/documents.ts:137,164` reservation/history admission; `insertion.test.ts:116` full rollback and `templates-native.spec.ts:102` peer-preserving history. |
| T-10-09 | medium | Closed | `repository.ts:19,247` content-free receipts independent of source/template; `receipts.ts:55,60` actor/digest status; `insertion.ts:165` current destination read; receipt/insertion/backup tests cover deletion and isolation. |
| T-10-10 | high | Closed | `src/templates/pending.ts:16` strict minimal journal; `api.ts:6,20` session fence/URL cleanup; `src/App.tsx:51` scope cleanup; `TemplateCaptureDialog.tsx:84` read-loss clearing; pending/access tests exercise forbidden fields and removed previews. |
| T-10-11 | high | Closed | `pending.ts:36,74` durable transaction ownership; `api.ts:95` claim before transport; server receipt/insertion/new-board fencing; pending/API tests cover quota/abort/competing claims and recovery browser tests cover six mutation races. |
| T-10-12 | high | Closed | Creator/no-store routes; `TemplateDetail.tsx:19,73` current authority, abort and URL detachment; `TemplateGallery.tsx:75` scope clearing; `templates-access.spec.ts:92` held response after sign-out. |
| T-10-13 | medium | Closed | `TemplateGallery.tsx:134` reviewed revision/digest/name match; `catalog.ts:187` exact wire digest; `insertion.ts:118,119` current revision/content; gallery and insertion tests reject stale or altered content. |
| T-10-14 | high | Closed | `server/boards/imports.ts:45,67,184` system-writer checks distinct from retained board ownership; `new-board.test.ts:122,152` global Viewer and held capability-loss denials. |
| T-10-15 | high | Closed | `imports.ts:50,55,143,190,194` immutable staging, complete assets and exact source binding; `new-board.ts:19` source authority; `new-board.test.ts:141,177,188` source changes, staging mutation and excluded metadata. |
| T-10-16 | high | Closed | `routes.ts:76–82` transactional operation/revision comparison; `repository.ts:237` current creator/revision; `management.test.ts:56,73,120` changed intent, unseen revisions and revoked held replacement. |
| T-10-17 | medium | Closed | `repository.ts:15,239,243` live payload deletion/replacement; `insertion.ts:141` destination-owned pixels; management/lifetime tests prove surviving copies with minimal receipts. |
| T-10-18 | high | Closed | `api.ts:6,68` session revision around transport/decode; gallery/detail/capture/create-board generation checks; API/access/recovery tests hold responses across account and navigation transitions. |
| T-10-19 | high | Closed at L1; runtime limitation | Original-operation recovery in `api.ts:117`, `native.ts:33`, `create-board.ts:36` with durable server fences; recovery tests cover all six mutation kinds. Five strict-cleanup WebKit failures remain explicit below. |
| T-10-20 | high | Closed | `server/storage/restore.ts:74–84` integrity/migration/fresh epoch; `write-admission.ts:15` transactional age/epoch gate; backup tests restore real content and fence stale writes; browser restore spec retained. |
| T-10-21 | medium | Closed | `repository.ts:259,272–295` live-storage and content-free receipt validation; lifetime test inspects terminal receipts; backup tests inspect historical bytes and configured retention. |
| T-10-22 | medium | Closed | Native modal dialogs with keyboard/pointer isolation in gallery/capture/management; tool yielding in `BlockSuiteCanvas.tsx:80`; `templates-interaction.spec.ts:91` checks Delete/Undo/drag/wheel do not mutate canvas, camera or vote. |
| T-10-23 | medium | Closed | Synthetic board/template fixtures and captured states in UI/native/recovery specs; gallery/detail/App scope cleanup with held-response account tests. |
| T-10-24 | medium | Closed | Final independent review matched all 478 source hashes and 21 capture hashes; standard per-project JSON and command ledger preserve candidate stages, unique identities, failures, interrupted/unrun cases, repeated diagnostics and native gaps. Evidence integrity is verified while acceptance remains open. |
| T-10-SC | high | Closed | Existing BlockSuite, database, service and Yjs dependency pins retained; package and lockfile unchanged across phase implementation; no installation performed. |

## Runtime limits and follow-up

### Scoped activation correction review

The independent auditor reviewed the subsequent ordinary-board activation change in `2ede5d2` and found zero blocking security gaps. The existing activation endpoint requires current write capability inside a transaction and inherits epoch/backup-age admission. The client checks current scope after synchronization and response decoding, matches account/board/epoch on resume, consumes the entry once after connection, and opens a dialog without submitting it. The in-memory entry stores only its kind and selected IDs.

The auditor's low-severity reload-time 404 cancellation finding was corrected by aborting and clearing the entry in that branch. Three-engine tests cover navigation cancellation and denied-reload/fresh-access behavior (6/6), plus ordinary insertion, whole-board capture and selected capture (9/9). The final complete server rerun passed 756/756; complete and bounded browser results are terminal and preserve their failures. Detailed authorization/source review is recorded in [10-VERIFICATION.md](10-VERIFICATION.md) (independent source trace and fresh behavior evidence).

The five WebKit refresh cases (create unapplied/committed, replace unapplied/committed, delete committed) retain strict console-cleanup failures. Four report original status GET access-control errors; deletion also reports blob and voting-participant errors. Exact request/document/blob ownership remains unresolved. Backlog 999.18 is an accepted runtime deferral, not security evidence.

The Firefox detail-closure fullscreen exit and downstream unreached assertions remain backlog 999.19. The separate modal input-isolation test establishes the boundary cited for T-10-22.

The ordinary-board template-entry defect and its reviewed correction are tracked in [10-12-EXECUTION.md](10-12-EXECUTION.md) (final gate and bounded repair record). The reviewed authorization/lifecycle paths retain the existing security boundaries. Final security evidence aggregation is complete; the nondeterministic background timer diagnostic and native acceptance retain their unresolved functional dispositions.

No unregistered security surface was identified in the initial audit. All declared security controls are within the existing T-10 register. Native acceptance and production/operator readiness remain outside this source-level security verdict.
