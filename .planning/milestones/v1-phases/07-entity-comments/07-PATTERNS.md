# Phase 7: Entity Comments — Pattern Map

**Mapped:** 2026-10-23
**Files analyzed:** 43 proposed targets; **analogs assigned:** 41/43 (27 exact, 14 role-match, 2 without a close analog).
**Scope:** COMMENT-01; implementation filenames below are proposals, while modification targets exist today.
**Inputs:** [07-CONTEXT.md](07-CONTEXT.md) (twelve approved decisions), [07-RESEARCH.md](07-RESEARCH.md) (architecture and validation seams), [07-UI-SPEC.md](07-UI-SPEC.md) (seven surfaces and 54 explicit acceptance rows).

## File Classification

New filenames can be consolidated by the planner; preserve every responsibility. Exact means the same role and data flow, not an existing comments implementation. Existing integration targets reference themselves only where extending the existing flow is appropriate. Test filenames explicitly proposed by research are retained.

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `server/boards/comments.ts` (new routes and transaction service) | service/route | CRUD, request-response | `server/boards/documents.ts` | exact |
| `server/boards/comment-model.ts` (new schema, validation and receipts; may live in comments module) | model/migration | CRUD | `server/storage/database.ts` | role-match |
| `server/boards/routes.ts` (register comments with existing broker) | route | request-response | `server/boards/routes.ts` | exact |
| `server/boards/collaboration.ts` (comment delivery cursor) | service | pub-sub | `server/boards/collaboration.ts` | exact |
| `server/boards/imports.ts` (stage and atomically import comments) | service | batch, CRUD | `src/boards/operations.ts` | role-match |
| `server/boards/recovery-forks.ts` (bind envelope/provenance) | service | request-response | `server/boards/documents.ts` | exact |
| `server/storage/backup-validation.ts` (schema/content validation) | utility | file-I/O, transform | `server/storage/database.ts` | role-match |
| `server/storage/restore.ts` (old/new schema counts and epoch handling) | service | file-I/O | `src/boards/operations.ts` | role-match |
| `src/canvas/comments/anchors.ts` (new exact entity and visibility adapter) | utility | transform | `src/canvas/selection-summary.ts` | exact |
| `src/canvas/comments/types.ts` (new aggregate, operation and recovery contracts) | model | transform | — | none |
| `src/canvas/comments/controller.ts` (new authorized explicit-send lifecycle) | controller | event-driven, request-response | `src/boards/operations.ts` | role-match |
| `src/canvas/comments/storage.ts` (new draft and immutable operation store) | store | CRUD | `src/canvas/account/outbox.ts` | exact |
| `src/canvas/comments/CommentsPanel.tsx` (new conversation and composer) | component | event-driven | `src/canvas/ObjectContextMenu.tsx` | exact |
| `src/canvas/comments/CommentMarkers.tsx` (new accessible marker overlay) | component | event-driven | `src/canvas/account/presence.ts` | role-match |
| `src/canvas/comments/comments.css` (new responsive panel and marker styles) | config | transform | — | none |
| `src/canvas/ObjectContextMenu.tsx` (selected entity entry) | component | event-driven | `src/canvas/ObjectContextMenu.tsx` | exact |
| `src/canvas/SelectionInspector.tsx` (shared right inspector slot) | component | event-driven | `src/canvas/ObjectContextMenu.tsx` | exact |
| `src/canvas/object-actions-toolbar.ts` (native contextual entry) | utility | event-driven | `src/canvas/ObjectContextMenu.tsx` | role-match |
| `src/canvas/BlockSuiteCanvas.tsx` (mount/dispose controller and surfaces) | component | event-driven | `src/canvas/ObjectContextMenu.tsx` | exact |
| `src/header/ViewMenu.tsx` (personal marker toggle) | component | event-driven | `src/canvas/ObjectContextMenu.tsx` | exact |
| `src/header/MenuIcon.tsx` (comment icon if missing) | component | transform | `src/canvas/ObjectContextMenu.tsx` | role-match |
| `src/canvas/account/live-source.ts` (independent comment revision) | service | pub-sub | `src/canvas/account/live-source.ts` | exact |
| `src/canvas/account/import-identities.ts` (export block remap) | utility | transform | `src/boards/operations.ts` | role-match |
| `src/canvas/recovery-archive.ts` (capture comment envelope) | utility | file-I/O | `src/boards/operations.ts` | role-match |
| `src/canvas/export-board.ts` (serialize companion) | utility | file-I/O | `src/boards/operations.ts` | role-match |
| `src/boards/import-local.ts` (parse and validate companion) | utility | file-I/O | `src/boards/operations.ts` | role-match |
| `src/boards/operations.ts` (persist remaps and recovery payload) | service | request-response, transform | `src/boards/operations.ts` | exact |
| `src/canvas/account/outbox.ts` (extend recovery fork envelope only) | store | CRUD | `src/canvas/account/outbox.ts` | exact |
| `src/canvas/runtime.ts` (authorized capture/teardown interface) | provider | event-driven | `src/canvas/account/presence.ts` | role-match |
| `src/canvas/comments/anchors.test.ts` (new native identity fixtures) | test | transform | `src/canvas/selection-summary.test.ts` | exact |
| `src/canvas/comments/storage.test.ts` (new failure/isolation tests) | test | CRUD | `src/canvas/account/outbox.test.ts` | exact |
| `src/canvas/comments/controller.test.ts` (new receipt/draft races) | test | request-response | `src/canvas/account/outbox.test.ts` | exact |
| `server/boards/comments.test.ts` (new roles, versions and thread races) | test | request-response | `server/boards/operation-receipts.test.ts` | exact |
| `server/boards/comment-receipts.test.ts` (new delayed commit/fencing cases) | test | request-response | `server/boards/operation-receipts.test.ts` | exact |
| `server/boards/comment-recovery.test.ts` (new mapping/provenance/import cases) | test | request-response | `server/boards/operation-receipts.test.ts` | exact |
| `tests/comments.spec.ts` (new native multi-account interaction) | test | event-driven | `tests/collaboration.spec.ts` | exact |
| `tests/comments-recovery.spec.ts` (new restart/recovery/account isolation) | test | event-driven | `tests/collaboration.spec.ts` | exact |
| `tests/comments-ui.spec.ts` (new E1–E7 assertions) | test | event-driven | `tests/collaboration.spec.ts` | exact |
| `tests/comments-fixtures.ts` (new synthetic fixtures) | test | batch | `tests/collaboration.spec.ts` | role-match |
| `tests/comments-ui-matrix-reporter.ts` (new row evidence; may extend existing reporter) | test | transform | `tests/recovery-ui-matrix-reporter.ts` | exact |
| `server/storage/backup.test.ts` (new comment schema backup cases) | test | file-I/O | `server/storage/backup.test.ts` | exact |
| `server/storage/restore.test.ts` (legacy and comment restore cases) | test | file-I/O | `server/storage/restore.test.ts` | exact |
| `src/canvas/recovery-archive.test.ts` (new envelope round trips) | test | file-I/O | `src/canvas/recovery-archive.test.ts` | exact |

