import { validateChart } from '../../src/gantt/model.js';
import * as Y from 'yjs';
import { diagramMetadata, isDiagramConnector, validDiagramOwner } from '../../src/diagrams/metadata.js';
import { validateMindmapState, type MindmapTopicSnapshot } from '../../src/canvas/mindmap-state.js';
function nativeValue(value: unknown): unknown {
  if (value instanceof Y.Text) return value.toDelta().map((part: { insert: unknown; attributes?: Record<string, unknown> }) => ({ ...part, insert: nativeValue(part.insert) }));
  if (value instanceof Y.Map) return Object.fromEntries([...value.entries()].map(([key, child]) => [key, nativeValue(child)]));
  if (value instanceof Y.Array) return value.toArray().map(nativeValue);
  if (value instanceof Y.AbstractType || value instanceof Y.Doc) throw new Error('Unsupported native type');
  if (Array.isArray(value)) return value.map(nativeValue);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, nativeValue(child)]));
  return value;
}
const stable = (value: unknown): string => JSON.stringify(value, (_key, item: unknown) => item && typeof item === 'object' && !Array.isArray(item)
  ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b))) : item);
const without = (object: Record<string, unknown>, ...keys: string[]) => Object.fromEntries(Object.entries(object).filter(([name]) => !keys.includes(name)));
type NativeObject = Record<string, unknown>;
type NativeSnapshot = { objects: Map<string, NativeObject>; parents: Map<string, string>; roots: Record<string, unknown>; metadata: unknown; rootChildren: Record<string, string[]> };
const surfaceTypes = new Set(['shape', 'text', 'brush', 'connector', 'group', 'mindmap']);
const blockTypes = new Set(['affine:note', 'affine:frame', 'affine:image', 'affine:edgeless-text', 'affine:paragraph', 'affine:list', 'djai:image-visual-edit']);
const canvasContainer = (object?: NativeObject) => object?.type === 'group' || object?.type === 'mindmap' || object?.['sys:flavour'] === 'affine:frame';
const children = (object?: NativeObject): string[] => {
  if (!object) return [];
  const values = object.type === 'group' || object.type === 'mindmap' ? Object.keys((object.children ?? {}) as object)
    : object['sys:flavour'] === 'affine:frame' ? Object.keys((object['prop:childElementIds'] ?? {}) as object) : object['sys:children'] ?? [];
  if (!Array.isArray(values) || values.some(value => typeof value !== 'string')) throw new Error('Invalid children');
  return values;
};
function snapshot(doc: Y.Doc): NativeSnapshot {
  const blocks = nativeValue(doc.getMap('blocks')) as Record<string, NativeObject>;
  const result: NativeSnapshot = { objects: new Map(), parents: new Map(), roots: {}, metadata: nativeValue(doc.getMap('meta')), rootChildren: {} };
  const add = (id: string, object: NativeObject) => {
    if (result.objects.has(id) || result.roots[id]) throw new Error('Duplicate native identifier');
    result.objects.set(id, object);
  };
  for (const [id, block] of Object.entries(blocks)) {
    if (result.objects.has(id)) throw new Error('Duplicate native identifier');
    if (block['sys:flavour'] === 'affine:surface') {
      const box = block['prop:elements'] as NativeObject;
      if (!box || !box.value || typeof box.value !== 'object') throw new Error('Invalid native container');
      result.roots[id] = { ...without(block, 'prop:elements', 'sys:children'), container: without(box, 'value') };
      result.rootChildren[id] = children(block);
      for (const [elementId, element] of Object.entries(box.value as Record<string, NativeObject>)) add(elementId, element);
    } else if (block['sys:flavour'] === 'affine:page') {
      result.roots[id] = without(block, 'sys:children'); result.rootChildren[id] = children(block);
    } else add(id, block);
  }
  if (result.objects.size > 10000) throw new Error('Too many native objects');
  // Validate every native map, including unchanged maps in a text-only update.
  // A surface map owns its topics through children records, whose parent links
  // describe the topic tree rather than the ordinary group/container hierarchy.
  const claimedTopics = new Set<string>();
  for (const object of result.objects.values()) if (object.type === 'mindmap') {
    if (!object.children || typeof object.children !== 'object' || Array.isArray(object.children)) throw new Error('Invalid mind-map children');
    const topics: MindmapTopicSnapshot[] = Object.entries(object.children).map(([id, detail]) => {
      const shape = result.objects.get(id);
      if (claimedTopics.has(id) || shape?.type !== 'shape' || !detail || typeof detail !== 'object' || Array.isArray(detail)) throw new Error('Invalid mind-map topic');
      claimedTopics.add(id);
      const fields = detail as Record<string, unknown>;
      if (fields.parent !== undefined && typeof fields.parent !== 'string') throw new Error('Invalid mind-map parent');
      return { ...fields, id, bounds: JSON.parse(shape.xywh as string) } as MindmapTopicSnapshot;
    });
    const tree = validateMindmapState(topics);
    if ([...tree.depth.values()].some(depth => depth > 128)) throw new Error('Mind map is too deeply nested');
  }
  for (const [id, object] of result.objects) {
    validateChart(object.type, object);
    if (id.startsWith('$dali:')) throw new Error('Reserved object identifier');
    if ('daliDiagramRole' in object || 'daliDiagramOwner' in object) {
      const diagram = diagramMetadata(object.daliDiagramRole, object.daliDiagramOwner);
      if (!diagram || object.type !== (isDiagramConnector(diagram.role) ? 'connector' : 'shape')) throw new Error('Invalid diagram symbol');
      if ('daliDiagramOwner' in object && (!diagram.ownerId || !validDiagramOwner(diagram.role, result.objects.get(diagram.ownerId)?.daliDiagramRole)))
        throw new Error('Invalid diagram membership');
    }
    for (const child of children(object)) {
      if (!result.objects.has(child)) throw new Error('Missing native child');
      if (result.parents.has(child)) throw new Error('Ambiguous parent');
      result.parents.set(child, id);
    }
  }
  const checked = new Set<string>();
  for (const id of result.objects.keys()) {
    const path = new Set<string>(); let current: string | undefined = id;
    while (current && !checked.has(current)) {
      if (path.has(current)) throw new Error('Cyclic native group');
      path.add(current); current = result.parents.get(current);
    }
    for (const entry of path) checked.add(entry);
  }
  return result;
}
function descendants(state: NativeSnapshot, id: string, affected: Set<string>, visiting = new Set<string>()) {
  if (visiting.has(id)) throw new Error('Cyclic native group');
  visiting.add(id); affected.add(id);
  for (const child of children(state.objects.get(id))) descendants(state, child, affected, visiting);
  visiting.delete(id);
}
function valid(object: NativeObject | undefined) {
  if (!object) return true;
  if (typeof object.type === 'string' ? !surfaceTypes.has(object.type) : !blockTypes.has(object['sys:flavour'] as string)) return false;
  const encoded = object.xywh ?? object['prop:xywh'];
  if (encoded !== undefined) {
    let bounds: unknown; try { bounds = JSON.parse(encoded as string); } catch { return false; }
    if (!Array.isArray(bounds) || bounds.length !== 4 || !bounds.every(Number.isFinite) || bounds[2] < 0 || bounds[3] < 0) return false;
  }
  return true;
}
/** Isolated native candidate comparison; rich-text attributes remain visible. */
export function changedNativeObjects(before: Y.Doc, after: Y.Doc): string[] | null {
  try {
    const old = snapshot(before); const next = snapshot(after); const affected = new Set<string>();
    if (stable(old.roots) !== stable(next.roots)) return null;
    if (stable(old.metadata) !== stable(next.metadata)) affected.add('$dali:metadata');
    const all = new Set([...old.objects.keys(), ...next.objects.keys()]);
    for (const id of all) {
      const previous = old.objects.get(id); const current = next.objects.get(id);
      if (stable(previous) === stable(current)) continue;
      if (!valid(previous) || !valid(current) || (previous && current && (previous.type !== current.type || previous['sys:flavour'] !== current['sys:flavour']))) return null;
      affected.add(id);
      if (previous?.daliDiagramOwner !== current?.daliDiagramOwner) {
        for (const owner of [previous?.daliDiagramOwner, current?.daliDiagramOwner]) if (typeof owner === 'string') affected.add(owner);
      }
      if (children(previous).length || children(current).length) { descendants(old, id, affected); descendants(next, id, affected); }
      // Text blocks are part of the note/text object rather than independently editable canvas objects.
      for (const state of [old, next]) {
        let parent = state.parents.get(id); const seen = new Set<string>();
        while (parent && !seen.has(parent)) {
          seen.add(parent); const container = state.objects.get(parent);
          if (canvasContainer(container) && old.parents.get(id) === next.parents.get(id)) break;
          affected.add(parent); parent = state.parents.get(parent);
        }
      }
      if (previous?.['sys:flavour'] === 'djai:image-visual-edit' || current?.['sys:flavour'] === 'djai:image-visual-edit') {
        for (const [state, adjustment] of [[old, previous], [next, current]] as const) {
          if (!adjustment) continue;
          const owner = adjustment['prop:imageId'];
          if (typeof owner !== 'string' || state.objects.get(owner)?.['sys:flavour'] !== 'affine:image') return null;
          affected.add(owner);
        }
      }
      if (previous?.type === 'connector' || current?.type === 'connector') {
        if (stable(previous?.source) !== stable(current?.source) || stable(previous?.target) !== stable(current?.target)) {
          for (const object of [previous, current]) for (const end of ['source', 'target']) {
            const endpoint = object?.[end] as { id?: unknown } | undefined;
            if (typeof endpoint?.id === 'string') affected.add(endpoint.id);
          }
        }
      }
    }
    for (const rootId of new Set([...Object.keys(old.rootChildren), ...Object.keys(next.rootChildren)])) {
      const previous = old.rootChildren[rootId] ?? []; const current = next.rootChildren[rootId] ?? [];
      if (stable(previous) === stable(current)) continue;
      const membershipChanged = [...new Set([...previous, ...current])].filter(id => previous.includes(id) !== current.includes(id));
      if (membershipChanged.length) membershipChanged.forEach(id => affected.add(id)); else affected.add('$dali:metadata');
    }
    for (const id of affected) if (id !== '$dali:metadata' && ((!old.objects.has(id) && !next.objects.has(id)) || !valid(old.objects.get(id)) || !valid(next.objects.get(id)))) return null;
    return [...affected].sort();
  } catch { return null; }
}

