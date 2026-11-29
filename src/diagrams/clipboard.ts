import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { Bound, getBoundWithRotation } from '@blocksuite/global/gfx';
import { canJoinLane, readDiagramMetadata, diagramMetadata, validDiagramOwner } from './metadata';
import { laneAtPoint, type LaneBounds } from './lane-geometry';

type Raw = Record<string, unknown>;
type Copy = {
  ids: Map<string, string>;
  owners: Map<string, string>;
  waiting: Map<string, string[]>;
};
const copies = new WeakMap<object, { copy: Copy; original: string }>();
type Point = [number, number];
const pastePoints = new WeakMap<EditorHost, Point>();

/** Native paste translates the complete payload's bounding box to the requested
 * center. Each independent shape joins the lane under its translated center. */
export function copyLaneDestinations(lanes: LaneBounds[], records: Raw[], point: Point) {
  const result = new Map<string,string>();
  if (!lanes.length || !records.some(row => row.type === 'shape')) return result;
  const nested = new Set<string>();
  const byId = new Map(records.map(row => [row.id, row]));
  const roots: {id: string; x: number; y: number}[] = [];
  let box: Bound | undefined;
  for (const row of records) {
    const block = typeof row.flavour === 'string';
    const props = block ? row.props as Raw : row;
    const children = props?.children ?? props?.childElementIds;
    if (children && typeof children === 'object') Object.keys(children).forEach(id => nested.add(id));
    if (typeof props?.xywh !== 'string') continue;
    const bound = Bound.deserialize(props.xywh);
    const rotated = !block && typeof props.rotate === 'number' && props.rotate
      ? Bound.from(getBoundWithRotation({ ...bound, rotate: props.rotate })) : bound;
    box = box ? box.unite(rotated) : rotated;
    if (row.type !== 'shape' || typeof row.id !== 'string') continue;
    const role = String(row.daliDiagramRole ?? 'shape');
    if (!canJoinLane(role) || validDiagramOwner(role, byId.get(row.daliDiagramOwner)?.daliDiagramRole)) continue;
    roots.push({id: row.id, x:bound.center[0], y:bound.center[1]});
  }
  if (!box) return result;
  const dx = point[0] - box.center[0], dy = point[1] - box.center[1];
  for (const root of roots) if (!nested.has(root.id)) {
    const lane = laneAtPoint(lanes,root.x+dx,root.y+dy);
    if (lane) result.set(root.id,lane.id);
  }
  return result;
}

/** Preserve the paste point while the native clipboard reads its asynchronous payload. */
export const admittedPastePoint = (host: EditorHost) => pastePoints.get(host);
export async function withPastePoint(host: EditorHost, point: Point, paste: () => Promise<void>) {
  pastePoints.set(host, point);
  try { await paste(); } finally { pastePoints.delete(host); }
}

/** Expand the source only while copying a local selection. Pasting never reads
 * other board objects to reconstruct missing clipboard data. */
export function diagramCopyClosure(host: EditorHost, records: Raw[]) {
  if (!records.some(row => row.daliDiagramRole)) return records;
  const surface = host.std.get(GfxControllerIdentifier).surface;
  if (!surface) return records;
  const ids = new Set(records.map(row => String(row.id)));
  const children = new Map<string, typeof surface.elementModels>();
  const connectors: typeof surface.elementModels = [];
  for (const model of surface.elementModels) {
    const metadata = readDiagramMetadata(model);
    if (metadata?.ownerId) {
      const owned = children.get(metadata.ownerId) ?? [];
      owned.push(model); children.set(metadata.ownerId, owned);
    } else if (model.type === 'connector') connectors.push(model);
  }
  const result = [...records];
  for (const parent of ids) {
    for (const child of children.get(parent) ?? []) {
      if (ids.has(child.id)) continue;
      if (child.isLocked()) throw new Error('A diagram member is locked.');
      ids.add(child.id); result.push(child.serialize());
    }
  }
  for (const connector of connectors) {
    if (ids.has(connector.id)) continue;
    const from = connector.yMap.get('source') as { id?: string }, to = connector.yMap.get('target') as { id?: string };
    if (from?.id && ids.has(from.id) && to?.id && ids.has(to.id)) result.push(connector.serialize());
  }
  return result;
}

/** The native clipboard generates fresh IDs as it converts each primitive.
 * Keep role data and rebuild ownership solely between members of this copy. */
export function prepareDiagramCopy(records: Raw[], destinations = new Map<string,string>()) {
  if (!destinations.size && !records.some(row => row.daliDiagramRole || row.daliDiagramOwner)) return records;
  const byId = new Map(records.map(row => [row.id, row]));
  const copy: Copy = { ids: new Map(), owners: new Map(), waiting: new Map() };
  return records.map(row => {
    const meta = diagramMetadata(row.daliDiagramRole, row.daliDiagramOwner);
    const original = String(row.id);
    const destination = destinations.get(original);
    if (!meta && !destination) return row;
    const record = { ...row };
    delete record.daliDiagramOwner;
    if (meta?.ownerId && validDiagramOwner(meta.role, byId.get(meta.ownerId)?.daliDiagramRole)) copy.owners.set(original, meta.ownerId);
    else if (destination) record.daliDiagramOwner = destination;
    copies.set(record, { copy, original });
    return record;
  });
}
export function createCopiedDiagramElement(host: EditorHost, record: object, create: () => string | undefined) {
  const context = copies.get(record);
  if (!context) return create();
  copies.delete(record);
  const { copy, original } = context;
  const owner = copy.owners.get(original);
  const ownerId = owner && copy.ids.get(owner);
  if (ownerId) Reflect.set(record, 'daliDiagramOwner', ownerId);
  const id = create();
  if (id) {
    copy.ids.set(original, id);
    if (owner && !ownerId) {
      const waiting = copy.waiting.get(owner) ?? [];
      waiting.push(id); copy.waiting.set(owner, waiting);
    }
    const surface = host.std.get(GfxControllerIdentifier).surface;
    for (const child of copy.waiting.get(original) ?? []) surface?.updateElement(child, { daliDiagramOwner: id });
    copy.waiting.delete(original);
  }
  return id;
}
