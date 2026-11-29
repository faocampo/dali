import { ClipboardEventState, UIEventStateContext, type EditorHost } from '@blocksuite/affine/std';
import { EdgelessClipboardController } from '@blocksuite/affine/blocks/root';
import { GfxControllerIdentifier, isPrimitiveModel, type GfxModel } from '@blocksuite/affine/std/gfx';
import { EdgelessCRUDIdentifier } from '@blocksuite/affine/blocks/surface';
import type { CanvasRuntime } from '../canvas/runtime';
import { accessScopeCurrent } from '../canvas/account/mutation-guard';
import { subscribeAccessScope } from '../canvas/runtime';
import { applyDiagramEdit, bindDiagramRuntime, diagramSelectionRows, hasUncertainDiagramEdit, listDiagramObjects, selectDiagramObject, type DiagramEdit, type DiagramObject } from './operations';
import { laneSnapshot, planDiagramEdit } from './edit-plan';
import { swimlaneAt, swimlanes } from './swimlane';
import { canJoinLane, diagramMetadata, isDiagramConnector, isUmlCompartment, readDiagramMetadata } from './metadata';
import { diagramRoleNames } from './catalog';

type Point = [number, number];
type Gesture = {
  pointer: number; start: Point; id: string; kind: 'move' | 'connect' | 'source' | 'target';
  original: DiagramObject; originalModel: unknown; initial: PointerEvent; target: EventTarget | undefined;
  moving?: string[]; moveStamp?: string;
  end?: Point; moved?: boolean; candidate?: string; candidateModel?: unknown; sourceId?: string; targetId?: string;
};
const nativeControl = (node: EventTarget) => node instanceof Element && node.matches('dialog,input,textarea,select,button,editor-toolbar,editor-menu-content,[contenteditable=true]');
const stop = (event: Event) => { event.preventDefault(); event.stopImmediatePropagation(); };
const defaultConnection = (family: string) => ({
  flow: ['flow-arrow', 'Flow'], sequence: ['call', 'Message'], swimlanes: ['crossing-arrow', 'Hand off'], c4: ['relationship', 'Uses'],
  uml: ['uml-association', 'Association'],
}[family] ?? ['flow-arrow', 'Flow']) as [string, string];

