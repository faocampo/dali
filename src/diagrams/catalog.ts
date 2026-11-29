import type { TemplateEnvelope, TemplateObject } from '../templates/types.js';
import { tile, link, type Bounds } from '../templates/workshop-canvas.js';
import { diagramRoles, diagramConnectorStyle, isDiagramConnector, type DiagramFamily, type DiagramRole } from './metadata.js';

export { type DiagramFamily, type DiagramRole } from './metadata.js';
export const diagramFamilies: { id: DiagramFamily; name: string }[] = [
  { id: 'flow', name: 'Product flow' }, { id: 'sequence', name: 'Sequence' },
  { id: 'swimlanes', name: 'Swimlanes' }, { id: 'c4', name: 'C4' },
  { id: 'uml', name: 'UML' },
];

export const diagramRoleNames: Record<DiagramRole, string> = {
  'start-end': 'Start / end', action: 'Action', decision: 'Decision', 'input-output': 'Input / output', 'flow-arrow': 'Labeled arrow',
  trapezoid: 'Trapezoid', oval: 'Oval', pentagon: 'Pentagon', 'rounded-rectangle': 'Rounded rectangle',
  participant: 'Participant', lifeline: 'Lifeline', activation: 'Activation', call: 'Call', return: 'Return',
  condition: 'Conditional frame', section: 'Section', lane: 'Lane', activity: 'Activity', 'crossing-arrow': 'Crossing arrow',
  person: 'Person', 'software-system': 'Software system', container: 'Container', component: 'Component',
  boundary: 'Boundary', relationship: 'Relationship',
  'uml-class': 'Class', 'uml-interface': 'Interface', 'uml-actor': 'Actor', 'uml-use-case': 'Use case',
  'uml-association': 'Association', 'uml-dependency': 'Dependency', 'uml-composition': 'Composition',
  'uml-attributes': 'Attributes', 'uml-operations': 'Operations',
};
const names = diagramRoleNames;
const examples: Record<DiagramFamily, string> = { flow: 'Request approval', sequence: 'Client and service', swimlanes: 'Design handoff', c4: 'System architecture', uml: 'Library checkout' };

export type DiagramItem = { id: string; family: DiagramFamily; kind: 'symbol' | 'example'; name: string; role?: DiagramRole };
export const diagramItems: DiagramItem[] = diagramFamilies.flatMap(({ id }) => [
  ...diagramRoles[id].filter(role => !['section', 'uml-attributes', 'uml-operations'].includes(role)).map(role => ({ id: 'diagram-' + id + '-' + role, family: id, kind: 'symbol' as const, name: names[role], role })),
  { id: 'diagram-' + id + '-example', family: id, kind: 'example' as const, name: examples[id] },
]);

