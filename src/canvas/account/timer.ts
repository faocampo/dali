export type TimerSnapshot = { epoch: string; serverNow: number; revision: number; timer: null | {
  id: string; state: 'running' | 'paused' | 'stopped' | 'expired'; originalDurationMs: number; remainingMs: number; endsAt: number | null; updatedAt: number;
} };
export type TimerView = { snapshot?: TimerSnapshot; sampledAt: number; connected: boolean; busy: boolean; completionId?: string; startedId?: string; message?: string };
type Options = { boardId: string; accountId: string; epoch: string; isCurrent(): boolean; canWrite(): boolean; monotonic?(): number };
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
  const now = options.monotonic ?? (() => performance.now());
  let state: TimerView = { sampledAt: now(), connected: false, busy: false };
  let disposed = false, revoked = false, reading = false, offlineState = false, serial = 0;
  let pendingOperation: string | undefined;
  const lifetime = new AbortController(), listeners = new Set<() => void>();
  const tabId = crypto.randomUUID();
  const completed = new Set<string>();
  const current = () => !disposed && !revoked && options.isCurrent();
  const emit = (next: Partial<TimerView>) => { if (current()) { state = { ...state, ...next }; listeners.forEach(listener => listener()); } };
  const headers = { 'X-Dali-Account': options.accountId, 'X-Dali-Request': '1', 'X-Dali-Recovery-Epoch': options.epoch, 'Content-Type': 'application/json' };
  const path = `/api/boards/${encodeURIComponent(options.boardId)}/timer`;
  const revoke = () => {
    emit({ snapshot: undefined, connected: false, busy: false, message: undefined });
    revoked = true; ++serial; pendingOperation = undefined; lifetime.abort();
  };
  const accept = (snapshot: TimerSnapshot, ownAction = false) => {
    const previous = state.snapshot;
    if (previous && (snapshot.revision < previous.revision || (snapshot.revision === previous.revision && snapshot.serverNow < previous.serverNow))) return;
    const expires = state.connected && previous?.timer?.state === 'running' && snapshot.timer?.state === 'expired' && previous.timer.id === snapshot.timer.id && !completed.has(snapshot.timer.id);
    const started = !ownAction && state.connected && !!previous && snapshot.timer?.state === 'running' && snapshot.timer.id !== previous.timer?.id;
    if (expires) completed.add(snapshot.timer!.id);
    emit({ snapshot, sampledAt: now(), connected: true, ...(expires ? { completionId: snapshot.timer!.id } : {}), ...(started ? { startedId: snapshot.timer!.id } : {}) });
  };
  const signal = () => AbortSignal.any([lifetime.signal, AbortSignal.timeout(10000)]);
  const reconcile = async () => {
    const operationId = pendingOperation;
    if (!operationId || !current()) return;
    const response = await fetch(`${path}/receipts/${encodeURIComponent(operationId)}?tabId=${encodeURIComponent(tabId)}&epoch=${encodeURIComponent(options.epoch)}`, {
      headers, credentials: 'same-origin', cache: 'no-store', signal: signal(),
    });
    if ([401, 403, 404, 409].includes(response.status)) { revoke(); return; }
    if (!response.ok) throw new Error('Timer update unconfirmed.');
    const receipt = await response.json();
    if (!current() || pendingOperation !== operationId) return;
    if (receipt.status === 'confirmed' && receipt.result?.operationId === operationId && receipt.result?.acknowledged === true) {
      decodeTimer(receipt.result, options.epoch);
      pendingOperation = undefined; emit({ connected: false, message: undefined });
    } else if (receipt.status === 'unknown') {
      pendingOperation = undefined;
      emit({ message: 'Timer update unconfirmed. Review the current timer before trying again.' });
    } else throw new Error('Invalid timer receipt');
  };
  const read = async () => {
    if (!current() || offlineState || reading || state.busy) return;
    reading = true; const turn = ++serial;
    try {
      if (pendingOperation) await reconcile();
      if (!current()) return;
      // WebKit can retire a document's loader before pagehide disposes this controller.
      // Allow its final read to settle during navigation, still bounded by the scope signal.
      const response = await fetch(path, { headers, credentials: 'same-origin', cache: 'no-store', keepalive: true, signal: signal() });
      if ([401, 403, 404, 409].includes(response.status)) { revoke(); return; }
      if (!response.ok) throw new Error('Timer unavailable');
      const payload = await response.json();
      if (typeof payload?.epoch === 'string' && payload.epoch !== options.epoch) { revoke(); return; }
      const snapshot = decodeTimer(payload, options.epoch);
      if (turn === serial) accept(snapshot);
    } catch { if (turn === serial) emit({ connected: false }); }
    finally { reading = false; }
  };
  const command = async (action: TimerCommand, durationMs?: number) => {
    if (!current() || !options.canWrite() || !state.connected || state.busy || pendingOperation || !state.snapshot) return;
    ++serial; emit({ busy: true, message: undefined });
    const input = { operationId: crypto.randomUUID(), tabId, epoch: options.epoch, expectedRevision: state.snapshot.revision, action, ...(['start', 'adjust'].includes(action) ? { durationMs } : {}) };
    pendingOperation = input.operationId;
    try {
      const response = await fetch(path + '/actions', { method: 'POST', headers, credentials: 'same-origin', body: JSON.stringify(input), signal: signal() });
      if (!response.ok) {
        if (response.status >= 400 && response.status < 500) pendingOperation = undefined;
        throw new Error(response.status === 409 ? 'The timer changed. Review the latest time and try again.' : 'Timer update unconfirmed. Check its status before trying again.');
      }
      const payload = await response.json();
      if (typeof payload?.epoch === 'string' && payload.epoch !== options.epoch) { revoke(); return; }
      const snapshot = decodeTimer(payload, options.epoch);
      accept(snapshot, true); pendingOperation = undefined;
    } catch (error) { emit({ connected: false, message: error instanceof Error && error.message === 'The timer changed. Review the latest time and try again.' ? error.message : 'Timer update unconfirmed. Reconnecting to check its status.' }); }
    finally { emit({ busy: false }); void read(); }
  };
  const receive = (boardId: string, accountId: string, snapshot: TimerSnapshot) => {
    if (!current() || offlineState || pendingOperation || state.busy || boardId !== options.boardId || accountId !== options.accountId || snapshot.epoch !== options.epoch || snapshot.revision < (state.snapshot?.revision ?? 0)) return;
    ++serial; accept(snapshot);
  };
  deliveries.add(receive);
  const offline = () => { offlineState = true; ++serial; emit({ connected: false }); };
  const online = () => { offlineState = false; void read(); };
  const visibility = () => { if (typeof document !== 'undefined' && document.visibilityState === 'visible') { ++serial; emit({ connected: false }); void read(); } };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', visibility);
  window.addEventListener('offline', offline); window.addEventListener('online', online);
  const interval = window.setInterval(() => { void read(); }, 1000);
  void read();
  return { get: () => state, subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; }, start: (durationMs = 300000) => command('start', durationMs), command,
    dispose() { state = { sampledAt: now(), connected: false, busy: false }; pendingOperation = undefined; disposed = true; if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', visibility); deliveries.delete(receive); lifetime.abort(); clearInterval(interval); window.removeEventListener('offline', offline); window.removeEventListener('online', online); listeners.clear(); } };
}

export function timerRemaining(view: TimerView, monotonicNow = performance.now()) {
  const timer = view.snapshot?.timer;
  return timer?.state === 'running' ? Math.max(0, timer.remainingMs - Math.max(0, monotonicNow - view.sampledAt)) : timer?.remainingMs ?? 0;
}
export function formatTimer(ms: number) {
  const seconds = Math.ceil(ms / 1000), hours = Math.floor(seconds / 3600);
  return (hours ? `${hours}:` : '') + `${Math.floor(seconds / 60) % 60}`.padStart(2, '0') + ':' + `${seconds % 60}`.padStart(2, '0');
}
