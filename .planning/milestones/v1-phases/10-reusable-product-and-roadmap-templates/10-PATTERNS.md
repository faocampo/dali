# Phase 10: Reusable Product and Roadmap Templates — Pattern Map

**Mapped:** 2026-11-11
**Scope:** TPL-01, TPL-02, ROAD-01, ROAD-02. D10-S1 approved.
**Files classified:** 22 proposed implementation/test units; paths for new modules are planner recommendations.
**Coverage:** 20 have role/data-flow analogs; 2 require a new native contract/proof.

Inputs: [10-CONTEXT.md](10-CONTEXT.md) (approved behavior and storage decisions), [10-RESEARCH.md](10-RESEARCH.md) (technical architecture and support boundaries), [10-UI-SPEC.md](10-UI-SPEC.md) (approved gallery, preview, capture, management and recovery states). This map describes inspected source seams, not executed verification. Existing dirty source and test changes were preserved.

## File Classification

Each source reference below includes its responsibility. New filenames are proposed, not established exports.

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `src/templates/types.ts` (versioned content envelope) | model | transform | `src/canvas/recovery-archive.ts` (bounded native snapshots) | role-match |
| `src/templates/capture.ts` (selection closure and frozen content) | service | transform | `src/canvas/recovery-archive.ts` (authority-bound capture) | role-match |
| `src/templates/prepare.ts` (detached native materialization) | service | transform | `src/canvas/account/board-workspace.ts` (staging transformer) | role-match |
| `src/templates/insert.ts` (atomic existing-board insertion) | service | event-driven | No complete analog; reservation boundary below | no complete analog |
| `src/boards/templates.ts` (expanded ordinary-object catalog) | model | transform | Same file (built-in seeding) | exact |
| `src/templates/api.ts` (private template requests and receipts) | service | request-response | `src/boards/operations.ts` (account action lifecycle) | role-match |
| `src/templates/pending.ts` (minimal submitted-operation recovery) | store | CRUD | `src/canvas/voting/storage.ts` (atomic pending ownership) | role-match |
| `src/templates/TemplateGallery.tsx` (tabs, search, detail) | component | request-response | `src/boards/BoardImportDialog.tsx` (prepared-content dialog) | role-match |
| `src/templates/TemplateCaptureDialog.tsx` (capture preview and omissions) | component | event-driven | `src/boards/BoardImportDialog.tsx` (async preparation and retained state) | role-match |
| `src/templates/TemplateManagementDialog.tsx` (rename, replace, delete) | component | request-response | `src/boards/BoardActionDialog.tsx` (mutation confirmation) | exact |
| `src/templates/templates.css` (responsive template surfaces) | config | transform | `src/header/VotingControls.tsx` (viewport-aware surface geometry; styling role partial) | role-match |
| `src/boards/BoardLibrary.tsx` (new-board template entry) | component | event-driven | `src/boards/BoardImportDialog.tsx` (library import completion) | role-match |
| `src/canvas/BlockSuiteCanvas.tsx` (canvas entry and host integration) | component | event-driven | `src/header/VotingControls.tsx` (capability and fullscreen integration) | role-match |
| `server/templates/routes.ts` (creator-scoped API) | route | request-response | `server/boards/voting.ts` (scoped receipts and transaction checks) | exact |
| `server/templates/repository.ts` (private payload and owned images) | service | CRUD | `server/boards/blobs.ts` (SQL-owned image rows) | exact |
| `server/templates/schema.ts` (template schema migration) | migration | batch | `server/storage/database.ts` (migration runner) | exact |
| `server/boards/imports.ts` (template-to-new-board publication) | route | request-response | Same file (staged document/assets commit) | exact |
| `server/storage/backup-validation.ts` (template integrity contract) | utility | file-I/O | Same file (versioned schema and count validation) | exact |
| `server/storage/restore.ts` (template counts and epoch restoration) | service | file-I/O | Same file (verified restoration) | exact |
| `src/templates/templates.test.ts` (envelope/capture/preparation tests) | test | transform | `src/canvas/voting/storage.ts` (observable pending-store contract; test scaffolding needs planner selection) | role-match |
| `server/templates/templates.test.ts` (private lifecycle/storage tests) | test | request-response | `tests/access-fixtures.ts` (synthetic authenticated service fixture; adapt to server runner) | role-match |
| `tests/templates.spec.ts` (native insertion and UI acceptance) | test | event-driven | No complete insertion proof; browser fixture seams below | no complete analog |

