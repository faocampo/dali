import type { TemplateObject } from '../templates/types.js';
import type { MockupEntry } from './catalog.js';

// All parts are native shapes, including the marks inside controls. The same
// builders feed individual component insertion and complete screen starters.
export const colors = {
  ink: '#193333', muted: '#4f6868', teal: '#08655e', mint: '#d7f1e4',
  line: '#b4c6c0', pale: '#edf3ef', paper: '#ffffff', orange: '#ffba78',
};
const { ink, muted, teal, mint, line, pale, paper } = colors;

type Bounds = [number, number, number, number];
export function block(id: string, bounds: Bounds, fill: string, options: Record<string, unknown> = {}): TemplateObject {
  return { id, kind: 'shape', props: {
    xywh: JSON.stringify(bounds), shapeType: 'rect', shapeStyle: 'General', radius: 0,
    filled: true, fillColor: fill, strokeWidth: 0, strokeColor: fill,
    ...options,
  } };
}
export function label(id: string, bounds: Bounds, text: string, size = 18, color = ink, weight = '400', centered = false) {
  return block(id, bounds, paper, {
    filled: false, strokeStyle: 'none', text: [{ insert: text }], color, fontSize: size, fontWeight: weight,
    textVerticalAlign: 'center', textAlign: centered ? 'center' : 'left',
    textHorizontalAlign: centered ? 'center' : 'left', padding: [0, 0],
  });
}
function field(id: string, bounds: Bounds) {
  return block(id, bounds, paper, { radius: 0.12, strokeWidth: 1, strokeColor: line });
}
function dot(id: string, x: number, y: number, diameter: number, fill: string) {
  return block(id, [x, y, diameter, diameter], fill, { shapeType: 'ellipse' });
}
const pill = (id: string, bounds: Bounds, fill: string) => block(id, bounds, fill, { radius: 0.5 });

