import { beforeEach, afterEach, expect, test, vi } from 'vitest';
import type { DocSnapshot } from '@blocksuite/store';
import type { AccessScope } from './runtime';
import type { CommentRecoveryEnvelope } from './comments/types';
import { unzipSync, zipSync, strToU8 } from 'fflate';
import { CommentController, captureCommentsForRecovery } from './comments/controller';
import type { CommentScope, CommentOperation, CommentDraft } from './comments/types';
const fixture = vi.hoisted(() => ({ blob: new Blob(['corrupt'], { type: 'image/png' }), handed: vi.fn(),
  scope: { accountId: 'member', boardId: 'board', generation: 1, role: 'owner', phase: 'active', canWrite: true } as AccessScope,
  expiresAt: Date.now() + 60000, accountId: 'member', references: [] as string[], snapshot: {} as DocSnapshot, comments: undefined as CommentRecoveryEnvelope | undefined, readAsset: vi.fn(), written: '' }));
vi.mock('@blocksuite/affine/widgets/linked-doc', async () => { const { zipSync, strToU8 } = await import('fflate'); return { createAssetsArchive: async () => { const files: Record<string, Uint8Array> = {}; return { file: async (path: string, data: string) => { files[path] = strToU8(data); if (path.endsWith('.snapshot.json')) fixture.written = data; }, generate: async () => new Blob([new Uint8Array(zipSync(files))]) }; } }; });
vi.mock('./runtime', () => {
  const runtime = () => ({ scope: { ...fixture.scope }, descriptor: { summary: { title: 'Synthetic' } }, store: {
    getBlocksByFlavour: () => fixture.references.map(id => ({ model: { props: { sourceId: id, caption: 'Synthetic image' } } })),
    getTransformer: () => ({ docToSnapshot: () => fixture.snapshot,
      assetsManager: { getPathBlobIdMap: () => new Map(fixture.references.map(id => [id, id])), readFromBlob: async () => undefined },
      assets: new Map(fixture.references.map(id => [id, fixture.blob])), [Symbol.dispose]: () => undefined }) } });
  return { getActiveAccessScope: () => fixture.scope, getCanvasRuntime: async () => runtime(), getRecoveryRuntime: () => ({ runtime: runtime(), readLocalAsset: fixture.readAsset, captureCommentsForRecovery: () => fixture.comments }), suspendAccessScope: () => { fixture.scope = { ...fixture.scope, phase: 'paused' }; } };
});
vi.mock('./account/mutation-guard', () => ({ accessScopeCurrent: () => true, canExportRecoveryScope: (scope: AccessScope) => fixture.scope.phase === 'active' && fixture.scope.role !== 'viewer' && fixture.scope.generation === scope.generation }));
vi.mock('../auth/session', () => ({ getSessionState: () => ({ phase: 'authenticated', member: { accountId: fixture.accountId, expiresAt: fixture.expiresAt } }) }));
vi.mock('../boards/BoardLibrary', () => ({ validDescriptor: (value: unknown) => !!value }));
vi.mock('./mindmap-compatibility', () => ({ validateMindmapDocument: () => undefined }));
vi.mock('./presentation-export', () => ({}));
import { exportBoardFile, buildSnapshotArchive } from './export-board';
import { downloadRecoveryCopy, captureRecoverySnapshot } from './recovery-archive';
import * as recoveryArchive from './recovery-archive';
import { resetSaveStatus, getAccountSaveSnapshot, getRecoveryDownloadState, dispatchSaveEvent } from './save-status';

