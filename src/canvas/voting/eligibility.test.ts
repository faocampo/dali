import { describe, expect, it } from 'vitest';
import * as Y from 'yjs';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { votingCards } from '../../../server/boards/voting-eligibility';
import { currentVotingCards, selectedVotingCards } from './anchors';

function fixture() {
  const doc = new Y.Doc(), blocks = doc.getMap<Y.Map<unknown>>('blocks');
  const elements = new Y.Map<Y.Map<unknown>>();
  blocks.set('surface', new Y.Map([['sys:flavour', 'affine:surface'], ['prop:elements', new Y.Map([['value', elements]])]]));
  const shape = (id: string, label: string) => {
    const model = new Y.Map<unknown>([['id', id], ['type', 'shape'], ['shapeType', 'rect'], ['xywh', '[0,0,160,120]'], ['text', new Y.Text(label)]]);
    elements.set(id, model); return model;
  };
  shape('shape', 'Synthetic shape'); shape('topic', ''); shape('empty', '');
  elements.set('map', new Y.Map<unknown>([['id', 'map'], ['type', 'mindmap'], ['children', new Y.Map([['topic', { index: 'a0' }]])]]));
  elements.set('group', new Y.Map<unknown>([['id', 'group'], ['type', 'group'], ['children', new Y.Map([['shape', true]])]]));
  const children = new Y.Array<string>();
  blocks.set('note', new Y.Map<unknown>([['sys:id', 'note'], ['sys:flavour', 'affine:note'], ['sys:children', children], ['prop:xywh', '[0,200,260,260]']]));
  children.push(['paragraph']);
  blocks.set('paragraph', new Y.Map<unknown>([['sys:id', 'paragraph'], ['sys:flavour', 'affine:paragraph'], ['sys:children', new Y.Array()], ['prop:text', new Y.Text('Synthetic sticky')]]));
  const gfx = (ids: string[]) => ({ doc: { spaceDoc: doc }, selection: { selectedElements: ids.map(id => ({ id })) } }) as unknown as GfxController;
  return { doc, blocks, elements, shape, gfx };
}

describe('native voting eligibility parity', () => {
  it('keeps exact explicit order and excludes containers, child rich text, empty and reserved objects', () => {
    const f = fixture();
    try {
      f.shape('$dali:reserved','Reserved');
      const selection = selectedVotingCards(f.gfx(['shape','note','topic','shape','group','map','paragraph','empty','$dali:reserved']));
      expect(selection.cards.map(card => card.id)).toEqual(['shape','note','topic']);
      expect(selection.excluded).toBe(5);
      const server = votingCards(f.doc);
      expect(selection.cards).toEqual(['shape','note','topic'].map(id => server.get(id)));
      expect(server.get('note')?.label).toBe('Synthetic sticky');
      expect(server.get('topic')?.label).toBe('Untitled topic');
    } finally { f.doc.destroy(); }
  });
  it('retains frozen identity through erasure and collapse while a clone remains outside the draft', () => {
    const f = fixture();
    try {
      const draft = selectedVotingCards(f.gfx(['shape','topic'])).cards;
      f.elements.get('shape')!.set('text', new Y.Text(''));
      (f.elements.get('map')!.get('children') as Y.Map<unknown>).set('topic',{ index: 'a0', collapsed: true });
      f.shape('clone','Synthetic shape');
      expect(currentVotingCards(f.gfx([]),draft)).toEqual([
        { id: 'shape', kind: 'Shape', label: 'Untitled shape', unavailable: false },
        { id: 'topic', kind: 'Mind-map topic', label: 'Untitled topic', unavailable: false },
      ]);
      expect(votingCards(f.doc).has('shape')).toBe(false);
      f.elements.delete('shape');
      expect(currentVotingCards(f.gfx([]),draft)[0]?.unavailable).toBe(true);
    } finally { f.doc.destroy(); }
  });
  it('rejects invalid membership, malformed geometry and unsupported shape kinds', () => {
    const f = fixture();
    try {
      for (const xywh of ['[0,0,-1,10]','[0,0,1e999,10]','[0,0,null,10]','broken']) {
        f.elements.get('shape')!.set('xywh',xywh); expect(votingCards(f.doc).has('shape')).toBe(false);
      }
      f.elements.get('shape')!.set('xywh','[0,0,10,10]'); f.elements.get('shape')!.set('shapeType','unsupported');
      expect(votingCards(f.doc).has('shape')).toBe(false);
      (f.elements.get('map')!.get('children') as Y.Map<unknown>).set('topic',{ index: 'a0', parent: 'missing' });
      expect(votingCards(f.doc).size).toBe(0);
    } finally { f.doc.destroy(); }
  });
  it('extracts bounded plain rich text and preserves markup as inert text', () => {
    const f = fixture();
    try {
      const text = f.elements.get('shape')!.get('text') as Y.Text;
      text.delete(0,text.length); text.insert(0,'<script>synthetic</script>' + 'a'.repeat(5000),{ bold: true });
      const label = votingCards(f.doc).get('shape')!.label;
      expect(label).toHaveLength(4000); expect(label.startsWith('<script>synthetic</script>')).toBe(true);
    } finally { f.doc.destroy(); }
  });
});
