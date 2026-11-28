import { assertTemplateBoardAccount, checkTemplateBoard, createTemplateBoard, pendingTemplateBoard } from './create-board';
import { getSessionState, subscribeSession } from '../auth/session';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { accessScopeCurrent } from '../canvas/account/mutation-guard';
import { subscribeAccessScope, type CanvasRuntime } from '../canvas/runtime';
import { MenuIcon } from '../header/MenuIcon';
import { useBoardToolSlot } from '../header/TimerControls';
import { BUILTIN_TEMPLATES } from './catalog';
import { checkPendingTemplateInsertion, commitPreparedTemplateInsertion, hasPendingTemplateInsertion, prepareTemplateInsertion } from './native';
import { subscribeTemplateInvalidation, pendingTemplateManagement, TemplatePendingStore, type TemplatePending } from './pending';
import { TemplateManagementDialog } from './TemplateManagementDialog';
import { TemplateCaptureDialog } from './TemplateCaptureDialog';
import { TemplateOperation, templateAccountAuthority, type TemplateDraftMemory, type TemplateGalleryHandoff } from './api';
import { readGalleryTemplate, TemplateDetail, TemplateThumbnail, TemplateUnavailable, type GalleryTemplate, type ReviewedTemplate } from './TemplateDetail';
import './templates.css';

