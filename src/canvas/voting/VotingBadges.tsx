import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier, InteractivityIdentifier } from '@blocksuite/affine/std/gfx';
import { getActiveAccessScope, subscribeAccessScope, type CanvasRuntime } from '../runtime';
import { accessScopeCurrent } from '../account/mutation-guard';
import type { VotingView } from '../account/voting';
import { votingCardVisible, clearVotingReveal } from './anchors';

type BadgeView = { scope: CanvasRuntime['scope']; view: VotingView; focus(id: string): void };
let current: BadgeView | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const emit = () => listeners.forEach(listener => listener());

/** A projection of the installed controller; no separate fetch, journal or event payload. */
export function displayVotingBadges(value: BadgeView) {
  current = value; emit();
  return () => { if (current === value) { current = null; emit(); } };
}

export function VotingBadges({ host, runtime }: { host: EditorHost; runtime: CanvasRuntime }) {
  useSyncExternalStore(subscribeAccessScope, getActiveAccessScope);
  const source = useSyncExternalStore(subscribe, () => current);
  const overlay = useRef<HTMLDivElement>(null);
  const [positions, setPositions] = useState<{ id: string; label: string; value: string; x: number; y: number; selected: boolean }[]>([]);
  const readable = accessScopeCurrent(runtime.scope) && source?.scope.generation === runtime.scope.generation && source.scope.accountId === runtime.scope.accountId && source.scope.boardId === runtime.scope.boardId;
  useLayoutEffect(() => () => clearVotingReveal(host.std.get(GfxControllerIdentifier)), [host, runtime]);
  useLayoutEffect(() => host.std.getOptional(InteractivityIdentifier)?.activeInteraction$.subscribe(interaction => {
    if (overlay.current) overlay.current.dataset.nativeGesture = String(!!interaction);
  }), [host, readable]);
  useLayoutEffect(() => {
    const gfx = host.std.get(GfxControllerIdentifier); let frame = 0;
    const sync = () => {
      frame = 0;
      const session = source?.view.snapshot?.session;
      if (!readable || !source || !session || session.state === 'canceled' || !host.isConnected || !host.parentElement || !overlay.current || !accessScopeCurrent(runtime.scope)) { setPositions([]); return; }
      const shell = host.parentElement.getBoundingClientRect(), origin = overlay.current.getBoundingClientRect();
      const selected = new Set(gfx.selection.selectedElements.map(model => model.id));
      const own = source.view.snapshot?.invitation;
      const rows = session.state === 'ended' ? session.results ?? [] : session.cards;
      const size = matchMedia('(pointer: coarse)').matches ? 44 : 40;
      setPositions(rows.flatMap(row => {
        const model = gfx.getElementById(row.id);
        if (!row.available || !model || !('elementBound' in model) || !votingCardVisible(gfx, model)) return [];
        const b = model.elementBound;
        if (![b.x, b.y, b.w, b.h].every(Number.isFinite) || b.w < 0 || b.h < 0) return [];
        const [left, top] = gfx.viewport.toViewCoord(b.x, b.y), [right, bottom] = gfx.viewport.toViewCoord(b.x + b.w, b.y + b.h);
        if (right < 0 || bottom < 0 || left > gfx.viewport.width || top > gfx.viewport.height) return [];
        const value = 'total' in row ? `Total votes: ${row.total}` : own?.joined ? `Your votes: ${own.counts.find(count => count.cardId === row.id)?.count ?? 0}` : 'Eligible card';
        return [{ id: row.id, label: row.label, value, x: Math.max(0, Math.min(gfx.viewport.width - size, right + 8)) + shell.left - origin.left, y: Math.max(0, Math.min(gfx.viewport.height - size, bottom + 8)) + shell.top - origin.top, selected: selected.has(row.id) }];
      }).sort((a, b) => Number(a.selected) - Number(b.selected) || a.id.localeCompare(b.id)));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(sync); };
    const subscriptions = [gfx.viewport.viewportUpdated.subscribe(schedule), gfx.selection.slots.updated.subscribe(schedule), host.store.slots.blockUpdated.subscribe(schedule), gfx.surface?.elementUpdated.subscribe(schedule), gfx.surface?.elementAdded.subscribe(schedule), gfx.surface?.elementRemoved.subscribe(schedule)];
    const resize = new ResizeObserver(schedule);
    if (host.parentElement) resize.observe(host.parentElement);
    window.addEventListener('scroll', schedule, true); sync();
    return () => { subscriptions.forEach(subscription => subscription?.unsubscribe()); resize.disconnect(); window.removeEventListener('scroll', schedule, true); cancelAnimationFrame(frame); };
  }, [host, runtime, source, readable]);
  if (!readable) return null;
  return <div ref={overlay} className="voting-badges">
    {positions.map(item => <button key={item.id} data-voting-badge={item.id} className="voting-badge" aria-label={`${item.label}, ${item.value}`} title={`${item.label}, ${item.value}`}
      style={{ left: item.x, top: item.y, zIndex: item.selected ? 2 : 1 }}
      onPointerDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); if (accessScopeCurrent(runtime.scope)) source?.focus(item.id); }}>
      <span aria-hidden="true">{item.value === 'Eligible card' ? '✓' : item.value.split(': ')[1]}</span>
    </button>)}
  </div>;
}
