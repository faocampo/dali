import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { installVoting, decodeVoting, deliverVoting } from './voting';
import { VotingStorage, votingDigest, type PendingVote } from '../voting/storage';

vi.mock("../runtime", () => ({ getActiveAccessScope: vi.fn(), subscribeAccessScope: vi.fn() }));
vi.mock("../voting/anchors", () => ({}));
const snapshot = { epoch: 'epoch', revision: 1, session: { id: 'session', docId: 'doc', state: 'active', cards: [{ id: 'card', label: 'Synthetic card', generation: 1, available: 1 }] }, invitation: { allowance: 5, joined: false, revision: 0, remaining: 5, counts: [] } };
const flush = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); await new Promise(resolve => setTimeout(resolve,10)); };
let dispose: (() => void) | undefined;
let stored: PendingVote | undefined;
beforeEach(() => {
  stored = undefined;
  vi.spyOn(VotingStorage.prototype,'read').mockImplementation(async scope => stored && Object.keys(scope).every(key => scope[key as keyof typeof scope] === stored!.scope[key as keyof typeof scope]) ? structuredClone(stored) : undefined);
  vi.spyOn(VotingStorage.prototype,'claim').mockImplementation(async value => { if (stored) return false; stored = structuredClone(value); return true; });
  vi.spyOn(VotingStorage.prototype,'resolve').mockImplementation(async value => { if (stored?.digest === value.digest) stored = undefined; });
});
afterEach(() => { dispose?.(); dispose = undefined; vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it('@09-09 distinguishes a failed read from a held retry and clears failure after confirmed recovery', async () => {
  vi.stubGlobal('window', new EventTarget()); vi.stubGlobal('navigator', { onLine: true });
  let release!: (response: Response) => void;
  const fetcher = vi.fn().mockRejectedValueOnce(new Error('unavailable')).mockImplementationOnce(() => new Promise<Response>(resolve => { release = resolve; }));
  vi.stubGlobal('fetch', fetcher);
  const controller = installVoting({ boardId: 'board', docId: 'doc', accountId: 'actor', epoch: 'epoch', isCurrent: () => true, canWrite: () => true }); dispose = controller.dispose;
  await flush();
  expect.soft(controller.get()).toMatchObject({ loading: false, connected: false, message: 'Voting could not be loaded. Retry loading to get the latest session.' });
  const retry = controller.read();
  expect.soft(controller.get()).toMatchObject({ loading: true, message: undefined });
  release(new Response(JSON.stringify(snapshot))); await retry;
  expect.soft(controller.get()).toMatchObject({ loading: false, connected: true, snapshot, message: undefined });
});

it('@09-05 journal failure preserves readable confirmed state while preventing mutation transport', async () => {
  vi.stubGlobal('window',new EventTarget()); vi.stubGlobal('navigator',{ onLine: true });
  vi.mocked(VotingStorage.prototype.read).mockRejectedValue(new Error('storage blocked'));
  const fetcher = vi.fn(async () => new Response(JSON.stringify(snapshot))); vi.stubGlobal('fetch',fetcher);
  const controller = installVoting({ boardId: 'board', docId: 'doc', accountId: 'actor', epoch: 'epoch', isCurrent: () => true, canWrite: () => true }); dispose = controller.dispose;
  await flush();
  expect(controller.get().snapshot !== undefined).toBe(true);
  expect(controller.get().snapshot).toEqual(snapshot);
  expect(controller.get().connected).toBe(false);
  await controller.join(); expect(fetcher).toHaveBeenCalledTimes(1);
});

it('@09-05 aborted durable claim never sends and stale scope cannot send after delayed persistence', async () => {
  vi.stubGlobal('window',new EventTarget()); vi.stubGlobal('navigator',{ onLine: true });
  const fetcher = vi.fn(async () => new Response(JSON.stringify(snapshot))); vi.stubGlobal('fetch',fetcher);
  vi.mocked(VotingStorage.prototype.claim).mockRejectedValueOnce(new DOMException('quota','QuotaExceededError'));
  let current = true;
  const controller = installVoting({ boardId: 'board', docId: 'doc', accountId: 'actor', epoch: 'epoch', isCurrent: () => current, canWrite: () => true }); dispose = controller.dispose;
  await flush(); await controller.join();
  expect(fetcher.mock.calls).toHaveLength(1); expect(controller.get().uncertain).toBe(false);
  await controller.read();
  let release!: (value: boolean) => void;
  vi.mocked(VotingStorage.prototype.claim).mockImplementationOnce(() => new Promise(resolve => { release = resolve; }));
  const joining = controller.join(); await vi.waitFor(() => expect(release).toBeDefined()); current = false; release(true); await joining;
  expect(fetcher.mock.calls).toHaveLength(2);
});

async function retainJoin() {
  const input = { action: 'join' as const, boardId: 'board', docId: 'doc', epoch: 'epoch', tabId: 'original-tab', operationId: 'original-operation', expectedRevision: 1, sessionId: 'session', privateRevision: 0 };
  stored = { version: 1, scope: { accountId: 'actor', boardId: 'board', docId: 'doc', epoch: 'epoch' }, input, digest: await votingDigest(input) };
  return structuredClone(stored);
}
it('@09-05 unknown lookup and unreadable fence retain exact ownership and cannot enable a new action', async () => {
  vi.stubGlobal('window',new EventTarget()); vi.stubGlobal('navigator',{ onLine: true });
  const original = await retainJoin();
  const fetcher = vi.fn(async (url: string) => new Response(url.endsWith('/reconcile') ? '{' : JSON.stringify(url.includes('/receipts/') ? { status: 'unknown' } : snapshot)));
  vi.stubGlobal('fetch',fetcher);
  const controller = installVoting({ ...original.scope,isCurrent: () => true,canWrite: () => true }); dispose = controller.dispose;
  await flush(); await controller.check(); await controller.join();
  expect(controller.get().uncertain).toBe(true); expect(stored).toEqual(original);
  expect(fetcher.mock.calls.some(([url]) => url.endsWith('/actions'))).toBe(false);
  expect(fetcher.mock.calls.find(([url]) => url.includes('/receipts/'))?.[0]).toContain('original-operation');
});

for (const field of ['accountId','boardId','docId','epoch'] as const) it(`@09-05 ${field} replacement isolates the previous pending scope`, async () => {
  vi.stubGlobal('window',new EventTarget()); vi.stubGlobal('navigator',{ onLine: true });
  const original = await retainJoin(), scope = { ...original.scope,[field]: 'replacement' };
  vi.stubGlobal('fetch',vi.fn(async () => new Response(JSON.stringify({ ...snapshot,epoch: scope.epoch,session: { ...snapshot.session,docId: scope.docId } }))));
  const controller = installVoting({ ...scope,isCurrent: () => true,canWrite: () => true }); dispose = controller.dispose;
  await flush(); expect(controller.get().uncertain).toBe(false); expect(stored).toEqual(original);
});

it('@09-05 reconnect reconciles only the original and fresh terminal projection wins over historical acknowledgment', async () => {
  const window = new EventTarget(); vi.stubGlobal('window',window); vi.stubGlobal('navigator',{ onLine: true });
  const original = await retainJoin();
  const ended = { ...snapshot,revision: 2,session: { ...snapshot.session,state: 'canceled',cards: [],results: [] },invitation: null };
  const fetcher = vi.fn(async (url: string) => new Response(JSON.stringify(url.endsWith('/participants') ? { participants: [] } : url.includes('/receipts/') ? { status: 'acknowledged',result: { acknowledged: true,operationId: original.input.operationId,sessionId: 'session' } } : ended)));
  vi.stubGlobal('fetch',fetcher);
  const controller = installVoting({ ...original.scope,isCurrent: () => true,canWrite: () => true }); dispose = controller.dispose;
  await flush(); window.dispatchEvent(new Event('online'));
  await vi.waitFor(() => expect(controller.get().uncertain).toBe(false));
  expect(controller.get().snapshot).toEqual(ended); expect(stored).toBeUndefined();
  expect(fetcher.mock.calls.some(([url]) => url.endsWith('/actions') || url.endsWith('/reconcile'))).toBe(false);
});

it('@09-05 pending start restores after its session appears and keeps joining deliberate', async () => {
  vi.stubGlobal('window',new EventTarget()); vi.stubGlobal('navigator',{ onLine: true });
  const input = { action: 'start' as const,boardId: 'board',docId: 'doc',epoch: 'epoch',tabId: 'original-tab',operationId: 'original-start',expectedRevision: 0,cardIds: ['card'],participants: [{ accountId: 'actor',allowance: 5 }] };
  stored = { version: 1,scope: { accountId: 'actor',boardId: 'board',docId: 'doc',epoch: 'epoch' },input,digest: await votingDigest(input) };
  const fetcher = vi.fn(async (url: string) => new Response(JSON.stringify(url.includes('/receipts/') ? { status: 'acknowledged',result: { acknowledged: true,operationId: input.operationId,sessionId: 'session' } } : snapshot)));
  vi.stubGlobal('fetch',fetcher);
  const controller = installVoting({ ...stored.scope,isCurrent: () => true,canWrite: () => true }); dispose = controller.dispose;
  await flush(); expect(controller.get().uncertain).toBe(true);
  await controller.check();
  expect(stored).toBeUndefined(); expect(controller.get().uncertain).toBe(false); expect(controller.get().snapshot?.invitation?.joined).toBe(false);
  expect(fetcher.mock.calls.some(([url]) => url.endsWith('/actions'))).toBe(false);
});
it('@09-03 refuses another participant metadata in an otherwise valid projection', async () => {
  vi.stubGlobal('window', new EventTarget()); vi.stubGlobal('navigator', { onLine: true });
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ ...snapshot, participants: [{ accountId: 'another', joined: true }] }))));
  const controller = installVoting({ boardId: 'board', docId: 'doc', accountId: 'actor', epoch: 'epoch', isCurrent: () => true, canWrite: () => true }); dispose = controller.dispose;
  await flush();
  expect(controller.get().connected).toBe(false);
  expect(controller.get().snapshot).toBeUndefined();
});