beforeEach(() => {
  resetSaveStatus('synthetic-save');
  fixture.scope = { accountId: 'member', boardId: 'board', generation: 1, role: 'owner', phase: 'active', canWrite: true };
  fixture.expiresAt = Date.now() + 60000; fixture.accountId = 'member'; fixture.references = [];
  fixture.snapshot = { type: 'page', meta: { id: 'board', title: 'Synthetic', createDate: 1, tags: [] }, blocks: { type: 'block', id: 'page', flavour: 'affine:page', props: {}, children: [] } };
  fixture.handed.mockClear(); fixture.readAsset.mockReset(); fixture.written = ''; fixture.comments = undefined;
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ descriptor: { summary: { id: 'board', accountId: 'member', title: 'Synthetic', role: 'owner' }, capabilities: ['write'] } }))));
  vi.stubGlobal('document', { createElement: () => ({ style: {}, click: fixture.handed, remove: () => undefined }), body: { append: () => undefined } });
});
afterEach(() => vi.unstubAllGlobals());

const recoveryParser = () => (recoveryArchive as unknown as { parseCommentRecovery(value: Uint8Array | undefined, snapshot: DocSnapshot): CommentRecoveryEnvelope | undefined }).parseCommentRecovery;
test('@07-08-02 archive decoder accepts legacy and rejects duplicate companions before exposing content', () => {
 const native = strToU8(JSON.stringify(fixture.snapshot));
 expect(recoveryArchive.decodeRecoveryArchive(zipSync({ 'board.snapshot.json': native }))).toMatchObject({ snapshot: fixture.snapshot, comments: undefined });
 const duplicate = zipSync({ 'board.snapshot.json': native, 'comments.json': strToU8('{}'), 'commentx.json': strToU8('{}') });
 const from = strToU8('commentx.json'); const to = strToU8('comments.json'); let replacements = 0;
 for (let i = 0; i <= duplicate.length - from.length; i++) if (from.every((byte, offset) => duplicate[i + offset] === byte)) { duplicate.set(to, i); replacements++; }
 expect(replacements).toBe(2); expect(() => recoveryArchive.decodeRecoveryArchive(duplicate)).toThrow(/Duplicate/);
 expect(() => recoveryArchive.decodeRecoveryArchive(zipSync({ 'board.snapshot.json': native, 'nested/comments.json': strToU8('{}') }))).toThrow(/single root/);
 expect(() => recoveryArchive.decodeRecoveryArchive(zipSync({ 'board.snapshot.json': native, 'comments.json': strToU8('{') }))).toThrow();
});
test('@07-08-02 primitive block connector group and topic identities stay distinct across origins and hidden anchors', () => {
 const snapshot = structuredClone(fixture.snapshot);
 const elements = { shape: { type: 'shape', id: 'shape', text: 'shape' }, brush: { type: 'brush' }, topic: { type: 'shape' }, connector: { type: 'connector', source: { id: 'shape' }, target: { id: 'topic' } }, group: { type: 'group', children: { json: { shape: true } } }, mindmap: { type: 'mindmap', children: { json: { shape: { parent: null }, topic: { parent: 'shape' } } } } };
 snapshot.blocks.children.push({ type: 'block', id: 'surface', flavour: 'affine:surface', props: { elements }, children: [] }, { type: 'block', id: 'image', flavour: 'affine:image', props: { sourceId: 'original-bytes' }, children: [] });
 const comments: CommentRecoveryEnvelope = { schemaVersion: 1, source: { accountId: 'origin', boardId: 'board', docId: 'doc' }, capturedRevision: 4, coverage: 'partial', threads: ['group', 'topic', 'image', 'removed'].map(entityId => ({ id: `thread-${entityId}`, entityId, anchorState: entityId === 'removed' ? 'hidden' : 'live', version: 1, resolved: false, messages: [] })), anchorMap: { group: 'group', topic: 'topic', image: 'image', removed: 'removed' }, privateDrafts: [], privateSubmissions: [] };
 const prepare = (origin: string) => { const surface = new Map<string, string>(); let sequence = 0; const native = recoveryArchive.regenerateSurfaceIdentities(snapshot, surface, () => `${origin}-surface-${sequence++}`); const blocks = new Map(['page', 'surface', 'image'].map(id => [id, `${origin}-${id}`])); const map = recoveryArchive.mergeRecoveryIdentityMaps(snapshot, comments, surface, blocks, origin); return { native, surface, blocks, map, comments: recoveryArchive.remapRecoveryComments(comments, map) }; };
 const first = prepare('first'); expect(prepare('first')).toEqual(first); const second = prepare('second'); expect(Object.values(first.map).some(id => Object.values(second.map).includes(id))).toBe(false);
 const remapped = first.native.blocks.children[0]!.props.elements as typeof elements;
 expect(remapped[first.map.connector! as keyof typeof elements]).toMatchObject({ source: { id: first.map.shape }, target: { id: first.map.topic } });
 expect(remapped[first.map.group! as keyof typeof elements]).toMatchObject({ children: { json: { [first.map.shape!]: true } } });
 expect(remapped[first.map.mindmap! as keyof typeof elements]).toMatchObject({ children: { json: { [first.map.topic!]: { parent: first.map.shape } } } });
 expect(first.comments.threads.map(row => row.entityId)).toEqual(['group', 'topic', 'image', 'removed'].map(id => first.map[id])); expect(first.comments.threads[3]!.anchorState).toBe('hidden');
 expect(first.native.blocks.children[1]!.props.sourceId).toBe('original-bytes'); expect(snapshot.blocks.children[0]!.props.elements).toEqual(elements); expect(comments.threads[0]!.entityId).toBe('group');
 expect(() => recoveryArchive.mergeRecoveryIdentityMaps(snapshot, comments, first.surface, new Map(), 'first')).toThrow(/incomplete/);
 expect(() => recoveryArchive.mergeRecoveryIdentityMaps(snapshot, comments, first.surface, new Map([...first.blocks, ['shape', 'duplicate']]), 'first')).toThrow(/collid/);
 expect(() => recoveryArchive.remapRecoveryComments(comments, {})).toThrow(/missing/);
 const duplicate = structuredClone(snapshot); duplicate.blocks.children[1]!.id = 'shape'; expect(() => recoveryArchive.recoveryNativeIds(duplicate)).toThrow(/collid/);
});
test('@07-08-02 parses bounded attributed companion and rejects unsupported malformed dangling and oversized records', () => {
 const parse = recoveryParser(); expect(typeof parse).toBe('function');
 const scope = { accountId: 'origin', boardId: 'board', docId: 'doc', entityId: 'page', generation: 1 };
 const envelope: CommentRecoveryEnvelope = { schemaVersion: 1, source: { accountId: scope.accountId, boardId: scope.boardId, docId: scope.docId }, capturedRevision: 1, coverage: 'partial', threads: [{ id: 'thread', entityId: 'page', anchorState: 'live', version: 1, resolved: false, messages: [{ id: 'message', threadId: 'thread', sequence: 1, version: 1, body: 'Exact 日本語\n🧭', author: null, trustedAuthorId: null, deleted: false, createdAt: 1 }] }], anchorMap: { page: 'page' }, privateDrafts: [{ scope, tabId: 'tab', version: 1, text: 'Private text', saved: false }], privateSubmissions: [] };
 const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));
 expect(parse(undefined, fixture.snapshot)).toBeUndefined(); expect(parse(bytes(envelope), fixture.snapshot)).toEqual(envelope);
 for (const mutate of [
  (value: CommentRecoveryEnvelope) => { (value as { schemaVersion: number }).schemaVersion = 2; },
  (value: CommentRecoveryEnvelope) => { value.threads[0]!.entityId = 'dangling'; value.anchorMap = { dangling: 'dangling' }; },
  (value: CommentRecoveryEnvelope) => { value.anchorMap = {}; },
  (value: CommentRecoveryEnvelope) => { value.threads.push(structuredClone(value.threads[0]!)); },
  (value: CommentRecoveryEnvelope) => { value.threads[0]!.messages[0]!.body = '🧭'.repeat(4097); },
  (value: CommentRecoveryEnvelope) => { value.threads[0]!.messages[0]!.author = { name: 1 } as unknown as { name: string }; },
  (value: CommentRecoveryEnvelope) => { value.privateDrafts[0]!.scope.accountId = 'other'; },
 ]) { const copy = structuredClone(envelope); mutate(copy); expect(() => parse(bytes(copy), fixture.snapshot)).toThrow(); }
 expect(() => parse(new Uint8Array(8 * 1024 * 1024 + 1), fixture.snapshot)).toThrow();
 const exact = structuredClone(envelope); exact.threads[0]!.messages[0]!.body = '🧭'.repeat(4096); expect(parse(bytes(exact), fixture.snapshot)!.threads[0]!.messages[0]!.body).toBe(exact.threads[0]!.messages[0]!.body);
 const hidden = structuredClone(envelope); hidden.threads[0]!.anchorState = 'hidden'; hidden.threads[0]!.entityId = 'removed'; hidden.anchorMap.removed = 'removed'; expect(parse(bytes(hidden), fixture.snapshot)!.threads[0]!.entityId).toBe('removed');
 const many = structuredClone(envelope); many.threads[0]!.messages = Array.from({ length: 10000 }, (_, index) => ({ ...envelope.threads[0]!.messages[0]!, id: `message-${index}`, sequence: index + 1 })); expect(parse(bytes(many), fixture.snapshot)!.threads[0]!.messages).toHaveLength(10000); many.threads[0]!.messages.push({ ...many.threads[0]!.messages[0]!, id: 'over-limit', sequence: 10001 }); expect(() => parse(bytes(many), fixture.snapshot)).toThrow();
});

