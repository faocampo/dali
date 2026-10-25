import { beforeEach, afterEach, expect, test, vi } from 'vitest';
import type { DocSnapshot } from '@blocksuite/store';
import type { AccessScope } from './runtime';
import type { CommentRecoveryEnvelope } from './comments/types';
import { unzipSync } from 'fflate';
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

test('@07-08-01 freezes attributed comments and private source intent with native snapshot before awaits', () => {
  fixture.comments = { schemaVersion: 1, source: { accountId: 'member', boardId: 'board', docId: 'doc' }, capturedRevision: 7, coverage: 'partial', threads: [{ id: 'thread', entityId: 'entity', version: 2, resolved: false, messages: [{ id: 'message', threadId: 'thread', sequence: 1, version: 1, body: 'Exact 日本語\n 🧭', author: { name: 'Historical author' }, trustedAuthorId: null, deleted: false, createdAt: 1 }] }], anchorMap: { entity: 'entity' }, privateDrafts: [{ text: 'Unsent', version: 2, tabId: 'tab' }], privateSubmissions: [] };
  const result = captureRecoverySnapshot().captured as ReturnType<typeof captureRecoverySnapshot>['captured'] & { comments?: CommentRecoveryEnvelope };
  expect(result.comments).toEqual(fixture.comments);
  fixture.comments.threads[0]!.messages![0]!.body = 'Later reply'; fixture.comments.privateDrafts[0]!.text = 'Later draft';
  expect(result.comments!.threads[0]!.messages![0]!.body).toBe('Exact 日本語\n 🧭'); expect(result.comments!.privateDrafts[0]!.text).toBe('Unsent'); expect(Object.isFrozen(result.comments!.threads)).toBe(true);
});

test('@07-08-01 recovery ZIP round trips exact companion bytes while ordinary archives omit it', async () => {
 const comments: CommentRecoveryEnvelope = { schemaVersion: 1, source: { accountId: 'member', boardId: 'board', docId: 'doc' }, capturedRevision: 0, coverage: 'unavailable', threads: [], anchorMap: {}, privateDrafts: [], privateSubmissions: [] };
 const build = buildSnapshotArchive as typeof buildSnapshotArchive & ((snapshot: DocSnapshot, assets: Map<string, Blob>, references: [], recovery: { comments: CommentRecoveryEnvelope }) => Promise<Blob>);
 const recovery = unzipSync(new Uint8Array(await (await build(fixture.snapshot, new Map(), [], { comments })).arrayBuffer()));
 expect(new TextDecoder().decode(recovery['comments.json'])).toBe(JSON.stringify(comments));
 const ordinary = unzipSync(new Uint8Array(await (await buildSnapshotArchive(fixture.snapshot, new Map(), [])).arrayBuffer())); expect(ordinary['comments.json']).toBeUndefined();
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
