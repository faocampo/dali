import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ColorScheme, MindmapElementModel, ShapeElementModel, StrokeStyle, resolveColor } from '@blocksuite/affine/model';
import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { ActionPlacement, type ToolbarModuleConfig } from '@blocksuite/affine/shared/services';
import { html } from 'lit';
import { withCanvasReservation } from './account/reservations';
import { colorPixels } from './canvas-affordances';
import { bottomControlsInset } from './canvas-layout';
import { fills } from './drawing-colors';

function selectedShape(host: EditorHost) {
  const { selection } = host.std.get(GfxControllerIdentifier);
  const elements = selection.selectedElements;
  const [shape] = elements;
  if (host.store.readonly || selection.editing || elements.length !== 1 ||
      !(shape instanceof ShapeElementModel) || shape.isLocked() ||
      shape.group instanceof MindmapElementModel || shape.yMap?.get('daliGantt')) return;
  return shape;
}

export const propertiesToolbar: ToolbarModuleConfig = { actions: [{
  id: 'dali.shape-properties', label: 'Shape properties', tooltip: 'Shape properties',
  showLabel: false, placement: ActionPlacement.End,
  icon: html`<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none">
    <path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/>
  </svg>`,
  when: ctx => !!selectedShape(ctx.host),
  run: ctx => ctx.host.dispatchEvent(new Event('dali:shape-properties')),
}] };

export function ShapeProperties({host}: {host: EditorHost}) {
  const [shape, setShape] = useState<ShapeElementModel>();
  useEffect(() => {
    const toggle = () => setShape(previous => previous ? undefined : selectedShape(host));
    host.addEventListener('dali:shape-properties', toggle);
    return () => host.removeEventListener('dali:shape-properties', toggle);
  }, [host]);
  const close = useCallback(() => setShape(undefined), []);
  return shape ? <Properties key={shape.id} shape={shape} host={host} close={close} /> : null;
}

type Format = Partial<Pick<ShapeElementModel, 'fillColor' | 'filled' | 'strokeStyle' | 'strokeWidth'>>;

