import { afterEach, expect, it, vi } from 'vitest';
import { CommentStorage } from './storage';
import { commentDigest, type CommentOperation } from './types';
function storage(initial: any[] = []) {
  const rows = new Map(initial.map(row => [row.id, row]));
  const stores = new Map<string, Map<string, unknown>>([['drafts', rows], ['submissions', new Map()]]);
  let fail = false;
  const db = {
    close() {},
    transaction(_names: string[], _mode: string, options: { durability: string }) {
      expect(options.durability).toBe('strict');
      const draft = new Map([...stores].map(([name, values]) => [name, new Map(values)]));
      let pending = 0; let aborted = false;
      const tx = { oncomplete: null as null | (() => void), onabort: null as null | (() => void), onerror: null as null | (() => void), error: null as Error | null,
        abort() { aborted = true; queueMicrotask(() => tx.onabort?.()); },
        objectStore(name: string) { const values = draft.get(name)!; return {
          put(row: { id: string; data?: unknown }) {
            if (fail || row.data instanceof Blob) { tx.error = new DOMException('Storage unavailable', 'UnknownError'); throw tx.error; }
            values.set(row.id, structuredClone(row)); return request(row.id);
          },
          get(id: string) { return request(values.get(id)); },
          getAll() { return request([...values.values()]); },
          delete(id: string) { values.delete(id); return request(undefined); },
          index(index: string) { return { getAll(query: string | string[]) {
            return request([...values.values()].filter(value => { const row = value as any; const key = index === 'account' ? row.accountId : index === 'board' ? [row.accountId, row.boardId] : [row.accountId, row.boardId, row.epoch]; return JSON.stringify(key) === JSON.stringify(query); }));
          } }; },
        }; },
      };
      function request<T>(result: T) {
        pending++; const req = { result: structuredClone(result), onsuccess: null as null | (() => void) };
        queueMicrotask(() => { if (aborted) return; pending--; try { req.onsuccess?.(); } catch { tx.abort(); } queueMicrotask(() => {
          if (!aborted && !pending) { for (const [name, values] of draft) { const target = stores.get(name)!; target.clear(); for (const [id, value] of values) target.set(id, value); } tx.oncomplete?.(); }
        }); }); return req;
      }
      return tx;
    },
  };
  vi.stubGlobal('indexedDB', {
    databases: async () => [{ name: 'dali-comments' }],
    open() { const request = { result: db, onsuccess: null as null | (() => void) }; queueMicrotask(() => request.onsuccess?.()); return request; },
  });
  return { rows, fail(value: boolean) { fail = value; } };
}
afterEach(() => vi.unstubAllGlobals());
const scope = { accountId: 'synthetic-account', boardId: 'board', docId: 'doc', entityId: 'entity', generation: 1 };
const draft = { text: 'Synthetic café 🧭', version: 1, tabId: 'tab-a' };
async function operation(): Promise<CommentOperation> {
  const value = { scope, tabId: draft.tabId, operationId: 'operation', epoch: 'epoch', action: 'send' as const, body: draft.text, expectedVersion: null, draftVersion: 1 };
  return { ...value, digest: await commentDigest(value) };
}
it('@07-03-01 durable draft survives new storage instance and isolates account board document entity and tab', async () => {
  storage(); const first = new CommentStorage(); await first.writeDraft(scope, draft);
  const reopened = new CommentStorage(); expect(await reopened.readDraft({ ...scope, generation: 2 }, draft.tabId)).toEqual(draft);
  for (const key of ['accountId', 'boardId', 'docId', 'entityId'] as const) expect(await reopened.readDraft({ ...scope, [key]: 'other' }, draft.tabId)).toBeUndefined();
  expect(await reopened.readDraft(scope, 'other-tab')).toBeUndefined();
  await reopened.writeDraft(scope, { ...draft, tabId: 'tab-b', text: 'Other tab' });
  expect(await reopened.readDrafts(scope)).toHaveLength(2);
});
it('@07-03-01 immutable submissions cannot be overwritten and exact acknowledgment preserves newer text', async () => {
  storage(); const store = new CommentStorage(); const op = await operation();
  await store.writeDraft(scope, draft); await store.writeSubmission(op);
  await expect(store.writeSubmission({ ...op, body: 'Changed' })).rejects.toThrow();
  expect(await new CommentStorage().readSubmissions(scope)).toEqual([op]);
  await store.writeDraft(scope, { ...draft, text: 'Newer', version: 2 });
  await store.reconcileSubmission(op, { status: 'acknowledged', result: { acknowledged: true, operationId: op.operationId } });
  expect((await store.readDraft(scope, draft.tabId))?.text).toBe('Newer'); expect(await store.readSubmissions(scope)).toEqual([]);
});
it('@07-03-01 aborted transactions reject without losing the previous durable draft', async () => {
  const db = storage(); const store = new CommentStorage(); await store.writeDraft(scope, draft); db.fail(true);
  await expect(store.writeDraft(scope, { ...draft, text: 'Memory only', version: 2 })).rejects.toThrow();
  db.fail(false); expect(await store.readDraft(scope, draft.tabId)).toEqual(draft);
});
it('@07-03-01 acknowledgment atomically clears only exact draft version and unknown retains immutable identity', async () => {
  storage(); const store = new CommentStorage(); const op = await operation(); await store.writeDraft(scope, draft); await store.writeSubmission(op);
  await store.reconcileSubmission(op, { status: 'unknown' }); expect(await store.readSubmissions(scope)).toEqual([op]);
  await store.reconcileSubmission(op, { status: 'acknowledged', result: { acknowledged: true, operationId: op.operationId } });
  expect(await store.readDraft(scope, draft.tabId)).toBeUndefined(); expect(await store.readSubmissions(scope)).toEqual([]);
});

