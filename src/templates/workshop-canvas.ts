import type { TemplateObject } from './types.js';

export type Bounds = [x: number, y: number, width: number, height: number];
export type Workshop = {
  id: string;
  name: string;
  category: string;
  description: string;
  compose: () => TemplateObject[];
};

type ShapeStyle = {
  type?: 'rect' | 'ellipse' | 'triangle' | 'diamond';
  ink?: string;
  size?: number;
  bold?: boolean;
  center?: boolean;
  stroke?: string;
  radius?: number;
  inset?: number;
};

/** Use the same editable native elements in the gallery, new boards and insertions. */
export function tile(id: string, bounds: Bounds, text: string, fill: string, style: ShapeStyle = {}): TemplateObject {
  const align = style.center ? 'center' : 'left';
  return { id, kind: 'shape', props: {
    xywh: JSON.stringify(bounds), shapeType: style.type ?? 'rect', shapeStyle: 'General',
    filled: true, fillColor: fill, strokeColor: style.stroke ?? fill, strokeWidth: style.stroke ? 2 : 0,
    radius: style.radius ?? 0.02, color: style.ink ?? '#202638', fontSize: style.size ?? 20,
    fontWeight: style.bold ? '700' : '400', textAlign: align, textHorizontalAlign: align,
    textVerticalAlign: 'center', padding: [4, style.inset ?? 16],
    ...(text ? { text: [{ insert: text }] } : {}),
  } };
}

export function label(id: string, bounds: Bounds, value: string, size = 20, ink = '#202638', bold = false): TemplateObject {
  return { id, kind: 'text', props: { xywh: JSON.stringify(bounds), text: [{ insert: value }],
    color: ink, fontSize: size, fontWeight: bold ? '700' : '400', hasMaxWidth: true, textAlign: 'left' } };
}

export function heading(title: string, instruction: string, ink = '#202638', width = 1120): TemplateObject[] {
  return [label('title', [0, 0, width, 66], title, 48, ink, true),
    label('prompt', [2, 72, width, 60], instruction, 21, ink)];
}

type Port = [number, number];
export function link(id: string, from: string, to: string, stroke: string, source: Port = [1, 0.5], target: Port = [0, 0.5]): TemplateObject {
  return { id, kind: 'connector', props: { source: { id: from, position: source }, target: { id: to, position: target },
    mode: 0, stroke, strokeWidth: 3, rearEndpointStyle: 'Arrow' } };
}

export function frame(id: string, bounds: Bounds, name: string, members: TemplateObject[]): TemplateObject {
  return { id, kind: 'affine:frame', props: { xywh: JSON.stringify(bounds), title: [{ insert: name }],
    background: '#ffffff', childElementIds: Object.fromEntries(members.map(member => [member.id, true])) } };
}
