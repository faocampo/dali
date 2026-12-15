import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { accessScopeCurrent } from '../canvas/account/mutation-guard';
import { getPresentation, subscribePresentation } from '../canvas/account/presentation';
import { finishCanvasEditing } from '../canvas/account/reservations';
import { subscribeAccessScope, type CanvasRuntime } from '../canvas/runtime';
import { announceBoardTool, useBoardToolSlot } from '../header/TimerControls';
import { checkPendingTemplateInsertion, hasPendingTemplateInsertion, TemplateInsertionRejected } from '../templates/native';
import { diagramFamilies, diagramItems, type DiagramFamily, type DiagramItem, type DiagramRole } from './catalog';
import { canJoinLane, isDiagramConnector, readDiagramMetadata } from './metadata';
import { insertDiagram } from './insert';
import { applyDiagramEdit, checkUncertainDiagramEdit, hasUncertainDiagramEdit, laneRemovalSnapshot, listDiagramObjects, selectDiagramObject, subscribeDiagramObjects, type DiagramEdit } from './operations';
import { DiagramDialog } from './DiagramDialog';
import { DiagramPlacement, viewCenter, type DiagramPoint } from './DiagramPlacement';
import { finishDiagramPreviews, useDiagramPreviews } from './DiagramPreviews';
import { DiagramProperties, RemoveLane } from './DiagramProperties';
import './diagrams.css';

const uncertainMessage = 'Check the board to see whether your change was saved.';
const failedMessage = 'Your selection is ready to try again.';
type PendingAction = { item: DiagramItem; point?: DiagramPoint } | { edit: DiagramEdit };

function diagramAccess(host: EditorHost, runtime: CanvasRuntime) {
  if (!accessScopeCurrent(runtime.scope, true) || host.store.readonly || getPresentation()?.suspended) return 'Editing permission is required to change diagrams.';
  if (!navigator.onLine || !runtime.workspace.live?.connected || !runtime.workspace.live.canEdit) return 'Reconnect to change diagrams.';
  return '';
}

