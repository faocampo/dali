import { isPrimitiveModel, type GfxController } from '@blocksuite/affine/std/gfx';
import { canvasModelVisible, mindmapOwner, summarizeCanvasSelection } from '../selection-summary';
import type { CommentScope } from './types';
import * as Y from 'yjs';
import { nativeReservationTargets } from '../../../server/boards/change-footprint';

export function commentReservationTargets(doc: Y.Doc, entityId: string) {
  const copy = new Y.Doc();
  try {
    Y.applyUpdate(copy, Y.encodeStateAsUpdate(doc));
    for (const block of copy.getMap<Y.Map<unknown>>('blocks').values()) if (block instanceof Y.Map && ['affine:embed-linked-doc', 'affine:embed-synced-doc'].includes(block.get('sys:flavour') as string)) block.set('sys:flavour', 'affine:image');
    return nativeReservationTargets(copy, [entityId]);
  } finally { copy.destroy(); }
}

export type CommentAnchor = { scope: CommentScope; label: string; kind: string; bound: { x: number; y: number; w: number; h: number }; visible: boolean };
const primitives = new Set(['shape', 'text', 'brush', 'connector', 'group', 'mindmap']);
const blocks = new Set(['affine:image', 'affine:edgeless-text', 'affine:note', 'affine:frame', 'affine:embed-linked-doc', 'affine:embed-synced-doc']);
/** Resolve exact native identity, never a containing frame/group or internal text record. */
export function resolveCommentAnchor(gfx: GfxController, scope: Omit<CommentScope, 'entityId'>, entityId: string): CommentAnchor | null {
  if (!entityId || entityId.startsWith('$dali:')) return null;
  const model = gfx.getElementById(entityId);
  if (!model || !('elementBound' in model) || !(isPrimitiveModel(model) ? primitives.has(model.type) : blocks.has(model.flavour))) return null;
  const { x, y, w, h } = model.elementBound;
  if (![x, y, w, h].every(Number.isFinite) || w < 0 || h < 0) return null;
  const map = mindmapOwner(model);
  const kind = map ? map.id === model.id ? 'Mind map' : 'Mind-map topic' : summarizeCanvasSelection([model])?.title ?? 'Object';
  const text = model as unknown as { title?: unknown; text?: unknown; props?: { title?: unknown; text?: unknown } };
  const value = text.props?.title ?? text.title ?? text.props?.text ?? text.text;
  const title = typeof value === 'string' ? value : value && typeof value === 'object' && 'toString' in value ? String(value) : '';
  return { scope: { ...scope, entityId }, kind, label: title && title !== '[object Object]' ? `${kind}: ${title}` : kind, bound: { x, y, w, h }, visible: canvasModelVisible(model) };
}

export function listVisibleCommentAnchors(gfx: GfxController, scope: Omit<CommentScope, 'entityId'>, ids: readonly string[]) {
  return [...new Set(ids)].flatMap(id => {
    const anchor = resolveCommentAnchor(gfx, scope, id);
    if (!anchor?.visible) return [];
    const { x, y, w, h } = anchor.bound;
    const [left, top] = gfx.viewport.toViewCoord(x, y); const [right, bottom] = gfx.viewport.toViewCoord(x + w, y + h);
    return right < 0 || bottom < 0 || left > gfx.viewport.width || top > gfx.viewport.height ? [] : [anchor];
  });
}
