import { replaceIdMiddleware } from '@blocksuite/affine/shared/adapters';
import { Transformer, type Store } from '@blocksuite/affine/store';
import { getLegacyCanvasRuntime, initializeBlankBoard } from '../canvas/legacy-runtime';
import { validateMindmapDocument } from '../canvas/mindmap-compatibility';
import { forgetPersistedDoc, updateWorkspaceDocMeta } from '../canvas/workspace';
import { requestBoardOpen, setActiveBoardId } from './preferences';
import {
  reconcileBoardCatalog,
  removeBoardCatalogEntry,
  setBoardCatalogEntry,
  updateBoardCatalogEntry,
} from './catalog';
import {
  applyBoardTemplate,
  boardTemplate,
  templatePreviewKinds,
  type TemplateId,
} from './templates';
import { validDescriptor, type BoardDescriptor } from './BoardLibrary';
import * as Y from 'yjs';
import { createAccountWorkspace, createStagingWorkspace } from '../canvas/account/board-workspace';
import { getRecoveryDecision, getRecoveryRuntime, renameActiveBoard, synchronizeActiveBoard, type RecoveryDecision } from '../canvas/runtime';
import { authenticatedRecoveryEpoch, RecoveryEpochError, SourceAccessError, validRecoveryEpoch } from '../canvas/account/doc-source';
import { captureRecoverySnapshot, regenerateSurfaceIdentities, readAuthorizedRecoveryAssets, parseCommentRecovery, recoveryNativeIds, mergeRecoveryIdentityMaps, remapRecoveryComments, recoveryIntentDigest } from '../canvas/recovery-archive';
import { recoveryForkStore, type RecoveryForkIntent } from '../canvas/account/outbox';
import { replaceBoardIdentities } from '../canvas/account/import-identities';
import { commentDigest } from '../canvas/comments/types';
import { CommentStorage } from '../canvas/comments/storage';

export function validateBoardTitle(draft: string, acknowledged: string): string {
  const title = draft.trim() || acknowledged;
  if ([...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(title)].length > 200) throw new Error('Use a board name of 200 characters or fewer.');
  return title;
}
/** Open-board renames participate in durable recovery; library actions remain online. */
export const renameOpenAccountBoard = renameActiveBoard;
export class BoardActionError extends Error {
  constructor(message: string, readonly uncertain = false) { super(message); }
}
const encodeBytes = (bytes: Uint8Array) => { let value = ''; for (const byte of bytes) value += String.fromCharCode(byte); return btoa(value); };
const decodeBytes = (value: string) => Uint8Array.from(atob(value), char => char.charCodeAt(0));

export { regenerateSurfaceIdentities } from "../canvas/recovery-archive";

async function recoveryRequest(decision: RecoveryDecision, path: string, init: RequestInit = {}) {
  decision.assertCurrent(); const { scope } = decision.candidate;
  let response: Response;
  try { response = await fetch(path, { ...init, credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(10000), headers: {
    'X-Dali-Account': scope.accountId, 'X-Dali-Request': '1', 'X-Dali-Recovery-Epoch': scope.recoveryEpoch!, 'Content-Type': 'application/json', ...init.headers,
  } }); } catch { throw new BoardActionError('The recovery operation could not be confirmed. Keep this tab open and retry.', true); }
  decision.assertCurrent();
  if (!response.ok) {
    const error = await response.json().catch(() => ({})) as { code?: string };
    if (error.code === 'RECOVERY_EPOCH_MISMATCH' || error.code === 'RECOVERY_EPOCH_REQUIRED') throw new RecoveryEpochError(error.code);
    if ([401, 403, 404].includes(response.status) || error.code === 'ACCOUNT_CHANGED') throw new SourceAccessError(response.status);
    throw new BoardActionError('The private copy could not be confirmed. Keep your local version and retry.', response.status >= 500);
  }
  if (init.method && init.method !== 'GET' && response.headers.get('X-Dali-Recovery-Epoch') !== scope.recoveryEpoch) throw new RecoveryEpochError('RECOVERY_EPOCH_MISMATCH');
  return response.json().catch(() => { throw new BoardActionError('The recovery response was incomplete. Retry to check its receipt.', true); });
}
function assertForkDestination(value: BoardDescriptor, accountId: string, epoch: string, id?: string) {
  if (!validDescriptor(value, accountId) || value.recoveryEpoch !== epoch || value.summary.role !== 'owner' || value.summary.access !== 'private' ||
      !value.capabilities.includes('write') || id !== undefined && value.summary.id !== id) throw new Error('The private copy response could not be verified.');
}
let recoveryCopyFlight: Promise<BoardDescriptor> | undefined;
/** Freeze and persist the selected local version before submitting any stage.
 * Neither a retry nor a later source edit recaptures or replaces its payload. */
