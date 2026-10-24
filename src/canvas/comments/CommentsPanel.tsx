import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { nativeReservationTargets } from '../../../server/boards/change-footprint';
import { getActiveAccessScope, subscribeAccessScope, type CanvasRuntime } from '../runtime';
import { accessScopeCurrent } from '../account/mutation-guard';
import { finishCanvasEditing } from '../account/reservations';
import { summarizeCanvasSelection, type CanvasSelectionSummary } from '../selection-summary';
import { CommentStorage, commentTabId, COMMENT_STORAGE_ERROR } from './storage';
import { commentDigest, type CommentOperation, type CommentDraft } from './types';
import './comments.css';

type Message = { id: string; threadId: string; sequence: number; body: string; author: { name: string }; createdAt: number };
type History = { messages: Message[]; nextCursor: string | null; thread: { id: string; version: number } | null };
type Submission = CommentOperation & { docId: string; operationId: string; tabId: string; connectionId: string; epoch: string; action: 'send'; body: string; expectedVersion: null; reservationToken: string };
type Conversation = { draftVersion?: number; localSaved?: boolean; draftLoaded?: boolean; savedTabs?: CommentDraft[]; draft: string; messages: Message[]; loaded: boolean; loading: boolean; nextCursor: string | null; pending?: Submission; sending?: boolean; error?: string; notice?: string };
const empty = (): Conversation => ({ draft: '', messages: [], loaded: false, loading: false, nextCursor: null });

function LinkedText({ text }: { text: string }) {
  return <>{text.split(/(https?:\/\/[^\s]+)/g).map((part, index) => {
    let safe = false;
    try { const url = new URL(part); safe = ['http:', 'https:'].includes(url.protocol); } catch { /* Plain text. */ }
    return safe ? <a key={index} href={part} target="_blank" rel="noopener noreferrer" aria-label={`${part} (opens in a new tab)`}>{part}</a> : <Fragment key={index}>{part}</Fragment>;
  })}</>;
}

