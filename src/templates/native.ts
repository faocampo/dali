import * as Y from 'yjs';
import { Text, type Store } from '@blocksuite/affine/store';
import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { Bound } from '@blocksuite/global/gfx';
import { BoardWorkspace, createStagingWorkspace } from '../canvas/account/board-workspace';
import { finishCanvasEditing, withCanvasReservation } from '../canvas/account/reservations';
import { getActiveAccessScope, type CanvasRuntime } from '../canvas/runtime';
import { validateImage } from '../canvas/image-input';
import { validateMindmapDocument } from '../canvas/mindmap-compatibility';
import type { TemplateEnvelope } from './types';
import { templatePlacement } from './placement';
import { selectionBounds, validRect } from '../canvas/measurement-geometry';
import { canvasModelVisible } from '../canvas/selection-summary';
import { beforeManualCanvasNavigation } from '../canvas/account/follow';
import { proofSource, PROOF_SOURCE_ID } from './proof-source';
import { validDocumentRevisionReceipt } from '../canvas/account/title-intent';
import { TemplatePendingStore, type TemplatePending } from './pending';
const proofEnvelopes = new WeakSet<TemplateEnvelope>();
export type TemplateInsertionSource = { templateId: string; templateRevision: number; sourceDigest: string };
const digest = async (bytes: Uint8Array) => [...new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(bytes)))].map(byte => byte.toString(16).padStart(2,'0')).join('');
const insertionStore = new TemplatePendingStore();
export async function hasPendingTemplateInsertion(runtime: CanvasRuntime) {
  return !!await insertionStore.read(runtime.scope.accountId,'insert',runtime.scope.boardId);
}
function canonicalBaseline(bytes: Uint8Array) {
  // Personal Undo retains deleted struct payloads; fresh documents normalize those
  // payloads while preserving visible content, causal clocks and deletion sets.
  const doc = new Y.Doc();
  try { Y.applyUpdate(doc,bytes); return Y.encodeStateAsUpdate(doc); }
  finally { doc.destroy(); }
}

/** Explicit recovery checks the original operation and fences an uncommitted request. */
export async function checkPendingTemplateInsertion(runtime: CanvasRuntime, fence = true) {
  if (!(runtime.workspace instanceof BoardWorkspace)) throw new Error('Account workspace is unavailable.');
  const workspace = runtime.workspace; workspace.assertCurrent();
  const saved = await insertionStore.read(runtime.scope.accountId,'insert',runtime.scope.boardId); workspace.assertCurrent(); if (!saved) return;
  const input = { operationId:saved.operationId, identity:['template-insert',saved.targetId,saved.docId,saved.epoch,saved.sourceBoardId,saved.sourceRevision,saved.digest] };
  const epoch = workspace.options.getRecoveryEpoch?.() ?? workspace.options.descriptor.recoveryEpoch;
  if (input.identity?.[1] !== runtime.scope.boardId || input.identity?.[2] !== workspace.options.descriptor.contentDocId || input.identity?.[3] !== epoch) throw new Error('The board recovery state changed. Check the original insertion in its original scope.');
  const response = await fetch(`/api/templates/insertions/${fence ? 'reconcile' : 'status'}`, {method:'POST',credentials:'same-origin',cache:'no-store',signal:workspace.options.signal,
    headers:{'Content-Type':'application/json','X-Dali-Request':'1','X-Dali-Account':runtime.scope.accountId,'X-Dali-Recovery-Epoch':epoch},body:JSON.stringify(input)});
  const result: unknown = await response.json(); workspace.assertCurrent();
  if (!response.ok) throw new Error('The original template insertion could not be checked.');
  const value = result as { operationId?: string; acknowledged?: boolean; code?: string; ids?: unknown[] };
  const known = value.operationId === input.operationId && (value.acknowledged === false && value.code === 'TEMPLATE_NOT_APPLIED' ||
    value.acknowledged === true && validDocumentRevisionReceipt(value) && Array.isArray(value.ids) && value.ids.length > 0 && value.ids.every(id => typeof id === 'string'));
  if (fence && known) await insertionStore.resolve(saved);
  return result;
}