export function DiagramsTool({ host, runtime, triggerContainer }: { host: EditorHost; runtime: CanvasRuntime; triggerContainer: HTMLElement | null }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'palette' | 'properties'>('palette');
  const [family, setFamily] = useState<DiagramFamily>('flow');
  const selectedTab = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    selectedTab.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [family, mode, open]);
  const [query, setQuery] = useState('');
  const [choice, setChoice] = useState(diagramItems[0]!.id);
  const [placement, setPlacement] = useState<DiagramItem>();
  const [connectRole, setConnectRole] = useState<DiagramRole>();
  const [target, setTarget] = useState('');
  const [removalId, setRemovalId] = useState('');
  const [alsoDelete, setAlsoDelete] = useState<string[]>([]);
  const [objects, setObjects] = useState(() => listDiagramObjects(host));
  const [access, setAccess] = useState(() => diagramAccess(host, runtime));
  const [busy, setBusy] = useState(false), [unknown, setUnknown] = useState(false);
  const [feedback, setFeedback] = useState(''), [retry, setRetry] = useState<PendingAction>();
  const flight = useRef(false), session = useRef(0);
  const receipt = useRef<string[]>(undefined);
  const unconfirmedAction = useRef<PendingAction>(undefined);
  const [activating, setActivating] = useState(false);
  const current = () => host.isConnected && accessScopeCurrent(runtime.scope);
  const selectedObject = objects.find(item => item.selected);
  const items = diagramItems.filter(item => item.family === family && item.name.toLowerCase().includes(query.trim().toLowerCase()));
  const selected = items.find(item => item.id === choice) ?? items[0];
  const { previews, retryPreview } = useDiagramPreviews(selected ? [selected.id, ...items.filter(item => item !== selected).map(item => item.id)] : [], open && mode === 'palette' && !busy);
  const disabled = !!access || busy || unknown;
  const removeLane = objects.find(item => item.id === removalId && item.role === 'lane');
  const close = (restoreFocus: boolean) => {
    setOpen(false); setPlacement(undefined); setRemovalId(''); setTarget('');
    const generation = ++session.current;
    if (restoreFocus) void finishDiagramPreviews().then(() => requestAnimationFrame(() => {
      if (session.current === generation && current()) trigger.current?.focus({ preventScroll: true });
    }));
  };
  useBoardToolSlot('diagrams', runtime.scope.boardId, runtime.scope.generation, () => close(false));
  const openSurface = (which: 'palette' | 'properties') => {
    if (!current()) return;
    ++session.current;
    announceBoardTool('diagrams', runtime.scope);
    setMode(which); setOpen(true); setPlacement(undefined);
  };
  useEffect(() => {
    const refresh = () => {
      const next = diagramAccess(host, runtime); setAccess(next);
      if (next) { setPlacement(undefined); setTarget(''); }
      if (!current()) { setOpen(false); setRemovalId(''); }
      if (runtime.explicitTemplateEntry?.kind === 'diagrams' && !next) {
        const entry = runtime.explicitTemplateEntry;
        runtime.explicitTemplateEntry = undefined;
        if (entry.addLaneId) {
          const id = entry.addLaneId;
          void hasPendingTemplateInsertion(runtime).catch(() => true).then(pending => {
            if (!current()) return;
            if (pending || hasUncertainDiagramEdit(host)) {
              setUnknown(true); setFeedback(uncertainMessage); openSurface('properties');
            } else void apply({ edit: { type: 'add-lane', id, label: 'New lane', below: true } });
          });
          return;
        }
        if (!entry.removeLaneId) openSurface(entry.objectId ? 'properties' : 'palette');
        if (entry.objectId) selectDiagramObject(host, entry.objectId);
        if (entry.removeLaneId) {
          if (listDiagramObjects(host).some(item => item.id === entry.removeLaneId && item.role === 'lane')) { setObjects(listDiagramObjects(host)); setRemovalId(entry.removeLaneId); setAlsoDelete(entry.alsoDelete ?? []); }
          else setFeedback('This target is no longer available. Choose another target.');
        }
      }
    };
    refresh();
    const scope = subscribeAccessScope(refresh), live = runtime.workspace.live?.subscribeConnection(refresh), presentation = subscribePresentation(refresh);
    window.addEventListener('online', refresh); window.addEventListener('offline', refresh);
    return () => { ++session.current; scope(); live?.(); presentation(); window.removeEventListener('online', refresh); window.removeEventListener('offline', refresh); };
  }, [host, runtime]);
  useEffect(() => {
    let active = true;
    const update = () => {
      if (hasUncertainDiagramEdit(host)) { setUnknown(true); setFeedback(uncertainMessage); setRetry(undefined); return; }
      if (open) void hasPendingTemplateInsertion(runtime).then(pending => { if (active && !flight.current) setUnknown(pending || !!receipt.current || hasUncertainDiagramEdit(host)); }).catch(() => { if (active) setUnknown(true); });
    };
    update(); host.addEventListener('dali:diagram-edit-pending', update);
    return () => { active = false; host.removeEventListener('dali:diagram-edit-pending', update); };
  }, [open, runtime, host]);
  useEffect(() => {
    const gfx = host.std.get(GfxControllerIdentifier);
    const refreshObjects = () => {
      if (open || removalId || gfx.selection.selectedElements.some(model => !!readDiagramMetadata(model))) setObjects(listDiagramObjects(host));
      else setObjects(previous => previous.length ? [] : previous);
    };
    const unsubscribe = subscribeDiagramObjects(host, refreshObjects);
    refreshObjects();
    const nativeRemoval = (event: Event) => {
      if (!(event instanceof CustomEvent) || !current()) return;
      const id = event.detail?.id;
      const extra: string[] = Array.isArray(event.detail?.alsoDelete) ? event.detail.alsoDelete.filter((v: unknown) => typeof v === 'string') : [];
      if (typeof id === 'string' && listDiagramObjects(host).some(item => item.id === id && item.role === 'lane')) {
        if (runtime.workspace.live) {
          announceBoardTool('diagrams', runtime.scope);
          setObjects(listDiagramObjects(host)); setRemovalId(id); setAlsoDelete(extra);
        } else void enter('properties', id, id, extra);
      }
    };
    host.addEventListener('dali:diagram-lane-removal', nativeRemoval);
    return () => { unsubscribe(); host.removeEventListener('dali:diagram-lane-removal', nativeRemoval); };
  }, [host, runtime, open, removalId]);
  useEffect(() => {
    if (removalId && !removeLane) { setRemovalId(''); setFeedback('This target is no longer available. Choose another target.'); }
  }, [removalId, removeLane]);
  const enter = async (which: 'palette' | 'properties' = 'palette', objectId?: string, removeLaneId?: string, extra?: string[]) => {
    if (open && which === 'palette') { close(true); return; }
    if (activating || !current()) return;
    if (runtime.workspace.live || !accessScopeCurrent(runtime.scope, true)) {
      openSurface(which);
      if (removeLaneId) { setRemovalId(removeLaneId); setAlsoDelete(extra ?? []); }
      return;
    }
    setActivating(true);
    try {
      await finishCanvasEditing(host);
      if (!runtime.activateTemplateEntry || !current()) throw new Error();
      await runtime.activateTemplateEntry({ kind: 'diagrams', objectId, removeLaneId, alsoDelete: extra });
    } catch { if (current()) { setFeedback('Reconnect to change diagrams.'); openSurface('palette'); } }
    finally { if (current()) setActivating(false); }
  };
  const focusInserted = (ids: string[]) => {
    close(false); const generation = session.current;
    requestAnimationFrame(() => {
      if (!current() || session.current !== generation) return;
      const gfx = host.std.get(GfxControllerIdentifier);
      const available = ids.filter(id => { const model = gfx.getElementById(id); return model && 'xywh' in model && 'isLocked' in model; });
      if (available.length) { host.focus({ preventScroll: true }); gfx.selection.set({ elements: available, editing: false }); }
    });
  };
  const apply = async (action: PendingAction, retrying = false): Promise<boolean> => {
    if (flight.current || unknown || diagramAccess(host, runtime)) return false;
    flight.current = true; setBusy(true); setFeedback(''); setRetry(undefined);
    try {
      if ('item' in action) {
        setPlacement(undefined);
        await finishDiagramPreviews();
        await finishCanvasEditing(host);
        const ids = await insertDiagram(host, runtime, action.item.id, action.point, retrying);
        if (current()) { focusInserted(action.item.kind === 'symbol' ? ids.slice(0, 1) : ids); setFeedback('Diagram added.'); }
      } else {
        await applyDiagramEdit(host, action.edit);
        if (current()) {
          setObjects(listDiagramObjects(host));
          setFeedback(action.edit.type === 'remove-lane' ? 'Lane removed.' : ['connect', 'retarget'].includes(action.edit.type) ? 'Connection updated.' : '');
        }
      }
      return true;
    } catch (error) {
      if (current()) {
        const outstanding = 'item' in action ? await hasPendingTemplateInsertion(runtime).catch(() => true) : hasUncertainDiagramEdit(host);
        if (!current()) return false;
        setUnknown(outstanding);
        const message = error instanceof TemplateInsertionRejected || error instanceof Error && 'edit' in action ? error.message : '';
        unconfirmedAction.current = outstanding ? action : undefined;
        setFeedback(outstanding ? uncertainMessage : message || failedMessage);
        if (!outstanding) setRetry(action);
        if ('item' in action) setOpen(true);
      }
      return false;
    } finally { flight.current = false; if (current()) setBusy(false); }
  };
  const edit = (command: DiagramEdit) => apply({ edit: command });
  const check = async () => {
    if (flight.current || diagramAccess(host, runtime)) return;
    flight.current = true; setBusy(true); setFeedback('');
    try {
      if (hasUncertainDiagramEdit(host)) {
        const confirmed = await checkUncertainDiagramEdit(host);
        if (current()) {
          setUnknown(!confirmed); setFeedback(confirmed ? 'Change confirmed.' : 'Review the board save status and check again.');
          setObjects(listDiagramObjects(host));
        }
        return;
      }
      const result = receipt.current ? { acknowledged: true, ids: receipt.current } : await checkPendingTemplateInsertion(runtime) as { acknowledged?: boolean; ids?: string[] } | undefined;
      if (!current()) return;
      if (result?.acknowledged && result.ids?.length) {
        receipt.current = result.ids;
        const gfx = host.std.get(GfxControllerIdentifier);
        await host.updateComplete;
        if (!current()) return;
        if (result.ids.some(id => !gfx.getElementById(id))) {
          setFeedback('The change was confirmed. Waiting for canvas content.'); return;
        }
        receipt.current = undefined; unconfirmedAction.current = undefined; setUnknown(false); setFeedback('Diagram added.'); focusInserted(result.ids);
      } else {
        const pending = await hasPendingTemplateInsertion(runtime);
        if (current()) {
          setUnknown(pending);
          const rejected = result?.acknowledged === false;
          if (!pending) setRetry(rejected ? unconfirmedAction.current : undefined);
          if (!pending) unconfirmedAction.current = undefined;
          setFeedback(pending ? uncertainMessage : rejected ? 'The diagram was not added.' : 'Review the canvas before inserting again.');
        }
      }
    } catch { if (current()) setFeedback('The board hasn’t confirmed this change yet. Check again in a moment.'); }
    finally { flight.current = false; if (current()) setBusy(false); }
  };
  const remove = (id: string) => {
    setAlsoDelete([]);
    if (objects.some(item => item.ownerId === id)) setRemovalId(id);
    else void edit({ type: 'remove-lane', id, expected: laneRemovalSnapshot(host, id), destination: null });
  };
  const choose = () => {
    if (!selected || disabled) return;
    if (selected.role && isDiagramConnector(selected.role)) {
      host.dispatchEvent(new CustomEvent('dali:diagram-connection-role', { detail: { role: selected.role } }));
      setMode('properties'); setConnectRole(selected.role); return;
    }
    if (selected.kind === 'example') { void apply({ item: selected }); return; }
    close(false); setPlacement(selected); setFeedback('');
  };
  const chooseFamily = (which: DiagramFamily) => { setFamily(which); setFeedback(''); setRetry(undefined); setConnectRole(undefined); };
  const onTarget = useCallback((id: string) => setTarget(id), []);
  const activeTarget = objects.find(object => object.id === target);
  const recovery = unknown || !!retry;
  const status = access ? <p className="diagram-status" role="status">{access}</p> : recovery ?
    <div className="diagram-recovery">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5"/>{unknown ? <path d="M12 7v5l3 2"/> : <path d="M12 7.5v5M12 16h.01"/>}
      </svg>
      <div role="status" aria-atomic="true">
        <strong>{busy ? 'Checking the board…' : receipt.current ? 'Waiting for the canvas' : unknown ? 'Awaiting confirmation' : 'Change couldn’t be saved'}</strong>
        <p>{feedback || (unknown ? uncertainMessage : failedMessage)}</p>
      </div>
      <button type="button" disabled={busy} onClick={() => unknown ? void check() : retry && void apply(retry, true)}>
        {unknown ? 'Check status' : 'Try again'}
      </button>
    </div> : busy || feedback ? <p className="diagram-status" role="status">{busy ? 'Saving change…' : feedback}</p> : null;
  const lane = selectedObject?.role === 'lane' && host.std.get(GfxControllerIdentifier).selection.selectedIds.length === 1 ? selectedObject : undefined;
  const addBelow = async (id: string) => {
    if (runtime.workspace.live) { await edit({ type: 'add-lane', id, label: 'New lane', below: true }); return; }
    if (activating || !runtime.activateTemplateEntry) return;
    setActivating(true);
    try {
      await finishCanvasEditing(host);
      if (current()) await runtime.activateTemplateEntry({ kind: 'diagrams', addLaneId: id });
    } catch { if (current()) { setFeedback('Reconnect to add a lane.'); openSurface('properties'); } }
    finally { if (current()) setActivating(false); }
  };
  return <>
    {triggerContainer && createPortal(<button type="button" ref={trigger} className="board-control template-tool diagrams-tool" title="Diagrams" aria-label="Diagrams"
      aria-haspopup="dialog" aria-expanded={open} aria-busy={activating} disabled={activating} onKeyDown={event => event.stopPropagation()} onKeyUp={event => event.stopPropagation()} onKeyPress={event => event.stopPropagation()} onClick={() => void enter()}>
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" aria-hidden="true"><rect x="2.5" y="3" width="8" height="6" rx="1.5"/><path d="M6.5 9v8h6M10.5 6H18v5"/><path d="m17 11 4.5 4.5-4.5 4.5-4.5-4.5z"/></svg>
    </button>, triggerContainer)}
    {open && <DiagramDialog title="Diagrams" onClose={() => close(true)}>
      <nav className="diagram-modes" aria-label="Diagram tools">{(['palette', 'properties'] as const).map(value =>
        <button key={value} type="button" aria-pressed={value === mode} onClick={() => { setMode(value); setConnectRole(undefined); setTarget(''); }}>{value === 'palette' ? 'Palette' : 'Properties'}</button>)}</nav>
      {mode === 'palette' ? <>
        <div className="diagram-filters"><div className="diagram-tabs" role="tablist" aria-label="Diagram families">
          <div className="diagram-tab-row" role="presentation">{diagramFamilies.map((entry, index) =>
          <button type="button" key={entry.id} role="tab" ref={entry.id === family ? selectedTab : undefined} tabIndex={entry.id === family ? 0 : -1} aria-selected={entry.id === family} aria-controls="diagram-palette-items" id={`diagram-tab-${entry.id}`} onClick={() => chooseFamily(entry.id)} onKeyDown={event => {
            const count = diagramFamilies.length;
            const next = event.key === 'ArrowRight' ? (index + 1) % count : event.key === 'ArrowLeft' ? (index + count - 1) % count : event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : undefined;
            if (next === undefined) return;
            event.preventDefault(); const tab = diagramFamilies[next]!; chooseFamily(tab.id); document.getElementById(`diagram-tab-${tab.id}`)?.focus();
          }}>{entry.name}</button>)}</div></div>
          <label className="diagram-search"><span className="share-sr-only">Search diagrams</span><svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="8" cy="8" r="5"/><path d="m12 12 5 5"/></svg>
            <input type="search" placeholder="Search diagrams" value={query} onChange={event => setQuery(event.target.value)} data-initial-focus /></label></div>
        <div className="diagram-body" role="tabpanel" id="diagram-palette-items" aria-labelledby={`diagram-tab-${family}`}>
          {!items.length && <div className="diagram-empty"><h3>No matching diagrams</h3><p>Try another search or choose another palette.</p><button type="button" onClick={() => setQuery('')}>Clear search</button></div>}
          {(['symbol', 'example'] as const).map(kind => {
            const group = items.filter(item => item.kind === kind);
            return group.length > 0 && <section key={kind} className="diagram-group"><h3>{kind === 'symbol' ? 'Symbols' : 'Example'}</h3>
              <div className={kind === 'symbol' ? 'diagram-cards' : 'diagram-examples'}>{group.map(item => <button key={item.id} type="button" className="diagram-card" aria-label={`Preview ${item.name}`}
                aria-pressed={selected?.id === item.id} onClick={() => { setChoice(item.id); setRetry(undefined); setFeedback(''); }}>
                <span className="diagram-thumb">{previews[item.id]?.status === 'ready' ? <img src={previews[item.id]!.url} alt="" /> :
                  <span>{previews[item.id]?.status === 'error' ? 'Preview unavailable' : 'Preparing preview…'}</span>}</span><span>{item.name}</span>
              </button>)}</div></section>;
          })}
          {selected && previews[selected.id]?.status === 'error' && <button type="button" onClick={() => retryPreview(selected.id)}>Retry preview</button>}
        </div>
        <footer className="diagram-footer">{status}{selected && !recovery && <>
          <strong>{selected.name}</strong>
          <div className="diagram-row-actions">{selected.kind === 'symbol' && !isDiagramConnector(selected.role!) && <button type="button" disabled={disabled || previews[selected.id]?.status !== 'ready'} onClick={() => void apply({ item: selected, point: viewCenter(host) })}>Insert at view center</button>}
            <button type="button" className="diagram-primary" disabled={disabled || previews[selected.id]?.status !== 'ready'} onClick={choose}>
              {selected.kind === 'example' ? 'Insert example' : 'Choose symbol'}
            </button></div></>}</footer>
      </> : <><div className="diagram-body"><DiagramProperties host={host} objects={objects} disabled={disabled} edit={edit} connectRole={connectRole} onConnectionDone={() => setConnectRole(undefined)} onTarget={onTarget} onRemoveLane={remove}/></div>
        {(feedback || access || busy || unknown) && <footer className="diagram-footer">{status}</footer>}</>}
    </DiagramDialog>}
    {placement && <DiagramPlacement host={host} name={placement.name} joinsLane={!!placement.role && canJoinLane(placement.role)} thumbnail={previews[placement.id]?.status === 'ready' ? previews[placement.id]!.url : undefined}
      onPlace={point => void apply({ item: placement, point })} onCancel={() => close(true)}/>}
    {removeLane && <RemoveLane key={removeLane.id} host={host} lane={removeLane} objects={objects} alsoDelete={alsoDelete} edit={edit} disabled={disabled} close={() => {
      setRemovalId('');
      if (!open) requestAnimationFrame(() => { if (current()) host.focus({ preventScroll: true }); });
    }}/>}
    {activeTarget && open && mode === 'properties' && <DiagramTarget host={host} target={activeTarget}/>}
    {!open && !placement && (busy || unknown || retry) && <div className="diagram-canvas-status">{status}</div>}
    {!open && !placement && feedback && !busy && !unknown && !retry && <span role="status" className="share-sr-only">{feedback}</span>}
    {!open && !placement && lane && !removeLane && accessScopeCurrent(runtime.scope, true) && !getPresentation()?.suspended &&
      <AddLaneHandle host={host} id={lane.id} disabled={busy || unknown || activating || !!access && !!runtime.workspace.live}
        onAdd={() => void addBelow(lane.id)}/>}
    {!open && !placement && !recovery && selectedObject && <button type="button" disabled={activating || busy || unknown} className="diagram-properties-shortcut" aria-label="Diagram properties"
      onClick={() => void enter('properties', selectedObject.id)} title="Diagram properties">Properties</button>}
  </>;
}

