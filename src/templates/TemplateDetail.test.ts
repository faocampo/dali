import { afterEach, expect, it, vi } from 'vitest';
import { readGalleryTemplate } from './TemplateDetail';
import type { TemplateEnvelope, TemplateObject } from './types';
vi.mock('./preview', () => ({ templatePreview: vi.fn() }));
const item = { id: 'synthetic-template', name: 'Synthetic screen', description: '', revision: 1, kind: 'mine' as const };
const shape: TemplateObject = { id: 'child', kind: 'shape', props: { xywh: '[0,0,40,40]' } };
const frame: TemplateObject = { id: 'screen', kind: 'affine:frame', props: { xywh: '[0,0,100,100]', daliMockupScreen: 1, background: '#ffffff', childElementIds: { child: true } } };
function read(objects: TemplateObject[]) {
  const envelope: TemplateEnvelope = { version: 1, serializer: 'blocksuite-0.22.4', objects, assets: [] };
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ ...item, envelope }))));
  return readGalleryTemplate(item, 'synthetic-account', new AbortController().signal, () => {});
}
afterEach(() => vi.unstubAllGlobals());

it.each([
  ['screen children', [frame]],
  ['group children', [{ id: 'group', kind: 'group', props: { children: { absent: true } } }]],
  ['block parent', [{ id: 'paragraph', kind: 'affine:paragraph', parentId: 'absent', props: { text: [] } }]],
  ['connector endpoint', [{ id: 'link', kind: 'connector', props: { source: { id: 'absent' }, target: { id: 'absent' } } }]],
  ['image companion', [{ id: 'edit', kind: 'djai:image-visual-edit', props: { imageId: 'absent' } }]],
  ['duplicate identities', [shape, shape]],
  ['container cycle', [{ ...frame, props: { ...frame.props, childElementIds: { screen: true } } }]],
] as [string, TemplateObject[]][])('rejects incomplete native %s before preview readiness', async (_name, objects) => {
  await expect(read(objects)).rejects.toThrow('Template content is incomplete');
});

it('retains complete screen content and blank screens without requiring an optional thumbnail', async () => {
  expect((await read([shape, frame])).envelope.objects).toEqual([shape, frame]);
  const blank = { ...frame, props: { ...frame.props, childElementIds: {} } };
  expect((await read([blank])).envelope.objects).toEqual([blank]);
});