/** Mounted state owns drafts and uncertain operation identity; opening never publishes. */
export function CommentsPanel({ host, runtime, onOpenChange }: { host: EditorHost; runtime: CanvasRuntime; onOpenChange: (open: boolean) => void }) {
  useSyncExternalStore(subscribeAccessScope, getActiveAccessScope);
  const storage = useRef(new CommentStorage()).current;
  const localTab = useRef(commentTabId()).current;
  const scopeFor = (entityId: string) => ({ ...runtime.scope, docId: runtime.descriptor.contentDocId, entityId });
  const live = runtime.workspace.live;
  const connection = useSyncExternalStore(live?.subscribeConnection ?? (() => () => {}), () => live?.connectionState ?? 'disconnected');
  const [selection, setSelection] = useState<CanvasSelectionSummary | null>(null);
  const [open, setOpen] = useState(false);
  const [conversations, setConversations] = useState<Record<string, Conversation>>({});
  const entries = useRef(conversations); entries.current = conversations;
  const mounted = useRef(true);
  const trigger = useRef<HTMLButtonElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const selected = selection?.count === 1 ? selection.key : null;
  const readable = accessScopeCurrent(runtime.scope);
  const writable = accessScopeCurrent(runtime.scope, true) && !host.store.readonly;
  const current = selected ? conversations[selected] ?? empty() : empty();
  const update = (entity: string, change: Partial<Conversation>) => {
    if (!mounted.current || !accessScopeCurrent(runtime.scope)) return;
    // Update the ref synchronously to fence repeated activation before React renders.
    const next = { ...entries.current, [entity]: { ...(entries.current[entity] ?? empty()), ...change } };
    entries.current = next; setConversations(next);
  };
  const headers = () => ({ 'X-Dali-Account': runtime.scope.accountId, 'X-Dali-Request': '1', 'X-Dali-Recovery-Epoch': runtime.descriptor.recoveryEpoch, 'Content-Type': 'application/json' });
  const url = (entity: string) => `/api/boards/${encodeURIComponent(runtime.scope.boardId)}/comments/${encodeURIComponent(entity)}`;
  const close = () => { setOpen(false); onOpenChange(false); trigger.current?.focus(); };
  useEffect(() => {
    mounted.current = true;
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
    return () => { mounted.current = false; subscription.unsubscribe(); host.removeEventListener('pointerdown', pointerDown, true); host.removeEventListener('pointerup', pointerUp, true); onOpenChange(false); };
  }, [host, onOpenChange]);
  useEffect(() => { if (!readable) { entries.current = {}; setConversations({}); setOpen(false); onOpenChange(false); } }, [readable, onOpenChange]);
  async function setDraft(entity: string, text: string) {
    const version = (entries.current[entity]?.draftVersion ?? 0) + 1;
    update(entity, { draft: text, draftVersion: version, localSaved: false });
    try { await storage.writeDraft(scopeFor(entity), { text, version, tabId: localTab }); if (entries.current[entity]?.draftVersion === version) update(entity, { localSaved: true }); }
    catch { update(entity, { localSaved: false, error: COMMENT_STORAGE_ERROR }); }
  }
  async function restoreDraft(entity: string) {
    const initialVersion = entries.current[entity]?.draftVersion;
    try {
      const drafts = await storage.readDrafts(scopeFor(entity));
      const own = drafts.find(row => row.tabId === localTab);
      const pending = await storage.readSubmissions(scopeFor(entity));
      if (entries.current[entity]?.draftVersion !== initialVersion) return;
      update(entity, { draftLoaded: true, ...(own ? { draft: own.text, draftVersion: own.version, localSaved: true } : {}), savedTabs: drafts.filter(row => row.tabId !== localTab && row.text),
        ...(pending[0] ? { pending: { ...pending[0], docId: pending[0].scope.docId, action: 'send', expectedVersion: null, connectionId: '', reservationToken: '' }, notice: 'Checking whether your comment was sent' } : {}) });
    } catch { update(entity, { draftLoaded: true, error: COMMENT_STORAGE_ERROR }); }
  }
  useEffect(() => { if (open && selected && readable && !entries.current[selected]?.draftLoaded) void restoreDraft(selected); }, [open, selected, readable]);
  async function load(entity: string, more = false) {
    const previous = entries.current[entity] ?? empty();
    if (previous.loading) return;
    update(entity, { loading: true, error: undefined });
    try {
      const response = await fetch(`${url(entity)}?docId=${encodeURIComponent(runtime.descriptor.contentDocId)}${more && previous.nextCursor ? `&cursor=${encodeURIComponent(previous.nextCursor)}` : ''}`, { headers: headers(), cache: 'no-store' });
      if (!response.ok) throw new Error('load');
      const history = await response.json() as History;
      if (!Array.isArray(history.messages)) throw new Error('load');
      update(entity, { messages: more ? [...previous.messages, ...history.messages] : history.messages, nextCursor: history.nextCursor, loaded: true, loading: false });
    } catch { update(entity, { loading: false, error: 'Comments could not be loaded. Try again.' }); }
  }
  useEffect(() => { if (open && selected && readable && !entries.current[selected]?.loaded) void load(selected); }, [open, selected, readable]);
  useEffect(() => { if (open && current.loaded && writable && !current.messages.length) composer.current?.focus(); }, [open, selected, current.loaded]);
  async function send(entity: string, reconcile = false) {
    const state = entries.current[entity] ?? empty();
    if (!writable || !live?.connected || state.sending || (state.pending && !reconcile) || (!state.pending && !state.draft.trim())) return;
    if (!state.pending && new TextEncoder().encode(state.draft).length > 16_384) { update(entity, { error: 'Comments must be 16,384 UTF-8 bytes or fewer.' }); return; }
    update(entity, { sending: true, error: undefined, notice: 'Sending…' });
    let token: string | undefined; let submission = state.pending; let submitted = false;
    try {
      submission = submission ?? { docId: runtime.descriptor.contentDocId, operationId: crypto.randomUUID(), tabId: live.transportTabId,
        epoch: runtime.descriptor.recoveryEpoch, action: 'send', body: state.draft, expectedVersion: null, scope: scopeFor(entity), draftVersion: state.draftVersion ?? 1, draftTabId: localTab, digest: '', connectionId: '', reservationToken: '' };
      if (!submission.digest) submission.digest = await commentDigest(submission);
      const { connectionId: _connection, reservationToken: _lease, docId: _doc, ...operation } = submission;
      try { await storage.writeSubmission(operation); } catch { update(entity, { error: COMMENT_STORAGE_ERROR, sending: false, notice: undefined }); return; }
      await finishCanvasEditing(host);
      await runtime.workspace.waitForSynced();
      if (!accessScopeCurrent(runtime.scope, true)) throw new Error('authority');
      const targets = nativeReservationTargets(runtime.store.spaceDoc, [entity]);
      if (!targets?.length) throw new Error('anchor');
      token = await live.acquire(targets);
      submission = { ...submission, connectionId: live.transportConnectionId!, reservationToken: token };
      update(entity, { pending: submission });
      submitted = true;
      const response = await fetch(url(entity) + '/operations', { method: 'POST', headers: headers(), body: JSON.stringify(submission), cache: 'no-store' });
      if (!response.ok) {
        if (response.status >= 500) throw new Error('uncertain');
        update(entity, { sending: false, pending: undefined, notice: undefined, error: 'Your comment could not be sent. Your draft is ready to try again.' }); return;
      }
      const result = await response.json();
      if (result.acknowledged !== true || result.operationId !== submission.operationId || typeof result.message?.id !== 'string') throw new Error('uncertain');
      await storage.reconcileSubmission(submission, { status: 'acknowledged', result });
      const latest = entries.current[entity] ?? state;
      update(entity, { sending: false, pending: undefined, draft: latest.draftVersion === submission.draftVersion && latest.draft === submission.body ? '' : latest.draft,
        messages: latest.messages.some(row => row.id === result.message.id) ? latest.messages : [...latest.messages, result.message], notice: 'Comment sent' });
    } catch {
      update(entity, { sending: false, ...(submitted ? { pending: submission, notice: 'Checking whether your comment was sent', error: undefined } : { notice: undefined, error: 'Another change is in progress. Your draft is preserved. Try again when it finishes.' }) });
    } finally { if (token) try { await live.release(token); } catch { /* Lease expires or disconnect fences it. */ } }
  }
  if (!readable) return null;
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
          {current.nextCursor && <button disabled={current.loading} onClick={() => void load(selected, true)}>Load more comments</button>}
          {current.error && <p role="alert">{current.error}</p>}
          {!current.loaded && !current.loading && <button onClick={() => void load(selected)}>Try again</button>}
        </div>
        <footer>
          {current.localSaved && current.draft && <p role="status">Saved on this device</p>}
          {current.savedTabs?.map(draft => <button key={draft.tabId} onClick={() => void setDraft(selected!, draft.text)}>Use saved draft from another tab ({draft.tabId.slice(0, 6)})</button>)}
          {current.notice && <p role="status">{current.notice}</p>}
          {writable ? <>
            <label htmlFor="comment-body">{current.messages.length ? 'Write a reply' : 'Write a comment'}</label>
            <textarea id="comment-body" ref={composer} rows={3} value={current.draft} onChange={event => void setDraft(selected, event.target.value)} />
            {connection !== 'connected' && <p>Connect to send your comment. Your draft stays on this device after it is saved.</p>}
            {current.pending ? <button disabled={current.sending || connection !== 'connected'} onClick={() => void send(selected, true)}>Check again</button> : <button disabled={!current.loaded || !current.draftLoaded || !current.draft.trim() || current.sending || connection !== 'connected'} onClick={() => void send(selected)}>{current.messages.length ? 'Send reply' : 'Send comment'}</button>}
          </> : <p>You have Viewer access. You can read comments.</p>}
        </footer>
      </>}
    </aside>}
  </>;
}
