import { describe, expect, it, vi } from 'vitest';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { observeVotingCanvas } from './observe';

function signal() {
  const listeners = new Set<() => void>();
  return { subscribe: (callback: () => void) => { listeners.add(callback); return { unsubscribe: () => listeners.delete(callback) }; }, emit: () => listeners.forEach(callback => callback()), listeners };
}
function nativeCanvas() {
  const selected = signal(), added = signal(), updated = signal(), removed = signal(), document = signal();
  const cards = new Set<string>();
  const gfx = { selection: { slots: { updated: selected } }, surface: { elementAdded: added, elementUpdated: updated, elementRemoved: removed }, doc: { spaceDoc: { on: (_: string, callback: () => void) => document.listeners.add(callback), off: (_: string, callback: () => void) => document.listeners.delete(callback) } } } as unknown as GfxController;
  return { gfx, cards, selected, added, updated, removed, document };
}
function fixture(initial?: ReturnType<typeof nativeCanvas>) {
  let current = initial, mount = () => {};
  const frames = new Map<number, () => void>(); let serial = 0;
  let available = new Set<string>();
  const changed = vi.fn(), disconnected = vi.fn();
  const dispose = observeVotingCanvas({ current: () => current?.gfx, observeMount: callback => { mount = callback; return disconnected; }, update: gfx => { available = new Set(gfx && gfx === current?.gfx ? current.cards : []); }, documentChanged: changed, frame: callback => { frames.set(++serial, callback); return serial; }, cancelFrame: id => { frames.delete(id); } });
  return { mount: (next?: ReturnType<typeof nativeCanvas>) => { current = next; mount(); }, flush: () => { const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback()); }, available: () => [...available], changed, dispose, disconnected, frames };
}

describe('voting native canvas lifetime', () => {
  it('discovers an eligible card when the canvas mounts after the panel opens', () => {
    const f = fixture(), canvas = nativeCanvas(); canvas.cards.add('fresh-card');
    f.mount(canvas); f.flush();
    expect(f.available()).toEqual(['fresh-card']);
    expect(f.changed).not.toHaveBeenCalled(); f.dispose();
  });
  it('refreshes after native card materialization and coalesces geometry events without reads', () => {
    const canvas = nativeCanvas(), f = fixture(canvas);
    canvas.document.emit();
    canvas.cards.add('fresh-card'); canvas.added.emit(); canvas.updated.emit();
    expect(f.frames.size).toBe(1);
    f.flush();
    expect(f.available()).toEqual(['fresh-card']);
    expect(f.changed).toHaveBeenCalledTimes(1);
    canvas.cards.clear(); canvas.removed.emit(); f.flush();
    expect(f.available()).toEqual([]); f.dispose();
  });
  it('rebinds replacements and releases old subscriptions, observers and queued frames', () => {
    const old = nativeCanvas(), next = nativeCanvas(); old.cards.add('old-card'); next.cards.add('new-card');
    const f = fixture(old); f.mount(next); f.flush();
    expect(f.available()).toEqual(['new-card']);
    old.document.emit(); old.selected.emit();
    expect(f.changed).not.toHaveBeenCalled();
    expect(old.document.listeners.size).toBe(0); expect(old.selected.listeners.size).toBe(0);
    next.updated.emit(); f.dispose(); f.flush();
    expect(f.frames.size).toBe(0); expect(f.disconnected).toHaveBeenCalledTimes(1);
    expect(next.document.listeners.size).toBe(0); expect(next.updated.listeners.size).toBe(0);
  });
});
