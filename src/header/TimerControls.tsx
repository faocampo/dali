import { createPortal } from 'react-dom';
import { MenuIcon } from './MenuIcon';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { getActiveAccessScope, subscribeAccessScope } from '../canvas/runtime';
import { formatTimer, installTimer, timerRemaining, type TimerView } from '../canvas/account/timer';
import type { BoardDescriptor } from '../boards/BoardLibrary';
import './timer.css';

let fullscreenTools: HTMLDivElement | null = null;
const fullscreenListeners = new Set<() => void>();
function updateFullscreenTools() {
  const element = document.fullscreenElement;
  const root = element?.classList.contains('djai-app') ? null : element;
  if (fullscreenTools?.parentElement !== root) {
    fullscreenTools?.remove();
    fullscreenTools = root ? document.createElement('div') : null;
    if (fullscreenTools && root) {
      fullscreenTools.className = 'board-tools board-tools--fullscreen';
      const hint = document.createElement('span');
      hint.className = 'fullscreen-exit-hint';
      hint.textContent = 'Press Esc to exit full screen';
      fullscreenTools.append(hint);
      root.append(fullscreenTools);
    }
  }
  fullscreenListeners.forEach(listener => listener());
}
function subscribeFullscreenTools(listener: () => void) {
  if (!fullscreenListeners.size) document.addEventListener('fullscreenchange', updateFullscreenTools);
  fullscreenListeners.add(listener); updateFullscreenTools();
  return () => {
    fullscreenListeners.delete(listener);
    if (!fullscreenListeners.size) { document.removeEventListener('fullscreenchange', updateFullscreenTools); fullscreenTools?.remove(); fullscreenTools = null; }
  };
}
/** Both tools retain their controllers while sharing one fullscreen portal root/listener. */
export function useBoardToolsPortal() { return useSyncExternalStore(subscribeFullscreenTools, () => fullscreenTools); }

type BoardTool = 'timer' | 'voting' | 'comments' | 'templates' | 'mockups' | 'diagrams' | 'gantt';
type ToolScope = { boardId: string; generation: number };
export function announceBoardTool(tool: BoardTool, scope: ToolScope) {
  window.dispatchEvent(new CustomEvent('dali:board-tool-open', { detail: { tool, boardId: scope.boardId, generation: scope.generation } }));
}
export function useBoardToolSlot(tool: BoardTool, boardId: string, generation: number | undefined, onYield: () => void) {
  const yieldAction = useRef(onYield); yieldAction.current = onYield;
  useEffect(() => {
    const opened = (event: Event) => {
      if (!(event instanceof CustomEvent)) return;
      const detail = event.detail as Partial<ToolScope & { tool: BoardTool }> | undefined, active = getActiveAccessScope();
      if (active?.phase === 'active' && active.boardId === boardId && active.generation === generation && detail?.boardId === boardId && detail.generation === generation && detail.tool !== tool && ['timer','voting','comments','templates','mockups','diagrams','gantt'].includes(detail.tool ?? '')) yieldAction.current();
    };
    window.addEventListener('dali:board-tool-open', opened);
    return () => window.removeEventListener('dali:board-tool-open', opened);
  }, [tool, boardId, generation]);
}

