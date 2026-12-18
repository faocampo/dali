# Phase 7: Entity Comments — Research

**Researched:** 2026-10-23
**Domain:** Authenticated entity conversations, durable receipts, native identity and recovery
**Confidence:** HIGH for inspected integration seams; MEDIUM for library documentation; implementation remains unverified.

<user_constraints>
## User Constraints (from CONTEXT.md)

The following decisions and discretion are copied verbatim from [07-CONTEXT.md](07-CONTEXT.md) (approved comments contract). [VERIFIED: .planning/phases/07-entity-comments/07-CONTEXT.md]

### Placement and visibility
- **D-01:** Select one object and add a comment from its contextual toolbar or right-click menu.
- **D-02:** Support any individually selectable object, including images, connectors, frames, groups and mind-map topics. Comments on a frame or group belong to that container.
- **D-03:** Read and reply in a compact right-side panel for the selected object's conversation.
- **D-04:** Show one small badge per object indicating its open thread, with a toggle to hide markers. The accepted single-thread model limits the open-thread count to one.

### Conversation behavior
- **D-05:** Exactly one discussion thread per object; replies appear chronologically. The user's explicit single-thread choice supersedes the multiple-thread proposal.
- **D-06:** Support multiline plain text with clickable links.
- **D-07:** Authors with current writing permission can edit/delete their own messages. Board Owners may delete any message. Preserve existing replies using a Comment deleted placeholder when needed.
- **D-08:** Any Owner or Editor can resolve or reopen a thread. Resolved threads are hidden by default and available through a filter.

### Object lifecycle and collaboration
- **D-09:** Deleting an object hides its conversation while retaining it so undo restores both object and comments.
- **D-10:** Ordinary object and board duplicates start with fresh conversations. Recovery downloads and recovery forks preserve available comments and original authorship.
- **D-11:** Incoming replies update live while preserving reading position and drafts. Show New replies when the user is reading older messages.
- **D-12:** Connection loss preserves the draft locally for the same account. After connectivity and writing permission return, the user explicitly sends it.

### Prior decisions carried forward
- Effective Owners and Editors can write; Viewers remain read-only and can read authorized comments. Existing creators retain Owner privileges. Recheck current authority on every protected operation.
- Preserve account isolation, session expiry and revocation handling, durable acknowledgments and the existing explicit recovery/fork choices. Losing access must hide protected content, including comment state.
- Existing first-action reservation rules govern conflicting mutations. Planning must reconcile comment edits and object lifecycle actions with those rules without broadening mutation privileges.
- Preserve the compact logo-derived design system and existing keyboard/accessibility conventions.

### Agent discretion and research obligations
Choose persistence, transport, stable anchor representation, schemas, UI measurements and routine copy within these outcomes. Investigate group/ungroup, mind-map visibility, object deletion/undo, single-thread creation races, message conflicts, uncertain submission receipts, imports and recovery archives. Preserve user intent through failures without duplicate publication or automatic draft submission. Surface consequential ambiguity rather than silently changing the approved behavior.

### Deferred Ideas (OUT OF SCOPE)
No new capability was deferred during this discussion. Existing Phase 5 acceptance backlogs 999.9–999.12 and Phase 6 native browser/touch follow-up 999.13 remain deferred with their original evidence boundaries.
</user_constraints>

## Summary

Implement comments as an authenticated server-owned relational aggregate alongside native canvas documents. Use native model identity for anchoring, the existing live connection for delivery, the existing reservation broker for conflicting actions, and separate account-local persistence for unsent drafts and immutable submitted operations. The existing capability guard rechecks sessions, effective board roles and durable admission inside transactions; existing document writes demonstrate digest-bound receipts. [VERIFIED: server/boards/routes.ts:28-39; server/boards/documents.ts:87-150]

Recovery is a substantial part of this phase. Current recovery capture contains a native snapshot and assets; archive conversion filters entries and native copying regenerates identities. The backup validator also enforces an exact supported schema. Comments therefore need explicit archive envelopes, identity remapping, import staging, backup validation and receipt recovery work. Treat these as first-class tasks before final UI verification. [VERIFIED: src/canvas/recovery-archive.ts:11-40; src/canvas/export-board.ts:83-116; src/boards/import-local.ts:89-107; src/boards/operations.ts:40-67; server/storage/backup-validation.ts:8-38]

**Primary recommendation:** Build a thin vertical slice of durable send/read/move/reopen first, then harden reservations, offline receipts and recovery, and finish the full approved UI matrix. This is planning sequencing within the approved discretion, not a reduction of acceptance. [VERIFIED: .planning/phases/07-entity-comments/07-CONTEXT.md]

## Architectural Responsibility Map

The following is the recommended implementation design derived from the approved contract and inspected boundaries. [VERIFIED: .planning/phases/07-entity-comments/07-CONTEXT.md; server/boards/routes.ts:28-39]

| Capability | Primary tier | Secondary tier | Responsibility |
|---|---|---|---|
| Selection, labels, marker bounds, focus and scroll | Browser | Native canvas | Resolve exact native identity and visibility; render approved panel |
| Comment authorship and mutation permissions | API/backend | Database | Derive identity from current session; enforce per-message authority |
| One thread, chronological messages, edits and resolution | Database | API/backend | Uniqueness, sequence, compare-and-swap versions and tombstones |
| First-action conflicts with canvas lifecycle | API/backend | Browser | Share existing connection and reservation ownership |
| Live comment delivery | API/backend | Browser | Authorized versioned snapshots through existing poll lifecycle |
| Draft and pending-operation persistence | Browser storage | API receipts | Account/board/entity scope; explicit publication; reconcile submitted identity |
| Recovery portability | API/backend + browser importer | Database | Preserve attribution, remap anchors, validate archive trust and commit atomically |
| Operational backups | Database/storage | Operator workflow | Include and validate comments, receipts and staging alongside native state |

