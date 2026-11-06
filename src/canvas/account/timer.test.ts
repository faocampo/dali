import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { decodeTimer, deliverTimer, installTimer } from './timer';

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
