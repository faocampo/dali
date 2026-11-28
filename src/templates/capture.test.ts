import { diagramEnvelope } from '../diagrams/catalog';
import { expect, it, vi } from 'vitest';
import { captureTemplateContent, captureTemplateSnapshot, type CaptureBlock } from './capture';
import type { EditorHost } from '@blocksuite/affine/std';
import { captureTemplateAssets } from './assets';
import { templatePreview } from './preview';
vi.mock('../canvas/image-input', () => ({ IMAGE_LIMITS: { bytes: 16 * 1024 * 1024 }, validateImage: vi.fn(async () => {}) }));
const authority = vi.hoisted(() => ({ scope: { accountId: 'synthetic-account', boardId: 'synthetic-board', generation: 1, canWrite: true, phase: 'active' }, runtime: {} as Record<string, unknown> }));
vi.mock('../canvas/runtime', () => ({ getActiveAccessScope: () => authority.scope, getRecoveryRuntime: () => ({ runtime: authority.runtime }) }));

const shape = (id: string, x = 0) => ({ id, type: 'shape', xywh: `[${x},0,40,40]`, text: { 'affine:surface:text': true, delta: [{ insert: id, attributes: { bold: true } }] } });
const board = (elements: Record<string, unknown>, blocks: CaptureBlock[] = []): CaptureBlock => ({ id: 'page', flavour: 'affine:page', props: {}, children: [{ id: 'surface', flavour: 'affine:surface', props: { elements }, children: blocks }] });

it('captures exact marked screen membership without adopting overlapping reference content', () => {
  const source = board({ child: shape('child'), reference: shape('reference', 50), outsideChild: shape('outsideChild', 200), group: { type: 'group', xywh: '[200,0,40,40]', children: { outsideChild: true } } }, [{
    id: 'screen', flavour: 'affine:frame', children: [],
    props: { xywh: '[-10,-10,150,100]', daliMockupScreen: 1, background: '#ede9fe', childElementIds: { child: true, group: true } },
  }]);
  const result = captureTemplateSnapshot(source, ['screen']);
  expect(result.objects.map(object => object.id).sort()).toEqual(['child', 'group', 'outsideChild', 'screen']);
  expect(result.objects.find(object => object.id === 'screen')?.props).toMatchObject({ daliMockupScreen: 1, background: '#ede9fe', childElementIds: { child: true, group: true } });
  expect(result.objects.find(object => object.id === 'child')?.props.text).toEqual([{ insert: 'child', attributes: { bold: true } }]);
});

it.each([1, undefined, null, 2, '1', true])('retains only the supported screen marker during capture: %s', marker => {
  const source = board({ content: shape('content') }, [{
    id: 'screen', flavour: 'affine:frame', children: [],
    props: { xywh: '[-10,-10,100,100]', title: 'Renamed screen', background: '#ffffff', childElementIds: { content: true }, daliMockupScreen: marker },
  }]);
  const captured = captureTemplateSnapshot(source, ['screen']);
  const frame = captured.objects.find(object => object.id === 'screen')!;
  expect(frame.props).toMatchObject({ title: 'Renamed screen', background: '#ffffff', childElementIds: { content: true } });
  expect(Object.hasOwn(frame.props, 'daliMockupScreen')).toBe(marker === 1);
  if (marker === 1) expect(frame.props.daliMockupScreen).toBe(1);
});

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
  const assets = await captureTemplateAssets(capture, async () => new Blob([bytes], { type: 'image/png' }));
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

it('discloses omitted outside connections and unsupported kinds while removing private overlays and metadata', async () => {
  const a = { ...shape('a'), comments: 'private-comment', participants: ['private-member'], 'meta:createdBy': 'private-member' };
  const source = board({ a, b: shape('b', 300), connection: { type: 'connector', source: { id: 'a' }, target: { id: 'b' } }, future: { type: 'future-widget', xywh: '[0,0,10,10]', text: 'private-unsupported' } }, [
    ...['comment', 'draft', 'timer', 'voting', 'participant', 'access'].map(kind => ({ id: kind, flavour: `djai:${kind}`, props: { text: `private-${kind}` }, children: [] })),
  ]);
  const capture = captureTemplateSnapshot(source, ['a', 'future', 'comment', 'draft', 'timer', 'voting', 'participant', 'access']);
  expect(capture.objects.map(object => object.id)).toEqual(['a']);
  expect(capture.findings).toEqual(expect.arrayContaining([expect.objectContaining({ kind: 'connector', count: 1, reason: 'external-connection' }), expect.objectContaining({ kind: 'future-widget', count: 1, reason: 'unsupported' })]));
  expect(capture.requiresAcknowledgement).toBe(true);
  let previewInput = '';
  const preview = await templatePreview(capture, async value => { previewInput = JSON.stringify(value); return new Blob(['synthetic thumbnail'], { type: 'image/png' }); });
  expect(preview.status).toBe('ready');
  expect(previewInput).not.toContain('private-');
  expect(preview.summary).toBe('1 shape');
  expect(preview.exclusions).toContain('Comments, drafts');
});

