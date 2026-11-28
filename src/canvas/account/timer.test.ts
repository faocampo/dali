import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { decodeTimer, deliverTimer, installTimer, timerRemaining } from './timer';

const idle = { epoch: 'synthetic-epoch', serverNow: 1000, revision: 0, timer: null };
const running = { ...idle, revision: 1, timer: { id: 'synthetic-timer', state: 'running' as const, originalDurationMs: 300000, remainingMs: 300000, endsAt: 301000, updatedAt: 1000 } };
const flush = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); };
let dispose: (() => void) | undefined;
beforeEach(() => {
  vi.useFakeTimers();
  const window = Object.assign(new EventTarget(), { setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval });
  vi.stubGlobal('window', window);
});
afterEach(() => { dispose?.(); dispose = undefined; vi.unstubAllGlobals(); vi.useRealTimers(); });
it('@08-02 failed controls are not retried during refresh and require a new deliberate action', async () => {
  const writes: unknown[] = [];
  vi.stubGlobal('fetch', vi.fn(async (_url, init) => {
    if (init?.method === 'POST') { writes.push(JSON.parse(init.body)); return new Response('{}', { status: 409 }); }
    return new Response(JSON.stringify(idle));
  }));
  const controller = installTimer({ boardId: 'board', accountId: 'account', epoch: idle.epoch, isCurrent: () => true, canWrite: () => true }); dispose = controller.dispose;
  await flush(); await controller.start();
  expect(writes).toHaveLength(1); expect(controller.get().message).toContain('timer changed');
  await vi.advanceTimersByTimeAsync(5000);
  expect(writes).toHaveLength(1);
  await controller.start(); expect(writes).toHaveLength(2);
  expect((writes[0] as { operationId: string }).operationId).not.toBe((writes[1] as { operationId: string }).operationId);
});
it('@08-02 live timer delivery is isolated by account board epoch and revision', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(idle))));
  const controller = installTimer({ boardId: 'board', accountId: 'account', epoch: idle.epoch, isCurrent: () => true, canWrite: () => false }); dispose = controller.dispose;
  await flush();
  deliverTimer('other', 'account', running); deliverTimer('board', 'other', running);
  expect(controller.get().snapshot?.timer).toBeNull();
  deliverTimer('board', 'account', running);
  expect(controller.get().snapshot).toEqual(running);
  deliverTimer('board', 'account', idle);
  expect(controller.get().snapshot?.revision).toBe(1);
  await controller.command('stop'); expect(fetch).toHaveBeenCalledTimes(1);
});
it('@08-02 malformed live timer payloads cannot become authoritative', () => {
  expect(() => decodeTimer({ ...running, timer: { ...running.timer, remainingMs: -1 } }, idle.epoch)).toThrow();
  expect(() => decodeTimer(running, 'other')).toThrow();
  expect(() => decodeTimer({ ...running, revision: 1.5 }, idle.epoch)).toThrow();
});

it('@08-03 delayed reads cannot rewind a newer timer sample', async () => {
  let resolve!: (response: Response) => void;
  vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(done => { resolve = done; })));
  const controller = installTimer({ boardId: 'board', accountId: 'account', epoch: idle.epoch, isCurrent: () => true, canWrite: () => true }); dispose = controller.dispose;
  deliverTimer('board', 'account', { ...running, serverNow: 3000, timer: { ...running.timer, remainingMs: 298000 } });
  resolve(new Response(JSON.stringify(running))); await flush();
  expect(controller.get().snapshot?.serverNow).toBe(3000);
  deliverTimer('board', 'account', running);
  expect(controller.get().snapshot?.serverNow).toBe(3000);
});
it('@08-03 an uncertain response is reconciled by its exact receipt without repeating the command', async () => {
  let sent: { operationId: string; tabId: string } | undefined;
  let writes = 0; const receiptUrls: string[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url, init) => {
    if (init?.method === 'POST') { writes++; sent = JSON.parse(init.body); throw new Error('Synthetic response lost after commit'); }
    if (String(url).includes('/receipts/')) { receiptUrls.push(String(url)); return new Response(JSON.stringify({ status: 'confirmed', result: { ...running, operationId: sent!.operationId, acknowledged: true } })); }
    return new Response(JSON.stringify(sent ? running : idle));
  }));
  const controller = installTimer({ boardId: 'board', accountId: 'account', epoch: idle.epoch, isCurrent: () => true, canWrite: () => true }); dispose = controller.dispose;
  await flush(); await controller.start(); await flush();
  expect(writes).toBe(1); expect(receiptUrls).toHaveLength(1);
  expect(receiptUrls[0]).toContain(sent!.operationId); expect(receiptUrls[0]).toContain(sent!.tabId);
  expect(controller.get().snapshot?.timer?.id).toBe(running.timer.id);
});
it('@08-03 revocation clears timer state and stops reads until a fresh authorized lifetime', async () => {
  let denied = false;
  const fetcher = vi.fn(async () => denied ? new Response('{}', { status: 404 }) : new Response(JSON.stringify(running)));
  vi.stubGlobal('fetch', fetcher);
  const controller = installTimer({ boardId: 'board', accountId: 'account', epoch: idle.epoch, isCurrent: () => true, canWrite: () => true }); dispose = controller.dispose;
  await flush(); denied = true; await vi.advanceTimersByTimeAsync(1000);
  expect(controller.get().snapshot).toBeUndefined(); expect(controller.get().connected).toBe(false);
  const calls = fetcher.mock.calls.length;
  await vi.advanceTimersByTimeAsync(5000); await controller.command('stop');
  expect(fetcher).toHaveBeenCalledTimes(calls);
});

