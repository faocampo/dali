import { commentDigest, type CommentScope, type CommentDraft, type CommentOperation, type CommentReceipt } from './types';
export const COMMENT_STORAGE_ERROR = 'Your draft could not be saved on this device. Keep this page open and try again.';
const scopeKey = (s: CommentScope) => JSON.stringify([s.accountId, s.boardId, s.docId, s.entityId]);
const draftKey = (s: CommentScope, tab: string) => JSON.stringify([s.accountId, s.boardId, s.docId, s.entityId, tab]);
const operationKey = (o: CommentOperation) => draftKey(o.scope, o.tabId) + ':' + o.operationId;
const bounded = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 256;
function validScope(s: CommentScope) { if (![s.accountId, s.boardId, s.docId, s.entityId].every(bounded) || !Number.isSafeInteger(s.generation) || s.generation < 0) throw new Error('Invalid comment scope'); }
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let settled = false; const request = indexedDB.open('dali-comments', 1);
    request.onupgradeneeded = () => { for (const name of ['drafts', 'submissions']) if (!request.result.objectStoreNames.contains(name)) request.result.createObjectStore(name, { keyPath: 'id' }); };
    request.onerror = request.onblocked = () => { settled = true; reject(new Error(COMMENT_STORAGE_ERROR)); };
    request.onsuccess = () => { const db = request.result; db.onversionchange = () => db.close(); if (settled) db.close(); else resolve(db); };
  });
}
async function transaction<T>(stores: string[], mode: IDBTransactionMode, action: (tx: IDBTransaction, result: (value: T) => void) => void): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(stores, mode, { durability: 'strict' }); let result: T;
      tx.oncomplete = () => { if (mode === 'readwrite' && typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') { const channel = new BroadcastChannel('dali-comments-invalidation'); channel.postMessage({ type: 'changed' }); channel.close(); } resolve(result); };
      tx.onabort = tx.onerror = () => reject(tx.error ?? new Error(COMMENT_STORAGE_ERROR));
      try { action(tx, value => { result = value; }); } catch (error) { tx.abort(); reject(error); }
    });
  } finally { db.close(); }
}
export function subscribeCommentInvalidation(listener: () => void) {
  if (typeof BroadcastChannel === 'undefined') return () => {};
  const channel = new BroadcastChannel('dali-comments-invalidation');
  channel.onmessage = event => { if (event.data?.type === 'changed' && Object.keys(event.data).length === 1) listener(); };
  return () => channel.close();
}
let currentTab: string | undefined;
export function commentTabId(): string {
  if (currentTab) return currentTab;
  try { const key = 'dali-comments-tab'; let tab = sessionStorage.getItem(key); if (!tab || (window.opener && (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'navigate')) { tab = crypto.randomUUID(); sessionStorage.setItem(key, tab); } return currentTab = tab; } catch { return currentTab = crypto.randomUUID(); }
}
/** Authorization is checked by the caller before loading; every durable key retains account and entity scope. */
export class CommentStorage {
  async writeDraft(scope: CommentScope, draft: CommentDraft): Promise<void> {
    validScope(scope); if (!bounded(draft.tabId) || typeof draft.text !== 'string' || !Number.isSafeInteger(draft.version) || draft.version < 1) throw new Error('Invalid draft');
    const value = structuredClone(draft);
    return transaction(['drafts'], 'readwrite', (tx, done) => {
      const store = tx.objectStore('drafts'); const id = draftKey(scope, value.tabId); const read = store.get(id);
      read.onsuccess = () => { if (!read.result || read.result.draft.version <= value.version) store.put({ id, scopeKey: scopeKey(scope), draft: value }); done(undefined); };
    });
  }
  async readDraft(scope: CommentScope, tab: string): Promise<CommentDraft | undefined> { return (await this.readDrafts(scope)).find(draft => draft.tabId === tab); }
  async readDrafts(scope: CommentScope): Promise<CommentDraft[]> {
    validScope(scope);
    return transaction(['drafts'], 'readonly', (tx, done) => { const read = tx.objectStore('drafts').getAll(); read.onsuccess = () => done(read.result.filter(row => row.scopeKey === scopeKey(scope)).map(row => row.draft)); });
  }
  async writeSubmission(operation: CommentOperation): Promise<void> {
    const value = structuredClone(operation); validScope(value.scope);
    if (![value.tabId, value.operationId, value.epoch].every(bounded) || value.digest !== await commentDigest(value)) throw new Error('Invalid submission');
    return transaction(['submissions'], 'readwrite', (tx, done) => {
      const store = tx.objectStore('submissions'); const id = operationKey(value); const read = store.get(id);
      read.onsuccess = () => { if (read.result && JSON.stringify(read.result.operation) !== JSON.stringify(value)) { tx.abort(); return; } store.put({ id, scopeKey: scopeKey(value.scope), operation: value }); done(undefined); };
    });
  }
  async readSubmissions(scope: CommentScope): Promise<CommentOperation[]> {
    validScope(scope);
    return transaction(['submissions'], 'readonly', (tx, done) => { const read = tx.objectStore('submissions').getAll(); read.onsuccess = () => done(read.result.filter(row => row.scopeKey === scopeKey(scope)).map(row => row.operation)); });
  }
  async reconcileSubmission(operation: CommentOperation, receipt: CommentReceipt): Promise<void> {
    if (!['acknowledged', 'rejected'].includes(receipt.status)) return;
    if (receipt.result?.operationId !== operation.operationId) throw new Error('Invalid receipt');
    return transaction(['drafts', 'submissions'], 'readwrite', (tx, done) => {
      const submissions = tx.objectStore('submissions'); const read = submissions.get(operationKey(operation));
      read.onsuccess = () => {
        if (!read.result || read.result.operation.digest !== operation.digest) { tx.abort(); return; }
        submissions.delete(operationKey(operation));
        const drafts = tx.objectStore('drafts'); const key = draftKey(operation.scope, operation.draftTabId ?? operation.tabId); const draft = drafts.get(key);
        draft.onsuccess = () => { if (receipt.status === 'acknowledged' && operation.action === 'send' && draft.result?.draft.version === operation.draftVersion && draft.result.draft.text === operation.body) drafts.delete(key); done(undefined); };
      };
    });
  }
}
