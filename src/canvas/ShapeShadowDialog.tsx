import { useEffect, useRef, useState } from 'react';
import { MindmapElementModel, ShapeElementModel } from '@blocksuite/affine/model';
import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { ActionPlacement, type ToolbarModuleConfig } from '@blocksuite/affine/shared/services';
import { html } from 'lit';
import { withCanvasReservation } from './account/reservations';
import { shadowSettings, toShadow, type ShadowSettings } from './shape-shadow';

function targets(host: EditorHost) {
  const selection = host.std.get(GfxControllerIdentifier).selection.selectedElements;
  const shapes = selection.filter((model): model is ShapeElementModel =>
    model instanceof ShapeElementModel && !model.isLocked() && !(model.group instanceof MindmapElementModel) &&
    !model.yMap?.get('daliGantt'));
  return host.std.store.readonly || shapes.length !== selection.length ? [] : shapes;
}

export const shadowToolbar: ToolbarModuleConfig = { actions: [{
    id: 'dali.shadow', label: 'Shadow', tooltip: 'Shadow', showLabel: false, placement: ActionPlacement.End,
    icon: html`<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none">
      <rect x="8" y="8" width="13" height="13" rx="3" fill="currentColor" opacity=".3" />
      <rect x="3" y="3" width="13" height="13" rx="3" stroke="currentColor" stroke-width="1.7"/>
    </svg>`,
    when: ctx => targets(ctx.host).length > 0,
    run: ctx => ctx.host.dispatchEvent(new Event('dali:shadow')),
  }] };

export function ShapeShadowDialog({ host }: {host: EditorHost}) {
  const [selection, select] = useState<ShapeElementModel[]>([]);
  useEffect(() => {
    const open = () => select(targets(host));
    host.addEventListener('dali:shadow', open);
    return () => host.removeEventListener('dali:shadow', open);
  }, [host]);
  return selection.length ? <ShadowEditor host={host} shapes={selection} close={() => select([])} /> : null;
}

function ShadowEditor({host, shapes, close}: {host: EditorHost; shapes: ShapeElementModel[]; close(): void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [settings, set] = useState(() => shadowSettings(shapes[0]!.shadow));
  const [initial] = useState(() => shapes.map(shape => JSON.stringify(shape.shadow)));
  const [error, fail] = useState('');
  const [busy, pending] = useState(false);
  const shadow = toShadow(settings);
  useEffect(() => {
    const panel = dialog.current!;
    panel.showModal();
    return () => panel.close();
  }, []);
  const apply = async (remove: boolean) => {
    if (busy) return;
    pending(true);
    try {
      await withCanvasReservation(host, shapes.map(shape => shape.id), false, () => {
        const current = targets(host);
        if (!dialog.current?.open || !host.isConnected || current.length !== shapes.length ||
            shapes.some((shape, i) => !current.includes(shape) || JSON.stringify(shape.shadow) !== initial[i]))
          throw new Error('Selection changed');
        const store = host.std.store;
        store.captureSync();
        store.transact(() => shapes.forEach(shape => { shape.shadow = remove ? null : { ...shadow }; }));
        store.captureSync();
      }, true, 'caller');
      close();
    } catch {
      pending(false);
      fail('Couldn’t apply the shadow. Check that the shapes are still selected and editable, then reopen Shadow.');
    }
  };
  const slider = (key: Exclude<keyof ShadowSettings, 'color'>, name: string, max: number, unit: string) =>
    <label>{name}<bdi aria-hidden="true">{settings[key]}{unit}</bdi>
      <input type="range" aria-label={name} value={settings[key]} max={max} aria-valuetext={settings[key] + unit}
        onChange={event => set({...settings, [key]: event.target.valueAsNumber})} />
    </label>;
  return <dialog className="shape-shadow" ref={dialog} aria-labelledby="shadow-heading"
    onCancel={event => { event.preventDefault(); if (!busy) close(); }} onKeyDown={event => event.stopPropagation()}>
    <header><h2 id="shadow-heading">Shadow</h2>
      <button aria-label="Close shadow" disabled={busy} onClick={close}>×</button></header>
    <figure aria-label="Shadow preview"><i style={{boxShadow:
      `${shadow.offsetX}px ${shadow.offsetY}px ${shadow.blur}px ${shadow.color}`}} /></figure>
    {shapes.length > 1 && <p>Apply to {shapes.length} shapes. Preview starts with the first shape.</p>}
    <fieldset disabled={busy}>
      <label>Color<input type="color" value={settings.color} onChange={event => set({...settings, color: event.target.value})}/></label>
      {slider('angle','Angle',359,'°')}
      {slider('distance','Distance',48,' px')}
      {slider('blur','Blur',64,' px')}
      {slider('transparency','Transparency',100,'%')}
    </fieldset>
    {error && <p role="alert">{error}</p>}
    <footer>
      {shapes.some(shape => shape.shadow) && <button disabled={busy} onClick={() => void apply(true)}>Remove</button>}
      <button disabled={busy} onClick={close}>Cancel</button>
      <button disabled={busy} onClick={() => void apply(false)}>{busy ? 'Saving…' : 'Apply'}</button>
    </footer>
  </dialog>;
}