it('@09-03 rejects nested private metadata and inconsistent allowance sums', () => {
  const options = { epoch: 'epoch', docId: 'doc' };
  expect(decodeVoting(snapshot,options)).toEqual(snapshot);
  for (const value of [
    { ...snapshot, invitation: { ...snapshot.invitation, participants: [] } },
    { ...snapshot, invitation: { ...snapshot.invitation, remaining: 4 } },
    { ...snapshot, session: { ...snapshot.session, spending: 1 } },
    { ...snapshot, session: { ...snapshot.session, cards: [{ ...snapshot.session.cards[0], voters: [] }] } },
  ]) expect(() => decodeVoting(value,options)).toThrow();
});

it('@09-03 keeps confirmed numbers pending and ignores stale scope responses', async () => {
  vi.stubGlobal('window',new EventTarget()); vi.stubGlobal('navigator',{ onLine: true });
  const joined = { ...snapshot, invitation: { ...snapshot.invitation, joined: true, revision: 1 } };
  let resolve!: (response: Response) => void;
  const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(joined))).mockImplementationOnce(() => new Promise<Response>(r => { resolve = r; }));
  vi.stubGlobal('fetch',fetcher);
  let current = true;
  const controller = installVoting({ boardId: 'board', docId: 'doc', accountId: 'actor', epoch: 'epoch', isCurrent: () => current, canWrite: () => true }); dispose = controller.dispose;
  await flush();
  const action = controller.add('card');
  expect(controller.get().busy).toBe(true);
  expect(controller.get().snapshot?.invitation?.remaining).toBe(5);
  await controller.add('card'); await flush(); expect(fetcher).toHaveBeenCalledTimes(2);
  deliverVoting('board','another',snapshot);
  expect(controller.get().snapshot?.invitation?.joined).toBe(true);
  const body = JSON.parse(fetcher.mock.calls[1]![1].body);
  current = false;
  resolve(new Response(JSON.stringify({ ...joined, acknowledged: true, operationId: body.operationId, sessionId: 'session', invitation: { ...joined.invitation, remaining: 4, revision: 2, counts: [{ cardId: 'card', count: 1 }] } })));
  await action;
  expect(controller.get().snapshot?.invitation?.remaining).toBe(5);
});

