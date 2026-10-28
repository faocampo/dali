import { Fragment, useEffect, useLayoutEffect, type MutableRefObject, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { commentReservationTargets, resolveCommentAnchor } from './anchors';
import { getActiveAccessScope, subscribeAccessScope, type CanvasRuntime } from '../runtime';
import { accessScopeCurrent } from '../account/mutation-guard';
import { finishCanvasEditing } from '../account/reservations';
import { summarizeCanvasSelection, type CanvasSelectionSummary } from '../selection-summary';
import { CommentStorage, commentTabId } from './storage';
import { semanticPayload, type CommentOperation, type CommentReceipt, type CommentScope } from './types';
import { CommentController, CommentAccessError, emptyCommentState } from './controller';
import { MenuIcon } from '../../header/MenuIcon';
import './comments.css';

function LinkedText({ text }: { text: string }) {
  return <>{text.split(/(https?:\/\/[^\s]+)/g).map((part, index) => {
    let safe = false;
    try { const url = new URL(part); safe = ['http:', 'https:'].includes(url.protocol); } catch { /* Plain text. */ }
    return safe ? <a key={index} href={part} target="_blank" rel="noopener noreferrer" aria-label={`${part} (opens in a new tab)`}>{part}</a> : <Fragment key={index}>{part}</Fragment>;
  })}</>;
}


function DeleteCommentDialog({ busy, onKeep, onDelete, onRestore }: { busy: boolean; onKeep(): void; onDelete(): void; onRestore(): void }) {
 const dialog = useRef<HTMLDialogElement>(null); const keep = useRef<HTMLButtonElement>(null);
 useEffect(() => { const element = dialog.current!; element.showModal(); keep.current?.focus(); return () => { element.close(); onRestore(); }; }, []);
 return createPortal(<dialog ref={dialog} className="board-action-dialog comment-delete-dialog" aria-label="Delete comment?" aria-busy={busy} onPointerDown={event => event.stopPropagation()} onKeyDown={event => event.stopPropagation()} onKeyUp={event => event.stopPropagation()} onCancel={event => { event.preventDefault(); if (!busy) onKeep(); }}><h2>Delete comment?</h2><p>Delete this comment? Existing replies will remain.</p><button ref={keep} disabled={busy} onClick={onKeep}>Keep comment</button><button className="access-destructive" disabled={busy} onClick={onDelete}>Delete comment</button></dialog>, document.body);
}

/** The controller owns durable drafts and immutable submissions; opening only reads. */
type CommentsPanelProps = { host: EditorHost; runtime: CanvasRuntime; onOpenChange: (open: boolean) => void; openRequest?: { entityId: string; serial: number } };
type MutationError = { entityId: string; action: string; code?: string };

export function CommentsPanel(props: CommentsPanelProps) {
  const { host, runtime } = props;
  const live = runtime.workspace.live;
  const mutationError = useRef<MutationError>();
  const [active, setActive] = useState<{ host: EditorHost; runtime: CanvasRuntime; controller: CommentController }>();
  // Own the controller in the same effect that disposes it. StrictMode replays
  // setup/cleanup, and a disposed controller must never be reused by the view.
  useEffect(() => {
    const authority = (scope: CommentScope, write = false) => scope.accountId === runtime.scope.accountId && scope.boardId === runtime.scope.boardId && scope.docId === runtime.descriptor.contentDocId && accessScopeCurrent(runtime.scope, write) && (!write || !host.store.readonly);
    const headers = () => ({ 'X-Dali-Account': runtime.scope.accountId, 'X-Dali-Request': '1', 'X-Dali-Recovery-Epoch': runtime.descriptor.recoveryEpoch, 'Content-Type': 'application/json' });
    const base = `/api/boards/${encodeURIComponent(runtime.scope.boardId)}/comments`;
    const decoded = async (response: Response) => { if ([401, 403].includes(response.status)) throw new CommentAccessError(); const value = await response.json(); if (!response.ok) { if (response.status === 404 && value.code !== 'COMMENT_ANCHOR_UNAVAILABLE') throw new CommentAccessError(); throw new Error('Comment request failed'); } return value; };
    const rememberReceipt = (operation: CommentOperation, result: { rejected?: boolean; code?: string } | undefined) => { mutationError.current = result?.rejected ? { entityId: operation.scope.entityId, action: operation.action, code: result.code } : undefined; };
    const controller = new CommentController({ storage: new CommentStorage(), authority, connected: () => navigator.onLine && !!live?.connected, epoch: () => runtime.descriptor.recoveryEpoch, transportTabId: () => live?.transportTabId ?? '', tabId: commentTabId(),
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
            rememberReceipt(operation, result);
            return { status: result.rejected === true ? 'rejected' : result.acknowledged === true ? 'acknowledged' : 'unknown', result } as CommentReceipt;
          } finally { if (token) try { await live?.release(token); } catch { /* Server lease expiry fences interruption. */ } }
        },
        check: async (operation, mode) => {
          if (!authority(operation.scope, mode === 'cancel')) throw new CommentAccessError();
          const path = `${base}/operations/${encodeURIComponent(operation.operationId)}`;
          const receipt = mode === 'cancel'
            ? decoded(await fetch(path + '/reconcile', { method: 'POST', headers: headers(), cache: 'no-store', body: JSON.stringify({ ...semanticPayload(operation), digest: operation.digest, mode }) }))
            : decoded(await fetch(path + `?tabId=${encodeURIComponent(operation.tabId)}&digest=${operation.digest}&epoch=${encodeURIComponent(operation.epoch)}`, { headers: headers(), cache: 'no-store' }));
          const result = await receipt; rememberReceipt(operation, result.result); return result;
        },
      },
    });
    setActive({ host, runtime, controller });
    return () => controller.dispose();
  }, [host, runtime, live]);
  if (!active || active.host !== host || active.runtime !== runtime) return null;
  return <CommentsPanelView {...props} controller={active.controller} mutationError={mutationError} />;
}