<phase_requirements>
## Phase Requirements

| ID | Description | Research support |
|---|---|---|
| COMMENT-01 | Authorized participants can add and read persistent user comments attached to a specific canvas entity, following the entity-anchored interaction described by the user with Miro as a reference. | Native anchor adapter; guarded relational API; live delivery; local intent store; recovery mapping; test matrix below |

Requirement wording is copied from the approved requirement. [VERIFIED: .planning/REQUIREMENTS.md:48]
</phase_requirements>

## Project Constraints (from AGENTS.md)

All directives below are binding. [VERIFIED: AGENTS.md]

- Keep repository content and publishable history organization-neutral, including planning, caches, logs, fixtures, PRs and screenshots. Use synthetic identities, data and example domains; exclude private operational evidence, host paths, credentials, production configuration and tenant identifiers.
- Keep operator identity and deployment settings outside this repository; expose generic configuration interfaces. Personal Git attribution is allowed.
- Review staged changes and outgoing history before publishing. Never force-add private files. If private material is discovered in history, stop publication and prepare reviewed remediation.
- Follow GSD; read project scope, approved requirements and roadmap; deliver sequential capabilities, research before planning, check plans before execution and verify requirements afterward.
- Execute automatically within approved plans; pause for blockers or consequential decisions. Parallel work requires explicit file ownership. Follow configured model settings.
- Verify static errors before commits; complete relevant checks before a PR. Keep PR descriptions to change summary and validation.
- Preserve upstream notices and product boundaries; MCP creation and Plane integration remain deferred, ClickUp imports excluded.

Research invocation additionally restricts this agent to the research artifact, with no production edits or commit. No project-local skills were discovered in the configured project skill directories; no additional agent skill mapping was returned. Graph context was unavailable because graphify is disabled. [VERIFIED: research-session discovery and GSD init outputs]

## Standard Stack

Reuse installed dependencies; this phase requires no new package or dependency upgrade. The following versions are installed, confirmed by reading package metadata in this session; declared values are quoted beside each version. These are pinned project choices, not claims about newest registry releases. [VERIFIED: package.json:43-73; research-session installed-package probe]

| Existing library | Installed | Declared value verbatim | Use |
|---|---:|---|---|
| React | 18.3.1 | `"react": "^18.3.1"` | Existing shell and panel |
| BlockSuite | 0.22.4 | `"@blocksuite/affine": "0.22.4"` | Native identity, selection, transforms and import hooks |
| Yjs | 13.6.31 | `"yjs": "13.6.31"` | Read native documents and preserve canvas lifecycle |
| Fastify | 5.12.5 | `"fastify": "5.12.5"` | Existing authenticated endpoints |
| better-sqlite3 | 13.0.3 | `"better-sqlite3": "13.0.3"` | Atomic comment state and receipts |
| Vitest | 4.1.11 | `"vitest": "4.1.11"` | Client/controller/server tests |
| Playwright | 1.62.1 | `"@playwright/test": "^1.62.1"` | Actual browser interactions and multiple accounts |

No installation command is needed. Package-legitimacy installation gate is not triggered. Registry release dates were not queried because no new package/version is recommended. If an executor introduces a dependency, run the official-source and legitimacy gates before changing this decision. Context7 returned current official better-sqlite3 and Yjs documentation; no matching pinned-version documentation identifier was returned, so installed source remains the version-specific authority. [VERIFIED: research-session Context7 results]

### Alternatives considered

Prefer server-owned rows over a client-editable comment map in the native document: the approved author/moderation rules require field-level authorization, and current native mutation validation/reservations target canvas changes. A CRDT text model could support simultaneous editing, but that is outside the approved plain-text, first-action conflict behavior. This is an architectural recommendation grounded in existing guards and the contract. [VERIFIED: server/boards/documents.ts:111-129; server/boards/change-footprint.ts:17-19; .planning/phases/07-entity-comments/07-CONTEXT.md]

## Architecture Patterns

### System flow

```text
Native selected entity → scoped comment controller → authorized read → history + markers
User typing → account-local draft → explicit Send → persist immutable operation
   → current session/board guard → existing reservation → synchronous transaction
      → existing receipt? return exact result
      → anchor/version/author checks → message + thread + receipt commit
   → acknowledgment → reconcile only submitted text
   → lost response → same-operation receipt check (never a new send)
Committed revision → existing authorized live poll → scoped cache → stable scroll rendering
Recovery capture → versioned native+comment envelope → validated mapping+trust → atomic import
```

This diagram is the recommended design, based on the inspected transactional, polling and recovery patterns. [VERIFIED: server/boards/documents.ts:87-150; server/boards/collaboration.ts:227-267; src/boards/operations.ts:90-150]

### 1. Stable anchors for every selectable native kind

Use the native model ID within the board/content-document identity, never a position, label, array index or selection list. The current selection implementation returns `key: ids[0]!` for one element; visibility excludes hidden primitives and collapsed topics. Quote: `return { key: ids[0]!, count: 1, kind, title: ITEM_LABELS[kind] };`. [VERIFIED: src/canvas/selection-summary.ts:18-23,105-123]

The existing UI kind union is exactly `'image' | 'text' | 'sticky' | 'shape' | 'frame' | 'connector' | 'drawing' | 'linked-doc' | 'group' | 'multiple' | 'object'`. Its presence does not prove every kind is admitted by the collaborative server. Native server surface types are exactly `['shape', 'text', 'brush', 'connector', 'group', 'mindmap']`; block types are `['affine:note', 'affine:frame', 'affine:image', 'affine:edgeless-text', 'affine:paragraph', 'affine:list', 'djai:image-visual-edit']`. [VERIFIED: src/canvas/selection-summary.ts:40-51; server/boards/change-footprint.ts:17-18]

