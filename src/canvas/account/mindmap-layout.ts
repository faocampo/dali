import type { EditorHost } from '@blocksuite/affine/std';

type LayoutGate = (mapId: string, topicIds: string[], arrange: () => void) => boolean;
const gates = new WeakMap<EditorHost, LayoutGate>();
export const hasMindmapLayoutGate = (host: EditorHost) => gates.has(host);

/** True means native layout must wait for this map's full reservation. */
export function deferMindmapLayout(host: EditorHost, mapId: string, topicIds: string[], arrange: () => void): boolean {
  return gates.get(host)?.(mapId, topicIds, arrange) ?? false;
}
export function installMindmapLayoutGate(host: EditorHost, gate: LayoutGate): () => void {
  gates.set(host, gate);
  return () => { if (gates.get(host) === gate) gates.delete(host); };
}

// Derived layout is persisted normally, but never creates a personal Undo step.
export const derivedMindmapLayoutOrigin = Symbol('dali-derived-mindmap-layout');
