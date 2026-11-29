import * as Y from 'yjs';
import type { EditorHost } from '@blocksuite/affine/std';
import { DefaultTool, EdgelessCRUDIdentifier, isNoteBlock } from '@blocksuite/affine-block-surface';
import { GfxControllerIdentifier, isPrimitiveModel, type GfxModel } from '@blocksuite/affine/std/gfx';
import { Bound } from '@blocksuite/global/gfx';
import { ConnectorElementModel, ShapeElementModel } from '@blocksuite/affine/model';
import { withCanvasReservation } from '../canvas/account/reservations';
import type { CanvasRuntime } from '../canvas/runtime';
import { accessScopeCurrent } from '../canvas/account/mutation-guard';
import { diagramConnectorStyle, readDiagramMetadata } from './metadata';
import { umlActorPort } from './uml-actor';
import { changedDiagramItem, laneSnapshot, planDiagramEdit, type DiagramEdit, type DiagramObject } from './edit-plan';

export type { DiagramEdit, DiagramObject } from './edit-plan';
type Native = ShapeElementModel | ConnectorElementModel;
const contexts = new WeakMap<EditorHost, CanvasRuntime>();
export function bindDiagramRuntime(host: EditorHost, runtime: CanvasRuntime) {
  contexts.set(host, runtime);
  return () => { if (contexts.get(host) === runtime) contexts.delete(host); };
}
function ensureWritable(host: EditorHost) {
  const runtime = contexts.get(host);
  if (!host.isConnected || host.store.readonly || (runtime && !accessScopeCurrent(runtime.scope, true)))
    throw new Error('Editing permission is required to change diagrams.');
  if (runtime?.workspace.live && (!runtime.workspace.live.connected || !runtime.workspace.live.canEdit))
    throw new Error('Reconnect to change diagrams.');
}
const native = (model: unknown): model is Native => model instanceof ShapeElementModel || model instanceof ConnectorElementModel;
function graph(host: EditorHost, includeExternal = true): DiagramObject[] {
  const gfx = host.std.get(GfxControllerIdentifier);
  const selected = new Set(gfx.selection.selectedIds);
  const rows: DiagramObject[] = [];
  for (const model of includeExternal ? gfx.gfxElements : gfx.layer.canvasElements) {
    const meta = readDiagramMetadata(model);
    if (!meta && !includeExternal) continue;
    const line = model instanceof ConnectorElementModel;
    const role = meta?.role ?? (isPrimitiveModel(model) ? model.type : model.flavour);
    const label = native(model) ? model.text?.toString() ?? '' : '';
    rows.push({ id: model.id, family: meta?.family ?? '', role, ownerId: meta?.ownerId, nativeParent:model.group?.id,
      label, displayName: label || role.replaceAll('-', ' '), selected: selected.has(model.id), x: model.x, y: model.y,
      w: model.w, h: model.h, rotate: model.rotate, connector: line, external: !meta, sourceId: line ? model.source.id : undefined, targetId: line ? model.target.id : undefined });
  }
  return rows;
}
export function listDiagramObjects(host: EditorHost): DiagramObject[] {
  const rows = graph(host, false);
  const counts = new Map<string, number>();
  const key = (n: DiagramObject) => n.displayName;
  for (const n of rows) counts.set(key(n), (counts.get(key(n)) ?? 0) + 1);
  const seen = new Map<string, number>();
  return rows.map(n => {
    const k = key(n);
    if (counts.get(k) === 1) return n;
    const ordinal = (seen.get(k) ?? 0) + 1;
    seen.set(k, ordinal);
    return { ...n, displayName: n.displayName + ' (' + ordinal + ')' };
  });
}
export const diagramSelectionRows = (host: EditorHost) => graph(host);
export function subscribeDiagramObjects(host: EditorHost, callback: () => void) {
  const gfx = host.std.get(GfxControllerIdentifier);
  let frame = 0;
  const notify = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; callback(); }); };
  host.store.spaceDoc.on('update', notify);
  const selection = gfx.selection.slots.updated.subscribe(notify);
  return () => { cancelAnimationFrame(frame); host.store.spaceDoc.off('update', notify); selection.unsubscribe(); };
}
export function selectDiagramObject(host: EditorHost, id: string) {
  const gfx = host.std.get(GfxControllerIdentifier);
  const model = gfx.getElementById(id);
  if (!(model instanceof ShapeElementModel) && !readDiagramMetadata(model)) return;
  gfx.tool.setTool(DefaultTool);
  gfx.selection.set({ elements: [id], editing: false });
}
export function laneRemovalSnapshot(host: EditorHost, id: string, alsoDelete?: string[]) { return laneSnapshot(graph(host, !!alsoDelete?.length), id, alsoDelete); }
export function highlightDiagramTarget(host: EditorHost, id?: string | null) {
  host.dispatchEvent(new CustomEvent('dali:diagram-target', { detail: { id } }));
}