## Pattern Assignments

### Capture, envelope and preparation

For `src/templates/types.ts` (versioned envelope), `src/templates/capture.ts` (capture adapter), and `src/templates/prepare.ts` (detached preparation), use two complementary tracked seams:

- `src/canvas/recovery-archive.ts:98-161` (digest, frozen snapshot and authorized assets) exports `recoveryIntentDigest(value: unknown)`, `captureRecoverySnapshot()`, and `readAuthorizedRecoveryAssets(capture: ReturnType<typeof captureRecoverySnapshot>, authorize: () => Promise<unknown>)`. Its `regenerateSurfaceIdentities<T>(snapshot: T, exported?: Map<string, string>, generate: () => string = () => crypto.randomUUID()): T` at line 246 starts with `structuredClone(snapshot)`. Capture borrows authority rechecks and immutable snapshots; build an explicit template allowlist to exclude the recovery module's comments, drafts and account metadata.
- `src/canvas/account/board-workspace.ts:186-196` (detached destination transformer) provides the concrete native conversion boundary:

```ts
createImportTransformer(schema: Schema) {
  this.assertCurrent();
  if (this.mode !== 'staging' || this.collections.size) throw new Error('Staging is already initialized');
  let first = true;
  return new Transformer({ schema,
    middlewares: [replaceBoardIdentities(() => { if (first) { first = false; return this.options.descriptor.contentDocId; } return this.idGenerator(); })],
    blobCRUD: { get: key => this.blobSync.get(key), set: (key, blob) => this.blobSync.set(key, blob),
      list: () => this.blobSync.list(), delete: key => { this.assertCurrent(); this.memoryBlobs.delete(key); } },
    docCRUD: { create: id => this.createDoc(id).getStore(), get: id => this.getDoc(id)?.getStore() ?? null, delete: id => this.removeDoc(id) },
  });
}
```

`createStagingWorkspace(options: AccountWorkspaceOptions)` at lines 245-248 creates the staging workspace and disposes it on failed initial authority checks. The transformer assumes one reserved destination document. Existing-board materialization needs a separate adapter or an explicitly extended contract; do not substitute an arbitrary document ID into this API.

Imports follow named runtime imports plus `import type`, with relative project imports. The browser workspace imports `AwarenessStore, Transformer` from `@blocksuite/affine/store`; server files use `.js` extensions in relative imports.

The template envelope must separately validate format version, serializer compatibility, revision, finite bounds, bounded object counts/depth, full identity closure, required image manifests and content digests. Recovery's snapshot is a useful source representation, but its full archive is broader than template content. Support closure for groups, frames and mind maps and expose omitted external connections in the preview. A thumbnail is separate from authoritative structured content.

### Atomic insertion and personal history

For `src/templates/insert.ts` (new insertion coordinator), the exact public seam is `src/canvas/account/reservations.ts:25-28` (creation admission):

```ts
export async function withCanvasReservation<T>(host: EditorHost, ids: string[], create: boolean, operation: () => T | Promise<T>, structural = true): Promise<T> {
  const action = actions.get(host);
  return action ? action(ids, create, operation, structural) : operation();
}
```

