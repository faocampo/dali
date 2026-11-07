import { isPrimitiveModel, type GfxController, type GfxModel } from '@blocksuite/affine/std/gfx';
import { existingVotingCards, votingCards, type VotingCard } from '../../../server/boards/voting-eligibility';
import { canvasModelVisible, mindmapOwner } from '../selection-summary';
import { getFollow } from '../account/follow';
import { getPresentation } from '../account/presentation';

const reveals = new WeakMap<GfxController, { ids: Set<string>; dispose(): void }>();
export function clearVotingReveal(gfx: GfxController) { reveals.get(gfx)?.dispose(); }
export function votingCardVisible(gfx: GfxController, model: GfxModel) {
  return reveals.get(gfx)?.ids.has(model.id) || canvasModelVisible(model);
}

/** Pinned native render-tree adapter. The Y.Map and inherited field setter stay authoritative. */
function revealVotingTopic(gfx: GfxController, model: GfxModel): boolean {
  clearVotingReveal(gfx);
  if (canvasModelVisible(model)) return true;
  const map = mindmapOwner(model);
  if (!map || map.id === model.id || !map.children.has(model.id)) return false;
  const path: string[] = []; let id: string | undefined = model.id;
  while (id) {
    if (path.includes(id) || !map.children.has(id)) return false;
    path.push(id); id = map.children.get(id)?.parent;
  }
  const restores: (() => void)[] = [];
  const changed = new Set<string>();
  for (const id of path) {
    const topic = gfx.surface?.getElementById(id);
    if (!topic || !isPrimitiveModel(topic)) { restores.reverse().forEach(restore => restore()); return false; }
    if (topic.hidden) {
      const own = Object.getOwnPropertyDescriptor(topic, 'hidden');
      let parent: object | null = topic, descriptor: PropertyDescriptor | undefined;
      while (parent && !descriptor) { descriptor = Object.getOwnPropertyDescriptor(parent, 'hidden'); parent = Object.getPrototypeOf(parent); }
      if (!descriptor?.set || (own && !own.configurable)) { restores.reverse().forEach(restore => restore()); return false; }
      const setter = descriptor.set;
      Object.defineProperty(topic, 'hidden', { configurable: true, get: () => false, set: value => setter.call(topic, value) });
      restores.push(() => { if (own) Object.defineProperty(topic, 'hidden', own); else Reflect.deleteProperty(topic, 'hidden'); });
      changed.add(id);
    }
  }
  for (const id of path.slice(1)) {
    const node = map.getNode(id);
    if (node?.detail.collapsed) { const detail = node.detail; node.detail = { ...detail, collapsed: false }; restores.push(() => { node.detail = detail; }); }
  }
  const redraw = () => { for (const id of changed) if (gfx.surface?.getElementById(id)) gfx.surface.elementUpdated.next({ id, props: {}, oldValues: {}, local: true }); };
  const update = () => dispose();
  const dispose = () => {
    if (!reveals.has(gfx)) return;
    reveals.delete(gfx); gfx.doc.spaceDoc.off('update', update);
    restores.reverse().forEach(restore => restore()); redraw();
  };
  reveals.set(gfx, { ids: new Set(path), dispose });
  gfx.doc.spaceDoc.on('update', update); redraw();
  return true;
}

export type { VotingCard };
export function locallyAvailableVotingCards(gfx: GfxController): Set<string> {
  return existingVotingCards(gfx.doc.spaceDoc);
}
export function selectedVotingCards(gfx: GfxController) {
  const eligible = votingCards(gfx.doc.spaceDoc);
  const ids = [...new Set(gfx.selection.selectedElements.map(model => model.id))];
  return { cards: ids.flatMap(id => eligible.has(id) ? [eligible.get(id)!] : []), excluded: ids.filter(id => !eligible.has(id)).length };
}
export function currentVotingCards(gfx: GfxController, draft: readonly VotingCard[]) {
  const eligible = votingCards(gfx.doc.spaceDoc, new Set(draft.map(card => card.id)));
  return draft.map(card => ({ ...card, ...eligible.get(card.id), unavailable: !eligible.has(card.id) }));
}
export function locateVotingCard(gfx: GfxController, id: string): boolean {
  if (getFollow()?.targetConnectionId || getPresentation()?.state === 'joined' || gfx.viewport.locked) return false;
  const model = gfx.getElementById(id);
  if (!model || !('elementBound' in model)) return false;
  const b = model.elementBound;
  if (![b.x, b.y, b.w, b.h].every(Number.isFinite) || b.w < 0 || b.h < 0 || !revealVotingTopic(gfx, model)) return false;
  const panelWidth = innerWidth >= 600 ? 392 : 32;
  const availableWidth = Math.max(80, gfx.viewport.width - panelWidth - 64), availableHeight = Math.max(80, gfx.viewport.height - 160);
  const zoom = Math.min(gfx.viewport.zoom, availableWidth / Math.max(1, b.w), availableHeight / Math.max(1, b.h));
  gfx.viewport.setViewport(zoom, [b.x + b.w / 2 + panelWidth / (2 * zoom), b.y + b.h / 2], false);
  return true;
}
