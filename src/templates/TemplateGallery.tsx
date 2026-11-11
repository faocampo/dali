import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { EditorHost } from '@blocksuite/affine/std';
import { accessScopeCurrent } from '../canvas/account/mutation-guard';
import { subscribeAccessScope, type CanvasRuntime } from '../canvas/runtime';
import { BUILTIN_TEMPLATES } from './catalog';
import { checkPendingTemplateInsertion, commitPreparedTemplateInsertion, hasPendingTemplateInsertion, prepareTemplateInsertion } from './native';
import { subscribeTemplateInvalidation } from './pending';
import type { TemplateGalleryHandoff } from './api';
import { readGalleryTemplate, TemplateDetail, TemplateThumbnail, TemplateUnavailable, type GalleryTemplate, type ReviewedTemplate } from './TemplateDetail';
import './templates.css';

const builtins: GalleryTemplate[] = BUILTIN_TEMPLATES.filter(item => item.id !== 'blank').map(item => ({ ...item, revision: 1, kind: 'builtin' }));
export type TemplateManagementAction = 'rename' | 'replace' | 'delete';
export function TemplateGallery({ host, runtime, handoff, onClose, onInserted, onManage }: {
  host: EditorHost; runtime: CanvasRuntime; handoff?: TemplateGalleryHandoff;
  onClose(): void; onInserted(message: string): void;
  onManage?(action: TemplateManagementAction, item: GalleryTemplate): void;
}) {
  const dialog = useRef<HTMLDialogElement>(null), search = useRef<HTMLInputElement>(null);
  const alive = useRef(false), flight = useRef(false), generation = useRef(0), handoffFocused = useRef(false);
  const [tab, setTab] = useState<'builtin' | 'mine'>(handoff?.tab ?? 'builtin'), [query, setQuery] = useState('');
  const [personal, setPersonal] = useState<GalleryTemplate[]>([]), [listState, setListState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [detail, setDetail] = useState<GalleryTemplate>(), [reviewed, setReviewed] = useState<ReviewedTemplate>();
  const [busy, setBusy] = useState(false), [unknown, setUnknown] = useState(false), [error, setError] = useState('');
  const [notice, setNotice] = useState(''), [count, setCount] = useState(''), [menu, setMenu] = useState<string>();
  const [writable, setWritable] = useState(false), [portal, setPortal] = useState<Element>(document.fullscreenElement ?? document.body);
  const read = () => { if (!alive.current || !host.isConnected || !accessScopeCurrent(runtime.scope)) throw new Error('Template access changed. Reopen the intended board.'); };
  const write = () => { read(); if (!accessScopeCurrent(runtime.scope, true) || !runtime.workspace.live?.connected) throw new Error('Reconnect to a writable board before inserting this template.'); };
  const load = async () => {
    const version = ++generation.current; setListState('loading');
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 15000);
    try {
      read();
      const response = await fetch('/api/templates', { signal: controller.signal, credentials: 'same-origin', cache: 'no-store', headers: { 'X-Dali-Account': runtime.scope.accountId } });
      read(); if (!response.ok) throw new Error('Templates could not be loaded.');
      const rows: unknown = await response.json(); read();
      if (!Array.isArray(rows) || rows.some(item => !item || typeof item.id !== 'string' || typeof item.name !== 'string' || !Number.isSafeInteger(item.revision) || item.revision < 1)) throw new Error('Templates could not be loaded.');
      if (version !== generation.current) return;
      setPersonal(rows.map(item => ({ id: item.id, name: item.name, revision: item.revision, description: '', kind: 'mine' }))); setListState('ready');
      if (handoff && !handoffFocused.current) { handoffFocused.current = true; requestAnimationFrame(() => [...(dialog.current?.querySelectorAll<HTMLButtonElement>('[data-template-id]') ?? [])].find(node => node.dataset.templateId === handoff.templateId)?.focus()); }
    } catch { if (alive.current && version === generation.current) setListState('error'); }
    finally { clearTimeout(timeout); }
  };
  useEffect(() => {
    alive.current = true; const previous = document.activeElement; const panel = dialog.current!; panel.showModal(); search.current?.focus();
    const access = () => {
      if (!accessScopeCurrent(runtime.scope)) { generation.current++; setPersonal([]); setDetail(undefined); setReviewed(undefined); onClose(); return; }
      setWritable(accessScopeCurrent(runtime.scope, true) && !!runtime.workspace.live?.connected);
    };
    access(); void load();
    void hasPendingTemplateInsertion(runtime).then(value => { if (alive.current) setUnknown(value); }).catch(() => { if (alive.current) { setUnknown(true); setError('Template recovery storage is unavailable.'); } });
    const unsubscribe = subscribeAccessScope(access), connection = runtime.workspace.live?.subscribeConnection(access);
    const changed = subscribeTemplateInvalidation(() => { if (alive.current && !flight.current) void load(); });
    const fullscreen = () => setPortal(document.fullscreenElement ?? document.body);
    document.addEventListener('fullscreenchange', fullscreen); window.addEventListener('online', access); window.addEventListener('offline', access);
    return () => { alive.current = false; generation.current++; unsubscribe(); connection?.(); changed(); document.removeEventListener('fullscreenchange', fullscreen); window.removeEventListener('online', access); window.removeEventListener('offline', access); panel.close(); if (previous instanceof HTMLElement && previous.isConnected && accessScopeCurrent(runtime.scope)) previous.focus(); };
  }, [host, runtime]);
  useEffect(() => { if (dialog.current && !dialog.current.open) dialog.current.showModal(); }, [portal]);
  const items = (tab === 'builtin' ? builtins : personal).filter(item => `${item.name} ${item.description}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  useEffect(() => { const timer = setTimeout(() => setCount(`${items.length} template${items.length === 1 ? '' : 's'}`), 180); return () => clearTimeout(timer); }, [items.length, query, tab]);
  const locked = busy || unknown;
  const close = () => { if (!locked && !flight.current) onClose(); };
  const back = () => {
    const id = detail?.id; setDetail(undefined); setReviewed(undefined); setError('');
    requestAnimationFrame(() => { const button = [...(dialog.current?.querySelectorAll<HTMLButtonElement>('[data-template-id]') ?? [])].find(node => node.dataset.templateId === id); (button ?? search.current)?.focus(); });
  };
  const insert = async () => {
    if (flight.current || unknown || !reviewed) return;
    flight.current = true; setBusy(true); setError(''); setNotice('Preparing template…');
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 15000);
    try {
      write();
      const latest = await readGalleryTemplate(reviewed, runtime.scope.accountId, controller.signal, write); write();
      if (latest.revision !== reviewed.revision || latest.digest !== reviewed.digest || latest.name !== reviewed.name) {
        setReviewed(undefined); setDetail(latest); setNotice('This template changed. Review the updated content, then choose Insert template again.'); return;
      }
      const prepared = await prepareTemplateInsertion(host, runtime, latest.envelope, { templateId: latest.id, templateRevision: latest.revision, sourceDigest: latest.digest }); write();
      setNotice('Inserting template…');
      const result = await commitPreparedTemplateInsertion(prepared); read();
      onInserted(result.fallback ? 'Template placed beside existing content. Board save status is shown separately.' : 'Template inserted. Board save status is shown separately.'); onClose(); requestAnimationFrame(() => host.focus());
    } catch (cause) {
      if (!alive.current || !accessScopeCurrent(runtime.scope)) return;
      if (cause instanceof TemplateUnavailable) { back(); setNotice(cause.message); void load().then(() => requestAnimationFrame(() => search.current?.focus())); }
      else { const pending = await hasPendingTemplateInsertion(runtime).catch(() => true); if (!alive.current) return; setUnknown(pending); setError(pending ? 'This insertion is unconfirmed. Check status before inserting again.' : cause instanceof Error ? cause.message : 'This template could not be inserted.'); }
    } finally { clearTimeout(timeout); flight.current = false; if (alive.current) { setBusy(false); setNotice(value => /^(Preparing|Inserting) template/.test(value) ? '' : value); } }
  };
  const check = async () => {
    if (flight.current) return; flight.current = true; setBusy(true); setError('');
    try {
      read(); const result = await checkPendingTemplateInsertion(runtime); read();
      const pending = await hasPendingTemplateInsertion(runtime); read(); setUnknown(pending);
      if (pending) throw new Error('This insertion is still unconfirmed. Check status again.');
      setNotice((result as { acknowledged?: boolean } | undefined)?.acknowledged ? 'Template insertion confirmed.' : 'Template insertion was not applied. Review the template before trying again.');
    } catch (cause) { if (alive.current && accessScopeCurrent(runtime.scope)) setError(cause instanceof Error ? cause.message : 'The insertion could not be checked.'); }
    finally { flight.current = false; if (alive.current) setBusy(false); }
  };
  return createPortal(<dialog ref={dialog} className={`template-capture template-gallery${detail ? ' template-gallery--detail' : ''}`} aria-label={detail ? `${detail.name} template` : 'Templates'} aria-busy={busy}
    onCancel={event => { event.preventDefault(); close(); }} onKeyUp={event => event.stopPropagation()} onPointerDown={event => event.stopPropagation()}
    onKeyDown={event => { event.stopPropagation(); if (event.key === 'Tab') { const nodes = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),[tabindex="0"]')]; const first = nodes[0], last = nodes.at(-1); if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); } } }}>
    <header>{detail && <button type="button" disabled={locked} onClick={back}>Back to templates</button>}<h2>{detail?.name ?? 'Templates'}</h2><button type="button" disabled={locked} onClick={close}>Close templates</button></header>
    {detail ? <TemplateDetail item={detail} accountId={runtime.scope.accountId} destination={runtime.descriptor.summary.title} assertCurrent={read} onReady={setReviewed} /> : <>
      <div className="template-gallery__filters"><p className="template-gallery__summary">Insert into {runtime.descriptor.summary.title}</p>
        <div role="tablist" aria-label="Template catalog">{(['builtin', 'mine'] as const).map(value => <button key={value} type="button" role="tab" aria-selected={tab === value} tabIndex={tab === value ? 0 : -1} onClick={() => { setTab(value); setMenu(undefined); }} onKeyDown={event => { if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) { event.preventDefault(); const next = event.key === 'Home' ? 'builtin' : event.key === 'End' ? 'mine' : value === 'builtin' ? 'mine' : 'builtin'; setTab(next); (event.currentTarget.parentElement?.children[next === 'builtin' ? 0 : 1] as HTMLElement)?.focus(); } }}>{value === 'builtin' ? 'Built-in' : 'My templates'}</button>)}</div>
        {tab === 'mine' && <p className="template-gallery__summary">Private to you</p>}
        <label>Search templates<input ref={search} type="search" value={query} onChange={event => setQuery(event.target.value)} /></label>
        {query && <button type="button" onClick={() => { setQuery(''); search.current?.focus(); }}>Clear search</button>}
        <p className="template-gallery__summary" role="status" aria-live="polite">{tab === 'mine' && listState !== 'ready' ? listState === 'loading' ? 'Loading templates…' : 'Templates unavailable' : count}</p>
      </div>
      <div className="template-gallery__body" role="tabpanel" aria-label={tab === 'builtin' ? 'Built-in' : 'My templates'}>
        {tab === 'mine' && listState === 'loading' ? <div className="template-gallery__grid" aria-label="Loading templates"><div className="template-gallery__preview" /><div className="template-gallery__preview" /></div> : tab === 'mine' && listState === 'error' ? <div className="template-gallery__empty"><h3>Templates could not be loaded</h3><p>Reconnect and try loading your templates again.</p><button type="button" onClick={() => void load()}>Retry loading</button></div> : items.length ? <div className="template-gallery__grid">{items.map(item => <article key={item.id} className="template-gallery__card">
          <button type="button" aria-label={`Preview ${item.name}`} data-template-id={item.id} onClick={() => { setDetail(item); setReviewed(undefined); setNotice(''); setError(''); requestAnimationFrame(() => dialog.current?.querySelector<HTMLButtonElement>('header button')?.focus()); }}>
            <TemplateThumbnail item={item} accountId={runtime.scope.accountId} assertCurrent={read} /><strong title={item.name}>{item.name}</strong><span>{item.description || 'Saved canvas content'}</span>
          </button>
          {item.kind === 'mine' && onManage && <><button type="button" aria-label={`Actions for ${item.name}`} aria-expanded={menu === item.id} onClick={() => setMenu(menu === item.id ? undefined : item.id)}>Actions</button>{menu === item.id && <div>{(['rename', 'replace', 'delete'] as const).map(action => <button key={action} type="button" onClick={() => onManage(action, item)}>{action === 'rename' ? 'Rename template' : action === 'replace' ? 'Replace content' : 'Delete template'}</button>)}</div>}</>}
        </article>)}</div> : <div className="template-gallery__empty"><h3>{query ? 'No templates match your search' : 'No saved templates yet'}</h3><p>{query ? 'Try another name or clear your search.' : 'Save a selection or a whole board as a template to use it again.'}</p></div>}
      </div>
    </>}
    <footer>{notice && <p role="status">{notice}</p>}{error && <p className="template-capture__error" role="alert">{error}</p>}{!writable && <p role="status">Reconnect to a writable board before inserting a template.</p>}
      {unknown ? <button type="button" disabled={busy} onClick={() => void check()}>{busy ? 'Checking status…' : 'Check status'}</button> : detail && <button type="button" className="djai-primary" disabled={busy || !reviewed || !writable} onClick={() => void insert()}>{busy ? 'Inserting template…' : 'Insert template'}</button>}
    </footer>
  </dialog>, portal);
}
