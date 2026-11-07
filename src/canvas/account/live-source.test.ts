import * as Y from 'yjs';
import { describe, expect, it, vi } from 'vitest';
import { BoardLiveSource } from './live-source';
import { installPresentation } from './presentation';
const update = btoa(String.fromCharCode(...Y.encodeStateAsUpdate(new Y.Doc())));
const epoch = '00000000-0000-0000-0000-000000000001';
const scope = { accountId: 'account', boardId: 'board', rootDocId: 'root', contentDocId: 'content', generation: 1, getRecoveryEpoch: () => epoch };
function pending(signal?: AbortSignal | null) {
  return new Promise<Response>((_resolve, reject) => signal?.addEventListener('abort', () => reject(new Error('aborted')), { once: true }));
}
describe('generation-scoped live snapshots', () => {
  for (const presentation of [undefined, { active: null, version: -1, enrollments: [] }, { active: { boardId: 'other-board' }, version: 2, enrollments: [] }]) it(`rejects invalid authoritative presentation action state ${JSON.stringify(presentation)}`, async () => {
    const request = vi.fn<typeof fetch>().mockImplementation(async (url, init) => {
      if (String(url).endsWith('/connect')) return Response.json({ connectionId: 'original', revision: 3, epoch, root: update, content: update });
      if (String(url).endsWith('/presentation/confirm')) return Response.json({ claim: { boardId: 'board', presentationId: 'synthetic', ownerConnectionId: 'original', attemptId: 'attempt', state: 'active' }, presentation });
      if (String(url).endsWith('/disconnect')) return Response.json({ acknowledged: true });
      return pending(init?.signal);
    });
    const live = new BoardLiveSource({ ...scope, fetch: request });
    try { await live.start(() => {}, () => {}); await expect(live.confirmPresentation('attempt', 'synthetic')).rejects.toThrow('Invalid presentation snapshot'); }
    finally { await live.dispose(); }
  });
  for (const delivery of ['pre-confirm-idle', 'newer-end'] as const) it(`keeps confirmed presentation admission ordered against ${delivery}`, async () => {
    const polls: ((response: Response) => void)[] = [];
    const claim = { boardId: 'board', presentationId: 'synthetic-presentation', ownerConnectionId: 'original', attemptId: 'ordered:1:synthetic', state: 'active', expiresAt: Date.now() + 60000 };
    const request = vi.fn<typeof fetch>().mockImplementation(async (url, init) => {
      if (String(url).endsWith('/connect')) return Response.json({ connectionId: 'original', revision: 3, epoch, root: update, content: update, presentation: { active: null, version: 0, enrollments: [] } });
      if (String(url).endsWith('/poll')) return new Promise<Response>((resolve, reject) => { polls.push(resolve); init?.signal?.addEventListener('abort', () => reject(new Error('aborted')), { once: true }); });
      if (String(url).endsWith('/presentation/start')) return Response.json({ claim: { ...claim, state: 'provisional' }, presentation: { active: null, version: 1, enrollments: [] } });
      if (String(url).endsWith('/presentation/confirm')) return Response.json({ claim, presentation: { active: claim, version: 2, enrollments: [] } });
      return Response.json({ claim: null });
    });
    const live = new BoardLiveSource({ ...scope, fetch: request });
    await live.start(() => {}, () => {});
    const root = {}; let fullscreen: object | null = null;
    const controller = installPresentation({ root, isCurrent: () => live.connected, canWrite: () => true,
      fullscreen: { request: async () => { fullscreen = root; }, exit: async () => { fullscreen = null; }, current: () => fullscreen, subscribe: () => () => {} },
      finishEditing: async () => {}, nextAttemptId: () => claim.attemptId,
      admit: async () => (await live.startPresentation(claim.attemptId))!, confirm: async () => { await live.confirmPresentation(claim.attemptId, claim.presentationId); },
      release: async () => {}, inhibit: () => {},
    });
    const unsubscribe = live.subscribePresentation(() => controller.reconcile(live.presentationState.active?.presentationId));
    try {
      await controller.start(); expect(controller.get().state).toBe('presenting'); expect(fullscreen).toBe(root);
      polls[0]!(Response.json({ revision: 3, epoch, presentation: { active: null, version: delivery === 'pre-confirm-idle' ? 1 : 3, enrollments: [] } }));
      await vi.waitFor(() => expect(polls.length).toBe(2));
      expect(controller.get().state).toBe(delivery === 'pre-confirm-idle' ? 'presenting' : 'idle');
      expect(fullscreen).toBe(delivery === 'pre-confirm-idle' ? root : null);
    } finally { unsubscribe(); controller.dispose(); await live.dispose(); }
  });
  it('@09-06 disposal exposes completion of authenticated connection retirement', async () => {
    let acknowledge!: (value: Response) => void;
    const request = vi.fn<typeof fetch>().mockImplementation(async (url,init) => {
      if (String(url).endsWith('/connect')) return Response.json({ connectionId: 'original', revision: 3, epoch, root: update, content: update });
      if (String(url).endsWith('/disconnect')) return new Promise<Response>(resolve => { acknowledge = resolve; });
      return pending(init?.signal);
    });
    const live = new BoardLiveSource({ ...scope,fetch: request });
    await live.start(() => {},() => {});
    const retiring = live.dispose();
    try {
      expect(retiring).toBeInstanceOf(Promise);
      expect(live.dispose()).toBe(retiring);
      expect(live.connected).toBe(false);
      let completed = false;
      void Promise.resolve(retiring).then(() => { completed = true; });
      await Promise.resolve(); expect(completed).toBe(false);
      acknowledge(Response.json({ acknowledged: true }));
      await retiring; expect(completed).toBe(true);
      expect(request.mock.calls.filter(([url]) => String(url).endsWith('/disconnect'))).toHaveLength(1);
    } finally { acknowledge?.(Response.json({ acknowledged: true })); }
  });
  it('announces interrupted polling even when the request already invalidated authority', async () => {
    const disconnected = vi.fn(), lost = vi.fn();
    const request = vi.fn<typeof fetch>().mockImplementation(async url => {
      if (String(url).endsWith('/connect')) return Response.json({ connectionId: 'original', revision: 3, epoch, root: update, content: update });
      if (String(url).endsWith('/poll')) return Response.json({ code: 'ACCESS_DENIED' }, { status: 403 });
      return Response.json({ acknowledged: true });
    });
    const live = new BoardLiveSource({ ...scope, fetch: request, onAuthorizationLost: lost });
    try {
      await live.start(() => {}, disconnected);
      await vi.waitFor(() => expect(disconnected).toHaveBeenCalledOnce());
      expect(lost).toHaveBeenCalledOnce(); expect(live.connectionState).toBe('disconnected');
      expect(live.connected).toBe(false); expect(live.presenceState.state).toBe('error');
    } finally { live.dispose(); }
  });
  for (const recovery of ['acknowledged-stop', 'successor-admission'] as const) it(`obsolete cleanup never interrupts ${recovery}`, async () => {
    vi.useFakeTimers();
    const disconnected = vi.fn();
    const request = vi.fn<typeof fetch>().mockImplementation(async (url, init) => {
      if (String(url).endsWith('/connect')) return Response.json({ connectionId: 'original', revision: 3, epoch, root: update, content: update });
      if (String(url).endsWith('/presentation/cancel')) throw new Error('Synthetic interruption');
      if (String(url).endsWith('/presentation/stop')) return Response.json({ claim: null, presentation: { active: null, version: 1, enrollments: [] } });
      if (String(url).endsWith('/presentation/start')) return Response.json({ claim: { boardId: 'board', presentationId: 'successor', ownerConnectionId: 'original', attemptId: JSON.parse(init!.body as string).attemptId, state: 'provisional' }, presentation: { active: null, version: 1, enrollments: [] } });
      if (String(url).endsWith('/disconnect')) return Response.json({ acknowledged: true });
      return pending(init?.signal);
    });
    const live = new BoardLiveSource({ ...scope, fetch: request });
    try {
      await live.start(() => {}, disconnected);
      const old = live.nextPresentationAttemptId(), cleanup = live.cancelPresentation(old);
      await vi.advanceTimersByTimeAsync(1);
      if (recovery === 'acknowledged-stop') await live.stopPresentation(old, 'old-presentation');
      else await live.startPresentation(live.nextPresentationAttemptId());
      await vi.advanceTimersByTimeAsync(5000); await cleanup;
      expect(live.connected).toBe(true); expect(disconnected).not.toHaveBeenCalled();
      expect(request.mock.calls.filter(([url]) => String(url).endsWith('/presentation/cancel'))).toHaveLength(1);
      expect(request.mock.calls.filter(([url]) => String(url).endsWith('/disconnect'))).toHaveLength(0);
    } finally { live.dispose(); vi.useRealTimers(); }
  });
  it('retries exact presentation cancellation while polls remain healthy', async () => {
    vi.useFakeTimers();
    let cancellations = 0; const bodies: unknown[] = [];
    const request = vi.fn<typeof fetch>().mockImplementation(async (url, init) => {
      if (String(url).endsWith('/connect')) return Response.json({ connectionId: 'original', revision: 3, epoch, root: update, content: update });
      if (String(url).endsWith('/presentation/cancel')) {
        bodies.push(JSON.parse(init!.body as string));
        if (++cancellations < 3) throw new Error('Synthetic interruption');
        return Response.json({ claim: null, presentation: { active: null, version: 1, enrollments: [] } });
      }
      if (String(url).endsWith('/disconnect')) return Response.json({ acknowledged: true });
      return pending(init?.signal);
    });
    const live = new BoardLiveSource({ ...scope, fetch: request });
    try {
      await live.start(() => {}, () => {});
      const id = live.nextPresentationAttemptId(), cleanup = live.cancelPresentation(id);
      await vi.advanceTimersByTimeAsync(1300); await cleanup;
      expect(bodies).toEqual(Array.from({ length: 3 }, () => ({ connectionId: 'original', attemptId: id })));
      expect(live.connected).toBe(true);
      expect(live.nextPresentationAttemptId()).toMatch(/^ordered:2:/);
    } finally { live.dispose(); vi.useRealTimers(); }
  });
  it('exhausted cleanup stops healthy polls and requires explicit safe reconnection', async () => {
    vi.useFakeTimers();
    const disconnected = vi.fn(), canReconnect = vi.fn(async () => false);
    let pollAborted = false;
    const request = vi.fn<typeof fetch>().mockImplementation(async (url, init) => {
      if (String(url).endsWith('/connect')) return Response.json({ connectionId: 'original', revision: 3, epoch, root: update, content: update });
      if (String(url).endsWith('/presentation/cancel')) throw new Error('Synthetic interruption');
      if (String(url).endsWith('/disconnect')) return Response.json({ acknowledged: true });
      init?.signal?.addEventListener('abort', () => { pollAborted = true; });
      return pending(init?.signal);
    });
    const live = new BoardLiveSource({ ...scope, fetch: request, canReconnectLive: canReconnect });
    try {
      await live.start(() => {}, disconnected);
      const cleanup = live.cancelPresentation(live.nextPresentationAttemptId());
      await vi.advanceTimersByTimeAsync(4500); await cleanup;
      expect(live.connected).toBe(false); expect(pollAborted).toBe(true); expect(disconnected).toHaveBeenCalledOnce();
      expect(request.mock.calls.filter(([url]) => String(url).endsWith('/connect'))).toHaveLength(1);
      expect(request.mock.calls.filter(([url]) => String(url).endsWith('/poll'))).toHaveLength(1);
      await expect(live.reconnect()).rejects.toThrow('Local changes are pending');
      expect(canReconnect).toHaveBeenCalledOnce();
      expect(request.mock.calls.filter(([url]) => String(url).endsWith('/connect'))).toHaveLength(1);
    } finally { live.dispose(); vi.useRealTimers(); }
  });
  it('rejects malformed camera metadata before delivering names at an equal revision', async () => {
    let resolvePoll!: (response: Response) => void;
    const request = vi.fn<typeof fetch>().mockImplementation(async (url, init) => {
      if (String(url).endsWith('/connect')) return Response.json({ connectionId: 'original', revision: 3, epoch, root: update, content: update });
      if (String(url).endsWith('/disconnect')) return Response.json({ acknowledged: true });
      if (!resolvePoll) return new Promise<Response>(resolve => { resolvePoll = resolve; });
      return pending(init?.signal);
    });
    const live = new BoardLiveSource({ ...scope, fetch: request });
    try {
      await live.start(() => {}, () => {});
      resolvePoll(Response.json({ revision: 3, epoch, presenceVersion: 'malformed', presence: [{
        accountId: 'viewer', name: 'Synthetic Viewer', role: 'viewer', cameraSessions: [{ connectionId: 'target', camera: { width: -1 } }],
      }] }));
      await vi.waitFor(() => expect(live.connectionState).toBe('disconnected'));
      expect(live.presenceState).toEqual({ state: 'error', participants: [] });
    } finally { live.dispose(); }
  });
  it('fences authority callbacks after asynchronous response parsing changes scope', async () => {
    let current = true;
    const onAuthorizationLost = vi.fn();
    const request = vi.fn<typeof fetch>().mockImplementation(async (url, init) => {
      if (String(url).endsWith('/connect')) return Response.json({ connectionId: 'original', revision: 3, epoch, root: update, content: update });
      if (String(url).endsWith('/presence')) return { ok: false, status: 403, json: async () => { current = false; return { code: 'ACCESS_DENIED' }; } } as Response;
      if (String(url).endsWith('/disconnect')) return Response.json({ acknowledged: true });
      return pending(init?.signal);
    });
    const live = new BoardLiveSource({ ...scope, fetch: request, isCurrent: () => current, onAuthorizationLost });
    try {
      await live.start(() => {}, () => {});
      await expect(live.updateFollowPresence({ follow: { requestId: 'one', intentSequence: 1, targetConnectionId: null } })).rejects.toThrow();
      expect(onAuthorizationLost).not.toHaveBeenCalled();
    } finally { live.dispose(); }
  });
  it('@05-05-02 admits explicit disconnected actions locally and preserves them without a remote lease', async () => {
    let allowed = true; const preserve = vi.fn(async () => {});
    const request = vi.fn<typeof fetch>().mockImplementation(async url => {
      if (String(url).endsWith('/connect')) return Response.json({ connectionId: 'original', revision: 3, epoch, root: update, content: update });
      if (String(url).endsWith('/disconnect')) return Response.json({ acknowledged: true });
      throw new Error('Offline');
    });
    const live = new BoardLiveSource({ ...scope, fetch: request, canEditDisconnected: () => allowed, preserveLocal: preserve });
    try {
      await live.start(() => {}, () => {}); await vi.waitFor(() => expect(live.connectionState).toBe('disconnected'));
      const action = await live.acquire(['shape', live.creationScope]);
      expect(action).toMatch(/^local-/); expect(live.actionId).toBe(action); expect(live.creating).toBe(true);
      live.registerCreated('new-shape'); expect(live.allowsObject('new-shape')).toBe(true); expect(live.allowsObject('foreign')).toBe(false);
      expect(() => live.writeHeaders('operation', action)).toThrow(); await expect(live.authorizeHistory(action)).rejects.toThrow();
      allowed = false; expect(live.actionId).toBeUndefined(); expect(live.allowsObject('shape')).toBe(false); expect(live.editing).toBe(false);
      await expect(live.acquire(['shape'])).rejects.toThrow();
      await live.release(action); expect(preserve).toHaveBeenCalledOnce();
      allowed = true; const next = await live.acquire(['shape']); expect(next).not.toBe(action); await live.release(next);
      expect(request.mock.calls.some(([url]) => /reserve|release|history/.test(String(url)))).toBe(false);
      live.dispose(); await expect(live.acquire(['shape'])).rejects.toThrow();
    } finally { live.dispose(); }
  });
  it('@05-05-02 checking a reconnection retires local admission before awaiting fresh authority', async () => {
    let resolve!: (value: boolean) => void;
    const request = vi.fn<typeof fetch>().mockImplementation(async url => {
      if (String(url).endsWith('/connect')) return Response.json({ connectionId: 'original', revision: 3, epoch, root: update, content: update });
      if (String(url).endsWith('/disconnect')) return Response.json({ acknowledged: true });
      throw new Error('Offline');
    });
    const live = new BoardLiveSource({ ...scope, fetch: request, canEditDisconnected: () => true, preserveLocal: async () => {}, canReconnectLive: () => new Promise<boolean>(done => { resolve = done; }) });
    try {
      await live.start(() => {}, () => {}); await vi.waitFor(() => expect(live.connectionState).toBe('disconnected'));
      await live.acquire(['shape']); const reconnect = live.reconnect();
      expect(live.connectionState).toBe('checking'); expect(live.actionId).toBeUndefined(); expect(live.allowsObject('shape')).toBe(false);
      await expect(live.acquire(['shape'])).rejects.toThrow(); resolve(false); await expect(reconnect).rejects.toThrow();
      expect(live.actionId).toBeUndefined();
    } finally { live.dispose(); }
  });
  it('@05-05-02 a reservation denied by another editor never becomes a local action', async () => {
    const request = vi.fn<typeof fetch>().mockImplementation(async (url, init) => {
      if (String(url).endsWith('/connect')) return Response.json({ connectionId: 'original', revision: 3, epoch, root: update, content: update });
      if (String(url).endsWith('/reserve')) return Response.json({ code: 'OBJECT_RESERVED' }, { status: 409 });
      if (String(url).endsWith('/disconnect')) return Response.json({ acknowledged: true });
      return pending(init?.signal);
    });
    const preserve = vi.fn(async () => {});
    const live = new BoardLiveSource({ ...scope, fetch: request, canEditDisconnected: () => true, preserveLocal: preserve });
    try {
      await live.start(() => {}, () => {});
      expect(() => live.writeHeaders('operation', 'local-retired-action')).toThrow();
      await expect(live.acquire(['shape'])).rejects.toMatchObject({ code: 'OBJECT_RESERVED' });
      expect(live.actionId).toBeUndefined(); expect(live.editing).toBe(false); expect(preserve).not.toHaveBeenCalled();
      expect(request.mock.calls.filter(([url]) => String(url).endsWith('/reserve'))).toHaveLength(1);
    } finally { live.dispose(); }
  });
  it('@05-05-02 retains the original and every recovered action identity for personal history', async () => {
    const request = vi.fn<typeof fetch>().mockImplementation(async (url, init) => {
      if (String(url).endsWith('/connect')) return Response.json({ connectionId: 'connection', revision: 3, epoch, root: update, content: update });
      if (String(url).endsWith('/reserve')) return Response.json({ token: 'fresh-history-lease' });
      if (String(url).endsWith('/history')) return Response.json({ eligible: true });
      if (String(url).endsWith('/disconnect')) return Response.json({ acknowledged: true });
      return pending(init?.signal);
    });
    const live = new BoardLiveSource({ ...scope, fetch: request });
    try {
      await live.start(() => {}, () => {}); await live.acquire(['shape']);
      live.recoverAction('original', 'fragment-one'); live.recoverAction('original', 'fragment-two'); live.recoverAction('original', 'fragment-one');
      expect(await live.authorizeHistory('original')).toBe(true);
      const body = JSON.parse(request.mock.calls.find(([url]) => String(url).endsWith('/history'))![1]!.body as string);
      expect(body).toMatchObject({ actionId: 'original', recoveredActionIds: ['fragment-one', 'fragment-two'] });
    } finally { live.dispose(); }
  });
  it('retires a known interrupted connection without waiting for server heartbeat expiry', async () => {
    const disconnected = vi.fn();
    const request = vi.fn<typeof fetch>().mockImplementation(async url => {
      if (String(url).endsWith('/connect')) return Response.json({ connectionId: 'interrupted-connection', revision: 3, epoch, root: update, content: update });
      if (String(url).endsWith('/disconnect')) return Response.json({ acknowledged: true });
      throw new Error('Interrupted poll');
    });
    const live = new BoardLiveSource({ ...scope, fetch: request });
    await live.start(() => {}, disconnected);
    await vi.waitFor(() => expect(disconnected).toHaveBeenCalledOnce());
    expect(live.connected).toBe(false);
    live.dispose(); live.dispose();
    const cleanup = request.mock.calls.filter(([url]) => String(url).endsWith('/disconnect'));
    expect(cleanup).toHaveLength(1);
    expect(JSON.parse(cleanup[0]![1]!.body as string)).toEqual({ connectionId: 'interrupted-connection' });
  });
  it('retires the original connection through its independent transport after runtime requests are aborted', async () => {
    const runtime = new AbortController();
    const transport = vi.fn<typeof fetch>().mockImplementation(async (url, init) => {
      if (init?.signal?.aborted) throw new DOMException('Runtime ended', 'AbortError');
      if (String(url).endsWith('/connect')) return Response.json({ connectionId: 'retiring-connection', revision: 3, epoch, root: update, content: update });
      if (String(url).endsWith('/disconnect')) return Response.json({ acknowledged: true });
      return pending(init?.signal);
    });
    const scoped = vi.fn<typeof fetch>((input, init) => transport(input, { ...init,
      signal: init?.signal ? AbortSignal.any([runtime.signal, init.signal]) : runtime.signal }));
    const live = new BoardLiveSource({ ...scope, fetch: scoped, disconnectFetch: transport });
    await live.start(() => {}, () => {});
    runtime.abort(); live.dispose();
    const cleanup = transport.mock.calls.filter(([url]) => String(url).endsWith('/disconnect'));
    expect(cleanup).toHaveLength(1);
    expect(cleanup[0]![1]!.signal).toBeInstanceOf(AbortSignal);
    expect(cleanup[0]![1]!.signal!.aborted).toBe(false);
    expect(cleanup[0]![1]).toMatchObject({ keepalive: true, headers: { 'X-Dali-Account': scope.accountId, 'X-Dali-Recovery-Epoch': epoch } });
    expect(JSON.parse(cleanup[0]![1]!.body as string)).toEqual({ connectionId: 'retiring-connection' });
    expect(scoped.mock.calls.filter(([url]) => String(url).endsWith('/disconnect'))).toHaveLength(0);
  });
  it('explicitly disconnects the original connection on disposal without reusing its aborted signal', async () => {
    const request = vi.fn<typeof fetch>().mockImplementation(async (url, init) => {
      if (String(url).endsWith('/connect')) return Response.json({ connectionId: 'original-connection', revision: 3, epoch, root: update, content: update });
      if (String(url).endsWith('/disconnect')) return Response.json({ acknowledged: true });
      return pending(init?.signal);
    });
    const live = new BoardLiveSource({ ...scope, fetch: request });
    await live.start(() => {}, () => {});
    live.dispose(); live.dispose();
    const cleanup = request.mock.calls.filter(([url]) => String(url).endsWith('/disconnect'));
    expect(cleanup).toHaveLength(1);
    expect(cleanup[0]![0]).toBe(`/api/boards/${scope.boardId}/live/disconnect`);
    expect(cleanup[0]![1]).toMatchObject({ method: 'POST', keepalive: true, credentials: 'same-origin', headers: { 'X-Dali-Account': scope.accountId, 'X-Dali-Recovery-Epoch': epoch } });
    expect(cleanup[0]![1]!.signal).toBeInstanceOf(AbortSignal);
    expect(cleanup[0]![1]!.signal!.aborted).toBe(false);
    expect(JSON.parse(cleanup[0]![1]!.body as string)).toEqual({ connectionId: 'original-connection' });
    expect(live.connected).toBe(false);
  });
  it('retains a failed presence publication across successful polls until publication recovers', async () => {
    let resolvePoll!: (response: Response) => void;
    let polls = 0; let failPresence = true;
    const live = new BoardLiveSource({ ...scope, fetch: vi.fn<typeof fetch>().mockImplementation(async (url, init) => {
      if (String(url).endsWith('/connect')) return Response.json({ connectionId: 'connection', revision: 3, epoch, root: update, content: update });
      if (String(url).endsWith('/presence')) return failPresence ? new Response('{') : Response.json({ acknowledged: true });
      if (++polls === 1) return new Promise<Response>(resolve => { resolvePoll = resolve; });
      return pending(init?.signal);
    }) });
    try {
      await live.start(() => {}, () => {});
      await live.updatePresence({ cursor: { x: 1, y: 2 }, selection: [] });
      expect(live.presenceState.state).toBe('error');
      resolvePoll(Response.json({ revision: 3, epoch, presence: [], presenceVersion: 'roster-1' }));
      await vi.waitFor(() => expect(polls).toBe(2));
      expect(live.presenceState.state).toBe('error');
      failPresence = false;
      await live.updatePresence({ cursor: { x: 1, y: 2 }, selection: [] });
      expect(live.presenceState).toEqual({ state: 'ready', participants: [] });
    } finally { live.dispose(); }
  });
  it('delivers server titles in revision order and ignores duplicate metadata', async () => {
    const metadata = vi.fn(); let calls = 0;
    const live = new BoardLiveSource({ ...scope, onLiveMetadata: metadata, fetch: vi.fn<typeof fetch>().mockImplementation(async (_url, init) => {
      calls++;
      if (calls <= 3) return Response.json({ connectionId: 'connection', revision: calls === 1 ? 3 : 4, title: calls === 1 ? 'Original' : calls === 2 ? 'Renamed' : 'Stale duplicate', epoch, root: update, content: update });
      return pending(init?.signal);
    }) });
    await live.start(() => {}, () => {});
    await vi.waitFor(() => expect(calls).toBe(4));
    expect(metadata.mock.calls).toEqual([[{ title: 'Original', revision: 3 }], [{ title: 'Renamed', revision: 4 }]]);
    live.dispose();
  });
  it('delivers one complete pair and aborts the held poll on disposal', async () => {
    let pollSignal: AbortSignal | null | undefined;
    const receive = vi.fn(); const disconnect = vi.fn();
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async (url, init) => {
      if (String(url).endsWith('/connect')) return Response.json({ connectionId: 'connection', revision: 3, epoch, root: update, content: update });
      if (String(url).endsWith('/disconnect')) return Response.json({ acknowledged: true });
      pollSignal = init?.signal; return pending(pollSignal);
    });
    const live = new BoardLiveSource({ ...scope, fetch: fetcher });
    await live.start(receive, disconnect);
    expect(receive.mock.calls.map(([id]) => id)).toEqual(['root', 'content']);
    expect(live.connected).toBe(true);
    live.dispose(); expect(pollSignal?.aborted).toBe(true);
    await Promise.resolve(); expect(disconnect).not.toHaveBeenCalled();
  });
  it('quarantines writes after a network interruption and does not automatically reopen', async () => {
    const disconnected = vi.fn();
    const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({ connectionId: 'connection', revision: 3, epoch, root: update, content: update })).mockRejectedValue(new Error('offline'));
    const live = new BoardLiveSource({ ...scope, fetch: fetcher });
    await live.start(() => {}, disconnected);
    await vi.waitFor(() => expect(disconnected).toHaveBeenCalledOnce());
    expect(() => live.writeHeaders('operation')).toThrow();
    await expect(live.start(() => {}, disconnected)).rejects.toThrow('already started');
    expect(fetcher).toHaveBeenCalledTimes(2); live.dispose();
  });
  it('rejects a snapshot from another epoch before delivering either document', async () => {
    const receive = vi.fn();
    const live = new BoardLiveSource({ ...scope, fetch: vi.fn<typeof fetch>().mockResolvedValue(Response.json({ connectionId: 'connection', revision: 3, epoch: 'other', root: update, content: update })) });
    await expect(live.start(receive, () => {})).rejects.toThrow(); expect(receive).not.toHaveBeenCalled(); live.dispose();
  });
  it('discards an in-flight snapshot after the runtime generation changes', async () => {
    let current = true; const receive = vi.fn();
    const live = new BoardLiveSource({ ...scope, isCurrent: () => current, fetch: vi.fn<typeof fetch>().mockImplementation(async () => { current = false; return Response.json({ connectionId: 'connection', revision: 3, epoch, root: update, content: update }); }) });
    await expect(live.start(receive, () => {})).rejects.toThrow(); expect(receive).not.toHaveBeenCalled(); live.dispose();
  });
  it('discards older and duplicate snapshots without applying their content', async () => {
    const receive = vi.fn(); let calls = 0;
    const live = new BoardLiveSource({ ...scope, fetch: vi.fn<typeof fetch>().mockImplementation(async (_url, init) => {
      calls++;
      if (calls <= 3) return Response.json({ connectionId: 'connection', revision: calls === 2 ? 2 : 3, epoch, root: update, content: update });
      return pending(init?.signal);
    }) });
    await live.start(receive, () => {});
    await vi.waitFor(() => expect(calls).toBe(4));
    expect(receive).toHaveBeenCalledTimes(2); live.dispose();
  });
  it('validates both native updates before applying either member of the pair', async () => {
    const receive = vi.fn();
    const live = new BoardLiveSource({ ...scope, fetch: vi.fn<typeof fetch>().mockResolvedValue(Response.json({ connectionId: 'connection', revision: 3, epoch, root: update, content: btoa('broken') })) });
    await expect(live.start(receive, () => {})).rejects.toThrow();
    expect(receive).not.toHaveBeenCalled(); live.dispose();
  });

});