const ink = '#29354d', stroke = '#485670', violet = '#eae5ff', blue = '#dceafa', mint = '#d6eee5', gold = '#faecc7';
export function diagramShape(id: string, role: DiagramRole, bounds: Bounds, text: string, ownerId?: string): TemplateObject {
  const isBand = ['condition', 'lane', 'boundary', 'section'].includes(role);
  const isStrip = ['lifeline', 'activation'].includes(role);
  const fill = role === 'section' ? '#f0edf8' : isBand ? '#fcfbff' : role === 'activation' ? violet : role === 'lifeline' ? stroke :
    ['participant', 'container', 'software-system'].includes(role) ? blue : ['action', 'activity', 'person'].includes(role) ? mint : role === 'decision' ? gold : violet;
  const element = tile(id, bounds, text, fill, { center: !isBand, size: isBand ? 16 : 18, ink, stroke, inset: isStrip ? 0 : 12,
    bold: ['lane', 'boundary', 'participant', 'condition'].includes(role), radius: ['start-end', 'rounded-rectangle'].includes(role) ? .4 : .06 });
  const shapeTypes: Partial<Record<DiagramRole, string>> = { 'input-output': 'dali:parallelogram', trapezoid: 'dali:trapezoid',
    oval: 'ellipse', pentagon: 'dali:pentagon', decision: 'diamond', person: 'ellipse' };
  Object.assign(element.props, { daliDiagramRole: role, shapeType: shapeTypes[role] ?? 'rect',
    ...(ownerId ? { daliDiagramOwner: ownerId } : {}), ...(isBand && role !== 'section' ? { textVerticalAlign: 'top' } : {}),
    ...(role === 'boundary' ? { strokeStyle: 'dash' } : {}) });
  return element;
}
type Port = [number, number];
export function diagramLink(id: string, role: DiagramRole, from: string, to: string, text: string, source: Port = [1, .5], target: Port = [0, .5]): TemplateObject {
  const arrow = link(id, from, to, stroke, source, target);
  Object.assign(arrow.props, { daliDiagramRole: role, ...diagramConnectorStyle(role),
    ...(text ? { text: [{ insert: text }], labelDisplay: true } : {}) });
  return arrow;
}
function participant(id: string, name: string, x: number, y = 0) {
  return [diagramShape(id, 'participant', [x, y, 160, 52], name), diagramShape(id + '-line', 'lifeline', [x + 78, y + 52, 4, 308], '', id)];
}
function condition(id: string, x: number, y: number, w = 392, h = 208) {
  return [diagramShape(id, 'condition', [x, y, w, h], 'Condition'),
    diagramShape(id + '-if', 'section', [x + 2, y + 34, w - 4, 28], 'if', id),
    diagramShape(id + '-else', 'section', [x + 2, y + Math.round(h * .62), w - 4, 28], 'else', id)];
}
function flow() {
  return [diagramShape('start', 'start-end', [0, 122, 120, 56], 'Start'), diagramShape('review', 'action', [182, 110, 178, 80], 'Review request'),
    diagramShape('decision', 'decision', [428, 82, 190, 136], 'Approved?'), diagramShape('complete', 'start-end', [748, 24, 148, 64], 'Complete'),
    diagramShape('revise', 'action', [748, 218, 148, 64], 'Revise'),
    diagramLink('begin', 'flow-arrow', 'start', 'review', ''), diagramLink('check', 'flow-arrow', 'review', 'decision', ''),
    diagramLink('yes', 'flow-arrow', 'decision', 'complete', 'Yes', [.75, .25]), diagramLink('no', 'flow-arrow', 'decision', 'revise', 'No', [.75, .75])];
}
function sequence() {
  return [...condition('condition', 0, 76, 540, 270), ...participant('client', 'Client', 24), ...participant('service', 'Service', 356),
    diagramShape('active', 'activation', [427, 162, 18, 116], '', 'service'),
    diagramLink('request', 'call', 'client-line', 'service-line', 'Submit request', [1, .36], [0, .36]),
    diagramLink('result', 'return', 'service-line', 'client-line', 'Result', [0, .78], [1, .78])];
}
function swimlanes() {
  const handoff = diagramLink('handoff', 'crossing-arrow', 'draft', 'implement', 'Hand off');
  // Keep the label in the first lane's body, clear of both title bands.
  handoff.props.labelOffset = { distance: .32, anchor: 'center' };
  return [diagramShape('design', 'lane', [0, 0, 720, 156], 'Design'), diagramShape('engineering', 'lane', [0, 160, 720, 156], 'Engineering'),
    diagramShape('draft', 'activity', [100, 54, 180, 64], 'Draft', 'design'), diagramShape('implement', 'activity', [430, 208, 180, 64], 'Implement', 'engineering'),
    handoff];
}
function c4() {
  return [diagramShape('boundary', 'boundary', [222, 0, 780, 266], 'System boundary'),
    diagramShape('user', 'person', [0, 84, 140, 84], 'User\n[Person]'), diagramShape('portal', 'software-system', [258, 84, 172, 84], 'Portal\n[Software system]', 'boundary'),
    diagramShape('api', 'container', [540, 84, 150, 84], 'API\n[Container]', 'boundary'),
    diagramShape('handler', 'component', [790, 84, 182, 84], 'Request handler\n[Component]', 'boundary'),
    diagramLink('uses', 'relationship', 'user', 'portal', 'Uses'), diagramLink('requests', 'relationship', 'portal', 'api', 'Requests'),
    diagramLink('handles', 'relationship', 'api', 'handler', 'Handles')];
}
function umlClass(id: string, name: string, attribute: string, operation: string, x: number, y: number) {
  const width = 220, row = 42;
  const nameBox = diagramShape(id, 'uml-class', [x, y, width, row * 3], name);
  Object.assign(nameBox.props, { fillColor: blue, textVerticalAlign: 'top', padding: [10, 6], fontWeight: '700', radius: 0 });
  const compartments = (['uml-attributes', 'uml-operations'] as const).map((role, index) => {
    const value = diagramShape(id + '-' + role, role, [x, y + row * (index + 1), width, row], index ? operation : attribute, id);
    Object.assign(value.props, { radius: 0, fillColor: '#fcfbff', textAlign: 'left', textHorizontalAlign: 'left', fontSize: 15 });
    return value;
  });
  return [nameBox, ...compartments];
}

