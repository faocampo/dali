import { describe, expect, it } from 'vitest';
import { isChart } from '../gantt/model';
import { BUILTIN_TEMPLATES, builtinEnvelope, templateContentDigest } from '../templates/catalog';

const frameworks = ['roadmap', 'opportunity-tree', 'business-model-canvas', 'double-diamond', 'sprint-planning', 'retrospective-4ls'];
const originals = ['blank', 'brainstorm', 'mood-board', 'storyboard', 'customer-roles', 'pmf', 'assumptions', 'design-sprint', 'roadmap'];

describe('built-in workshop catalog', () => {
  it('keeps legacy identities and surfaces the six requested frameworks first', () => {
    const ids = BUILTIN_TEMPLATES.map(item => item.id);
    expect(ids).toEqual(expect.arrayContaining(originals));
    expect(ids.filter(id => id !== 'blank').slice(0, 6)).toEqual(frameworks);
    expect(new Set(ids).size).toBe(ids.length);
    expect(builtinEnvelope('blank')).toBeUndefined();
    expect(builtinEnvelope('unknown')).toBeUndefined();
  });

  it.each(BUILTIN_TEMPLATES.filter(item => item.id !== 'blank'))('assembles a fresh editable $name with stable content', async ({ id }) => {
    const first = builtinEnvelope(id)!;
    const second = builtinEnvelope(id)!;
    if (id === 'gantt') {
      expect(first.objects).toHaveLength(1);
      expect(first.objects[0]?.kind).toBe('shape');
      const chart = first.objects[0]?.props.daliGantt;
      if (!isChart(chart)) throw new Error('Expected an editable chart');
      expect(chart.tasks.map(task => task.name)).toEqual(['Customer interviews','Prototype','Pilot sessions','Launch']);
      expect(new Set(chart.tasks.map(task => task.color)).size).toBe(4);
    } else {
      expect(first.objects.length).toBeGreaterThan(8);
      expect(first.objects.filter(o => !!o.props.text).length).toBeGreaterThan(4);
    }
    expect(new Set(first.objects.map(o => o.id)).size).toBe(first.objects.length);
    expect(await templateContentDigest(first)).toBe(await templateContentDigest(second));
    first.objects[0]!.props.text = [];
    expect(first.objects[0]!.props).not.toEqual(second.objects[0]!.props);
  });

  it('keeps independent roadmap cards, connected discovery branches and five sprint frames', () => {
    const roadmap = builtinEnvelope('roadmap')!.objects;
    for (const prefix of ['horizon-', 'goal-', 'feature-', 'release-', 'status-dot-']) {
      expect(roadmap.filter(o => o.id.startsWith(prefix) && o.kind === 'shape')).toHaveLength(3);
    }
    expect(roadmap.filter(o => o.kind === 'connector')).toHaveLength(2);
    expect(builtinEnvelope('opportunity-tree')!.objects.filter(o => o.kind === 'connector')).toHaveLength(8);
    const frames = builtinEnvelope('design-sprint')!.objects.filter(o => o.kind === 'affine:frame');
    expect(frames).toHaveLength(5);
    for (const frame of frames) expect(Object.keys(frame.props.childElementIds!)).toHaveLength(3);
  });

  it('retains nine business blocks and visible attribution beneath the adapted canvas', () => {
    const blocks = builtinEnvelope('business-model-canvas')!.objects;
    expect(blocks.filter(o => o.kind === 'shape')).toHaveLength(9);
    const credit = blocks.find(o => o.id === 'credit')!;
    const y = JSON.parse(String(credit.props.xywh))[1];
    for (const block of blocks.filter(o => o.kind === 'shape')) {
      const [, top, , height] = JSON.parse(String(block.props.xywh));
      expect(y).toBeGreaterThan(top + height);
    }
    expect(JSON.stringify(credit.props.text)).toContain('Strategyzer.com');
    expect(JSON.stringify(credit.props.text)).toContain('https://creativecommons.org/licenses/by-sa/3.0/');
  });
});
