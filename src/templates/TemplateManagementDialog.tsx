import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { authenticatedRecoveryEpoch } from '../canvas/account/doc-source';
import { getSessionState, subscribeSession } from '../auth/session';
import { prepareTemplateManagement, TemplateOperation, TemplatePendingConflict, validTemplateName } from './api';
import { pendingTemplateManagement, TemplatePendingStore } from './pending';
import { TemplateDetail, type GalleryTemplate } from './TemplateDetail';

export function TemplateManagementDialog({ item, kind, accountId, onClose, onComplete }: {
  item: GalleryTemplate; kind: 'rename' | 'replace' | 'delete'; accountId: string;
  onClose(): void; onComplete(kind: 'rename' | 'replace' | 'delete', id: string): void;
}) {
  const panel = useRef<HTMLDialogElement>(null), input = useRef<HTMLInputElement>(null), safe = useRef<HTMLButtonElement>(null);
  const alive = useRef(false), flight = useRef(false), focused = useRef(false);
  const requestScope = useRef<AbortController>(undefined);
  const operation = useRef<TemplateOperation>(undefined), journal = useRef(new TemplatePendingStore());
  const [name, setName] = useState(item.name), [revision, setRevision] = useState(item.revision);
  const [busy, setBusy] = useState(true), [unknown, setUnknown] = useState(false), [unavailable, setUnavailable] = useState(false);
  const [error, setError] = useState(''), [online, setOnline] = useState(navigator.onLine);
  const [changed, setChanged] = useState<GalleryTemplate>(), [reviewReady, setReviewReady] = useState(true);
  const assertCurrent = () => {
    const session = getSessionState();
    if (!alive.current || session.phase !== 'authenticated' || session.member?.accountId !== accountId) throw new Error('Template access changed.');
  };
  const makeOperation = (pending: NonNullable<Awaited<ReturnType<typeof pendingTemplateManagement>>>, signal = requestScope.current?.signal) => new TemplateOperation(pending, journal.current, fetch, assertCurrent, signal);
  const latest = async (signal = requestScope.current?.signal) => {
    const assertAction = () => { signal?.throwIfAborted(); assertCurrent(); };
    assertAction();
    const response = await fetch('/api/templates/' + encodeURIComponent(item.id), { cache: 'no-store', headers: { 'X-Dali-Account': accountId }, signal: AbortSignal.timeout(15000) });
    assertAction();
    if (response.status === 404) { setUnavailable(true); setError('This template was already deleted. Choose another template.'); return false; }
    if (!response.ok) throw new Error('Template access could not be checked. Reconnect and try again.');
    const row = await response.json() as { id: string; name: string; revision: number }; assertAction();
    if (row.id !== item.id || !Number.isSafeInteger(row.revision) || row.revision < 1) throw new Error('Template details could not be checked.');
    if (row.revision !== revision) { setRevision(row.revision); setChanged({ ...item, revision: row.revision, name: row.name }); setReviewReady(false); setError('This template changed. Review the latest preview before continuing.'); return false; }
    return true;
  };
  useLayoutEffect(() => {
    alive.current = true; requestScope.current = new AbortController(); const dialog = panel.current!; dialog.showModal();
    const access = () => { try { assertCurrent(); setOnline(navigator.onLine); } catch { requestScope.current?.abort(); onClose(); } };
    const unsubscribe = subscribeSession(access);
    window.addEventListener('online', access); window.addEventListener('offline', access);
    void pendingTemplateManagement(journal.current, accountId, item.id).then(pending => {
      assertCurrent(); if (pending) { operation.current = makeOperation(pending); operation.current.state = 'unknown'; setUnknown(true); }
    }).catch(() => { if (alive.current) { setUnavailable(true); setError('Template recovery storage is unavailable. Reopen this dialog to check again.'); } }).finally(() => { if (alive.current) setBusy(false); });
    const suspend = () => requestScope.current?.abort();
    const resume = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      try { assertCurrent(); } catch { return; }
      requestScope.current = new AbortController();
      const previous = operation.current;
      if (previous && ['preparing', 'submitting', 'unknown'].includes(previous.state)) { operation.current = makeOperation(previous.pending); operation.current.state = 'unknown'; setUnknown(true); }
      access();
    };
    window.addEventListener('pagehide', suspend); window.addEventListener('pageshow', resume);
    return () => { alive.current = false; requestScope.current?.abort(); unsubscribe(); window.removeEventListener('online', access); window.removeEventListener('offline', access); window.removeEventListener('pagehide', suspend); window.removeEventListener('pageshow', resume); dialog.close(); };
  }, [accountId, item.id]);
  useEffect(() => {
    if (!busy && !focused.current) { focused.current = true; (kind === 'rename' && !unknown ? input.current : unknown ? panel.current?.querySelector<HTMLButtonElement>('[data-check]') : safe.current)?.focus(); }
    if (!busy && error.startsWith('Enter a template')) input.current?.focus();
  }, [busy, unknown, error, kind]);
  const reflect = async () => {
    assertCurrent(); const current = operation.current!;
    if (current.result) { onComplete(current.pending.kind as 'rename' | 'replace' | 'delete', item.id); return; }
    setUnknown(current.state === 'unknown');
    if (current.state === 'definitivelyRejected') {
      operation.current = undefined; setError('This action was not completed. Your open draft is kept. Review it and try again.'); await latest();
    }
  };
  const submit = async () => {
    if (flight.current || busy || unavailable || !online || !reviewReady) return;
    if (!unknown && kind === 'rename' && !validTemplateName(name)) { setError('Enter a template name from 1 to 120 characters.'); input.current?.focus(); return; }
    flight.current = true; setBusy(true); setError('');
    const lifetime = requestScope.current?.signal;
    const assertAction = () => { lifetime?.throwIfAborted(); assertCurrent(); };
    try {
      assertAction();
      if (unknown && operation.current) { await operation.current.check(true); assertAction(); await reflect(); return; }
      if (kind === 'replace') return;
      const pending = await pendingTemplateManagement(journal.current, accountId, item.id); assertAction();
      if (pending) { operation.current = makeOperation(pending, lifetime); operation.current.state = 'unknown'; setUnknown(true); return; }
      if (!await latest(lifetime)) return;
      const epoch = await authenticatedRecoveryEpoch(accountId); assertAction();
      const prepared = await prepareTemplateManagement(accountId, item.id, revision, epoch, kind, name); assertAction();
      operation.current = makeOperation(prepared.pending, lifetime); await operation.current.submit(prepared.body); assertAction(); await reflect();
    } catch (cause) {
      if (alive.current && !lifetime?.aborted) {
        if (cause instanceof TemplatePendingConflict) { operation.current = makeOperation(cause.pending, lifetime); operation.current.state = 'unknown'; }
        setUnknown(operation.current?.state === 'unknown'); setError(cause instanceof Error ? cause.message : 'This action could not be completed.');
      }
    } finally { flight.current = false; if (alive.current) setBusy(false); }
  };
  const locked = busy || unknown;
  const close = () => { if (!locked && !flight.current) onClose(); };
  const title = kind === 'rename' ? 'Rename template' : kind === 'replace' ? 'Replace template content' : 'Delete template?';
  return createPortal(<dialog ref={panel} className="template-capture template-management" aria-label={title} aria-busy={busy}
    onCancel={event => { event.preventDefault(); event.stopPropagation(); close(); }} onKeyDown={event => event.stopPropagation()} onKeyUp={event => event.stopPropagation()} onPointerDown={event => event.stopPropagation()}>
    <form onSubmit={event => { event.preventDefault(); void submit(); }}>
      <header><h2>{title}</h2></header>
      <div className="template-capture__body">
        {kind === 'rename' ? <label className="template-capture__field">Template name<input ref={input} value={name} disabled={locked || unavailable} aria-describedby={error ? 'template-management-error' : undefined}
          onChange={event => setName(event.target.value)} onKeyDown={event => { if (event.nativeEvent.isComposing && event.key === 'Enter') event.preventDefault(); }} /></label> :
          kind === 'replace' ? <p>Open an editable board to replace this template’s content.</p> : <p>Delete “{changed?.name ?? item.name}” from My templates? Existing board copies stay as they are. This cannot be undone.</p>}
        {error && <p id="template-management-error" className="template-capture__error" role="alert">{error}</p>}
        {changed && <TemplateDetail item={changed} accountId={accountId} destination="Future copies" assertCurrent={assertCurrent} onReady={value => setReviewReady(!!value)} />}
        {unknown && <p role="status">This action is unconfirmed. Check its status before trying again or closing this dialog.</p>}
        {!online && <p role="status">Connection lost. Reconnect and check access before continuing. Your open draft is kept.</p>}
      </div>
      <footer><p role="status">{busy ? unknown ? 'Checking action status…' : operation.current ? kind === 'rename' ? 'Saving name…' : kind === 'replace' ? 'Replacing template content…' : 'Deleting template…' : 'Checking template…' : ''}</p>
        <div className="template-capture__actions"><button ref={safe} type="button" disabled={locked} onClick={close}>{kind === 'rename' ? 'Keep name' : kind === 'replace' ? 'Keep current content' : 'Keep template'}</button>
          <button data-check={unknown || undefined} type="submit" className={unknown ? '' : kind === 'delete' ? 'template-management__delete' : 'djai-primary'} disabled={busy || unavailable || !online || !reviewReady || kind === 'replace' && !unknown}>{unknown ? 'Check status' : kind === 'rename' ? 'Save name' : kind === 'replace' ? 'Replace template content' : 'Delete template'}</button></div>
      </footer>
    </form>
  </dialog>, document.fullscreenElement ?? document.body);
}
