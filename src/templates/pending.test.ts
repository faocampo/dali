import { afterEach, expect, it, vi } from 'vitest';
import { TemplatePendingStore, type TemplatePending } from './pending';
export const pending = (): TemplatePending => ({ version: 1, accountId: 'actor', operationId: 'original', kind: 'create', epoch: 'epoch', sourceBoardId: 'board', sourceRevision: 1, digest: 'a'.repeat(64) });
afterEach(() => vi.unstubAllGlobals());
it('@10-09 recovery enumeration is account scoped and rejects malformed ownership', async () => {
  const own = pending();
  let rows = [
    {id:JSON.stringify(['actor','create','board']),pending:own},
    {id:JSON.stringify(['other','create','board']),pending:{...own,accountId:'other',operationId:'private-other'}},
  ];
  vi.stubGlobal('indexedDB',{open:() => {
    const opened:any = {result:{close(){},transaction:() => {
      let aborted=false;
      const tx:any={abort:() => {aborted=true;queueMicrotask(() => tx.onabort());},objectStore:() => ({getAll:() => {
        const request:any={result:structuredClone(rows)};
        queueMicrotask(() => {request.onsuccess();if(!aborted)tx.oncomplete();});return request;
      }})};return tx;
    }}};queueMicrotask(() => opened.onsuccess());return opened;
  }});
  expect(await new TemplatePendingStore().list('actor')).toEqual([own]);
  expect(await new TemplatePendingStore().list('absent')).toEqual([]);
  rows=[{id:JSON.stringify(['actor','create','different-board']),pending:own}];
  await expect(new TemplatePendingStore().list('actor')).rejects.toThrow('could not be saved');
});
it('@10-05 durable claim waits for strict transaction completion', async () => {
  let tx: any, request: any;
  const add = vi.fn();
  vi.stubGlobal('BroadcastChannel', undefined);
  vi.stubGlobal('indexedDB', { open: () => {
    const opened: any = { result: { close() {}, transaction: (_stores: string[], _mode: string, options: {durability:string}) => {
      expect(options.durability).toBe('strict');
      tx = { objectStore: () => ({ get: () => { request = { result: undefined }; return request; }, add }), abort() {} }; return tx;
    } } }; queueMicrotask(() => opened.onsuccess()); return opened;
  } });
  let settled = false;
  const claim = new TemplatePendingStore().claim(pending()).then(result => { settled = true; return result; });
  await vi.waitFor(() => expect(request !== undefined).toBe(true));
  request.onsuccess(); await Promise.resolve(); expect(settled).toBe(false);
  tx.oncomplete(); expect(await claim).toBe(true); expect(add).toHaveBeenCalledTimes(1);
});
it('@10-05 transaction abort and quota never acknowledge ownership', async () => {
  let tx:any, request:any;
  vi.stubGlobal('indexedDB',{open:() => {const open:any = {result:{close(){},transaction:() => {
    tx = {abort:() => queueMicrotask(() => tx.onabort()),objectStore:() => ({get:() => {request={result:undefined};return request;},add:() => {throw new DOMException('quota','QuotaExceededError');}})}; return tx;
  }}};queueMicrotask(() => open.onsuccess());return open;}});
  const claim = new TemplatePendingStore().claim(pending()); const assertion = expect(claim).rejects.toThrow('could not be saved');
  await vi.waitFor(() => expect(request).toBeDefined()); expect(() => request.onsuccess()).not.toThrow(); await assertion;
});
it('@10-05 pending record rejects content fields before opening storage', async () => {
  const open = vi.fn(); vi.stubGlobal('indexedDB',{open});
  await expect(new TemplatePendingStore().claim({...pending(),name:'private draft'} as TemplatePending)).rejects.toThrow('could not be saved'); expect(open).not.toHaveBeenCalled();
});
it('@10-05 two durable claimants share ownership and resolution is exact', async () => {
  const rows = new Map<string,unknown>(); let tail = Promise.resolve();
  vi.stubGlobal('BroadcastChannel',undefined);
  vi.stubGlobal('indexedDB',{open:() => {const opened:any = {result:{close(){},transaction:() => {
    let aborted = false; let release!:()=>void; const turn=tail; tail=new Promise<void>(resolve => {release=resolve;});
    const tx:any = {abort:() => {aborted=true;queueMicrotask(() => {tx.onabort();release();});},objectStore:() => ({
      get:(id:string) => {const request:any={};void turn.then(() => {request.result=structuredClone(rows.get(id));request.onsuccess();if(!aborted){tx.oncomplete();release();}});return request;},
      add:(row:{id:string}) => rows.set(row.id,structuredClone(row)),delete:(id:string) => rows.delete(id),
    })};return tx;
  }}};queueMicrotask(() => opened.onsuccess());return opened;}});
  const first=new TemplatePendingStore(),second=new TemplatePendingStore();
  expect(await Promise.all([first.claim(pending()),second.claim({...pending(),operationId:'second'})])).toEqual([true,false]);
  expect(await second.read('different-account','create','board')).toBeUndefined();
  await expect(second.resolve({...pending(),operationId:'second'})).rejects.toThrow();
  expect(await first.read('actor','create','board')).toEqual(pending());
  await first.resolve(pending()); expect(await second.read('actor','create','board')).toBeUndefined();
});
