import { expect, it } from 'vitest';
import * as Y from 'yjs';
import { retainsNativeNoteLease } from './note-focus-lease';

for (const scenario of ['native-host-refocus', 'external-focus', 'selection-ended', 'other-note', 'multiple-notes', 'partial-lease', 'readonly', 'other-object'] as const) it(`note text lease handles ${scenario}`, () => {
  const doc = new Y.Doc();
  doc.getMap('blocks').set('note', new Y.Map<unknown>([
    ['sys:flavour', 'affine:note'], ['sys:children', ['paragraph']], ['prop:xywh', '[0,0,260,260]'],
  ]));
  doc.getMap('blocks').set('paragraph', new Y.Map<unknown>([['sys:flavour', 'affine:paragraph']]));
  const host = {} as HTMLElement;
  const note = { id: 'note', flavour: 'affine:note' };
  const selected = scenario === 'other-note' ? [{ id: 'other-note', flavour: 'affine:note' }]
    : scenario === 'multiple-notes' ? [note, { id: 'other-note', flavour: 'affine:note' }]
    : scenario === 'other-object' ? [{ id: 'note', flavour: 'affine:frame' }] : [note];
  expect(retainsNativeNoteLease({ host, focused: scenario === 'external-focus' ? {} as HTMLElement : host,
    writable: scenario !== 'readonly', editing: scenario !== 'selection-ended', selected, doc,
    allows: id => id === 'note' || (id === 'paragraph' && scenario !== 'partial-lease'),
  })).toBe(scenario === 'native-host-refocus');
  doc.destroy();
});
