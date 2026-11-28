import type { DocSnapshot } from '@blocksuite/store';
import { getSessionState } from '../auth/session';
import { validDescriptor } from '../boards/BoardLibrary';
import { getActiveAccessScope, getRecoveryDecision, getRecoveryRuntime, suspendAccessScope, type AccessScope } from './runtime';
import { SourceAccessError } from './account/doc-source';
import { canExportRecoveryScope } from './account/mutation-guard';
import { buildSnapshotArchive, downloadBlob, safeFilename } from './export-board';
import { validateMindmapDocument } from './mindmap-compatibility';
import { reportRecoveryDownloadState } from './save-status';
import type { CommentRecoveryEnvelope } from './comments/types';
import { unzipSync } from 'fflate';

export function recoveryNativeIds(snapshot: DocSnapshot): Set<string> {
  const ids = new Set<string>(); let count = 0;
  const add = (id: unknown) => { if (typeof id !== 'string' || !id || id.length > 256 || ids.has(id)) throw new Error('Recovery identities collide or are invalid.'); ids.add(id); };
  const visit = (block: DocSnapshot['blocks'], depth: number) => {
    if (!block || depth > 128 || ++count > 10000 || !Array.isArray(block.children) || !block.props) throw new Error('Invalid recovery native snapshot.');
    add(block.id); if (block.flavour === 'affine:surface') Object.keys(block.props.elements ?? {}).forEach(add);
    block.children.forEach(child => visit(child, depth + 1));
  }; visit(snapshot.blocks, 0); return ids;
}

/** Imported identity and attribution are claims; this parser confers no authority. */
export function parseCommentRecovery(bytes: Uint8Array | undefined, snapshot: DocSnapshot): CommentRecoveryEnvelope | undefined {
  if (!bytes) return;
  if (bytes.byteLength > 8 * 1024 * 1024) throw new Error('The comments companion exceeds 8 MiB.');
  const fail = (): never => { throw new Error('The comments companion is invalid. Keep the original archive and retry with a complete recovery copy.'); };
  const value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) as CommentRecoveryEnvelope;
  const id = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 256;
  const integer = (v: unknown, minimum = 0) => Number.isSafeInteger(v) && Number(v) >= minimum;
  const object = (v: unknown) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const body = (v: unknown, empty = true) => typeof v === 'string' && (empty || !!v.trim()) && new TextEncoder().encode(v).byteLength <= 16384;
  if (!object(value) || value.schemaVersion !== 1 || !object(value.source) || ![value.source.accountId, value.source.boardId, value.source.docId].every(id) || !integer(value.capturedRevision) || !['complete', 'partial', 'unavailable'].includes(value.coverage) || !Array.isArray(value.threads) || !Array.isArray(value.privateDrafts) || !Array.isArray(value.privateSubmissions) || !object(value.anchorMap)) fail();
  if ([value.threads, value.privateDrafts, value.privateSubmissions].some(rows => rows.length > 10000)) fail();
  const native = recoveryNativeIds(snapshot); const anchors = new Set<string>(); const threadAnchors = new Set<string>(); const threads = new Set<string>(); const messages = new Set<string>(); const destinations = new Set<string>();
  for (const [old, next] of Object.entries(value.anchorMap)) { if (!id(old) || !id(next) || destinations.has(next)) fail(); destinations.add(next); }
  if (destinations.size > 10000) fail();
  const anchor = (entityId: string) => { if (!id(entityId) || !destinations.has(entityId)) fail(); anchors.add(entityId); };
  for (const thread of value.threads) {
    if (!object(thread) || !id(thread.id) || threads.has(thread.id) || !integer(thread.version, 1) || ![true, false, 0, 1].includes(thread.resolved) || !['live', 'hidden'].includes(thread.anchorState) || !Array.isArray(thread.messages)) fail();
    anchor(thread.entityId); if (threadAnchors.has(thread.entityId)) fail(); threadAnchors.add(thread.entityId);
    if ((thread.anchorState === 'live') !== native.has(thread.entityId)) fail(); threads.add(thread.id);
    let sequence = 0;
    for (const message of thread.messages) {
      if (!object(message) || !id(message.id) || messages.has(message.id) || message.threadId !== thread.id || !integer(message.sequence, sequence + 1) || !integer(message.version, 1) || typeof message.deleted !== 'boolean' || !body(message.body, message.deleted) || !integer(message.createdAt) || (message.editedAt !== undefined && !integer(message.editedAt)) || (message.trustedAuthorId != null && !id(message.trustedAuthorId))) fail();
      if (message.author != null && (!object(message.author) || typeof message.author.name !== 'string' || message.author.name.length > 4000)) fail();
      sequence = message.sequence; messages.add(message.id); if (messages.size > 10000) fail();
    }
  }
  const validScope = (scope: import('./comments/types').CommentScope) => object(scope) && integer(scope.generation) && [scope.accountId, scope.boardId, scope.docId, scope.entityId].every(id) && scope.accountId === value.source.accountId && scope.boardId === value.source.boardId && scope.docId === value.source.docId;
  const drafts = new Set<string>();
  for (const draft of value.privateDrafts) { if (!object(draft) || !validScope(draft.scope) || !id(draft.tabId) || !integer(draft.version, 1) || !body(draft.text) || typeof draft.saved !== 'boolean') fail(); anchor(value.anchorMap[draft.scope.entityId] ?? draft.scope.entityId); const key = JSON.stringify([draft.scope.entityId, draft.tabId]); if (drafts.has(key)) fail(); drafts.add(key); }
  const operations = new Set<string>();
  for (const operation of value.privateSubmissions) {
    if (!object(operation) || !validScope(operation.scope) || ![operation.operationId, operation.tabId, operation.epoch].every(id) || !['send', 'edit', 'delete', 'resolve', 'reopen'].includes(operation.action) || !body(operation.body, !['send', 'edit'].includes(operation.action)) || !/^[a-f0-9]{64}$/.test(operation.digest) || !integer(operation.draftVersion) || (operation.draftTabId !== undefined && !id(operation.draftTabId)) || (operation.expectedVersion !== null && !integer(operation.expectedVersion, 1)) || (operation.messageId !== undefined && !id(operation.messageId))) fail();
    anchor(value.anchorMap[operation.scope.entityId] ?? operation.scope.entityId); const key = JSON.stringify([operation.tabId, operation.operationId]); if (operations.has(key)) fail(); operations.add(key);
  }
  if (value.coverage === 'unavailable' && value.threads.length) fail();
  return structuredClone(value);
}