type Point = [number, number];
type Ports = { source: { id: string; position: Point }; target: { id: string; position: Point } };
function connectorPorts(source: GfxModel, target: GfxModel, old?: ConnectorElementModel): Ports {
  const dx = target.x + target.w / 2 - source.x - source.w / 2, dy = target.y + target.h / 2 - source.y - source.h / 2;
  const horizontal = Math.abs(dx) >= Math.abs(dy);
  const port = (model: GfxModel, first: boolean, previous?: ConnectorElementModel['source']): Point => {
    const side: Point = horizontal ? [(dx >= 0) === first ? 1 : 0, 0.5] : [0.5, (dy >= 0) === first ? 1 : 0];
    if (model instanceof ShapeElementModel && readDiagramMetadata(model)?.role === 'uml-actor') {
      return previous?.id === model.id && previous.position ? previous.position : umlActorPort(model, side);
    }
    return previous?.position ?? side;
  };
  return {
    source: { id: source.id, position: port(source, true, old?.source) },
    target: { id: target.id, position: port(target, false, old?.target) },
  };
}
function writeLabel(model: Native, label: string) {
  if (!model.text) { model.text = new Y.Text(label); return; }
  const text = model.text;
  text.delete(0, text.length);
  text.insert(0, label);
}
// Keep the exact submitted CRDT change in memory. The board journal owns durable recovery.
const uncertainEdits = new WeakMap<EditorHost, Uint8Array>();
export function hasUncertainDiagramEdit(host: EditorHost) { return uncertainEdits.has(host); }
export async function checkUncertainDiagramEdit(host: EditorHost) {
  const delta = uncertainEdits.get(host);
  if (!delta) return true;
  ensureWritable(host);
  const runtime = contexts.get(host);
  if (!runtime) throw new Error('Open the original board to check this change.');
  const board = encodeURIComponent(runtime.scope.boardId), content = encodeURIComponent(runtime.descriptor.contentDocId);
  const response = await fetch(`/api/boards/${board}/docs/${content}/pull`, {
    method: 'POST', credentials: 'same-origin', cache: 'no-store',
    headers: { 'X-Dali-Request': '1', 'X-Dali-Account': runtime.scope.accountId, 'Content-Type': 'application/octet-stream' },
    body: new Uint8Array([0]),
  });
  if (!response.ok) throw new Error('The original diagram change could not be checked.');
  const bytes = new Uint8Array(await response.arrayBuffer());
  ensureWritable(host);
  if (contexts.get(host) !== runtime) throw new Error('Open the original board to check this change.');
  const remote = new Y.Doc();
  try {
    Y.applyUpdate(remote, bytes);
    if (remote.store.pendingStructs || remote.store.pendingDs || !Y.snapshotContainsUpdate(Y.snapshot(remote), delta)) return false;
    uncertainEdits.delete(host);
    host.dispatchEvent(new CustomEvent('dali:diagram-edit-pending'));
    return true;
  } finally { remote.destroy(); }
}
const changesInFlight = new WeakSet<EditorHost>();
export async function applyDiagramEdit(host: EditorHost, cmd: DiagramEdit): Promise<void> {
  ensureWritable(host);
  if (uncertainEdits.has(host)) throw new Error('Check the previous diagram change before applying another edit.');
  if (changesInFlight.has(host)) throw new Error('Applying diagram change…');
  const gfx = host.std.get(GfxControllerIdentifier);
  const plan = planDiagramEdit(graph(host), cmd);
  const resolve = (id: string): GfxModel => {
    const model = gfx.getElementById<GfxModel>(id);
    if (!model || !('elementBound' in model)) throw new Error('This target is no longer available. Choose another target.');
    if (model.isLocked()) throw new Error('Unlock this object before changing the diagram.');
    return model;
  };
  const identities = new Map(plan.ids.map(id => [id, resolve(id)]));
  const surface = gfx.surface;
  if (!surface) throw new Error('The diagram surface is unavailable.');
  const submitted: Uint8Array[] = [];
  const observe = (update: Uint8Array) => { submitted.push(new Uint8Array(update)); };
  changesInFlight.add(host);
  try {
    await withCanvasReservation(host, plan.ids, plan.additions.length > 0, () => {
      ensureWritable(host);
      const current = planDiagramEdit(graph(host), cmd);
      if (current.stamp !== plan.stamp || plan.ids.some(id => resolve(id) !== identities.get(id))) throw new Error(changedDiagramItem);
      host.store.captureSync();
      let created: string | undefined;
      host.store.spaceDoc.on('update', observe);
      try {
        host.store.transact(() => {
          for (const patch of plan.patches) {
            const model = identities.get(patch.id)!;
            if (patch.bounds) {
              if (model instanceof ConnectorElementModel) model.moveTo(new Bound(...patch.bounds));
              else host.std.get(EdgelessCRUDIdentifier).updateElement(model.id, {xywh: JSON.stringify(patch.bounds)});
            }
            if ('owner' in patch && native(model)) {
              if (patch.owner) model.yMap.set('daliDiagramOwner', patch.owner);
              else model.yMap.delete('daliDiagramOwner');
            }
            if (patch.label !== undefined && native(model)) writeLabel(model, patch.label);
            if (patch.endpoints && model instanceof ConnectorElementModel) {
              const [a, b] = patch.endpoints, ports = connectorPorts(identities.get(a)!, identities.get(b)!, model);
              model.source = ports.source; model.target = ports.target;
            }
          }
          for (const item of plan.additions) {
            const data: Record<string, unknown> = { daliDiagramRole: item.role, index: gfx.layer.generateIndex(item.role === 'lane') };
            if (item.owner) data.daliDiagramOwner = item.owner;
            if (item.endpoints) {
              const [a, b] = item.endpoints;
              created = surface.addElement({ type: 'connector', ...data,
                ...connectorPorts(identities.get(a)!, identities.get(b)!), mode: 0, stroke: '#65518C', strokeWidth: 2,
                ...diagramConnectorStyle(item.role), text: new Y.Text(item.label) });
            } else {
              const reference = item.prototype ? identities.get(item.prototype) : undefined;
              const style: Record<string, unknown> = {};
              if (reference instanceof ShapeElementModel) {
                for (const field of ['shapeType','shapeStyle','strokeColor','strokeWidth','strokeStyle','filled','fillColor','radius','color','fontSize','fontFamily','fontWeight','textHorizontalAlign','textVerticalAlign','textAlign','padding'] as const)
                  style[field] = reference[field];
              }
              created = surface.addElement({ type: 'shape', ...data, ...style, xywh: JSON.stringify(item.bounds), text: new Y.Text(item.label) });
            }
          }
          // Remove arrows before their endpoints to avoid committing a native detachment as a separate edit.
          const deletions = plan.removed.map(id => identities.get(id)!);
          for (const model of deletions.filter(n => n instanceof ConnectorElementModel)) surface.deleteElement(model.id);
          for (const model of deletions.filter(n => !(n instanceof ConnectorElementModel))) {
            if (!isNoteBlock(model) || (gfx.doc.root?.children.length ?? 0) > 1) gfx.deleteElement(model.id);
          }
        });
      } finally { host.store.spaceDoc.off('update', observe); host.store.captureSync(); }
      if (created && cmd.type !== 'add-section') gfx.selection.set({ elements: [created], editing: false });
      else if (plan.removed.length) gfx.selection.set({ elements: gfx.selection.selectedIds.filter(id => !plan.removed.includes(id)), editing: false });
    }, true, 'caller');
  } catch (error) {
    if (submitted.length) {
      uncertainEdits.set(host, Y.mergeUpdates(submitted));
      host.dispatchEvent(new CustomEvent('dali:diagram-edit-pending'));
      throw new Error('Checking whether the diagram change was applied…', { cause: error });
    }
    throw error;
  } finally { changesInFlight.delete(host); }
}