Create a shared anchor resolver that accepts individually selectable native models, recognizes topics through mind-map ownership, and rejects infrastructure blocks, hidden local controls and fabricated IDs. Avoid using the server object's full inventory as a public selection allowlist: child text/image-adjustment records are internal parts of selectable entities. If a selectable type is genuinely usable yet absent from live mutation admission, support read/comment anchoring without broadening unrelated canvas-write privileges; add a focused fixture proving the distinction. [VERIFIED: src/canvas/selection-summary.ts:5-23; server/boards/change-footprint.ts:112-126]

For markers, reuse the live shell origin and viewport transform. Presence computes screen position from native bounds and `gfx.viewport.toViewCoord`, accounting for shell displacement. Comment markers must be interactive/accessible, so reuse the geometry rather than the presence overlay's `aria-hidden` behavior. [VERIFIED: src/canvas/account/presence.ts:17-49]

Group/ungroup follows retained identity: surviving children keep their own threads; removed containers retain hidden threads; never transfer a container conversation to a child. Mind-map collapse hides descendant markers; expanding restores them. Delete/undo should affect conversation visibility through native existence, leaving authoritative comment rows intact. Maintain tombstoned anchors separately from the live-entity index and avoid a foreign key that deletes comments when a native entity disappears. These are direct implementations of D-09 and E6. [VERIFIED: .planning/phases/07-entity-comments/07-UI-SPEC.md, E3 and E6]

### 2. Atomic one-thread persistence and current permissions

Recommended new schema: one thread per board/content-document/entity with a database uniqueness constraint; ordered messages with server-created ID, server sequence, timestamp, immutable origin author attribution, optional trusted current-account binding, current body/version and deletion marker; thread resolution/version; separate operation receipts binding account, original tab/operation identity, epoch, target and canonical payload digest. Names and migration number are proposed and must be defined by the implementation; reserve the next unused migration after checking concurrent changes.

Derive all current identities from the session. Read uses existing capability `'read'`; creation/reply/edit/delete/resolve/reopen require `'write'` plus action-specific author/moderation checks. Effective roles are exactly `'owner' | 'editor' | 'viewer'`; `canBoard` grants write to owner/editor, preserves the existing owner exception for system viewers, and keeps protected reads available to viewers. [VERIFIED: server/boards/routes.ts:17-38]

Execute mutations synchronously inside one database transaction: reauthorize, validate epoch/admission, replay a matching receipt, validate live anchor and expected message/thread version, validate reservation, mutate, insert receipt, commit, then return acknowledgment. All fields that change semantics belong in the digest. A repeat ID with a different payload must conflict. A stale version retains attempted text locally and requires explicit user action. Thread creation must use database uniqueness even if the broker already serialized callers. Chronology uses committed sequence plus stable ID rather than client clocks. [VERIFIED: server/boards/documents.ts:87-150; .planning/phases/07-entity-comments/07-UI-SPEC.md, E4-E5]

