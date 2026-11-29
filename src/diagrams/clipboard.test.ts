import { expect, it, vi } from 'vitest';
import type { EditorHost } from '@blocksuite/affine/std';
import { copyLaneDestinations, createCopiedDiagramElement, diagramCopyClosure, prepareDiagramCopy } from './clipboard';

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
it('detaches a standalone native shape and rebinds a native shape included with its lane', () => {
  const { host, members } = board();
  const ordinary = { id: 'square', type: 'shape', daliDiagramOwner: 'lane' };
  const [detached] = prepareDiagramCopy([ordinary]);
  expect(detached).not.toHaveProperty('daliDiagramOwner');
  const copied = prepareDiagramCopy([members[0]!,ordinary]);
  for (const row of copied) createCopiedDiagramElement(host,row,() => 'new-' + row.id);
  expect(copied[1]?.daliDiagramOwner).toBe('new-lane');
  expect(ordinary.daliDiagramOwner).toBe('lane');
});
it('assigns translated roots to separate lanes while preserving copied lane, group and map children', () => {
  const shape = (id:string,y:number,props = {}) => ({id,type:'shape',xywh:JSON.stringify([0,y,20,20]),...props});
  const a = {id:'north',x:100,y:200,w:100,h:50}, b = {...a,id:'south',y:250};
  const records = [shape('first',0),shape('second',60,{daliDiagramOwner:'outside'}),
    shape('copied',0,{daliDiagramRole:'lane'}),shape('member',0,{daliDiagramOwner:'copied'}),
    shape('topic',0),{id:'map',type:'mindmap',xywh:'[0,0,20,20]',children:{topic:{}}},
    shape('child',0),{id:'group',type:'group',xywh:'[0,0,20,20]',children:{child:true}}];
  expect([...copyLaneDestinations([a,b],records,[150,250])]).toEqual([['first','north'],['second','south']]);
});
