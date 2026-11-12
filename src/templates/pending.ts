export type TemplatePending = {
  version: 1; accountId: string; operationId: string;
  kind: 'create' | 'rename' | 'replace' | 'delete' | 'insert' | 'new-board';
  epoch: string; digest: string; sourceBoardId?: string; sourceRevision?: number;
  targetId?: string; expectedRevision?: number; docId?: string;
};
export interface PendingStore {
  read(accountId: string, kind: TemplatePending['kind'], destination: string): Promise<TemplatePending | undefined>;
  claim(pending: TemplatePending): Promise<boolean>;
  resolve(pending: TemplatePending): Promise<void>;
}
const message = 'Your template action could not be saved on this device. Try again.';
const destination = (value: TemplatePending) => value.kind === 'create' ? value.sourceBoardId : value.targetId;
const key = (account: string, kind: TemplatePending['kind'], target: string) => JSON.stringify([account, kind, target]);
const ownerKey = (value: TemplatePending) => key(value.accountId, value.kind, destination(value)!);
const fields = ['version','accountId','operationId','kind','epoch','digest','sourceBoardId','sourceRevision','targetId','expectedRevision','docId'];
function validate(value: TemplatePending) {
  if (!value || value.version !== 1 || Object.keys(value).some(field => !fields.includes(field)) ||
      !['create','rename','replace','delete','insert','new-board'].includes(value.kind) ||
      ![value.accountId,value.operationId,value.epoch,destination(value)].every(item => typeof item === 'string' && item.length > 0 && item.length <= 128) ||
      !/^[a-f0-9]{64}$/.test(value.digest) ||
      [value.sourceRevision,value.expectedRevision].some(revision => revision !== undefined && (!Number.isSafeInteger(revision) || revision < 1))) throw new Error(message);
}
function open(): Promise<IDBDatabase> {
  return new Promise((resolve,reject) => {
    let settled = false;
    const request = indexedDB.open('dali-templates',1);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains('pending')) request.result.createObjectStore('pending',{keyPath:'id'}); };
    request.onerror = request.onblocked = () => { settled = true; reject(new Error(message)); };
    request.onsuccess = () => { const db = request.result; db.onversionchange = () => db.close(); if (settled) db.close(); else resolve(db); };
  });
}
async function transaction<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore, done: (value:T) => void, tx:IDBTransaction) => void): Promise<T> {
  const db = await open();
  try { return await new Promise<T>((resolve,reject) => {
    const tx = db.transaction('pending',mode,{durability:'strict'}); let value:T;
    tx.oncomplete = () => { resolve(value); if (mode === 'readwrite') signal(); };
    tx.onabort = tx.onerror = () => reject(new Error(message));
    try { action(tx.objectStore('pending'),result => {value=result;},tx); } catch { tx.abort(); reject(new Error(message)); }
  }); } finally { db.close(); }
}
function signal() {
  if (typeof BroadcastChannel === 'undefined') return;
  try { const channel = new BroadcastChannel('dali-templates-invalidation'); channel.postMessage({type:'changed'}); channel.close(); } catch { /* Ownership is established by the transaction. */ }
}
export function subscribeTemplateInvalidation(listener: () => void) {
  if (typeof BroadcastChannel === 'undefined') return () => {};
  const channel = new BroadcastChannel('dali-templates-invalidation');
  channel.onmessage = event => { if (event.data?.type === 'changed' && Object.keys(event.data).length === 1) listener(); };
  return () => channel.close();
}
export class TemplatePendingStore implements PendingStore {
  async list(account: string): Promise<TemplatePending[]> {
    return transaction<TemplatePending[]>('readonly', (store, done, tx) => {
      const request = store.getAll();
      request.onsuccess = () => {
        try {
          const rows = (request.result as { id: string; pending: TemplatePending }[]).filter(row => row.pending?.accountId === account);
          for (const row of rows) { validate(row.pending); if (ownerKey(row.pending) !== row.id) throw new Error(message); }
          done(rows.map(row => row.pending));
        } catch { tx.abort(); }
      };
    });
  }
  async read(account: string, kind: TemplatePending['kind'], target: string): Promise<TemplatePending | undefined> {
    const value = await transaction<TemplatePending | undefined>('readonly',(store,done) => {
      const request = store.get(key(account,kind,target)); request.onsuccess = () => done(request.result?.pending);
    });
    if (value) { validate(value); if (ownerKey(value) !== key(account,kind,target)) throw new Error(message); }
    return value;
  }
  async claim(pending: TemplatePending) {
    const value = structuredClone(pending); validate(value);
    return transaction<boolean>('readwrite',(store,done,tx) => {
      const management = ['rename','replace','delete'].includes(value.kind);
      const request = management ? store.getAll() : store.get(ownerKey(value)); request.onsuccess = () => {
        try {
          const occupied = management ? (request.result as { pending: TemplatePending }[]).some(row => row.pending.accountId === value.accountId && row.pending.targetId === value.targetId && ['rename','replace','delete'].includes(row.pending.kind)) : !!request.result;
          if (occupied) { done(false); return; } store.add({id:ownerKey(value),pending:value}); done(true);
        } catch { tx.abort(); }
      };
    });
  }
  async resolve(pending: TemplatePending) {
    validate(pending);
    return transaction<void>('readwrite',(store,done,tx) => {
      const request = store.get(ownerKey(pending)); request.onsuccess = () => {
        try {
          const existing = request.result?.pending as TemplatePending | undefined;
          if (existing && fields.some(field => existing[field as keyof TemplatePending] !== pending[field as keyof TemplatePending])) { tx.abort(); return; }
          if (existing) store.delete(ownerKey(pending)); done(undefined);
        } catch { tx.abort(); }
      };
    });
  }
}
export async function pendingTemplateManagement(store: PendingStore, accountId: string, templateId: string) {
  for (const kind of ['rename','replace','delete'] as const) {
    const pending = await store.read(accountId, kind, templateId);
    if (pending) return pending;
  }
}
