import type { GfxController } from '@blocksuite/affine/std/gfx';

export function observeVotingCanvas(options: {
  current(): GfxController | undefined;
  observeMount(changed: () => void): () => void;
  update(gfx: GfxController | undefined): void;
  documentChanged(): void;
  frame(callback: () => void): number;
  cancelFrame(id: number): void;
}): () => void {
  const gfx = options.current();
  if (!gfx) return () => {};
  const update = () => options.update(gfx);
  const changed = () => { update(); options.documentChanged(); };
  update();
  const selection = gfx.selection.slots.updated.subscribe(update);
  gfx.doc.spaceDoc.on('update', changed);
  return () => { selection.unsubscribe(); gfx.doc.spaceDoc.off('update', changed); };
}
