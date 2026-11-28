import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { readDiagramMetadata, diagramMetadata, validDiagramOwner } from './metadata';

type Raw = Record<string, unknown>;
type Copy = {
  ids: Map<string, string>;
  owners: Map<string, string>;
  waiting: Map<string, string[]>;
};
const copies = new WeakMap<object, { copy: Copy; original: string }>();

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
    } else if (metadata && model.type === 'connector') connectors.push(model);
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
export function prepareDiagramCopy(records: Raw[]) {
  if (!records.some(row => row.daliDiagramRole)) return records;
  const byId = new Map(records.map(row => [row.id, row]));
  const copy: Copy = { ids: new Map(), owners: new Map(), waiting: new Map() };
  return records.map(row => {
    const meta = diagramMetadata(row.daliDiagramRole, row.daliDiagramOwner);
    if (!meta) return row;
    const original = String(row.id);
    const record = { ...row };
    delete record.daliDiagramOwner;
    if (meta.ownerId && validDiagramOwner(meta.role, byId.get(meta.ownerId)?.daliDiagramRole)) copy.owners.set(original, meta.ownerId);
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