/** Shared dependency discovery; the server still derives effects independently at commit. */
export function nativeReservationTargets(doc: Y.Doc, ids: string[], structural = false): string[] | null {
  try {
    const state = snapshot(doc); const affected = new Set<string>();
    for (const id of ids) {
      if (!state.objects.has(id) || !valid(state.objects.get(id))) return null;
      descendants(state, id, affected);
      const owner = state.objects.get(id)?.daliDiagramOwner;
      if (structural && typeof owner === 'string') affected.add(owner);
      let parent = state.parents.get(id); const visited = new Set<string>();
      while (parent) {
        if (visited.has(parent)) return null; visited.add(parent);
        const object = state.objects.get(parent);
        if (canvasContainer(object) && !structural) break;
        descendants(state, parent, affected); parent = state.parents.get(parent);
      }
    }
    // Diagram owners are editable symbols themselves, independent of native group membership.
    // Structural native commands such as Cut and the eraser must claim the complete owned graph.
    if (structural) {
      const byOwner = new Map<string, string[]>();
      for (const [id, object] of state.objects) if (typeof object.daliDiagramOwner === 'string') {
        const members = byOwner.get(object.daliDiagramOwner) ?? [];
        members.push(id); byOwner.set(object.daliDiagramOwner, members);
      }
      const queue = [...ids], visited = new Set<string>();
      while (queue.length) {
        const id = queue.pop()!;
        if (visited.has(id)) continue;
        visited.add(id);
        for (const member of byOwner.get(id) ?? []) { affected.add(member); queue.push(member); }
      }
    }
    // Given a connector, include its endpoints. Given a shape, include its attached
    // connectors. Derived dependencies must not grow with a native map's iteration order.
    const connectorSeeds = new Set(affected);
    for (const [id, object] of state.objects) if (object.type === 'connector') {
      const endpoints = [object.source, object.target].map(endpoint => (endpoint as { id?: unknown } | undefined)?.id).filter((id): id is string => typeof id === 'string');
      if (connectorSeeds.has(id)) endpoints.forEach(endpoint => affected.add(endpoint));
      else if (endpoints.some(endpoint => connectorSeeds.has(endpoint))) affected.add(id);
    }
    for (const [id, object] of state.objects) if (object['sys:flavour'] === 'djai:image-visual-edit') {
      const owner = object['prop:imageId'];
      if (affected.has(id) || (typeof owner === 'string' && affected.has(owner))) {
        if (typeof owner !== 'string' || state.objects.get(owner)?.['sys:flavour'] !== 'affine:image') return null;
        affected.add(id); affected.add(owner);
      }
    }
    if ([...affected].some(id => !valid(state.objects.get(id)))) return null;
    return [...affected].sort();
  } catch { return null; }
}