/** Inspect every selected entry before decompression, including duplicate names. */
export function decodeRecoveryArchive(bytes: Uint8Array) {
  if (bytes.byteLength > 32 * 1024 * 1024) throw new Error('Choose a board archive smaller than 32 MB.');
  const seen = new Set<string>(); let total = 0;
  const files = unzipSync(bytes, { filter: entry => {
    if (entry.name.endsWith('/comments.json')) throw new Error('The comments companion must be a single root comments.json.');
    if (entry.name.includes('__MACOSX') || entry.name.includes('DS_Store')) return false;
    const selected = entry.name === 'comments.json' || entry.name.endsWith('.snapshot.json') || entry.name.startsWith('assets/');
    if (!selected) return false;
    if (seen.has(entry.name)) throw new Error('Duplicate archive entry.'); seen.add(entry.name);
    const limit = entry.name.startsWith('assets/') ? 16 : 8;
    if (entry.originalSize > limit * 1024 * 1024 || (total += entry.originalSize) > 272 * 1024 * 1024) throw new Error('This archive exceeds the import size limit.');
    return true;
  } });
  const documents = Object.entries(files).filter(([path]) => path.endsWith('.snapshot.json'));
  if (documents.length !== 1 || documents[0]![1].byteLength > 8 * 1024 * 1024) throw new Error('Choose an archive containing exactly one bounded board.');
  const snapshot = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(documents[0]![1])) as DocSnapshot;
  const comments = parseCommentRecovery(files['comments.json'], snapshot);
  return { files, snapshot, comments };
}

