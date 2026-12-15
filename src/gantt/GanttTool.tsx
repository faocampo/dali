import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { accessScopeCurrent } from '../canvas/account/mutation-guard';
import { finishCanvasEditing } from '../canvas/account/reservations';
import { subscribePresentation } from '../canvas/account/presentation';
import { subscribeAccessScope, type CanvasRuntime } from '../canvas/runtime';
import { announceBoardTool, useBoardToolSlot } from '../header/TimerControls';
import { checkPendingTemplateInsertion, hasPendingTemplateInsertion } from '../templates/native';
import { GanttEditor } from './GanttEditor';
import { chartAccess, editChart, insertChart, readChart } from './native';

type Props = { host: EditorHost; runtime: CanvasRuntime; triggerContainer: HTMLElement | null };

export function GanttTool({ host, runtime, triggerContainer }: Props) {
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [portal] = useState(() => document.createElement('div'));
  const [open, setOpen] = useState(false);
  const [targetId, setTargetId] = useState<string>();
  const [problem, setProblem] = useState('');
  const [pending, setPending] = useState(false);
  const [busy, setBusy] = useState(false);
  const flight = useRef(false);
  const [, refresh] = useReducer(n => n + 1, 0);
  const gfx = host.std.get(GfxControllerIdentifier);
  const current = () => host.isConnected && accessScopeCurrent(runtime.scope);
  const target = open && targetId ? readChart(gfx.getElementById(targetId)) : undefined;
  const access = chartAccess(host, runtime);
  const writable = accessScopeCurrent(runtime.scope, true);
  const close = (restore = true) => {
    setOpen(false);
    if (restore) requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  };
  useBoardToolSlot('gantt', runtime.scope.boardId, runtime.scope.generation, () => close(false));
  const show = async (id?: string, check = false) => {
    if (!current() || flight.current) return;
    flight.current = true;
    setBusy(true);
    setPending(false);
    setProblem('');
    setTargetId(id);
    announceBoardTool('gantt', runtime.scope);
    try {
      if (accessScopeCurrent(runtime.scope, true)) {
        await finishCanvasEditing(host);
        if (!current()) return;
        if (!runtime.workspace.live) {
          if (!runtime.activateTemplateEntry) throw new Error();
          await runtime.activateTemplateEntry({ kind: 'gantt', objectId: id });
          return;
        }
      }
      setOpen(true);
      if (id) return;
      const issue = chartAccess(host, runtime);
      if (issue) {
        setProblem(accessScopeCurrent(runtime.scope, true) ? issue : 'There are no charts on this board yet.');
        return;
      }
      if (check || await hasPendingTemplateInsertion(runtime)) {
        const result = await checkPendingTemplateInsertion(runtime) as { ids?: string[]; acknowledged?: boolean } | undefined;
        if (!current()) return;
        const recovered = result?.ids?.find(key => readChart(gfx.getElementById(key)));
        if (recovered) setTargetId(recovered);
        else setProblem(result?.acknowledged ? 'The board confirmed the change. Check the canvas before adding another chart.' :
          'The previous insertion was not applied. Close this window and try again.');
        return;
      }
      if (!current()) return;
      const created = await insertChart(host, runtime);
      if (!current()) return;
      setTargetId(created);
      gfx.selection.set({ elements: [created], editing: false });
    } catch {
      const unknown = await hasPendingTemplateInsertion(runtime).catch(() => true);
      if (!current()) return;
      setPending(unknown);
      setOpen(true);
      setProblem(unknown ? 'The board hasn’t confirmed the insertion yet.' : 'Couldn’t open the chart. Check your connection and try again.');
    } finally {
      flight.current = false;
      if (current()) setBusy(false);
    }
  };
  useEffect(() => {
    const update = () => {
      if (!current()) { setOpen(false); return; }
      refresh();
      if (runtime.explicitTemplateEntry?.kind === 'gantt' && !chartAccess(host, runtime)) {
        const entry = runtime.explicitTemplateEntry;
        runtime.explicitTemplateEntry = undefined;
        void show(entry.objectId);
      }
    };
    const activate = (event: MouseEvent) => {
      const point = gfx.viewport.toModelCoordFromClientCoord([event.clientX, event.clientY]);
      const hit = readChart(gfx.getElementByPoint(...point));
      if (!hit || !current()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      void show(hit.id);
    };
    const scope = subscribeAccessScope(update);
    const connection = runtime.workspace.live?.subscribeConnection(update);
    const presentation = subscribePresentation(update);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    host.addEventListener('dblclick', activate, true);
    update();
    return () => {
      scope(); connection?.(); presentation();
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
      host.removeEventListener('dblclick', activate, true);
    };
  }, [host, runtime]);
  useLayoutEffect(() => {
    if (!open) return;
    const node = dialog.current!;
    const mount = () => {
      const active = document.activeElement;
      const focus = active instanceof HTMLElement && node.contains(active) ? active : undefined;
      node.close();
      (document.fullscreenElement ?? document.body).append(portal);
      node.showModal();
      focus?.focus({ preventScroll: true });
    };
    mount();
    document.addEventListener('fullscreenchange', mount);
    host.store.spaceDoc.on('update', refresh);
    return () => {
      document.removeEventListener('fullscreenchange', mount);
      node.close();
      portal.remove();
      host.store.spaceDoc.off('update', refresh);
    };
  }, [host, open, portal]);
  function enter() {
    const selected = gfx.selection.selectedIds.map(id => readChart(gfx.getElementById(id))).find(Boolean);
    const existing = selected ?? gfx.gfxElements.map(readChart).find(Boolean);
    void show(existing?.id);
  }
  return <>
    {triggerContainer && createPortal(<button ref={trigger} type="button" className="board-control template-tool gantt-tool"
      aria-label="Gantt chart" aria-expanded={open} aria-haspopup="dialog" title="Gantt chart" disabled={busy}
      onKeyDown={event => event.stopPropagation()} onKeyUp={event => event.stopPropagation()}
      onKeyPress={event => event.stopPropagation()} onClick={enter}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M3 3v18h18M7 6h6m-3 5h8m-4 5h7" />
      </svg>
    </button>, triggerContainer)}
    {open && createPortal(<dialog className="gantt-dialog" ref={dialog} aria-label="Gantt chart"
      onCancel={event => { event.preventDefault(); if (!busy && !dialog.current?.querySelector('[aria-busy=true]')) close(); }}
      onKeyDown={event => event.stopPropagation()} onKeyUp={event => event.stopPropagation()}>
      {target && !busy ? <GanttEditor key={target.id} tasks={target.chart.tasks} onClose={() => close()}
        onNew={!access ? () => void show() : undefined}
        unavailable={writable ? access || (target.model.isLocked() ? 'Unlock this chart to edit it.' : undefined) : undefined}
        onChange={writable ? edit => editChart(host, runtime, target, edit) : undefined} />
      : <div className="gantt-editor gantt-notice">
        <h2>Gantt chart</h2>
        <p role="status">{busy ? 'Opening chart…' : problem || 'This chart is no longer on the board.'}</p>
        {pending && <button type="button" disabled={busy} onClick={() => void show(undefined, true)}>Check status</button>}
        <button type="button" disabled={busy} onClick={() => close()}>Close</button>
      </div>}
    </dialog>, portal)}
  </>;
}