export function createPrivateRecoveryCopy(): Promise<BoardDescriptor> {
  if (recoveryCopyFlight) return recoveryCopyFlight;
  const capture = captureRecoverySnapshot();
  const promise = (async () => {
    const decision = await getRecoveryDecision(); const { candidate } = decision;
    const store = recoveryForkStore(candidate.scope, candidate.tab);
    try {
      let intent = await store.read(); decision.assertCurrent();
      if (intent && (JSON.stringify(intent.candidateIds) !== JSON.stringify(candidate.ids) || intent.titleOperationId !== candidate.titleOperationId)) throw new Error('The local version changed. Keep this tab open and review it again.');
      if (!intent) {
        const blobs = await readAuthorizedRecoveryAssets(capture, decision.authorize); decision.assertCurrent();
        const snapshot = capture.captured.snapshot;
        recoveryNativeIds(snapshot);
        const commentEnvelope = capture.captured.comments ? parseCommentRecovery(new TextEncoder().encode(JSON.stringify(capture.captured.comments)), snapshot) : undefined;
        for (const operation of commentEnvelope?.privateSubmissions ?? []) if (await commentDigest(operation) !== operation.digest) throw new Error('A private comment submission has an invalid source digest.');
        const assets: RecoveryForkIntent['assets'] = {};
        for (const [key, blob] of blobs) assets[key] = { mime: blob.type, data: new Uint8Array(await blob.arrayBuffer()) };
        decision.assertCurrent();
        const snapshotDigest = await recoveryIntentDigest({ snapshot, commentEnvelope, assets: Object.entries(assets).map(([id, asset]) => [id, asset.mime]), candidateIds: candidate.ids, titleOperationId: candidate.titleOperationId });
        intent = await store.write({ operationId: crypto.randomUUID(), title: capture.captured.title, snapshotDigest,
          snapshot, assets, ...(commentEnvelope ? { commentEnvelope } : {}), candidateIds: [...candidate.ids], titleOperationId: candidate.titleOperationId });
      }
      recoveryNativeIds(intent.snapshot);
      if (intent.commentEnvelope) {
        parseCommentRecovery(new TextEncoder().encode(JSON.stringify(intent.commentEnvelope)), intent.snapshot);
        for (const submission of intent.commentEnvelope.privateSubmissions) if (await commentDigest(submission) !== submission.digest) throw new Error('A private comment submission has an invalid source digest.');
      }
      const operation = '/api/imports/' + encodeURIComponent(intent.operationId);
      const retainPrivate = async (destination: BoardDescriptor) => {
        if (intent!.prepared?.commentEnvelope) await new CommentStorage().retainRecovery({ accountId: candidate.scope.accountId, boardId: destination.summary.id, docId: destination.contentDocId, operationId: intent!.operationId, envelope: intent!.prepared.commentEnvelope, provenance: 'local' });
        decision.assertCurrent();
      };
      const check = () => recoveryRequest(decision, '/api/operations/' + encodeURIComponent(intent!.operationId)) as Promise<{ status: string; result?: BoardDescriptor }>;
      const previous = await check();
      if (previous.status === 'completed') {
        assertForkDestination(previous.result!, candidate.scope.accountId, candidate.scope.recoveryEpoch!, intent.prepared?.descriptor.summary.id);
        await retainPrivate(previous.result!); await decision.complete(); return previous.result!;
      }
      await decision.authorize();
      const manifest = Object.keys(intent.assets).sort();
      const staged = await recoveryRequest(decision, `/api/boards/${encodeURIComponent(candidate.scope.boardId)}/recovery-forks`, { method: 'POST',
        body: JSON.stringify({ operationId: intent.operationId, title: intent.title, snapshotDigest: intent.snapshotDigest, manifest }) }) as { status: string; result: BoardDescriptor };
      assertForkDestination(staged.result, candidate.scope.accountId, candidate.scope.recoveryEpoch!, intent.prepared?.descriptor.summary.id);
      if (staged.status === 'completed') { await retainPrivate(staged.result); await decision.complete(); return staged.result; }
      if (staged.status !== 'staging') throw new Error('The private copy could not be prepared.');
      if (!intent.prepared) {
        const runtime = getRecoveryRuntime().runtime;
        const workspace = createStagingWorkspace({ descriptor: staged.result, accountId: candidate.scope.accountId, generation: candidate.scope.generation, isCurrent: () => { decision.assertCurrent(); return true; } });
        let transformer: Transformer | undefined;
        try {
          for (const [key, asset] of Object.entries(intent.assets)) await workspace.blobSync.set(key, new Blob([new Uint8Array(asset.data)], { type: asset.mime }));
          const surface = new Map<string, string>(); const blocks = new Map<string, string>(); let surfaceIndex = 0; let blockIndex = 0;
          transformer = new Transformer({ schema: runtime.store.schema, blobCRUD: workspace.blobSync,
            docCRUD: { create: id => workspace.createDoc(id).getStore(), get: id => workspace.getDoc(id)?.getStore() ?? null, delete: id => workspace.removeDoc(id) },
            middlewares: [replaceBoardIdentities(() => blockIndex++ === 0 ? staged.result.contentDocId : `${intent!.operationId}-block-${blockIndex}`, blocks)] });
          const copied = await transformer.snapshotToDoc(regenerateSurfaceIdentities(intent.snapshot, surface, () => `${intent!.operationId}-surface-${surfaceIndex++}`));
          if (!copied) throw new Error('The local version could not be copied.');
          validateMindmapDocument(copied); copied.resetHistory(); decision.assertCurrent();
          const anchorMap = mergeRecoveryIdentityMaps(intent.snapshot, intent.commentEnvelope, surface, blocks, intent.operationId);
          const commentEnvelope = intent.commentEnvelope ? remapRecoveryComments(intent.commentEnvelope, anchorMap) : undefined;
          const prepared = { descriptor: staged.result, manifest, anchorMap, ...(commentEnvelope ? { commentEnvelope } : {}),
            root: encodeBytes(Y.encodeStateAsUpdate(workspace.doc)), content: encodeBytes(Y.encodeStateAsUpdate(copied.spaceDoc)) };
          intent = await store.write({ ...intent, prepared: { ...prepared, digest: await recoveryIntentDigest(prepared) } });
        } finally { transformer?.[Symbol.dispose](); workspace.dispose(); }
      }
      const prepared = intent.prepared!;
      await retainPrivate(prepared.descriptor);
      const upload = { root: prepared.root, content: prepared.content, manifest, ...(prepared.commentEnvelope ? { commentEnvelope: { ...prepared.commentEnvelope, privateDrafts: [], privateSubmissions: [] }, anchorMap: prepared.anchorMap } : {}) };
      await recoveryRequest(decision, operation + '/document', { method: 'PUT', body: JSON.stringify({ ...upload, ...(prepared.commentEnvelope ? { commentDigest: await recoveryIntentDigest(upload) } : {}) }) });
      for (const [key, asset] of Object.entries(intent.assets)) await recoveryRequest(decision, operation + '/blobs/' + encodeURIComponent(key), {
        method: 'PUT', headers: { 'Content-Type': asset.mime }, body: new Blob([new Uint8Array(asset.data)], { type: asset.mime }),
      });
      let completed: BoardDescriptor;
      try { completed = await recoveryRequest(decision, operation + '/commit', { method: 'POST', body: '{}' }) as BoardDescriptor; }
      catch (error) {
        if (!(error instanceof BoardActionError && error.uncertain)) throw error;
        const known = await check(); if (known.status !== 'completed') throw error; completed = known.result!;
      }
      assertForkDestination(completed, candidate.scope.accountId, candidate.scope.recoveryEpoch!, intent.prepared!.descriptor.summary.id);
      await retainPrivate(completed); await decision.complete(); return completed;
    } catch (error) { await decision.accessFailed(error); throw error; }
  })();
  recoveryCopyFlight = promise;
  void promise.finally(() => { if (recoveryCopyFlight === promise) recoveryCopyFlight = undefined; }).catch(() => {});
  return promise;
}