it('@09-03 stale access response cannot clear a newer authorized projection', async () => {
  vi.stubGlobal('window',new EventTarget()); vi.stubGlobal('navigator',{ onLine: true });
  let resolve!: (response: Response) => void;
  vi.stubGlobal('fetch',vi.fn(() => new Promise<Response>(r => { resolve = r; })));
  const controller = installVoting({ boardId: 'board', docId: 'doc', accountId: 'actor', epoch: 'epoch', isCurrent: () => true, canWrite: () => true }); dispose = controller.dispose;
  deliverVoting('board','actor',snapshot);
  resolve(new Response('{}',{ status: 403 })); await flush();
  expect(controller.get().connected).toBe(true);
  expect(controller.get().snapshot).toEqual(snapshot);
});

it('@09-03 conflict reload preserves confirmed values and requires new deliberate intent', async () => {
  vi.stubGlobal('window',new EventTarget()); vi.stubGlobal('navigator',{ onLine: true });
  const joined = { ...snapshot, invitation: { ...snapshot.invitation, joined: true, revision: 1 } };
  let resolve!: (response: Response) => void;
  const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(joined)))
    .mockResolvedValueOnce(new Response(JSON.stringify({ code: 'VOTING_VERSION_CONFLICT' }),{ status: 409 }))
    .mockResolvedValueOnce(new Response(JSON.stringify({ status: 'unknown' })))
    .mockImplementationOnce(async () => new Response(JSON.stringify({ status: 'rejected', result: { acknowledged: false, operationId: stored!.input.operationId, code: 'VOTING_NOT_APPLIED' } })))
    .mockImplementationOnce(() => new Promise<Response>(r => { resolve = r; }));
  vi.stubGlobal('fetch',fetcher);
  const controller = installVoting({ boardId: 'board', docId: 'doc', accountId: 'actor', epoch: 'epoch', isCurrent: () => true, canWrite: () => true }); dispose = controller.dispose;
  await flush(); const action = controller.add('card'); await flush();
  expect(controller.get().snapshot?.invitation?.remaining).toBe(5);
  expect(controller.get().connected).toBe(false);
  await controller.add('card');
  resolve(new Response(JSON.stringify({ ...joined, invitation: { ...joined.invitation, revision: 2, remaining: 4, counts: [{ cardId: 'card', count: 1 }] } })));
  await action;
  expect(controller.get().snapshot?.invitation?.remaining).toBe(4);
  expect(fetcher.mock.calls.filter(call => call[0].endsWith('/actions'))).toHaveLength(1);
});