## Pattern Assignments

Five primary analog families cover the implementation. Supplemental guards, geometry and test excerpts below establish cross-cutting requirements. The research input supplies detailed line references for integration targets not re-explored here.

### A. Authenticated transaction service

**Assignments:** backend comments, recovery-fork endpoint, route registration, schema and backend tests.
**Primary analog:** `server/boards/documents.ts`, lines 1–12 (server imports use explicit `.js` and type-only imports):

```ts
import type { AuthConfig } from '../app.js';
import { requireMutation } from '../auth/session-store.js';
import type { AccountDatabase } from '../storage/database.js';
import { requireBoardCapability, type BoardRow } from './routes.js';
```

Lines 63–74 establish mutation middleware, bounded body size and a current capability guard. Use the JSON mutation content type for comments rather than copying the binary document parser. Lines 88–104 establish a second authorization check inside the transaction and payload-bound receipt reuse:

```ts
const commit = database.transaction(() => {
  const latest = requireBoardCapability(database, request, reply, boardId, 'write', now); if (!latest) return;
```

```ts
if (receipt) {
  if (receipt.doc_id !== docId || receipt.digest !== digest) return reply.code(409).send({ code: 'OPERATION_CONFLICT' });
  return { acknowledged: true, previousRevision: receipt.previous_revision, revision: receipt.revision };
}
```