it('@08-03 offline time uses a monotonic sample despite wall-clock changes and never sends controls', async () => {
  let clock = 100;
  const fetcher = vi.fn(async () => new Response(JSON.stringify(running)));
  vi.stubGlobal('fetch', fetcher);
  const controller = installTimer({ boardId: 'board', accountId: 'account', epoch: idle.epoch, isCurrent: () => true, canWrite: () => true, monotonic: () => clock }); dispose = controller.dispose;
  await flush(); window.dispatchEvent(new Event('offline'));
  vi.setSystemTime(new Date('2040-01-01')); clock += 5000;
  expect(timerRemaining(controller.get(), clock)).toBe(295000);
  await controller.command('stop'); await vi.advanceTimersByTimeAsync(3000);
  expect(fetcher).toHaveBeenCalledTimes(1); expect(controller.get().connected).toBe(false);
  window.dispatchEvent(new Event('online')); await flush();
  expect(controller.get().connected).toBe(true); expect(fetcher).toHaveBeenCalledTimes(2);
});
it('@08-03 missing receipts preserve uncertainty and require deliberate new intent', async () => {
  let writes = 0;
  vi.stubGlobal('fetch', vi.fn(async (url, init) => {
    if (init?.method === 'POST') { writes++; throw new Error('Synthetic request lost before commit'); }
    return new Response(JSON.stringify(String(url).includes('/receipts/') ? { status: 'unknown' } : idle));
  }));
  const controller = installTimer({ boardId: 'board', accountId: 'account', epoch: idle.epoch, isCurrent: () => true, canWrite: () => true }); dispose = controller.dispose;
  await flush(); await controller.start(); await flush(); await vi.advanceTimersByTimeAsync(3000);
  expect(writes).toBe(1); expect(controller.get().message).toContain('unconfirmed');
  await controller.start(); expect(writes).toBe(2);
});
it('@08-03 disposing a lifetime clears protected state and ignores held responses', async () => {
  let resolve!: (response: Response) => void;
  vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(done => { resolve = done; })));
  const controller = installTimer({ boardId: 'board', accountId: 'account', epoch: idle.epoch, isCurrent: () => true, canWrite: () => true }); dispose = controller.dispose;
  deliverTimer('board', 'account', running); controller.dispose(); resolve(new Response(JSON.stringify(running))); await flush();
  expect(controller.get().snapshot).toBeUndefined(); expect(controller.get().connected).toBe(false);
});