it('@09-07 live delivery during roster loading preserves the authorized roster response', async () => {
  vi.stubGlobal('window',new EventTarget()); vi.stubGlobal('navigator',{ onLine: true });
  const idle = { epoch: 'epoch', revision: 0, session: null, invitation: null };
  let release!: (value: Response) => void;
  const roster = new Promise<Response>(resolve => { release = resolve; });
  const fetcher = vi.fn(async (url: string) => url.endsWith('/participants') ? roster : new Response(JSON.stringify(idle)));
  vi.stubGlobal('fetch',fetcher);
  const controller = installVoting({ boardId: 'board', docId: 'doc', accountId: 'actor', epoch: 'epoch', isCurrent: () => true, canWrite: () => true }); dispose = controller.dispose;
  await vi.waitFor(() => expect(fetcher.mock.calls.some(([url]) => url.endsWith('/participants'))).toBe(true));
  deliverVoting('board','actor',idle);
  release(new Response(JSON.stringify({ participants: [{ accountId: 'actor', name: 'Synthetic Owner' }] })));
  await vi.waitFor(() => expect(controller.get().participants?.[0]?.accountId).toBe('actor'));
  expect(controller.get().participants).toEqual([{ accountId: 'actor', name: 'Synthetic Owner' }]);
});

it.each(['unchanged', 'public', 'private'] as const)('@09-05 %s live projection preserves a held pending-ownership read', async version => {
  vi.stubGlobal('window', new EventTarget()); vi.stubGlobal('navigator', { onLine: true });
  const fetcher = vi.fn(async () => Response.json(snapshot)); vi.stubGlobal('fetch', fetcher);
  const scope = { boardId: 'board', docId: 'doc', accountId: 'actor', epoch: 'epoch' };
  const controller = installVoting({ ...scope, isCurrent: () => true, canWrite: () => true }); dispose = controller.dispose;
  await vi.waitFor(() => expect(controller.get().connected).toBe(true));
  const input = { action: 'join' as const, boardId: 'board', docId: 'doc', epoch: 'epoch', tabId: 'other-tab', operationId: 'other-operation', expectedRevision: 1, sessionId: 'session', privateRevision: 0 };
  stored = { version: 1, scope, input, digest: await votingDigest(input) };
  let release!: (value: PendingVote | undefined) => void;
  vi.mocked(VotingStorage.prototype.read).mockImplementationOnce(() => new Promise(resolve => { release = resolve; }));
  const reading = controller.read();
  await vi.waitFor(() => expect(release).toBeDefined());
  const delivered = version === 'public' ? { ...snapshot, revision: 2 } : version === 'private' ? { ...snapshot, invitation: { ...snapshot.invitation, revision: 1 } } : snapshot;
  deliverVoting('board', 'actor', delivered);
  expect(controller.get().snapshot).toEqual(delivered);
  release(structuredClone(stored)); await reading;
  expect(controller.get().uncertain).toBe(true);
  expect(controller.get().snapshot).toEqual(delivered);
  const requests = fetcher.mock.calls.length;
  await controller.join();
  expect(fetcher).toHaveBeenCalledTimes(requests);
});