function AddLaneHandle({ host, id, disabled, onAdd }: { host: EditorHost; id: string; disabled: boolean; onAdd(): void }) {
  const gfx = host.std.get(GfxControllerIdentifier);
  const [, redraw] = useState(0);
  useLayoutEffect(() => {
    const subscription = gfx.viewport.viewportUpdated.subscribe(() => redraw(value => value + 1));
    return () => subscription.unsubscribe();
  }, [gfx]);
  const model = gfx.getElementById(id);
  if (!model || !('getRelativePointLocation' in model) || model.isLocked() || gfx.selection.editing) return null;
  const point = model.getRelativePointLocation([.18, 1]);
  const [left, top] = gfx.viewport.toViewCoord(point[0], point[1]);
  return <button type="button" className="diagram-add-lane" style={{ left, top }} disabled={disabled}
    aria-label="Add lane below" title="Add lane below" onClick={onAdd}
    onKeyDown={event => event.stopPropagation()} onKeyUp={event => event.stopPropagation()}>
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>
  </button>;
}

function DiagramTarget({ host, target }: { host: EditorHost; target: { x: number; y: number; w: number; h: number; displayName: string } }) {
  const viewport = host.std.get(GfxControllerIdentifier).viewport;
  const [, update] = useState(0);
  useLayoutEffect(() => { const subscription = viewport.viewportUpdated.subscribe(() => update(value => value + 1)); return () => subscription.unsubscribe(); }, [viewport]);
  const [left, top] = viewport.toViewCoord(target.x, target.y);
  return <div className="diagram-target" style={{ left, top, width: target.w * viewport.zoom, height: target.h * viewport.zoom }}><span role="status">{target.displayName}</span></div>;
}