it('@08-03 returning to a visible tab resamples before enabling commands', async () => {
  const document = Object.assign(new EventTarget(), { visibilityState: 'visible' }); vi.stubGlobal('document', document);
  let resolve: ((response: Response) => void) | undefined;
  vi.stubGlobal('fetch', vi.fn(async () => resolve === undefined ? new Response(JSON.stringify(running)) : new Promise<Response>(done => { resolve = done; })));
  const controller = installTimer({ boardId: 'board', accountId: 'account', epoch: idle.epoch, isCurrent: () => true, canWrite: () => true }); dispose = controller.dispose;
  await flush(); resolve = () => {};
  document.dispatchEvent(new Event('visibilitychange'));
  expect(controller.get().connected).toBe(false);
  await controller.command('stop'); expect(fetch).toHaveBeenCalledTimes(2);
  resolve(new Response(JSON.stringify({ ...running, serverNow: 5000, timer: { ...running.timer, remainingMs: 296000 } }))); await flush();
  expect(controller.get().connected).toBe(true); expect(controller.get().snapshot?.serverNow).toBe(5000);
});
it('@08-03 a new recovery epoch clears the previous board lifetime', async () => {
  let epoch = idle.epoch;
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ ...running, epoch }))));
  const controller = installTimer({ boardId: 'board', accountId: 'account', epoch: idle.epoch, isCurrent: () => true, canWrite: () => true }); dispose = controller.dispose;
  await flush(); epoch = 'new-epoch'; await vi.advanceTimersByTimeAsync(1000);
  expect(controller.get().snapshot).toBeUndefined(); expect(controller.get().connected).toBe(false);
});
it('@08-05 completion cues occur once per observed identity and never replay after reconnect or late join', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(idle))));
  const controller = installTimer({ boardId: 'board', accountId: 'account', epoch: idle.epoch, isCurrent: () => true, canWrite: () => true }); dispose = controller.dispose;
  await flush();
  const expired = { ...running, serverNow: 301000, timer: { ...running.timer, state: 'expired' as const, remainingMs: 0 } };
  deliverTimer('board', 'account', expired);
  expect(controller.get().completionId).toBeUndefined();
  const next = { ...running, revision: 2, serverNow: 302000, timer: { ...running.timer, id: 'next', endsAt: 602000 } };
  deliverTimer('board', 'account', next);
  deliverTimer('board', 'account', { ...next, serverNow: 602000, timer: { ...next.timer, state: 'expired', remainingMs: 0 } });
  expect(controller.get().completionId).toBe('next');
  const third = { ...next, revision: 3, serverNow: 603000, timer: { ...next.timer, id: 'third', endsAt: 903000 } };
  deliverTimer('board', 'account', third); window.dispatchEvent(new Event('offline')); window.dispatchEvent(new Event('online')); await flush();
  deliverTimer('board', 'account', { ...third, serverNow: 903000, timer: { ...third.timer, state: 'expired', remainingMs: 0 } });
  expect(controller.get().completionId).toBe('next');
});
it('@08-05 local zero and stopped timers never produce completion cues', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(running))));
  const controller = installTimer({ boardId: 'board', accountId: 'account', epoch: idle.epoch, isCurrent: () => true, canWrite: () => true, monotonic: () => 0 }); dispose = controller.dispose;
  await flush(); expect(timerRemaining(controller.get(), 400000)).toBe(0); expect(controller.get().completionId).toBeUndefined();
  deliverTimer('board', 'account', { ...running, revision: 2, timer: { ...running.timer, state: 'stopped', remainingMs: 0, endsAt: null } });
  expect(controller.get().completionId).toBeUndefined();
});
it('@08-05 reconciling an old start receipt cannot replay a completion that happened while disconnected', async () => {
  let operationId: string | undefined;
  vi.stubGlobal('fetch', vi.fn(async (url, init) => {
    if (init?.method === 'POST') { operationId = JSON.parse(init.body).operationId; throw new Error('Synthetic response lost'); }
    if (String(url).includes('/receipts/')) return new Response(JSON.stringify({ status: 'confirmed', result: { ...running, operationId, acknowledged: true } }));
    return new Response(JSON.stringify(operationId ? { ...running, serverNow: 301000, timer: { ...running.timer, state: 'expired', remainingMs: 0 } } : idle));
  }));
  const controller = installTimer({ boardId: 'board', accountId: 'account', epoch: idle.epoch, isCurrent: () => true, canWrite: () => true }); dispose = controller.dispose;
  await flush(); await controller.start(); await flush();
  expect(controller.get().snapshot?.timer?.state).toBe('expired'); expect(controller.get().completionId).toBeUndefined();
});
it('announces a newly observed shared start once, without replay on initial load or reconnection', async () => {
  let payload: typeof idle | typeof running = idle;
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(payload))));
  const controller = installTimer({ boardId: 'board', accountId: 'account', epoch: idle.epoch, isCurrent: () => true, canWrite: () => true }); dispose = controller.dispose;
  await flush();
  expect(controller.get().startedId).toBeUndefined();
  deliverTimer('board', 'account', running);
  expect(controller.get().startedId).toBe(running.timer.id);
  window.dispatchEvent(new Event('offline'));
  deliverTimer('board', 'account', { ...running, revision: 2, timer: { ...running.timer, id: 'offline-start' } });
  expect(controller.get().startedId).toBe(running.timer.id);
  payload = { ...running, revision: 2, timer: { ...running.timer, id: 'offline-start' } };
  window.dispatchEvent(new Event('online')); await flush();
  expect(controller.get().snapshot?.timer?.id).toBe('offline-start');
  expect(controller.get().startedId).toBe(running.timer.id);
});
it('does not announce an existing timer on late join', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(running))));
  const controller = installTimer({ boardId: 'board', accountId: 'account', epoch: idle.epoch, isCurrent: () => true, canWrite: () => false }); dispose = controller.dispose;
  await flush();
  expect(controller.get().startedId).toBeUndefined();
});

it('retiring the board aborts the outstanding timer projection', async () => {
  const fetcher = vi.fn<typeof fetch>().mockImplementation(async (_url, init) =>
    new Promise<Response>((_resolve, reject) => {
      init!.signal!.addEventListener('abort', () => reject(init!.signal!.reason), { once: true });
    }));
  vi.stubGlobal('fetch', fetcher);
  const controller = installTimer({ boardId: 'board', accountId: 'account', epoch: idle.epoch, isCurrent: () => true, canWrite: () => true });
  const request = fetcher.mock.calls[0]![1]!;
  expect(request.keepalive).toBe(true);
  expect(request.signal?.aborted).toBe(false);
  controller.dispose();
  await flush();
  expect(request.signal?.aborted).toBe(true);
  expect(controller.get().connected).toBe(false);
  expect(fetcher).toHaveBeenCalledTimes(1);
});