test('@07-08-01 freezes attributed comments and private source intent with native snapshot before awaits', () => {
  fixture.comments = { schemaVersion: 1, source: { accountId: 'member', boardId: 'board', docId: 'doc' }, capturedRevision: 7, coverage: 'partial', threads: [{ id: 'thread', entityId: 'entity', anchorState: 'hidden', version: 2, resolved: false, messages: [{ id: 'message', threadId: 'thread', sequence: 1, version: 1, body: 'Exact 日本語\n 🧭', author: { name: 'Historical author' }, trustedAuthorId: null, deleted: false, createdAt: 1 }] }], anchorMap: { entity: 'entity' }, privateDrafts: [{ text: 'Unsent', version: 2, tabId: 'tab', saved: true, scope: { accountId: 'member', boardId: 'board', docId: 'doc', entityId: 'entity', generation: 1 } }], privateSubmissions: [] };
  const result = captureRecoverySnapshot().captured as ReturnType<typeof captureRecoverySnapshot>['captured'] & { comments?: CommentRecoveryEnvelope };
  expect(result.comments).toEqual(fixture.comments);
  fixture.comments.threads[0]!.messages![0]!.body = 'Later reply'; fixture.comments.privateDrafts[0]!.text = 'Later draft';
  expect(result.comments!.threads[0]!.messages![0]!.body).toBe('Exact 日本語\n 🧭'); expect(result.comments!.privateDrafts[0]!.text).toBe('Unsent'); expect(Object.isFrozen(result.comments!.threads)).toBe(true);
  fixture.comments.threads[0]!.messages[0]!.author = null;
  expect(captureRecoverySnapshot().captured.comments!.threads[0]!.messages[0]!.author).toBeNull();
});