it('@09-05 a stale journal read cannot retire a newer command ownership', async () => {
  vi.stubGlobal('window', new EventTarget()); vi.stubGlobal('navigator', { onLine: true });
  const fetcher = vi.fn(async () => Response.json(snapshot)); vi.stubGlobal('fetch', fetcher);
  const controller = installVoting({ boardId: 'board', docId: 'doc', accountId: 'actor', epoch: 'epoch', isCurrent: () => true, canWrite: () => true }); dispose = controller.dispose;
  await vi.waitFor(() => expect(controller.get().connected).toBe(true));
  let release!: (value: PendingVote | undefined) => void;
  vi.mocked(VotingStorage.prototype.read).mockImplementationOnce(() => new Promise(resolve => { release = resolve; }));
  const reading = controller.read(); await vi.waitFor(() => expect(release).toBeDefined());
  await controller.join(); expect(controller.get().uncertain).toBe(true);
  const pending = structuredClone(stored);
  release(undefined); await reading;
  expect(controller.get().uncertain).toBe(true); expect(stored).toEqual(pending);
});

it('retiring the board aborts the pending voting roster and preserves the closed scope', async () => {
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('navigator', { onLine: true });
  const idle = { epoch: 'epoch', revision: 0, session: null, invitation: null };
  const fetcher = vi.fn<typeof fetch>(async (url, init) => {
    if (!String(url).endsWith('/participants')) return Response.json(idle);
    return new Promise<Response>((_resolve, reject) => {
      init!.signal!.addEventListener('abort', () => reject(init!.signal!.reason), { once: true });
    });
  });
  vi.stubGlobal('fetch', fetcher);
  const controller = installVoting({ boardId: 'board', docId: 'doc', accountId: 'actor', epoch: 'epoch', isCurrent: () => true, canWrite: () => true });
  await vi.waitFor(() => expect(fetcher.mock.calls).toHaveLength(2));
  const requests = fetcher.mock.calls.map(([, request]) => request!);
  expect(requests.every(request => request.keepalive && !request.signal?.aborted)).toBe(true);
  controller.dispose();
  await flush();
  expect(requests.every(request => request.signal?.aborted)).toBe(true);
  expect(controller.get().participants).toBeUndefined();
  expect(fetcher).toHaveBeenCalledTimes(2);
});
