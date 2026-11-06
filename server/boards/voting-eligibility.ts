import * as Y from 'yjs';
import { validateMindmapState } from '../../src/canvas/mindmap-state.js';
import { classicalShapes } from '../../src/canvas/classical-shape-geometry.js';

export type VotingCard = { id: string; label: string; kind: 'Sticky note' | 'Shape' | 'Mind-map topic' };
const shapeTypes = new Set(['rect', 'ellipse', 'diamond', 'triangle', ...classicalShapes.map(shape => shape.id)]);
export const votingIdentity = (id: unknown): id is string => typeof id === 'string' && id.length > 0 && id.length <= 256 && !id.startsWith('$dali:');
/** Frozen cards survive text/geometry edits and local visibility changes. */
export function existingVotingCards(doc: Y.Doc): Set<string> {
  const ids = new Set<string>();
  for (const [id, block] of doc.getMap<Y.Map<unknown>>('blocks')) {
    if (!(block instanceof Y.Map)) continue;
    if (block.get('sys:flavour') === 'affine:note' && block.get('sys:id') === id) ids.add(id);
    if (block.get('sys:flavour') !== 'affine:surface') continue;
    const box = block.get('prop:elements');
    const elements = box instanceof Y.Map ? box.get('value') : undefined;
    if (!(elements instanceof Y.Map)) continue;
    for (const [key, model] of elements) if (model instanceof Y.Map && model.get('id') === key && model.get('type') === 'shape') ids.add(key);
  }
  return ids;
}
function bounds(value: unknown): number[] | null {
  try {
    const v: unknown = typeof value === 'string' ? JSON.parse(value) : null;
    return Array.isArray(v) && v.length === 4 && v.every(Number.isFinite) && v[2] >= 0 && v[3] >= 0 ? v : null;
  } catch { return null; }
}
function text(value: unknown): string {
  return value instanceof Y.Text ? value.toDelta().map((part: { insert: unknown }) => typeof part.insert === 'string' ? part.insert : '').join('').trim().slice(0, 4000) : '';
}
/** Exact committed native identities; no container expansion or local visibility filtering. */
export function votingCards(doc: Y.Doc, frozen: ReadonlySet<string> = new Set()): Map<string, VotingCard> {
  const result = new Map<string, VotingCard>();
  const blocks = doc.getMap<Y.Map<unknown>>('blocks'), elements = new Map<string, Y.Map<unknown>>(), topics = new Set<string>();
  try {
    for (const block of blocks.values()) {
      if (!(block instanceof Y.Map)) return result;
      if (block.get('sys:flavour') !== 'affine:surface') continue;
      const box = block.get('prop:elements');
      const value = box instanceof Y.Map ? box.get('value') : undefined;
      if (!(value instanceof Y.Map)) return result;
      for (const [id, model] of value) {
        if (!(model instanceof Y.Map) || elements.has(id) || blocks.has(id)) return result;
        elements.set(id, model);
      }
    }
    for (const [mapId, model] of elements) {
      if (model.get('type') !== 'mindmap') continue;
      if (!votingIdentity(mapId)) return result;
      const children = model.get('children');
      if (!(children instanceof Y.Map)) return result;
      const tree = validateMindmapState([...children].map(([id, raw]) => {
        const shape = elements.get(id), detail = raw instanceof Y.Map ? raw.toJSON() : raw;
        if (!votingIdentity(id) || topics.has(id) || shape?.get('type') !== 'shape' || !detail || typeof detail !== 'object' || Array.isArray(detail)) throw new Error('Invalid topic');
        topics.add(id);
        const geometry = bounds(shape.get('xywh'));
        if (!geometry || typeof detail.index !== 'string') throw new Error('Invalid topic geometry');
        return { ...detail, id, index: detail.index, bounds: geometry };
      }));
      if ([...tree.depth.values()].some(depth => depth > 128)) return result;
    }
    for (const [id, block] of blocks) {
      if (!votingIdentity(id) || block.get('sys:id') !== id || block.get('sys:flavour') !== 'affine:note' || !bounds(block.get('prop:xywh'))) continue;
      const children = block.get('sys:children');
      if (!(children instanceof Y.Array)) continue;
      const visited = new Set<string>();
      const labelParts: string[] = [];
      const queue: unknown[] = children.toArray();
      for (let i = 0; i < queue.length; i++) {
        const childId = queue[i];
        if (!votingIdentity(childId) || visited.has(childId)) throw new Error('Invalid note child');
        visited.add(childId);
        const child = blocks.get(childId);
        if (!(child instanceof Y.Map) || child.get('sys:id') !== childId || !['affine:paragraph', 'affine:list'].includes(child.get('sys:flavour') as string)) throw new Error('Invalid note text');
        labelParts.push(text(child.get('prop:text')));
        const nested = child.get('sys:children');
        if (!(nested instanceof Y.Array)) throw new Error('Invalid note children');
        queue.push(...nested.toArray());
      }
      result.set(id, { id, kind: 'Sticky note', label: labelParts.join('\n').trim().slice(0, 4000) || 'Untitled sticky note' });
    }
    for (const [id, model] of elements) {
      if (!votingIdentity(id) || model.get('id') !== id || model.get('type') !== 'shape' || !shapeTypes.has(model.get('shapeType') as string) || !bounds(model.get('xywh'))) continue;
      const label = text(model.get('text')), topic = topics.has(id);
      if (!label && !topic && !frozen.has(id)) continue;
      result.set(id, { id, kind: topic ? 'Mind-map topic' : 'Shape', label: label || (topic ? 'Untitled topic' : 'Untitled shape') });
    }
    return result;
  } catch { return new Map(); }
}
