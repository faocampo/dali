export type TimerSnapshot = { epoch: string; serverNow: number; revision: number; timer: null | {
  id: string; state: 'running' | 'paused' | 'stopped' | 'expired'; originalDurationMs: number; remainingMs: number; endsAt: number | null; updatedAt: number;
} };
export type TimerView = { snapshot?: TimerSnapshot; sampledAt: number; connected: boolean; busy: boolean; message?: string };
type Options = { boardId: string; accountId: string; epoch: string; isCurrent(): boolean; canWrite(): boolean };
export function decodeTimer(value: unknown, epoch: string): TimerSnapshot {
  const v = value as TimerSnapshot;
  if (!v || v.epoch !== epoch || !Number.isSafeInteger(v.serverNow) || !Number.isSafeInteger(v.revision) || v.revision < 0 ||
    (v.timer !== null && (!v.timer || typeof v.timer.id !== 'string' || !['running', 'paused', 'stopped', 'expired'].includes(v.timer.state) ||
      !Number.isSafeInteger(v.timer.remainingMs) || v.timer.remainingMs < 0 || v.timer.remainingMs > 86400000 ||
      !Number.isSafeInteger(v.timer.originalDurationMs) || v.timer.originalDurationMs < 1000 || v.timer.originalDurationMs > 86400000 ||
      (v.timer.state === 'running' && !Number.isSafeInteger(v.timer.endsAt))))) throw new Error('Invalid timer state');
  return v;
}
const deliveries = new Set<(boardId: string, accountId: string, snapshot: TimerSnapshot) => void>();
export function deliverTimer(boardId: string, accountId: string, snapshot: TimerSnapshot) {
  deliveries.forEach(listener => listener(boardId, accountId, snapshot));
}
export type TimerCommand = 'start' | 'pause' | 'resume' | 'adjust' | 'add-minute' | 'stop' | 'restart';
/** One owned account/board lifetime; no queued mutations or automatic command retries. */
export function installTimer(options: Options) {
  let state: TimerView = { sampledAt: performance.now(), connected: false, busy: false };
  let disposed = false, reading = false, serial = 0;
  const lifetime = new AbortController(), listeners = new Set<() => void>();
  const tabId = crypto.randomUUID();
  const current = () => !disposed && options.isCurrent();
  const emit = (next: Partial<TimerView>) => { if (current()) { state = { ...state, ...next }; listeners.forEach(listener => listener()); } };
  const headers = { 'X-Dali-Account': options.accountId, 'X-Dali-Request': '1', 'X-Dali-Recovery-Epoch': options.epoch, 'Content-Type': 'application/json' };
  const path = `/api/boards/${encodeURIComponent(options.boardId)}/timer`;
  const read = async () => {
    if (!current() || reading || state.busy) return;
    reading = true; const turn = ++serial;
    try {
      const response = await fetch(path, { headers, credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.any([lifetime.signal, AbortSignal.timeout(10000)]) });
      if (!response.ok) throw new Error('Timer unavailable');
      const snapshot = decodeTimer(await response.json(), options.epoch);
      if (turn === serial) emit({ snapshot, sampledAt: performance.now(), connected: true });
    } catch { if (turn === serial) emit({ connected: false }); }
    finally { reading = false; }
  };
  const command = async (action: TimerCommand, durationMs?: number) => {
    if (!current() || !options.canWrite() || !state.connected || state.busy || !state.snapshot) return;
    ++serial; emit({ busy: true, message: undefined });
    const input = { operationId: crypto.randomUUID(), tabId, epoch: options.epoch, expectedRevision: state.snapshot.revision, action, ...(['start', 'adjust'].includes(action) ? { durationMs } : {}) };
    try {
      const response = await fetch(path + '/actions', { method: 'POST', headers, credentials: 'same-origin', body: JSON.stringify(input), signal: AbortSignal.any([lifetime.signal, AbortSignal.timeout(10000)]) });
      if (!response.ok) throw new Error(response.status === 409 ? 'The timer changed. Review the latest time and try again.' : 'Timer update unconfirmed. Check its status before trying again.');
      const snapshot = decodeTimer(await response.json(), options.epoch);
      emit({ snapshot, sampledAt: performance.now(), connected: true });
    } catch (error) { emit({ connected: false, message: error instanceof Error ? error.message : 'Timer update unconfirmed.' }); }
    finally { emit({ busy: false }); void read(); }
  };
  const receive = (boardId: string, accountId: string, snapshot: TimerSnapshot) => {
    if (!current() || state.busy || boardId !== options.boardId || accountId !== options.accountId || snapshot.epoch !== options.epoch || snapshot.revision < (state.snapshot?.revision ?? 0)) return;
    ++serial; emit({ snapshot, sampledAt: performance.now(), connected: true });
  };
  deliveries.add(receive);
  const offline = () => { ++serial; emit({ connected: false }); };
  window.addEventListener('offline', offline); window.addEventListener('online', read);
  const interval = window.setInterval(() => { void read(); }, 1000);
  void read();
  return { get: () => state, subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; }, start: (durationMs = 300000) => command('start', durationMs), command,
    dispose() { disposed = true; deliveries.delete(receive); lifetime.abort(); clearInterval(interval); window.removeEventListener('offline', offline); window.removeEventListener('online', read); listeners.clear(); } };
}

export function timerRemaining(view: TimerView) {
  const timer = view.snapshot?.timer;
  return timer?.state === 'running' ? Math.max(0, timer.remainingMs - (performance.now() - view.sampledAt)) : timer?.remainingMs ?? 0;
}
export function formatTimer(ms: number) {
  const seconds = Math.ceil(ms / 1000), hours = Math.floor(seconds / 3600);
  return (hours ? `${hours}:` : '') + `${Math.floor(seconds / 60) % 60}`.padStart(2, '0') + ':' + `${seconds % 60}`.padStart(2, '0');
}