/** One user intent keeps one ID across transport failures and reconciliation. */
export class AccountBoardAction {
  readonly operationId = crypto.randomUUID();
  private payload?: { title?: string; revision: number; operationId: string };
  private assertActive?: () => void;
  private epoch?: string;
  private destinationId?: string;
  constructor(readonly accountId: string, readonly boardId: string, readonly kind: 'rename' | 'delete' | 'duplicate') {}
  private async request(path: string, init: RequestInit = {}) {
    this.assertActive?.();
    let response: Response;
    const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 10000);
    try { response = await fetch(path, { ...init, signal: controller.signal, cache: 'no-store', headers: { 'X-Dali-Account': this.accountId, 'X-Dali-Request': '1', 'Content-Type': 'application/json', ...(this.epoch ? { 'X-Dali-Recovery-Epoch': this.epoch } : {}), ...init.headers } }); }
    catch { throw new BoardActionError("We couldn't confirm this change. Check again before retrying.", true); }
    finally { clearTimeout(timer); }
    this.assertActive?.();
    if (!response.ok) {
      const error = await response.json().catch(() => ({})) as { code?: string };
      if (error.code === 'RECOVERY_EPOCH_REQUIRED' || error.code === 'RECOVERY_EPOCH_MISMATCH') throw new RecoveryEpochError(error.code);
      throw new BoardActionError(error.code === 'TITLE_TOO_LONG' ? 'Use a board name of 200 characters or fewer.' : ['SOURCE_CHANGED', 'BOARD_CHANGED'].includes(error.code ?? '') ? 'This board changed. Try again with a fresh copy.' : response.status >= 500 ? "We couldn't confirm this change. Check again before retrying." : 'This change could not be saved. Refresh board access and try again.', response.status >= 500);
    }
    if (init.method && init.method !== 'GET' && this.epoch && response.headers.get('X-Dali-Recovery-Epoch') !== this.epoch) throw new RecoveryEpochError('RECOVERY_EPOCH_MISMATCH');
    return response;
  }
  private async readResult<T>(response: Response, validate: (value: T) => boolean): Promise<T> {
    try {
      const value = await response.json() as T;
      if (!validate(value)) throw new Error('Invalid action response');
      return value;
    } catch { throw new BoardActionError("We couldn't confirm this change. Check again before retrying.", true); }
  }
  private validResult = (value: BoardDescriptor & { deleted?: boolean; boardId?: string }): boolean => {
    if (this.kind === 'delete') return !!value && value.deleted === true && value.boardId === this.boardId;
    return !!validDescriptor(value, this.accountId) && (!this.epoch || value.recoveryEpoch === this.epoch) &&
      (this.kind === 'rename' ? value.summary.id === this.boardId :
        value.summary.id !== this.boardId && (!this.destinationId || value.summary.id === this.destinationId));
  };
  private readReceipt(response: Response) {
    return this.readResult<{ status: string; result?: BoardDescriptor & { deleted?: boolean; boardId?: string } }>(response, value =>
      !!value && (value.status === 'unknown' ||
        ((value.status === 'completed' || this.kind === 'duplicate' && value.status === 'staging') && this.validResult(value.result!))));
  }
  async check(): Promise<{ status: string; result?: BoardDescriptor & { deleted?: boolean; boardId?: string } }> {
    return this.readReceipt(await this.request('/api/operations/' + this.operationId));
  }
  async run(title?: string): Promise<BoardDescriptor & { deleted?: boolean; boardId?: string }> {
    const previous = await this.check(); if (previous.status === 'completed') return previous.result!;
    const path = '/api/boards/' + encodeURIComponent(this.boardId);
    if (this.kind !== 'duplicate') {
      if (!this.payload) {
        const descriptor = await (await this.request(path)).json() as BoardDescriptor;
        if (!validRecoveryEpoch(descriptor.recoveryEpoch)) throw new RecoveryEpochError('RECOVERY_EPOCH_REQUIRED');
        this.epoch = descriptor.recoveryEpoch;
        this.payload = { operationId: this.operationId, revision: descriptor.revision, ...(this.kind === 'rename' ? { title: validateBoardTitle(title ?? '', descriptor.summary.title) } : {}) };
      }
      try { return await this.readResult(await this.request(path, { method: this.kind === 'rename' ? 'PATCH' : 'DELETE', body: JSON.stringify(this.payload) }), this.validResult); }
      catch (cause) { if (cause instanceof BoardActionError && cause.uncertain) { const known = await this.check(); if (known.status === 'completed') return known.result!; } throw cause; }
    }
    this.assertActive = await synchronizeActiveBoard(this.accountId, this.boardId);
    const exported = await (await this.request(path + '/editable-export')).json() as { descriptor: BoardDescriptor; root: string; content: string; manifest: string[] };
    if (!validRecoveryEpoch(exported.descriptor.recoveryEpoch)) throw new RecoveryEpochError('RECOVERY_EPOCH_REQUIRED');
    if (this.epoch && this.epoch !== exported.descriptor.recoveryEpoch) throw new RecoveryEpochError('RECOVERY_EPOCH_MISMATCH');
    this.epoch ??= exported.descriptor.recoveryEpoch;
    const copyTitle = validateBoardTitle(title ?? exported.descriptor.summary.title, exported.descriptor.summary.title);
    this.payload ??= { operationId: this.operationId, revision: exported.descriptor.revision, title: copyTitle };
    const reserved = previous.status === 'staging' ? previous : await this.readReceipt(await this.request(path + '/duplicate', { method: 'POST', body: JSON.stringify(this.payload) }));
    if (reserved.status === 'completed') return reserved.result!;
    const destination = reserved.result!;
    if (reserved.status !== 'staging') throw new BoardActionError('The copy reservation could not be confirmed. Check again before retrying.', true);
    this.destinationId = destination.summary.id;
    if (destination.recoveryEpoch !== this.epoch) throw new RecoveryEpochError('RECOVERY_EPOCH_MISMATCH');
    const headers = { 'X-Dali-Account': this.accountId };
    const blobs = new Map<string, Blob>();
    for (const key of exported.manifest) {
      const response = await this.request(path + '/blobs/' + encodeURIComponent(key), { headers }); const blob = await response.blob();
      const hash = encodeBytes(new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))).replace(/\+/g, '-').replace(/\//g, '_');
      if (hash !== key) throw new Error('The image copy could not be verified.'); blobs.set(key, blob);
    }
    // Hydrate an immutable snapshot reader from captured bytes. No source pushes,
    // catalog updates or source workspace membership changes are possible.
    const sourceDescriptor = structuredClone(exported.descriptor); sourceDescriptor.summary.role = 'viewer';
    sourceDescriptor.liveSupported = false; sourceDescriptor.liveEnabled = false;
    const source = await createAccountWorkspace({ descriptor: sourceDescriptor, accountId: this.accountId, generation: 0,
      fetch: async (input, init) => {
        const url = String(input);
        if (url.endsWith('/pull') && init?.method === 'POST') {
          const bytes = url.includes(encodeURIComponent(sourceDescriptor.rootDocId)) ? exported.root : exported.content;
          return new Response(decodeBytes(bytes), { headers: { 'Content-Type': 'application/octet-stream' } });
        }
        throw new Error('Snapshot reader cannot write or fetch outside its captured documents.');
      } });
    const staging = createStagingWorkspace({ descriptor: destination, accountId: this.accountId, generation: 0 });
    let transformer: ReturnType<typeof staging.createImportTransformer> | undefined;
    try {
      const store = source.getDoc(sourceDescriptor.contentDocId)!.getStore(); validateMindmapDocument(store);
      const reader = store.getTransformer();
      const snapshot = reader.docToSnapshot(store); if (!snapshot) throw new Error('The board could not be copied.');
      reader[Symbol.dispose]();
      for (const [key, blob] of blobs) await staging.blobSync.set(key, blob);
      transformer = staging.createImportTransformer(store.schema);
      const copied = await transformer.snapshotToDoc(regenerateSurfaceIdentities(snapshot)); if (!copied) throw new Error('The board could not be copied.');
      validateMindmapDocument(copied); copied.resetHistory();
      const root = encodeBytes(Y.encodeStateAsUpdate(staging.doc)); const content = encodeBytes(Y.encodeStateAsUpdate(copied.spaceDoc));
      await this.request('/api/imports/' + this.operationId + '/document', { method: 'PUT', body: JSON.stringify({ root, content, manifest: exported.manifest }) });
      for (const [key, blob] of blobs) await this.request('/api/imports/' + this.operationId + '/blobs/' + encodeURIComponent(key), { method: 'PUT', headers: { 'Content-Type': blob.type }, body: blob });
    } finally { transformer?.[Symbol.dispose](); staging.dispose(); source.dispose(); }
    try { return await this.readResult(await this.request('/api/imports/' + this.operationId + '/commit', { method: 'POST', body: '{}' }), this.validResult); }
    catch (cause) { if (cause instanceof BoardActionError && cause.uncertain) { const known = await this.check(); if (known.status === 'completed') return known.result!; } throw cause; }
  }
}

