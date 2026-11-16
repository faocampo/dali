import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { subscribeAccessScope, type CanvasRuntime } from '../canvas/runtime';
import { accessScopeCurrent } from '../canvas/account/mutation-guard';
import { finishCanvasEditing } from '../canvas/account/reservations';
import { builtinEnvelope, templateContentDigest } from '../templates/catalog';
import type { TemplateEnvelope } from '../templates/types';
import { templatePreview } from '../templates/preview';
import { prepareTemplateInsertion, commitPreparedTemplateInsertion, hasPendingTemplateInsertion, checkPendingTemplateInsertion, captureTemplateTarget, changedTemplateTarget, crowdedTemplateTarget } from '../templates/native';
import { MOCKUP_CATALOG, searchMockups, type MockupEntry } from './catalog';
import { isMockupScreen } from './frame';
import { announceBoardTool, useBoardToolSlot } from '../header/TimerControls';
import '../canvas/template-tool.css';
import '../templates/templates.css';
import './mockups.css';

export function MockupsTool({ host, runtime }: { host: EditorHost; runtime: CanvasRuntime }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [activating, setActivating] = useState(false);
  useBoardToolSlot('mockups', runtime.scope.boardId, runtime.scope.generation, () => setOpen(false));
  useEffect(() => { if (open && accessScopeCurrent(runtime.scope)) announceBoardTool('mockups', runtime.scope); }, [open, runtime]);
  useEffect(() => {
    setOpen(false); setError('');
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
    <button ref={trigger} type="button" className="board-control template-tool mockups-tool" aria-label="Mockups" title="Mockups" aria-haspopup="dialog" aria-expanded={open} disabled={activating} onClick={() => void enter()}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.6" /><path d="M3 9h18M9 9v11M12 12h6M12 16h4" stroke="currentColor" strokeWidth="1.6" /></svg>
    </button>
    {error && <p role="alert" className="canvas-feedback">{error}</p>}
    {open && <MockupsGallery key={`${runtime.scope.boardId}:${runtime.scope.generation}`} host={host} runtime={runtime} onClose={inserted => { setOpen(false); requestAnimationFrame(() => inserted ? host.focus() : trigger.current?.focus()); }} />}
  </>;
}

type Preview = { url: string; digest: string };
let previewQueue: Promise<unknown> = Promise.resolve();

/** Native board export is transparent between objects. A screen's declared
 * background also belongs in its gallery preview. Components keep transparency. */
async function mockupThumbnail(entry: MockupEntry, envelope: TemplateEnvelope, thumbnail: Blob) {
  if (entry.category !== 'screens') return thumbnail;
  const frame = envelope.objects.find(object => object.kind === 'affine:frame');
  if (!frame || typeof frame.props.background !== 'string') throw new Error('Screen background unavailable.');
  const bitmap = await createImageBitmap(thumbnail), canvas = document.createElement('canvas');
  try {
    canvas.width = bitmap.width; canvas.height = bitmap.height;
    const context = canvas.getContext('2d')!;
    context.fillStyle = frame.props.background; context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Screen preview unavailable.')), 'image/png'));
  } finally { bitmap.close(); canvas.width = 0; canvas.height = 0; }
}

function MockupsGallery({ host, runtime, onClose }: { host: EditorHost; runtime: CanvasRuntime; onClose(inserted?: boolean): void }) {
  const dialog = useRef<HTMLDialogElement>(null), detail = useRef<HTMLDivElement>(null);
  const alive = useRef(false), flight = useRef(false);
  const [portal] = useState(() => document.createElement('div'));
  const focused = useRef<HTMLElement | null>(null);
  const [selected, setSelected] = useState<MockupEntry>(() => MOCKUP_CATALOG.find(entry => entry.id === 'mockup-dashboard')!);
  const [category, setCategory] = useState<MockupEntry['category']>('screens');
  const [query, setQuery] = useState('');
  const items = searchMockups(category, query);
  useEffect(() => {
    if (items.length && !items.some(entry => entry.id === selected.id)) setSelected(items[0]!);
  }, [category, query]);
  const [destination, setDestination] = useState(() => {
    const gfx = host.std.get(GfxControllerIdentifier);
    const frames = gfx.selection.selectedIds.map(id => gfx.getElementById(id)).filter(isMockupScreen);
    const frame = frames.length === 1 ? frames[0] : undefined;
    return frame ? captureTemplateTarget(host, runtime, frame.id) : undefined;
  });
  const previews = useRef(new Map<string, Preview>());
  const [crowded, setCrowded] = useState(false);
  useEffect(() => {
    const refreshName = () => setDestination(previous => {
      if (!previous) return previous;
      const model = host.std.get(GfxControllerIdentifier).getElementById(previous.id);
      return isMockupScreen(model) && model === previous.model && String(model.props.title) !== previous.name ? { ...previous, name: String(model.props.title) } : previous;
    });
    host.store.spaceDoc.on('update', refreshName);
    return () => host.store.spaceDoc.off('update', refreshName);
  }, [host]);
  useEffect(() => { setCrowded(false); }, [selected.id, destination?.id]);
  const [ready, setReady] = useState<Record<string, Preview>>({});
  const [failed, setFailed] = useState<Set<string>>(() => new Set());
  const preview = ready[selected.id];
  const [attempt, setAttempt] = useState(0), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false);
  const [unknown, setUnknown] = useState(true), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [writable, setWritable] = useState(false);
  useLayoutEffect(() => {
    alive.current = true;
    const fullscreen = () => {
      const restore = focused.current;
      const surface = dialog.current!;
      surface.close();
      (document.fullscreenElement ?? document.body).append(portal);
      surface.showModal();
      if (restore?.isConnected && surface.contains(restore)) restore.focus({ preventScroll: true });
    };
    fullscreen();
    const refresh = () => {
      if (!host.isConnected || !accessScopeCurrent(runtime.scope)) { onClose(); return; }
      setWritable(accessScopeCurrent(runtime.scope, true) && !!runtime.workspace.live?.connected && !!runtime.workspace.live.canEdit);
    };
    refresh();
    void hasPendingTemplateInsertion(runtime).then(value => { if (alive.current) setUnknown(value); }).catch(() => { if (alive.current) { setUnknown(true); setError('The original insertion could not be checked.'); } });
    const access = subscribeAccessScope(refresh), live = runtime.workspace.live?.subscribeConnection(refresh);
    document.addEventListener('fullscreenchange', fullscreen);
    return () => { alive.current = false; access(); live?.(); document.removeEventListener('fullscreenchange', fullscreen); portal.remove(); };
  }, [host, runtime]);
  useEffect(() => {
    let active = true; setLoading(true); setFailed(new Set());
    const entries = [MOCKUP_CATALOG.find(entry => entry.id === 'mockup-dashboard')!, ...MOCKUP_CATALOG.filter(entry => entry.id !== 'mockup-dashboard')];
    void (async () => {
      for (const entry of entries) {
        const key = `${entry.id}:${entry.revision}`;
        if (!active || previews.current.has(key)) continue;
        const job = previewQueue.then(async () => {
          if (!active) return;
          const envelope = builtinEnvelope(entry.id)!;
          const result = await templatePreview(envelope);
          if (!result.thumbnail || result.status !== 'ready') throw new Error('preview');
          const thumbnail = await mockupThumbnail(entry, envelope, result.thumbnail);
          const digest = await templateContentDigest(envelope);
          if (!active) return;
          const rendered = { url: URL.createObjectURL(thumbnail), digest };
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
  const insert = async (allowOverlap = false) => {
    if (!items.length || flight.current || !preview || !writable || unknown) return;
    flight.current = true; setBusy(true); setError('');
    try {
      await finishCanvasEditing(host);
      const prepared = await prepareTemplateInsertion(host, runtime, builtinEnvelope(selected.id)!, { templateId: selected.id, templateRevision: selected.revision, sourceDigest: preview.digest }, selected.category === 'components' ? destination : undefined, allowOverlap);
      const result = await commitPreparedTemplateInsertion(prepared);
      if (alive.current) { if (result.fallback) setNotice('Added beside existing content.'); onClose(true); }
    } catch (error) {
      if (alive.current && accessScopeCurrent(runtime.scope)) {
        const pending = await hasPendingTemplateInsertion(runtime).catch(() => true);
        if (alive.current) {
          setUnknown(pending);
          const explanation = error instanceof Error ? error.message : '';
          setCrowded(!pending && explanation === crowdedTemplateTarget);
          setError(pending ? 'Checking whether the mockup was added…' : [changedTemplateTarget, crowdedTemplateTarget].includes(explanation) ? explanation : 'The mockup could not be added. Your selection is still available. Choose Insert screen or Add component to try again.');
        }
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
  const chooseCategory = (tab: MockupEntry['category']) => {
    setCategory(tab);
    setSelected(searchMockups(tab, query)[0] ?? MOCKUP_CATALOG.find(entry => entry.category === tab)!);
  };
  return createPortal(<dialog ref={dialog} className="template-capture mockups-gallery" aria-label="Mockups" onFocusCapture={event => { focused.current = event.target as HTMLElement; }} onCancel={event => { event.preventDefault(); if (!busy) onClose(); }} onKeyDown={event => {
    event.stopPropagation();
    if (event.key === 'Escape') { event.preventDefault(); if (!busy) onClose(); return; }
    if (event.key !== 'Tab') return;
    const controls = [...dialog.current!.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"]), input:not(:disabled), [tabindex="0"]')].filter(element => element.checkVisibility());
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && event.target === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && event.target === last) { event.preventDefault(); first?.focus(); }
  }}>
    <header>
      <h2>Mockups</h2>
      <button type="button" aria-label="Close mockups" disabled={busy} onClick={() => onClose()}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
      </button>
    </header>
    <div className="mockups-browse">
      <div className="mockups-tabs" role="tablist" aria-label="Mockup categories" onKeyDown={event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key) || busy) return;
        event.preventDefault();
        const tab = event.key === 'Home' ? 'screens' : event.key === 'End' ? 'components' : category === 'screens' ? 'components' : 'screens';
        chooseCategory(tab); dialog.current?.querySelector<HTMLButtonElement>(`[data-category="${tab}"]`)?.focus();
      }}>
        {(['screens', 'components'] as const).map(tab => <button key={tab} id={`mockups-tab-${tab}`} data-category={tab} type="button" role="tab" aria-selected={category === tab} aria-controls="mockups-results" tabIndex={category === tab ? 0 : -1} disabled={busy} onClick={() => chooseCategory(tab)}>{tab === 'screens' ? 'Screens' : 'Components'}</button>)}
      </div>
      <input type="search" aria-label="Search mockups" placeholder="Search mockups" value={query} disabled={busy} onChange={event => setQuery(event.target.value)} />
    </div>
    <div className="mockups-body" id="mockups-results" role="tabpanel" aria-labelledby={`mockups-tab-${category}`}>
      {items.length ? <>
        <div className="mockups-detail" ref={detail}>
          <h3>{selected.name}</h3>
          <p className="template-capture__note">{selected.device} · {selected.width} × {selected.height}</p>
          <div className="template-capture__preview" aria-busy={!preview && !failed.has(selected.id)}>
            {preview ? <img src={preview.url} alt={`${selected.name} preview`} /> : <span>{failed.has(selected.id) ? 'Preview unavailable' : 'Preparing preview…'}</span>}
          </div>
          <p>{selected.description}</p>
          {selected.category === 'components' && <div className="mockups-destination">
            <p>Destination: {destination?.name ?? 'Canvas'}</p>
            {destination && <><p>Choose Canvas to place this component beside existing content.</p><button type="button" disabled={busy} onClick={() => { setDestination(undefined); setCrowded(false); setError(''); }}>Use Canvas</button></>}
          </div>}
          {failed.has(selected.id) && <p role="alert">Preview unavailable. Choose another item or retry.</p>}
          {!preview && !loading && <button type="button" onClick={() => setAttempt(value => value + 1)}>Retry preview</button>}
        </div>
        <p className="mockups-count" role="status">{items.length} {category === 'screens' ? items.length === 1 ? 'screen' : 'screens' : items.length === 1 ? 'component' : 'components'}</p>
        <div className="mockups-cards">{items.map(entry => <button key={entry.id} type="button" aria-label={`Preview ${entry.name}`} aria-pressed={selected.id === entry.id} disabled={busy} onClick={() => {
          setSelected(entry); requestAnimationFrame(() => detail.current?.scrollIntoView({ block: 'nearest' }));
        }}>
          <span className="mockups-card-preview">{ready[entry.id] ? <img src={ready[entry.id]!.url} alt="" /> : <span>{failed.has(entry.id) ? 'Preview unavailable' : 'Preparing preview…'}</span>}</span>
          <span>{entry.name}</span><span className="mockups-dimensions">{entry.width} × {entry.height}</span>
        </button>)}</div>
      </> : <p className="mockups-empty" role="status">No matching mockups. Try another search.</p>}
      {error && <p role="alert">{error}</p>}
      {!writable && <p role="status">{accessScopeCurrent(runtime.scope, true) ? 'Reconnect to add a mockup.' : 'Editing permission is required to add mockups.'}</p>}
      {notice && <p role="status">{notice}</p>}
      {busy && <p role="status">Adding to canvas…</p>}
    </div>
    <footer>{unknown ? <button type="button" disabled={busy || !writable} onClick={() => void check()}>Check status</button> : <button type="button" className="djai-primary" disabled={!items.length || !preview || !writable || busy} onClick={() => void insert(crowded)}>{crowded ? 'Place in this screen' : category === 'screens' ? 'Insert screen' : 'Add component'}</button>}</footer>
  </dialog>, portal);
}