/** Stage dependent drags locally. The destination and all affected IDs are reserved together on release. */
export function installDiagramInteractions(host: EditorHost, runtime: CanvasRuntime) {
  const unbind = bindDiagramRuntime(host, runtime);
  const gfx = host.std.get(GfxControllerIdentifier);
  const doc = host.ownerDocument, win = doc.defaultView!;
  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('diagram-gesture-preview'); svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:8';
  const status = doc.createElement('div');
  status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite'); status.className = 'diagram-gesture-status';
  status.style.cssText = 'position:absolute;right:12px;bottom:16px;max-width:min(320px,90%);background:var(--dali-surface,white);border-radius:8px;padding:8px 12px;z-index:8;pointer-events:none';
  status.hidden = true;
  const shell = host.closest('[data-presentation-root]') ?? host.parentElement;
  shell?.append(svg, status);
  let gesture: Gesture | undefined, keyboardTarget: string | undefined, disposed = false, timer: number | undefined;
  const connectionRoles = new Map<string, [string, string]>();
  const chooseConnection = (event: Event) => {
    const meta = diagramMetadata((event as CustomEvent<{ role?: string }>).detail?.role, undefined);
    if (meta && isDiagramConnector(meta.role)) connectionRoles.set(meta.family,
      meta.family === 'uml' ? [meta.role, diagramRoleNames[meta.role]] :
        meta.role === 'return' ? ['return', 'Response'] : defaultConnection(meta.family));
  };
  const canWrite = () => host.isConnected && !host.store.readonly && accessScopeCurrent(runtime.scope, true) &&
    (!runtime.workspace.live || (runtime.workspace.live.connected && runtime.workspace.live.canEdit));
  const notice = (message: string) => {
    if (disposed) return;
    clearTimeout(timer); status.hidden = !message; status.textContent = message;
    timer = win.setTimeout(() => { status.hidden = true; }, 4000);
  };
  const fail = (error: unknown) => {
    // The persistent recovery panel handles unconfirmed writes from native gestures too.
    if (!hasUncertainDiagramEdit(host)) notice(error instanceof Error ? error.message : 'The diagram change could not be applied.');
  };
  const edit = (cmd: DiagramEdit) => { void applyDiagramEdit(host, cmd).catch(fail); };
  const clientToModel = (p: Point) => gfx.viewport.toModelCoordFromClientCoord(p);
  const clientPoint = (x: number, y: number): Point => {
    const [vx, vy] = gfx.viewport.toViewCoord(x, y), rect = host.getBoundingClientRect();
    return [vx + rect.left, vy + rect.top];
  };
  const draw = (tag: 'rect' | 'line', attrs: Record<string, number | string>) => {
    const element = doc.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, String(value));
    element.setAttribute('stroke', '#6840E8'); element.setAttribute('stroke-width','2'); svg.append(element);
  };
  const render = () => {
    svg.replaceChildren();
    const target = gesture ? gesture.candidate : keyboardTarget;
    const model = target && gfx.getElementById(target);
    if (model && 'elementBound' in model) {
      const [x, y] = clientPoint(model.x, model.y);
      const w = model.w * gfx.viewport.zoom, h = model.h * gfx.viewport.zoom;
      draw('rect', { x: x-2, y: y-2, width: w+4, height: h+4, rx: 4, fill:'rgba(104,64,232,.12)',
        transform: `rotate(${model.rotate} ${x + w/2} ${y + h/2})` });
    }
    if (!gesture?.end || !gesture.moved) return;
    const [x2, y2] = gesture.end;
    if (gesture.kind !== 'move') {
      draw('line', { x1: gesture.start[0], y1: gesture.start[1], x2, y2, 'stroke-dasharray':'5 3', fill:'none' });
    } else {
      const row = gesture.original;
      const [x1, y1] = clientPoint(row.x, row.y);
      draw('rect', { x: x1+x2-gesture.start[0], y: y1+y2-gesture.start[1], width: row.w * gfx.viewport.zoom,
        height:row.h * gfx.viewport.zoom, fill:'rgba(104,64,232,.08)', 'stroke-dasharray':'5 3' });
    }
  };
  const clear = () => { gesture = undefined; render(); };
  const authorize = () => { if (!canWrite()) { keyboardTarget = undefined; clear(); } };
  const unobserve = subscribeAccessScope(authorize), live = runtime.workspace.live?.subscribeConnection(authorize);
  const xy = (event: PointerEvent): Point => [event.clientX,event.clientY];
  const hit = (event: PointerEvent) => gfx.getElementByPoint(...clientToModel(xy(event)), {all:true}).reverse();
  const matches = (path: EventTarget[], selector: string) => path.some(n => n instanceof Element && n.matches(selector));
  const pointerDown = (event: PointerEvent) => {
    const path = event.composedPath();
    if (!event.isTrusted || gesture || event.button !== 0 || event.shiftKey || event.altKey || event.metaKey || event.ctrlKey ||
        !path.includes(host) || !canWrite() || gfx.selection.editing || gfx.tool.currentToolName$.peek() !== 'default') return;
    const end = matches(path, '.line-start') ? 'source' : matches(path,'.line-end') ? 'target' : undefined;
    const side = matches(path,'.edgeless-auto-complete-arrow');
    if (!end && !side && (path.some(nativeControl) || matches(path,'.handle,.rotate,.resize,.connector-handle'))) return;
    const selected = gfx.selection.selectedElements;
    const model = end || side ? selected[0] : hit(event)[0];
    const metadata = readDiagramMetadata(model);
    if (!model || model.isLocked()) return;
    const multiple = selected.length > 1 && selected.includes(model);
    if (multiple && (end || side)) return;
    const ordinary = isPrimitiveModel(model) && model.type === 'shape' && !model.group && (!metadata || metadata.role === 'shape');
    if (ordinary && (end || side)) return;
    const laneMove = !end && !side && (ordinary || metadata && canJoinLane(metadata.role)) && swimlanes(gfx).length > 0;
    if (!laneMove && (multiple ? !selected.some(n => readDiagramMetadata(n)) : !metadata)) return;
    if (!end && !side && !multiple && !laneMove && !isUmlCompartment(metadata!.role) &&
        !['lane','activity','participant','condition','boundary','lifeline','uml-class'].includes(metadata!.role)) return;
    const rows = multiple || ordinary ? diagramSelectionRows(host) : listDiagramObjects(host);
    const original = rows.find(n => n.id === model.id);
    if (!original || (end && !original.connector)) return;
    const moving = multiple ? selected.map(n => n.id).filter(id => id !== model.id) : undefined;
    const moveStamp = moving && planDiagramEdit(rows,{type:'move',id:model.id,alsoMove:moving,dx:0,dy:0}).stamp;
    stop(event);
    gesture = {pointer:event.pointerId,start:xy(event),id:model.id,kind:end ?? (side?'connect':'move'),
      initial:event,target:path[0],original,originalModel:model,moving,moveStamp,sourceId:original.sourceId,targetId:original.targetId};
  };
  const move = (event: PointerEvent) => {
    if (!gesture || gesture.pointer !== event.pointerId) return;
    stop(event);
    if (!canWrite()) { clear(); return; }
    const stationary = gesture.end?.[0] === event.clientX && gesture.end?.[1] === event.clientY;
    gesture.end = xy(event);
    if (Math.hypot(event.clientX-gesture.start[0],event.clientY-gesture.start[1]) >= 3) gesture.moved = true;
    if (!gesture.moved) return;
    if (gesture.kind !== 'move') {
      const opposite = gesture.kind === 'source' ? gesture.targetId : gesture.kind === 'target' ? gesture.sourceId : gesture.id;
      const target = hit(event).find(n => !!readDiagramMetadata(n) && n.id !== opposite && n.id !== gesture!.id && n.connectable && !n.isLocked());
      // Releasing over the same pixel confirms the highlighted object. A peer may
      // have moved or removed it, exposing a different shape beneath the pointer.
      if (stationary && gesture.candidateModel !== target) {
        clear();
        notice('This target changed. Choose a target again.');
        return;
      }
      gesture.candidateModel = target;
      if (gesture.candidate !== target?.id) {
        gesture.candidate = target?.id;
        if (target) notice(listDiagramObjects(host).find(n => n.id === target.id)?.displayName ?? '');
      }
    } else if (canJoinLane(gesture.original.role) && !gesture.original.nativeParent) {
      const original = gesture.original;
      const parent = original.ownerId && gfx.getElementById(original.ownerId);
      if (!parent || readDiagramMetadata(parent)?.role === 'lane') {
        const from = clientToModel(gesture.start), to = clientToModel(gesture.end);
        const target = swimlaneAt(gfx, original.x + original.w / 2 + to[0] - from[0], original.y + original.h / 2 + to[1] - from[1]);
        if (stationary && gesture.candidateModel !== target) {
          clear(); notice('The lane changed. Drop the shape again.'); return;
        }
        gesture.candidateModel = target;
        gesture.candidate = target?.id;
      }
    }
    render();
  };
  const release = (event: PointerEvent) => {
    if (!gesture || gesture.pointer !== event.pointerId) return;
    if (event.type === 'pointercancel') { stop(event); clear(); return; }
    move(event);
    if (!gesture) return;
    const g = gesture; clear();
    if (gfx.getElementById(g.id) !== g.originalModel) { notice('This target is no longer available. Choose another target.'); return; }
    if (g.kind === 'move') {
      if (!g.moved) {
        // Selection is local, including while a preceding drag releases its lease.
        host.focus({ preventScroll: true });
        if (!gfx.selection.selectedIds.includes(g.id)) selectDiagramObject(host, g.id);
        // Pass clicks, including the second click of a native text edit, through the original access gate.
        const target = g.target;
        if (!(target instanceof Element) || !target.isConnected) return;
        for (const [type, input] of [['pointerdown',g.initial],['pointerup',event]] as const) {
          const tap = new PointerEvent(type, {bubbles:true,cancelable:true,composed:true,clientX:input.clientX,clientY:input.clientY,
            pointerId:input.pointerId,pointerType:input.pointerType,isPrimary:input.isPrimary,buttons:input.buttons,button:input.button,detail:input.detail});
          Object.defineProperty(tap,'timeStamp',{value:input.timeStamp});
          target.dispatchEvent(tap);
        }
        return;
      }
      const model = gfx.getElementById(g.id);
      if (!model || !('xywh' in model) || model.x !== g.original.x || model.y !== g.original.y || readDiagramMetadata(model)?.ownerId !== g.original.ownerId) {
        notice('This item changed while you were editing. Review it and apply your change again.'); return;
      }
      const from = clientToModel(g.start), to = clientToModel(xy(event));
      if (g.moving) {
        try {
          if (g.moveStamp !== planDiagramEdit(diagramSelectionRows(host),{type:'move',id:g.id,alsoMove:g.moving,dx:0,dy:0}).stamp ||
              gfx.selection.selectedIds.length !== g.moving.length + 1 || ![g.id,...g.moving].every(id => gfx.selection.selectedIds.includes(id)))
            throw new Error('The selection changed. Select the objects and try again.');
        } catch (error) { fail(error); return; }
      } else selectDiagramObject(host,g.id);
      edit({type:'move',id:g.id,alsoMove:g.moving,dx:to[0]-from[0],dy:to[1]-from[1]});
    } else if (g.candidate && g.moved) {
      if (g.kind === 'connect') {
        const [role,label] = connectionRoles.get(g.original.family) ?? defaultConnection(g.original.family);
        edit({type:'connect',sourceId:g.id,targetId:g.candidate,role,label});
      } else {
        const previous = listDiagramObjects(host).find(n => n.id === g.id);
        const sourceId = g.kind === 'source' ? g.candidate : g.sourceId, targetId = g.kind === 'target' ? g.candidate : g.targetId;
        if (previous?.sourceId !== g.sourceId || previous?.targetId !== g.targetId) { notice('This item changed while you were editing. Review it and apply your change again.'); return; }
        if (sourceId && targetId) edit({type:'retarget',id:g.id,sourceId,targetId});
      }
    }
  };
  const remove = async (ids: string[], cut?: ClipboardEvent) => {
    if (!canWrite() || !ids.length) return;
    const rows = diagramSelectionRows(host);
    const selected = new Set(ids);
    const lanes = rows.filter(n => selected.has(n.id) && n.role === 'lane' && rows.some(child => child.ownerId === n.id));
    if (lanes.length > 1) throw new Error('Remove populated lanes one at a time to choose where their activities go.');
    const lane = lanes[0];
    const primary = lane?.id ?? ids[0]!;
    const alsoDelete = ids.filter(id => id !== primary && !(lane && rows.some(row => row.id === id && row.ownerId === lane.id)));
    const command: DiagramEdit = lane ? { type:'remove-lane',id:primary,destination:null,expected:laneSnapshot(rows,primary,alsoDelete),alsoDelete }
      : { type:'delete',id:primary,alsoDelete };
    const before = planDiagramEdit(rows, command);
    if (cut) {
      // Use the native clipboard encoder, including block assets, with the same ownership closure as the removal.
      const clipboard = host.std.get(EdgelessClipboardController) as unknown as {
        _onCopy(ctx: UIEventStateContext, selections: typeof gfx.selection.surfaceSelections): Promise<void>;
      };
      const copied = new Set(ids);
      const byOwner = new Map<string,string[]>();
      for (const n of rows) if (n.ownerId) {
        const children = byOwner.get(n.ownerId) ?? [];
        children.push(n.id); byOwner.set(n.ownerId,children);
      }
      for (const id of copied) for (const child of byOwner.get(id) ?? []) copied.add(child);
      for (const row of rows) if (row.connector && copied.has(row.sourceId ?? '') && copied.has(row.targetId ?? '')) copied.add(row.id);
      if ([...copied].some(id => gfx.getElementById<GfxModel>(id)?.isLocked())) throw new Error('Unlock the selected objects before cutting.');
      gfx.selection.set({elements:[...copied], editing:false});
      try {
        await clipboard._onCopy(UIEventStateContext.from(new ClipboardEventState({event:cut})),gfx.selection.surfaceSelections);
      } finally {
        // A later user selection owns focus after an asynchronous system clipboard write.
        if (gfx.selection.selectedIds.length === copied.size && gfx.selection.selectedIds.every(id => copied.has(id)))
          gfx.selection.set({elements:ids, editing:false});
      }
      if (!canWrite() || gfx.selection.selectedIds.length !== selected.size || !gfx.selection.selectedIds.every(id => selected.has(id)) ||
          planDiagramEdit(diagramSelectionRows(host),command).stamp !== before.stamp) throw new Error('The selection changed. Select the objects and try again.');
    }
    if (lane) host.dispatchEvent(new CustomEvent('dali:diagram-lane-removal',{detail:{id:primary,alsoDelete}}));
    else await applyDiagramEdit(host,command);
  };
  const key = (event: KeyboardEvent) => {
    if (gesture && event.key === 'Escape') { stop(event); clear(); return; }
    if (event.defaultPrevented || !canWrite() || gfx.selection.editing || doc.querySelector('dialog[open]') ||
        event.composedPath().some(nativeControl) || event.ctrlKey || event.metaKey || event.altKey ||
        (!event.composedPath().includes(host) && event.target !== doc.body)) return;
    const selected = gfx.selection.selectedElements;
    const diagram = selected.find(n => readDiagramMetadata(n));
    if (!diagram) return;
    const ids = selected.map(n => n.id);
    if (['Delete','Backspace'].includes(event.key)) { stop(event); void remove(ids).catch(fail); return; }
    const dir: Record<string,Point> = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    const delta = dir[event.key];
    if (delta && (ids.length > 1 || !isDiagramConnector(readDiagramMetadata(diagram)!.role))) {
      stop(event); const step = event.shiftKey ? 10 : 1;
      edit({type:'move',id:diagram.id,alsoMove:ids.filter(id => id !== diagram.id),dx:delta[0]*step,dy:delta[1]*step});
    }
  };
  const nativeDelete = (event: Event) => {
    if (!canWrite() || gfx.selection.editing || !event.composedPath().includes(host) ||
        !(event.type === 'cut' || matches(event.composedPath(),'[data-testid="delete"]'))) return;
    if (!gfx.selection.selectedElements.some(n => readDiagramMetadata(n))) return;
    stop(event);
    void remove([...gfx.selection.selectedIds],event instanceof ClipboardEvent ? event : undefined).catch(fail);
  };
  // The native eraser supplies every touched model together, independently of current selection.
  const crud = host.std.get(EdgelessCRUDIdentifier);
  const originalDelete = crud.deleteElements;
  const guardedDelete: typeof originalDelete = elements => {
    if (!elements.some(model => readDiagramMetadata(model))) return originalDelete(elements);
    if (gfx.tool.currentToolName$.peek() === 'eraser') for (const model of elements) {
      if (isPrimitiveModel(model)) model.opacity = 1;
      else { const view = host.std.view.getBlock(model.id); if (view) view.style.opacity = '1'; }
    }
    void remove(elements.map(model => model.id)).catch(fail);
  };
  crud.deleteElements = guardedDelete;
  const highlight = (event: Event) => { keyboardTarget = (event as CustomEvent<{id?:string}>).detail?.id; render(); };
  const viewport = gfx.viewport.viewportUpdated.subscribe(render);
  const localNotice = (event: Event) => notice((event as CustomEvent<string>).detail);
  host.addEventListener('dali:diagram-notice', localNotice);
  host.addEventListener('dali:diagram-target', highlight);
  host.addEventListener('dali:diagram-connection-role', chooseConnection);
  win.addEventListener('pointerdown',pointerDown,true); win.addEventListener('pointermove',move,true); win.addEventListener('pointerup',release,true);
  win.addEventListener('pointercancel',release,true); win.addEventListener('keydown',key,true);
  win.addEventListener('click',nativeDelete,true); win.addEventListener('cut',nativeDelete,true);
  return () => {
    if (crud.deleteElements === guardedDelete) crud.deleteElements = originalDelete;
    disposed = true; unbind(); unobserve(); live?.(); viewport.unsubscribe(); clearTimeout(timer); svg.remove(); status.remove();
    host.removeEventListener('dali:diagram-target',highlight);
    host.removeEventListener('dali:diagram-notice',localNotice);
    host.removeEventListener('dali:diagram-connection-role',chooseConnection);
    win.removeEventListener('pointerdown',pointerDown,true); win.removeEventListener('pointermove',move,true); win.removeEventListener('pointerup',release,true);
    win.removeEventListener('pointercancel',release,true); win.removeEventListener('keydown',key,true);
    win.removeEventListener('click',nativeDelete,true); win.removeEventListener('cut',nativeDelete,true);
  };
}