export function nativeObjectIds(doc: Y.Doc): Set<string> { return new Set(snapshot(doc).objects.keys()); }

export type NativeProperty = { objectId: string; property: string };
export type NativeChanges = { objectIds: string[]; properties: NativeProperty[] };
const structuralProperties = new Set(['children', 'sys:children', 'prop:childElementIds', 'source', 'target', 'prop:imageId']);

/** Derive committed paths from native update events, including same-value ABA.
 * The supplied candidate starts from the authoritative `before` snapshot.
 * Neither paths nor values supplied separately by a browser grant authority.
 */
export function applyNativeUpdate(before: Y.Doc, candidate: Y.Doc, update: Uint8Array, directlyWritten?: Set<string>): NativeChanges | null {
  const old = snapshot(before);
  const effects = new Map<string, Set<string>>(); const rootChildren = new Set<string>();
  let supported = true; let structural = false;
  const add = (objectId: string, property: string) => {
    if (!property || property.length > 256 || (property.startsWith('$dali:') && property !== '$dali:parent')) { supported = false; return; }
    const properties = effects.get(objectId) ?? new Set<string>();
    if (property === '*') { properties.clear(); properties.add('*'); }
    else if (!properties.has('*')) properties.add(property);
    effects.set(objectId, properties);
    if (property === '*' || structuralProperties.has(property)) structural = true;
  };
  const property = (id: string, key: unknown) => {
    if (typeof key !== 'string' || key === '*' || key.startsWith('$dali:')) { supported = false; return; }
    add(id, key);
  };
  const native = (id: string, tail: (string | number)[], event: unknown) => {
    if (tail.length) { property(id, tail[0]); return; }
    if (!(event instanceof Y.YMapEvent)) { supported = false; return; }
    for (const key of event.keysChanged) property(id, key);
  };
  const blocks = candidate.getMap('blocks'); const meta = candidate.getMap('meta');
  const observeBlocks = (events: Y.YEvent<Y.AbstractType<unknown>>[]) => {
    for (const event of events) {
      const [id, ...tail] = event.path;
      if (id === undefined) {
        if (!(event instanceof Y.YMapEvent)) { supported = false; continue; }
        for (const key of event.keysChanged) {
          const current = blocks.get(key);
          const flavour = current instanceof Y.Map ? current.get('sys:flavour') : undefined;
          if (old.roots[key] || flavour === 'affine:page' || flavour === 'affine:surface') supported = false;
          else add(key, '*');
        }
      } else if (typeof id !== 'string') supported = false;
      else if (old.roots[id]) {
        if (tail[0] === 'sys:children') rootChildren.add(id);
        else if (!tail.length && event instanceof Y.YMapEvent && [...event.keysChanged].every(key => key === 'sys:children')) rootChildren.add(id);
        else if (tail[0] === 'prop:elements' && tail[1] === 'value') {
          const elementId = tail[2];
          if (typeof elementId === 'string') native(elementId, tail.slice(3), event);
          else if (tail.length === 2 && event instanceof Y.YMapEvent) for (const key of event.keysChanged) add(key, '*');
          else supported = false;
        } else supported = false;
      } else native(id, tail, event);
    }
  };
  const observeMeta = () => { add('$dali:metadata', '*'); };
  blocks.observeDeep(observeBlocks); meta.observeDeep(observeMeta);
  try { Y.applyUpdate(candidate, update); }
  finally { blocks.unobserveDeep(observeBlocks); meta.unobserveDeep(observeMeta); }
  try {
    const next = snapshot(candidate); const semantic = changedNativeObjects(before, candidate);
    if (!supported || !semantic) return null;
    for (const id of rootChildren) {
      const previous = old.rootChildren[id] ?? []; const current = next.rootChildren[id] ?? [];
      const changed = [...new Set([...previous, ...current])].filter(child => previous.includes(child) !== current.includes(child));
      if (!changed.length) add('$dali:metadata', '*');
      else for (const child of changed) { add(child, '*'); structural = true; }
    }
    const objectIds = new Set(semantic);
    for (const id of effects.keys()) {
      directlyWritten?.add(id);
      objectIds.add(id);
      if (id === '$dali:metadata') continue;
      if (!old.objects.has(id) && !next.objects.has(id)) return null;
      // Same-value writes may have no semantic delta, but still need the
      // owning note/image/connector dependencies and a valid native object.
      for (const [doc, state] of [[before, old], [candidate, next]] as const) if (state.objects.has(id)) {
        const dependencies = nativeReservationTargets(doc, [id]);
        if (!dependencies) return null;
        dependencies.forEach(dependency => objectIds.add(dependency));
      }
    }
    if (structural) for (const id of objectIds) add(id, '*');
    return { objectIds: [...objectIds].sort(), properties: [...effects].sort(([a], [b]) => a.localeCompare(b))
      .flatMap(([objectId, properties]) => [...properties].sort().map(property => ({ objectId, property }))) };
  } catch { return null; }
}
