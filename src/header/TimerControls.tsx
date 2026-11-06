import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { getActiveAccessScope, subscribeAccessScope } from '../canvas/runtime';
import { formatTimer, installTimer, timerRemaining, type TimerView } from '../canvas/account/timer';
import type { BoardDescriptor } from '../boards/BoardLibrary';
import './timer.css';

export function TimerControls({ board }: { board: BoardDescriptor }) {
  const scope = useSyncExternalStore(subscribeAccessScope, getActiveAccessScope);
  const controller = useRef<ReturnType<typeof installTimer>>();
  const [view, setView] = useState<TimerView>({ sampledAt: 0, connected: false, busy: false });
  const [open, setOpen] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState('300');
  const [, tick] = useState(0);
  const root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setOpen(false);
    setView({ sampledAt: performance.now(), connected: false, busy: false });
    if (!scope || scope.phase !== 'active' || scope.boardId !== board.summary.id) return;
    const matches = () => { const active = getActiveAccessScope(); return active?.phase === 'active' && active.generation === scope.generation && active.accountId === scope.accountId && active.boardId === board.summary.id; };
    const installed = installTimer({ boardId: board.summary.id, accountId: scope.accountId, epoch: board.recoveryEpoch,
      isCurrent: matches, canWrite: () => matches() && getActiveAccessScope()?.canWrite === true });
    controller.current = installed;
    const unsubscribe = installed.subscribe(() => setView(installed.get()));
    return () => { unsubscribe(); installed.dispose(); controller.current = undefined; };
  }, [scope?.accountId, scope?.generation, scope?.phase, scope?.canWrite, board.summary.id, board.recoveryEpoch]);
  useEffect(() => { const id = setInterval(() => tick(value => value + 1), 250); return () => clearInterval(id); }, []);
  useEffect(() => { if (open) setRemainingSeconds(String(Math.max(1, Math.ceil(timerRemaining(view) / 1000)))); }, [open, view.snapshot?.timer?.id]);
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.stopPropagation(); setOpen(false); trigger.current?.focus(); } };
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', escape, true);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape, true); };
  }, [open]);
  if (!scope || scope.phase !== 'active' || scope.boardId !== board.summary.id || (!scope.canWrite && !view.snapshot?.timer)) return null;
  const timer = view.snapshot?.timer;
  const disabled = !view.connected || view.busy || !scope.canWrite;
  const active = timer?.state === 'running' || timer?.state === 'paused';
  const duration = Number(remainingSeconds) * 1000;
  const validDuration = remainingSeconds.trim() !== '' && Number.isSafeInteger(duration) && duration >= 1000 && duration <= 86400000;
  const atLimit = timerRemaining(view) > 86340000;
  const label = timer?.state === 'expired' ? 'Time’s up' : timer?.state === 'stopped' ? 'Timer stopped' : timer ? formatTimer(timerRemaining(view)) : 'Timer';
  return <div className="shared-timer" ref={root}>
    <button className="shared-timer__trigger" ref={trigger} aria-label={timer ? `Timer: ${label}` : 'Timer'} title={label} aria-expanded={open} aria-controls="shared-timer-controls" onClick={() => setOpen(value => !value)}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M9 2h6M12 2v3M18 6l2-2M12 9v5l3 2"/><circle cx="12" cy="14" r="8"/></svg>
      <span>{label}</span>{!view.connected && <span title="Connection unavailable" aria-label="Connection unavailable">!</span>}
    </button>
    {open && <section id="shared-timer-controls" className="shared-timer__popover" aria-label="Timer controls">
      <strong>Timer</strong>
      {!view.snapshot ? <p role="status">Loading timer…</p> : timer ? <p className="shared-timer__time">{label}</p> : <p>5 minutes</p>}
      {!view.connected && <p role="status">Reconnecting… The countdown is estimated. Timer controls are unavailable.</p>}
      {view.message && <p role="status">{view.message}</p>}
      {!timer && scope.canWrite && <button className="djai-primary" disabled={!view.connected || view.busy} onClick={() => { void controller.current?.start(); }}>Start timer</button>}
      {timer && scope.canWrite && <>
        {active ? <>
          <div className="shared-timer__actions">
            <button disabled={disabled} onClick={() => { void controller.current?.command(timer.state === 'paused' ? 'resume' : 'pause'); }}>{timer.state === 'paused' ? 'Resume' : 'Pause'}</button>
            <button disabled={disabled || atLimit} title={atLimit ? 'Maximum timer duration is 24 hours' : 'Add one minute'} aria-describedby={atLimit ? 'timer-duration-limit' : undefined} onClick={() => { void controller.current?.command('add-minute'); }}>+1 min</button>
            <button disabled={disabled} onClick={() => { void controller.current?.command('stop'); }}>Stop timer</button>
          </div>
          {atLimit && <p id="timer-duration-limit">Maximum timer duration is 24 hours.</p>}
          <form className="shared-timer__adjust" onSubmit={event => { event.preventDefault(); if (validDuration && !disabled) void controller.current?.command('adjust', duration); }}>
            <label>Remaining seconds<input type="number" min="1" max="86400" step="1" value={remainingSeconds} disabled={disabled} onChange={event => setRemainingSeconds(event.target.value)} /></label>
            <button disabled={disabled || !validDuration} type="submit">Apply</button>
          </form>
        </> : <button className="djai-primary" disabled={disabled} onClick={() => { void controller.current?.command('restart'); }}>Restart</button>}
      </>}
    </section>}
  </div>;
}
