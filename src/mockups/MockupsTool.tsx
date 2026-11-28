import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { subscribeAccessScope, type CanvasRuntime } from '../canvas/runtime';
import { accessScopeCurrent } from '../canvas/account/mutation-guard';
import { getPresentation, subscribePresentation } from '../canvas/account/presentation';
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

export type MockupsBrowseState = { accountId: string; boardId: string; epoch: string; open: boolean; category: MockupEntry['category']; selectedId: string; query: string };
export type MockupsBrowseMemory = { current: MockupsBrowseState | undefined };
function browseState(runtime: CanvasRuntime, memory?: MockupsBrowseMemory): MockupsBrowseState {
  const saved = memory?.current;
  return saved?.accountId === runtime.scope.accountId && saved.boardId === runtime.scope.boardId && saved.epoch === runtime.descriptor.recoveryEpoch ? saved :
    { accountId: runtime.scope.accountId, boardId: runtime.scope.boardId, epoch: runtime.descriptor.recoveryEpoch, open: false, category: 'screens', selectedId: 'mockup-dashboard', query: '' };
}

export function MockupsTool({ host, runtime, triggerContainer, browseMemory }: { host: EditorHost; runtime: CanvasRuntime; triggerContainer: HTMLElement | null; browseMemory?: MockupsBrowseMemory }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(() => browseState(runtime, browseMemory).open);
  const [error, setError] = useState('');
  const [activating, setActivating] = useState(false);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const opened = useRef(open); opened.current = open;
  const focusGeneration = useRef(0);
  useLayoutEffect(() => {
    if (browseMemory && accessScopeCurrent(runtime.scope)) browseMemory.current = { ...browseState(runtime, browseMemory), open };
  }, [open, runtime, browseMemory]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);
  useBoardToolSlot('mockups', runtime.scope.boardId, runtime.scope.generation, () => { ++focusGeneration.current; setOpen(false); });
  useEffect(() => { if (open && accessScopeCurrent(runtime.scope)) announceBoardTool('mockups', runtime.scope); }, [open, runtime]);
  useEffect(() => {
    setOpen(browseState(runtime, browseMemory).open); setError(''); setPending(false); setNotice('');
    const resume = () => {
      if (runtime.explicitTemplateEntry?.kind !== 'mockups' || !host.isConnected || !runtime.workspace.live?.connected || !accessScopeCurrent(runtime.scope, true)) return;
      runtime.explicitTemplateEntry = undefined; setOpen(true);
    };
    resume(); return runtime.workspace.live?.subscribeConnection(resume);
  }, [host, runtime]);
  const enter = async () => {
    if (activating) return;
    ++focusGeneration.current;
    setError('');
    if (runtime.workspace.live || !accessScopeCurrent(runtime.scope, true)) { setOpen(value => !value); return; }
    setActivating(true);
    try {
      await finishCanvasEditing(host);
      if (!host.isConnected || !accessScopeCurrent(runtime.scope, true) || !runtime.activateTemplateEntry) throw new Error('Mockup access changed. Reopen the intended board.');
      await runtime.activateTemplateEntry({ kind: 'mockups' });
    } catch { if (host.isConnected && accessScopeCurrent(runtime.scope)) setError('Reconnect to add a mockup.'); }
    finally { if (host.isConnected) setActivating(false); }
  };
  return <>
    {triggerContainer && createPortal(<button ref={trigger} type="button" className="board-control template-tool mockups-tool" aria-label="Mockups" title="Mockups" aria-haspopup="dialog" aria-expanded={open} aria-busy={activating || pending} disabled={activating} onKeyDown={event => event.stopPropagation()} onKeyPress={event => event.stopPropagation()} onKeyUp={event => event.stopPropagation()} onClick={() => void enter()}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.6" /><path d="M3 9h18M9 9v11M12 12h6M12 16h4" stroke="currentColor" strokeWidth="1.6" /></svg>
    </button>, triggerContainer)}
    {error && <p role="alert" className="canvas-feedback">{error}</p>}
    {!open && notice && <p role="status" className="canvas-feedback mockups-notice">{notice}</p>}
    {!open && pending && <button type="button" className="canvas-feedback" onClick={() => setOpen(true)}>Check status</button>}
    {(open || pending) && <MockupsGallery key={`${runtime.scope.accountId}:${runtime.scope.boardId}:${runtime.scope.generation}`} host={host} runtime={runtime} browseMemory={browseMemory} visible={open} onPending={setPending} onInvalid={() => { setOpen(false); setPending(false); setNotice(''); }} onClose={(inserted, fallback, ids) => {
      if (!host.isConnected || !accessScopeCurrent(runtime.scope)) return;
      const restore = opened.current;
      const generation = ++focusGeneration.current;
      setOpen(false); if (inserted) setNotice(fallback ? 'Added beside existing content.' : 'Mockup added.');
      if (restore) void previewQueue.then(() => requestAnimationFrame(() => {
        if (generation !== focusGeneration.current || !host.isConnected || !accessScopeCurrent(runtime.scope)) return;
        if (inserted) {
          host.focus();
          if (ids) {
            const gfx = host.std.get(GfxControllerIdentifier);
            gfx.selection.set({ elements: ids.filter(id => { const model = gfx.getElementById(id); return !!model && 'xywh' in model && 'isLocked' in model; }), editing: false });
          }
        } else trigger.current?.focus();
      }));
    }} />}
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

function MockupsGallery({ host, runtime, browseMemory, visible, onPending, onInvalid, onClose: notifyClose }: { host: EditorHost; runtime: CanvasRuntime; browseMemory?: MockupsBrowseMemory; visible: boolean; onPending(value: boolean): void; onInvalid(): void; onClose(inserted?: boolean, fallback?: boolean, ids?: string[]): void }) {
  const dialog = useRef<HTMLDialogElement>(null), detail = useRef<HTMLDivElement>(null);
  const onClose = (inserted?: boolean, fallback?: boolean, ids?: string[]) => {
    dialog.current?.close();
    notifyClose(inserted, fallback, ids);
  };
  const alive = useRef(false), flight = useRef(false);
  const previewEnabled = useRef(false);
  const confirmed = useRef<{ acknowledged?: boolean; ids?: string[] }>();
  const [portal] = useState(() => document.createElement('div'));
  const focused = useRef<HTMLElement | null>(null);
  const shown = useRef(visible); shown.current = visible;
  const [selected, setSelected] = useState<MockupEntry>(() => MOCKUP_CATALOG.find(entry => entry.id === browseState(runtime, browseMemory).selectedId)!);
  const [category, setCategory] = useState<MockupEntry['category']>(() => browseState(runtime, browseMemory).category);
  const [query, setQuery] = useState(() => browseState(runtime, browseMemory).query);
  useLayoutEffect(() => {
    if (browseMemory && accessScopeCurrent(runtime.scope)) browseMemory.current = { ...browseState(runtime, browseMemory), category, selectedId: selected.id, query };
  }, [category, selected.id, query, runtime, browseMemory]);
  const items = searchMockups(category, query);
  const previewOrder = useRef<readonly MockupEntry[]>([]);
  const schedulePreviews = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    const matching = searchMockups(category, query);
    previewOrder.current = matching.some(entry => entry.id === selected.id)
      ? [selected, ...matching.filter(entry => entry.id !== selected.id)] : matching;
    schedulePreviews.current();
  }, [category, query, selected]);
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
  const previewKey = (entry: MockupEntry) => `${entry.id}:${entry.revision}`;
  const preview = ready[previewKey(selected)];
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'preparing' | 'submitting' | 'checking'>('checking');
  const busy = phase !== 'idle';
  const [unknown, setUnknown] = useState(true), [error, setError] = useState('');
  useEffect(() => { onPending(busy || unknown); }, [busy, unknown, onPending]);
  const [writable, setWritable] = useState(false);
  useLayoutEffect(() => {
    alive.current = true;
    const fullscreen = () => {
      const restore = focused.current;
      const surface = dialog.current!;
      surface.close();
      (document.fullscreenElement ?? document.body).append(portal);
      if (shown.current) {
        surface.showModal();
        if (restore?.isConnected && surface.contains(restore)) restore.focus({ preventScroll: true });
      }
    };
    fullscreen();
    const refresh = () => {
      if (!host.isConnected || !accessScopeCurrent(runtime.scope)) { onInvalid(); return; }
      setWritable(!host.store.readonly && !getPresentation()?.suspended && navigator.onLine && accessScopeCurrent(runtime.scope, true) && !!runtime.workspace.live?.connected && !!runtime.workspace.live.canEdit);
    };
    refresh();
    void hasPendingTemplateInsertion(runtime).then(value => { if (alive.current) { setUnknown(value); if (value) setError('Checking whether the mockup was added…'); } }).catch(() => { if (alive.current) { setUnknown(true); setError('The original insertion could not be checked.'); } }).finally(() => { if (alive.current) setPhase('idle'); });
    const access = subscribeAccessScope(refresh), live = runtime.workspace.live?.subscribeConnection(refresh), presentation = subscribePresentation(refresh);
    document.addEventListener('fullscreenchange', fullscreen);
    window.addEventListener('offline', refresh); window.addEventListener('online', refresh);
    return () => { alive.current = false; access(); live?.(); presentation(); document.removeEventListener('fullscreenchange', fullscreen); window.removeEventListener('offline', refresh); window.removeEventListener('online', refresh); dialog.current?.close(); portal.remove(); };
  }, [host, runtime]);
  useLayoutEffect(() => {
    const surface = dialog.current!;
    if (visible && !surface.open) surface.showModal();
    else if (!visible && surface.open) surface.close();
  }, [visible]);
  useEffect(() => {
    if (!visible || busy) { previewEnabled.current = false; return; }
    previewEnabled.current = true;
    let active = true; setFailed(new Set());
    const attempted = new Set<string>();
    let running = false;
    const renderVisible = async () => {
      if (running) return;
      running = true;
      while (active && previewEnabled.current) {
        // Read the current tab and selection between renders, even if the
        // user changes the search while a native canvas export is in flight.
        const entry = previewOrder.current.find(item => !attempted.has(item.id) && !previews.current.has(previewKey(item)));
        if (!entry) break;
        attempted.add(entry.id);
        const key = `${entry.id}:${entry.revision}`;
        const job = previewQueue.then(async () => {
          if (!active || !previewEnabled.current) return;
          const envelope = builtinEnvelope(entry.id)!;
          const result = await templatePreview(envelope);
          if (!result.thumbnail || result.status !== 'ready') throw new Error('preview');
          const thumbnail = await mockupThumbnail(entry, envelope, result.thumbnail);
          const digest = await templateContentDigest(envelope);
          if (!active) return;
          const url = URL.createObjectURL(thumbnail);
          try {
            const image = new Image(); image.src = url; await image.decode();
            if (!image.naturalWidth || !image.naturalHeight) throw new Error('Preview unavailable.');
          } catch (error) { URL.revokeObjectURL(url); throw error; }
          if (!active || !accessScopeCurrent(runtime.scope)) { URL.revokeObjectURL(url); return; }
          const rendered = { url, digest };
          previews.current.set(key, rendered);
          setReady(value => ({ ...value, [key]: rendered }));
        });
        previewQueue = job.catch(() => {});
        try { await job; } catch { if (active) setFailed(value => new Set([...value, entry.id])); }
      }
      running = false;
    };
    schedulePreviews.current = () => { void renderVisible(); };
    schedulePreviews.current();
    return () => { active = false; schedulePreviews.current = () => {}; };
  }, [attempt, visible, busy]);
  useEffect(() => () => { for (const preview of previews.current.values()) URL.revokeObjectURL(preview.url); previews.current.clear(); }, []);
  const insert = async (allowOverlap = false) => {
    if (!items.length || flight.current || !preview || !writable || unknown) return;
    flight.current = true; setPhase('preparing'); setError('');
    previewEnabled.current = false;
    try {
      await previewQueue;
      await finishCanvasEditing(host);
      const prepared = await prepareTemplateInsertion(host, runtime, builtinEnvelope(selected.id)!, { templateId: selected.id, templateRevision: selected.revision, sourceDigest: preview.digest }, selected.category === 'components' ? destination : undefined, allowOverlap);
      if (alive.current) setPhase('submitting');
      const result = await commitPreparedTemplateInsertion(prepared);
      if (alive.current && accessScopeCurrent(runtime.scope)) onClose(true, result.fallback, result.ids);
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
    } finally { flight.current = false; if (alive.current) setPhase('idle'); }
  };
  const check = async () => {
    if (flight.current || !writable) return; flight.current = true; setPhase('checking');
    previewEnabled.current = false;
    try {
      await previewQueue;
      const result = confirmed.current ?? await checkPendingTemplateInsertion(runtime) as { acknowledged?: boolean; ids?: string[] } | undefined;
      const pending = await hasPendingTemplateInsertion(runtime);
      if (!alive.current || !accessScopeCurrent(runtime.scope)) return;
      if (!pending && result?.acknowledged) {
        confirmed.current = result;
        setUnknown(true);
        await host.updateComplete;
        if (!alive.current || !accessScopeCurrent(runtime.scope)) return;
        const gfx = host.std.get(GfxControllerIdentifier);
        const ids = result.ids ?? [];
        // Receipt confirmation can precede the live echo and its native models.
        // Keep this check bounded so an interrupted echo still offers explicit recovery.
        const deadline = performance.now() + 1500;
        while (ids.length && ids.some(id => !gfx.getElementById(id)) && performance.now() < deadline) {
          await new Promise(resolve => window.setTimeout(resolve, 25));
          if (!alive.current || !host.isConnected || !accessScopeCurrent(runtime.scope)) return;
        }
        if (!ids.length || ids.some(id => !gfx.getElementById(id))) throw new Error('Confirmed insertion is still synchronizing.');
        gfx.selection.set({ elements: ids.filter(id => { const model = gfx.getElementById(id)!; return 'xywh' in model && 'isLocked' in model; }), editing: false });
        confirmed.current = undefined; setUnknown(false);
        onClose(true, false, ids);
      } else { setUnknown(pending); setError(pending ? 'Checking whether the mockup was added…' : 'The mockup could not be added. Your selection is still available. Choose Insert screen or Add component to try again.'); }
    } catch { if (alive.current) setError(confirmed.current ? 'The mockup was added. Waiting for canvas content. Choose Check status to try again.' : 'The original insertion could not be checked. Choose Check status to try again.'); }
    finally { flight.current = false; if (alive.current) setPhase('idle'); }
  };
  const chooseCategory = (tab: MockupEntry['category']) => {
    setCategory(tab);
    setSelected(searchMockups(tab, query)[0] ?? MOCKUP_CATALOG.find(entry => entry.category === tab)!);
  };
  const destinationView = category === 'components' && <div className="mockups-destination">
    <p>Destination: {destination?.name ?? 'Canvas'}</p>
    {destination && <><p>Choose Canvas to place this component beside existing content.</p><button type="button" disabled={busy} onClick={() => { setDestination(undefined); setCrowded(false); setError(''); }}>Use Canvas</button></>}
  </div>;
  return createPortal(<dialog ref={dialog} className="template-capture mockups-gallery" aria-label="Mockups" data-action-state={unknown && !busy ? 'uncertain' : phase} onFocusCapture={event => { focused.current = event.target as HTMLElement; }} onCancel={event => { event.preventDefault(); onClose(); }} onKeyDown={event => {
    event.stopPropagation();
    if (event.key === 'Escape') { event.preventDefault(); onClose(); return; }
    if (event.key !== 'Tab') return;
    const controls = [...dialog.current!.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"]), input:not(:disabled), [tabindex="0"]')].filter(element => element.checkVisibility());
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && event.target === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && event.target === last) { event.preventDefault(); first?.focus(); }
  }}>
    <header>
      <h2>Mockups</h2>
      <button type="button" aria-label="Close mockups" onClick={() => onClose()}>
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
          {destinationView}
          {failed.has(selected.id) && <p role="alert">Preview unavailable. Choose another item or retry.</p>}
          {failed.has(selected.id) && <button type="button" onClick={() => setAttempt(value => value + 1)}>Retry preview</button>}
        </div>
        <p className="mockups-count" role="status">{items.length} {category === 'screens' ? items.length === 1 ? 'screen' : 'screens' : items.length === 1 ? 'component' : 'components'}</p>
        <div className="mockups-cards">{items.map(entry => <button key={entry.id} type="button" aria-label={`Preview ${entry.name}`} aria-pressed={selected.id === entry.id} disabled={busy} onClick={() => {
          setSelected(entry); requestAnimationFrame(() => detail.current?.scrollIntoView({ block: 'nearest' }));
        }}>
          <span className="mockups-card-preview">{ready[previewKey(entry)] ? <img src={ready[previewKey(entry)]!.url} alt="" /> : <span>{failed.has(entry.id) ? 'Preview unavailable' : 'Preparing preview…'}</span>}</span>
          <span>{entry.name}</span><span className="mockups-dimensions">{entry.width} × {entry.height}</span>
        </button>)}</div>
      </> : <>{destinationView}<p className="mockups-empty" role="status">No matching mockups. Try another search.</p></>}
      {error && <p role="alert">{error}</p>}
      {!writable && <p role="status">{!host.store.readonly && !getPresentation()?.suspended && accessScopeCurrent(runtime.scope, true) ? 'Reconnect to add a mockup.' : 'Editing permission is required to add mockups.'}</p>}
      {busy && <p role="status">{phase === 'checking' ? 'Checking whether the mockup was added…' : phase === 'preparing' ? 'Preparing mockup…' : 'Adding to canvas…'}</p>}
    </div>
    <footer>{unknown ? <button type="button" disabled={busy || !writable} onClick={() => void check()}>Check status</button> : <button type="button" className="djai-primary" disabled={!items.length || !preview || !writable || busy} onClick={() => void insert(crowded)}>{crowded ? 'Place in this screen' : category === 'screens' ? 'Insert screen' : 'Add component'}</button>}</footer>
  </dialog>, portal);
}