type Control = {
  name: string; width: number; height: number; description: string; keywords: string[];
  build: () => TemplateObject[];
};
function control(name: string, width: number, height: number, description: string, keywords: string[], build: Control['build']): Control {
  return { name, width, height, description, keywords, build };
}
const controls = {
  checkbox: control('Checkbox', 320, 48, 'A checked option with an editable caption.', ['form', 'checkmark', 'choice'], () => [
    block('box', [0, 10, 28, 28], teal, { radius: 0.16 }),
    label('tick', [0, 10, 28, 28], '✓', 19, paper, '600', true),
    label('caption', [40, 0, 280, 48], 'Send a confirmation'),
  ]),
  'radio-group': control('Radio group', 320, 52, 'Two mutually exclusive choices.', ['form', 'single choice', 'option'], () => [
    dot('first-ring', 0, 14, 24, teal), dot('first-center', 4, 18, 16, paper), dot('first-mark', 7, 21, 10, teal),
    label('first', [36, 0, 116, 52], 'In person'), dot('second-ring', 162, 14, 24, line), dot('second-center', 165, 17, 18, paper),
    label('second', [198, 0, 122, 52], 'Online'),
  ]),
  'toggle-switch': control('Toggle switch', 320, 52, 'A mobile preference row with an enabled switch.', ['form', 'mobile', 'settings', 'on off'], () => [
    label('caption', [0, 0, 248, 52], 'Push notifications'), pill('track', [268, 11, 52, 30], teal), dot('thumb', 293, 15, 22, paper),
  ]),
  'select-menu': control('Select menu', 320, 56, 'A dropdown field with the selected option.', ['form', 'select', 'dropdown', 'picker'], () => [
    field('field', [0, 0, 320, 56]), label('value', [16, 0, 256, 56], 'Choose a workshop'),
    label('indicator', [272, 0, 40, 56], '⌄', 24, teal, '600', true),
  ]),
  'text-area': control('Text area', 320, 104, 'A multiline field for longer answers.', ['form', 'multiline', 'memo'], () => [
    field('field', [0, 0, 320, 104]), label('hint', [16, 8, 282, 38], 'Add a note…', 18, muted),
    block('grip-long', [289, 84, 15, 2], line), block('grip-short', [295, 90, 9, 2], line),
  ]),
  'search-field': control('Search field', 320, 52, 'A search field with a magnifying glass.', ['query', 'filter', 'searchbar'], () => [
    pill('surface', [0, 0, 320, 52], pale), dot('lens-ring', 17, 14, 19, muted), dot('lens', 20, 17, 13, pale),
    block('handle', [32, 32, 10, 3], muted, { rotate: 45 }), label('hint', [54, 0, 250, 52], 'Search items', 17, muted),
  ]),
  'date-picker': control('Date picker', 320, 56, 'A date field with an editable calendar icon.', ['form', 'calendar', 'schedule'], () => [
    field('field', [0, 0, 320, 56]), block('calendar', [16, 16, 25, 26], mint, { radius: 0.08 }),
    block('binding', [16, 16, 25, 6], teal), label('day', [17, 22, 23, 18], '12', 11, teal, '600', true),
    label('value', [56, 0, 248, 56], 'Friday, June 12'),
  ]),
  slider: control('Slider', 320, 64, 'A value label, continuous track and draggable-looking thumb.', ['form', 'range', 'volume'], () => [
    label('caption', [0, 0, 220, 30], 'Intensity', 16), label('value', [260, 0, 60, 30], '65%', 16, teal, '600', true),
    pill('track', [0, 44, 320, 6], pale), pill('fill', [0, 44, 208, 6], teal), dot('thumb', 198, 37, 20, teal),
  ]),
  'number-stepper': control('Number stepper', 160, 48, 'A numeric quantity between decrement and increment actions.', ['form', 'amount', 'quantity', 'counter'], () => [
    field('surface', [0, 0, 160, 48]), label('minus', [2, 0, 44, 48], '−', 24, teal, '600', true),
    label('value', [48, 0, 64, 48], '2', 18, ink, '600', true), label('plus', [114, 0, 44, 48], '+', 24, teal, '600', true),
  ]),
  'file-upload': control('File upload', 320, 92, 'An attachment drop zone with a file action.', ['form', 'attachment', 'dropzone'], () => [
    block('surface', [0, 0, 320, 92], pale, { radius: 0.12, strokeColor: line, strokeWidth: 1 }),
    dot('disk', 18, 24, 44, mint), label('arrow', [18, 24, 44, 44], '↑', 24, teal, '600', true),
    label('action', [76, 12, 230, 38], 'Choose a file', 18, teal, '600'), label('hint', [76, 50, 230, 30], 'or drop it here', 15, muted),
  ]),
  'segmented-control': control('Segmented control', 320, 48, 'A mobile two-way switch with one selected segment.', ['mobile', 'tabs', 'segmented picker'], () => [
    pill('surface', [0, 0, 320, 48], pale), pill('active', [4, 4, 156, 40], teal),
    label('first', [4, 4, 156, 40], 'Personal', 16, paper, '600', true), label('second', [160, 4, 156, 40], 'Workspace', 16, muted, '400', true),
  ]),
  'bottom-navigation': control('Bottom navigation', 320, 60, 'A mobile tab bar with three destinations.', ['mobile', 'tab bar', 'navigation'], () => [
    block('rule', [0, 0, 320, 1], line), pill('active', [2, 10, 102, 40], mint),
    label('first', [2, 10, 102, 40], 'Home', 16, teal, '600', true),
    label('second', [108, 10, 102, 40], 'Activity', 16, muted, '400', true),
    label('third', [214, 10, 104, 40], 'Settings', 16, muted, '400', true),
  ]),
  'list-row': control('List row', 320, 64, 'A native-style row with a title, detail and disclosure.', ['mobile', 'table', 'disclosure', 'list item'], () => [
    label('title', [0, 0, 272, 34], 'Email digest', 18, ink, '600'), label('detail', [0, 33, 272, 28], 'Weekly summary', 15, muted),
    label('chevron', [282, 4, 38, 48], '›', 24, teal, '400', true), block('rule', [0, 63, 320, 1], line),
  ]),
  'bottom-sheet': control('Bottom sheet', 320, 154, 'A mobile action sheet with a grab handle.', ['mobile', 'drawer', 'actions'], () => [
    block('sheet', [0, 0, 320, 154], pale, { radius: 0.10 }), pill('grabber', [134, 8, 52, 5], line),
    label('title', [20, 26, 280, 40], 'Share a copy', 22, ink, '600'), label('option', [20, 80, 280, 50], 'Copy link', 18, teal, '600'),
  ]),
  'alert-banner': control('Alert banner', 320, 64, 'Inline feedback with a success mark and message.', ['feedback', 'notice', 'success', 'status'], () => [
    block('surface', [0, 0, 320, 64], mint, { radius: 0.12 }), dot('disk', 14, 17, 30, teal),
    label('tick', [14, 17, 30, 30], '✓', 17, paper, '600', true), label('message', [58, 0, 248, 64], 'Changes saved', 17, teal, '600'),
  ]),
  'progress-bar': control('Progress bar', 320, 56, 'A determinate progress track with a count.', ['feedback', 'completion', 'status'], () => [
    label('caption', [0, 0, 306, 32], '3 of 5 complete', 16, teal, '600'),
    pill('track', [0, 40, 320, 10], pale), pill('fill', [0, 40, 192, 10], teal),
  ]),
  'filter-chips': control('Filter chips', 320, 44, 'A compact set of filters with one active choice.', ['mobile', 'tags', 'pills', 'filters'], () =>
    ['All', 'Assigned', 'Done'].flatMap((name, i) => {
      const x = [0, 78, 210][i]!, w = [68, 122, 110][i]!;
      return [pill('chip-' + i, [x, 2, w, 40], i === 0 ? teal : pale),
        label('value-' + i, [x, 2, w, 40], name, 16, i === 0 ? paper : ink, '600', true)];
    })),
  breadcrumbs: control('Breadcrumbs', 320, 40, 'A hierarchical web navigation trail.', ['navigation', 'path', 'web'], () => [
    label('parent', [0, 0, 100, 40], 'Projects', 16, teal), label('separator', [104, 0, 24, 40], '›', 20, muted, '400', true),
    label('current', [144, 0, 176, 40], 'Overview', 16, ink, '600'),
  ]),
};

export type ControlSlug = keyof typeof controls;
export const controlEntries: MockupEntry[] = Object.entries(controls).map(([slug, item]) => ({
  id: 'mockup-' + slug, revision: 1, category: 'components', device: 'Component', name: item.name,
  width: item.width, height: item.height, description: item.description, keywords: item.keywords,
}));

export function controlObjects(id: string) {
  const slug = id.slice('mockup-'.length);
  if (Object.hasOwn(controls, slug)) return controls[slug as ControlSlug].build();
}

export function placeControl(slug: ControlSlug, instance: string, x: number, y: number, edits: Record<string, string> = {}) {
  return controls[slug].build().map(part => {
    const [left, top, width, height] = JSON.parse(String(part.props.xywh)) as Bounds;
    return { ...part, id: instance + '-' + part.id, props: { ...part.props,
      xywh: JSON.stringify([x + left, y + top, width, height]),
      ...(Object.hasOwn(edits, part.id) ? { text: [{ insert: edits[part.id] }] } : {}),
    } };
  });
}
