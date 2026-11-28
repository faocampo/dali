import { expect, it, vi } from 'vitest';
import type { EditorHost } from '@blocksuite/affine/std';
import { createCopiedDiagramElement, diagramCopyClosure, prepareDiagramCopy } from './clipboard';

vi.mock('@blocksuite/affine/std/gfx', () => ({ GfxControllerIdentifier: Symbol('gfx') }));

function board() {
  const members = [
    { id: 'lane', type: 'shape', daliDiagramRole: 'lane' },
    { id: 'activity', type: 'shape', daliDiagramRole: 'activity', daliDiagramOwner: 'lane' },
    { id: 'other', type: 'shape', daliDiagramRole: 'activity' },
    { id: 'handoff', type: 'connector', daliDiagramRole: 'crossing-arrow', source: { id: 'activity' }, target: { id: 'other' } },
  ];
  const surface = { updateElement: vi.fn(), elementModels: members.map(row => ({ ...row, isLocked: () => false,
    yMap: { get: (key: string) => Reflect.get(row, key) }, serialize: () => ({ ...row }) })) };
  return { members, surface, host: { std: { get: () => ({ surface }) } } as unknown as EditorHost };
}
it('copies selected lanes with members and internal arrows, leaving the original graph intact', () => {
  const { members, host } = board();
  expect(diagramCopyClosure(host, [members[0]!]).map(row => row.id)).toEqual(['lane', 'activity']);
  const rows = prepareDiagramCopy(diagramCopyClosure(host, [members[0]!, members[2]!]));
  expect(rows.map(row => row.id)).toEqual(['lane', 'other', 'activity', 'handoff']);
  for (const row of rows) createCopiedDiagramElement(host, row, () => 'new-' + row.id);
  expect(rows.find(row => row.id === 'activity')?.daliDiagramOwner).toBe('new-lane');
  expect(members[1]!.daliDiagramOwner).toBe('lane');
});
it('resolves a child copied before its owner and detaches a child pasted alone', () => {
  const { members, surface, host } = board();
  const rows = prepareDiagramCopy([members[1]!, members[0]!]);
  for (const row of rows) createCopiedDiagramElement(host, row, () => 'new-' + row.id);
  expect(surface.updateElement).toHaveBeenCalledWith('new-activity', { daliDiagramOwner: 'new-lane' });
  const [alone] = prepareDiagramCopy([members[1]!]);
  createCopiedDiagramElement(host, alone!, () => 'standalone');
  expect(alone).not.toHaveProperty('daliDiagramOwner');
});