/** Retries reconcile the caller-owned operation before submitting any new create. */
const creationEpochs = new Map<string, string>();
export async function createAccountBoard(accountId: string, operationId: string, signal?: AbortSignal): Promise<BoardDescriptor> {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(operationId)) throw new Error('Invalid creation request');
  const headers = { 'X-Dali-Account': accountId, 'X-Dali-Request': '1', 'Content-Type': 'application/json' };
  const validate = (result: BoardDescriptor) => {
    if (!validDescriptor(result, accountId) || result.summary.role !== 'owner' || signal?.aborted) throw new Error('Board creation is unavailable');
    return result;
  };
  const reconcile = async (): Promise<BoardDescriptor | undefined> => {
    const response = await fetch('/api/operations/' + encodeURIComponent(operationId), { headers, cache: 'no-store', signal });
    if (!response.ok) throw new Error('Board creation is unavailable');
    const known = await response.json() as { status: string; result?: BoardDescriptor };
    if (known.status === 'completed') return validate(known.result!);
    if (known.status !== 'unknown') throw new Error('Board creation is pending');
  };
  const scope = JSON.stringify([accountId, operationId]);
  const previous = await reconcile(); if (previous) { creationEpochs.delete(scope); return previous; }
  let epoch = creationEpochs.get(scope);
  if (!epoch) { epoch = await authenticatedRecoveryEpoch(accountId, signal); creationEpochs.set(scope, epoch); }
  const timeout = new AbortController(); const abort = () => timeout.abort();
  signal?.addEventListener('abort', abort, { once: true }); const timer = setTimeout(abort, 10_000);
  try {
    const response = await fetch('/api/boards', { method: 'POST', headers: { ...headers, 'X-Dali-Recovery-Epoch': epoch }, signal: timeout.signal, body: JSON.stringify({ operationId, title: 'Untitled board' }) });
    if (response.status === 409) {
      const body = await response.clone().json() as { code?: string };
      if (body.code === 'RECOVERY_EPOCH_REQUIRED' || body.code === 'RECOVERY_EPOCH_MISMATCH') throw new RecoveryEpochError(body.code);
    }
    if (!response.ok) throw new Error('Board creation is unavailable');
    const result = validate(await response.json() as BoardDescriptor);
    if (result.recoveryEpoch !== epoch || response.headers.get('X-Dali-Recovery-Epoch') !== epoch) throw new RecoveryEpochError('RECOVERY_EPOCH_MISMATCH');
    creationEpochs.delete(scope); return result;
  } catch (cause) {
    if (signal?.aborted) throw cause;
    const committed = await reconcile(); if (committed) { creationEpochs.delete(scope); return committed; }
    throw cause;
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
}

