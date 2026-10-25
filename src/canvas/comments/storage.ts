import { commentDigest, type CommentScope, type CommentDraft, type CommentOperation, type CommentReceipt, type CommentRecoveryEnvelope } from './types';
export type RecoveredCommentPacket = { accountId: string; boardId: string; docId: string; operationId: string; provenance: 'local' | 'source' | 'unverified'; envelope: CommentRecoveryEnvelope; restored?: boolean; reconciled?: string[] };
const localCaptures = new Set<string>();
/** Exact locally captured bytes establish origin; imported account labels alone do not. */
export function rememberCommentCapture(envelope: CommentRecoveryEnvelope) {
  const value = JSON.stringify(envelope); if (new TextEncoder().encode(value).byteLength > 8 * 1024 * 1024) return;
  localCaptures.add(value); if (localCaptures.size > 32) localCaptures.delete(localCaptures.values().next().value!);
  try { const key = 'dali-comment-captures:' + envelope.source.accountId; const old: unknown = JSON.parse(localStorage.getItem(key) ?? '[]'); const rows = [...(Array.isArray(old) ? old.filter(row => typeof row === 'string' && row !== value) : []), value].slice(-32); let encoded = JSON.stringify(rows); while (rows.length > 1 && new TextEncoder().encode(encoded).byteLength > 8 * 1024 * 1024) { rows.shift(); encoded = JSON.stringify(rows); } if (new TextEncoder().encode(encoded).byteLength <= 8 * 1024 * 1024) localStorage.setItem(key, encoded); } catch { /* Memory evidence remains valid for this open page only. */ }
}
export function knownCommentCapture(envelope: CommentRecoveryEnvelope) {
  const value = JSON.stringify(envelope); if (localCaptures.has(value)) return true;
  try { const rows = JSON.parse(localStorage.getItem('dali-comment-captures:' + envelope.source.accountId) ?? '[]'); return Array.isArray(rows) && rows.includes(value); } catch { return false; }
}
const recoveryKey = (accountId: string, boardId: string, operationId: string) => 'recovery:' + JSON.stringify([accountId, boardId, operationId]);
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
  async retainRecovery(packet: RecoveredCommentPacket): Promise<void> {
    if (![packet.accountId, packet.boardId, packet.docId, packet.operationId].every(bounded) || !['local', 'source', 'unverified'].includes(packet.provenance) || new TextEncoder().encode(JSON.stringify(packet.envelope)).byteLength > 8 * 1024 * 1024 || (packet.provenance !== 'unverified' && packet.envelope.source.accountId !== packet.accountId)) throw new Error('Invalid private recovery origin');
    for (const operation of packet.envelope.privateSubmissions) if (operation.scope.accountId !== packet.envelope.source.accountId || operation.digest !== await commentDigest(operation)) throw new Error('Invalid source submission');
    const value = structuredClone(packet); const id = recoveryKey(value.accountId, value.boardId, value.operationId);
    await transaction(['drafts'], 'readwrite', (tx, done) => { const store = tx.objectStore('drafts'); const read = store.get(id); read.onsuccess = () => {
      if (read.result && JSON.stringify(read.result.packet.envelope) !== JSON.stringify(value.envelope)) { tx.abort(); return; }
      if (!read.result) store.put({ id, packet: value });
      else if (read.result.packet.provenance === 'unverified' && value.provenance !== 'unverified') store.put({ ...read.result, packet: { ...read.result.packet, provenance: value.provenance } }); done(undefined);
    }; });
  }
  async readRecovery(accountId: string, boardId: string): Promise<RecoveredCommentPacket[]> {
    if (![accountId, boardId].every(bounded)) throw new Error('Invalid recovery scope');
    return transaction(['drafts'], 'readonly', (tx, done) => { const read = tx.objectStore('drafts').getAll(); read.onsuccess = () => done(read.result.filter(row => row.packet?.accountId === accountId && row.packet?.boardId === boardId).map(row => row.packet.provenance === 'source' ? { ...row.packet, provenance: 'unverified' } : row.packet)); });
  }
  async restoreRecovery(scope: CommentScope, operationId: string, assertCurrent: () => void): Promise<void> {
    validScope(scope); assertCurrent();
    return transaction(['drafts', 'submissions'], 'readwrite', (tx, done) => {
      const drafts = tx.objectStore('drafts'); const read = drafts.get(recoveryKey(scope.accountId, scope.boardId, operationId));
      read.onsuccess = () => {
        try {
          assertCurrent(); const packet = read.result?.packet as RecoveredCommentPacket | undefined;
          if (!packet || packet.docId !== scope.docId || packet.provenance !== 'local' || packet.envelope.source.accountId !== scope.accountId) throw new Error('Private recovery is unavailable for this account');
          if (packet.restored) { done(undefined); return; }
          for (const draft of packet.envelope.privateDrafts) {
            const entityId = packet.envelope.anchorMap[draft.scope.entityId]; if (!bounded(entityId) || draft.scope.accountId !== scope.accountId) throw new Error('Missing private recovery mapping');
            const destination = { ...scope, entityId }; const value = { text: draft.text, tabId: `recovered-${operationId}-${draft.tabId}`, version: 1 };
            if (!bounded(value.tabId)) throw new Error('Invalid recovered draft identity');
            drafts.put({ id: draftKey(destination, value.tabId), scopeKey: scopeKey(destination), draft: value });
          }
          // Unknown operations retain their exact original scope and never become destination sends.
          for (const operation of packet.envelope.privateSubmissions) {
            const submissions = tx.objectStore('submissions'); const existing = submissions.get(operationKey(operation));
            existing.onsuccess = () => { try { assertCurrent(); if (existing.result && JSON.stringify(existing.result.operation) !== JSON.stringify(operation)) throw new Error('Source operation changed'); if (!existing.result) submissions.put({ id: operationKey(operation), scopeKey: scopeKey(operation.scope), operation }); } catch { tx.abort(); } };
          }
          drafts.put({ ...read.result, packet: { ...packet, restored: true } }); done(undefined);
        } catch { tx.abort(); }
      };
    });
  }
  async markRecoveredReconciled(packet: RecoveredCommentPacket, operation: CommentOperation): Promise<void> {
    return transaction(['drafts'], 'readwrite', (tx, done) => { const store = tx.objectStore('drafts'); const read = store.get(recoveryKey(packet.accountId, packet.boardId, packet.operationId)); read.onsuccess = () => { if (!read.result) { tx.abort(); return; } const current = read.result.packet as RecoveredCommentPacket; store.put({ ...read.result, packet: { ...current, reconciled: [...new Set([...(current.reconciled ?? []), operationKey(operation)])] } }); done(undefined); }; });
  }
  unresolved(packet: RecoveredCommentPacket) { return packet.envelope.privateSubmissions.filter(operation => !packet.reconciled?.includes(operationKey(operation))); }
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
