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
