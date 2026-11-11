import * as Y from 'yjs';
import { Text, type Store } from '@blocksuite/affine/store';
import { LayoutType, MindmapStyle } from '@blocksuite/affine/model';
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
export async function prepareTemplateInsertion(host: EditorHost, runtime: CanvasRuntime, source: TemplateEnvelope): Promise<PreparedTemplateInsertion> {
  assertCurrent(host, runtime);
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
    return { runtime, host, baseline, delta: Y.encodeStateAsUpdate(store.spaceDoc, vector), ids, assets, committed: false, placement };
  } finally { workspace.dispose(); }
}

export async function commitPreparedTemplateInsertion(prepared: PreparedTemplateInsertion) {
  const { host, runtime } = prepared;
  assertCurrent(host, runtime);
  if (prepared.committed) throw new Error('This template insertion has already been applied.');
  await finishCanvasEditing(host);
  // Board transport requires image acknowledgement before admitting references.
  for (const asset of prepared.assets) await runtime.workspace.blobSync.set(asset.key, asset.blob);
  return withCanvasReservation(host, [], true, () => {
    assertCurrent(host, runtime);
    if (prepared.committed || !sameBytes(prepared.baseline, Y.encodeStateAsUpdate(host.store.spaceDoc))) throw new Error('The board changed. Prepare the template again.');
    prepared.committed = true;
    Y.applyUpdate(host.store.spaceDoc, prepared.delta, host.store.spaceDoc.clientID);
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
    const bytes = new Uint8Array(await blob.arrayBuffer()); return { key: await assetKey(bytes), bytes, mime: 'image/png' as const };
  };
  const original = await image('#7047eb'); const processed = await image('#a37aff');
  const shape = (id: string, x: number, y: number, text: string) => ({ id, kind: 'shape' as const, props: { xywh: `[${x},${y},160,60]`, shapeType: 'rect', shapeStyle: 'General', filled: true, fillColor: '#eee8ff', strokeColor: '#211830', text: [{ insert: text, attributes: { bold: true } }] } });
  return { version: 1, serializer: 'blocksuite-0.22.4', assets: [original, processed], objects: [
    shape('first', 80, 80, 'Explore'), shape('second', 300, 80, 'Learn'),
    { id: 'group', kind: 'group', props: { children: { first: true, second: true }, title: 'Product exercise', xywh: '[80,80,380,60]' } },
    shape('root', 80, 240, 'Opportunity'), shape('child', 300, 240, 'Hidden finding'),
    { id: 'map', kind: 'mindmap', props: { xywh: '[80,240,380,60]', layoutType: LayoutType.RIGHT, style: MindmapStyle.ONE, children: { root: { index: 'a0', collapsed: true }, child: { index: 'a1', parent: 'root' } } } },
    { id: 'connector', kind: 'connector', props: { xywh: '[240,110,60,0]', source: { id: 'first', position: [1, 0.5] }, target: { id: 'second', position: [0, 0.5] }, mode: 0, stroke: '#211830', strokeWidth: 2 } },
    { id: 'frame', kind: 'affine:frame', props: { xywh: '[40,40,480,400]', title: [{ insert: 'Discovery', attributes: { bold: true } }], index: 'a0', childElementIds: { group: true, map: true, connector: true, image: true } } },
    { id: 'image', kind: 'affine:image', props: { xywh: '[80,340,64,64]', sourceId: processed.key, width: 32, height: 32, size: processed.bytes.length, index: 'a1' } },
    { id: 'edit', kind: 'djai:image-visual-edit', props: { imageId: 'image', sourceId: original.key, processedSourceId: processed.key, brightness: 20, contrast: 0, cropLeft: 0, cropTop: 0, cropRight: 0, cropBottom: 0, baseX: 80, baseY: 340, baseWidth: 64, baseHeight: 64, basePixelWidth: 32, basePixelHeight: 32, baseSize: original.bytes.length } },
  ] };
}