`finishCanvasEditing(host: EditorHost)` at lines 19-22 finishes current native input. The installed implementation at lines 355-400 calculates native targets, adds `live.creationScope` when `create` is true, acquires admission, rechecks access, wraps the operation in personal history capture, waits for synchronization and releases the reservation:

```ts
const finishCapture = personalCapture.beginOperation();
let result;
try { result = await operation(); } finally { finishCapture(); }
if (gfx.selection.editing) { textSession = true; personalCapture.setTextEditing(true); }
if (!live.isLocalAction(acquired)) await runtime.workspace.waitForSynced();
```

This wrapper has a direct-operation fallback when no action is installed. The template coordinator must independently require the current writable account, destination, recovery epoch and connectivity. Complete asynchronous conversion and image validation before entering the synchronous final mutation. Revalidate the baseline inside the reserved callback. Record operation identity and resulting IDs before uncertain recovery can offer another action.

`src/canvas/account/personal-history.ts:34-59` (native action capture) keeps the existing UndoManager and returns an idempotent operation closer:

```ts
beginOperation() {
  if (disposed) return () => {};
  operations++; update();
  let ended = false;
  return () => { if (ended || disposed) return; ended = true; operations--; update(); };
},
```

`runPersonalHistoryStep(manager: Y.UndoManager, direction: HistoryDirection, item: HistoryStep | undefined, operation: () => void): boolean` at lines 29-30 isolates the admitted entry. Use existing history/footprint admission; do not introduce an independent undo manager.

### Built-in catalog and new-board baseline

For `src/boards/templates.ts` (catalog expansion), retain ordinary editable models. Its exact entry is `applyBoardTemplate(store: Store, template: BoardTemplate): void` at line 123. Lines 131-138 illustrate editable native text:

```ts
surface.addElement({
  type: 'text',
  xywh: serialized(primitive.xywh),
  text: new Text(primitive.text).yText,
  fontSize: primitive.fontSize,
  ...(primitive.weight ? { fontWeight: primitive.weight } : {}),
});
```

Lines 158-176 create an `affine:note` under the page and an `affine:paragraph` under that note. Lines 179-181 reset history for a completed new-board baseline. Split reusable materialization from this baseline-only reset before using catalog content in existing boards. Expand the catalog to the five approved exercises; roadmap cards/columns remain ordinary native content.

For `src/templates/api.ts` (request coordinator) and `server/boards/imports.ts` (new-board publication), inspect `LocalBoardCopy` in `src/boards/import-local.ts:135-200` (staged copy) and `AccountBoardAction` in `src/boards/operations.ts:156-266` (one operation across checks/retries). The latter checks the existing operation, reuses a staging destination, uploads document then blobs, and commits through `/api/imports/:operationId/commit`. `createAccountBoard(accountId: string, operationId: string, signal?: AbortSignal): Promise<BoardDescriptor>` at line 268 is the existing blank-board creation seam.

Server entry: `registerImportRoutes(app: FastifyInstance, config: AuthConfig, database: AccountDatabase, now: () => number, beforeCommit?: BeforeCommit)` at `server/boards/imports.ts:18` (staged board route registration). The commit route begins at line 145 and uses `database.transaction` at line 148. Its document staging compares the requested manifest and actual referenced image keys against the expected manifest at lines 99-100:

```ts
const expected = JSON.parse(stage.manifest) as string[]; const actual = [...referencedImageKeys(docs[1]!)];
if ([request.body.manifest, actual].some(keys => JSON.stringify([...keys].sort()) !== JSON.stringify([...expected].sort()))) throw new Error();
```

Keep new-board system-writer authorization distinct from existing-board owner/editor permissions. A system Viewer who owns a board may capture/insert there but cannot create a new board. Template instantiation must exclude the optional comment companion path in import recovery.

### Private routes, owned assets and minimal receipts

For `server/templates/routes.ts` (creator-only API), use `server/boards/voting.ts:152-184` (receipt verification and mutation transaction). Its receipt handler sets `Cache-Control: no-store`, validates scope, checks recovery epoch, selects by authenticated identity plus operation, and rejects a changed digest:

The existing registration seam is `registerBoardRoutes(app: FastifyInstance, config: AuthConfig, database: AccountDatabase, now: () => number, beforeCommit?: BeforeCommit)` in `server/boards/routes.ts:109` (service route composition). Lines 128-135 register collaboration, documents, blobs, grants, actions, timer and voting, including `registerVotingRoutes(app, config, database, now, beforeCommit)`. Add template route registration deliberately to the application composition and preserve the injectable clock/commit hook; exporting a registrar alone leaves the API unreachable. This integration edit is included in the routes implementation unit above.

```ts
if (!row) return { status: 'unknown' };
if (row.digest !== digest) return reply.code(409).send({ code: 'VOTING_INTENT_MISMATCH' });
const result = JSON.parse(row.result_json); return { status: result.acknowledged ? 'acknowledged' : 'rejected', result };
```

Adapt the scope to creator-owned templates; receipt availability must survive source-board deletion under account-lifetime retention. Current access checks still govern content reads and mutation. Persist only identities, digests and outcomes in completed template receipts; do not copy names, native payloads, previews or bytes into those rows. An unknown response is a reconciliation state, not permission to issue a new operation ID. Commit expected revision, account, source eligibility and epoch checks inside the same SQL transaction as payload publication and receipt.

For `server/templates/repository.ts` (template-owned image rows), `server/boards/blobs.ts:93-103` (scoped SQL blob repository) provides:

```ts
export class BlobRepository {
  constructor(private database: AccountDatabase) {}
  get(boardId: string, key: string) { return this.database.prepare('SELECT bytes,mime,hash FROM board_blobs WHERE board_id=? AND blob_key=?').get(boardId, key) as { bytes: Buffer; mime: string; hash: string } | undefined; }
```

Reuse exported `imageHash(bytes: Uint8Array)`, `validateImageBytes(bytes: Buffer, mime: string)` and `validateStoredImage(bytes: Buffer, mime: string, key: string, hash = key)` from lines 15, 24 and 87. Introduce template ownership rather than source-board blob references. Publish images and content atomically, delete superseded live payloads, and retain independent instantiated-board assets. Optional staging must expire after 24 hours with durable anti-replay fencing as approved; existing staging routes alone do not implement this new lifetime contract.

### Minimal client recovery

For `src/templates/pending.ts` (submitted-operation record), `src/canvas/voting/storage.ts:21-33` (strict IndexedDB transaction) resolves only on commit:

```ts
const tx = db.transaction(['pending'],mode,{ durability: 'strict' }); let value: T;
tx.oncomplete = () => {
  resolve(value);
  if (mode === 'readwrite' && typeof BroadcastChannel !== 'undefined') {
    try { const channel = new BroadcastChannel('dali-voting-invalidation'); channel.postMessage({ type: 'changed' }); channel.close(); } catch { /* Atomic ownership remains authoritative when signals are unavailable. */ }
  }
};
tx.onabort = tx.onerror = () => reject(new Error(VOTING_STORAGE_ERROR));
```

`VotingStorage.read(scope)`, `.claim(pending)` and `.resolve(pending)` at lines 43, 50 and 63 verify scope and digest, atomically claim ownership, and remove only the matching operation. Adapt the record to minimal template identities/digest/status scope; the voting input type is not the template storage shape. Keep captures, names and images in memory. Invalidation signals carry no content. Reconnect triggers status refresh, never automatic submission.

### UI assignments

For the gallery and capture components, copy asynchronous ownership and focus cleanup from `src/boards/BoardImportDialog.tsx:25-34` (authorization and modal lifecycle):

```ts
useEffect(() => {
  alive.current = true; const dialog = panel.current!; const previous = document.activeElement;
  dialog.showModal(); choose.current?.focus();
  return () => { alive.current = false; dialog.close(); if (previous instanceof HTMLElement && previous.isConnected) previous.focus(); };
}, []);
```