function Properties({host, shape, close}: {host: EditorHost; shape: ShapeElementModel; close(): void}) {
  const panel = useRef<HTMLDialogElement>(null);
  const dragging = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<number>();
  const [section, setSection] = useState<string>('Fill');
  const [, refresh] = useState(0);
  const gfx = host.std.get(GfxControllerIdentifier);
  useLayoutEffect(() => {
    const node = panel.current!;
    const place = () => {
      if (selectedShape(host) !== shape) { close(); return; }
      const [x, y, width, height] = gfx.viewport.toViewBound(shape.elementBound).toXYWH();
      const right = gfx.viewport.width - x - width;
      const usableHeight = gfx.viewport.height - bottomControlsInset(node.parentElement!);
      node.classList.toggle('is-below', y + height / 2 < usableHeight / 2);
      node.classList.toggle('is-left', right < node.offsetWidth + 24 && x > right + 60);
    };
    place();
    node.querySelector<HTMLButtonElement>('header button:last-child')?.focus({preventScroll:true});
    const selection = gfx.selection.slots.updated.subscribe(place);
    const viewport = gfx.viewport.viewportUpdated.subscribe(place);
    const changed = gfx.surface?.elementUpdated.subscribe(({id}) => {
      if (id === shape.id) { place(); refresh(n => n + 1); }
    });
    const dismiss = (event: PointerEvent) => {
      const path = event.composedPath();
      // Keep formatting available while dragging the selected shape. The
      // selection listener retires the panel on deselect or a different target.
      if (path.includes(node) || path.some(target =>
        target instanceof HTMLElement && target.dataset.testid === 'shape-properties')) return;
      if (path.includes(host)) {
        const bounds = host.getBoundingClientRect();
        const [x, y, w, h] = gfx.viewport.toViewBound(shape.elementBound).toXYWH();
        const dx = event.clientX - bounds.left - x, dy = event.clientY - bounds.top - y;
        if (dx >= 0 && dy >= 0 && dx <= w && dy <= h) return;
      }
      close();
    };
    document.addEventListener('pointerdown', dismiss, true);
    return () => {
      selection.unsubscribe(); viewport.unsubscribe(); changed?.unsubscribe();
      document.removeEventListener('pointerdown', dismiss, true);
    };
  }, [host, gfx, shape, close]);

  const apply = async (patch: Format) => {
    if (busy) return;
    setBusy(true); setError('');
    const keys = Object.keys(patch) as (keyof Format)[];
    const original = keys.map(key => [key, shape[key]] as const);
    try {
      await withCanvasReservation(host, [shape.id], false, () => {
        if (!panel.current?.open || !host.isConnected || selectedShape(host) !== shape ||
          original.some(([key, value]) => shape[key] !== value)) throw new Error('Selection changed');
        host.store.captureSync();
        gfx.surface!.updateElement(shape.id, patch);
        host.store.captureSync();
      }, true, 'caller');
    } catch {
      setError('Couldn’t update this shape. Check your connection and editing access, then try again.');
    } finally { setBusy(false); setDraft(undefined); }
  };

  const value = resolveColor(shape.fillColor, ColorScheme.Light);
  const hex = colorPixels(value, host).map(v => v.toString(16).padStart(2, '0')).join('');
  const opacity = draft ?? (shape.filled ? Math.round(parseInt(hex.slice(6), 16) * 100 / 255) : 0);
  const fill = (color: string, alpha: number) => void apply({
    filled: true, fillColor: color + Math.round(alpha * 255 / 100).toString(16).padStart(2, '0'),
  });
  const dismiss = () => {
    close();
    const trigger = host.querySelector('affine-toolbar-widget')?.shadowRoot
      ?.querySelector<HTMLElement>('editor-icon-button[data-testid="shape-properties"]');
    // On narrow boards the toolbar becomes visible after the panel unmounts.
    requestAnimationFrame(() => (trigger ?? host).focus({preventScroll: true}));
  };
  return <dialog open ref={panel} aria-label="Shape properties" className="shape-properties" data-section={section}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.key === 'Escape') { event.preventDefault(); dismiss(); }
    }}>
    <header>
      <strong>Fill</strong>
      {['Fill', 'Opacity', 'Outline'].map(name =>
        <button key={name} className="shape-property-section" type="button" aria-expanded={section === name}
          onClick={() => setSection(active => active === name ? '' : name)}>{name}</button>)}
      <button type="button" aria-label="Close shape properties" onClick={dismiss}>×</button>
    </header>
    <fieldset aria-busy={busy}>
      <section className="shape-swatches" aria-label="Fill colors">
        {Object.entries(fills).map(([name, color]) => <button key={name} type="button" aria-label={name}
          aria-pressed={shape.filled && color === '#' + hex.slice(0,6)} style={{backgroundColor: color}}
          onClick={() => fill(color, opacity || 100)}/>)}
      </section>
      <label>Opacity <output>{opacity}%</output>
        <input aria-label="Fill opacity" type="range" value={opacity} min="0" max="100" aria-valuetext={opacity + '%'}
          onPointerDown={event => {
            if (busy) { event.preventDefault(); return; }
            dragging.current = true;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onChange={event => {
            if (dragging.current) setDraft(event.currentTarget.valueAsNumber);
            else fill('#' + hex.slice(0,6), event.currentTarget.valueAsNumber);
          }}
          onPointerUp={event => {
            dragging.current = false;
            if (draft !== undefined) fill('#' + hex.slice(0,6), event.currentTarget.valueAsNumber);
          }}
          onPointerCancel={() => { dragging.current = false; setDraft(undefined); }} />
      </label>
      <strong>Outline</strong>
      <section aria-label="Line style">
        {([StrokeStyle.Solid, StrokeStyle.Dash, StrokeStyle.None] as const).map(style =>
          <button type="button" key={style} aria-label={style === StrokeStyle.None ? 'No outline' : style === StrokeStyle.Dash ? 'Dashed outline' : 'Solid outline'} aria-pressed={shape.strokeStyle === style}
            onClick={() => void apply({strokeStyle: style})}>
            {style === StrokeStyle.None ? 'None' : <svg width="24" height="8" aria-hidden="true">
              <path d="M0 4H24" stroke="currentColor" strokeWidth="2" strokeDasharray={style === StrokeStyle.Dash ? '5 3' : undefined} /></svg>}
          </button>)}
      </section>
      <section aria-label="Outline width">
        {[1, 1.5, 3, 5].map((width, index) => <button key={width} type="button"
          aria-label={width + ' pixel outline'} aria-pressed={shape.strokeWidth === width}
          onClick={() => void apply({strokeWidth: width})}>{['S','M','L','XL'][index]}</button>)}
      </section>
    </fieldset>
    {error && <p role="alert">{error}</p>}
  </dialog>;
}
