import { Fragment, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { nativeReservationTargets } from '../../../server/boards/change-footprint';
import { getActiveAccessScope, subscribeAccessScope, type CanvasRuntime } from '../runtime';
import { accessScopeCurrent } from '../account/mutation-guard';
import { finishCanvasEditing } from '../account/reservations';
import { summarizeCanvasSelection, type CanvasSelectionSummary } from '../selection-summary';
import { CommentStorage, commentTabId } from './storage';
import { semanticPayload, type CommentReceipt, type CommentScope } from './types';
import { CommentController, CommentAccessError, emptyCommentState } from './controller';
import './comments.css';

function LinkedText({ text }: { text: string }) {
  return <>{text.split(/(https?:\/\/[^\s]+)/g).map((part, index) => {
    let safe = false;
    try { const url = new URL(part); safe = ['http:', 'https:'].includes(url.protocol); } catch { /* Plain text. */ }
    return safe ? <a key={index} href={part} target="_blank" rel="noopener noreferrer" aria-label={`${part} (opens in a new tab)`}>{part}</a> : <Fragment key={index}>{part}</Fragment>;
  })}</>;
}


/** The controller owns durable drafts and immutable submissions; opening only reads. */
export function CommentsPanel({ host, runtime, onOpenChange }: { host: EditorHost; runtime: CanvasRuntime; onOpenChange: (open: boolean) => void }) {
  useSyncExternalStore(subscribeAccessScope, getActiveAccessScope);
  const live = runtime.workspace.live;
  const connection = useSyncExternalStore(live?.subscribeConnection ?? (() => () => {}), () => live?.connectionState ?? 'disconnected');
  const [selection, setSelection] = useState<CanvasSelectionSummary | null>(null);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null); const composer = useRef<HTMLTextAreaElement>(null);
  const selected = selection?.count === 1 ? selection.key : null;
  const readable = accessScopeCurrent(runtime.scope);
  const writable = accessScopeCurrent(runtime.scope, true) && !host.store.readonly;
  const controller = useMemo(() => {
    const authority = (scope: CommentScope, write = false) => scope.accountId === runtime.scope.accountId && scope.boardId === runtime.scope.boardId && scope.docId === runtime.descriptor.contentDocId && accessScopeCurrent(runtime.scope, write) && (!write || !host.store.readonly);
    const headers = () => ({ 'X-Dali-Account': runtime.scope.accountId, 'X-Dali-Request': '1', 'X-Dali-Recovery-Epoch': runtime.descriptor.recoveryEpoch, 'Content-Type': 'application/json' });
    const base = `/api/boards/${encodeURIComponent(runtime.scope.boardId)}/comments`;
    const decoded = async (response: Response) => { if ([401, 403].includes(response.status)) throw new CommentAccessError(); const value = await response.json(); if (!response.ok) { if (response.status === 404 && value.code !== 'COMMENT_ANCHOR_UNAVAILABLE') throw new CommentAccessError(); throw new Error('Comment request failed'); } return value; };
    return new CommentController({ storage: new CommentStorage(), authority, connected: () => !!live?.connected, epoch: () => runtime.descriptor.recoveryEpoch, transportTabId: () => live?.transportTabId ?? '', tabId: commentTabId(),
      transport: {
        history: async (scope, cursor) => decoded(await fetch(`${base}/${encodeURIComponent(scope.entityId)}?docId=${encodeURIComponent(scope.docId)}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`, { headers: headers(), cache: 'no-store' })),
        submit: async operation => {
          let token: string | undefined;
          try {
            await finishCanvasEditing(host); await runtime.workspace.waitForSynced();
            if (!authority(operation.scope, true) || operation.epoch !== runtime.descriptor.recoveryEpoch) throw new CommentAccessError();
            const targets = nativeReservationTargets(runtime.store.spaceDoc, [operation.scope.entityId]);
            if (!targets?.length || !live) throw new Error('Anchor unavailable');
            token = await live.acquire(targets);
            if (!authority(operation.scope, true)) throw new CommentAccessError();
            const result = await decoded(await fetch(`${base}/${encodeURIComponent(operation.scope.entityId)}/operations`, { method: 'POST', headers: headers(), cache: 'no-store', body: JSON.stringify({ ...semanticPayload(operation), connectionId: live.transportConnectionId, reservationToken: token }) }));
            return { status: result.rejected === true ? 'rejected' : result.acknowledged === true ? 'acknowledged' : 'unknown', result } as CommentReceipt;
          } finally { if (token) try { await live?.release(token); } catch { /* Server lease expiry fences interruption. */ } }
        },
        check: async (operation, mode) => {
          if (!authority(operation.scope, mode === 'cancel')) throw new CommentAccessError();
          const path = `${base}/operations/${encodeURIComponent(operation.operationId)}`;
          return mode === 'cancel'
            ? decoded(await fetch(path + '/reconcile', { method: 'POST', headers: headers(), cache: 'no-store', body: JSON.stringify({ ...semanticPayload(operation), digest: operation.digest, mode }) }))
            : decoded(await fetch(path + `?tabId=${encodeURIComponent(operation.tabId)}&digest=${operation.digest}&epoch=${encodeURIComponent(operation.epoch)}`, { headers: headers(), cache: 'no-store' }));
        },
      },
    });
  }, [host, runtime, live]);
  const state = useSyncExternalStore(controller.subscribe, controller.getState);
  const current = state.scope?.entityId === selected ? state : emptyCommentState();
  const close = () => { setOpen(false); onOpenChange(false); trigger.current?.focus(); };
  useEffect(() => {
    const gfx = host.std.get(GfxControllerIdentifier);
    const sync = () => { if (accessScopeCurrent(runtime.scope, true)) setSelection(summarizeCanvasSelection(gfx.selection.selectedElements)); };
    // Native read-only mode uses Hand navigation and has no editing selection.
    // Hit-test a click into local conversation selection without changing the document.
    let down: { x: number; y: number } | undefined;
    const pointerDown = (event: PointerEvent) => { down = event.button === 0 ? { x: event.clientX, y: event.clientY } : undefined; };
    const pointerUp = (event: PointerEvent) => {
      const start = down; down = undefined;
      if (accessScopeCurrent(runtime.scope, true) || !accessScopeCurrent(runtime.scope) || !start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 4) return;
      const [x, y] = gfx.viewport.toModelCoordFromClientCoord([event.clientX, event.clientY]);
      const model = gfx.getElementByPoint(x, y);
      setSelection(model ? summarizeCanvasSelection([model]) : null);
    };
    host.addEventListener('pointerdown', pointerDown, true); host.addEventListener('pointerup', pointerUp, true);
    sync(); const subscription = gfx.selection.slots.updated.subscribe(sync);
    return () => { subscription.unsubscribe(); host.removeEventListener('pointerdown', pointerDown, true); host.removeEventListener('pointerup', pointerUp, true); onOpenChange(false); };
  }, [host, onOpenChange]);

  useEffect(() => () => controller.dispose(), [controller]);
  useEffect(() => { controller.refreshAuthority(); if (!readable) { setOpen(false); onOpenChange(false); } }, [controller, readable, writable, connection, onOpenChange]);
  useEffect(() => { if (open && selected && readable) void controller.selectEntity({ accountId: runtime.scope.accountId, boardId: runtime.scope.boardId, generation: runtime.scope.generation, docId: runtime.descriptor.contentDocId, entityId: selected }); }, [controller, open, selected, readable, runtime]);
  useEffect(() => { if (open && current.loaded && writable && !current.messages.length) composer.current?.focus(); }, [open, selected, current.loaded, writable]);
  if (!readable || state.hidden) return null;
  return <>
    {selected && <button ref={trigger} className="comment-entry" aria-expanded={open} onClick={() => { setOpen(true); onOpenChange(true); }}>
      {current.messages.length || !writable ? 'Open comments' : 'Add comment'}
    </button>}
    {open && <aside className="comments-panel" aria-label="Comments" onPointerDown={event => event.stopPropagation()} onKeyDown={event => { event.stopPropagation(); if (event.key === 'Escape') { event.preventDefault(); close(); } }} onKeyUp={event => event.stopPropagation()}>
      <header><div><h2>Comments</h2><p>{selection?.title ?? 'Selected object'}</p></div><button aria-label="Close comments" onClick={close}>×</button></header>
      {!selected ? <p>Select one object to view comments.</p> : <>
        <div className="comments-history">
          {current.loading && <p role="status">Loading comments…</p>}
          {current.loaded && !current.messages.length && <><h3>No comments yet</h3><p>{writable ? 'Start a conversation about this object.' : 'Comments about this object will appear here.'}</p></>}
          {current.messages.map(row => <article key={row.id} data-comment-id={row.id}><div className="comment-author">{row.author.name || 'Author unavailable'}</div><time dateTime={new Date(row.createdAt).toISOString()}>{new Date(row.createdAt).toLocaleString()}</time><p data-testid="comment-message"><LinkedText text={row.body} /></p></article>)}
          {current.nextCursor && <button disabled={current.loading} onClick={() => void controller.loadMore()}>Load more comments</button>}
          {current.error && <p role="alert">{current.error}</p>}
          {!current.loaded && !current.loading && <button onClick={() => void controller.loadMore()}>Try again</button>}
        </div>
        <footer>
          {current.saved && current.draft && <p role="status">Saved on this device</p>}
          {current.savedTabs?.map(draft => <button key={draft.tabId} onClick={() => void controller.setDraft(draft.text)}>Use saved draft from another tab ({draft.tabId.slice(0, 6)})</button>)}
          {current.notice && <p role="status">{current.notice}</p>}
          {current.pending && <button disabled={current.status === 'submitting' || connection !== 'connected'} onClick={() => void controller.checkOperation()}>Check again</button>}
          {writable ? <>
            <label htmlFor="comment-body">{current.messages.length ? 'Write a reply' : 'Write a comment'}</label>
            <textarea id="comment-body" disabled={!current.restored && !current.error} ref={composer} rows={3} value={current.draft} onChange={event => void controller.setDraft(event.target.value)} />
            {connection !== 'connected' && <p>Connect to send your comment. Your draft stays on this device after it is saved.</p>}
            {current.pending && current.status === 'unknown' && <button disabled={connection !== 'connected'} onClick={() => void controller.checkOperation('cancel')}>Keep as draft</button>}
            {!current.pending && <button disabled={!current.loaded || !current.restored || !current.draft.trim() || current.status === 'submitting' || connection !== 'connected'} onClick={() => void controller.send()}>{current.messages.length ? 'Send reply' : 'Send comment'}</button>}
          </> : <p>You have Viewer access. You can read comments.</p>}
        </footer>
      </>}
    </aside>}
  </>;
}