export function mergeRecoveryIdentityMaps(snapshot: DocSnapshot, comments: CommentRecoveryEnvelope | undefined, surface: ReadonlyMap<string, string>, blocks: ReadonlyMap<string, string>, operationId: string) {
  const ids = recoveryNativeIds(snapshot); const merged = new Map<string, string>(); const targets = new Set<string>();
  const add = (old: string, next: string) => { if (!old || !next || old === next || merged.has(old) || targets.has(next) || ids.has(next)) throw new Error('Recovery identity map collides or is incomplete.'); merged.set(old, next); targets.add(next); };
  for (const [old, next] of [...surface, ...blocks]) { if (!ids.has(old)) throw new Error('Recovery identity map contains an unknown source.'); add(old, next); }
  for (const id of ids) if (!merged.has(id)) throw new Error('Recovery identity map is incomplete.');
  let hidden = 0;
  for (const id of [...new Set([...(comments?.threads.map(row => row.entityId) ?? []), ...Object.values(comments?.anchorMap ?? {})])].sort()) if (!merged.has(id)) add(id, `${operationId}-hidden-${hidden++}`);
  return Object.fromEntries(merged);
}
export function remapRecoveryComments(comments: CommentRecoveryEnvelope, map: Record<string, string>): CommentRecoveryEnvelope {
  const copy = structuredClone(comments);
  copy.threads = copy.threads.map(thread => { const entityId = Object.hasOwn(map, thread.entityId) ? map[thread.entityId] : undefined; if (!entityId) throw new Error('A comment anchor is missing its recovery mapping.'); return { ...thread, entityId }; });
  copy.anchorMap = Object.fromEntries(Object.entries(copy.anchorMap).map(([old, current]) => { if (!Object.hasOwn(map, current) || !map[current]) throw new Error('A private comment anchor is missing its recovery mapping.'); return [old, map[current]!]; }));
  return copy;
}
export async function recoveryIntentDigest(value: unknown) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(value)));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}

export type RecoverySnapshot = Readonly<{ scope: AccessScope; capturedAt: number; title: string; snapshot: DocSnapshot; comments?: CommentRecoveryEnvelope; references: readonly Readonly<{ id: string; label: string }>[] }>;
function freezeSnapshot<T>(value: T): T {
  if (value && typeof value === 'object') { Object.values(value).forEach(freezeSnapshot); Object.freeze(value); }
  return value;
}
function assertAuthority(scope: AccessScope) {
  const session = getSessionState();
  if (!canExportRecoveryScope(scope) || session.phase !== 'authenticated' || session.member?.accountId !== scope.accountId || session.member.expiresAt <= Date.now()) throw new Error('Recovery download requires current Owner or Editor access. Sign in with the original account and reopen the board.');
}

/** Capture completes synchronously. The transformer and live model are never retained. */
export function captureRecoverySnapshot(): { captured: RecoverySnapshot; readAsset: (id: string) => Promise<Blob | null> } {
  const { runtime, readLocalAsset, captureCommentsForRecovery } = getRecoveryRuntime(); const scope = getActiveAccessScope()!;
  assertAuthority(scope); validateMindmapDocument(runtime.store);
  const transformer = runtime.store.getTransformer();
  try {
    const snapshot = transformer.docToSnapshot(runtime.store);
    if (!snapshot) throw new Error('The board could not be prepared for recovery.');
    const ids = [...new Set(transformer.assetsManager.getPathBlobIdMap().values())];
    const images = runtime.store.getBlocksByFlavour('affine:image');
    const references = ids.map((id, index) => {
      const props = images.find(image => (image.model.props as { sourceId: string }).sourceId === id)?.model.props as { caption?: unknown } | undefined;
      const caption = typeof props?.caption === 'string' ? props.caption.trim() : '';
      return Object.freeze({ id, label: caption || `Image ${index + 1}` });
    });
    if (images.some(image => !ids.includes((image.model.props as { sourceId: string }).sourceId))) throw new Error('An image reference could not be captured. Keep this tab open and retry.');
    snapshot.meta.title = scope.title ?? runtime.descriptor.summary.title;
    const comments = structuredClone(captureCommentsForRecovery());
    if (comments) {
      const ids = new Set<string>(); const visit = (block: DocSnapshot['blocks']) => { ids.add(block.id); if (block.flavour === 'affine:surface') Object.keys(block.props.elements ?? {}).forEach(id => ids.add(id)); block.children.forEach(visit); }; visit(snapshot.blocks);
      for (const thread of comments.threads) thread.anchorState = ids.has(thread.entityId) ? 'live' : 'hidden';
    }
    assertAuthority(scope);
    const captured = Object.freeze({ scope: Object.freeze({ ...scope }), capturedAt: Date.now(), title: snapshot.meta.title, snapshot: freezeSnapshot(structuredClone(snapshot)), ...(comments ? { comments: freezeSnapshot(structuredClone(comments)) } : {}), references: Object.freeze(references) });
    return { captured, readAsset: async id => { assertAuthority(scope); const value = await readLocalAsset(id); assertAuthority(scope); return value; } };
  } finally { transformer[Symbol.dispose](); }
}

