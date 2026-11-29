import * as Y from 'yjs';
import { describe, it, expect } from 'vitest';
import { changedNativeObjects, nativeReservationTargets } from './change-footprint.js';

function diagram(owner?: string, ordinary = false) {
  const doc = new Y.Doc();
  const elements = new Y.Map<Y.Map<unknown>>();
  const wrapper = new Y.Map<unknown>(); wrapper.set('value',elements);
  const surface = new Y.Map<unknown>(); surface.set('sys:flavour','affine:surface'); surface.set('prop:elements',wrapper);
  doc.getMap('blocks').set('surface',surface);
  for (const [id, role] of [['a','lane'],['b','lane'],['task','activity'],['peer','decision']] as const) {
    const element = new Y.Map<unknown>(); element.set('type','shape'); element.set('xywh','[0,0,100,50]');
    if (id !== 'task' || !ordinary) element.set('daliDiagramRole',role);
    if (id === 'task' && owner) element.set('daliDiagramOwner',owner);
    elements.set(id,element);
  }
  return doc;
}
describe('technical diagram membership authority', () => {
  it('reserves both lanes for a native square transfer and retains its ordinary shape type', () => {
    const before=diagram('a',true), after=diagram('b',true);
    expect(changedNativeObjects(before,after)).toEqual(['a','b','task']);
    expect(nativeReservationTargets(after,['task'],true)).toEqual(['b','task']);
    before.destroy(); after.destroy();
  });
  it('attributes transfers to both lanes as well as their activity', () => {
    const before=diagram('a'), after=diagram('b');
    expect(changedNativeObjects(before,after)).toEqual(['a','b','task']);
    expect(nativeReservationTargets(before,['task'],true)).toEqual(['a','task']);
    before.destroy(); after.destroy();
  });
  it('accepts detached activities and rejects missing or incompatible owners', () => {
    const before=diagram('a'), detached=diagram(), missing=diagram('absent'), wrong=diagram('peer');
    expect(changedNativeObjects(before,detached)).toEqual(['a','task']);
    expect(changedNativeObjects(before,missing)).toBeNull();
    expect(changedNativeObjects(before,wrong)).toBeNull();
    [before,detached,missing,wrong].forEach(doc=>doc.destroy());
  });
  it('derives identical connector history targets regardless of native map order', () => {
    const edges = [['created','a','b'], ['left','a','task'], ['right','peer','b']] as const;
    for (const order of [edges, [...edges].reverse()]) {
      const doc = diagram();
      const surface = doc.getMap<Y.Map<unknown>>('blocks').get('surface')!;
      const elements = (surface.get('prop:elements') as Y.Map<Y.Map<unknown>>).get('value')!;
      for (const [id, source, target] of order) {
        const connector = new Y.Map<unknown>();
        connector.set('type', 'connector');
        connector.set('source', { id: source });
        connector.set('target', { id: target });
        elements.set(id, connector);
      }
      expect(nativeReservationTargets(doc, ['created'])).toEqual(['a','b','created']);
      expect(nativeReservationTargets(doc, ['a'])).toEqual(['a','created','left']);
      doc.destroy();
    }
  });
});