it('@07-03-01 request success cannot acknowledge durability before transaction completion', async () => {
  let tx: any; let read: any; const close = vi.fn();
  const db = { close, transaction: (_names: string[], _mode: string, options: { durability: string }) => {
    expect(options.durability).toBe('strict');
    tx = { objectStore: () => ({ get: () => { read = { result: undefined }; return read; }, put: vi.fn() }), abort: vi.fn() }; return tx;
  } };
  vi.stubGlobal('indexedDB', { open: () => { const request: any = { result: db }; queueMicrotask(() => request.onsuccess()); return request; } });
  let settled = false; const writing = new CommentStorage().writeDraft(scope, draft).then(() => { settled = true; });
  await vi.waitFor(() => expect(read).toBeDefined()); read.onsuccess(); await Promise.resolve(); expect(settled).toBe(false);
  tx.oncomplete(); await writing; expect(settled).toBe(true); expect(close).toHaveBeenCalledTimes(1);
});
it('@07-03-01 blocked opening rejects and closes any late connection', async () => {
  let request: any; const close = vi.fn();
  vi.stubGlobal('indexedDB', { open: () => { request = { result: { close } }; queueMicrotask(() => request.onblocked()); return request; } });
  await expect(new CommentStorage().readDrafts(scope)).rejects.toThrow('Your draft could not be saved');
  request.onsuccess(); expect(close).toHaveBeenCalledTimes(1); request.result.onversionchange(); expect(close).toHaveBeenCalledTimes(2);
});

it('@07-04-01 acknowledged edit preserves a coincidentally identical reply draft', async () => {
 storage(); const store = new CommentStorage(); const op = { ...await operation(), action: 'edit' as const }; op.digest = await commentDigest(op); await store.writeDraft(scope, draft); await store.writeSubmission(op);
 await store.reconcileSubmission(op, { status: 'acknowledged', result: { acknowledged: true, operationId: op.operationId } }); expect(await store.readDraft(scope, draft.tabId)).toEqual(draft);
});
