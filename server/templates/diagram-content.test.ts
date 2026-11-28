import { expect, it } from 'vitest';
import { diagramItems, diagramEnvelope } from '../../src/diagrams/catalog.js';
import { validateTemplateEnvelope } from './repository.js';

it('admits each diagram symbol and example as personal template content', () => {
  for (const item of diagramItems) expect(validateTemplateEnvelope(diagramEnvelope(item.id))).toEqual(diagramEnvelope(item.id));
});
it('rejects invalid roles and membership', () => {
  const source = diagramEnvelope('diagram-swimlanes-example')!;
  const activity = source.objects.find(object => object.id === 'draft')!;
  activity.props.daliDiagramOwner = 'unrelated';
  expect(() => validateTemplateEnvelope(source)).toThrow(/membership/);
  activity.props.daliDiagramRole = 'unsupported';
  expect(() => validateTemplateEnvelope(source)).toThrow(/role/);
});