export function TimerControls({ board }: { board: BoardDescriptor }) {
  const scope = useSyncExternalStore(subscribeAccessScope, getActiveAccessScope);
  const controller = useRef<ReturnType<typeof installTimer>>(undefined);
  const [view, setView] = useState<TimerView>({ sampledAt: 0, connected: false, busy: false });
  const [open, setOpen] = useState(false);
  const [remainingMinutes, setRemainingMinutes] = useState('5');
  const [minutes, setMinutes] = useState('5');
  const [completionOpen, setCompletionOpen] = useState(false), [startNotice, setStartNotice] = useState(false);
  const fullscreenRoot = useBoardToolsPortal();
  useBoardToolSlot('timer', board.summary.id, scope?.generation, () => setOpen(false));
  useEffect(() => { if (open && scope?.phase === 'active') announceBoardTool('timer', scope); }, [open, scope?.generation]);
  const [position, setPosition] = useState({ left: 16, top: 64 });
  const [, tick] = useState(0);
  const [sound, setSound] = useState(false), [soundReady, setSoundReady] = useState(false), [soundMessage, setSoundMessage] = useState('');
  const [highlight, setHighlight] = useState(false);
  const audio = useRef<AudioContext>(undefined), audioGeneration = useRef(0);
  useEffect(() => {
    const key = `dali.timer.sound:${scope?.accountId ?? ''}`;
    try { setSound(localStorage.getItem(key) === 'true'); } catch { setSound(false); }
    setSoundReady(false); setSoundMessage(''); setHighlight(false); ++audioGeneration.current;
    return () => { ++audioGeneration.current; const context = audio.current; audio.current = undefined; if (context) void context.close().catch(() => {}); };
  }, [scope?.accountId, scope?.generation, board.summary.id]);
  const enableSound = async () => {
    const generation = ++audioGeneration.current;
    try {
      const context = audio.current ?? new AudioContext(); audio.current = context;
      await context.resume();
      if (generation !== audioGeneration.current) return;
      if (context.state !== 'running') throw new Error('Audio unavailable');
      setSound(true); setSoundReady(true); setSoundMessage('');
      try { localStorage.setItem(`dali.timer.sound:${scope?.accountId ?? ''}`, 'true'); } catch { /* Preference remains available for this tab. */ }
    } catch {
      if (generation !== audioGeneration.current) return;
      setSound(false); setSoundReady(false); setSoundMessage('Sound is unavailable. Allow audio in your browser, then try again.');
    }
  };
  useEffect(() => {
    if (!view.completionId) { setHighlight(false); return; }
    setCompletionOpen(true); setOpen(false);
    setHighlight(true); const timeout = setTimeout(() => setHighlight(false), 650);
    if (sound) {
      const context = audio.current;
      try {
        if (!context || context.state !== 'running') throw new Error('Audio unavailable');
        const oscillator = context.createOscillator(), gain = context.createGain();
        oscillator.frequency.value = 660;
        gain.gain.setValueAtTime(.08, context.currentTime); gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + .35);
        oscillator.connect(gain); gain.connect(context.destination);
        oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
        oscillator.start(); oscillator.stop(context.currentTime + .35);
      } catch { setSoundReady(false); setSoundMessage('Sound is unavailable. Allow audio in your browser, then try again.'); }
    }
    return () => clearTimeout(timeout);
  }, [view.completionId]);
  useEffect(() => {
    if (!view.startedId) return;
    setStartNotice(true);
    const timeout = setTimeout(() => setStartNotice(false), 6000);
    return () => clearTimeout(timeout);
  }, [view.startedId]);
  useEffect(() => {
    if (view.snapshot?.timer?.state !== 'expired') setCompletionOpen(false);
  }, [view.snapshot?.timer?.id, view.snapshot?.timer?.state]);
  useEffect(() => {
    if (!completionOpen) return;
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setCompletionOpen(false); event.stopImmediatePropagation(); } };
    document.addEventListener('keydown', escape, true);
    return () => document.removeEventListener('keydown', escape, true);
  }, [completionOpen]);
  const root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setOpen(false); setCompletionOpen(false); setStartNotice(false);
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
  useEffect(() => { if (open) setRemainingMinutes(String(Math.round(timerRemaining(view) / 600) / 100)); }, [open, view.snapshot?.timer?.id]);
  useEffect(() => {
    if (!open && !startNotice) return;
    const place = () => { const bounds = trigger.current?.getBoundingClientRect(); if (bounds) setPosition({ left: Math.max(16, Math.min(bounds.right - 320, window.innerWidth - Math.min(320, window.innerWidth - 32) - 16)), top: Math.min(bounds.bottom + 8, Math.max(16, window.innerHeight - 160)) }); };
    place(); window.addEventListener('resize', place);
    if (!open) return () => window.removeEventListener('resize', place);
    const close = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) { setOpen(false); trigger.current?.focus(); } };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.stopPropagation(); setOpen(false); trigger.current?.focus(); } };
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', escape, true);
    return () => { window.removeEventListener('resize', place); document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape, true); };
  }, [open, startNotice]);
  if (!scope || scope.phase !== 'active' || scope.boardId !== board.summary.id || (!scope.canWrite && !view.snapshot?.timer)) return null;
  const timer = view.snapshot?.timer;
  const disabled = !view.connected || view.busy || !scope.canWrite;
  const active = timer?.state === 'running' || timer?.state === 'paused';
  const duration = Math.round(Number(remainingMinutes) * 60000);
  const validDuration = remainingMinutes.trim() !== '' && Number.isSafeInteger(duration) && duration >= 1000 && duration <= 86400000;
  const startDuration = Math.round(Number(minutes) * 60000);
  const validStart = minutes.trim() !== '' && Number.isSafeInteger(startDuration) && startDuration >= 1000 && startDuration <= 86400000;
  const atLimit = timerRemaining(view) > 86340000;
  const label = active ? formatTimer(timerRemaining(view)) : 'Timer';
  const content = <div className={`shared-timer${fullscreenRoot ? ' shared-timer--fullscreen' : ''}${highlight ? ' shared-timer--completed' : ''}`} ref={root} onPointerDown={event => event.stopPropagation()}>
    <button className="shared-timer__trigger" ref={trigger} aria-label={active ? `Timer: ${label}` : 'Timer'} title={label} aria-expanded={open} aria-controls="shared-timer-controls" onClick={() => setOpen(value => !value)}>
      <MenuIcon name="timer" />
      {active && <span className="shared-timer__countdown">{label}</span>}<span className="shared-timer__connection" title={!view.connected ? 'Connection lost. Countdown is estimated until reconnected.' : undefined} aria-label={!view.connected ? 'Connection unavailable' : undefined}>{!view.connected ? '!' : ''}</span>
    </button>
    {startNotice && <div className="shared-timer__started" role="status" style={{ position: 'fixed', left: position.left, top: position.top }}><MenuIcon name="timer" /><span>A shared timer has started</span><button aria-label="Dismiss timer notification" onClick={() => setStartNotice(false)}><MenuIcon name="close" /></button></div>}
    {completionOpen && createPortal(<section className="timer-completion" aria-label="Timer finished" onPointerDown={event => event.stopPropagation()}>
      <button className="timer-completion__close" aria-label="Dismiss timer completion" onClick={() => setCompletionOpen(false)}><MenuIcon name="close" /></button>
      <span className="timer-completion__icon"><MenuIcon name="timer" /></span><h2>Time’s up</h2><p>The shared timer has finished.</p>
      <button className="djai-primary" onClick={() => setCompletionOpen(false)}>Got it</button>
    </section>, document.fullscreenElement ?? document.querySelector('.djai-canvas-area') ?? document.body)}
    <span className="shared-timer__announcement" role="status">{timer?.state === 'expired' ? 'Time’s up' : timer?.state === 'stopped' ? 'Timer stopped' : timer?.state === 'paused' ? 'Timer paused' : ''}</span>
    {open && <section id="shared-timer-controls" className="shared-timer__popover" style={{ left: position.left, top: position.top, maxHeight: `calc(100dvh - ${position.top + 16}px)` }} aria-label="Timer controls">
      <div className="shared-timer__heading"><strong>Timer</strong><button aria-label="Close timer controls" onClick={() => { setOpen(false); trigger.current?.focus(); }}><MenuIcon name="close" /></button></div>
      {!view.snapshot ? <p role="status">Loading timer…</p> : active ? <p className="shared-timer__time">{label}</p> : <p>{scope.canWrite ? 'Choose a duration' : 'No timer is running.'}</p>}
      {!view.connected && <p className="shared-timer__warning" role="status">{timer ? 'Connection lost. Countdown is estimated until reconnected.' : 'Timer unavailable. Reconnecting…'}</p>}
      {timer?.state === 'paused' && <p className="shared-timer__state">Paused</p>}
      {view.message && <p role="status">{view.message}</p>}
      {view.snapshot && !active && scope.canWrite && <form onSubmit={event => { event.preventDefault(); if (validStart && !disabled) void controller.current?.start(startDuration); }}>
        <label className="shared-timer__minutes">Minutes<input type="number" min="0.02" max="1440" step="any" value={minutes} disabled={disabled} onChange={event => setMinutes(event.target.value)} /></label>
        {!validStart && <p role="status">Enter minutes between 0.02 and 1440.</p>}
        <button className="djai-primary" type="submit" disabled={disabled || !validStart}>Start timer</button>
      </form>}
      {timer && scope.canWrite && <>
        {active ? <>
          <div className="shared-timer__actions">
            <button disabled={disabled} onClick={() => { void controller.current?.command(timer.state === 'paused' ? 'resume' : 'pause'); }}>{timer.state === 'paused' ? 'Resume' : 'Pause'}</button>
            <button disabled={disabled || atLimit} title={atLimit ? 'Maximum timer duration is 24 hours' : 'Add one minute'} aria-describedby={atLimit ? 'timer-duration-limit' : undefined} onClick={() => { void controller.current?.command('add-minute'); }}>+1 min</button>
            <button disabled={disabled} onClick={() => { void controller.current?.command('stop'); }}>Stop timer</button>
          </div>
          {atLimit && <p id="timer-duration-limit">Maximum timer duration is 24 hours.</p>}
          <form className="shared-timer__adjust" onSubmit={event => { event.preventDefault(); if (validDuration && !disabled) void controller.current?.command('adjust', duration); }}>
            <label>Remaining minutes<input type="number" min="0.02" max="1440" step="any" value={remainingMinutes} disabled={disabled} onChange={event => setRemainingMinutes(event.target.value)} /></label>
            <button disabled={disabled || !validDuration} type="submit">Apply</button>
          </form>
        </> : <button className="shared-timer__restart" disabled={disabled} onClick={() => { void controller.current?.command('restart'); }}>Restart previous timer</button>}
      </>}
      <div className="shared-timer__sound">
        <label><input type="checkbox" checked={sound} onChange={event => {
          if (event.target.checked) { void enableSound(); }
          else { ++audioGeneration.current; setSound(false); setSoundMessage(''); try { localStorage.setItem(`dali.timer.sound:${scope?.accountId ?? ''}`, 'false'); } catch { /* Tab preference still applies. */ } }
        }} />Completion sound</label>
        <small>Only for you</small>
        {sound && !soundReady && <button onClick={() => { void enableSound(); }}>Enable sound in this tab</button>}
        {soundMessage && <p role="status">{soundMessage}</p>}
      </div>
    </section>}
  </div>;
  return fullscreenRoot ? createPortal(content, fullscreenRoot) : content;
}
