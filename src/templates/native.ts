import * as Y from 'yjs';
import { Text, type Store } from '@blocksuite/affine/store';
import type { EditorHost } from '@blocksuite/affine/std';
import { generateKeyBetweenV2, GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { Bound } from '@blocksuite/global/gfx';
import { BoardWorkspace, createStagingWorkspace } from '../canvas/account/board-workspace';
import { finishCanvasEditing, withCanvasReservation, type ReservationFeedback } from '../canvas/account/reservations';
import { getActiveAccessScope, type CanvasRuntime } from '../canvas/runtime';
import { validateImage } from '../canvas/image-input';
import { validateMindmapDocument } from '../canvas/mindmap-compatibility';
import type { TemplateEnvelope } from './types';
import { templatePlacement } from './placement';
import { selectionBounds, validRect } from '../canvas/measurement-geometry';
import { canvasModelVisible } from '../canvas/selection-summary';
import { beforeManualCanvasNavigation } from '../canvas/account/follow';
import { validDocumentRevisionReceipt } from '../canvas/account/title-intent';
import { TemplatePendingStore, type TemplatePending } from './pending';
import { isMockupScreen } from '../mockups/frame';
import { screenComponentPlacement } from '../mockups/geometry';
import { swimlaneAt } from '../diagrams/swimlane';
import { canJoinLane } from '../diagrams/metadata';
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
async function readInsertionResponse(response: Response): Promise<unknown> {
  try { return await response.json(); }
  catch { throw new Error('The insertion response could not be read. Choose Check status to confirm whether it was added.'); }
}

export async function checkPendingTemplateInsertion(runtime: CanvasRuntime, fence = true, original?: TemplatePending) {
  if (!(runtime.workspace instanceof BoardWorkspace)) throw new Error('Account workspace is unavailable.');
  const workspace = runtime.workspace; workspace.assertCurrent();
  const saved = original ?? await insertionStore.read(runtime.scope.accountId,'insert',runtime.scope.boardId); workspace.assertCurrent(); if (!saved) return;
  if (saved.accountId !== runtime.scope.accountId) throw new Error('Open the original account to check this insertion.');
  const input = { operationId:saved.operationId, identity:['template-insert',saved.targetId,saved.docId,saved.epoch,saved.sourceBoardId,saved.sourceRevision,saved.digest] };
  const epoch = workspace.options.getRecoveryEpoch?.() ?? workspace.options.descriptor.recoveryEpoch;
  if (input.identity?.[1] !== runtime.scope.boardId || input.identity?.[2] !== workspace.options.descriptor.contentDocId || input.identity?.[3] !== epoch) throw new Error('The board recovery state changed. Check the original insertion in its original scope.');
  const response = await fetch(`/api/templates/insertions/${fence ? 'reconcile' : 'status'}`, {method:'POST',credentials:'same-origin',cache:'no-store',signal:workspace.options.signal,
    headers:{'Content-Type':'application/json','X-Dali-Request':'1','X-Dali-Account':runtime.scope.accountId,'X-Dali-Recovery-Epoch':epoch},body:JSON.stringify(input)});
  const result = await readInsertionResponse(response); workspace.assertCurrent();
  if (!response.ok) throw new Error('The original template insertion could not be checked.');
  const value = result as { operationId?: string; acknowledged?: boolean; code?: string; ids?: unknown[]; status?: string } | null;
  const known = value?.operationId === input.operationId && (value.acknowledged === false && value.code === 'TEMPLATE_NOT_APPLIED' ||
    value.acknowledged === true && validDocumentRevisionReceipt(value) && Array.isArray(value.ids) && value.ids.length > 0 && value.ids.every(id => typeof id === 'string'));
  if (!known && (fence || value?.status !== 'unknown' || value.acknowledged !== undefined)) {
    throw new Error('The board could not confirm this insertion. Check its status again.');
  }
  // An in-flight commit still needs its local receipt until it has applied the
  // acknowledged IDs. A fenced rejection can be released immediately.
  if (fence && known && (!original || value.acknowledged === false)) await insertionStore.resolve(saved);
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
  source: TemplateInsertionSource; operationId: string;
  target?: TemplateInsertionTarget;
  laneId?: string;
};

export const changedTemplateTarget = 'The selected screen changed. Select a screen again or choose Canvas.';
export const crowdedTemplateTarget = 'This screen has no clear space for the component. Placing it here may overlap existing content or the screen boundary.';
export type TemplateInsertionTarget = {
  id: string; name: string; model: NonNullable<ReturnType<EditorHost['store']['getModelById']>>;
  bounds: string; membership: string; generation: number; selection: string;
  nativeBlock: Y.Map<unknown> | undefined;
};
export function captureTemplateTarget(host: EditorHost, runtime: CanvasRuntime, id: string): TemplateInsertionTarget {
  const gfx = host.std.get(GfxControllerIdentifier), model = gfx.getElementById(id);
  if (!isMockupScreen(model)) throw new Error(changedTemplateTarget);
  return { id, name: String(model.props.title), model, bounds: model.xywh, membership: JSON.stringify(model.props.childElementIds),
    generation: runtime.scope.generation, selection: JSON.stringify(gfx.selection.selectedIds), nativeBlock: host.store.doc.yBlocks.get(id) };
}
function assertTarget(host: EditorHost, runtime: CanvasRuntime, target?: TemplateInsertionTarget) {
  if (!target) return;
  const model = host.std.get(GfxControllerIdentifier).getElementById(target.id);
  if (!isMockupScreen(model) || model.isLocked() || !host.std.get(GfxControllerIdentifier).selection.selectedIds.includes(target.id) || model.descendantElements.some(child => child.isLocked())) throw new Error(changedTemplateTarget);
  const current = captureTemplateTarget(host, runtime, target.id);
  if (current.model !== target.model || current.nativeBlock !== target.nativeBlock || current.bounds !== target.bounds || current.membership !== target.membership ||
    current.generation !== target.generation || current.selection !== target.selection) throw new Error(changedTemplateTarget);
}

/** Shared native conversion for detached insertion and isolated previews. */
export function materializeTemplateObjects(store: Store, envelope: TemplateEnvelope, dx = 0, dy = 0): string[] {
  const surface = store.getBlocksByFlavour('affine:surface')[0]?.model as unknown as { elementModels: { index: string }[]; addElement(props: Record<string, unknown>): string };
  const surfaceId = store.getBlocksByFlavour('affine:surface')[0]?.model.id;
  if (!surface || !surfaceId || !store.root) throw new Error('Canvas structure is unavailable.');
  const identities = new Map<string, string>();
  const ids: string[] = [];
  const remap = (id: unknown) => {
    if (typeof id !== 'string' || !identities.has(id)) throw new Error('Template has an unresolved object reference.');
    return identities.get(id)!;
  };
  const diagramLayers = new Map<string, string>();
  if (envelope.objects.some(object => object.props.daliDiagramRole)) {
    let layer: string | null = surface.elementModels.map(model => model.index).sort().at(-1) ?? null;
    const ordered = [...envelope.objects].sort((a, b) => {
      const x = String(a.props.index ?? ''), y = String(b.props.index ?? '');
      return x < y ? -1 : x > y ? 1 : 0;
    });
    for (const object of ordered) {
      layer = generateKeyBetweenV2(layer, null);
      diagramLayers.set(object.id, layer);
    }
  }
  for (const object of envelope.objects) {
    if (!object.id || identities.has(object.id)) throw new Error('Template object identities are invalid.');
    const props = { ...object.props };
    if (props.daliGantt) props.daliGantt = structuredClone(props.daliGantt);
    if (diagramLayers.has(object.id)) props.index = diagramLayers.get(object.id);
    if (object.kind === 'connector' && Array.isArray(props.labelXYWH)) {
      const [x, y, w, h] = props.labelXYWH as number[];
      props.labelXYWH = [x! + dx, y! + dy, w, h];
    }
    if (props.xywh !== undefined) {
      const bounds: unknown = JSON.parse(String(props.xywh));
      if (!Array.isArray(bounds) || bounds.length !== 4 || !bounds.every(Number.isFinite) || bounds[2] < 0 || bounds[3] < 0) throw new Error('Template geometry is invalid.');
      props.xywh = JSON.stringify([bounds[0] + dx, bounds[1] + dy, bounds[2], bounds[3]]);
    }
    if (props.daliDiagramOwner !== undefined) props.daliDiagramOwner = remap(props.daliDiagramOwner);
    if (object.kind === 'brush') {
      // Native snapshots store relative points; creation converts absolute
      // points back to relative coordinates and derives the stroke bounds.
      const [x, y] = JSON.parse(String(props.xywh)) as [number, number];
      props.points = (props.points as number[][]).map(([px, py, ...pressure]) => [px! + x, py! + y, ...pressure]);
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
export async function prepareTemplateInsertion(host: EditorHost, runtime: CanvasRuntime, source: TemplateEnvelope, identity: TemplateInsertionSource, target?: TemplateInsertionTarget, allowOverlap = false, center?: { x: number; y: number }): Promise<PreparedTemplateInsertion> {
  assertCurrent(host, runtime);
  assertTarget(host, runtime, target);
  const envelope = structuredClone(source);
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
  const targetModel = target ? gfx.getElementById(target.id) : undefined;
  if (center && (!Number.isFinite(center.x) || !Number.isFinite(center.y) || target)) throw new Error('Diagram placement is unavailable.');
  const placement = center ? { fallback: false, rect: { x: center.x - bounds.w / 2, y: center.y - bounds.h / 2, w: bounds.w, h: bounds.h } } : isMockupScreen(targetModel) ? screenComponentPlacement(targetModel.elementBound, bounds, targetModel.descendantElements.map(child => child.elementBound)) : templatePlacement({ x: viewX, y: viewY, w: Math.max(1, gfx.viewport.width - 112) / gfx.viewport.zoom, h: Math.max(1, gfx.viewport.height - 140) / gfx.viewport.zoom }, bounds,
    gfx.gfxElements.filter(canvasModelVisible).map(model => model.elementBound).filter(validRect));
  if ('crowded' in placement && placement.crowded && !allowOverlap) throw new Error(crowdedTemplateTarget);
  const dx = placement.rect.x - bounds.x; const dy = placement.rect.y - bounds.y;
  // Explicit palette placement uses the pointer as the center of the whole symbol.
  // A compound's existing internal links stay intact. Only its root joins the lane.
  const root = envelope.objects[0]!;
  const lane = center && root.kind === 'shape' && canJoinLane(String(root.props.daliDiagramRole))
    ? swimlaneAt(gfx, center.x, center.y) : undefined;
  if (lane?.isLocked()) throw new Error('Unlock this lane before adding a shape.');
  const baseline = Y.encodeStateAsUpdate(host.store.spaceDoc);
  const vector = Y.encodeStateVector(host.store.spaceDoc);
  if (!(runtime.workspace instanceof BoardWorkspace)) throw new Error('Account workspace is unavailable.');
  const workspace = createStagingWorkspace(runtime.workspace.options);
  try {
    const store = workspace.createDoc().getStore();
    Y.applyUpdate(store.spaceDoc, baseline);
    store.load();
    const ids = materializeTemplateObjects(store, envelope, dx, dy);
    if (lane) {
      const surface = store.getBlocksByFlavour('affine:surface')[0]!.model as unknown as {
        updateElement(id: string, props: Record<string, unknown>): void;
      };
      surface.updateElement(ids[0]!, { daliDiagramOwner: lane.id });
    }
    if (target) {
      const frame = store.getModelById(target.id);
      if (!isMockupScreen(frame)) throw new Error(changedTemplateTarget);
      const nested = new Set(envelope.objects.flatMap(object => [
        ...(object.parentId ? [object.id] : []), ...Object.keys((object.props.children ?? object.props.childElementIds ?? {}) as object),
      ]));
      const roots = envelope.objects.flatMap((object, index) => nested.has(object.id) ? [] : [ids[index]!]);
      store.updateBlock(frame, { childElementIds: { ...frame.props.childElementIds, ...Object.fromEntries(roots.map(id => [id, true])) } });
    }
    assertCurrent(host, runtime);
    assertTarget(host, runtime, target);
    return { runtime, host, baseline, delta: Y.encodeStateAsUpdate(store.spaceDoc, vector), ids, assets, committed: false, placement, source: identity, operationId: crypto.randomUUID(), target, laneId: lane?.id };
  } finally { workspace.dispose(); }
}

/** Reasons the insertion service can definitively reject before writing any board content. */
const rejectionMessages = new Map([
  ['TEMPLATE_BASELINE_CHANGED', 'The board changed before the item could be added.'],
  ['TEMPLATE_DELTA_MISMATCH', 'The board could not place this item.'],
  ['TEMPLATE_REVISION_CONFLICT', 'This item was updated. Open its latest preview.'],
  ['TEMPLATE_SOURCE_CHANGED', 'This item was updated. Reload the board to use its latest version.'],
  ['TEMPLATE_UNAVAILABLE', 'This item is no longer available. Choose another item.'],
  ['RESERVATION_REQUIRED', 'Editing access changed before the item could be added.'],
]);
export class TemplateInsertionRejected extends Error {}

export async function commitPreparedTemplateInsertion(prepared: PreparedTemplateInsertion, feedback: ReservationFeedback = 'canvas') {
  const { host, runtime } = prepared;
  assertCurrent(host, runtime);
  if (prepared.committed) throw new Error('This template insertion has already been applied.');
  await finishCanvasEditing(host);
  assertTarget(host, runtime, prepared.target);
  const targets = prepared.target ? [prepared.target.id] : prepared.laneId ? [prepared.laneId] : [];
  return withCanvasReservation(host, targets, true, async () => {
    assertCurrent(host, runtime);
    assertTarget(host, runtime, prepared.target);
    if (prepared.committed) throw new Error('This template insertion has already been applied.');
    if (!sameBytes(prepared.baseline, Y.encodeStateAsUpdate(host.store.spaceDoc))) {
      throw new TemplateInsertionRejected('The board changed before the item could be added.');
    }
    const apply = () => { prepared.committed = true; Y.applyUpdate(host.store.spaceDoc, prepared.delta, host.store.spaceDoc.clientID); };
    {
      const workspace = runtime.workspace as BoardWorkspace;
      await workspace.withInsertionEchoHeld(async () => {
        const live = workspace.live!; const headers = live.writeHeaders(prepared.operationId);
        const epoch = workspace.options.getRecoveryEpoch?.() ?? workspace.options.descriptor.recoveryEpoch;
        const bytes = Array.from(prepared.delta, byte => String.fromCharCode(byte)).join('');
        const body = { ...prepared.source, operationId: prepared.operationId, boardId: runtime.scope.boardId, docId: host.store.spaceDoc.guid, epoch,
          baseline: await digest(canonicalBaseline(prepared.baseline)), delta: btoa(bytes), ids: prepared.ids,
          connectionId: headers['X-Dali-Connection'], reservation: headers['X-Dali-Reservation'], ...(prepared.target ? { targetFrameId: prepared.target.id } : {}) };
        // Keep only the original identity across refresh; payloads remain in memory.
        const semanticDigest = await digest(new TextEncoder().encode(JSON.stringify([body.baseline,body.sourceDigest,body.delta,body.ids,body.connectionId,body.reservation,...(prepared.target ? [prepared.target.id] : [])])));
        const pending: TemplatePending = {version:1,accountId:runtime.scope.accountId,operationId:prepared.operationId,kind:'insert',targetId:body.boardId,docId:body.docId,epoch,sourceBoardId:body.templateId,sourceRevision:body.templateRevision,digest:semanticDigest};
        assertTarget(host, runtime, prepared.target);
        if (!await insertionStore.claim(pending)) throw new Error('Check the pending template insertion before inserting again.');
        assertCurrent(host,runtime);
        try { assertTarget(host, runtime, prepared.target); }
        catch (error) { await insertionStore.resolve(pending); throw error; }
        let result: unknown;
        try {
          const response = await fetch('/api/templates/insertions',{method:'POST',credentials:'same-origin',cache:'no-store',signal:workspace.options.signal,
            headers:{'Content-Type':'application/json','X-Dali-Request':'1','X-Dali-Account':runtime.scope.accountId,'X-Dali-Recovery-Epoch':epoch},body:JSON.stringify(body)});
          result = await readInsertionResponse(response);
          if (!response.ok) {
            const code = result && typeof result === 'object' && 'code' in result ? result.code : undefined;
            const reason = typeof code === 'string' && response.status >= 400 && response.status < 500 ? rejectionMessages.get(code) : undefined;
            if (reason) throw new TemplateInsertionRejected(reason);
            throw new Error('Template insertion was not confirmed. Check its original operation.');
          }
        } catch (error) {
          assertCurrent(host,runtime);
          // Fence a known rejection before allowing a new attempt. An unreadable
          // response may belong to a submission that is still in flight.
          result = await checkPendingTemplateInsertion(runtime, error instanceof TemplateInsertionRejected, pending);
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
    }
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
  }, true, feedback);
}
