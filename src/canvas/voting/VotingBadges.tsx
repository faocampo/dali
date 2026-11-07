import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier, InteractivityIdentifier } from '@blocksuite/affine/std/gfx';
import { getActiveAccessScope, subscribeAccessScope, type CanvasRuntime } from '../runtime';
import { accessScopeCurrent } from '../account/mutation-guard';
import type { VotingView } from '../account/voting';
import { votingCardVisible, clearVotingReveal } from './anchors';
import { votingClick, VOTING_CLICK_DELAY_MS } from './click';

type BadgeView = { scope: CanvasRuntime['scope']; view: VotingView; voteMode: boolean; add(id: string): void; remove(id: string): void; focus(id: string): void };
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
  const latest = useRef(source); latest.current = source;
  const widgets = host.querySelector('affine-edgeless-root .widgets-container:has(> affine-toolbar-widget)');
  const overlay = useRef<HTMLDivElement>(null);
  const [positions, setPositions] = useState<{ id: string; label: string; value: string; x: number; y: number; selected: boolean }[]>([]);
  const readable = accessScopeCurrent(runtime.scope) && source?.scope.generation === runtime.scope.generation && source.scope.accountId === runtime.scope.accountId && source.scope.boardId === runtime.scope.boardId;
  useLayoutEffect(() => {
    if (!readable || !source?.voteMode) return;
    const gfx = host.std.get(GfxControllerIdentifier);
    let down: { x: number; y: number; pointerId: number } | undefined, pending: ReturnType<typeof setTimeout> | undefined;
    const cancel = () => { down = undefined; clearTimeout(pending); pending = undefined; };
    const selection = gfx.selection.slots.updated.subscribe(() => { if (gfx.selection.editing) cancel(); });
    const editing = (event: Event) => gfx.selection.editing || event.composedPath().some(node => node instanceof HTMLElement && (node.isContentEditable || node.matches('input, textarea, select, button, a, affine-toolbar-widget, .handle, edgeless-auto-complete, [role="button"], [role="menuitem"], [role="option"], [role="slider"]')));
    const pointerDown = (event: PointerEvent) => {
      clearTimeout(pending);
      down = event.isPrimary && event.button === 0 && !event.shiftKey && !event.metaKey && !event.ctrlKey && !event.altKey && !editing(event) ? { x: event.clientX, y: event.clientY, pointerId: event.pointerId } : undefined;
    };
    const pointerUp = (event: PointerEvent) => {
      const start = down; down = undefined;
      if (!votingClick(start, event, editing(event))) return;
      const [x, y] = gfx.viewport.toModelCoordFromClientCoord([event.clientX, event.clientY]);
      const model = gfx.getElementByPoint(x, y);
      const session = latest.current?.view.snapshot?.session;
      const card = session?.cards.find(card => card.id === model?.id && card.available);
      if (!model || !card || !session || !votingCardVisible(gfx, model)) return;
      // Let native double-click editing win before committing a single-click vote.
      pending = setTimeout(() => {
        const live = latest.current, currentSession = live?.view.snapshot?.session;
        if (accessScopeCurrent(runtime.scope, true) && !gfx.selection.editing && currentSession?.id === session.id && currentSession.cards.some(item => item.id === card.id && item.generation === card.generation && item.available)) live?.add(model.id);
      }, VOTING_CLICK_DELAY_MS);
    };
    const pointerMove = (event: PointerEvent) => { if (down && Math.hypot(event.clientX - down.x, event.clientY - down.y) > 4) down = undefined; };
    host.addEventListener('pointerdown', pointerDown, true); host.addEventListener('pointerup', pointerUp, true);
    host.addEventListener('pointermove', pointerMove, true); host.addEventListener('contextmenu', cancel, true);
    host.addEventListener('keydown', cancel, true); host.addEventListener('beforeinput', cancel, true);
    host.addEventListener('dblclick', cancel, true); host.addEventListener('pointercancel', cancel, true);
    return () => { cancel(); selection.unsubscribe(); host.removeEventListener('pointerdown', pointerDown, true); host.removeEventListener('pointerup', pointerUp, true); host.removeEventListener('pointermove', pointerMove, true); host.removeEventListener('contextmenu', cancel, true); host.removeEventListener('keydown', cancel, true); host.removeEventListener('beforeinput', cancel, true); host.removeEventListener('dblclick', cancel, true); host.removeEventListener('pointercancel', cancel, true); };
  }, [host, runtime, source?.voteMode, readable]);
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
      const width = own?.joined && runtime.scope.canWrite && session.state === 'active' ? size * 2 + 24 : size;
      setPositions(rows.flatMap(row => {
        const model = gfx.getElementById(row.id);
        if (!row.available || !model || !('elementBound' in model) || !votingCardVisible(gfx, model)) return [];
        const b = model.elementBound;
        if (![b.x, b.y, b.w, b.h].every(Number.isFinite) || b.w < 0 || b.h < 0) return [];
        const [left, top] = gfx.viewport.toViewCoord(b.x, b.y), [right, bottom] = gfx.viewport.toViewCoord(b.x + b.w, b.y + b.h);
        if (right < 0 || bottom < 0 || left > gfx.viewport.width || top > gfx.viewport.height) return [];
        const value = 'total' in row ? `Total votes: ${row.total}` : own?.joined ? `Your votes: ${own.counts.find(count => count.cardId === row.id)?.count ?? 0}` : 'Eligible card';
        return [{ id: row.id, label: row.label, value, x: Math.max(0, Math.min(gfx.viewport.width - width, right + 8)) + shell.left - origin.left, y: Math.max(0, Math.min(gfx.viewport.height - size, bottom + 32)) + shell.top - origin.top, selected: selected.has(row.id) }];
      }).sort((a, b) => Number(a.selected) - Number(b.selected) || a.id.localeCompare(b.id)));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(sync); };
    const subscriptions = [gfx.viewport.viewportUpdated.subscribe(schedule), gfx.selection.slots.updated.subscribe(schedule), host.store.slots.blockUpdated.subscribe(schedule), gfx.surface?.elementUpdated.subscribe(schedule), gfx.surface?.elementAdded.subscribe(schedule), gfx.surface?.elementRemoved.subscribe(schedule)];
    const resize = new ResizeObserver(schedule);
    if (host.parentElement) resize.observe(host.parentElement);
    window.addEventListener('scroll', schedule, true); sync();
    return () => { subscriptions.forEach(subscription => subscription?.unsubscribe()); resize.disconnect(); window.removeEventListener('scroll', schedule, true); cancelAnimationFrame(frame); };
  }, [host, runtime, source, readable, widgets]);
  if (!readable || !source?.view.snapshot?.session || source.view.snapshot.session.state === 'canceled') return null;
  const own = source?.view.snapshot?.invitation;
  const canVote = runtime.scope.canWrite && own?.joined && source?.view.snapshot?.session?.state === 'active';
  const locked = !source?.view.connected || source.view.busy || source.view.uncertain;
  const content = <div ref={overlay} className="voting-badges">
    {positions.map(item => <div key={item.id} className="voting-badge-group" aria-busy={source?.view.busy || undefined} style={{ left: item.x, top: item.y, zIndex: item.selected ? 2 : 1 }} onPointerDown={event => event.stopPropagation()}>
      {canVote && <button className="voting-badge-remove" aria-label={`Remove canvas vote: ${item.label}, ${item.value}`} disabled={locked || !own.counts.some(count => count.cardId === item.id && count.count > 0)} onClick={() => { if (accessScopeCurrent(runtime.scope, true)) source?.remove(item.id); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg></button>}
      <button data-voting-badge={item.id} className="voting-badge" aria-label={`${item.label}, ${item.value}`} aria-description={canVote ? 'Add one vote' : 'Show voting details'} title={canVote ? `Add vote: ${item.label}` : `${item.label}, ${item.value}`} disabled={canVote ? locked || own.remaining === 0 : false}
        onClick={event => { event.stopPropagation(); if (accessScopeCurrent(runtime.scope)) { if (canVote) source?.add(item.id); else source?.focus(item.id); } }}>
        <span aria-hidden="true">{item.value === 'Eligible card' ? <svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" /></svg> : item.value.split(': ')[1]}</span>
        {canVote && <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg>}
      </button>
    </div>)}
  </div>;
  return widgets ? createPortal(content, widgets) : content;
}
