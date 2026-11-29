import { describe, expect, it } from 'vitest';
import { diagramEnvelope, diagramFamilies, diagramItems } from './catalog';
import { diagramMetadata, isDiagramConnector, validDiagramOwner } from './metadata';
import { builtinEnvelope } from '../templates/catalog';

describe('editable native diagram definitions', () => {
  it('exposes one complete example per family and independently materializable symbols', () => {
    expect(diagramFamilies.map(family => family.name)).toEqual(['Product flow', 'Sequence', 'Swimlanes', 'C4', 'UML']);
    for (const family of diagramFamilies) expect(diagramItems.filter(item => item.family === family.id && item.kind === 'example')).toHaveLength(1);
    expect(new Set(diagramItems.map(item => item.id)).size).toBe(diagramItems.length);
  });
  it.each(diagramItems.map(item => [item.id] as const))('builds a fresh graph with valid local references for %s', id => {
    const envelope = diagramEnvelope(id)!;
    expect(builtinEnvelope(id)).toEqual(envelope);
    expect(diagramEnvelope(id)!.objects[0]).not.toBe(envelope.objects[0]);
    const seen = new Map<string, unknown>();
    for (const object of envelope.objects) {
      const role = diagramMetadata(object.props.daliDiagramRole, object.props.daliDiagramOwner)!;
      expect(role).toBeDefined();
      expect(isDiagramConnector(role.role)).toBe(object.kind === 'connector');
      if (role.ownerId) expect(validDiagramOwner(role.role, seen.get(role.ownerId))).toBe(true);
      if (object.kind === 'connector') {
        for (const key of ['source', 'target']) expect(seen.has((object.props[key] as { id: string }).id)).toBe(true);
        if (object.props.text) expect(object.props.labelXYWH).toHaveLength(4);
      }
      seen.set(object.id, role.role);
    }
  });
  it('differentiates polygon variants, solid calls and dashed returns, and both condition branches', () => {
    expect(['trapezoid', 'oval', 'pentagon', 'rounded-rectangle'].map(role => diagramEnvelope('diagram-flow-' + role)!.objects[0]!.props.shapeType))
      .toEqual(['dali:trapezoid', 'ellipse', 'dali:pentagon', 'rect']);
    const rows = diagramEnvelope('diagram-sequence-example')!.objects;
    expect(rows.filter(row => row.kind === 'connector').map(row => [row.props.strokeStyle, row.props.text])).toEqual([
      ['solid', [{ insert: 'Submit request' }]], ['dash', [{ insert: 'Result' }]],
    ]);
    expect(rows.filter(row => row.props.daliDiagramRole === 'section').map(row => row.props.text)).toEqual([[{ insert: 'if' }], [{ insert: 'else' }]]);
  });
  it('builds editable class compartments and distinct UML relationship markers', () => {
    const definition = diagramEnvelope('diagram-uml-example')!;
    const children = definition.objects.filter(item => item.props.daliDiagramOwner === 'loan');
    expect(children.map(item => [item.props.daliDiagramRole, item.props.text])).toEqual([
      ['uml-attributes', [{ insert: '− dueDate: Date' }]], ['uml-operations', [{ insert: '+ renew(): void' }]],
    ]);
    for (const [role, stroke, first, last] of [
      ['uml-association', 'solid', 'None', 'None'],
      ['uml-dependency', 'dash', 'None', 'Arrow'],
      ['uml-composition', 'solid', 'Diamond', 'None'],
    ] as const) {
      const line = diagramEnvelope('diagram-uml-' + role)!.objects.find(item => item.kind === 'connector')!.props;
      expect([line.strokeStyle, line.frontEndpointStyle ?? 'None', line.rearEndpointStyle]).toEqual([stroke, first, last]);
    }
  });
});