Official better-sqlite3 transactions commit on successful return and roll back on thrown exceptions; callbacks must remain synchronous. Never await an identity lookup or network operation inside the transaction. [CITED: https://github.com/wiselibs/better-sqlite3/blob/master/docs/api.md]

### 3. Share first-action reservation authority

Reuse the same broker instance returned by collaboration route registration. It binds connections to board/account/tab, refuses acquisition when any requested object is already held, and verifies token ownership. `nativeReservationTargets` expands structural/container/connector dependencies; canvas mutation admission checks the affected IDs. [VERIFIED: server/boards/reservations.ts:20-81; server/boards/change-footprint.ts:150-181; server/boards/documents.ts:118-128]

For the initial implementation, reserve the anchor's existing native target set for a comment mutation. This deliberately serializes conflicting comment actions with delete/group/ungroup/history and preserves established first-action behavior. Acquire only for an explicit mutation, not while reading or typing. Release after a known result; on disconnection, use new connection fencing and receipt reconciliation. Use expected versions as the durable guard when leases expire or the process restarts. Concurrent first sends converge on one thread; a losing attempt keeps its draft and does not publish automatically. Tests must exercise both arrival orders for comment-vs-delete, comment-vs-undo and simultaneous first sends. [VERIFIED: server/boards/reservations.ts:23-24,54-81,118-136; .planning/phases/07-entity-comments/07-UI-SPEC.md, E4-E6]

### 4. Live transport with an independent comment cursor

Extend existing connect/poll delivery with an independently versioned comments snapshot or changed-thread cursor. Keep comment revision separate from native document revision so replies do not invalidate native save/recovery assumptions or force full Yjs transmission. Fetch current selected-thread history through an authorized endpoint; return authorized thread marker summaries through live delivery. Bound pages and payloads while retaining reachable chronological history. Reauthorize every poll wake and every history page. [VERIFIED: server/boards/collaboration.ts:227-267]

Critical integration detail: the client currently discards native snapshots after `if (this.epoch && snapshot.revision <= this.revision) return;`. Process validated comment updates using their own cursor before this native-document early return, as presence already does. Initial connect must include or establish the initial comment cursor and snapshot consistently. Disposal/account generation must fence every response callback. [VERIFIED: src/canvas/account/live-source.ts:200-238]

Preserve reading position by message ID and pixel offset; pin only when already at the bottom. Selection stores reading state per anchor. Incoming replies do not replace composer content or force focus. A partial history-page failure must retain loaded messages and offer retry. [VERIFIED: .planning/phases/07-entity-comments/07-UI-SPEC.md, E2, E4-E5]

### 5. Draft storage and uncertain receipts are different records

Use a dedicated comment storage adapter with the existing IndexedDB transaction/error conventions. Existing canvas journal records explicitly accept only `kind: 'document' | 'blob'`; putting comments into that union without new validation would feed them into automatic canvas replay. Existing strict local transactions resolve at completion and have blocked/error handling. [VERIFIED: src/canvas/account/outbox.ts:9-14,60-70,86-125]

Recommended store keys include account, board, content-document and entity identity; retain original tab/operation identity for pending submissions and isolate multiple tab drafts. An unsent draft remains recoverable for the same currently authorized account. A recovery-epoch change quarantines submitted operations until reconciliation; never silently drop the user's draft or promote an old unknown send into a fresh one. Persist immutable submitted payload before issuing the request; retain newer editable draft text separately. On local persistence failure keep text in memory and show the approved storage error, withholding any durable-local claim. [VERIFIED: .planning/phases/07-entity-comments/07-UI-SPEC.md, E5-E6]

Receipt lookup must use the original account/operation and digest, independent of the now-expired lease. A missing receipt alone cannot prove non-application while an original request may still be in flight. Design a same-transaction cancellation/rejection fence or an idempotent same-operation reconciliation endpoint so a definitive rejection prevents the original request from later committing. Only a durable terminal result can convert submitted text into retryable unsent text. Unknown stays unknown, with explicit Check again. Apply the same state machine to edit/delete/resolve/reopen. This recommendation closes the race inherent in E5's definite-versus-uncertain contract. [VERIFIED: .planning/phases/07-entity-comments/07-UI-SPEC.md, E5; server/boards/documents.ts:98-104]

On access loss clear panel, markers, cached protected content, drafts in visible controls and announcements immediately. Private local drafts may remain dormant; restore only after same-account current authorization. Downgrade retains authorized read while removing mutations. Late callbacks must not repopulate the prior scope. [VERIFIED: .planning/phases/07-entity-comments/07-UI-SPEC.md, E6; src/canvas/account/live-source.ts:200-207]

### 6. Recovery portability and imported author trust

Implement a versioned comment companion in the recovery envelope, with acknowledged message snapshots, original attribution, source identities and anchor mapping information. Keep unsent local drafts and unresolved submissions in distinct private recovery sections. Capture available comments at the same synchronous recovery boundary as the native snapshot; document the actual captured revision/coverage and measured counts. A recovery cannot claim unavailable history is included. Bind the entire envelope, mappings and private state to the immutable recovery-fork intent digest. [VERIFIED: src/canvas/recovery-archive.ts:21-40; src/boards/operations.ts:90-137; .planning/phases/07-entity-comments/07-UI-SPEC.md, E6]

Identity mapping requires both layers. Surface remapping regenerates primitive IDs, connector endpoints and group/mind-map children; the native import middleware separately regenerates block IDs. Export both old-to-new maps from the transformation and merge them before mapping comments. Persist the prepared map with the staged fork, making retries deterministic. Include hidden retained anchors with their own fresh destination identities; they stay hidden if their entities are absent. Ordinary object duplication and ordinary board duplication omit comment history. Recovery copies preserve conversation history, status, ordering and original authorship while mapping to fresh destination IDs. [VERIFIED: src/boards/operations.ts:40-67,126-137; src/canvas/account/import-identities.ts:7-26; server/boards/imports.ts:85-104]

The native import code currently selects only entries satisfying `entry.name.endsWith('.snapshot.json') || entry.name.startsWith('assets/')`; it requires exactly one snapshot. Extend this parser, limits and schema explicitly for the versioned companion, rather than assuming unknown ZIP entries survive. Update server staging and final commit so documents, blobs, comments and accepted provenance commit together. Validate anchor maps as one-to-one, reject dangling live anchors and duplicate thread identities, and retain legacy archives with no comments. [VERIFIED: src/boards/import-local.ts:96-107; server/boards/imports.ts:126-149]

**Trust boundary:** archive bytes are user-controlled. Preserve original author name/origin ID as historical attribution, with a separate nullable trusted local author binding. Never grant edit authority from an imported member ID, email, display name or the importing account. For a same-instance recovery fork, the server can validate source message identity/version/digest against authorized stored history and retain the original local-author binding; where provenance cannot be validated, retain historical attribution without fabricating that binding. Owner moderation still follows current destination ownership. If the product later requires cross-instance author edit ownership, that requires an explicit identity-attestation design; it is not implied by preserving authorship. This recommendation preserves D-07/D-10 without trusting upload metadata. [VERIFIED: .planning/phases/07-entity-comments/07-CONTEXT.md; server/boards/recovery-forks.ts:28-50; server/boards/routes.ts:28-39]

Unresolved source submissions retain source operation identity and remain private pending recovery information. Do not replay them against the destination automatically or expose them as acknowledged history. Reconcile against the authorized source when possible; when source authority cannot be re-established retain the unresolved classification. Imported drafts require same-account validation and explicit restoration under current destination authorization, never rendering another account's private drafts. [VERIFIED: .planning/phases/07-entity-comments/07-UI-SPEC.md, E5-E6]

### 7. Migrations and operational recovery

The current validator declares `BACKUP_DATABASE_VERSION = 11`, accepts `[8, 9, 10, BACKUP_DATABASE_VERSION]`, and requires the exact version-dependent table list. New tables without matching validator changes will make backup publication fail. Include schema, migration ledger, comment rows, receipts, provenance and unfinished import state validation together. Preserve valid prior backup versions and explicitly migrate them to an empty comments schema on startup or a tested restore-upgrade path. [VERIFIED: server/storage/backup-validation.ts:8-38]

Backup publication copies the database, then runs validation before publication. Restore validates the copy, resets recovery epoch, compares aggregate counts and requires an intact report. Adding count keys only for the new schema can break old-version restore comparisons: define normalization/upgrade sequencing and test pre-comment backups, completed comment backups, unfinished recovery forks and corrupt comment rows. [VERIFIED: server/storage/backup.ts:35-59; server/storage/restore.ts:54-64,73-87]

## Don't Hand-Roll

| Problem | Use existing mechanism | Reason and evidence |
|---|---|---|
| Current identity/roles and CSRF checks | Session and board guards | Protect every request and commit [VERIFIED: server/boards/routes.ts:28-39; server/boards/imports.ts:34-40] |
| Exclusive first-action ownership | CollaborationBroker | Shared object fencing [VERIFIED: server/boards/reservations.ts:54-81] |
| Transaction durability | Existing SQLite connection and transaction wrapper | Durable settings and migration ledger [VERIFIED: server/storage/database.ts:4-39] |
| Native anchor/copy transformation | Existing selection and import adapters | Preserve native semantics [VERIFIED: src/canvas/selection-summary.ts:105-123; src/boards/operations.ts:40-67] |
| Rich text parsing | Plain React text plus validated link tokens | Approved plain text/HTTP(S) contract; no HTML or Markdown renderer needed [VERIFIED: .planning/phases/07-entity-comments/07-UI-SPEC.md, E4] |
| New push service | Existing live polling lifecycle | Already handles expiry, role change and epoch invalidation [VERIFIED: server/boards/collaboration.ts:227-267] |

## Runtime State Inventory

This is an additive feature with persisted-schema changes, not a rename. Inventory covers integration state without inspecting private operator infrastructure. [VERIFIED: research scope; AGENTS.md]

| Category | Found or limitation | Plan action |
|---|---|---|
| Stored data | SQLite migration ledger, native documents/receipts and IndexedDB journal/checkpoints exist [VERIFIED: server/storage/database.ts:19-39; server/boards/collaboration.ts:59-77; src/canvas/account/outbox.ts:86-100] | Additive migration; retain old data; new comment store/envelope versions; restore tests |
| Live service config | Existing live broker is process-local [VERIFIED: server/boards/reservations.ts:15-19] | Reuse runtime connection; no new external service proposed; operator config not inspected |
| OS-registered state | No rename or OS-registration action is part of the approved phase [VERIFIED: .planning/phases/07-entity-comments/07-CONTEXT.md] | No OS changes planned; no machine-wide absence claim |
| Secrets/env vars | No new credential is required by the proposed design; operator data remains external [VERIFIED: AGENTS.md] | Retain current auth configuration; do not invent archive trust from a secretless hash |
| Build artifacts/packages | Existing pinned stack is sufficient [VERIFIED: package.json:43-73] | Rebuild normal application/test assets; no package reinstall or namespace migration |

## Common Pitfalls

1. **Two first-message threads:** client checks race. Enforce database uniqueness plus shared reservation; retain losing draft. [VERIFIED: approved D-05; server/boards/reservations.ts:54-65]
2. **Unknown becomes duplicate:** a receipt lookup can precede a delayed commit. Terminal rejection must fence the original operation; never infer rejection from transport failure or missing receipt alone. [VERIFIED: approved UI E5; server/boards/documents.ts:98-104]
3. **Comment update vanishes on unchanged canvas:** deliver comment cursor before the native revision early return. [VERIFIED: src/canvas/account/live-source.ts:225-238]
4. **Undo deletes discussion history:** derive hidden state from native presence and retain comments independently of canvas undo. Official Yjs UndoManager operates on scoped shared types and tracked origins. [CITED: https://github.com/yjs/docs/blob/main/api/undo-manager.md]
5. **Recovery comments become orphaned:** merge surface and block remaps and bind them to one prepared recovery intent. [VERIFIED: src/boards/operations.ts:40-67,126-137; src/canvas/account/import-identities.ts:7-26]
6. **Imported identity becomes privilege:** historical attribution and trusted current-account binding must be separate. [VERIFIED: approved D-07/D-10; server/boards/routes.ts:28-39]
7. **Backup silently becomes unusable:** update exact schema validation and old-version upgrade tests with the new migration. [VERIFIED: server/storage/backup-validation.ts:8-38]
8. **Typing triggers canvas delete/undo:** isolate panel/menu/dialog keyboard events and IME behavior; verify actual native canvas content remains unchanged. [VERIFIED: approved UI E7]

## Code Examples

The examples are implementation skeletons, not existing in-repository APIs or finalized schemas. Function names describe the responsibilities to implement. No proposed enum or filesystem value should be mistaken for an existing constant.

```ts
// Recommended transaction shape. Helpers are proposed implementation seams.
const execute = database.transaction(() => {
  const authority = authorizeCurrentRequest();
  const old = findReceipt(authority, intent);
  if (old) return assertSamePayloadAndReturn(old, intent);
  assertCurrentEpochAndWriteAdmission();
  assertNativeAnchorExists();
  assertReservationAndExpectedVersion();
  assertAuthorOrOwnerForRequestedAction(authority);
  const outcome = applyCommentMutation();
  persistReceipt(intent, outcome);
  return outcome;
});
const acknowledged = execute();
```

Transaction semantics: [CITED: https://github.com/wiselibs/better-sqlite3/blob/master/docs/api.md]. Authorization/receipt pattern: [VERIFIED: server/boards/documents.ts:87-150].

```ts
// Recommended client lifecycle; helpers are proposed implementation seams.
const submitted = await persistImmutableSubmission(currentDraft);
try {
  const result = await submitWithOriginalOperationIdentity(submitted);
  assertCurrentAuthorizedScope();
  await reconcileExactSubmittedPayload(result, submitted);
} catch (error) {
  if (isAuthorityLoss(error)) hideAllProtectedCommentUI();
  else await retainUncertainSubmissionForExplicitCheck(submitted);
}
```

State behavior follows the approved E5 contract; definitive server rejection should be classified separately by the implementation. [VERIFIED: .planning/phases/07-entity-comments/07-UI-SPEC.md, E5-E6]

## State of the Art

Keep this phase on the installed stack. Official Yjs origin-scoped undo and SQLite synchronous transaction APIs support the required boundaries; upgrading the canvas framework is unnecessary for the proposed implementation. No claim about newest package releases is made. [CITED: https://github.com/yjs/docs/blob/main/api/undo-manager.md; https://github.com/wiselibs/better-sqlite3/blob/master/docs/api.md]

## Environment Availability

| Dependency | Observed | Evidence / consequence |
|---|---|---|
| Node and npm | Node 26.11.1; npm 11.20.0 | Version commands ran in research session [VERIFIED: research-session environment probe] |
| Existing packages | Installed versions listed above | Package metadata read; no install needed [VERIFIED: research-session installed-package probe] |
| Client unit runner | Available | 60 focused tests passed [VERIFIED: research-session test output below] |
| Pure reservation server tests | Available | 15 tests passed [VERIFIED: research-session test output below] |
| Local server listeners | Blocked in this sandbox | `Error: listen EPERM: operation not permitted 127.0.0.1` [VERIFIED: research-session test output] |
| Browser runtime acceptance | Not executed during research | Execution needs environment capable of starting fixture services; browser binary/native-device availability not established |

The localhost restriction blocks integration execution in this research environment, not plan writing. Parent/executor must run the listed gates with permitted listeners. Research-cache persistence also returned EPERM in the global cache directory; source findings are preserved here. No cache write succeeded and no private path is included in this artifact. [VERIFIED: research-session tool results]

## Validation Architecture

### Test framework and executable commands

Existing commands are declared verbatim as `"test": "vitest run"`, `"test:server": "vitest run --config vitest.server.config.ts"`, `"typecheck": "tsc --noEmit"`, `"typecheck:server": "tsc -p tsconfig.server.json --noEmit"`, and `"test:browser": "playwright test"`. [VERIFIED: package.json:30-39]

Client configuration includes `['src/**/*.test.ts']` with `passWithNoTests: false`; server includes `['server/**/*.test.ts']`, also failing empty selection. Browser projects include `'prod'`, `'prod-firefox'`, `'prod-webkit'` and `'access'`; the access project has an explicit filename allowlist, so new comments suites should use the production projects unless that allowlist is deliberately extended. [VERIFIED: vite.config.ts:156-161; vitest.server.config.ts:3-9; playwright.config.ts:7-29]

Research smoke commands actually executed:

```sh
npm run test -- src/canvas/selection-summary.test.ts src/canvas/account/outbox.test.ts src/canvas/recovery-archive.test.ts
npm run test:server -- server/boards/reservations.test.ts server/boards/operation-receipts.test.ts server/storage/backup.test.ts
```

Observed result: client **60/60 passed**, duration **4.86s**; server **15 passed / 28 failed**, duration **5.07s**. The failures were receipt/backup fixture startup under the localhost denial; receipt teardown additionally attempted to close an undefined service. Preserve the exact primary failure `Error: listen EPERM: operation not permitted 127.0.0.1`. Node emitted a localStorage experimental warning. These are bounded infrastructure probes, not Phase 7 acceptance. [VERIFIED: research-session Vitest output]

### Phase Requirements → Test Map

All proposed filenames below are **Wave 0 targets**, not existing files. Commands become runnable after those test modules are created; empty matching must remain a failure. Each row covers COMMENT-01 plus the listed approved decisions/UI surfaces. The paths are proposals rather than verified repository values.

| Coverage | Meaningful behavior | Proposed automated command | Gap |
|---|---|---|---|
| COMMENT-01, D-02/D-09 | Every native kind, visible/collapsed anchors, deletion/undo identity | `npm run test -- src/canvas/comments/anchors.test.ts` | Create |
| COMMENT-01, D-05/D-07/D-08 | Unique thread, chronological sequence, permissions, versions, placeholders | `npm run test:server -- server/boards/comments.test.ts --maxWorkers=1` | Create |
| COMMENT-01, D-11/D-12 | Receipts, delayed original commit, retry digest, epoch and revoke races | `npm run test:server -- server/boards/comment-receipts.test.ts --maxWorkers=1` | Create |
| COMMENT-01, D-12/E5 | Local transaction failure, reload, multi-tab isolation, exact draft clearing | `npm run test -- src/canvas/comments/storage.test.ts src/canvas/comments/controller.test.ts` | Create |
| COMMENT-01, D-09/D-10 | ZIP/fork mapping, historic author trust, private pending sections | `npm run test:server -- server/boards/comment-recovery.test.ts --maxWorkers=1` | Create |
| COMMENT-01, D-01–D-11 | Actual selection, all entity types, role actions, live reading anchors | `npm run test:browser -- tests/comments.spec.ts --project=prod --workers=1` | Create |
| COMMENT-01, D-10/D-12 | Real restart, failed receipt/reload, import/restore, revoke/account switch | `npm run test:browser -- tests/comments-recovery.spec.ts --project=prod --workers=1` | Create |
| COMMENT-01, E1–E7 | All 54 explicit rows; keyboard, narrow viewport and long text | `npm run test:browser -- tests/comments-ui.spec.ts --project=prod --workers=1` | Create |

Aim for sub-30-second pure unit/controller subsets; browser startup is intentionally a longer gate. Do not promise unmeasured runtimes. Reuse synthetic authenticated service/identity fixtures and native mouse/keyboard helpers. Existing collaboration tests use separate owner/editor/viewer browser contexts and actual native movement; direct model setup is a seed, not proof of user interaction. [VERIFIED: tests/collaboration.spec.ts:1-24; tests/collaboration-fixtures.ts:6-15,33-50]

### Required race and recovery cases

Test both mutation arrival orders, server commit followed by lost/unreadable response, receipt check before delayed commit, process restart, original operation after terminal cancellation, role downgrade/revoke between decode and commit, account change during fetch, resolved thread reply rejection, all-deleted thread reuse, group/ungroup with commented parent and child, collapsed mind-map descendants, and no auto-send on reconnect. Recovery tests must cover legacy archives, malformed/missing companion, arbitrary claimed member ID, missing author metadata, two origins with identical local IDs, remapped primitive and block anchors, ordinary duplicate freshness, unresolved source receipt, comment-only local work and backup/restore epoch changes. These are test obligations derived from the approved contract and identified seams, not new product features. [VERIFIED: .planning/phases/07-entity-comments/07-CONTEXT.md; .planning/phases/07-entity-comments/07-UI-SPEC.md]

### Sampling and phase gate

- Per task: affected focused tests and both typechecks.
- Backend/recovery wave: `npm run test:server -- --maxWorkers=1` plus client suite `npm run test`.
- UI wave: run the three new browser suites above on production Chromium, then `--project=prod-firefox` and `--project=prod-webkit` for those same changed surfaces. Run affected existing reservation, recovery, board-access and follow/presentation regressions, with a bounded list recorded in each plan.
- Phase gate: `npm run typecheck`, `npm run typecheck:server`, `npm run build`, full client/server suites and the complete mapped Phase 7 browser matrix, followed by human review of changed UI. Retain existing deferred Phase 5/6 acceptance limits.

The approved UI contract has 54 explicit element/category criteria. Preserve an auditable row-ID mapping rather than counting test names: E1 has empty/loading/error/populated/overflow/long-text; E2–E7 additionally have partial/zero-one-many. Map each row to an actual assertion and evidence; all twelve decisions must also appear in plan acceptance. [VERIFIED: .planning/phases/07-entity-comments/07-UI-SPEC.md, UI Considerations]

### Wave 0 gaps

- Create the proposed test modules and shared synthetic comment fixtures; never assert merely that the component renders.
- Build deterministic commit/receipt barriers, SQLite restart fixtures, explicit fake local-storage failures and shared native anchor fixtures for all selectable kinds.
- Add archive author/provenance and old-schema backup fixtures before implementing migrations.
- Add a comments UI matrix reporter or extend the existing reporting pattern with all 54 explicit rows.
- Establish a permitted localhost fixture environment before claiming integration tests pass. Physical software-keyboard/native touch behavior requires direct evidence if included in final acceptance; automated viewport resizing alone is limited evidence.

## Security Domain

Security enforcement is enabled by default; project config does not disable it. Use versioned ASVS references: the official current stable standard is 5.0.0, and its category numbers differ from older research templates. This is a scoped threat mapping, not certification. [VERIFIED: .planning/config.json; CITED: https://asvs.owasp.org/]

| Verified ASVS 5 category | Applies | Phase control |
|---|---|---|
| V7 Session Management | Yes | Existing backend session checks, expiry/revocation and scoped client teardown [CITED: https://raw.githubusercontent.com/OWASP/ASVS/v5.0.0/5.0/en/0x16-V7-Session-Management.md] |
| V8 Authorization | Yes | Current board access and per-message field/action checks at trusted service layer, including receipts and recovery [CITED: https://raw.githubusercontent.com/OWASP/ASVS/v5.0.0/5.0/en/0x17-V8-Authorization.md] |

Additional control domains to cover through project tests are input/output validation, browser link safety, archive bounds and cryptographic integrity. Specific ASVS chapter mapping for those additional domains was not established by successful source retrieval, so no versioned category claim is made here.

| Threat | STRIDE | Required mitigation |
|---|---|---|
| Forged author/board/message identity | Spoofing / elevation | Derive author from session; current authorization for every read/write/receipt; distinguish historic imported attribution |
| Late request after revoke or stale lease | Tampering / disclosure | Reauthorize in transaction and final delivery; fence connection/epoch and browser generation |
| Script links or HTML comments | Tampering | Render escaped text; create anchors only for parsed HTTP(S); unsupported schemes remain text; new tabs use originating-window protection and accessible disclosure |
| Replay/double-send/unknown results | Tampering | Immutable payload digest and operation identity; atomic terminal receipts; explicit reconciliation |
| ZIP/resource exhaustion | Denial of service | Bounded decoded bytes, message length, page sizes and counts; reject duplicate/malformed entries; no silent content truncation |
| Cross-account draft leakage | Information disclosure | Scoped storage lookup plus current authorization; no body in logs or broadcast invalidation |

Threat mitigations implement the approved access/recovery/link contract and existing route/storage guards. [VERIFIED: .planning/phases/07-entity-comments/07-UI-SPEC.md, E4-E6; server/boards/routes.ts:28-39; src/canvas/account/outbox.ts:33-43]

## Assumptions Log

No new product decision is locked by this research. Proposed schemas, module names and implementation sequencing are recommendations within the explicitly approved discretion. Implementation must verify native lifecycle behavior and imported provenance with the tests above before claiming support. No new package, retention period, infrastructure capacity target or cross-instance identity assurance is assumed. [VERIFIED: .planning/phases/07-entity-comments/07-CONTEXT.md]

## Resolved Planning Questions

All four research questions are RESOLVED for planning. The resolutions below select the mechanisms already specified by the plans within the approved discretion; their runtime checks remain pending. The existing persisted-format checkpoint 07-01-01 still governs execution authorization and is not represented as approved here.

| Question | Resolution | Implementing tasks | Pending execution evidence |
|---|---|---|---|
| OQ-1 — RESOLVED: native deletion/group history | Anchor by board/content-document/entity identity and retain comment rows independently of live native existence. Deletion hides the original thread; undo restores it when the identity returns. Surviving children keep their own threads through group/ungroup; removed containers retain hidden history. Collapse changes marker visibility. Recovery must reject an unbound live anchor before staging. This implements D-02/D-09 without transferring conversations between identities. | [07-06-PLAN.md](07-06-PLAN.md) (anchor, contextual-entry and marker tasks 07-06-01/02/03); [07-08-PLAN.md](07-08-PLAN.md) (deterministic recovery mapping task 07-08-02) | Every-kind native deletion/undo/group/ungroup/collapse round trips, both mutation arrival orders, and map-rejection assertions remain unexecuted. A failing kind blocks its acceptance until repaired. |
| OQ-2 — RESOLVED: unavailable recovery provenance | Preserve original historical author attribution and keep trusted_author_id null whenever the service cannot validate authorized same-instance source message/version/digest. Verified same-instance recovery retains the original local binding; destination Owner moderation follows current authority. Imported IDs, names and the restoring account confer no author edit binding. These are the D-07/D-10 trust semantics already selected by the plans. | [07-09-PLAN.md](07-09-PLAN.md) (atomic import and verified private-fork tasks 07-09-01/02; private restoration task 07-09-03) | Forged/missing provenance, cross-origin ID collision, original author permissions and private same-account restoration tests remain pending. No cross-instance identity assurance is claimed. |
| OQ-3 — RESOLVED: limits and pagination | The proposed persisted contract specifies exact Unicode multiline bodies up to 16,384 UTF-8 bytes, chronological pages of at most 100 messages with stable sequence+ID cursors, and a decoded companion bounded to 8 MiB and 10,000 messages. Oversized/invalid input fails explicitly while source work and drafts remain intact. All accepted history remains reachable through paging; these admission bounds introduce no retention deletion policy. Preserve the existing 07-01-01 decision gate before persisting this contract. | [07-01-PLAN.md](07-01-PLAN.md) (contract checkpoint 07-01-01 and guarded tracer 07-01-02); [07-04-PLAN.md](07-04-PLAN.md) (pagination/body validation task 07-04-02); [07-08-PLAN.md](07-08-PLAN.md) (archive validation task 07-08-02); [07-09-PLAN.md](07-09-PLAN.md) (server admission task 07-09-01) | Boundary-byte Unicode, oversized/malformed archive rejection, 201-message pagination and later-page failure tests remain pending. The proposed bounds are not measured capacity claims. |
| OQ-4 — RESOLVED: listener/runtime environment | Use the existing installed synthetic fixtures in an execution environment permitted to start localhost services. The tracer's explicit precondition requires resolving listener failure before browser evidence is claimed. Preserve the original research EPERM and report any unavailable service/browser/native target as blocked or unverified evidence; the final review retains its existing explicit scope disposition. | [07-01-PLAN.md](07-01-PLAN.md) (listener precondition in 07-01-02); [07-10-PLAN.md](07-10-PLAN.md) (measured final matrix and human scope review in 07-10-01/02); every plan's execution contract | Listener startup, browser binaries, final candidate behavior and feedback timings remain unverified beyond the bounded research probes already recorded. An unavailable environment cannot produce a passing integration result. |

There are zero unresolved research questions. Native behavior, provenance, limits and environment availability retain their named execution gates; resolving the planning approach does not mark those gates passed. Product changes beyond the approved contract require an explicit decision.

## Sources

Primary repository sources were read with line-numbered output in this session: capability routes, native document admission, reservation broker, native footprint and selection adapters, account journal and live source, recovery capture, import/duplicate/fork operations, archive parser, backup validator and restore. Citations above identify the relevant definitions. The current approved context/UI contract supersedes historical discussion memory.

- better-sqlite3 official API: https://github.com/wiselibs/better-sqlite3/blob/master/docs/api.md — synchronous transactions and rollback; retrieved through Context7.
- Yjs official UndoManager documentation: https://github.com/yjs/docs/blob/main/api/undo-manager.md — scope and origins; retrieved through Context7.
- OWASP ASVS: https://asvs.owasp.org/ — current version and version-qualified references.
- OWASP ASVS 5 V7: https://raw.githubusercontent.com/OWASP/ASVS/v5.0.0/5.0/en/0x16-V7-Session-Management.md — session lifecycle.
- OWASP ASVS 5 V8: https://raw.githubusercontent.com/OWASP/ASVS/v5.0.0/5.0/en/0x17-V8-Authorization.md — trusted service authorization.

## Metadata

Confidence: inspected repository facts HIGH; official library/API retrieval MEDIUM as returned by the confidence classification seam; implementation recommendations require the specified validation. Research-plan selected Context7 for both library questions. Global research cache persistence was blocked; the findings and URLs are retained in this artifact. No production code was changed and no commit was made by this research agent.

**Valid until:** recheck against any changed native dependency, schema, recovery contract or authorization code; documentation refresh recommended within seven days.
