import { describe, expect, it } from 'vitest';
import * as Y from 'yjs';
import { changedNativeObjects, nativeReservationTargets } from './change-footprint.js';
import { CollaborationBroker } from './reservations.js';

/** Pinned native surface representation; all identities/content are synthetic. */
function fixture() {
  const doc = new Y.Doc();
  const surface = new Y.Map<unknown>();
  const box = new Y.Map<unknown>();
  const elements = new Y.Map<Y.Map<unknown>>();
  surface.set('sys:flavour', 'affine:surface');
  box.set('type', '$blocksuite:internal:native$');
  box.set('value', elements);
  surface.set('prop:elements', box);
  doc.getMap('blocks').set('surface', surface);
  for (const id of ['root', 'left', 'right', 'leaf']) {
    const shape = new Y.Map<unknown>();
    shape.set('type', 'shape');
    shape.set('xywh', '[0,0,100,40]');
    shape.set('text', new Y.Text(id));
    elements.set(id, shape);
  }
  const map = new Y.Map<unknown>();
  map.set('type', 'mindmap');
  const children = new Y.Map<{ parent?: string; index: string; collapsed?: boolean }>([
    ['root', { index: 'a0' }],
    ['left', { parent: 'root', index: 'a0' }],
    ['right', { parent: 'root', index: 'a1' }],
    ['leaf', { parent: 'left', index: 'a0' }],
  ]);
  map.set('children', children);
  elements.set('map', map);
  const before = new Y.Doc();
  Y.applyUpdate(before, Y.encodeStateAsUpdate(doc));
  return { doc, before, elements, children, close: () => { before.destroy(); doc.destroy(); } };
}

describe('concurrent native mind-map integrity tracer', () => {
  it('@05-08-01 independent branch text reserves only that topic', () => {
    const f = fixture();
    try {
      expect(nativeReservationTargets(f.doc, ['left'])).toEqual(['left']);
      expect(nativeReservationTargets(f.doc, ['right'])).toEqual(['right']);
      (f.elements.get('left')!.get('text') as Y.Text).insert(0, 'Edited ');
      expect(changedNativeObjects(f.before, f.doc)).toEqual(['left']);
    } finally { f.close(); }
  });

  it('@05-08-01 explicit map operation reserves its full layout footprint', () => {
    const f = fixture();
    try {
      expect(nativeReservationTargets(f.doc, ['map'], true)).toEqual(['leaf', 'left', 'map', 'right', 'root']);
    } finally { f.close(); }
  });

  it('@05-08-01 independent topic leases block an overlapping structural operation atomically', () => {
    const f = fixture();
    try {
      const broker = new CollaborationBroker(() => 0);
      const first = broker.connect('board', 'first', 'tab-first');
      const second = broker.connect('board', 'second', 'tab-second');
      expect(broker.acquire(first, nativeReservationTargets(f.doc, ['left'])!)).toBeTruthy();
      expect(broker.acquire(second, nativeReservationTargets(f.doc, ['right'])!)).toBeTruthy();
      expect(broker.acquire(second, nativeReservationTargets(f.doc, ['leaf'], true)!)).toBeNull();
      // A denied atomic acquire must not retain its otherwise available topic.
      expect(broker.acquire(first, ['leaf'])).toBeTruthy();
    } finally { f.close(); }
  });

  it('@05-08-01 reparent includes the full map layout effect', () => {
    const f = fixture();
    try {
      f.children.set('leaf', { parent: 'right', index: 'a0' });
      expect(changedNativeObjects(f.before, f.doc)).toEqual(['leaf', 'left', 'map', 'right', 'root']);
    } finally { f.close(); }
  });

  it.each(['collapse', 'delete-subtree', 'insert-child'] as const)('@05-08-02 %s reserves the native hierarchy and layout footprint', operation => {
    const f = fixture();
    try {
      if (operation === 'collapse') f.children.set('left', { ...f.children.get('left')!, collapsed: true });
      if (operation === 'delete-subtree') { f.children.delete('leaf'); f.elements.delete('leaf'); }
      if (operation === 'insert-child') {
        f.elements.set('added', new Y.Map<unknown>([['type', 'shape'], ['xywh', '[0,0,100,40]'], ['text', new Y.Text('New topic')]]));
        f.children.set('added', { parent: 'left', index: 'a1' });
      }
      expect(changedNativeObjects(f.before, f.doc)).toEqual((operation === 'insert-child' ? ['added', 'leaf', 'left', 'map', 'right', 'root'] : ['leaf', 'left', 'map', 'right', 'root']));
    } finally { f.close(); }
  });

  it('@05-08-02 reparent and ancestor deletion cannot hold overlapping leases', () => {
    const f = fixture();
    try {
      const broker = new CollaborationBroker(() => 0);
      const mover = broker.connect('board', 'mover', 'tab-mover');
      const remover = broker.connect('board', 'remover', 'tab-remover');
      f.children.set('leaf', { parent: 'right', index: 'a0' });
      const move = changedNativeObjects(f.before, f.doc)!;
      const lease = broker.acquire(mover, move)!;
      expect(lease).toBeTruthy();
      const deletion = nativeReservationTargets(f.before, ['left'], true)!;
      expect(broker.acquire(remover, deletion)).toBeNull();
      expect(broker.owns(mover, lease, move)).toBe(true);
      broker.release(mover, lease);
      const deletionLease = broker.acquire(remover, deletion)!;
      expect(deletionLease).toBeTruthy();
      expect(broker.acquire(mover, move)).toBeNull();
    } finally { f.close(); }
  });

  it('@05-08-02 rejects a topic claimed by two different maps', () => {
    const f = fixture();
    try {
      f.elements.set('other-map', new Y.Map<unknown>([['type', 'mindmap'], ['children', new Y.Map([['leaf', { index: 'a0' }]])]]));
      expect(changedNativeObjects(f.before, f.doc)).toBeNull();
    } finally { f.close(); }
  });

  it.each(['cycle', 'orphan', 'second-root', 'duplicate-order'] as const)(
    '@05-08-01 rejects %s hierarchy even when only topic text changes', fault => {
      const f = fixture();
      try {
        if (fault === 'cycle') f.children.set('left', { parent: 'leaf', index: 'a0' });
        if (fault === 'orphan') f.children.set('left', { parent: 'missing', index: 'a0' });
        if (fault === 'second-root') f.children.set('left', { index: 'a0' });
        if (fault === 'duplicate-order') f.children.set('right', { parent: 'root', index: 'a0' });
        // Malformed pre-existing maps also require rejection: a later text-only
        // update must not bypass validation because the map itself is unchanged.
        Y.applyUpdate(f.before, Y.encodeStateAsUpdate(f.doc));
        (f.elements.get('left')!.get('text') as Y.Text).insert(0, 'Edited ');
        expect(changedNativeObjects(f.before, f.doc)).toBeNull();
      } finally { f.close(); }
    }
  );
});
