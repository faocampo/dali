import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { subscribeAccessScope, type CanvasRuntime } from '../canvas/runtime';
import { accessScopeCurrent } from '../canvas/account/mutation-guard';
import { finishCanvasEditing } from '../canvas/account/reservations';
import { builtinEnvelope, templateContentDigest } from '../templates/catalog';
import { templatePreview } from '../templates/preview';
import { prepareTemplateInsertion, commitPreparedTemplateInsertion, hasPendingTemplateInsertion, checkPendingTemplateInsertion } from '../templates/native';
import { MOCKUP_CATALOG, type MockupEntry } from './catalog';
import { isMockupScreen } from './frame';
import '../canvas/template-tool.css';
import '../templates/templates.css';

export function MockupsTool({ host, runtime }: { host: EditorHost; runtime: CanvasRuntime }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [activating, setActivating] = useState(false);
  useEffect(() => {
    const resume = () => {
      if (runtime.explicitTemplateEntry?.kind !== 'mockups' || !host.isConnected || !runtime.workspace.live?.connected || !accessScopeCurrent(runtime.scope, true)) return;
      runtime.explicitTemplateEntry = undefined; setOpen(true);
    };
    resume(); return runtime.workspace.live?.subscribeConnection(resume);
  }, [host, runtime]);
  const enter = async () => {
    if (activating) return;
    setError('');
    if (runtime.workspace.live) { setOpen(value => !value); return; }
    setActivating(true);
    try {
      await finishCanvasEditing(host);
      if (!host.isConnected || !accessScopeCurrent(runtime.scope, true) || !runtime.activateTemplateEntry) throw new Error('Mockup access changed. Reopen the intended board.');
      await runtime.activateTemplateEntry({ kind: 'mockups' });
    } catch { if (host.isConnected && accessScopeCurrent(runtime.scope)) setError('Reconnect to add a mockup.'); }
    finally { if (host.isConnected) setActivating(false); }
  };
  return <>
    <button ref={trigger} type="button" className="board-control template-tool" aria-label="Mockups" title="Mockups" aria-haspopup="dialog" aria-expanded={open} disabled={activating} onClick={() => void enter()}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.6" /><path d="M3 9h18M9 9v11M12 12h6M12 16h4" stroke="currentColor" strokeWidth="1.6" /></svg>
    </button>
    {error && <p role="alert" className="canvas-feedback">{error}</p>}
    {open && <DashboardPreview host={host} runtime={runtime} onClose={inserted => { setOpen(false); requestAnimationFrame(() => inserted ? host.focus() : trigger.current?.focus()); }} />}
  </>;
}

type Preview = { url: string; digest: string };
let previewQueue: Promise<unknown> = Promise.resolve();