/** Online version decisions never use the legacy outage authorization fallback. */
export async function readAuthorizedRecoveryAssets(capture: ReturnType<typeof captureRecoverySnapshot>, authorize: () => Promise<unknown>) {
  const { captured, readAsset } = capture; const assets = new Map<string, Blob>();
  await authorize();
  for (const reference of captured.references) {
    let blob = await readAsset(reference.id); assertAuthority(captured.scope);
    if (!blob) {
      await authorize();
      const response = await fetch(`/api/boards/${encodeURIComponent(captured.scope.boardId)}/blobs/${encodeURIComponent(reference.id)}`, {
        cache: 'no-store', credentials: 'same-origin', headers: { 'X-Dali-Account': captured.scope.accountId }, signal: AbortSignal.timeout(10000),
      });
      assertAuthority(captured.scope);
      if (response.status === 404) await authorize(); // Missing bytes alone do not prove access loss.
      else if ([401, 403, 409].includes(response.status)) throw new SourceAccessError(response.status);
      if (response.ok) blob = await response.blob();
    }
    if (!blob) throw new Error(`${reference.label}: image bytes are missing. Restore the image and retry.`);
    const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()));
    const hash = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_');
    if (hash !== reference.id) throw new Error(`${reference.label}: the image copy could not be verified.`);
    assertAuthority(captured.scope); assets.set(reference.id, blob);
  }
  await authorize(); return assets;
}

/** E5 explicitly requires fresh authority; browser initiation is the only claim. */
export async function downloadChosenRecoveryCopy() {
  const capture = captureRecoverySnapshot(); const decision = await getRecoveryDecision();
  try {
    const assets = await readAuthorizedRecoveryAssets(capture, decision.authorize); decision.assertCurrent();
    const blob = await buildSnapshotArchive(capture.captured.snapshot, assets, capture.captured.references, capture.captured.comments ? { comments: capture.captured.comments } : undefined);
    await decision.authorize(); decision.assertCurrent();
    downloadBlob(blob, `${safeFilename(capture.captured.title)}-recovery-${new Date(capture.captured.capturedAt).toISOString().replace(/:/g, '-')}.bs.zip`);
  } catch (error) { await decision.accessFailed(error); throw error; }
}

async function confirmAuthority(scope: AccessScope): Promise<boolean> {
  assertAuthority(scope);
  let response: Response;
  try {
    response = await fetch(`/api/boards/${encodeURIComponent(scope.boardId)}/editable-export`, { credentials: 'same-origin', cache: 'no-store', headers: { 'X-Dali-Account': scope.accountId }, signal: AbortSignal.timeout(10000) });
  } catch { assertAuthority(scope); return false; } // Local-only recovery retains unexpired last-confirmed authority during an outage.
  assertAuthority(scope);
  if (response.status >= 500) return false;
  if (!response.ok) { suspendAccessScope('recovery-export'); throw new Error('Recovery download access changed. Reopen the board.'); }
  const body = await response.json(); assertAuthority(scope);
  const descriptor = body?.descriptor;
  if (!validDescriptor(descriptor, scope.accountId) || descriptor.summary.id !== scope.boardId || descriptor.summary.role === 'viewer' || !descriptor.capabilities.includes('write')) {
    suspendAccessScope('recovery-export'); throw new Error('Recovery download access changed. Reopen the board.');
  }
  return true;
}

async function prepareRecoveryCopy({ captured, readAsset }: ReturnType<typeof captureRecoverySnapshot>): Promise<void> {
  await confirmAuthority(captured.scope);
  const assets = new Map<string, Blob>();
  for (const reference of captured.references) {
    let blob = await readAsset(reference.id).catch(() => null); assertAuthority(captured.scope);
    if (!blob && await confirmAuthority(captured.scope)) {
      const response = await fetch(`/api/boards/${encodeURIComponent(captured.scope.boardId)}/blobs/${encodeURIComponent(reference.id)}`, { credentials: 'same-origin', cache: 'no-store', headers: { 'X-Dali-Account': captured.scope.accountId }, signal: AbortSignal.timeout(10000) }).catch(() => null);
      assertAuthority(captured.scope);
      if (response && [401, 403, 409].includes(response.status)) { suspendAccessScope('recovery-export'); throw new Error('Recovery download access changed. Reopen the board.'); }
      if (response?.ok) blob = await response.blob();
      assertAuthority(captured.scope);
    }
    if (!blob) throw new Error(`${reference.label}: image bytes are missing. Restore the image and retry.`);
    assets.set(reference.id, blob);
  }
  const blob = await buildSnapshotArchive(captured.snapshot, assets, captured.references, captured.comments ? { comments: captured.comments } : undefined);
  await confirmAuthority(captured.scope); assertAuthority(captured.scope);
  downloadBlob(blob, `${safeFilename(captured.title)}-recovery-${new Date(captured.capturedAt).toISOString().replace(/:/g, '-')}.bs.zip`);
}

