import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { commentReservationTargets, resolveCommentAnchor } from './anchors';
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


function DeleteCommentDialog({ busy, onKeep, onDelete }: { busy: boolean; onKeep(): void; onDelete(): void }) {
 const dialog = useRef<HTMLDialogElement>(null); const keep = useRef<HTMLButtonElement>(null);
 useEffect(() => { const element = dialog.current!; const previous = document.activeElement; element.showModal(); keep.current?.focus(); return () => { element.close(); if (previous instanceof HTMLElement && previous.isConnected) previous.focus(); }; }, []);
 return createPortal(<dialog ref={dialog} className="board-action-dialog" aria-label="Delete comment" onPointerDown={event => event.stopPropagation()} onKeyDown={event => event.stopPropagation()} onCancel={event => { event.preventDefault(); if (!busy) onKeep(); }}><h2>Delete comment</h2><p>Delete this comment? Replies stay in their original order.</p><button ref={keep} disabled={busy} onClick={onKeep}>Keep comment</button><button className="access-destructive" disabled={busy} onClick={onDelete}>Delete comment</button></dialog>, document.body);
}

/** The controller owns durable drafts and immutable submissions; opening only reads. */
export function CommentsPanel({ host, runtime, onOpenChange, openRequest }: { host: EditorHost; runtime: CanvasRuntime; onOpenChange: (open: boolean) => void; openRequest?: { entityId: string; serial: number } }) {
  useSyncExternalStore(subscribeAccessScope, getActiveAccessScope);
  const live = runtime.workspace.live;
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => { const update = () => setOnline(navigator.onLine); window.addEventListener('online', update); window.addEventListener('offline', update); return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); }; }, []);
  const transportConnection = useSyncExternalStore(live?.subscribeConnection ?? (() => () => {}), () => live?.connectionState ?? 'disconnected');
  const connection = online ? transportConnection : 'disconnected';
  const [selection, setSelection] = useState<CanvasSelectionSummary | null>(null);
  const [open, setOpen] = useState(false);
  const [showResolved, setShowResolved] = useState(false); const [justResolved, setJustResolved] = useState(false);
  const [actions, setActions] = useState<string>(); const [editing, setEditing] = useState<{ id: string; body: string; version: number }>(); const [deleting, setDeleting] = useState<{ id: string; version: number }>();
  const trigger = useRef<HTMLButtonElement>(null); const composer = useRef<HTMLTextAreaElement>(null);
  const panel = useRef<HTMLDialogElement>(null);
  const [viewport, setViewport] = useState(() => ({ width: window.visualViewport?.width ?? innerWidth, height: window.visualViewport?.height ?? innerHeight, left: window.visualViewport?.offsetLeft ?? 0, top: window.visualViewport?.offsetTop ?? 0 }));
  const narrow = viewport.width < 768;
  useEffect(() => {
    const update = () => setViewport({ width: window.visualViewport?.width ?? innerWidth, height: window.visualViewport?.height ?? innerHeight, left: window.visualViewport?.offsetLeft ?? 0, top: window.visualViewport?.offsetTop ?? 0 });
    window.addEventListener('resize', update); window.visualViewport?.addEventListener('resize', update); window.visualViewport?.addEventListener('scroll', update);
    return () => { window.removeEventListener('resize', update); window.visualViewport?.removeEventListener('resize', update); window.visualViewport?.removeEventListener('scroll', update); };
  }, []);
  useLayoutEffect(() => {
    const element = panel.current; if (!open || !element) return;
    const focused = document.activeElement; const retained = element.contains(focused) ? focused : null;
    if (element.open) element.close();
    if (narrow) element.showModal(); else element.show();
    if (retained instanceof HTMLElement) retained.focus({ preventScroll: true });
    return () => element.close();
  }, [open, narrow]);
  const historyElement = useRef<HTMLDivElement>(null);
  const selected = selection?.count === 1 ? selection.key : null;
  const readable = accessScopeCurrent(runtime.scope);
  const writable = accessScopeCurrent(runtime.scope, true) && !host.store.readonly;
  useEffect(() => {
    if (!openRequest || !accessScopeCurrent(runtime.scope)) return;
    const anchor = resolveCommentAnchor(host.std.get(GfxControllerIdentifier), { ...runtime.scope, docId: runtime.descriptor.contentDocId }, openRequest.entityId);
    if (!anchor?.visible) return;
    setSelection({ key: anchor.scope.entityId, count: 1, kind: 'object', title: anchor.label }); setOpen(true); onOpenChange(true);
  }, [openRequest, host, runtime, onOpenChange]);
  const controller = useMemo(() => {
    const authority = (scope: CommentScope, write = false) => scope.accountId === runtime.scope.accountId && scope.boardId === runtime.scope.boardId && scope.docId === runtime.descriptor.contentDocId && accessScopeCurrent(runtime.scope, write) && (!write || !host.store.readonly);
    const headers = () => ({ 'X-Dali-Account': runtime.scope.accountId, 'X-Dali-Request': '1', 'X-Dali-Recovery-Epoch': runtime.descriptor.recoveryEpoch, 'Content-Type': 'application/json' });
    const base = `/api/boards/${encodeURIComponent(runtime.scope.boardId)}/comments`;
    const decoded = async (response: Response) => { if ([401, 403].includes(response.status)) throw new CommentAccessError(); const value = await response.json(); if (!response.ok) { if (response.status === 404 && value.code !== 'COMMENT_ANCHOR_UNAVAILABLE') throw new CommentAccessError(); throw new Error('Comment request failed'); } return value; };
    return new CommentController({ storage: new CommentStorage(), authority, connected: () => navigator.onLine && !!live?.connected, epoch: () => runtime.descriptor.recoveryEpoch, transportTabId: () => live?.transportTabId ?? '', tabId: commentTabId(),
      transport: {
        history: async (scope, cursor) => decoded(await fetch(`${base}/${encodeURIComponent(scope.entityId)}?docId=${encodeURIComponent(scope.docId)}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`, { headers: headers(), cache: 'no-store' })),
        submit: async operation => {
          let token: string | undefined;
          try {
            await finishCanvasEditing(host); await runtime.workspace.waitForSynced();
            if (!authority(operation.scope, true) || operation.epoch !== runtime.descriptor.recoveryEpoch) throw new CommentAccessError();
            const targets = commentReservationTargets(runtime.store.spaceDoc, operation.scope.entityId);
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
  useEffect(() => {
    if (!live) return;
    const changed = () => { const snapshot = live.getCommentSnapshot(); if (snapshot) void controller.applySnapshot(snapshot); else controller.clearProtected(); };
    const unsubscribe = live.subscribeComments(changed); const snapshot = live.getCommentSnapshot(); if (snapshot) void controller.applySnapshot(snapshot);
    return unsubscribe;
  }, [controller, live]);
  const state = useSyncExternalStore(controller.subscribe, controller.getState);
  const current = state.scope?.entityId === selected ? state : emptyCommentState();
  useLayoutEffect(() => {
    if (open && narrow && document.activeElement === document.body) (composer.current ?? panel.current?.querySelector<HTMLButtonElement>('button'))?.focus({ preventScroll: true });
  });
  useLayoutEffect(() => { const element = composer.current; if (!element) return; element.style.height = 'auto'; element.style.height = `${Math.min(160, Math.max(90, element.scrollHeight + 2))}px`; }, [current.draft, open, viewport.width, current.thread?.resolved]);
  useEffect(() => { setActions(undefined); setEditing(undefined); setDeleting(undefined); }, [selected, readable]);
  useEffect(() => { setJustResolved(false); if (open) setShowResolved(false); }, [open, selected]);
  useEffect(() => { if (current.notice === 'Thread resolved') setJustResolved(true); if (current.notice === 'Comment updated') setEditing(undefined); }, [current.notice]);
  const hiddenResolved = !!current.thread?.resolved && !showResolved && !justResolved;
  const newReplies = controller.getNewReplies();
  const captureReading = () => {
    const element = historyElement.current;
    if (!element || current.scope?.entityId !== selected || !current.loaded) return;
    const top = element.getBoundingClientRect().top;
    const first = [...element.querySelectorAll<HTMLElement>('[data-comment-id]')].find(row => row.getBoundingClientRect().bottom > top);
    controller.setReading({ messageId: first?.dataset.commentId, offset: first ? first.getBoundingClientRect().top - top : 0, atEnd: element.scrollHeight - element.scrollTop - element.clientHeight <= 4 });
  };
  useLayoutEffect(() => {
    const element = historyElement.current;
    if (!element || !current.loaded) return;
    const reading = controller.getReading();
    if (reading.atEnd) element.scrollTop = element.scrollHeight;
    else {
      const row = [...element.querySelectorAll<HTMLElement>('[data-comment-id]')].find(row => row.dataset.commentId === reading.messageId);
      if (row) element.scrollTop += row.getBoundingClientRect().top - element.getBoundingClientRect().top - reading.offset;
    }
    captureReading();
  });
  const busy = current.status === 'submitting' || !!current.pending;
  const owner = getActiveAccessScope()?.role === 'owner';
  const close = () => { setOpen(false); onOpenChange(false); trigger.current?.focus(); };
  useEffect(() => {
    const gfx = host.std.get(GfxControllerIdentifier);
    const sync = () => {
      if (accessScopeCurrent(runtime.scope, true)) {
        const summary = summarizeCanvasSelection(gfx.selection.selectedElements.filter(model => resolveCommentAnchor(gfx, { ...runtime.scope, docId: runtime.descriptor.contentDocId }, model.id)?.visible));
        const anchor = summary?.count === 1 ? resolveCommentAnchor(gfx, { ...runtime.scope, docId: runtime.descriptor.contentDocId }, summary.key) : null;
        setSelection(summary && anchor ? { ...summary, title: anchor.label } : summary);
      }
      else setSelection(previous => previous && resolveCommentAnchor(gfx, { ...runtime.scope, docId: runtime.descriptor.contentDocId }, previous.key)?.visible ? previous : null);
    };
    // Native read-only mode uses Hand navigation and has no editing selection.
    // Hit-test a click into local conversation selection without changing the document.
    let down: { x: number; y: number } | undefined;
    const pointerDown = (event: PointerEvent) => { down = event.button === 0 ? { x: event.clientX, y: event.clientY } : undefined; };
    const pointerUp = (event: PointerEvent) => {
      const start = down; down = undefined;
      if (accessScopeCurrent(runtime.scope, true) || !accessScopeCurrent(runtime.scope) || !start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 4) return;
      const [x, y] = gfx.viewport.toModelCoordFromClientCoord([event.clientX, event.clientY]);
      const model = gfx.getElementByPoint(x, y);
      const anchor = model ? resolveCommentAnchor(gfx, { ...runtime.scope, docId: runtime.descriptor.contentDocId }, model.id) : null;
      setSelection(anchor?.visible ? { key: anchor.scope.entityId, count: 1, kind: 'object', title: anchor.label } : null);
    };
    host.addEventListener('pointerdown', pointerDown, true); host.addEventListener('pointerup', pointerUp, true);
    sync(); const subscriptions = [gfx.selection.slots.updated.subscribe(sync), host.store.slots.blockUpdated.subscribe(sync), gfx.surface?.elementUpdated.subscribe(sync), gfx.surface?.elementRemoved.subscribe(sync), gfx.surface?.elementAdded.subscribe(sync)];
    return () => { subscriptions.forEach(subscription => subscription?.unsubscribe()); host.removeEventListener('pointerdown', pointerDown, true); host.removeEventListener('pointerup', pointerUp, true); onOpenChange(false); };
  }, [host, onOpenChange]);

  useEffect(() => () => controller.dispose(), [controller]);
  useEffect(() => { controller.refreshAuthority(); if (!readable) { setOpen(false); onOpenChange(false); } }, [controller, readable, writable, connection, onOpenChange]);
  useEffect(() => { if (open && selected && readable) void controller.selectEntity({ accountId: runtime.scope.accountId, boardId: runtime.scope.boardId, generation: runtime.scope.generation, docId: runtime.descriptor.contentDocId, entityId: selected }); }, [controller, open, selected, readable, runtime]);
  useEffect(() => { if (open && current.loaded && writable && !current.messages.length) composer.current?.focus(); }, [open, selected, current.loaded, writable]);
  if (!readable || state.hidden) return null;
  const panelWidth = Math.min(360, viewport.width - 32);
  const panelTop = narrow ? viewport.top + 16 : Math.max(viewport.top + 16, (document.querySelector('header')?.getBoundingClientRect().bottom ?? 56) + 16);
  const panelHeight = Math.max(0, viewport.height - (panelTop - viewport.top) - (narrow ? 16 : 80));
  return <>
    {selected && <button ref={trigger} className="comment-entry" aria-expanded={open} onClick={() => { setOpen(true); onOpenChange(true); }}>
      {current.messages.length || !writable ? 'Open comments' : 'Add comment'}
    </button>}
    {open && createPortal(<dialog ref={panel} className="comments-panel" data-compact={panelHeight < 600} aria-label="Comments" aria-modal={narrow} style={{ width: panelWidth, height: panelHeight, left: viewport.left + viewport.width - panelWidth - 16, top: panelTop }} onCancel={event => { event.preventDefault(); close(); }} onPointerDown={event => event.stopPropagation()} onKeyDown={event => { event.stopPropagation(); if (event.key === 'Escape') { event.preventDefault(); close(); } }} onKeyUp={event => event.stopPropagation()}>
      <header><div><h2>Comments</h2><p title={selection?.title}>{selection?.title ?? 'Selected object'}</p></div><button aria-label="Close comments" onClick={close}>×</button></header>
      {selected && current.thread && <div className="comments-thread-controls"><label><input type="checkbox" checked={showResolved} onChange={event => setShowResolved(event.target.checked)} /> Show resolved</label>{writable && (!hiddenResolved || showResolved) && <button disabled={busy || connection !== 'connected'} onClick={async () => { const action = current.thread?.resolved ? 'reopen' : 'resolve'; await controller.send(action, { body: '', expectedVersion: current.thread!.version }); if (controller.getState().status === 'acknowledged' && action === 'resolve') setJustResolved(true); }}>{current.thread.resolved ? 'Reopen thread' : 'Resolve thread'}</button>}</div>}
      {!selected ? <p>Select one object to view comments.</p> : <>
        {hiddenResolved ? <div className="comments-history"><p>This conversation is resolved. Choose Show resolved to read it.</p><button onClick={() => setShowResolved(true)}>Show resolved</button></div> : <div ref={historyElement} className="comments-history" style={{ overflowAnchor: 'none' }} onScroll={captureReading}>
          {current.loading && <p role="status">Loading comments…</p>}
          {current.loaded && !current.messages.length && <><h3>No comments yet</h3><p>{writable ? 'Start a conversation about this object.' : 'Comments about this object will appear here.'}</p></>}
          <ol>{current.messages.map(row => <li key={row.id} data-comment-id={row.id}><article><div className="comment-author" title={row.author?.name || 'Author unavailable'}>{row.author?.name || 'Author unavailable'}</div><time dateTime={new Date(row.createdAt).toISOString()} title={new Date(row.createdAt).toLocaleString()}>{new Date(row.createdAt).toLocaleString()}</time>{row.editedAt && <span className="comment-metadata">Edited</span>}
            {editing?.id === row.id ? <><label htmlFor="comment-edit">Edit comment</label><textarea id="comment-edit" value={editing.body} onChange={event => setEditing({ ...editing, body: event.target.value })} /><button disabled={busy || !editing.body.trim() || connection !== 'connected'} onClick={async () => { await controller.send('edit', { body: editing.body, messageId: row.id, expectedVersion: editing.version }); if (!controller.getState().pending) setEditing(undefined); }}>Save changes</button><button disabled={busy} onClick={() => setEditing(undefined)}>Cancel edit</button></> : <p data-testid="comment-message">{row.deleted ? 'Comment deleted' : <LinkedText text={row.body} />}</p>}
            {writable && !row.deleted && (row.trustedAuthorId === runtime.scope.accountId || owner) && <><button aria-label="More actions" aria-expanded={actions === row.id} disabled={busy} onClick={() => setActions(actions === row.id ? undefined : row.id)}>More actions</button>{actions === row.id && <div>{row.trustedAuthorId === runtime.scope.accountId && <button onClick={() => { setEditing({ id: row.id, body: row.body, version: row.version }); setActions(undefined); }}>Edit comment</button>}<button onClick={() => { setDeleting({ id: row.id, version: row.version }); setActions(undefined); }}>Delete comment</button></div>}</>}
          </article></li>)}</ol>
          {current.nextCursor && <button disabled={current.loading} onClick={() => void controller.loadMore()}>Load more comments</button>}
          {current.error && <p role="alert">{current.error}</p>}
          {!current.loaded && !current.loading && <button onClick={() => void controller.loadMore()}>Try again</button>}
        </div>}
        <footer>
          {newReplies.length > 0 && <div><p role="status" aria-live="polite">New replies</p><button onClick={() => controller.revealNewReplies()}>New replies</button></div>}
          {current.saved && current.draft && <p role="status">Saved on this device</p>}
          {current.savedTabs?.map(draft => <button key={draft.tabId} onClick={() => void controller.setDraft(draft.text)}>Use saved draft from another tab ({draft.tabId.slice(0, 6)})</button>)}
          {current.notice && <p role="status">{current.notice}</p>}
          {current.pending && <button disabled={current.status === 'submitting' || connection !== 'connected'} onClick={() => void controller.checkOperation()}>Check again</button>}
          {writable ? current.thread?.resolved ? !hiddenResolved && <p>This conversation is resolved. Reopen it to reply.</p> : <>
            <label htmlFor="comment-body">{current.messages.length ? 'Write a reply' : 'Write a comment'}</label>
            <textarea id="comment-body" disabled={!current.restored && !current.error} ref={composer} rows={3} value={current.draft} onChange={event => void controller.setDraft(event.target.value)} />
            {connection !== 'connected' && <p>{current.saved && current.draft ? 'You’re offline. Your draft is saved on this device. Send it when you reconnect.' : 'Connect to send your comment. Your draft stays on this device after it is saved.'}</p>}
            {current.pending && current.status === 'unknown' && <button disabled={connection !== 'connected'} onClick={() => void controller.checkOperation('cancel')}>Keep as draft</button>}
            {!current.pending && <button className="comment-send" disabled={!current.loaded || !current.restored || !current.draft.trim() || current.status === 'submitting' || connection !== 'connected'} onClick={() => void controller.send()}>{current.messages.length ? 'Send reply' : 'Send comment'}</button>}
          </> : <p>You have Viewer access. You can read comments.</p>}
        </footer>
      </>}
    </dialog>, document.body)}
    {deleting && writable && <DeleteCommentDialog busy={busy} onKeep={() => setDeleting(undefined)} onDelete={async () => { await controller.send('delete', { body: '', messageId: deleting.id, expectedVersion: deleting.version }); setDeleting(undefined); }} />}
  </>;
}