function assertCurrent(host: EditorHost, runtime: CanvasRuntime) {
  const scope = getActiveAccessScope();
  if (!(runtime.workspace instanceof BoardWorkspace)) throw new Error('Account workspace is unavailable.');
  runtime.workspace.assertCurrent();
  if (!host.isConnected || host.store !== runtime.store || host.store.readonly || scope?.phase !== 'active' || !scope.canWrite ||
      scope.accountId !== runtime.scope.accountId || scope.boardId !== runtime.scope.boardId || scope.generation !== runtime.scope.generation ||
      !runtime.workspace.live?.connected || !runtime.workspace.live.canEdit) throw new Error('Open a connected writable board to insert a template.');
}

function sameBytes(a: Uint8Array, b: Uint8Array) { return a.length === b.length && a.every((byte, i) => byte === b[i]); }
async function assetKey(bytes: Uint8Array) {
  const digest = await crypto.subtle.digest('SHA-256', new Uint8Array(bytes));
  return btoa(String.fromCharCode(...new Uint8Array(digest))).replaceAll('+', '-').replaceAll('/', '_');
}

export type PreparedTemplateInsertion = {
  runtime: CanvasRuntime; host: EditorHost; baseline: Uint8Array; delta: Uint8Array;
  ids: string[]; assets: { key: string; blob: Blob }[]; committed: boolean;
  placement: ReturnType<typeof templatePlacement>;
  source?: TemplateInsertionSource; operationId: string;
};

/** Shared native conversion for detached insertion and isolated previews. */
export function materializeTemplateObjects(store: Store, envelope: TemplateEnvelope, dx = 0, dy = 0): string[] {
  const surface = store.getBlocksByFlavour('affine:surface')[0]?.model as unknown as { addElement(props: Record<string, unknown>): string };
  const surfaceId = store.getBlocksByFlavour('affine:surface')[0]?.model.id;
  if (!surface || !surfaceId || !store.root) throw new Error('Canvas structure is unavailable.');
  const identities = new Map<string, string>();
  const ids: string[] = [];
  const remap = (id: unknown) => {
    if (typeof id !== 'string' || !identities.has(id)) throw new Error('Template has an unresolved object reference.');
    return identities.get(id)!;
  };
  for (const object of envelope.objects) {
    if (!object.id || identities.has(object.id)) throw new Error('Template object identities are invalid.');
    const props = { ...object.props };
    if (props.xywh !== undefined) {
      const bounds: unknown = JSON.parse(String(props.xywh));
      if (!Array.isArray(bounds) || bounds.length !== 4 || !bounds.every(Number.isFinite) || bounds[2] < 0 || bounds[3] < 0) throw new Error('Template geometry is invalid.');
      props.xywh = JSON.stringify([bounds[0] + dx, bounds[1] + dy, bounds[2], bounds[3]]);
    }
    if (Array.isArray(props.text)) props.text = object.kind.includes(':') ? new Text(props.text) : new Text(props.text).yText;
    if (object.kind === 'group' && Array.isArray(props.title)) props.title = new Text(props.title).yText;
    if (object.kind === 'group' || object.kind === 'mindmap') {
      const children = new Y.Map();
      for (const [id, detail] of Object.entries(props.children as Record<string, { parent?: string }>)) {
        children.set(remap(id), detail.parent ? { ...detail, parent: remap(detail.parent) } : detail);
      }
      props.children = children;
    }
    if (object.kind === 'connector') for (const endpoint of ['source', 'target']) {
      const point = props[endpoint] as { id: string };
      props[endpoint] = { ...point, id: remap(point.id) };
    }
    if (object.kind === 'djai:image-visual-edit') {
      props.imageId = remap(props.imageId);
      props.baseX = Number(props.baseX) + dx; props.baseY = Number(props.baseY) + dy;
    }
    if (object.kind === 'affine:image' || object.kind === 'djai:image-visual-edit') {
      if (!envelope.assets.some(asset => asset.key === props.sourceId)) throw new Error('A required template image is missing.');
    }
    let id: string;
    if (object.kind.includes(':')) {
      if (Array.isArray(props.title)) props.title = new Text(props.title);
      id = store.addBlock(object.kind, props, object.parentId ? remap(object.parentId) : ['djai:image-visual-edit', 'affine:note'].includes(object.kind) ? store.root.id : surfaceId);
    } else id = surface.addElement({ ...props, type: object.kind });
    identities.set(object.id, id); ids.push(id);
  }
  // FrameManager associates arriving blocks on the live host. Resolve this
  // native relationship in the detached document before any graph is visible.
  for (const object of envelope.objects.filter(object => object.kind === 'affine:frame')) {
    const children = object.props.childElementIds as Record<string, boolean> | undefined;
    const frame = store.getModelById(remap(object.id));
    if (!frame) throw new Error('Template frame is unavailable.');
    store.updateBlock(frame, { childElementIds: Object.fromEntries(Object.keys(children ?? {}).map(id => [remap(id), true])) });
  }
  validateMindmapDocument(store);
  return ids;
}