export const recoveryDownloadScope = (scope: Pick<AccessScope, 'accountId' | 'boardId' | 'generation'>) => JSON.stringify([scope.accountId, scope.boardId, scope.generation]);
let flight: { scope: string; promise: Promise<void> } | undefined;
/** One preparation per scope, independent of dialog visibility and save acknowledgment. */
export function downloadRecoveryCopy(): Promise<void> {
  let preparingScope: string | undefined;
  try {
    const current = getRecoveryRuntime().runtime.scope; assertAuthority(current);
    const scope = recoveryDownloadScope(current);
    preparingScope = scope;
    if (flight?.scope === scope) return flight.promise;
    const capture = captureRecoverySnapshot();
    const capturedAt = capture.captured.capturedAt;
    const promise = Promise.resolve().then(() => prepareRecoveryCopy(capture)).then(() => {
      reportRecoveryDownloadState({ scope, capturedAt, phase: 'ready', label: "Recovery copy ready. Check your browser's downloads." });
    }).catch(error => {
      reportRecoveryDownloadState({ scope, capturedAt, phase: 'error', label: 'Recovery copy could not be prepared', message: error instanceof Error ? error.message : 'Keep this tab open and retry preparing the recovery copy.' });
      throw error;
    }).finally(() => { if (flight?.promise === promise) flight = undefined; });
    flight = { scope, promise };
    reportRecoveryDownloadState({ scope, capturedAt, phase: 'preparing', label: 'Preparing recovery copy…' });
    return promise;
  } catch (error) {
    if (preparingScope) {
      reportRecoveryDownloadState({ scope: preparingScope, phase: 'preparing', label: 'Preparing recovery copy…' });
      reportRecoveryDownloadState({ scope: preparingScope, phase: 'error', label: 'Recovery copy could not be prepared', message: error instanceof Error ? error.message : 'Keep this tab open and retry preparing the recovery copy.' });
    }
    return Promise.reject(error);
  }
}

/** Pinned native middleware replaces blocks, but preserves surface element IDs.
 * Remap only identity-bearing fields; text and image hashes stay verbatim. */
export function regenerateSurfaceIdentities<T>(snapshot: T, exported?: Map<string, string>, generate: () => string = () => crypto.randomUUID()): T {
  const copy = structuredClone(snapshot);
  type Block = { flavour?: string; props?: Record<string, unknown>; children?: Block[] };
  const blocks: Block[] = []; const visit = (block: Block) => { blocks.push(block); block.children?.forEach(visit); };
  visit((copy as { blocks: Block }).blocks);
  const ids = new Map<string, string>();
  for (const block of blocks) if (block.flavour === 'affine:surface') for (const id of Object.keys(block.props?.elements ?? {}).sort()) { if (ids.has(id)) throw new Error('Surface identity collision.'); ids.set(id, generate()); }
  for (const [old, next] of ids) exported?.set(old, next);
  const replace = (id: unknown) => typeof id === 'string' ? ids.get(id) ?? id : id;
  for (const block of blocks) {
    if (block.props && typeof block.props.reference === 'string') block.props.reference = replace(block.props.reference);
    if (block.flavour !== 'affine:surface') continue;
    const elements = block.props!.elements as Record<string, Record<string, unknown>>;
    block.props!.elements = Object.fromEntries(Object.entries(elements).map(([id, element]) => {
      if ('id' in element) element.id = replace(element.id);
      if (typeof element.daliDiagramOwner === 'string') element.daliDiagramOwner = replace(element.daliDiagramOwner);
      if (element.type === 'connector') for (const end of ['source', 'target']) { const value = element[end] as { id?: string }; if (value?.id) value.id = replace(value.id) as string; }
      if (element.type === 'group' || element.type === 'mindmap') {
        const children = element.children as { json?: Record<string, unknown> };
        if (children?.json) children.json = Object.fromEntries(Object.entries(children.json).map(([child, detail]) => {
          if (element.type === 'mindmap' && detail && typeof detail === 'object' && 'parent' in detail) (detail as { parent: unknown }).parent = replace((detail as { parent: unknown }).parent);
          return [replace(child), detail];
        }));
      }
      return [replace(id), element];
    }));
  }
  return copy;
}