it('blocks unsupported-only content, future serializers, excessive counts, depth and bytes', () => {
  expect(() => captureTemplateSnapshot(board({ item: { type: 'future-widget' } }), [])).toThrow('no supported');
  expect(() => captureTemplateSnapshot(board({}, [{ id: 'note', flavour: 'affine:note', version: 2, props: { xywh: '[0,0,40,40]' }, children: [] }]), [])).toThrow('version');
  expect(() => captureTemplateSnapshot(board(Object.fromEntries(Array.from({ length: 10001 }, (_, i) => [String(i), shape(String(i))]))), [])).toThrow('limit');
  const nested = board({ a: shape('a') }); let cursor = nested;
  for (let i = 0; i < 129; i++) { const next = { id: `p${i}`, flavour: 'affine:paragraph', props: {}, children: [] }; cursor.children.push(next); cursor = next; }
  expect(() => captureTemplateSnapshot(nested, [])).toThrow('limit');
  expect(() => captureTemplateSnapshot(board({ a: { ...shape('a'), text: 'x'.repeat(8 * 1024 * 1024) } }), [])).toThrow('byte limit');
});

it('rejects altered bytes, foreign MIME and inconsistent image companions', async () => {
  const key = 'A'.repeat(43) + '=';
  const capture = captureTemplateSnapshot(board({}, [{ id: 'image', flavour: 'affine:image', props: { xywh: '[0,0,20,20]', sourceId: key }, children: [] }]), []);
  await expect(captureTemplateAssets(capture, async () => new Blob(['bad'], { type: 'image/png' }))).rejects.toThrow('integrity');
  await expect(captureTemplateAssets(capture, async () => new Blob(['bad'], { type: 'text/html' }))).rejects.toThrow('type');
  const inconsistent = { ...capture, objects: [...capture.objects, { id: 'edit', kind: 'djai:image-visual-edit' as const, props: { imageId: 'image', sourceId: key, processedSourceId: 'B'.repeat(43) + '=' } }] };
  await expect(captureTemplateAssets(inconsistent, async () => null)).rejects.toThrow('inconsistent');
});

it.each([false, true])('freezes before async pixel reads and rechecks source access (revoke=%s)', async revoke => {
  const bytes = new Uint8Array([137, 80, 78, 71]);
  const key = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)))).replaceAll('+', '-').replaceAll('/', '_');
  const root = board({ a: shape('a') }, [{ id: 'image', flavour: 'affine:image', props: { xywh: '[10,20,30,40]', sourceId: key }, children: [] }]);
  let release!: (value: Blob) => void;
  const blob = new Promise<Blob>(resolve => { release = resolve; });
  const read = vi.fn(() => blob);
  const store = { readonly: false, getTransformer: () => ({ docToSnapshot: () => ({ blocks: root }), [Symbol.dispose]: () => {} }), blobSync: { get: read } };
  const host = { isConnected: true, store } as unknown as EditorHost;
  authority.scope.canWrite = true;
  authority.runtime = { store, scope: { ...authority.scope }, workspace: { live: { connected: true, canEdit: true } } };
  const result = captureTemplateContent(host, []);
  root.children[0]!.props.elements = { a: { ...shape('a'), text: 'Changed after freeze' } };
  await vi.waitFor(() => expect(read).toHaveBeenCalledOnce());
  authority.scope.canWrite = !revoke;
  release(new Blob([bytes], { type: 'image/png' }));
  if (revoke) await expect(result).rejects.toThrow('access changed');
  else {
    const capture = await result;
    expect(capture.objects.find(object => object.id === 'a')!.props.text).toEqual([{ insert: 'a', attributes: { bold: true } }]);
    expect(capture.imageManifest).toEqual([{ key, mime: 'image/png', bytes: 4 }]);
  }
  authority.scope.canWrite = true;
});

it('blocks missing pixels before attempting an optional thumbnail', async () => {
  const capture = captureTemplateSnapshot(board({}, [{ id: 'image', flavour: 'affine:image', props: { xywh: '[0,0,40,40]', sourceId: 'A'.repeat(43) + '=' }, children: [] }]), []);
  const render = vi.fn(async () => new Blob(['thumbnail'], { type: 'image/png' }));
  await expect(templatePreview(capture, render)).rejects.toThrow('missing');
  expect(render).not.toHaveBeenCalled();
});

it('preserves owned children during selected capture, and detaches activities captured alone', () => {
  const source = diagramEnvelope('diagram-swimlanes-example')!;
  const elements = Object.fromEntries(source.objects.map(object => [object.id, { ...object.props, type: object.kind }]));
  const root: CaptureBlock = { id: 'surface', flavour: 'affine:surface', props: { elements }, children: [] };
  const capture = captureTemplateSnapshot(root, ['design']);
  expect(capture.objects.map(object => object.id)).toEqual(['design', 'draft']);
  expect(capture.objects[1]!.props.daliDiagramOwner).toBe('design');
  expect(captureTemplateSnapshot(root, ['draft']).objects[0]!.props).not.toHaveProperty('daliDiagramOwner');
});
