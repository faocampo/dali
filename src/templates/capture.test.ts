import { expect, it } from 'vitest';
import { captureTemplateSnapshot, type CaptureBlock } from './capture';

const shape = (id: string, x = 0) => ({ id, type: 'shape', xywh: `[${x},0,40,40]`, text: { 'affine:surface:text': true, delta: [{ insert: id, attributes: { bold: true } }] } });
const board = (elements: Record<string, unknown>, blocks: CaptureBlock[] = []): CaptureBlock => ({ id: 'page', flavour: 'affine:page', props: {}, children: [{ id: 'surface', flavour: 'affine:surface', props: { elements }, children: blocks }] });

it('captures stored hidden descendants and preserves rich text when whole board is selected', () => {
  const source = board({ root: shape('root'), child: shape('child', 80), map: { id: 'map', type: 'mindmap', xywh: '[0,0,120,40]', children: { root: { index: 'a0', collapsed: true }, child: { index: 'a1', parent: 'root' } } } });
  const result = captureTemplateSnapshot(source, []);
  expect(result.objects.length).toBe(3);
  expect(result.objects.map(object => object.id).sort()).toEqual(['child', 'map', 'root']);
  expect(result.objects.find(object => object.id === 'child')?.props.text).toEqual([{ insert: 'child', attributes: { bold: true } }]);
});

it('detaches a selected branch and freezes descendants independently of later edits', () => {
  const source = board({ root: shape('root'), child: shape('child'), leaf: shape('leaf'), map: { id: 'map', type: 'mindmap', xywh: '[0,0,40,40]', children: { root: { index: 'a0' }, child: { parent: 'root', index: 'a1', collapsed: true }, leaf: { parent: 'child', index: 'a2' } } } });
  const result = captureTemplateSnapshot(source, ['child']);
  expect(result.objects.length).toBe(3);
  source.children[0]!.props.elements = {};
  expect(result.objects.map(object => object.id).sort()).toEqual(['child', 'leaf', 'map']);
  expect(result.objects.find(object => object.id === 'map')?.props.children).toEqual({ child: { index: 'a1', collapsed: true }, leaf: { parent: 'child', index: 'a2' } });
  expect(Object.isFrozen(result.objects[0]?.props)).toBe(true);
});