Lines 147–150 commit the receipt with the mutation:

```ts
if (live && connection) database.prepare('INSERT INTO document_receipts(board_id,account_id,tab_id,operation_id,doc_id,digest,previous_revision,revision) VALUES(?,?,?,?,?,?,?,?)')
  .run(boardId, connection.accountId, connection.tabId, operationId, docId, digest, previousRevision, revision);
```

**Adaptation:** unique board/content-document/entity thread; server sequence and immutable authorship; expected message/thread versions; tombstones; read authorization for Viewers. Author edit/delete requires current write capability; Owner moderation permits delete, while resolve/reopen allows any current writer. Derive identity from session. Validate action, text bounds, native anchor, epoch and reservation before mutation. All semantic fields enter the digest.

**Error handling:** document handler lines 67–69 translates oversize input to `413/PAYLOAD_REJECTED`; lines 85 and 133 return bounded invalid-input errors; lines 152–155 preserve cleanup on transaction failure. Comments need explicit invalid/stale/reservation/authority/uncertain states without exposing comment bodies in logs.

**Important divergence:** current document receipt lookup depends on a live connection. Comment reconciliation must retain original operation identity and survive lease expiry. A missing receipt cannot terminally reject a possibly delayed original request. Plan a durable cancellation/rejection fence or idempotent same-operation reconciliation before building retry UI.

**Schema registration:** `server/storage/database.ts`, lines 29–39, applies migrations and ledger in one synchronous transaction. Existing collaboration migrations are registered in `server/boards/collaboration.ts`, lines 59–77; route registration obtains the broker in `server/boards/routes.ts`, lines 126–128. Reuse that broker for comments. Select the next unused migration at execution; the research baseline is version 11. Update backup validation and restore normalization together with schema.

### B. Account-scoped local intent storage

**Assignments:** new comment storage, controller, recovery envelope extension, storage/controller tests.
**Primary analog:** `src/canvas/account/outbox.ts`, lines 9–20:

```ts
export type JournalScope = { accountId: string; boardId: string; generation: number; recoveryEpoch?: string };
export type RecoveryForkIntent = {
  operationId: string; snapshotDigest: string; title: string; snapshot: DocSnapshot;
  assets: Record<string, { mime: string; data: Uint8Array }>;
  candidateIds: string[]; titleOperationId?: string;
  prepared?: { descriptor: BoardDescriptor; root: string; content: string; manifest: string[] };
};
```

Lines 116–125 provide the durability/error pattern:

```ts
const tx = db.transaction(stores, mode, { durability: 'strict' }); let value: T;
tx.oncomplete = () => { if (mode === 'readwrite') invalidate(); resolve(value); };
tx.onabort = tx.onerror = () => reject(transactionFailures.get(tx) ?? tx.error ?? new RecoveryStorageError('FAILED'));
try { action(tx, result => { value = result; }); } catch (error) { tx.abort(); reject(error); }
```

Lines 102–108 close on version change and explicitly reject blocked opens. Lines 55–58 validate scope and key records with JSON arrays. Lines 33–43 broadcast only an invalidation signal, then consumers reauthorize and reread.

**Adaptation:** dedicated stores/types for draft text and immutable submitted operations. Scope by account, board, content-document, entity and tab; retain submission epoch/operation identity through reload. Commit immutable submission locally before sending. Clear only the exact submitted draft version after acknowledged receipt; retain subsequent typing. Persisted and memory-only draft states require distinct copy. Quarantine epoch-mismatched submissions. Reconnect never invokes automatic publication.

