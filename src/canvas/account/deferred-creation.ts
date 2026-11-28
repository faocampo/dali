import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier, InteractivityIdentifier, type GfxModel } from '@blocksuite/affine/std/gfx';
import { Bound, linePolygonIntersects, Vec, type IVec } from '@blocksuite/global/gfx';
import { isTopLevelBlock } from '@blocksuite/affine/shared/utils';
import { EdgelessCRUDIdentifier, OverlayIdentifier } from '@blocksuite/affine/blocks/surface';
import { ConnectorElementModel, FrameBlockModel, MindmapElementModel, ShapeElementModel } from '@blocksuite/affine/model';
import { NODE_HORIZONTAL_SPACING, NODE_VERTICAL_SPACING } from '@blocksuite/affine-gfx-mindmap';
import { mindmapOwner } from '../selection-summary';
import type { ConnectionOverlay } from '@blocksuite/affine/gfx/connector';

type Input = { event: PointerEvent; target: EventTarget | undefined };
type Retarget = { model: ConnectorElementModel; end: 'source' | 'target'; snapshot: string; anchor: { clientX: number; clientY: number } };
type FrameResize = { model: FrameBlockModel; snapshot: string; bounds: Bound; corner: string };
type Hooks = {
  replaying: () => boolean;
  busy: () => boolean;
  message: (text: string) => void;
  run: (ids: string[], create: boolean, operation: () => void) => Promise<void>;
  runTopic: (id: string, operation: () => void) => Promise<void>;
  replay: (events: Input[]) => void;
};