function CommentsPanelView({ host, runtime, onOpenChange, openRequest, controller, mutationError }: CommentsPanelProps & { controller: CommentController; mutationError: MutableRefObject<MutationError | undefined> }) {
  useSyncExternalStore(subscribeAccessScope, getActiveAccessScope);
  const live = runtime.workspace.live;
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => { const update = () => setOnline(navigator.onLine); window.addEventListener('online', update); window.addEventListener('offline', update); return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); }; }, []);
  const transportConnection = useSyncExternalStore(live?.subscribeConnection ?? (() => () => {}), () => live?.connectionState ?? 'disconnected');
  const connection = online ? transportConnection : 'disconnected';
  const [selection, setSelection] = useState<CanvasSelectionSummary | null>(null);
  const [open, setOpen] = useState(false);
  const [activating, setActivating] = useState(false); const [activationError, setActivationError] = useState('');
  const activationBusy = useRef(false);
  const [showResolved, setShowResolved] = useState(false); const [justResolved, setJustResolved] = useState(false);
  const [actions, setActions] = useState<string>(); const [editing, setEditing] = useState<{ id: string; body: string; version: number }>(); const [deleting, setDeleting] = useState<{ id: string; version: number }>();
  const trigger = useRef<HTMLButtonElement>(null); const composer = useRef<HTMLTextAreaElement>(null);
  const panel = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null); const initiator = useRef<HTMLElement | null>(null); const focusedThread = useRef<string>();
  const actionMenu = useRef<HTMLDivElement>(null);
  const editComposer = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => { if (editing) editComposer.current?.focus(); }, [editing?.id]);
  const restoreActions = (id: string) => { const button = panel.current?.querySelector<HTMLButtonElement>(`[data-comment-id="${CSS.escape(id)}"] button[aria-haspopup="menu"]`); (button ?? heading.current)?.focus({ preventScroll: true }); };
  useLayoutEffect(() => { if (actions) actionMenu.current?.querySelector<HTMLButtonElement>('[role=menuitem]')?.focus(); }, [actions]);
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
    if (!open) initiator.current = document.activeElement instanceof HTMLElement ? document.activeElement : host;
    setSelection({ key: anchor.scope.entityId, count: 1, kind: 'object', title: anchor.label }); setOpen(true); onOpenChange(true);
  }, [openRequest, host, runtime, onOpenChange]);
  useEffect(() => {
    if (!live) return;
    const changed = () => { const snapshot = live.getCommentSnapshot(); if (snapshot) void controller.applySnapshot(snapshot); else controller.clearProtected(); };
    const unsubscribe = live.subscribeComments(changed); const snapshot = live.getCommentSnapshot(); if (snapshot) void controller.applySnapshot(snapshot);
    return unsubscribe;
  }, [controller, live]);
  const state = useSyncExternalStore(controller.subscribe, controller.getState);
  const current = state.scope?.entityId === selected ? state : emptyCommentState();
  const send = async () => {
    if (live) { await controller.send(); return; }
    if (activationBusy.current || !online || !runtime.activateCommentSend || !accessScopeCurrent(runtime.scope, true)) return;
    activationBusy.current = true; setActivating(true); setActivationError('');
    const priorReadonly = host.store.readonly;
    try {
      await finishCanvasEditing(host); await runtime.workspace.waitForSynced();
      const operation = await controller.prepareActivationSend(); if (!operation) return;
      host.store.readonly = true;
      await runtime.activateCommentSend(operation);
    } catch { if (accessScopeCurrent(runtime.scope)) setActivationError('Your comment has not been confirmed. Your draft is kept on this device. Choose Send to try activation again.'); }
    finally { if (getActiveAccessScope()?.generation === runtime.scope.generation) host.store.readonly = priorReadonly; activationBusy.current = false; setActivating(false); }
  };
  useEffect(() => {
    const request = runtime.explicitCommentSend;
    if (!request || request.claimed || request.cancelled || !accessScopeCurrent(runtime.scope, true)) return;
    const anchor = resolveCommentAnchor(host.std.get(GfxControllerIdentifier), { ...runtime.scope, docId: runtime.descriptor.contentDocId }, request.operation.scope.entityId);
    if (!anchor?.visible) { request.cancelled = true; return; }
    host.std.get(GfxControllerIdentifier).selection.set({ elements: [anchor.scope.entityId], editing: false });
    setSelection({ key: anchor.scope.entityId, count: 1, kind: 'object', title: anchor.label }); setOpen(true); onOpenChange(true);
  }, [host, runtime, onOpenChange]);
  useEffect(() => {
    const request = runtime.explicitCommentSend;
    if (!request || request.claimed || request.cancelled || !current.loaded || !current.restored || current.pending?.operationId !== request.operation.operationId || !accessScopeCurrent(runtime.scope, true) || !live?.connected) return;
    request.claimed = true; void controller.continueExplicitSend(request.operation);
  }, [controller, current.loaded, current.restored, current.pending, live, runtime]);
  useLayoutEffect(() => {
    if (open && narrow && document.activeElement === document.body) (composer.current ?? panel.current?.querySelector<HTMLButtonElement>('button'))?.focus({ preventScroll: true });
  });
  useLayoutEffect(() => { const element = composer.current; if (!element) return; element.style.height = 'auto'; element.style.height = `${Math.min(160, Math.max(90, element.scrollHeight + 2))}px`; }, [current.draft, open, viewport.width, current.thread?.resolved]);
  useEffect(() => { setActions(undefined); setEditing(undefined); setDeleting(undefined); }, [selected, readable]);
  useEffect(() => { setJustResolved(false); if (open) setShowResolved(false); }, [open, selected]);
  useEffect(() => { if (current.notice === 'Thread resolved') setJustResolved(true); if (current.notice === 'Comment updated') setEditing(undefined); }, [current.notice]);
  const hiddenResolved = !!current.thread?.resolved && !showResolved && !justResolved;
  const newReplies = controller.getNewReplies();
  const notice = current.pending?.action !== 'send' && current.pending && current.status === 'unknown' ? 'This change may already be saved. Choose Check again to confirm.' : current.notice;
  const rejected = current.status === 'rejected' && mutationError.current?.entityId === selected ? mutationError.current : undefined;
  const errorMessage = current.error && rejected?.action === 'delete' ? 'The comment could not be deleted. Try again.' : current.error && rejected?.action === 'edit' && rejected.code === 'COMMENT_VERSION_CONFLICT' ? 'This comment changed while you were editing. Your text is preserved. Review the latest version before trying again.' : current.error;
  const [announcement, setAnnouncement] = useState('');
  const announced = useRef({ notice: '', loading: false, replies: false });
  useEffect(() => {
    if (!open || !readable) { setAnnouncement(''); announced.current = { notice: readable ? announced.current.notice : '', loading: false, replies: false }; return; }
    const previous = announced.current;
    if (current.loading && !previous.loading) setAnnouncement('Loading comments…');
    else if (notice && notice !== previous.notice) setAnnouncement(notice);
    else if (newReplies.length > 0 && !previous.replies) setAnnouncement('New replies');
    else if (!current.loading && previous.loading && !notice) setAnnouncement('');
    announced.current = { notice: notice ?? previous.notice, loading: current.loading, replies: newReplies.length > 0 };
  }, [open, readable, notice, current.loading, newReplies.length]);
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
  const close = () => { panel.current?.close(); setOpen(false); setActions(undefined); onOpenChange(false); const target = initiator.current; (target?.isConnected ? target : host).focus({ preventScroll: true }); };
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

  useEffect(() => { controller.refreshAuthority(); if (!readable) { setOpen(false); onOpenChange(false); } }, [controller, readable, writable, connection, onOpenChange]);
  useEffect(() => { if (open && selected && readable) void controller.selectEntity({ accountId: runtime.scope.accountId, boardId: runtime.scope.boardId, generation: runtime.scope.generation, docId: runtime.descriptor.contentDocId, entityId: selected }); }, [controller, open, selected, readable, runtime]);
  useEffect(() => {
    if (!open) { focusedThread.current = undefined; return; }
    if (!selected || !current.loaded || !current.restored || focusedThread.current === selected) return;
    focusedThread.current = selected;
    (writable && !current.messages.length && !current.thread?.resolved ? composer.current : heading.current)?.focus({ preventScroll: true });
  }, [open, selected, current.loaded, current.restored, writable, current.messages.length, current.thread?.resolved]);
  if (!readable || state.hidden) return null;
  const panelWidth = Math.min(360, viewport.width - 32);
  const panelTop = narrow ? viewport.top + 16 : Math.max(viewport.top + 16, (document.querySelector('header')?.getBoundingClientRect().bottom ?? 56) + 16);
  const panelHeight = Math.max(0, viewport.height - (panelTop - viewport.top) - (narrow ? 16 : 80));
  return <>
    {selected && <button ref={trigger} className="comment-entry" aria-expanded={open} onClick={event => { initiator.current = event.currentTarget; setOpen(true); onOpenChange(true); }}>
      {current.messages.length || !writable ? 'Open comments' : 'Add comment'}
    </button>}
    {open && createPortal(<dialog ref={panel} className="comments-panel" data-compact={panelHeight < 600} aria-label="Comments" aria-modal={narrow} style={{ width: panelWidth, height: panelHeight, left: viewport.left + viewport.width - panelWidth - 16, top: panelTop }} onCancel={event => { event.preventDefault(); if (actions) { const id = actions; setActions(undefined); restoreActions(id); } else close(); }} onPointerDown={event => event.stopPropagation()} onKeyDown={event => { event.stopPropagation(); if (event.key === 'Escape' && !event.nativeEvent.isComposing) { event.preventDefault(); if (actions) { const id = actions; setActions(undefined); restoreActions(id); } else if (editing) { setEditing(undefined); restoreActions(editing.id); } else close(); } }} onKeyUp={event => event.stopPropagation()}>
      <header><div><h2 ref={heading} tabIndex={-1}>Comments</h2><div className="comment-disclosure" tabIndex={0} aria-label={selection?.title ?? 'Selected object'}><p>{selection?.title ?? 'Selected object'}</p><span className="comment-tooltip" role="tooltip">{selection?.title ?? 'Selected object'}</span></div></div><button className="comment-tooltip-trigger comment-icon-button" aria-label="Close comments" onClick={close}><MenuIcon name="close" /><span className="comment-tooltip" role="tooltip">Close comments</span></button></header>
      {selected && current.thread && <div className="comments-thread-controls"><label><input type="checkbox" checked={showResolved} onChange={event => setShowResolved(event.target.checked)} /> Show resolved</label>{writable && (!hiddenResolved || showResolved) && <button disabled={busy || connection !== 'connected'} onClick={async () => { const action = current.thread?.resolved ? 'reopen' : 'resolve'; await controller.send(action, { body: '', expectedVersion: current.thread!.version }); if (controller.getState().status === 'acknowledged' && action === 'resolve') setJustResolved(true); }}><MenuIcon name={current.thread.resolved ? 'refresh' : 'check'} />{current.thread.resolved ? 'Reopen thread' : 'Resolve thread'}</button>}</div>}
      {!selected ? <p>Select one object to view comments.</p> : <>
        {hiddenResolved ? <div className="comments-history"><p>This conversation is resolved. Choose Show resolved to read it.</p><button onClick={() => setShowResolved(true)}>Show resolved</button></div> : <div ref={historyElement} className="comments-history" style={{ overflowAnchor: 'none' }} onScroll={captureReading}>

          {current.loaded && !current.messages.length && <><h3>No comments yet</h3><p>{writable ? 'Start a conversation about this object.' : 'Comments about this object will appear here.'}</p></>}
          <ol>{current.messages.map(row => <li key={row.id} data-comment-id={row.id}><article><div className="comment-disclosure" tabIndex={0} aria-label={row.author?.name || 'Author unavailable'}><div className="comment-author">{row.author?.name || 'Author unavailable'}</div><span className="comment-tooltip" role="tooltip">{row.author?.name || 'Author unavailable'}</span></div><time dateTime={new Date(row.createdAt).toISOString()} title={new Date(row.createdAt).toLocaleString()}>{new Date(row.createdAt).toLocaleString()}</time>{row.editedAt && <span className="comment-metadata">Edited</span>}
            {editing?.id === row.id ? <><label htmlFor="comment-edit">Edit comment</label><textarea ref={editComposer} id="comment-edit" value={editing.body} onChange={event => setEditing({ ...editing, body: event.target.value })} /><button disabled={busy || !editing.body.trim() || connection !== 'connected'} onClick={async () => { await controller.send('edit', { body: editing.body, messageId: row.id, expectedVersion: editing.version }); if (controller.getState().status === 'acknowledged') { setEditing(undefined); restoreActions(row.id); } }}>Save changes</button><button disabled={busy} onClick={() => { setEditing(undefined); restoreActions(row.id); }}>Cancel edit</button></> : <p data-testid="comment-message">{row.deleted ? 'Comment deleted' : <LinkedText text={row.body} />}</p>}
            {writable && !row.deleted && (row.trustedAuthorId === runtime.scope.accountId || owner) && <><button className="comment-more comment-icon-button" title="More actions" aria-label="More actions" aria-haspopup="menu" aria-expanded={actions === row.id} disabled={busy} onClick={() => setActions(actions === row.id ? undefined : row.id)}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></svg></button>{actions === row.id && <div className="comment-actions-menu" ref={actionMenu} role="menu" aria-label="Comment actions" onKeyDown={event => { if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) { event.preventDefault(); const items = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('[role=menuitem]')]; const index = items.indexOf(document.activeElement as HTMLButtonElement); items[event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length]?.focus(); } }}>{row.trustedAuthorId === runtime.scope.accountId && <button role="menuitem" onClick={() => { setEditing({ id: row.id, body: row.body, version: row.version }); setActions(undefined); }}><MenuIcon name="Edit" />Edit comment</button>}<button className="comment-delete-action" role="menuitem" onClick={() => { setDeleting({ id: row.id, version: row.version }); setActions(undefined); }}><MenuIcon name="delete" />Delete comment</button></div>}</>}
          </article></li>)}</ol>
          {current.nextCursor && <button disabled={current.loading} onClick={() => void controller.loadMore()}>Load more comments</button>}
          {errorMessage && <p role="alert">{errorMessage}</p>}
          {!current.loaded && !current.loading && <button onClick={() => void controller.loadMore()}>Try again</button>}
        </div>}
        <footer aria-busy={current.status === 'submitting'}>
          {newReplies.length > 0 && <div><button onClick={() => controller.revealNewReplies()}>New replies</button></div>}
          {current.saved && current.draft && <p>Saved on this device</p>}
          {current.savedTabs?.map(draft => <button key={draft.tabId} onClick={() => void controller.setDraft(draft.text)}>Use saved draft from another tab ({draft.tabId.slice(0, 6)})</button>)}
          <p role="status" aria-live="polite" aria-atomic="true">{announcement}</p>
          {current.pending && <button disabled={current.status === 'submitting' || connection !== 'connected'} onClick={() => void controller.checkOperation()}>Check again</button>}
          {writable ? current.thread?.resolved ? !hiddenResolved && <p>This conversation is resolved. Reopen it to reply.</p> : <>
            <label htmlFor="comment-body">{current.messages.length ? 'Write a reply' : 'Write a comment'}</label>
            <textarea id="comment-body" disabled={!current.restored && !current.error} ref={composer} rows={3} value={current.draft} onChange={event => void controller.setDraft(event.target.value)} />
            {activationError && <p role="alert">{activationError}</p>}
            {activating && <p role="status">Activating collaboration to send your comment…</p>}
            {connection !== 'connected' && <p>{online && !live ? 'Sending activates collaboration for this board.' : current.saved && current.draft ? 'You’re offline. Your draft is saved on this device. Send it when you reconnect.' : 'Connect to send your comment. Your draft stays on this device after it is saved.'}</p>}
            {current.pending && current.status === 'unknown' && <button disabled={connection !== 'connected'} onClick={() => void controller.checkOperation('cancel')}>Keep as draft</button>}
            {(!current.pending || !live) && <button className="comment-send" disabled={activating || !current.loaded || !current.restored || !current.draft.trim() || current.status === 'submitting' || !online || (!!live && connection !== 'connected')} onClick={() => void send()}>{current.messages.length ? 'Send reply' : 'Send comment'}</button>}
          </> : <p>You have Viewer access. You can read comments.</p>}
        </footer>
      </>}
    </dialog>, document.body)}
    {deleting && writable && <DeleteCommentDialog busy={busy} onRestore={() => restoreActions(deleting.id)} onKeep={() => setDeleting(undefined)} onDelete={async () => { await controller.send('delete', { body: '', messageId: deleting.id, expectedVersion: deleting.version }); setDeleting(undefined); }} />}
  </>;
}