**Integration caveat:** lines 10 and 60–70 deliberately accept only document/blob journal records. Keep comment intent out of the automatic canvas replay path. Extend the recovery envelope in this existing module only where needed for comment capture, prepared maps and private pending sections.

### C. Stable native selection and geometry

**Assignments:** anchors utility, markers, native toolbar, selection integration and anchor tests.
**Primary analog:** `src/canvas/selection-summary.ts`, lines 1–3 (native model imports), 18–23 (visibility), 105–123 (single-selection identity):

```ts
export function canvasModelVisible(model: GfxModel): boolean {
  if (isPrimitiveModel(model) && model.hidden) return false;
  const map = mindmapOwner(model);
  // Native local collapse badges are not document topics.
  if (!map || map.id === model.id || !map.children.has(model.id)) return true;
  try { return nativeMindmapState(map).visible.has(model.id); } catch { return false; }
}
```

```ts
const element = elements[0]!;
const kind = canvasModelKind(element);
return { key: ids[0]!, count: 1, kind, title: ITEM_LABELS[kind] };
```

**Adaptation:** anchor the selected entity's actual native ID with board/document scope. Reject multi-selection composites. A topic's own ID anchors its thread; owning mind-map identity only determines visibility. Container threads stay on the container. Retained missing IDs hide conversations until undo restores them. Do not derive public selectable IDs from every infrastructure record in the server document inventory.

**Supplemental geometry:** `src/canvas/account/presence.ts`, lines 36–49:

```ts
if (!accessScopeCurrent(runtime.scope)) { overlay.replaceChildren(); return; }
const rect = host.parentElement!.getBoundingClientRect(); const parent = overlay.getBoundingClientRect();
```

```ts
const bound = model.elementBound; const [x, y] = gfx.viewport.toViewCoord(bound.x, bound.y);
```

Reuse viewport/shell conversion and scope teardown. Position comments at the upper-right bound with the UI contract's 8px offset. Markers are real focusable buttons with labels, unlike the decorative presence overlay's `aria-hidden` container. One open thread yields badge `1`; collapsed/offscreen objects hide markers. A personal toggle controls all markers.

### D. Contextual UI lifecycle

**Assignments:** comments panel, context menu, inspector/toolbar entry, canvas mounting, view toggle, icon integration.
**Primary analog:** `src/canvas/ObjectContextMenu.tsx`, lines 1–6, imports local MenuIcon, React hooks, native controller and selection adapter with extensionless client paths. Lines 38–43 subscribe and dispose:

```ts
const selected=gfx.selection.slots.updated.subscribe(()=>{if(currentSelection()!==openedSelection.current)setPoint(null);updateSelection(value=>value+1);});
const removed=gfx.surface?.elementRemoved.subscribe(()=>setPoint(null));
return()=>{selected.unsubscribe();removed?.unsubscribe();};
```

Lines 71–80 isolate interaction and restore focus:

```tsx
onClick={e=>e.stopPropagation()}
onPointerDown={e=>e.stopPropagation()} onKeyDown={e=>{
  e.stopPropagation();
  if(e.key==='Escape'||e.key==='ArrowLeft'){e.preventDefault();setPoint(null);trigger.current?.focus();}
```

Lines 85–88 verify the host and unchanged selection before applying a contextual action; line 111 exposes an operation error using `role="alert"`.

**Adaptation:** menu activation opens the exact selected entity; selection change closes stale message actions and swaps scoped reading/draft state. Panel owns the shared inspector slot, 360px wide at desktop widths starting at 768px, 16px outer gutter. Follow the approved narrow layout and exact copy. Preserve message-ID/pixel reading anchors; show New replies while reading above bottom. Do not copy the menu's arrow-key navigation into the multiline textarea. Isolate canvas shortcuts while allowing multiline entry, IME, links and ordinary text editing. Loading, empty, partial history, resolved-hidden, offline, unknown receipt and permission states remain distinct. Use escaped React text and parsed HTTP(S) link tokens, with safe new-tab behavior.