/** Preview dependent gestures privately until their complete affected set is known. */
export function installDeferredCreation(host: EditorHost, hooks: Hooks) {
  const gfx = host.std.get(GfxControllerIdentifier);
  let active: { tool: string; start: Input; move?: Input; points: Input[]; connector?: Retarget; frame?: FrameResize; topic?: string; sideArrow?: ShapeElementModel } | undefined;
  let preview: SVGSVGElement | undefined;
  let generation = 0;
  const stop = (event: Event) => { event.preventDefault(); event.stopImmediatePropagation(); };
  const input = (event: PointerEvent): Input => ({ event, target: event.composedPath()[0] });
  const clear = () => { active = undefined; preview?.remove(); preview = undefined; };
  const resizedBound = (frame: FrameResize, start: PointerEvent, end: PointerEvent) => {
    const a = gfx.viewport.toModelCoordFromClientCoord([start.clientX, start.clientY]);
    const b = gfx.viewport.toModelCoordFromClientCoord([end.clientX, end.clientY]);
    const dx = b[0] - a[0], dy = b[1] - a[1]; const original = frame.bounds;
    const left = original.x + (frame.corner.includes('left') ? dx : 0);
    const right = original.maxX + (frame.corner.includes('right') ? dx : 0);
    const top = original.y + (frame.corner.includes('top') ? dy : 0);
    const bottom = original.maxY + (frame.corner.includes('bottom') ? dy : 0);
    return new Bound(Math.min(left, right), Math.min(top, bottom), Math.abs(right - left), Math.abs(bottom - top));
  };
  const render = (end: PointerEvent) => {
    if (!active) return;
    if (!preview) {
      preview = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      preview.setAttribute('aria-hidden', 'true'); preview.classList.add('live-creation-preview');
      preview.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9;';
      document.body.append(preview);
    }
    const start = active.connector?.anchor ?? active.start.event;
    const shape = document.createElementNS('http://www.w3.org/2000/svg', active.tool === 'frame' || active.frame ? 'rect' : active.tool === 'eraser' ? 'polyline' : 'line');
    const values = active.tool === 'frame'
      ? { x: Math.min(start.clientX, end.clientX), y: Math.min(start.clientY, end.clientY), width: Math.abs(end.clientX - start.clientX), height: Math.abs(end.clientY - start.clientY) }
      : { x1: start.clientX, y1: start.clientY, x2: end.clientX, y2: end.clientY };
    if (active.frame) {
      const bound = resizedBound(active.frame, active.start.event, end);
      const [x, y] = gfx.viewport.toViewCoord(bound.x, bound.y); const rect = host.getBoundingClientRect();
      Object.assign(values, { x: x + rect.x, y: y + rect.y, width: bound.w * gfx.viewport.zoom, height: bound.h * gfx.viewport.zoom });
    }
    for (const [name, value] of Object.entries(values)) shape.setAttribute(name, String(value));
    if (active.tool === 'eraser') shape.setAttribute('points', active.points.map(({ event }) => `${event.clientX},${event.clientY}`).join(' '));
    shape.setAttribute('fill', 'none'); shape.setAttribute('stroke', 'var(--affine-primary-color,#643df2)');
    shape.setAttribute('stroke-width', active.tool === 'eraser' ? '16' : '2');
    if (active.tool === 'eraser') { shape.setAttribute('opacity', '.35'); shape.setAttribute('stroke-linecap', 'round'); }
    else shape.setAttribute('stroke-dasharray', '5 4');
    preview.replaceChildren(shape);
  };
  const targets = (tool: string, start: PointerEvent, end: PointerEvent, inputs: Input[] = [], connector?: Retarget, frame?: FrameResize, topic?: string) => {
    const from = gfx.viewport.toModelCoordFromClientCoord([start.clientX, start.clientY]);
    const to = gfx.viewport.toModelCoordFromClientCoord([end.clientX, end.clientY]);
    if (topic) {
      const source = gfx.getElementById<GfxModel>(topic);
      const map = source && mindmapOwner(source);
      if (!map) throw new Error('The topic changed. Try dragging again.');
      const destinations = gfx.getElementByPoint(...to, { all: true, responsePadding: [NODE_HORIZONTAL_SPACING, NODE_VERTICAL_SPACING * 2] });
      return [...new Set([topic, map.id, ...destinations.filter(model => model instanceof MindmapElementModel).map(model => model.id)])].sort();
    }
    if (frame) {
      const bound = resizedBound(frame, start, end);
      return [...new Set([frame.model.id, ...frame.model.childElements.map(model => model.id),
        ...gfx.gfxElements.filter(model => bound.contains(model.elementBound)).map(model => model.id)])].sort();
    }
    if (connector) {
      const overlay = host.std.get(OverlayIdentifier('connection')) as ConnectionOverlay;
      const model = connector.model; const other = model[connector.end === 'source' ? 'target' : 'source'].id;
      const destination = overlay.renderConnector(to, other ? [other] : []);
      return [...new Set([model.id, model.source.id, model.target.id, destination.id].filter((id): id is string => typeof id === 'string'))].sort();
    }
    if (tool === 'eraser') {
      const points = inputs.map(({ event }) => gfx.viewport.toModelCoordFromClientCoord([event.clientX, event.clientY]));
      return [...gfx.layer.canvasElements, ...gfx.layer.blocks].filter(model => !model.isLocked() && points.some((point, index) => {
        if (!index) return false;
        const previous = points[index - 1]!;
        return isTopLevelBlock(model) ? linePolygonIntersects(previous, point, Bound.deserialize(model.xywh).points) : !!model.getLineIntersections(previous, point);
      })).map(model => model.id).sort();
    }
    if (tool === 'connector') {
      const overlay = host.std.get(OverlayIdentifier('connection')) as ConnectionOverlay;
      const source = overlay.renderConnector(from);
      const target = overlay.renderConnector(to, source.id ? [source.id] : []);
      return [...new Set([source.id, target.id].filter((id): id is string => typeof id === 'string'))].sort();
    }
    const left = Math.min(from[0], to[0]); const top = Math.min(from[1], to[1]);
    const right = Math.max(from[0], to[0]); const bottom = Math.max(from[1], to[1]);
    return gfx.gfxElements.filter(model => {
      const bound = model.elementBound;
      return bound.minX >= left && bound.minY >= top && bound.maxX <= right && bound.maxY <= bottom;
    }).map(model => model.id).sort();
  };
  const down = (event: PointerEvent) => {
    if (hooks.replaying() || host.store.readonly || event.button !== 0) return;
    const tool = gfx.tool.currentToolName$.peek();
    const path = event.composedPath();
    const selected = gfx.selection.selectedElements;
    const sideArrow = tool === 'default' && selected.length === 1 && selected[0] instanceof ShapeElementModel &&
      path.some(node => node instanceof Element && node.matches('.edgeless-auto-complete-arrow-wrapper:not(.mindmap) .edgeless-auto-complete-arrow'))
      ? selected[0] : undefined;
    const hit = tool === 'default' && !gfx.selection.editing ? gfx.getElementByPoint(...gfx.viewport.toModelCoordFromClientCoord([event.clientX, event.clientY])) : undefined;
    const map = hit && mindmapOwner(hit);
    const topic = !sideArrow && map && hit && map.children.has(hit.id) && !path.some(node => node instanceof Element && node.matches('.handle')) ? hit.id : undefined;
    const handle = path.find(node => node instanceof HTMLElement && node.matches('edgeless-connector-handle')) as (HTMLElement & { connector: ConnectorElementModel }) | undefined;
    const endpoint = path.find(node => node instanceof Element && node.matches('.line-start,.line-end')) as Element | undefined;
    let connector: Retarget | undefined;
    if (tool === 'default' && handle?.connector instanceof ConnectorElementModel && endpoint) {
      const end = endpoint.matches('.line-start') ? 'source' : 'target';
      const opposite = handle.shadowRoot?.querySelector(end === 'source' ? '.line-end' : '.line-start')?.getBoundingClientRect();
      if (opposite && !handle.connector.isLocked()) connector = { model: handle.connector, end, snapshot: JSON.stringify([handle.connector.source, handle.connector.target]), anchor: { clientX: opposite.x + opposite.width / 2, clientY: opposite.y + opposite.height / 2 } };
    }
    const resizeHandle = path.find(node => node instanceof HTMLElement && node.matches('.handle')) as HTMLElement | undefined;
    const frameModel = selected.length === 1 && selected[0] instanceof FrameBlockModel ? selected[0] : undefined;
    const frame = tool === 'default' && frameModel && !frameModel.isLocked() && resizeHandle && path.some(node => node instanceof Element && node.matches('.resize'))
      ? { model: frameModel, snapshot: frameModel.xywh, bounds: Bound.deserialize(frameModel.xywh), corner: resizeHandle.getAttribute('aria-label') ?? '' } : undefined;
    if (!sideArrow && !topic && !connector && !frame && !['frame', 'connector', 'eraser'].includes(tool)) return;
    if (event.composedPath().some(node => node instanceof Element && node.matches('editor-toolbar,editor-menu-content,input,textarea,button'))) return;
    stop(event);
    if (!sideArrow && !topic && hooks.busy()) { hooks.message('Finish the current action, then draw again.'); return; }
    host.focus();
    generation++; active = { tool, start: input(event), points: [input(event)], connector, frame, topic, sideArrow };
    if (!topic && !sideArrow) render(event);
  };
  const move = (event: PointerEvent) => {
    if (hooks.replaying() || !active || event.pointerId !== active.start.event.pointerId) return;
    stop(event);
    if (active.points.length >= 512) { generation++; clear(); hooks.message('The gesture is too long. Try a shorter stroke.'); return; }
    active.move = input(event); active.points.push(active.move); render(event);
  };
  const end = (event: PointerEvent) => {
    if (hooks.replaying() || !active || event.pointerId !== active.start.event.pointerId) return;
    stop(event); const gesture = active; const version = generation; const last = input(event); clear();
    if (event.type === 'pointercancel') return;
    if (gesture.sideArrow) {
      const source = gesture.sideArrow;
      // Side handles lie outside their source. A click creates both a shape and
      // a connector; a drag can end on another existing shape.
      const start = gfx.viewport.toModelCoordFromClientCoord([gesture.start.event.clientX, gesture.start.event.clientY]);
      const end = gfx.viewport.toModelCoordFromClientCoord([event.clientX, event.clientY]);
      const moved = (point: IVec) => Vec.dist(point, start) > 8; // Native side-handle drag threshold, in model units.
      const firstDrag = gesture.points.find(({ event }) => moved(gfx.viewport.toModelCoordFromClientCoord([event.clientX, event.clientY])));
      const dragging = !!firstDrag || moved(end);
      const destination = () => {
        if (!dragging) return undefined;
        const overlay = host.std.get(OverlayIdentifier('connection')) as ConnectionOverlay;
        try { return overlay.renderConnector(end, [source.id]); }
        finally { overlay.clear(); }
      };
      const target = destination()?.id;
      void hooks.run(target ? [source.id, target] : [source.id], true, () => {
        const endpoint = destination();
        if (generation !== version || gfx.tool.currentToolName$.peek() !== gesture.tool ||
            gfx.selection.selectedElements[0] !== source || gfx.selection.selectedElements.length !== 1 ||
            source.isLocked() || !(gesture.start.target instanceof Element) || !gesture.start.target.isConnected ||
            target !== endpoint?.id) throw new Error('The selection changed. Try connecting the shape again.');
        if (endpoint?.id) {
          // A completed drop already has both endpoints. Create the native
          // connector with both bindings in its initial, reserved mutation.
          const ports: IVec[] = [[1, .5], [.5, 1], [0, .5], [.5, 0]];
          const distance = (port: IVec) => Vec.dist(start, source.getRelativePointLocation(port));
          const position = ports.reduce((best, port) => distance(port) < distance(best) ? port : best);
          host.std.get(EdgelessCRUDIdentifier).addElement('connector', { source: { id: source.id, position }, target: endpoint });
          return;
        }
        // The native handle owns document-level move/up listeners. Dispatch
        // the terminal position to them even when a canvas child ate its move.
        const documentTarget = document.documentElement;
        const inputs: Input[] = [gesture.start];
        if (dragging) {
          if (firstDrag && !moved(end)) inputs.push({ event: firstDrag.event, target: documentTarget });
          inputs.push({ event: new PointerEvent('pointermove', event), target: documentTarget });
        }
        inputs.push({ event, target: documentTarget });
        hooks.replay(inputs);
      }).catch(() => {});
      return;
    }
    if (gesture.topic && (!gesture.move || Math.hypot(event.clientX - gesture.start.event.clientX, event.clientY - gesture.start.event.clientY) < 4)) {
      void hooks.runTopic(gesture.topic, () => hooks.replay([gesture.start, last])).catch(() => {});
      return;
    }
    if (!gesture.move) return;
    const points = [...gesture.points, last];
    const ids = targets(gesture.tool, gesture.start.event, event, points, gesture.connector, gesture.frame, gesture.topic);
    if (gesture.tool === 'eraser' && !ids.length) return;
    void hooks.run(ids, gesture.tool !== 'eraser' && !gesture.connector && !gesture.frame, () => {
      if (generation !== version || gfx.tool.currentToolName$.peek() !== gesture.tool) throw new Error('Drawing cancelled.');
      if (ids.join('\0') !== targets(gesture.tool, gesture.start.event, event, points, gesture.connector, gesture.frame, gesture.topic).join('\0')) throw new Error('Objects changed while waiting. Draw again.');
      if (gesture.frame && (gfx.getElementById(gesture.frame.model.id) !== gesture.frame.model || gesture.frame.model.xywh !== gesture.frame.snapshot || gesture.frame.model.isLocked())) throw new Error('The frame changed while waiting. Resize it again.');
      if (gesture.connector) {
        const { model, end, snapshot } = gesture.connector;
        if (gfx.getElementById(model.id) !== model || JSON.stringify([model.source, model.target]) !== snapshot || model.isLocked()) throw new Error('The line changed while waiting. Connect it again.');
        const point = gfx.viewport.toModelCoordFromClientCoord([event.clientX, event.clientY]);
        const other = model[end === 'source' ? 'target' : 'source'].id;
        const destination = (host.std.get(OverlayIdentifier('connection')) as ConnectionOverlay).renderConnector(point, other ? [other] : []);
        host.store.captureSync(); host.store.transact(() => { model[end] = destination; }); host.store.captureSync();
      } else if (gesture.tool === 'eraser') {
        const models = gfx.gfxElements.filter(model => ids.includes(model.id));
        host.store.captureSync();
        host.store.transact(() => host.std.get(EdgelessCRUDIdentifier).deleteElements(models));
        host.store.captureSync();
      } else if (gesture.topic) {
        // WebKit may deliver pointerup at a position never delivered as a move.
        // Native mind-map drop uses its last dragMove, so resolve the actual
        // released endpoint after drag initialization before forwarding pointerup.
        const terminal = new PointerEvent('pointermove', { clientX: event.clientX, clientY: event.clientY,
          pointerId: event.pointerId, pointerType: event.pointerType, isPrimary: event.isPrimary,
          buttons: gesture.start.event.buttons, button: -1, shiftKey: event.shiftKey,
          altKey: event.altKey, ctrlKey: event.ctrlKey, metaKey: event.metaKey });
        Object.defineProperty(terminal, 'timeStamp', { value: event.timeStamp });
        const source = gfx.getElementById<GfxModel>(gesture.topic)!;
        gfx.selection.set({ elements: [source.id], editing: false });
        host.store.captureSync();
        // Admission already captured the dragged topic. Enter the native move
        // interaction directly; delayed pointerdown replay can be classified as
        // a click/box selection by browser-dependent pointer controllers.
        host.std.get(InteractivityIdentifier).handleElementMove({ movingElements: [source],
          event: gesture.start.event, onDragEnd: () => host.store.captureSync() });
        // Pointerup can land on a floating sibling overlay outside the host.
        // The admitted move interaction owns this pointer through release.
        hooks.replay([...gesture.points.slice(1), { event: terminal, target: host }, last]
          .map(input => ({ event: input.event, target: host })));
      } else hooks.replay([gesture.start, gesture.move!, last]);
    }).catch(() => {});
  };
  const cancel = (event: KeyboardEvent) => { if (event.key === 'Escape') { generation++; clear(); } };
  host.addEventListener('pointerdown', down, true); host.addEventListener('pointermove', move, true);
  window.addEventListener('pointerup', end, true); window.addEventListener('pointercancel', end, true);
  document.addEventListener('keydown', cancel, true);
  return () => {
    generation++; clear();
    host.removeEventListener('pointerdown', down, true); host.removeEventListener('pointermove', move, true);
    window.removeEventListener('pointerup', end, true); window.removeEventListener('pointercancel', end, true);
    document.removeEventListener('keydown', cancel, true);
  };
}
