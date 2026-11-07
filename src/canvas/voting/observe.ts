import type { GfxController } from '@blocksuite/affine/std/gfx';

export function observeVotingCanvas(options: {
  current(): GfxController | undefined;
  observeMount(changed: () => void): () => void;
  update(gfx: GfxController | undefined): void;
  documentChanged(): void;
  frame(callback: () => void): number;
  cancelFrame(id: number): void;
}): () => void {
  let bound: GfxController | undefined, frame: number | undefined, disposed = false;
  let unbind = () => {};
  const sync = () => {
    frame = undefined;
    if (disposed) return;
    const gfx = options.current();
    if (gfx !== bound) {
      unbind(); bound = gfx;
      if (gfx) {
        const changed = () => { schedule(); options.documentChanged(); };
        const subscriptions = [gfx.selection.slots.updated.subscribe(schedule), gfx.surface?.elementAdded.subscribe(schedule), gfx.surface?.elementUpdated.subscribe(schedule), gfx.surface?.elementRemoved.subscribe(schedule)];
        gfx.doc.spaceDoc.on('update', changed);
        unbind = () => { subscriptions.forEach(subscription => subscription?.unsubscribe()); gfx.doc.spaceDoc.off('update', changed); };
      } else unbind = () => {};
    }
    options.update(gfx);
  };
  const schedule = () => { if (!disposed && frame === undefined) frame = options.frame(sync); };
  const stopObserving = options.observeMount(() => { if (options.current() !== bound) schedule(); });
  sync();
  return () => { disposed = true; stopObserving(); unbind(); if (frame !== undefined) options.cancelFrame(frame); };
}
