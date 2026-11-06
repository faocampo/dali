import { afterEach, expect, it, vi } from 'vitest';
import { VotingStorage, votingDigest, subscribeVotingInvalidation, type PendingVote } from './storage';
const scope = { accountId: 'actor', boardId: 'board', docId: 'doc', epoch: 'epoch' };
async function pending(): Promise<PendingVote> {
  const input = { action: 'add' as const, boardId: 'board', docId: 'doc', epoch: 'epoch', tabId: 'tab', operationId: 'operation', expectedRevision: 1, sessionId: 'session', privateRevision: 1, cardId: 'card', generation: 1 };
  return { version: 1, scope, input, digest: await votingDigest(input) };
}
afterEach(() => vi.unstubAllGlobals());

it('@09-05 request success waits for strict transaction completion and abort never acknowledges ownership', async () => {
  let tx: any, request: any; const close = vi.fn(), add = vi.fn();
  const db = { close, transaction: (_stores: string[], _mode: string, options: { durability: string }) => {
    expect(options.durability).toBe('strict');
    tx = { objectStore: () => ({ getAll: () => { request = { result: [] }; return request; }, add }), abort: vi.fn() }; return tx;
  } };
  vi.stubGlobal('indexedDB',{ open: () => { const opened: any = { result: db }; queueMicrotask(() => opened.onsuccess()); return opened; } });
  vi.stubGlobal('BroadcastChannel',undefined);
  let settled = false; const value = await pending();
  const claim = new VotingStorage().claim(value).then(result => { settled = true; return result; });
  await vi.waitFor(() => expect(request).toBeDefined()); request.onsuccess(); await Promise.resolve();
  expect(add).toHaveBeenCalledTimes(1); expect(settled).toBe(false);
  tx.oncomplete(); expect(await claim).toBe(true); expect(close).toHaveBeenCalledTimes(1);
  request = undefined;
  const aborted = new VotingStorage().claim(value); const assertion = expect(aborted).rejects.toThrow('could not be saved');
  await vi.waitFor(() => expect(request).toBeDefined()); request.onsuccess(); tx.onabort(); await assertion;
});

it('@09-05 blocked upgrade rejects and closes any late connection', async () => {
  let request: any; const close = vi.fn();
  vi.stubGlobal('indexedDB',{ open: () => { request = { result: { close } }; queueMicrotask(() => request.onblocked()); return request; } });
  await expect(new VotingStorage().read(scope)).rejects.toThrow('could not be saved');
  request.onsuccess(); expect(close).toHaveBeenCalledTimes(1); request.result.onversionchange(); expect(close).toHaveBeenCalledTimes(2);
});

it('@09-05 immutable claim rejects mismatched document scope before opening storage', async () => {
  const open = vi.fn(); vi.stubGlobal('indexedDB',{ open });
  const value = await pending(); value.scope = { ...scope, docId: 'other-document' };
  await expect(new VotingStorage().claim(value)).rejects.toThrow('could not be saved');
  expect(open).not.toHaveBeenCalled();
});

it('@09-05 cross-tab notifications contain no private scope or payload', () => {
  let channel: any; const close = vi.fn(), listener = vi.fn();
  vi.stubGlobal('BroadcastChannel',class { constructor(name: string) { expect(name).toBe('dali-voting-invalidation'); channel = this; } close = close; });
  const unsubscribe = subscribeVotingInvalidation(listener);
  channel.onmessage({ data: { type: 'changed', accountId: 'private' } }); expect(listener).not.toHaveBeenCalled();
  channel.onmessage({ data: { type: 'changed' } }); expect(listener).toHaveBeenCalledTimes(1);
  unsubscribe(); expect(close).toHaveBeenCalledTimes(1);
});
