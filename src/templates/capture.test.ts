import { expect, it } from 'vitest';
import { captureTemplateSnapshot, type CaptureBlock } from './capture';
import { captureTemplateAssets } from './assets';
import { templatePreview } from './preview';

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

it('recursively captures nested frames, groups, notes and freehand with deterministic deduplication', () => {
  const source = board({ a: shape('a'), brush: { id: 'brush', type: 'brush', xywh: '[60,10,20,20]', points: [[0, 0, 0.5], [20, 20, 1]], color: '#123456', lineWidth: 3 }, group: { id: 'group', type: 'group', xywh: '[0,0,80,40]', children: { a: true, brush: true } }, outside: shape('outside', 900) }, [
    { id: 'outer', flavour: 'affine:frame', props: { xywh: '[-20,-20,200,200]', title: { '$blocksuite:internal:text$': true, delta: [{ insert: 'Outer' }] } }, children: [] },
    { id: 'inner', flavour: 'affine:frame', props: { xywh: '[-10,-10,100,100]' }, children: [] },
    { id: 'note', flavour: 'affine:note', props: { xywh: '[100,50,50,50]', background: '#ffff00' }, children: [{ id: 'paragraph', flavour: 'affine:paragraph', props: { text: { '$blocksuite:internal:text$': true, delta: [{ insert: 'Nested', attributes: { italic: true } }] } }, children: [] }] },
  ]);
  const result = captureTemplateSnapshot(source, ['outer', 'group']);
  expect(result.objects.map(object => object.id).sort()).toEqual(['a', 'brush', 'group', 'inner', 'note', 'outer', 'paragraph']);
  expect(result.objects.find(object => object.id === 'paragraph')).toMatchObject({ parentId: 'note', props: { text: [{ insert: 'Nested', attributes: { italic: true } }] } });
  expect(result.objects.find(object => object.id === 'brush')?.props.points).toEqual([[0, 0, 0.5], [20, 20, 1]]);
});

it.each([
  ['dangling group', { group: { type: 'group', xywh: '[0,0,20,20]', children: { missing: true } } }],
  ['container cycle', { group: { type: 'group', xywh: '[0,0,20,20]', children: { group: true } } }],
  ['nonfinite geometry', { shape: { type: 'shape', xywh: '[0,0,1e999,20]' } }],
  ['cyclic map hierarchy', { a: shape('a'), b: shape('b'), map: { type: 'mindmap', children: { a: { parent: 'b', index: 'a0' }, b: { parent: 'a', index: 'a1' } } } }],
])('blocks %s', (_name, elements) => {
  expect(() => captureTemplateSnapshot(board(elements), [])).toThrow();
});

it('rejects stale selections and genuinely empty content', () => {
  expect(() => captureTemplateSnapshot(board({}), ['gone'])).toThrow('reference');
  expect(() => captureTemplateSnapshot(board({}), [])).toThrow('no canvas content');
});

it('copies original and processed image bytes independently and rejects missing required pixels', async () => {
  const bytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1]);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const key = btoa(String.fromCharCode(...digest)).replaceAll('+', '-').replaceAll('/', '_');
  const capture = captureTemplateSnapshot(board({}, [{ id: 'image', flavour: 'affine:image', props: { xywh: '[10,20,30,40]', sourceId: key }, children: [] }, { id: 'edit', flavour: 'djai:image-visual-edit', props: { imageId: 'image', sourceId: key, processedSourceId: key, cropLeft: 0.25, baseX: 10, baseY: 20, baseWidth: 40, baseHeight: 40 }, children: [] }]), ['image']);
  const assets = await captureTemplateAssets(capture, async () => new Blob([bytes], { type: 'image/png' }), async () => {});
  expect(assets.length).toBe(1);
  expect(assets[0]!.bytes).toEqual(bytes);
  const exposed = assets[0]!.bytes; exposed[0] = 0;
  expect(assets[0]!.bytes[0]).toBe(137);
  expect(capture.objects.find(object => object.kind === 'djai:image-visual-edit')?.props.cropLeft).toBe(0.25);
  await expect(captureTemplateAssets(capture, async () => null)).rejects.toThrow('missing');
});

it('provides a frozen content summary even when thumbnail rendering fails', async () => {
  const capture = captureTemplateSnapshot(board({ a: shape('a') }), []);
  const result = await templatePreview(capture, async () => { throw new Error('Raster unavailable'); });
  expect(result.summary.length).toBeGreaterThan(0);
  expect(result.summary).toContain('1 shape');
  expect(result.status).toBe('unavailable');
  expect(result.envelope).toBe(capture);
});
