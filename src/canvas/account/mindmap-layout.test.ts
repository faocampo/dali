import { describe, expect, it } from 'vitest';
import * as Y from 'yjs';
import type { EditorHost } from '@blocksuite/affine/std';
import { deferMindmapLayout, derivedMindmapLayoutOrigin, hasMindmapLayoutGate, installMindmapLayoutGate } from './mindmap-layout';

describe('document-scoped mind-map layout gate', () => {
  it('keeps local boards synchronous and disposes the live gate', () => {
    const host = {} as EditorHost;
    expect(deferMindmapLayout(host, 'map', ['topic'], () => {})).toBe(false);
    let queued = '';
    const dispose = installMindmapLayoutGate(host, (id, topics) => { queued = [id, ...topics].join(','); return true; });
    expect(deferMindmapLayout(host, 'map', ['topic'], () => {})).toBe(true);
    expect(queued).toBe('map,topic');
    dispose(); expect(hasMindmapLayoutGate(host)).toBe(false);
  });
  it('a disposed old installation cannot remove a newer gate', () => {
    const host = {} as EditorHost;
    const old = installMindmapLayoutGate(host, () => false);
    const current = installMindmapLayoutGate(host, () => true);
    old(); expect(deferMindmapLayout(host, 'map', [], () => {})).toBe(true);
    current(); expect(hasMindmapLayoutGate(host)).toBe(false);
  });
  it('persists derived geometry without adding a personal history step', () => {
    const doc = new Y.Doc(); const map = doc.getMap('topic');
    map.set('text', 'Initial'); map.set('xywh', '[0,0,100,40]');
    const history = new Y.UndoManager(map, { trackedOrigins: new Set([doc.clientID]) });
    let updates = 0; doc.on('update', () => { updates++; });
    doc.transact(() => map.set('text', 'Edited'), doc.clientID);
    history.stopCapturing();
    doc.transact(() => doc.transact(() => map.set('xywh', '[10,20,120,40]'), doc.clientID), derivedMindmapLayoutOrigin);
    expect(updates).toBe(2); expect(history.undoStack).toHaveLength(1);
    history.undo(); expect(map.get('text')).toBe('Initial'); expect(map.get('xywh')).toBe('[10,20,120,40]');
    history.destroy(); doc.destroy();
  });
});
