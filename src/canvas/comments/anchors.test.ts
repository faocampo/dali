import { expect, it, vi } from 'vitest';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { listVisibleCommentAnchors, resolveCommentAnchor } from './anchors';
vi.mock('@blocksuite/affine/std/gfx', () => ({ isPrimitiveModel: (model: { type?: string }) => !!model.type }));
const scope = { accountId: 'synthetic', boardId: 'board', docId: 'doc', generation: 1 };
const bound = { x: 10, y: 10, w: 120, h: 80, toXYWH: () => [10, 10, 120, 80] };
function fixture(models: Record<string, unknown>) {
 return { getElementById: (id: string) => models[id], viewport: { width: 800, height: 600, toViewCoord: (x: number, y: number) => [x, y] } } as unknown as GfxController;
}
for (const kind of ['shape', 'text', 'brush', 'connector', 'group', 'mindmap', 'affine:image', 'affine:edgeless-text', 'affine:note', 'affine:frame', 'affine:embed-linked-doc', 'affine:embed-synced-doc']) {
 it(`@07-06-01 exact selectable ${kind} identity and full readable label`, () => {
  const title = 'Synthetic readable title '.repeat(10);
  const model = { id: 'native', ...(kind.startsWith('affine:') ? { flavour: kind, props: { title: { toString: () => title } } } : { type: kind, title }), elementBound: bound };
  const anchor = resolveCommentAnchor(fixture({ native: model }), scope, 'native');
  expect(anchor?.scope).toEqual({ ...scope, entityId: 'native' }); expect(anchor?.label).toContain(title); expect(anchor?.bound).toEqual({ x: 10, y: 10, w: 120, h: 80 });
 });
}
it('@07-06-01 rejects infrastructure internal text forged and invalid geometry', () => {
 for (const flavour of ['affine:page', 'affine:surface', 'affine:paragraph', 'djai:image-visual-edit']) expect(resolveCommentAnchor(fixture({ internal: { id: 'internal', flavour, elementBound: bound } }), scope, 'internal')).toBeNull();
 expect(resolveCommentAnchor(fixture({}), scope, 'forged')).toBeNull();
 expect(resolveCommentAnchor(fixture({ bad: { id: 'bad', type: 'shape', elementBound: { ...bound, x: NaN } } }), scope, 'bad')).toBeNull();
});
it('@07-06-01 removal undo group membership and collapse preserve identities without transferring anchors', () => {
 const models: Record<string, unknown> = {};
 const root = { id: 'root', type: 'shape', elementBound: bound }; const leaf = { id: 'leaf', type: 'shape', elementBound: bound };
 const children = new Map([['root', { index: 'a0', collapsed: true }], ['leaf', { index: 'a0', parent: 'root' }]]);
 const map = { id: 'map', type: 'mindmap', children, elementBound: bound, surface: { getElementById: (id: string) => models[id] } };
 Object.assign(root, { group: map }); Object.assign(leaf, { group: map }); Object.assign(models, { root, leaf, map }); const gfx = fixture(models);
 expect(listVisibleCommentAnchors(gfx, scope, ['root', 'leaf', 'map']).map(a => a.scope.entityId)).toEqual(['root', 'map']);
 children.set('root', { index: 'a0', collapsed: false }); expect(resolveCommentAnchor(gfx, scope, 'leaf')?.visible).toBe(true);
 delete models.leaf; expect(resolveCommentAnchor(gfx, scope, 'leaf')).toBeNull(); models.leaf = leaf;
 expect(resolveCommentAnchor(gfx, scope, 'leaf')?.scope.entityId).toBe('leaf');
 Object.assign(leaf, { group: { id: 'group', type: 'group', elementBound: bound } }); expect(resolveCommentAnchor(gfx, scope, 'leaf')?.scope.entityId).toBe('leaf');
});
it('@07-06-01 only visible on-screen unique anchors become markers', () => {
 const gfx = fixture({ a: { id: 'a', type: 'shape', elementBound: bound }, off: { id: 'off', type: 'shape', elementBound: { ...bound, x: 900 } }, hidden: { id: 'hidden', type: 'shape', hidden: true, elementBound: bound } });
 expect(listVisibleCommentAnchors(gfx, scope, ['a', 'a', 'off', 'hidden']).map(a => a.scope.entityId)).toEqual(['a']);
});
