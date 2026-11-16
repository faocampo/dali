import { describe, expect, it, vi } from 'vitest';
import * as Y from 'yjs';
import type { Store } from '@blocksuite/affine/store';
import type { AccessScope } from '../runtime';
const access = vi.hoisted(() => ({ scope: null as AccessScope | null, listeners: new Set<() => void>() }));
vi.mock('../runtime', () => ({ getActiveAccessScope: () => access.scope, subscribeAccessScope: (fn: () => void) => { access.listeners.add(fn); return () => access.listeners.delete(fn); } }));
import { installMutationGuard, installReadOnlyInputs, acquirePresentationInhibition, canExportRecoveryScope, canMutateCurrentScope, accessScopeCurrent } from './mutation-guard';
describe('account mutation lifetime', () => {
  it('allows the read-only comment menu shortcut while blocking canvas mutation shortcuts', () => {
    const scope: AccessScope = { accountId: 'synthetic-reader', boardId: 'synthetic-board', generation: 1, role: 'viewer', canWrite: false, phase: 'active' };
    access.scope = scope;
    const host = {} as HTMLElement; const handlers = new Map<string, (event: Event) => void>();
    let path: EventTarget[] = [host];
    class NativeButton extends EventTarget {
      constructor(private comment: boolean) { super(); }
      matches(selector: string) { return this.comment && selector === 'editor-icon-button[data-testid="comment"]'; }
    }
    class KeyEvent extends Event {
      constructor(public key: string, public shiftKey = false, public ctrlKey = false, public metaKey = false) { super('keydown', { cancelable: true }); }
      override composedPath() { return path; }
    }
    vi.stubGlobal('KeyboardEvent', KeyEvent);
    vi.stubGlobal('HTMLElement', NativeButton);
    vi.stubGlobal('document', { addEventListener: (name: string, listener: (event: Event) => void) => handlers.set(name, listener), removeEventListener: (name: string) => handlers.delete(name) });
    const release = installReadOnlyInputs(host, { readonly: true } as Store, scope);
    try {
      for (const [key, shift, control, blocked] of [['F10', true, false, false], ['Delete', false, false, true], ['d', false, true, true], ['v', false, true, true], ['z', false, true, true], ['a', false, false, true]] as const) {
        const event = new KeyEvent(key, shift, control); handlers.get('keydown')!(event); expect(event.defaultPrevented, key).toBe(blocked);
      }
      for (const comment of [true, false]) {
        path = [new NativeButton(comment), host];
        const event = new KeyEvent('Enter'); handlers.get('keydown')!(event);
        expect(event.defaultPrevented).toBe(!comment);
      }
    } finally { release(); vi.unstubAllGlobals(); }
    expect(handlers.size).toBe(0);
  });
  it('presentation tokens inhibit local mutation while remote hydration survives and never restore stale authority', () => {
    const scope: AccessScope = { accountId: 'synthetic-a', boardId: 'synthetic-b', generation: 1, role: 'editor', canWrite: true, phase: 'active' };
    access.scope = scope; const doc = new Y.Doc(), remote = new Y.Doc();
    const map = doc.getMap('elements');
    const store = { spaceDoc: doc, readonly: false, history: { undoManager: {} } } as unknown as Store;
    const dispose = installMutationGuard(store, scope);
    const one = acquirePresentationInhibition(store, scope), two = acquirePresentationInhibition(store, scope);
    store.readonly = false; map.set('local', 'blocked'); expect(map.has('local')).toBe(false);
    access.listeners.forEach(listener => listener());
    expect(store.readonly, 'saved/live scope publications retain active presentation inhibition').toBe(true);
    remote.getMap('elements').set('remote', 'visible'); Y.applyUpdate(doc, Y.encodeStateAsUpdate(remote));
    expect(map.get('remote')).toBe('visible'); one(); expect(store.readonly).toBe(true);
    access.scope = { ...scope, role: 'viewer', canWrite: false }; two(); expect(store.readonly).toBe(true);
    map.set('late', 'blocked'); expect(map.has('late')).toBe(false);
    dispose(); doc.destroy(); remote.destroy();
  });
  it('@04-04-02 storage pause preserves read and export authority separately from mutation', () => {
    const scope: AccessScope = { accountId: 'synthetic-a', boardId: 'synthetic-b', generation: 1, role: 'editor', canWrite: true, phase: 'active' };
    access.scope = { ...scope, canWrite: false, recoveryState: 'storage-paused' };
    expect(accessScopeCurrent(scope)).toBe(true); expect(canExportRecoveryScope(scope)).toBe(true); expect(canMutateCurrentScope(scope)).toBe(false);
    access.scope = { ...scope, recoveryState: 'denied' }; expect(canExportRecoveryScope(scope)).toBe(false);
    access.scope = { ...scope, role: 'viewer' }; expect(canExportRecoveryScope(scope)).toBe(false);
  });
  for (const transition of ['viewer', 'paused', 'account', 'board', 'storage-paused', 'epoch-mismatch', 'corrupt'] as const) it(`@04-04-02 deferred insertion after ${transition} scope loss leaves exact local bytes unchanged`, async () => {
    const scope: AccessScope = { accountId: 'synthetic-a', boardId: 'synthetic-b', generation: 1, role: 'editor', canWrite: true, phase: 'active' };
    access.scope = scope; const doc = new Y.Doc(); const map = doc.getMap('elements'); map.set('canary', 'retained');
    const store = { spaceDoc: doc, readonly: false, history: { undoManager: {} } } as unknown as Store;
    const release = installMutationGuard(store, scope); let resolve!: () => void;
    const decoding = new Promise<void>(done => { resolve = done; }); const pending = decoding.then(() => map.set('late', 'denied'));
    const before = Y.encodeStateAsUpdate(doc); const vector = Y.encodeStateVector(doc);
    access.scope = transition === 'viewer' ? { ...scope, role: 'viewer', canWrite: false } : transition === 'paused' ? { ...scope, phase: 'paused' } : transition === 'account' ? { ...scope, accountId: 'synthetic-other' } : transition === 'board' ? { ...scope, boardId: 'synthetic-other' } : { ...scope, recoveryState: transition };
    access.listeners.forEach(listener => listener()); resolve(); await pending;
    expect(Y.encodeStateAsUpdate(doc)).toEqual(before); expect(Y.encodeStateVector(doc)).toEqual(vector); release(); doc.destroy();
  });
  it('guards newly attached nested types, captured calls and stale identity without changing state vectors', () => {
    const scope: AccessScope = { accountId: 'synthetic-a', boardId: 'synthetic-b', generation: 1, role: 'editor', canWrite: true, phase: 'active' };
    access.scope = scope;
    const doc = new Y.Doc(); const root = doc.getMap('root');
    const store = { spaceDoc: doc, readonly: false, history: { undoManager: { undo: vi.fn(), redo: vi.fn() } }, transact: (fn: () => void) => doc.transact(fn) } as unknown as Store;
    const original = root.set; const release = installMutationGuard(store, scope); const releaseSecond = installMutationGuard(store, scope);
    release(); root.set('allowed', 1); expect(root.get('allowed')).toBe(1);
    const child = new Y.Map(); const text = new Y.Text(); child.set('text', text); root.set('child', child);
    text.insert(0, 'allowed'); const captured = text.insert.bind(text);
    const before = Y.encodeStateAsUpdate(doc); const vector = Y.encodeStateVector(doc);
    access.scope = { ...scope, generation: 2 };
    captured(0, 'denied'); child.set('denied', true); root.clear(); store.transact(() => root.set('bad', true));
    expect(Y.encodeStateAsUpdate(doc)).toEqual(before); expect(Y.encodeStateVector(doc)).toEqual(vector);
    releaseSecond(); expect(root.set).toBe(original); expect(access.listeners.size).toBe(0);
    captured(0, 'still denied'); expect(Y.encodeStateVector(doc)).toEqual(vector);
    doc.destroy();
  });
});