test('@07-08-01 recovery ZIP round trips exact companion bytes while ordinary archives omit it', async () => {
 const comments: CommentRecoveryEnvelope = { schemaVersion: 1, source: { accountId: 'member', boardId: 'board', docId: 'doc' }, capturedRevision: 0, coverage: 'unavailable', threads: [], anchorMap: {}, privateDrafts: [], privateSubmissions: [] };
 const build = buildSnapshotArchive as typeof buildSnapshotArchive & ((snapshot: DocSnapshot, assets: Map<string, Blob>, references: [], recovery: { comments: CommentRecoveryEnvelope }) => Promise<Blob>);
 const recovery = unzipSync(new Uint8Array(await (await build(fixture.snapshot, new Map(), [], { comments })).arrayBuffer()));
 expect(new TextDecoder().decode(recovery['comments.json'])).toBe(JSON.stringify(comments));
 const ordinary = unzipSync(new Uint8Array(await (await buildSnapshotArchive(fixture.snapshot, new Map(), [])).arrayBuffer())); expect(ordinary['comments.json']).toBeUndefined();
});

test('@07-08-01 controller captures partial pages unsaved drafts and immutable unknown operations across selection', async () => {
 const scope: CommentScope = { accountId: 'capture-account', boardId: 'capture-board', docId: 'capture-doc', entityId: 'primitive', generation: 8 };
 const source = { accountId: scope.accountId, boardId: scope.boardId, docId: scope.docId }; let authorized = true; let quota = false;
 const drafts = new Map<string, CommentDraft>(); const submissions: CommentOperation[] = [];
 const storage = { writeDraft: vi.fn(async (s: CommentScope, draft: CommentDraft) => { if (quota) throw new Error('quota'); drafts.set(s.entityId, structuredClone(draft)); }), readDraft: vi.fn(async () => undefined), readDrafts: vi.fn(async (s: CommentScope) => drafts.has(s.entityId) ? [drafts.get(s.entityId)!] : []), writeSubmission: vi.fn(async (operation: CommentOperation) => { submissions.push(structuredClone(operation)); }), readSubmissions: vi.fn(async (s: CommentScope) => submissions.filter(row => row.scope.entityId === s.entityId)), reconcileSubmission: vi.fn(async () => {}) };
 const history = vi.fn(async (s: CommentScope) => ({ thread: { id: `thread-${s.entityId}`, version: 1, resolved: false }, revision: 9, messages: [{ id: `message-${s.entityId}`, threadId: `thread-${s.entityId}`, version: 1, sequence: 1, body: 'Exact 日本語\n🧭', author: { name: 'Historical' }, trustedAuthorId: null, deleted: false, createdAt: 100 }], nextCursor: 'unavailable-next-page' }));
 const controller = new CommentController({ storage, transport: { history, submit: async () => ({ status: 'unknown' }), check: async () => ({ status: 'unknown' }) }, authority: () => authorized, connected: () => true, epoch: () => 'source-epoch', transportTabId: () => 'transport-tab', tabId: 'private-tab' });
 try {
  expect(captureCommentsForRecovery(source, 8).coverage).toBe('unavailable');
  await controller.selectEntity(scope); await controller.setDraft('Submitted original'); await controller.send(); const original = structuredClone(submissions[0]!);
  quota = true; await controller.setDraft('Memory-only newer draft'); await controller.selectEntity({ ...scope, entityId: 'hidden-container' });
  const captured = controller.captureForRecovery(source, 8)!;
  expect(captured.coverage).toBe('partial'); expect(captured.capturedRevision).toBe(9); expect(captured.threads).toHaveLength(2); expect(captured.privateSubmissions).toEqual([original]);
  expect(captured.privateDrafts).toEqual([expect.objectContaining({ scope, text: 'Memory-only newer draft', saved: false })]);
  await controller.setDraft('Later text'); expect(captured.privateDrafts).toHaveLength(1);
  expect(controller.captureForRecovery({ ...source, accountId: 'other' }, 8)).toBeUndefined();
  authorized = false; expect(controller.captureForRecovery(source, 8)).toBeUndefined(); expect(captureCommentsForRecovery(source, 8).threads).toEqual([]);
 } finally { controller.dispose(); }
});