function umlFigure(id: string, role: 'uml-interface' | 'uml-actor' | 'uml-use-case', name: string, x = 0, y = 0) {
  if (role === 'uml-actor') {
    const actor = diagramShape(id, role, [x, y, 134, 126], name);
    Object.assign(actor.props, { filled: false, strokeStyle: 'none', textVerticalAlign: 'bottom', padding: [4, 2] });
    return actor;
  }
  const useCase = role === 'uml-use-case';
  const shape = diagramShape(id, role, [x, y, 218, 84], useCase ? name : '«interface»\n' + name);
  Object.assign(shape.props, { shapeType: useCase ? 'ellipse' : 'rect', fillColor: useCase ? gold : mint, radius: 0 });
  return shape;
}

function uml() {
  return [
    ...umlClass('loan', 'Loan', '− dueDate: Date', '+ renew(): void', 0, 24),
    ...umlClass('entry', 'Loan entry', '− itemId: String', '+ returnItem(): void', 420, 24),
    umlFigure('catalog', 'uml-interface', 'Catalog', 421, 260),
    diagramLink('contains', 'uml-composition', 'loan', 'entry', 'contains'),
    diagramLink('lookup', 'uml-dependency', 'entry', 'catalog', 'lookup', [.5, 1], [.5, 0]),
  ];
}
const graphs = { flow, sequence, swimlanes, c4, uml };
function symbol(item: DiagramItem, role: DiagramRole): TemplateObject[] {
  if (role === 'uml-class') return umlClass('class', 'Class', '− field: Type', '+ operation(): Type', 0, 0);
  if (role === 'uml-actor' || role === 'uml-use-case' || role === 'uml-interface') return [umlFigure('symbol', role, names[role])];
  if (role === 'participant') return participant('participant', names[role], 0);
  if (role === 'condition') return condition('condition', 0, 0);
  if (isDiagramConnector(role)) {
    const endpoint = item.family === 'sequence' ? 'participant' : item.family === 'c4' ? 'container' : 'action';
    return [diagramShape('from', endpoint, [0, 0, 90, 48], 'Source'), diagramShape('to', endpoint, [226, 0, 90, 48], 'Target'), diagramLink('arrow', role, 'from', 'to', names[role])];
  }
  const bounds: Bounds = role === 'lane' ? [0, 0, 620, 150] : role === 'boundary' ? [0, 0, 480, 266] :
    role === 'lifeline' ? [0, 0, 4, 230] : role === 'activation' ? [0, 0, 18, 104] : role === 'decision' ? [0, 0, 180, 128] : [0, 0, 188, 80];
  return [diagramShape('symbol', role, bounds, ['lifeline', 'activation'].includes(role) ? '' : names[role])];
}
export function diagramEnvelope(id: string): TemplateEnvelope | undefined {
  const item = diagramItems.find(candidate => candidate.id === id);
  if (!item) return;
  const objects = item.role ? symbol(item, item.role) : graphs[item.family]();
  // Seed label bounds for read-only previews. The native router refines these
  // bounds as soon as a live editor measures the font and connector path.
  const bounds = new Map(objects.filter(object => object.kind === 'shape').map(object => [object.id, JSON.parse(String(object.props.xywh)) as Bounds]));
  for (const object of objects) {
    if (object.kind !== 'connector' || !object.props.text) continue;
    const ports = ['source', 'target'].map(key => {
      const { id, position } = object.props[key] as { id: string; position: Port };
      const [x, y, w, h] = bounds.get(id)!;
      return [x + w * position[0], y + h * position[1]] as Port;
    });
    const text = object.props.text as { insert: string }[];
    const width = Math.max(28, text[0]!.insert.length * 9 + 6);
    const distance = (object.props.labelOffset as { distance?: number } | undefined)?.distance ?? .5;
    const [start, end] = [ports[0]!, ports[1]!];
    object.props.labelXYWH = [start[0] + (end[0] - start[0]) * distance - width / 2,
      start[1] + (end[1] - start[1]) * distance - 12, width, 24];
  }
  return { version: 1, serializer: 'blocksuite-0.22.4', assets: [], objects };
}
