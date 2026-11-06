import type { GfxController } from '@blocksuite/affine/std/gfx';
import { existingVotingCards, votingCards, type VotingCard } from '../../../server/boards/voting-eligibility';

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
  const model = gfx.getElementById(id);
  if (!model || !('elementBound' in model)) return false;
  const b = model.elementBound;
  if (![b.x, b.y, b.w, b.h].every(Number.isFinite)) return false;
  gfx.viewport.setCenter(b.x + b.w / 2, b.y + b.h / 2);
  return true;
}