test('@07-08-01 comment-only capture classifies removed anchors and account change prevents handoff', async () => {
 fixture.comments = { schemaVersion: 1, source: { accountId: 'member', boardId: 'board', docId: 'doc' }, capturedRevision: 2, coverage: 'partial', threads: [{ id: 'retained', entityId: 'deleted-container', anchorState: 'live', version: 1, resolved: false, messages: [] }], anchorMap: { 'deleted-container': 'deleted-container' }, privateDrafts: [], privateSubmissions: [] };
 const capture = captureRecoverySnapshot(); expect(capture.captured.comments!.threads[0]!.anchorState).toBe('hidden'); expect(fixture.comments.threads[0]!.anchorState).toBe('live');
 vi.stubGlobal('fetch', vi.fn(async () => { fixture.accountId = 'another'; return new Response('', { status: 503 }); }));
 await expect(downloadRecoveryCopy()).rejects.toThrow(/access/); expect(fixture.handed).not.toHaveBeenCalled(); expect(capture.captured.comments!.capturedRevision).toBe(2);
});

test('corrupt required image bytes prevent editable archive handoff', async () => {
  fixture.references = ['A'.repeat(43) + '='];
  await expect(exportBoardFile()).rejects.toThrow(/image/i);
  expect(fixture.handed).not.toHaveBeenCalled();
});