function DashboardPreview({ host, runtime, onClose }: { host: EditorHost; runtime: CanvasRuntime; onClose(inserted?: boolean): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const alive = useRef(false), flight = useRef(false);
  const [portal, setPortal] = useState(() => document.fullscreenElement ?? document.body);
  const [selected, setSelected] = useState<MockupEntry>(() => MOCKUP_CATALOG.find(entry => entry.id === 'mockup-dashboard')!);
  const [category, setCategory] = useState<MockupEntry['category']>('screens');
  const [destination, setDestination] = useState(() => {
    const gfx = host.std.get(GfxControllerIdentifier);
    const frames = gfx.selection.selectedIds.map(id => gfx.getElementById(id)).filter(isMockupScreen);
    const frame = frames.length === 1 ? frames[0] : undefined;
    return frame ? { id: frame.id, name: String(frame.props.title) } : undefined;
  });
  const previews = useRef(new Map<string, Preview>());
  const [ready, setReady] = useState<Record<string, Preview>>({});
  const [failed, setFailed] = useState<Set<string>>(() => new Set());
  const preview = ready[selected.id];
  const [attempt, setAttempt] = useState(0), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false);
  const [unknown, setUnknown] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [writable, setWritable] = useState(false);
  useLayoutEffect(() => {
    alive.current = true; dialog.current!.showModal();
    const refresh = () => {
      if (!host.isConnected || !accessScopeCurrent(runtime.scope)) { onClose(); return; }
      setWritable(accessScopeCurrent(runtime.scope, true) && !!runtime.workspace.live?.connected && !!runtime.workspace.live.canEdit);
    };
    refresh();
    void hasPendingTemplateInsertion(runtime).then(setUnknown).catch(() => { if (alive.current) { setUnknown(true); setError('The original insertion could not be checked.'); } });
    const access = subscribeAccessScope(refresh), live = runtime.workspace.live?.subscribeConnection(refresh);
    const fullscreen = () => setPortal(document.fullscreenElement ?? document.body);
    document.addEventListener('fullscreenchange', fullscreen);
    return () => { alive.current = false; access(); live?.(); document.removeEventListener('fullscreenchange', fullscreen); };
  }, [host, runtime]);
  useLayoutEffect(() => { if (!dialog.current!.open) dialog.current!.showModal(); }, [portal]);
  useEffect(() => {
    let active = true; setLoading(true); setFailed(new Set());
    const entries = [...MOCKUP_CATALOG].sort(entry => entry.id === 'mockup-dashboard' ? -1 : 0);
    void (async () => {
      for (const entry of entries) {
        const key = `${entry.id}:${entry.revision}`;
        if (!active || previews.current.has(key)) continue;
        const job = previewQueue.then(async () => {
          if (!active) return;
          const envelope = builtinEnvelope(entry.id)!;
          const result = await templatePreview(envelope);
          if (!result.thumbnail || result.status !== 'ready') throw new Error('preview');
          const digest = await templateContentDigest(envelope);
          if (!active) return;
          const rendered = { url: URL.createObjectURL(result.thumbnail), digest };
          previews.current.set(key, rendered);
          setReady(value => ({ ...value, [entry.id]: rendered }));
        });
        previewQueue = job.catch(() => {});
        try { await job; } catch { if (active) setFailed(value => new Set([...value, entry.id])); }
      }
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, [attempt]);
  useEffect(() => () => { for (const preview of previews.current.values()) URL.revokeObjectURL(preview.url); previews.current.clear(); }, []);
  const insert = async () => {
    if (flight.current || !preview || !writable || unknown || selected.category === 'components' && destination) return;
    flight.current = true; setBusy(true); setError('');
    try {
      await finishCanvasEditing(host);
      const prepared = await prepareTemplateInsertion(host, runtime, builtinEnvelope(selected.id)!, { templateId: selected.id, templateRevision: selected.revision, sourceDigest: preview.digest });
      const result = await commitPreparedTemplateInsertion(prepared);
      if (alive.current) { if (result.fallback) setNotice('Added beside existing content.'); onClose(true); }
    } catch {
      if (alive.current && accessScopeCurrent(runtime.scope)) {
        const pending = await hasPendingTemplateInsertion(runtime).catch(() => true);
        if (alive.current) { setUnknown(pending); setError(pending ? 'Checking whether the mockup was added…' : 'The mockup could not be added. Your selection is still available. Choose Insert screen to try again.'); }
      }
    } finally { flight.current = false; if (alive.current) setBusy(false); }
  };
  const check = async () => {
    if (flight.current) return; flight.current = true; setBusy(true);
    try {
      const result = await checkPendingTemplateInsertion(runtime) as { acknowledged?: boolean } | undefined;
      const pending = await hasPendingTemplateInsertion(runtime);
      if (!alive.current) return;
      setUnknown(pending);
      if (!pending && result?.acknowledged) onClose(true);
      else setError(pending ? 'Checking whether the mockup was added…' : 'The mockup was not added. Choose Insert screen to try again.');
    } catch { if (alive.current) setError('The original insertion could not be checked. Choose Check status to try again.'); }
    finally { flight.current = false; if (alive.current) setBusy(false); }
  };
  return createPortal(<dialog ref={dialog} className="template-capture" aria-label="Mockups" style={{ width: 'min(360px, calc(100vw - 32px))' }} onCancel={event => { event.preventDefault(); if (!busy) onClose(); }} onKeyDown={event => event.stopPropagation()}>
    <header><h2>Mockups</h2><button type="button" aria-label="Close mockups" disabled={busy} onClick={() => onClose()}>Close</button></header>
    <div className="template-capture__body">
      <div role="tablist" aria-label="Mockup categories">{(['screens', 'components'] as const).map(tab => <button key={tab} type="button" role="tab" aria-selected={category === tab} disabled={busy} onClick={() => { setCategory(tab); setSelected(MOCKUP_CATALOG.find(entry => entry.category === tab)!); }}>{tab === 'screens' ? 'Screens' : 'Components'}</button>)}</div>
      <div className="mockups-cards">{MOCKUP_CATALOG.filter(entry => entry.category === category).map(entry => <button key={entry.id} type="button" aria-label={`Preview ${entry.name}`} aria-pressed={selected.id === entry.id} disabled={busy} onClick={() => setSelected(entry)}>{entry.name}<span>{entry.width} × {entry.height}</span></button>)}</div>
      <h3>{selected.name}</h3><p className="template-capture__note">{selected.device} · {selected.width} × {selected.height}</p>
      <div className="template-capture__preview" aria-busy={!preview && loading}>{preview ? <img src={preview.url} alt={`${selected.name} preview`} /> : <span>{failed.has(selected.id) ? 'Preview unavailable' : 'Preparing preview…'}</span>}</div>
      <p>{selected.description}</p>
      {selected.category === 'components' && <div><p>Destination: {destination?.name ?? 'Canvas'}</p>{destination && <><p>Choose Canvas to place this component beside existing content.</p><button type="button" disabled={busy} onClick={() => setDestination(undefined)}>Use Canvas</button></>}</div>}
      {failed.has(selected.id) && <p role="alert">Preview unavailable. Choose another item or retry.</p>}
      {error && <p role="alert">{error}</p>}
      {!preview && !loading && <button type="button" onClick={() => setAttempt(value => value + 1)}>Retry preview</button>}
      {!writable && <p role="status">{accessScopeCurrent(runtime.scope, true) ? 'Reconnect to add a mockup.' : 'Editing permission is required to add mockups.'}</p>}
      {notice && <p role="status">{notice}</p>}
      {busy && <p role="status">Adding to canvas…</p>}
    </div>
    <footer>{unknown ? <button type="button" disabled={busy || !writable} onClick={() => void check()}>Check status</button> : <button type="button" className="djai-primary" disabled={!preview || !writable || busy || selected.category === 'components' && !!destination} onClick={() => void insert()}>{selected.category === 'screens' ? 'Insert screen' : 'Add component'}</button>}</footer>
  </dialog>, portal);
}