export type BoardPreviewKind = 'image' | 'sticky' | 'shape' | 'text';

export type LocalBoardSummary = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  preview: BoardPreviewKind[];
};

function displayTitle(title: string): string {
  return title.trim() || 'Untitled board';
}

function previewFor(store: Store): BoardPreviewKind[] {
  const preview = new Set<BoardPreviewKind>();
  const surface = store.getBlocksByFlavour('affine:surface')[0]?.model as
    | { elementModels?: Array<{ type?: string }> }
    | undefined;

  for (const element of surface?.elementModels ?? []) {
    if (element.type === 'shape') preview.add('shape');
    if (element.type === 'text') preview.add('text');
  }
  if (store.getBlocksByFlavour('affine:image').length) preview.add('image');
  if (store.getBlocksByFlavour('affine:note').length) preview.add('sticky');
  if (store.getBlocksByFlavour('affine:edgeless-text').length) preview.add('text');

  return [...preview].slice(0, 5);
}

const THUMBNAIL_PREFIX = 'preview:v1:';

function encodeThumbnail(preview: BoardPreviewKind[]): string {
  return `${THUMBNAIL_PREFIX}${preview.join(',')}`;
}

function decodeThumbnail(value?: string): BoardPreviewKind[] | null {
  if (!value?.startsWith(THUMBNAIL_PREFIX)) return null;
  const allowed = new Set<BoardPreviewKind>(['image', 'sticky', 'shape', 'text']);
  return value
    .slice(THUMBNAIL_PREFIX.length)
    .split(',')
    .filter((kind): kind is BoardPreviewKind => allowed.has(kind as BoardPreviewKind));
}