Its lines 45-62 retain one operation reference, guard duplicate submission and distinguish unknown results. Capture dialogs must preserve in-memory preview/details on authorized failure, clear them on source read-access loss, and expose omissions before Save. Gallery/search, thumbnail fallback and detailed compatibility findings are new UI composition; the analog supplies lifecycle behavior rather than a finished gallery.

For management and recovery, `src/boards/BoardActionDialog.tsx:21-35` (uncertain mutation) supplies:

```ts
if (uncertain) {
  const known = await action.current.check();
  if (known.status === 'completed') { onComplete(known.result!); return; }
  setUncertain(false); setError('No completed change was found. You can retry this request.'); return;
}
```

Adapt copy and authoritative status semantics to the UI contract; never treat transport absence as definitive failure. Its input at line 39 suppresses Enter while `event.nativeEvent.isComposing`. Its close handler guards pending work and the dialog uses `aria-labelledby`, status and alert regions.

`src/header/VotingControls.tsx:76-86` (fullscreen confirmation) mounts the dialog with `document.fullscreenElement ?? document.body`; lines 89-94 use `useBoardToolsPortal()`, and line 306 mounts the main content through that portal. Use this established fullscreen-aware approach for canvas template surfaces. Connect to `getActiveAccessScope()` and `subscribeAccessScope(listener)` from `src/canvas/runtime.ts:63,79` (current authority). Test gallery/capture/management/recovery across the contract's 1440/707/390/320 widths, keyboard, IME, zoom and reduced motion.

### Migration, backup and restoration

For `server/templates/schema.ts` (new schema), use `runMigrations(database: AccountDatabase, additional: Migration[] = [])` in `server/storage/database.ts:29-39` (transactional migration):

```ts
for (const migration of [...migrations, ...additional].sort((a, b) => a.version - b.version)) {
  if (!Number.isSafeInteger(migration.version) || migration.version < 1) throw new Error('Invalid migration');
  if (database.prepare('SELECT version FROM schema_migrations WHERE version=?').get(migration.version)) continue;
  database.exec(migration.sql);
  database.prepare('INSERT INTO schema_migrations(version) VALUES (?)').run(migration.version);
}
```

The inspected backup version is 14 at `server/storage/backup-validation.ts:11` (schema contract). Allocate the next version after checking current registrations. Update allowed version sequences, exact schema/table sets, count extraction and asset-integrity checks together. `validateBackupDatabase(path: string): { databaseVersion: number; epoch: string; counts: Record<string, number> }` starts at line 118. Preserve older supported backups while requiring new template tables for the new version.

`publishBackup(options: BackupOptions): Promise<Publication>` in `server/storage/backup.ts:28` (verified publication) and `restoreBackup(options: RestoreOptions): Promise<RestoreReport>` in `server/storage/restore.ts:54` (epoch-fenced restoration) are the operational seams. Restoration's version-aware voting-count normalization at lines 28-30 is the analog for newly introduced template counts. Add migration, corruption, independent-image survival, deleted live payload, completed receipt and restored-epoch tests; successful schema migration alone does not verify backup restoration.

## Shared Patterns

- **Authority:** current account and generation checks around every asynchronous boundary; board permission checks for capture/insertion, system-writer checks for board creation, creator scope for private template reads/writes. Sources: workspace staging, import routes and scoped voting receipts above.
- **Error handling:** retain the exact submitted operation after unknown responses, check receipt before retry, and preserve authorized in-memory user input. Sources: board action/import dialogs and pending storage above.
- **Durability:** one SQL publication transaction and acknowledged document synchronization. The reservation wrapper supplies history isolation and admission, not rollback of arbitrary asynchronous writes.
- **Assets:** validate bytes/hash and copy under independent ownership; a complete manifest is necessary before publication. Missing required images block use; missing thumbnails may use textual fallback.
- **Privacy:** synthetic fixtures; allowlisted template content; minimal local pending and completed receipt records. Keep project paths relative in public artifacts.

