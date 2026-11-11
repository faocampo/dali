import { afterEach, expect, it, vi } from 'vitest';
import { TemplatePendingStore, type TemplatePending } from './pending';
export const pending = (): TemplatePending => ({ version: 1, accountId: 'actor', operationId: 'original', kind: 'create', epoch: 'epoch', sourceBoardId: 'board', sourceRevision: 1, digest: 'a'.repeat(64) });
afterEach(() => vi.unstubAllGlobals());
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