**Auth loss:** dispose controller/marker subscriptions, hide conversation content and drafts in controls immediately, and fence late responses by account/board generation. Downgrade retains readable content while removing mutations. Storage restoration requires same-account current authorization.

### E. Immutable recovery preparation and identity remapping

**Assignments:** recovery archive/export/import modules, operations, import-identities, server import/fork, backup/restore and recovery tests.
**Primary analog:** `src/boards/operations.ts`, lines 42–67, clones snapshots and regenerates surface IDs:

```ts
const ids = new Map<string, string>();
for (const block of blocks) if (block.flavour === 'affine:surface') for (const id of Object.keys(block.props?.elements ?? {})) ids.set(id, crypto.randomUUID());
const replace = (id: unknown) => typeof id === 'string' ? ids.get(id) ?? id : id;
```

Lines 55–61 remap connector endpoints, group children and mind-map parents. Export this mapping and merge with the block mapping from the existing import adapter. Preserve mappings for retained hidden anchors as well.

Lines 100–110 persist the captured payload before staging:

```ts
let intent = await store.read(); decision.assertCurrent();
```

```ts
intent = await store.write({ operationId: crypto.randomUUID(), title: capture.captured.title, snapshotDigest: Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join(''),
  snapshot, assets, candidateIds: [...candidate.ids], titleOperationId: candidate.titleOperationId });
```

Lines 126–138 persist prepared destination bytes once; lines 145–150 check the existing operation after an uncertain commit:

```ts
try { completed = await recoveryRequest(decision, operation + '/commit', { method: 'POST', body: '{}' }) as BoardDescriptor; }
catch (error) {
  if (!(error instanceof BoardActionError && error.uncertain)) throw error;
  const known = await check(); if (known.status !== 'completed') throw error; completed = known.result!;
}
```

**Adaptation:** hash native snapshot, comments, provenance, maps and private pending sections as one immutable recovery intent. Add a versioned companion to archive parsing; research identifies current filtering to snapshot/assets entries. Stage and commit comments with native documents/assets. Preserve legacy archives without comments. Ordinary duplicates omit conversations; recovery preserves available conversations and original attribution. Historical imported author identity is separate from trusted local edit ownership; validate same-instance provenance server-side. Private draft/unknown submissions remain private and unsent. Report measured available capture coverage, including comment-only local work.

**Backup integration:** exact table/schema validator and restore count normalization require changes together. Test pre-comment versions and recovery epoch changes; new aggregate tables/receipts/staging/provenance cannot be silently omitted.

## Shared Patterns

### Current authority and reservation ownership

`server/boards/routes.ts`, lines 28–39, resolves current session/effective role and gates durable mutation admission inside a transaction:

```ts
if (!canBoard(board.role, capability)) { reply.code(403).send({ code: 'CAPABILITY_REQUIRED' }); return; }
if (database.inTransaction && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method) &&
    ['write', 'rename', 'duplicate', 'grants', 'delete'].includes(capability) && !requireDurableWriteAdmission(database, request, reply)) return;
```

Apply to history, every write, receipt lookup and recovery/provenance access. Preserve the effective Owner exception. Reuse existing broker and native reservation target expansion for explicit mutations; acquire nothing while reading or typing. Expected versions remain necessary after leases expire. Test both arrival orders against delete/undo/group actions.

### Independent live revision

Extend `server/boards/collaboration.ts` and `src/canvas/account/live-source.ts` in place. Research identifies client lines 225–238 as the native-document revision early return. Deliver validated comment updates before that return, with their own revision/cursor and consistent initial connect. Do not increase native document revision merely for comment traffic. Reauthorize each poll wake and history page; bound payload/history pages and retain loaded content on partial failure.

### Meaningful tests and synthetic fixtures

`src/canvas/account/outbox.test.ts`, lines 17–25, asserts strict durability and injects storage failure:

```ts
expect(options.durability).toBe('strict');
const draft = new Map([...stores].map(([name, values]) => [name, new Map(values)]));
```

