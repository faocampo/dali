import { useLayoutEffect, useRef, useState } from 'react';
import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { swimlaneAt } from './swimlane';

export type DiagramPoint = { x: number; y: number };
export function viewCenter(host: EditorHost): DiagramPoint {
  const viewport = host.std.get(GfxControllerIdentifier).viewport;
  const [x, y] = viewport.toModelCoord(viewport.width / 2, viewport.height / 2);
  return { x, y };
}

export function DiagramPlacement({ host, name, thumbnail, joinsLane = false, onPlace, onCancel }: {
  host: EditorHost; name: string; thumbnail?: string; joinsLane?: boolean; onPlace(point: DiagramPoint): void; onCancel(): void;
}) {
  const viewport = host.std.get(GfxControllerIdentifier).viewport;
  const [point, setPoint] = useState(() => viewCenter(host));
  const [, refresh] = useState(0);
  const layer = useRef<HTMLDivElement>(null);
  const pointRef = useRef(point);
  const actions = useRef({ onPlace, onCancel });
  actions.current = { onPlace, onCancel };
  const moveTo = (next: DiagramPoint) => { pointRef.current = next; setPoint(next); };
  useLayoutEffect(() => {
    const surface = layer.current!;
    const doc = host.ownerDocument, win = doc.defaultView!;
    const focusAtRest = () => {
      const focused = doc.activeElement;
      if (!focused || focused === doc.body || focused === doc.documentElement || focused.matches('.diagrams-tool'))
        surface.focus({ preventScroll: true });
    };
    surface.focus({ preventScroll: true });
    // WebKit can leave BODY focused until the dismissed modal's inert state clears.
    const frame = win.requestAnimationFrame(focusAtRest);
    const key = (event: KeyboardEvent) => {
      if (event.isComposing || event.metaKey || event.altKey || event.ctrlKey) return;
      const target = event.target;
      const onSurface = target === surface || target === doc.body || target === doc.documentElement ||
        target instanceof Element && target.matches('.diagrams-tool');
      if (!onSurface && !(event.key === 'Escape' && target instanceof Node && surface.contains(target))) return;
      const step = (event.shiftKey ? 40 : 8) / viewport.zoom;
      const { x, y } = pointRef.current;
      switch (event.key) {
        case 'Escape': actions.current.onCancel(); break;
        case 'Enter': case ' ': actions.current.onPlace(pointRef.current); break;
        case 'ArrowLeft': moveTo({ x: x - step, y }); break;
        case 'ArrowRight': moveTo({ x: x + step, y }); break;
        case 'ArrowUp': moveTo({ x, y: y - step }); break;
        case 'ArrowDown': moveTo({ x, y: y + step }); break;
        default: return;
      }
      event.preventDefault(); event.stopImmediatePropagation();
    };
    win.addEventListener('keydown', key, true);
    const sub = viewport.viewportUpdated.subscribe(() => refresh(t => t + 1));
    return () => { win.cancelAnimationFrame(frame); win.removeEventListener('keydown', key, true); sub.unsubscribe(); };
  }, [host, viewport]);
  const [left, top] = viewport.toViewCoord(point.x, point.y);
  const lane = joinsLane ? swimlaneAt(host.std.get(GfxControllerIdentifier), point.x, point.y) : undefined;
  const [laneX, laneY] = lane ? viewport.toViewCoord(lane.x, lane.y) : [0, 0];
  const pointerPoint = (event: React.PointerEvent) => {
    const [x, y] = viewport.toModelCoordFromClientCoord([event.clientX, event.clientY]);
    return { x, y };
  };
  return <div className="diagram-placement" ref={layer} tabIndex={-1} aria-label={`Place ${name}`} onPointerMove={event => { if (event.target === event.currentTarget) moveTo(pointerPoint(event)); }}
    onPointerDown={event => {
      if (event.target !== event.currentTarget || event.button !== 0) return;
      event.preventDefault(); event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerUp={event => {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
      event.stopPropagation(); event.currentTarget.releasePointerCapture(event.pointerId);
      const box = event.currentTarget.getBoundingClientRect();
      if (event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom) onPlace(pointerPoint(event));
    }}>
    {lane && <div className="diagram-target" aria-hidden="true" style={{left: laneX, top: laneY, width: lane.w * viewport.zoom, height: lane.h * viewport.zoom, transform: `rotate(${lane.rotate}deg)`}} />}
    <div className="diagram-placement-preview" style={{ left, top }} aria-hidden="true">{thumbnail && <img src={thumbnail} alt="" />}</div>
    <div className="diagram-placement-cue">
      <p role="status">{lane ? `Place ${name} in ${lane.text?.toString() || 'lane'}.` : `Click to place ${name}, or use the arrow keys and press Enter.`}</p>
      <button type="button" onClick={() => onPlace(viewCenter(host))}>Insert at view center</button>
      <button type="button" onClick={onCancel}>Cancel placement</button>
    </div>
  </div>;
}
