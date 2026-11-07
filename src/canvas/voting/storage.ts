export type VotingScope = { accountId: string; boardId: string; docId: string; epoch: string };
export type VotingIntent = { action: 'start' | 'join' | 'add' | 'remove' | 'end' | 'cancel'; boardId: string; docId: string; epoch: string; tabId: string; operationId: string; expectedRevision: number; sessionId?: string; privateRevision?: number; cardId?: string; generation?: number; cardIds?: string[]; participants?: { accountId: string; allowance: number }[] };
export type PendingVote = { version: 1; scope: VotingScope; input: VotingIntent; digest: string };
export const VOTING_STORAGE_ERROR = 'Your action could not be saved on this device. Try again before voting.';
const scopeKey = (scope: VotingScope) => JSON.stringify([scope.accountId,scope.boardId,scope.docId,scope.epoch]);
const ownerKey = (pending: PendingVote) => JSON.stringify([scopeKey(pending.scope),pending.input.sessionId ?? null]);
export async function votingDigest(input: VotingIntent) {
  const participants = [...(input.participants ?? [])].sort((a,b) => a.accountId < b.accountId ? -1 : a.accountId > b.accountId ? 1 : 0);
  const bytes = new TextEncoder().encode(JSON.stringify([input.action,input.boardId,input.docId,input.epoch,input.tabId,input.operationId,input.expectedRevision,input.action === 'start' ? [input.cardIds,participants.map(p => [p.accountId,p.allowance])] : [input.sessionId,input.privateRevision,input.cardId,input.generation]]));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),byte => byte.toString(16).padStart(2,'0')).join('');
}
function open(): Promise<IDBDatabase> {
  return new Promise((resolve,reject) => {
    let settled = false;
    const request = indexedDB.open('dali-voting',1);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains('pending')) request.result.createObjectStore('pending',{ keyPath: 'id' }); };
    request.onerror = request.onblocked = () => { settled = true; reject(new Error(VOTING_STORAGE_ERROR)); };
    request.onsuccess = () => { const db = request.result; db.onversionchange = () => db.close(); if (settled) db.close(); else resolve(db); };
  });
}
async function transaction<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore, done: (value: T) => void, tx: IDBTransaction) => void): Promise<T> {
  const db = await open();
  try { return await new Promise<T>((resolve,reject) => {
    const tx = db.transaction(['pending'],mode,{ durability: 'strict' }); let value: T;
    tx.oncomplete = () => {
      resolve(value);
      if (mode === 'readwrite' && typeof BroadcastChannel !== 'undefined') {
        try { const channel = new BroadcastChannel('dali-voting-invalidation'); channel.postMessage({ type: 'changed' }); channel.close(); } catch { /* Atomic ownership remains authoritative when signals are unavailable. */ }
      }
    };
    tx.onabort = tx.onerror = () => reject(new Error(VOTING_STORAGE_ERROR));
    try { action(tx.objectStore('pending'),result => { value = result; },tx); } catch (error) { tx.abort(); reject(error); }
  }); } finally { db.close(); }
}
export function subscribeVotingInvalidation(listener: () => void) {
  if (typeof BroadcastChannel === 'undefined') return () => {};
  const channel = new BroadcastChannel('dali-voting-invalidation');
  channel.onmessage = event => { if (event.data?.type === 'changed' && Object.keys(event.data).length === 1) listener(); };
  return () => channel.close();
}
/** No timeout expires ownership: a suspended original can still reach the server. */
export class VotingStorage {
  async read(scope: VotingScope): Promise<PendingVote | undefined> {
    const row = await transaction<PendingVote | undefined>('readonly',(store,done) => {
      const request = store.getAll(); request.onsuccess = () => done(request.result.find(row => scopeKey(row.pending.scope) === scopeKey(scope))?.pending);
    });
    if (row && (row.version !== 1 || row.scope.boardId !== row.input.boardId || row.scope.docId !== row.input.docId || row.scope.epoch !== row.input.epoch || row.digest !== await votingDigest(row.input))) throw new Error(VOTING_STORAGE_ERROR);
    return row;
  }
  async claim(pending: PendingVote): Promise<boolean> {
    const immutable = structuredClone(pending);
    if (immutable.version !== 1 || ![immutable.scope.accountId,immutable.scope.boardId,immutable.scope.docId,immutable.scope.epoch].every(value => typeof value === 'string' && value.length > 0) || immutable.scope.boardId !== immutable.input.boardId || immutable.scope.docId !== immutable.input.docId || immutable.scope.epoch !== immutable.input.epoch || immutable.digest !== await votingDigest(immutable.input)) throw new Error(VOTING_STORAGE_ERROR);
    return transaction<boolean>('readwrite',(store,done,tx) => {
      const request = store.getAll(); request.onsuccess = () => {
        try {
          // Also blocks a pending start or an older session in this document lifetime.
          if (request.result.some(row => scopeKey(row.pending.scope) === scopeKey(immutable.scope))) { done(false); return; }
          store.add({ id: ownerKey(immutable), pending: immutable }); done(true);
        } catch { tx.abort(); }
      };
    });
  }
  async resolve(pending: PendingVote): Promise<void> {
    return transaction<void>('readwrite',(store,done,tx) => {
      const request = store.get(ownerKey(pending)); request.onsuccess = () => {
        try {
          const stored = request.result?.pending as PendingVote | undefined;
          if (stored && (stored.digest !== pending.digest || stored.input.operationId !== pending.input.operationId || stored.input.tabId !== pending.input.tabId)) { tx.abort(); return; }
          if (stored) store.delete(ownerKey(pending)); done(undefined);
        } catch { tx.abort(); }
      };
    });
  }
}