```ts
if (fail || row.data instanceof Blob) { tx.error = new DOMException('Storage unavailable', 'UnknownError'); throw tx.error; }
```

Copy transaction completion/abort semantics into comment storage fixtures; verify exact clearing, reload, tab/account isolation and no reconnect send. Extend controller fixtures with delayed network and permission changes.

`server/boards/operation-receipts.test.ts`, lines 19–27, obtains authenticated synthetic owner/editor/viewer sessions and builds headers containing current epoch/account. Its shared setup/teardown and `app.inject` shape apply to all three new backend suites. Add deterministic before-commit barriers, durable receipt fences, restart and forged-provenance cases.

`tests/collaboration.spec.ts`, lines 1–7, imports native interaction helpers and identity/durability fixtures; lines 21–29 demonstrate actual movement and cross-context convergence:

```ts
for (const page of pages) { await page.goto(`/?board=${board.summary.id}`); await expect(page.locator('affine-edgeless-root')).toBeVisible(); }
```

```ts
for (const page of pages) {
  await expect.poll(() => shapeBounds(page, shapeA!)).toBe(a);
  await expect.poll(() => shapeBounds(page, shapeB!)).toBe(b);
}
```

Lines 34–44 restart the service and reauthenticate before checking native state. Use that pattern for persistent anchored comments and recovery. Browser tests must operate the actual contextual controls and all selectable kinds. Seed data establishes setup; assertions prove interactions. Map D-01–D-12 and all 54 UI rows to explicit assertions/evidence. Follow the research's client/server/browser commands and retain its localhost restriction as an environment finding, not product failure or successful acceptance.

## Locked Decision Coverage

| Decision | Required implementation assignment |
|---|---|
| D-01 | Native contextual toolbar and right-click entry for exactly one entity |
| D-02 | Anchor utility and server validation for every individually selectable kind; frame/group retain container identity |
| D-03 | Compact shared right inspector panel |
| D-04 | One open-thread marker per entity plus personal hide toggle |
| D-05 | Database uniqueness, chronological server ordering, one reusable thread |
| D-06 | Multiline escaped plain text and safe clickable HTTP(S) links |
| D-07 | Current-author writer edit/delete; Owner delete; retained reply placeholders |
| D-08 | Current Owner/Editor resolution/reopen; hidden-by-default resolved filter |
| D-09 | Retained anchor rows; delete hides and undo restores |
| D-10 | Fresh ordinary duplicates; mapped recovery conversations and original authorship |
| D-11 | Live cursor, stable reading position, preserved drafts and New replies |
| D-12 | Same-account local draft; explicit send after connectivity/current write permission return |

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| `src/canvas/comments/types.ts` | model | transform | The complete relational conversation/receipt/provenance aggregate is new. Use research responsibility map and explicit schemas, with shared validation across boundaries. |
| `src/canvas/comments/comments.css` | config | transform | No existing compact conversation panel supplies the complete responsive contract. Implement the approved UI measurements using existing tokens; keep styling local. |

The aggregate controller also needs new explicit-send/unknown-receipt behavior even though recovery operations supply a partial lifecycle analog. Document receipts do not by themselves implement its terminal fencing contract.

## Metadata

**Files classified:** 43 proposed new/modified targets.
**Analog search scope:** tracked `server/boards`, `server/storage`, `src/canvas`, `src/boards`, `src/header`, `src/styles`, and `tests`.
**Tracked-source gate:** analog paths were checked using `git ls-files`; no installed/runtime mirror is used. Existing research supplies additional integration details. Five primary implementation analogs were selected; supplemental guard, geometry, migration and test excerpts support shared patterns.
**Project-local skills:** none discovered under `.agents/skills` or `.codex/skills`.
**Authority:** current phase context supersedes historical discussion memory. Existing Phase 5/6 deferred acceptance remains deferred.
**Validation:** read-only source inspection; no implementation, application tests or commits performed. Only this pattern map was written.
**Pattern extraction date:** 2026-10-23.