/** All fallible native conversion happens in an isolated workspace. */
export async function prepareTemplateInsertion(host: EditorHost, runtime: CanvasRuntime, source: TemplateEnvelope, identity?: TemplateInsertionSource): Promise<PreparedTemplateInsertion> {
  assertCurrent(host, runtime);
  const envelope = structuredClone(source);
  if (proofEnvelopes.has(source)) identity = { templateId: PROOF_SOURCE_ID, templateRevision: 1, sourceDigest: await digest(new TextEncoder().encode(JSON.stringify({ ...source, assets: source.assets.map(({key,mime,bytes}) => ({key,mime,size:bytes.length})) }))) };
  if (envelope.version !== 1 || envelope.serializer !== 'blocksuite-0.22.4' || !envelope.objects.length || envelope.objects.length > 10000)
    throw new Error('This template format is unavailable.');
  const assets = [] as PreparedTemplateInsertion['assets'];
  for (const asset of envelope.assets) {
    if (await assetKey(asset.bytes) !== asset.key) throw new Error('Template image integrity check failed.');
    const blob = new Blob([new Uint8Array(asset.bytes)], { type: asset.mime });
    await validateImage(new File([blob], 'template-image', { type: asset.mime }));
    assets.push({ key: asset.key, blob });
  }
  assertCurrent(host, runtime);
  const gfx = host.std.get(GfxControllerIdentifier);
  const bounds = selectionBounds(envelope.objects.filter(object => typeof object.props.xywh === 'string').map(object => {
    const [x, y, w, h] = JSON.parse(object.props.xywh as string) as number[];
    return { x: x!, y: y!, w: w!, h: h! };
  }));
  if (!bounds) throw new Error('Template geometry is invalid.');
  const [viewX, viewY] = gfx.viewport.toModelCoord(88, 60);
  const placement = templatePlacement({ x: viewX, y: viewY, w: Math.max(1, gfx.viewport.width - 112) / gfx.viewport.zoom, h: Math.max(1, gfx.viewport.height - 140) / gfx.viewport.zoom }, bounds,
    gfx.gfxElements.filter(canvasModelVisible).map(model => model.elementBound).filter(validRect));
  const dx = placement.rect.x - bounds.x; const dy = placement.rect.y - bounds.y;
  const baseline = Y.encodeStateAsUpdate(host.store.spaceDoc);
  const vector = Y.encodeStateVector(host.store.spaceDoc);
  if (!(runtime.workspace instanceof BoardWorkspace)) throw new Error('Account workspace is unavailable.');
  const workspace = createStagingWorkspace(runtime.workspace.options);
  try {
    const store = workspace.createDoc().getStore();
    Y.applyUpdate(store.spaceDoc, baseline);
    store.load();
    const ids = materializeTemplateObjects(store, envelope, dx, dy);
    assertCurrent(host, runtime);
    return { runtime, host, baseline, delta: Y.encodeStateAsUpdate(store.spaceDoc, vector), ids, assets, committed: false, placement, source: identity, operationId: crypto.randomUUID() };
  } finally { workspace.dispose(); }
}