## Native Atomic-Insertion Proof and Test Seams

Use a new focused case in `tests/templates.spec.ts` (native template acceptance), built from `tests/collaboration-history-reservation.spec.ts:8-28` (real owner/editor service setup). It uses `acceptanceService(baseURL: string)` and `createIdentityContexts(browser: Browser, baseURL: string)` from `tests/access-fixtures.ts:22,47` (synthetic authenticated browser contexts).

`seedCollaborationShapes(page: Page, database: AccountDatabase, boardId: string, positions = [0, 400])` in `tests/collaboration-fixtures.ts:7-17` (native pre-live seed) waits for the Saved control before enabling collaboration. `shapeBounds(page: Page, id: string)` at line 18 observes persisted native model values; `moveNativeShape(page: Page, id: string, dx: number, dy = 40, reservationTimeout = 10000)` at line 26 exercises ordinary input. Existing reservation test lines 25-28 await `/live/release` and poll the peer's model, providing the synchronization assertion pattern.

Required experiment before accepting the insertion architecture:

1. Build a representative capture with rich text, nested containers, internal connectors, mind map and owned image; prepare all conversions in detached state.
2. Instrument native destination document updates, admitted server updates and peer-applied state. Inject failure at every preparation boundary: no destination IDs, assets or history entry may appear.
3. Apply the prepared delta through `withCanvasReservation(host, [], true, callback)` (creation action) with the verified native local history origin and current baseline. Observe the full inserted graph in each emitted/admitted state; never accept a partial graph solely because one undo entry exists.
4. Wait for acknowledgement; one Undo removes all inserted objects and preserves a peer's independent edit; Redo restores the same insertion without duplicating images or identities. Check next-frame/deferred layout writes remain admitted and attributed correctly.
5. Drop the response and reload. Resolve the original operation to its original inserted IDs; assert no new delta, IDs or destination on status/retry. Repeat for permission change, account change, epoch restoration and stale revision.

The prepared-delta merge and tracked-origin mechanism remain an implementation proof obligation. If it cannot pass, revise the insertion commit design before building dependent UI; do not label the existing native clipboard path atomic.

Commands from `package.json` (verification scripts): `npm run typecheck`, `npm run typecheck:server`, `npm test -- src/templates/templates.test.ts`, `npm run test:server -- server/templates/templates.test.ts`, and `npm run test:browser -- tests/templates.spec.ts`. The browser fixture/project configuration determines whether a specific case belongs to the existing `access` project (`npm run test:access -- tests/templates.spec.ts`). These are planning commands; no tests were run for this read-only map.

## No Analog Found

| File | Role | Data Flow | Gap |
|---|---|---|---|
| `src/templates/insert.ts` (atomic insertion coordinator) | service | event-driven | No inspected source proves a detached native delta merges into an existing destination atomically with correct history origin and image publication. |
| `tests/templates.spec.ts` (atomic native acceptance) | test | event-driven | Existing browser fixtures prove admitted edits/history behavior; all-or-nothing template insertion, delayed native work and replay recovery need a new focused proof. |

## Metadata

**Analog search scope:** tracked browser board/canvas/account/voting source, server board/storage source, authenticated browser fixtures and package scripts. Five primary pattern families were retained: native preparation, reserved history, staged publication/receipts, modal recovery and browser fixtures. Supporting integration seams are listed explicitly above.
**Tracked-source gate:** every existing source analog named in this map was verified with `git ls-files`; installed/runtime mirrors are not pattern targets.
**Project-local skills:** neither project skills directory returned skill files in this checkout.
**Pattern extraction date:** 2026-11-11. No source, tests, project state or approval status changed.
