import { expect, it } from 'vitest';
import { builtinEnvelope, templateContentDigest } from '../../src/templates/catalog.js';
import { isChart } from '../../src/gantt/model.js';
import { validateTemplateEnvelope } from './repository.js';

it('has deterministic independent starters with ordered tasks and inclusive civil dates', async () => {
  const first = builtinEnvelope('gantt')!, second = builtinEnvelope('gantt')!;
  expect(await templateContentDigest(first)).toEqual(await templateContentDigest(second));
  expect(validateTemplateEnvelope(first).objects).toEqual(first.objects);
  const data = first.objects[0]!.props.daliGantt;
  if (!isChart(data)) throw new Error('Missing chart');
  expect(data.tasks.map(t => t.id)).toEqual(['research','design','trial','release']);
  expect(data.tasks.at(-1)?.start).toEqual(data.tasks.at(-1)?.end);
  data.tasks[0]!.name = 'Edited';
  expect(first).not.toEqual(second);
  expect(second).toEqual(builtinEnvelope('gantt'));
});
it('rejects malformed private captures before insertion', () => {
  const source = builtinEnvelope('gantt')!;
  const props = source.objects[0]!.props;
  const chart = props.daliGantt;
  if (!isChart(chart)) throw new Error('Missing chart');
  for (const value of [null, {...chart, version:2}, {...chart, users:[]},
    {...chart, tasks:[chart.tasks[0],chart.tasks[0]]}, {...chart,tasks:[{...chart.tasks[0],start:'2026-06-31'}]}]) {
    props.daliGantt = value;
    expect(() => validateTemplateEnvelope(source)).toThrow();
  }
});