export async function commitPreparedTemplateInsertion(prepared: PreparedTemplateInsertion) {
  const { host, runtime } = prepared;
  assertCurrent(host, runtime);
  if (prepared.committed) throw new Error('This template insertion has already been applied.');
  await finishCanvasEditing(host);
  // Board transport requires image acknowledgement before admitting references.
  if (!prepared.source) for (const asset of prepared.assets) await runtime.workspace.blobSync.set(asset.key, asset.blob);
  return withCanvasReservation(host, [], true, async () => {
    assertCurrent(host, runtime);
    if (prepared.committed || !sameBytes(prepared.baseline, Y.encodeStateAsUpdate(host.store.spaceDoc))) throw new Error('The board changed. Prepare the template again.');
    const apply = () => { prepared.committed = true; Y.applyUpdate(host.store.spaceDoc, prepared.delta, host.store.spaceDoc.clientID); };
    if (prepared.source) {
      const workspace = runtime.workspace as BoardWorkspace;
      await workspace.withInsertionEchoHeld(async () => {
        const live = workspace.live!; const headers = live.writeHeaders(prepared.operationId);
        const epoch = workspace.options.getRecoveryEpoch?.() ?? workspace.options.descriptor.recoveryEpoch;
        const bytes = Array.from(prepared.delta, byte => String.fromCharCode(byte)).join('');
        const body = { ...prepared.source, operationId: prepared.operationId, boardId: runtime.scope.boardId, docId: host.store.spaceDoc.guid, epoch,
          baseline: await digest(canonicalBaseline(prepared.baseline)), delta: btoa(bytes), ids: prepared.ids,
          connectionId: headers['X-Dali-Connection'], reservation: headers['X-Dali-Reservation'] };
        // Keep only the original identity across refresh; payloads remain in memory.
        const semanticDigest = await digest(new TextEncoder().encode(JSON.stringify([body.baseline,body.sourceDigest,body.delta,body.ids,body.connectionId,body.reservation])));
        const pending: TemplatePending = {version:1,accountId:runtime.scope.accountId,operationId:prepared.operationId,kind:'insert',targetId:body.boardId,docId:body.docId,epoch,sourceBoardId:body.templateId,sourceRevision:body.templateRevision,digest:semanticDigest};
        if (!await insertionStore.claim(pending)) throw new Error('Check the pending template insertion before inserting again.');
        assertCurrent(host,runtime);
        let result: unknown;
        try {
          const response = await fetch('/api/templates/insertions',{method:'POST',credentials:'same-origin',cache:'no-store',signal:workspace.options.signal,
            headers:{'Content-Type':'application/json','X-Dali-Request':'1','X-Dali-Account':runtime.scope.accountId,'X-Dali-Recovery-Epoch':epoch},body:JSON.stringify(body)});
          result = await response.json();
          if (!response.ok) throw new Error('Template insertion was not confirmed. Check its original operation.');
        } catch (error) {
          assertCurrent(host,runtime);
          result = await checkPendingTemplateInsertion(runtime,false);
          if (!validDocumentRevisionReceipt(result)) throw error;
        }
        assertCurrent(host,runtime);
        if (!validDocumentRevisionReceipt(result) || !(result as {acknowledged?:boolean}).acknowledged ||
          (result as {operationId?:string}).operationId !== prepared.operationId ||
          (workspace.options.getRecoveryEpoch?.() ?? workspace.options.descriptor.recoveryEpoch) !== epoch ||
          JSON.stringify((result as {ids?:string[]}).ids) !== JSON.stringify(prepared.ids)) throw new Error('Template insertion is still unconfirmed.');
        workspace.acknowledgeInsertion(host.store.spaceDoc.guid,prepared.delta,result);
        apply();
        await workspace.waitForSynced();
        await insertionStore.resolve(pending);
      });
    } else apply();
    const gfx = host.std.get(GfxControllerIdentifier);
    gfx.selection.set({ elements: prepared.ids.filter(id => {
      const model = gfx.getElementById(id);
      return !!model && 'xywh' in model && 'isLocked' in model;
    }), editing: false });
    if (prepared.placement.fallback && !gfx.viewport.locked) {
      beforeManualCanvasNavigation();
      const { x, y, w, h } = prepared.placement.rect;
      const fit = gfx.viewport.getFitToScreenData(new Bound(x, y, w, h), [80, 40, 80, 100]);
      gfx.viewport.setViewport(fit.zoom, [fit.centerX, fit.centerY]);
    }
    host.focus();
    return { ids: prepared.ids, fallback: prepared.placement.fallback };
  });
}

/** Synthetic native composition used by the bounded insertion proof. */
export async function nativeProofTemplate(): Promise<TemplateEnvelope> {
  const image = async (color: string) => {
    const canvas = document.createElement('canvas'); canvas.width = 32; canvas.height = 32;
    const context = canvas.getContext('2d')!; context.fillStyle = color; context.fillRect(0, 0, 32, 32);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('Template image unavailable.')), 'image/png'));
    await validateImage(new File([blob], "template-image", { type: blob.type }));
    const bytes = new Uint8Array(await blob.arrayBuffer()); return { key: await assetKey(bytes), bytes, mime: 'image/png' as const };
  };
  await image("#7047eb");
  const source = proofSource(); proofEnvelopes.add(source); return source;
}