test('zero-image paused snapshot downloads with unexpired local authority during outage', async () => {
  fixture.scope = { ...fixture.scope, canWrite: false, recoveryState: 'storage-paused' };
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline'); }));
  await downloadRecoveryCopy(); expect(fixture.handed).toHaveBeenCalledOnce(); expect(JSON.parse(fixture.written)).toEqual(fixture.snapshot);
});
test.each(['expired', 'account', 'viewer', 'disposed'] as const)('%s scope prevents any recovery handoff', async reason => {
  if (reason === 'expired') fixture.expiresAt = 0;
  if (reason === 'account') fixture.accountId = 'other';
  if (reason === 'viewer') fixture.scope = { ...fixture.scope, role: 'viewer' };
  if (reason === 'disposed') fixture.scope = { ...fixture.scope, phase: 'disposed' };
  await expect(downloadRecoveryCopy()).rejects.toThrow(/access/); expect(fixture.handed).not.toHaveBeenCalled();
});
test('capture ignores subsequent native edits', () => {
  const { captured } = captureRecoverySnapshot(); fixture.snapshot.blocks.props.text = 'Later edit';
  expect(captured.snapshot.blocks.props.text).toBeUndefined();
});
test('missing required bytes fail with the human image label and zero handoff', async () => {
  fixture.references = ['A'.repeat(43) + '=']; fixture.readAsset.mockResolvedValue(null);
  vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
  await expect(downloadRecoveryCopy()).rejects.toThrow('Synthetic image'); expect(fixture.handed).not.toHaveBeenCalled();
});
test('account change during a delayed asset read prevents handoff', async () => {
  fixture.references = ['A'.repeat(43) + '=']; fixture.readAsset.mockImplementation(async () => { fixture.accountId = 'other'; return fixture.blob; });
  await expect(downloadRecoveryCopy()).rejects.toThrow(/access/); expect(fixture.handed).not.toHaveBeenCalled();
});
test('explicit permission denial invalidates local recovery authority', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 403 })));
  await expect(downloadRecoveryCopy()).rejects.toThrow(/access changed/); expect(fixture.handed).not.toHaveBeenCalled(); expect(fixture.scope.phase).toBe('paused');
});
test('builder rejects an image omitted from the captured asset manifest', async () => {
  fixture.snapshot.blocks.children.push({ type: 'block', id: 'image', flavour: 'affine:image', props: { sourceId: 'A'.repeat(43) + '=' }, children: [] });
  await expect(buildSnapshotArchive(fixture.snapshot, new Map(), [])).rejects.toThrow(/image/);
});
test('verified image and its original adjustment pixels are complete native archive inputs', async () => {
  const blob = new Blob(['synthetic image bytes'], { type: 'image/png' });
  const id = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())))).replace(/\+/g, '-').replace(/\//g, '_');
  fixture.snapshot.blocks.children.push(...['affine:image', 'djai:image-visual-edit'].map((flavour, i) => ({ type: 'block' as const, id: `image-${i}`, flavour, props: { sourceId: id }, children: [] })));
  const result = await buildSnapshotArchive(fixture.snapshot, new Map([[id, blob]]), [{ id, label: 'Image 1' }]);
  expect(result.size).toBeGreaterThan(0); expect(JSON.parse(fixture.written)).toEqual(fixture.snapshot);
});
test('duplicate activation shares one snapshot and one recovery handoff', async () => {
  await Promise.all([downloadRecoveryCopy(), downloadRecoveryCopy()]);
  expect(fixture.handed).toHaveBeenCalledTimes(1);
});
test('preparation failure stays retryable and neither failure nor handoff acknowledges pending saving', async () => {
  dispatchSaveEvent({ type: 'coverage', scope: 'synthetic-save', documents: { root: { revision: 1, acknowledged: true }, content: { revision: 2, acknowledged: false } }, images: [], at: 1 });
  const before = getAccountSaveSnapshot();
  fixture.references = ['A'.repeat(43) + '=']; fixture.readAsset.mockResolvedValue(null);
  vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
  await expect(downloadRecoveryCopy()).rejects.toThrow(/image bytes/);
  expect(getRecoveryDownloadState()).toMatchObject({ phase: 'error', message: expect.stringContaining('Synthetic image') });
  expect(getAccountSaveSnapshot()).toBe(before);
  fixture.references = []; await downloadRecoveryCopy();
  expect(getRecoveryDownloadState()).toMatchObject({ phase: 'ready', label: "Recovery copy ready. Check your browser's downloads." });
  expect(getAccountSaveSnapshot()).toBe(before); expect(fixture.handed).toHaveBeenCalledOnce();
});
test('preparation captures synchronously while progress survives a delayed read and later edits', async () => {
  let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve; });
  vi.stubGlobal('fetch', vi.fn(async () => { await gate; return new Response('', { status: 503 }); }));
  const first = downloadRecoveryCopy(); const duplicate = downloadRecoveryCopy(); expect(duplicate).toBe(first);
  expect(getRecoveryDownloadState().phase).toBe('preparing'); fixture.snapshot.blocks.props.text = 'Later'; release(); await first;
  expect(JSON.parse(fixture.written).blocks.props.text).toBeUndefined(); expect(getRecoveryDownloadState().phase).toBe('ready');
});
test.each(['account', 'expiry'] as const)('a delayed asset read rechecks %s authority before handoff', async reason => {
  let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve; });
  fixture.references = ['A'.repeat(43) + '='];
  fixture.readAsset.mockImplementation(async () => { await gate; return fixture.blob; });
  const pending = downloadRecoveryCopy(); const rejected = expect(pending).rejects.toThrow(/access/);
  await vi.waitFor(() => expect(fixture.readAsset).toHaveBeenCalledOnce());
  if (reason === 'account') fixture.accountId = 'other'; else fixture.expiresAt = 0;
  release(); await rejected; expect(fixture.handed).not.toHaveBeenCalled();
});

test('board copies regenerate diagram owners alongside native endpoint IDs', () => {
 const source = { blocks: { flavour: 'affine:surface', props: { elements: {
   lane: { id: 'lane', type: 'shape', daliDiagramRole: 'lane' },
   card: { id: 'card', type: 'shape', daliDiagramRole: 'activity', daliDiagramOwner: 'lane' },
 } } } };
 const ids = new Map<string, string>();
 const copy = recoveryArchive.regenerateSurfaceIdentities(source, ids);
 expect(Reflect.get(copy.blocks.props.elements, ids.get('card')!).daliDiagramOwner).toBe(ids.get('lane'));
 expect(source.blocks.props.elements.card.daliDiagramOwner).toBe('lane');
});