export async function listLocalBoards(): Promise<LocalBoardSummary[]> {
  const { workspace } = await getLegacyCanvasRuntime();
  const catalog = reconcileBoardCatalog(workspace.meta.docMetas);
  return workspace.meta.docMetas
    .map((meta) => {
      const doc = workspace.getDoc(meta.id);
      const store = doc?.getStore();
      let preview = decodeThumbnail(catalog[meta.id]?.thumbnail);
      if (!preview && store) {
        try {
          // Generate on first library visit, then keep only a small visual
          // descriptor in the index. A malformed board can still be opened;
          // its card merely falls back to the empty preview.
          store.load();
          preview = previewFor(store);
          updateBoardCatalogEntry(meta.id, { thumbnail: encodeThumbnail(preview) });
        } catch {
          preview = [];
        }
      }
      return {
        id: meta.id,
        title: catalog[meta.id]?.title ?? displayTitle(meta.title),
        createdAt: catalog[meta.id]?.createdAt ?? meta.createDate,
        updatedAt: catalog[meta.id]?.updatedAt ?? meta.updatedDate ?? meta.createDate,
        preview: preview ?? [],
      };
    })
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

function nextUntitledTitle(titles: string[]): string {
  const used = new Set(titles);
  if (!used.has('Untitled board')) return 'Untitled board';
  let suffix = 2;
  while (used.has(`Untitled board ${suffix}`)) suffix += 1;
  return `Untitled board ${suffix}`;
}

export async function createLocalBoard(templateId: TemplateId = 'blank'): Promise<string> {
  const { workspace } = await getLegacyCanvasRuntime();
  const catalog = reconcileBoardCatalog(workspace.meta.docMetas);
  const template = boardTemplate(templateId);
  const titles = Object.values(catalog).map(entry => entry.title);
  const title = templateId === 'blank'
    ? nextUntitledTitle(titles)
    : nextAvailableTitle(template.boardTitle, titles);
  const store = initializeBlankBoard(workspace);
  applyBoardTemplate(store, template);
  const now = Date.now();
  setBoardCatalogEntry(store.id, {
    title,
    createdAt: now,
    updatedAt: now,
    thumbnail: encodeThumbnail(templatePreviewKinds(template)),
  });
  updateWorkspaceDocMeta(workspace, store.id, { title, updatedDate: now });
  await workspace.waitForSynced();
  if (workspace.meta.getDocMeta(store.id)?.title !== title) {
    throw new Error('The new board title could not be stored.');
  }
  return store.id;
}

function nextAvailableTitle(base: string, titles: string[]): string {
  const used = new Set(titles);
  if (!used.has(base)) return base;
  let suffix = 2;
  while (used.has(`${base} ${suffix}`)) suffix += 1;
  return `${base} ${suffix}`;
}

export async function renameLocalBoard(id: string, title: string): Promise<void> {
  const clean = displayTitle(title);
  const { workspace } = await getLegacyCanvasRuntime();
  if (!workspace.meta.getDocMeta(id)) throw new Error('That local board no longer exists.');
  reconcileBoardCatalog(workspace.meta.docMetas);
  updateBoardCatalogEntry(id, { title: clean, updatedAt: Date.now() });
  updateWorkspaceDocMeta(workspace, id, { title: clean, updatedDate: Date.now() });
  await workspace.waitForSynced();
  if (workspace.meta.getDocMeta(id)?.title !== clean) {
    throw new Error('The board name could not be stored.');
  }
}

export async function duplicateLocalBoard(id: string): Promise<string> {
  const { workspace } = await getLegacyCanvasRuntime();
  const sourceDoc = workspace.getDoc(id);
  const sourceMeta = workspace.meta.getDocMeta(id);
  if (!sourceDoc || !sourceMeta) throw new Error('That local board no longer exists.');

  const source = sourceDoc.getStore();
  const catalog = reconcileBoardCatalog(workspace.meta.docMetas);
  source.load();
  validateMindmapDocument(source);
  const transformer = source.getTransformer([replaceIdMiddleware(workspace.idGenerator)]);
  const snapshot = transformer.docToSnapshot(source);
  if (!snapshot) throw new Error('The board could not be copied.');

  const duplicate = await transformer.snapshotToDoc(structuredClone(snapshot));
  if (!duplicate) throw new Error('The board could not be copied.');
  duplicate.resetHistory();
  const now = Date.now();
  setBoardCatalogEntry(duplicate.id, {
    title: `${catalog[id]?.title ?? displayTitle(sourceMeta.title)} copy`,
    createdAt: now,
    updatedAt: now,
    thumbnail: catalog[id]?.thumbnail,
  });
  updateWorkspaceDocMeta(workspace, duplicate.id, {
    title: `${catalog[id]?.title ?? displayTitle(sourceMeta.title)} copy`,
    createDate: now,
    updatedDate: now,
  });
  await workspace.waitForSynced();
  return duplicate.id;
}

export async function deleteLocalBoard(id: string): Promise<string> {
  const { workspace } = await getLegacyCanvasRuntime();
  if (!workspace.meta.getDocMeta(id)) throw new Error('That local board no longer exists.');

  workspace.removeDoc(id);
  removeBoardCatalogEntry(id);
  let fallback = workspace.meta.docMetas[0]?.id;
  if (!fallback) {
    const replacement = initializeBlankBoard(workspace);
    updateWorkspaceDocMeta(workspace, replacement.id, {
      title: 'Untitled board',
      updatedDate: Date.now(),
    });
    fallback = replacement.id;
  }
  setActiveBoardId(fallback);
  await workspace.waitForSynced();
  await forgetPersistedDoc(id);
  return fallback;
}

export function openLocalBoard(id: string): void {
  setActiveBoardId(id);
  requestBoardOpen();
  window.location.reload();
}
