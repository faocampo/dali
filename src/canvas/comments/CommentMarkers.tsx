import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { getActiveAccessScope, subscribeAccessScope, type CanvasRuntime } from '../runtime';
import { accessScopeCurrent } from '../account/mutation-guard';
import { listVisibleCommentAnchors } from './anchors';

const preferenceListeners = new Set<() => void>();
const fallback = new Map<string, boolean>();
const persistenceUnavailable = new Set<string>();
const preferenceKey = (accountId: string) => `dali:comment-markers:${accountId}`;
export function getCommentMarkerPreference(accountId?: string) {
  if (!accountId) return true;
  if (persistenceUnavailable.has(accountId)) return fallback.get(accountId) ?? true;
  try { return localStorage.getItem(preferenceKey(accountId)) !== 'false'; }
  catch { return fallback.get(accountId) ?? true; }
}
export function setCommentMarkerPreference(accountId: string, visible: boolean) {
  fallback.set(accountId, visible);
  try { localStorage.setItem(preferenceKey(accountId), String(visible)); persistenceUnavailable.delete(accountId); } catch { persistenceUnavailable.add(accountId); }
  preferenceListeners.forEach(listener => listener());
}
export function subscribeCommentMarkerPreference(listener: () => void) {
  preferenceListeners.add(listener);
  const changed = (event: StorageEvent) => { if (!event.key || event.key.startsWith('dali:comment-markers:')) listener(); };
  window.addEventListener('storage', changed);
  return () => { preferenceListeners.delete(listener); window.removeEventListener('storage', changed); };
}
type Thread = { id: string; docId: string; entityId: string; version: number; resolved: boolean | number };
const emptySubscribe = () => () => {};

/** Only current authorized metadata enters the overlay; no conversation content is cached here. */
export function CommentMarkers({ host, runtime, onOpen }: { host: EditorHost; runtime: CanvasRuntime; onOpen(id: string): void }) {
  useSyncExternalStore(subscribeAccessScope, getActiveAccessScope);
  const live = runtime.workspace.live;
  const snapshot = useSyncExternalStore(live?.subscribeComments ?? emptySubscribe, () => live?.getCommentSnapshot() ?? null);
  const visible = useSyncExternalStore(subscribeCommentMarkerPreference, () => getCommentMarkerPreference(runtime.scope.accountId));
  const readable = accessScopeCurrent(runtime.scope);
  const [index, setIndex] = useState<Thread[]>([]);
  const overlay = useRef<HTMLDivElement>(null);
  const [positions, setPositions] = useState<{ id: string; label: string; x: number; y: number; selected: boolean }[]>([]);
  useEffect(() => {
    setIndex([]);
    if (!readable) return;
    const controller = new AbortController();
    const load = async () => {
      const rows: Thread[] = []; const cursors = new Set<string>(); let cursor: string | null = null;
      do {
        const response = await fetch(`/api/boards/${encodeURIComponent(runtime.scope.boardId)}/comments${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`, { signal: controller.signal, cache: 'no-store', headers: { 'X-Dali-Account': runtime.scope.accountId } });
        if (!response.ok) throw new Error('Comment marker index unavailable');
        const page = await response.json() as { threads: Thread[]; nextCursor: string | null };
        if (!Array.isArray(page.threads)) throw new Error('Invalid comment marker index');
        rows.push(...page.threads.filter(thread => thread.docId === runtime.descriptor.contentDocId && typeof thread.id === 'string' && typeof thread.entityId === 'string' && Number.isSafeInteger(thread.version) && [true, false, 0, 1].includes(thread.resolved)));
        cursor = typeof page.nextCursor === 'string' ? page.nextCursor : null;
        if (cursor && cursors.has(cursor)) throw new Error('Repeated comment marker cursor');
        if (cursor) cursors.add(cursor);
      } while (cursor && !controller.signal.aborted && accessScopeCurrent(runtime.scope));
      if (!controller.signal.aborted && accessScopeCurrent(runtime.scope)) setIndex(rows);
    };
    void load().catch(() => { if (!controller.signal.aborted) setIndex([]); });
    return () => controller.abort();
  }, [runtime, readable, snapshot?.revision]);
  const threads = useMemo(() => {
    const rows = new Map(index.filter(thread => thread.docId === runtime.descriptor.contentDocId).map(thread => [thread.entityId, thread]));
    for (const thread of snapshot?.threads ?? []) if (thread.docId === runtime.descriptor.contentDocId && (!rows.has(thread.entityId) || rows.get(thread.entityId)!.version <= thread.version)) rows.set(thread.entityId, thread);
    return [...rows.values()].filter(thread => !thread.resolved);
  }, [index, snapshot, runtime]);
  useLayoutEffect(() => {
    const gfx = host.std.get(GfxControllerIdentifier); let frame = 0;
    const sync = () => {
      frame = 0;
      if (!host.isConnected || !host.parentElement || !overlay.current || !readable || !visible || !accessScopeCurrent(runtime.scope)) { setPositions([]); return; }
      const shell = host.parentElement.getBoundingClientRect(); const origin = overlay.current.getBoundingClientRect();
      const selected = new Set(gfx.selection.selectedElements.map(model => model.id));
      setPositions(listVisibleCommentAnchors(gfx, { ...runtime.scope, docId: runtime.descriptor.contentDocId }, threads.map(thread => thread.entityId)).map(anchor => {
        const [x, y] = gfx.viewport.toViewCoord(anchor.bound.x + anchor.bound.w, anchor.bound.y);
        return { id: anchor.scope.entityId, label: anchor.label, x: Math.max(0, Math.min(gfx.viewport.width - 44, x + 8)) + shell.left - origin.left, y: Math.max(0, Math.min(gfx.viewport.height - 44, y + 8)) + shell.top - origin.top, selected: selected.has(anchor.scope.entityId) };
      }).sort((a, b) => Number(a.selected) - Number(b.selected) || a.id.localeCompare(b.id)));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(sync); };
    const subscriptions = [gfx.viewport.viewportUpdated.subscribe(schedule), gfx.selection.slots.updated.subscribe(schedule), host.store.slots.blockUpdated.subscribe(schedule), gfx.surface?.elementUpdated.subscribe(schedule), gfx.surface?.elementAdded.subscribe(schedule), gfx.surface?.elementRemoved.subscribe(schedule)];
    const resize = new ResizeObserver(schedule); resize.observe(host.parentElement!); window.addEventListener('scroll', schedule, true); sync();
    return () => { subscriptions.forEach(subscription => subscription?.unsubscribe()); resize.disconnect(); window.removeEventListener('scroll', schedule, true); cancelAnimationFrame(frame); };
  }, [host, runtime, threads, readable, visible]);
  if (!readable) return null;
  return <div ref={overlay} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 30 }}>
    {visible && positions.map(item => <button key={item.id} className="comment-marker comment-tooltip-trigger" data-active={item.selected} data-comment-marker={item.id} aria-label={`Open comments on ${item.label}, 1 open thread`}
      style={{ position: 'absolute', left: item.x, top: item.y, width: 44, height: 44, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, pointerEvents: 'auto', zIndex: item.selected ? 2 : 1 }}
      onPointerDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); if (accessScopeCurrent(runtime.scope)) onOpen(item.id); }}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M4 4h16v12H9l-5 4V4Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg><span aria-hidden="true">1</span>
      <span className="comment-tooltip" role="tooltip">{`Open comments on ${item.label}, 1 open thread`}</span>
    </button>)}
  </div>;
}