const builtins: GalleryTemplate[] = BUILTIN_TEMPLATES.filter(item => item.id !== 'blank').map(item => ({ ...item, revision: 1, kind: 'builtin' }));
export type TemplateManagementAction = 'rename' | 'replace' | 'delete';
export function TemplateGallery({ host, runtime, handoff, onClose, onInserted, onManage, accountId: libraryAccount, draftMemory }: {
  host?: EditorHost; runtime?: CanvasRuntime; accountId?: string; handoff?: TemplateGalleryHandoff;
  onClose(): void; onInserted(message: string): void;
  onManage?(action: TemplateManagementAction, item: GalleryTemplate): void;
  draftMemory?: TemplateDraftMemory;
}) {
  const newBoard = !!libraryAccount;
  const accountId = libraryAccount ?? runtime!.scope.accountId;
  const accountAuthority = useRef(templateAccountAuthority(accountId));
  const [boardName, setBoardName] = useState('');
  const boardNameInput = useRef<HTMLInputElement>(null);
  const navigate = (id: string) => { window.location.assign('/?board=' + encodeURIComponent(id) + '&focusCanvas=1'); };
  const dialog = useRef<HTMLDialogElement>(null), search = useRef<HTMLInputElement>(null), heading = useRef<HTMLHeadingElement>(null);
  const composing = useRef(false);
  const alive = useRef(false), flight = useRef(false), generation = useRef(0), handoffFocused = useRef(false);
  const focusAfterClose = useRef<HTMLElement>();
  const [tab, setTab] = useState<'builtin' | 'mine'>(handoff?.tab ?? 'builtin'), [query, setQuery] = useState('');
  const [personal, setPersonal] = useState<GalleryTemplate[]>([]), [listState, setListState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [pendingManagement, setPendingManagement] = useState<TemplatePending[]>([]);
  const [detail, setDetail] = useState<GalleryTemplate>(), [reviewed, setReviewed] = useState<ReviewedTemplate>();
  const [busy, setBusy] = useState(false), [unknown, setUnknown] = useState(false), [error, setError] = useState('');
  useEffect(() => { if (newBoard && !busy && error.startsWith('Use a board name')) boardNameInput.current?.focus(); }, [newBoard, busy, error]);
  const [notice, setNotice] = useState(''), [count, setCount] = useState(''), [menu, setMenu] = useState<string>();
  const [management, setManagement] = useState<{ action: TemplateManagementAction; item: GalleryTemplate; selection: string[] }>();
  const [managementFocus, setManagementFocus] = useState<{ id: string } | { index: number; deletedId: string }>();
  const managementOpen = useRef(false);
  useBoardToolSlot('templates', runtime?.scope.boardId ?? '', runtime?.scope.generation, () => {
    if (!newBoard && !flight.current && !managementOpen.current) onClose();
  });
  const [writable, setWritable] = useState(false), [portal, setPortal] = useState<Element>(document.fullscreenElement ?? document.body);
  const read = () => { accountAuthority.current(); if (newBoard) { if (!alive.current) throw new Error('Gallery closed.'); assertTemplateBoardAccount(accountId); return; } if (!alive.current || !host?.isConnected || !accessScopeCurrent(runtime!.scope)) throw new Error('Template access changed. Reopen the intended board.'); };
  const write = () => { read(); if (newBoard) { assertTemplateBoardAccount(accountId, true); return; } if (!accessScopeCurrent(runtime!.scope, true) || !runtime!.workspace.live?.connected) throw new Error('Reconnect to a writable board before inserting this template.'); };
  const load = async () => {
    const version = ++generation.current; setListState(value => value === 'ready' ? value : 'loading');
    const focused = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
    const focusedCard = focused?.closest('article');
    const oldCards = [...(dialog.current?.querySelectorAll<HTMLElement>('[data-template-id]') ?? [])];
    const oldIndex = oldCards.findIndex(card => card.closest('article') === focusedCard);
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 15000);
    try {
      read();
      const response = await fetch('/api/templates', { signal: controller.signal, credentials: 'same-origin', cache: 'no-store', headers: { 'X-Dali-Account': accountId } });
      read(); if (!response.ok) throw new Error('Templates could not be loaded.');
      const rows: unknown = await response.json(); read();
      if (!Array.isArray(rows) || rows.some(item => !item || typeof item.id !== 'string' || typeof item.name !== 'string' || !Number.isSafeInteger(item.revision) || item.revision < 1)) throw new Error('Templates could not be loaded.');
      const pending = await new TemplatePendingStore().list(accountId); read();
      if (version !== generation.current) return;
      setPendingManagement(pending.filter(item => ['rename','replace','delete'].includes(item.kind)));
      setPersonal(rows.map(item => ({ id: item.id, name: item.name, revision: item.revision, description: '', kind: 'mine' }))); setListState('ready');
      if (oldIndex >= 0 && !rows.some(row => row.id === oldCards[oldIndex]?.dataset.templateId) && !managementOpen.current) requestAnimationFrame(() => {
        if (document.activeElement !== focused && document.activeElement !== document.body) return;
        const cards = [...(dialog.current?.querySelectorAll<HTMLButtonElement>('[data-template-id]') ?? [])];
        (cards[Math.min(oldIndex, cards.length - 1)] ?? dialog.current?.querySelector<HTMLButtonElement>('[role=tab][aria-selected=true]'))?.focus();
      });
    } catch { if (alive.current && version === generation.current) setListState('error'); }
    finally { clearTimeout(timeout); }
  };
  useLayoutEffect(() => {
    alive.current = true; const previous = document.activeElement; focusAfterClose.current = previous instanceof HTMLElement ? previous : undefined; const panel = dialog.current!; panel.showModal(); heading.current?.focus();
    const access = () => {
      try { accountAuthority.current(); } catch { generation.current++;setPersonal([]);setDetail(undefined);setReviewed(undefined);setQuery('');setBoardName('');setManagement(undefined);onClose();return; }
      if (newBoard) { const session = getSessionState(); if (session.phase !== 'authenticated' || session.member?.accountId !== accountId) { onClose(); return; } setWritable(session.member.systemRole !== 'viewer' && navigator.onLine); return; }
      if (!accessScopeCurrent(runtime!.scope)) { generation.current++; setPersonal([]); setDetail(undefined); setReviewed(undefined); onClose(); return; }
      setWritable(accessScopeCurrent(runtime!.scope, true) && !!runtime!.workspace.live?.connected);
    };
    access(); void load();
    void (newBoard ? pendingTemplateBoard(accountId).then(Boolean) : hasPendingTemplateInsertion(runtime!)).then(value => { if (alive.current) setUnknown(value); }).catch(() => { if (alive.current) { setUnknown(true); setError('Template recovery storage is unavailable.'); } });
    const sessionUnsubscribe = subscribeSession(access), unsubscribe = subscribeAccessScope(access), connection = runtime?.workspace.live?.subscribeConnection(access);
    const changed = subscribeTemplateInvalidation(() => { if (alive.current && !flight.current) void load(); });
    const fullscreen = () => setPortal(document.fullscreenElement ?? document.body);
    document.addEventListener('fullscreenchange', fullscreen); window.addEventListener('online', access); window.addEventListener('offline', access);
    return () => { alive.current = false; generation.current++; sessionUnsubscribe();unsubscribe(); connection?.(); changed(); document.removeEventListener('fullscreenchange', fullscreen); window.removeEventListener('online', access); window.removeEventListener('offline', access); panel.close(); const destination = focusAfterClose.current; if (destination?.isConnected && (newBoard || accessScopeCurrent(runtime!.scope))) destination.focus(); };
  }, [host, runtime, accountId]);
  useLayoutEffect(() => {
    if (!handoff || handoffFocused.current || listState !== 'ready' || tab !== 'mine' || !dialog.current?.open) return;
    try { read(); } catch { return; }
    const target = [...dialog.current.querySelectorAll<HTMLButtonElement>('[data-template-id]')].find(node => node.dataset.templateId === handoff.templateId);
    if (!target?.isConnected) return;
    target.focus(); handoffFocused.current = document.activeElement === target;
  }, [handoff, personal, listState, tab, portal]);
  useLayoutEffect(() => {
    if (!managementFocus || management || listState !== 'ready' || !dialog.current?.open) return;
    if ('deletedId' in managementFocus && personal.some(item => item.id === managementFocus.deletedId)) return;
    try { read(); } catch { return; }
    const cards = [...dialog.current.querySelectorAll<HTMLButtonElement>('[data-template-id]')];
    const target = 'id' in managementFocus
      ? dialog.current.querySelector<HTMLButtonElement>(`[data-template-action="${CSS.escape(managementFocus.id)}"]`) ?? heading.current
      : cards[Math.min(Math.max(managementFocus.index, 0), cards.length - 1)] ?? heading.current;
    if (!target?.isConnected) return;
    target.focus(); if (document.activeElement === target) setManagementFocus(undefined);
  }, [managementFocus, management, personal, listState, tab, query, portal]);
  useEffect(() => { if (dialog.current && !dialog.current.open) dialog.current.showModal(); }, [portal]);
  const terms = query.trim().toLocaleLowerCase().split(/\s+/);
  const items = (tab === 'builtin' ? builtins : personal).filter(item => {
    const searchable = [item.name, item.description, item.category].join(' ').toLocaleLowerCase();
    return terms.every(term => searchable.includes(term));
  });
  useEffect(() => { const timer = setTimeout(() => setCount(`${items.length} template${items.length === 1 ? '' : 's'}`), 180); return () => clearTimeout(timer); }, [items.length, query, tab]);
  const locked = busy || unknown;
  const focusManagementOrigin = (id: string) => requestAnimationFrame(() => {
    (dialog.current?.querySelector<HTMLButtonElement>(`[data-template-action="${CSS.escape(id)}"]`) ?? dialog.current?.querySelector<HTMLButtonElement>('[role=tab][aria-selected=true]'))?.focus();
  });
  const closeManagement = () => { const id = management?.item.id; managementOpen.current = false; setManagement(undefined); if (id) setManagementFocus({ id }); };
  const completeManagement = async (action: TemplateManagementAction, id: string) => {
    const old = items.findIndex(item => item.id === id);
    managementOpen.current = false; setManagement(undefined); setNotice(action === 'delete' ? 'Template deleted' : action === 'rename' ? 'Template renamed' : 'Template content replaced');
    await load(); try { read(); } catch { return; }
    setManagementFocus(action === 'delete' ? { index: old, deletedId: id } : { id });
  };
  const manage = async (action: TemplateManagementAction, item: GalleryTemplate) => {
    if (locked || managementOpen.current) return;
    try {
      read(); const pending = await pendingTemplateManagement(new TemplatePendingStore(), accountId, item.id); read();
      const actual = pending ? pending.kind as TemplateManagementAction : action;
      setMenu(undefined); managementOpen.current = true;
      setManagement({ action: actual, item, selection: host ? host.std.get(GfxControllerIdentifier).selection.selectedElements.map(model => model.id) : [] });
      onManage?.(actual, item);
    } catch { setError('Template recovery storage is unavailable. Try again before managing this template.'); }
  };
  const close = () => { if (!locked && !flight.current) onClose(); };
  const back = () => {
    const id = detail?.id; setDetail(undefined); setReviewed(undefined); setError('');
    requestAnimationFrame(() => { const button = [...(dialog.current?.querySelectorAll<HTMLButtonElement>('[data-template-id]') ?? [])].find(node => node.dataset.templateId === id); (button ?? search.current)?.focus(); });
  };
  const dismissTop = () => {
    if (locked || flight.current || composing.current) return;
    if (menu) { const id = menu; setMenu(undefined); focusManagementOrigin(id); }
    else if (detail) back();
    else close();
  };
  const insert = async () => {
    if (flight.current || unknown || !reviewed) return;
    flight.current = true; setBusy(true); setError(''); setNotice('Preparing template…');
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 15000);
    try {
      write();
      const latest = await readGalleryTemplate(reviewed, accountId, controller.signal, write); write();
      if (latest.revision !== reviewed.revision || latest.digest !== reviewed.digest || latest.name !== reviewed.name) {
        setReviewed(undefined); setDetail(latest); setNotice('This template changed. Review the updated content, then choose ' + (newBoard ? 'Create board' : 'Insert template') + ' again.'); return;
      }
      if (newBoard) { setNotice('Creating board…'); const result = await createTemplateBoard(accountId, latest, boardName); read(); navigate(result.summary.id); return; }
      const prepared = await prepareTemplateInsertion(host!, runtime!, latest.envelope, { templateId: latest.id, templateRevision: latest.revision, sourceDigest: latest.digest }); write();
      setNotice('Inserting template…');
      const result = await commitPreparedTemplateInsertion(prepared); read();
      focusAfterClose.current = host!;
      onInserted(result.fallback ? 'Template placed beside existing content. Board save status is shown separately.' : 'Template inserted. Board save status is shown separately.'); onClose();
    } catch (cause) {
      if (!alive.current || (!newBoard && !accessScopeCurrent(runtime!.scope))) return;
      if (cause instanceof TemplateUnavailable) { setPersonal(rows => rows.filter(item => item.id !== reviewed.id)); back(); setNotice(cause.message); void load().then(() => requestAnimationFrame(() => search.current?.focus())); }
      else { const pending = await (newBoard ? pendingTemplateBoard(accountId).then(Boolean) : hasPendingTemplateInsertion(runtime!)).catch(() => true); if (!alive.current) return; setUnknown(pending); setError(pending ? newBoard ? 'This board creation is unconfirmed. Check status before creating again.' : 'This insertion is unconfirmed. Check status before inserting again.' : cause instanceof Error ? cause.message : 'This template could not be inserted.'); }
    } finally { clearTimeout(timeout); flight.current = false; if (alive.current) { setBusy(false); setNotice(value => /^(Preparing|Inserting) template/.test(value) ? '' : value); } }
  };
  const check = async () => {
    if (flight.current) return; flight.current = true; setBusy(true); setError('');
    try {
      read(); if (newBoard) { const result = await checkTemplateBoard(accountId); read(); if (result) navigate(result.summary.id); else { setUnknown(false); setNotice('This board was not created. Review the template before trying again.'); } return; } const result = await checkPendingTemplateInsertion(runtime!); read();
      const pending = await (newBoard ? pendingTemplateBoard(accountId).then(Boolean) : hasPendingTemplateInsertion(runtime!)); read(); setUnknown(pending);
      if (pending) throw new Error('This insertion is still unconfirmed. Check status again.');
      setNotice((result as { acknowledged?: boolean } | undefined)?.acknowledged ? 'Template insertion confirmed.' : 'Template insertion was not applied. Review the template before trying again.');
    } catch (cause) { if (alive.current && (newBoard || accessScopeCurrent(runtime!.scope))) setError(cause instanceof Error ? cause.message : 'The insertion could not be checked.'); }
    finally { flight.current = false; if (alive.current) setBusy(false); }
  };
  const checkManagement = async (pending: TemplatePending) => {
    if (flight.current || managementOpen.current) return;
    flight.current = true; setBusy(true); setError('');
    try {
      read(); const operation = new TemplateOperation(pending, new TemplatePendingStore(), fetch, read);
      await operation.check(true); read();
      if (operation.result) await completeManagement(pending.kind as TemplateManagementAction, pending.targetId!);
      else if (operation.state === 'definitivelyRejected') { setNotice('This template action was not applied. Review the template before trying again.'); await load(); }
      else setError('This template action is still unconfirmed. Check status again.');
    } catch (cause) { if (alive.current) setError(cause instanceof Error ? cause.message : 'Template status could not be checked.'); }
    finally { flight.current = false; if (alive.current) setBusy(false); }
  };
  return createPortal(<dialog ref={dialog} className={`template-capture template-gallery${detail ? ' template-gallery--detail' : ''}`} aria-label={detail ? `${detail.name} template` : 'Templates'} aria-busy={busy}
    onCancel={event => { event.preventDefault(); event.stopPropagation(); dismissTop(); }} onKeyUp={event => event.stopPropagation()} onPointerDown={event => event.stopPropagation()}
    onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; }}
    onKeyDown={event => { event.stopPropagation(); if (event.key === 'Escape' && (composing.current || event.nativeEvent.isComposing)) event.preventDefault(); if (event.key === 'Tab') { const nodes = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"]),input:not(:disabled),[tabindex="0"]')].filter(node => node.getClientRects().length > 0); const first = nodes[0], last = nodes.at(-1); if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); } } }}>
    <header className="template-gallery__header">
      {detail && <button className="template-gallery__icon" type="button" aria-label="Back to templates" title="Back to templates" disabled={locked} onClick={back}><MenuIcon name="chevron-left" /></button>}
      <div className="template-gallery__heading">
        <h2 ref={heading} tabIndex={-1}>{detail?.name ?? (tab === 'mine' ? 'My templates' : 'Templates')}</h2>
        {!detail && <p className="template-gallery__summary">{newBoard ? 'Create a private board' : 'Insert into ' + runtime!.descriptor.summary.title}</p>}
      </div>
      <button className="template-gallery__icon" type="button" aria-label="Close templates" title="Close templates" disabled={locked} onClick={close}><MenuIcon name="close" /></button>
    </header>
    {detail ? <TemplateDetail item={detail} accountId={accountId} destination={newBoard ? 'New private board' : runtime!.descriptor.summary.title} assertCurrent={read} onReady={setReviewed} /> : <>
      <div className="template-gallery__filters">
        <div role="tablist" aria-label="Template catalog">{(['builtin', 'mine'] as const).map(value => <button key={value} type="button" role="tab" aria-selected={tab === value} tabIndex={tab === value ? 0 : -1} onClick={() => { setTab(value); setMenu(undefined); }} onKeyDown={event => { if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) { event.preventDefault(); const next = event.key === 'Home' ? 'builtin' : event.key === 'End' ? 'mine' : value === 'builtin' ? 'mine' : 'builtin'; setTab(next); (event.currentTarget.parentElement?.children[next === 'builtin' ? 0 : 1] as HTMLElement)?.focus(); } }}>{value === 'builtin' ? 'Built-in' : 'My templates'}</button>)}</div>
        <div className="template-gallery__search">
          <MenuIcon name="search" />
          <input type="search" ref={search} aria-label="Search templates" placeholder="Search templates" value={query} onChange={event => setQuery(event.target.value)} />
          {query && <button className="template-gallery__icon" type="button" aria-label="Clear search" title="Clear search" onClick={() => { setQuery(''); search.current?.focus(); }}><MenuIcon name="close" /></button>}
        </div>
      </div>
      <div className="template-gallery__body" role="tabpanel" aria-label={tab === 'builtin' ? 'Built-in' : 'My templates'}>
        <div className="template-gallery__list-meta">
          <p className="template-gallery__summary" role="status" aria-live="polite">{tab === 'mine' && listState !== 'ready' ? listState === 'loading' ? 'Loading templates…' : 'Templates unavailable' : count}</p>
          {tab === 'mine' && <p className="template-gallery__summary">Private to you</p>}
        </div>
        {tab === 'mine' && pendingManagement.length > 0 && <div className="template-gallery__summary"><p>Some template actions are unconfirmed. Check their status before making another change.</p>{pendingManagement.map(pending => <button key={pending.operationId} type="button" disabled={busy || managementOpen.current} onClick={() => void checkManagement(pending)}>Check pending template {pending.kind === 'delete' ? 'deletion' : pending.kind === 'rename' ? 'rename' : 'replacement'}</button>)}</div>}
        {tab === 'mine' && listState === 'loading' ? <div className="template-gallery__grid" aria-label="Loading templates"><div className="template-gallery__preview" /><div className="template-gallery__preview" /></div> : tab === 'mine' && listState === 'error' ? <div className="template-gallery__empty"><p role="alert">Templates could not be loaded. Retry loading to get the latest list.</p><button type="button" onClick={() => void load()}>Retry loading</button></div> : items.length ? <div className="template-gallery__grid">{items.map(item => <article key={item.id} className="template-gallery__card">
          <button type="button" aria-label={`Preview ${item.name}`} data-template-id={item.id} onClick={() => { setBoardName(item.name); setDetail(item); setReviewed(undefined); setNotice(''); setError(''); requestAnimationFrame(() => dialog.current?.querySelector<HTMLButtonElement>('header button')?.focus()); }}>
            <TemplateThumbnail item={item} accountId={accountId} assertCurrent={read} /><strong title={item.name}>{item.name}</strong><span>{item.description || 'Saved canvas content'}</span>
          </button>
          {item.kind === 'mine' && <><button type="button" data-template-action={item.id} disabled={locked} aria-label={`Actions for ${item.name}`} aria-expanded={menu === item.id} title={`Actions for ${item.name}`} onClick={() => setMenu(menu === item.id ? undefined : item.id)}><MenuIcon name="more" /></button>{menu === item.id && <div className="template-gallery__actions">{(['rename', 'replace', 'delete'] as const).map(action => <button key={action} type="button" disabled={locked || action === 'replace' && (newBoard || !writable)} aria-describedby={action === 'replace' && newBoard ? 'template-replace-guidance' : undefined} onClick={() => void manage(action, item)}>{action === 'rename' ? 'Rename template' : action === 'replace' ? 'Replace content' : 'Delete template'}</button>)}{newBoard && <p id="template-replace-guidance">Open an editable board to replace this template’s content.</p>}</div>}</>}
        </article>)}</div> : <div className="template-gallery__empty">{query ? <p>No templates match your search. Clear search to see this tab’s templates.</p> : <><h3>No saved templates yet</h3><p>{writable ? 'Open a board you can edit, select content, then choose Save as template.' : 'Saved templates appear here. Capture requires permission to edit an eligible board.'}</p></>}</div>}
      </div>
    </>}
    {detail && newBoard && <label className="template-gallery__summary">Board name<input ref={boardNameInput} aria-describedby={error ? 'template-action-error' : undefined} value={boardName} disabled={locked} onChange={event => setBoardName(event.target.value)} /></label>}
    <footer>{notice && <p role="status">{notice}</p>}{error && <p id="template-action-error" className="template-capture__error" role="alert">{error}</p>}{!writable && <p role="status">{newBoard ? 'Reconnect with board creation access to create this board.' : 'Reconnect to a writable board before inserting a template.'}</p>}
      {unknown ? <button type="button" disabled={busy} onClick={() => void check()}>{busy ? 'Checking status…' : 'Check status'}</button> : detail && <button type="button" className="djai-primary" disabled={busy || !reviewed || !writable} onClick={() => void insert()}>{busy ? newBoard ? 'Creating board…' : 'Inserting template…' : newBoard ? 'Create board' : 'Insert template'}</button>}
    </footer>
    {management && (management.action === 'replace' && host && runtime ? <TemplateCaptureDialog host={host} runtime={runtime} draftMemory={draftMemory} selection={management.selection} replacement={management.item} onClose={closeManagement} onOpenGallery={closeManagement} onReplaced={id => void completeManagement('replace', id)} onReviewLatest={revision => {
      managementOpen.current = false; setManagement(undefined); setDetail({ ...management.item, revision }); setReviewed(undefined); setNotice('This template changed. Review the latest preview before continuing.'); void load();
    }} /> :
      <TemplateManagementDialog item={management.item} kind={management.action} accountId={accountId} onClose={closeManagement} onComplete={(action, id) => void completeManagement(action, id)} />)}
  </dialog>, portal);
}
