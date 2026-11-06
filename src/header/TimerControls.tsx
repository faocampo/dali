import { createPortal } from 'react-dom';
import { MenuIcon } from './MenuIcon';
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
  const [durationParts, setDurationParts] = useState(['0', '5', '0']);
  const [fullscreenRoot, setFullscreenRoot] = useState<Element | null>(null);
  const [position, setPosition] = useState({ left: 16, top: 64 });
  const [, tick] = useState(0);
  const [sound, setSound] = useState(false), [soundReady, setSoundReady] = useState(false), [soundMessage, setSoundMessage] = useState('');
  const [highlight, setHighlight] = useState(false);
  const audio = useRef<AudioContext>(), audioGeneration = useRef(0);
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
  useEffect(() => { const changed = () => { setFullscreenRoot(document.fullscreenElement); setOpen(false); }; document.addEventListener('fullscreenchange', changed); return () => document.removeEventListener('fullscreenchange', changed); }, []);
  useEffect(() => { const id = setInterval(() => tick(value => value + 1), 250); return () => clearInterval(id); }, []);
  useEffect(() => { if (open) setRemainingSeconds(String(Math.max(1, Math.ceil(timerRemaining(view) / 1000)))); }, [open, view.snapshot?.timer?.id]);
  useEffect(() => {
    if (!open) return;
    const place = () => { const bounds = trigger.current?.getBoundingClientRect(); if (bounds) setPosition({ left: Math.max(16, Math.min(bounds.right - 320, window.innerWidth - Math.min(320, window.innerWidth - 32) - 16)), top: Math.min(bounds.bottom + 8, Math.max(16, window.innerHeight - 160)) }); };
    place(); window.addEventListener('resize', place);
    const close = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) { setOpen(false); trigger.current?.focus(); } };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.stopPropagation(); setOpen(false); trigger.current?.focus(); } };
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', escape, true);
    return () => { window.removeEventListener('resize', place); document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape, true); };
  }, [open]);
  if (!scope || scope.phase !== 'active' || scope.boardId !== board.summary.id || (!scope.canWrite && !view.snapshot?.timer)) return null;
  const timer = view.snapshot?.timer;
  const disabled = !view.connected || view.busy || !scope.canWrite;
  const active = timer?.state === 'running' || timer?.state === 'paused';
  const duration = Number(remainingSeconds) * 1000;
  const validDuration = remainingSeconds.trim() !== '' && Number.isSafeInteger(duration) && duration >= 1000 && duration <= 86400000;
  const startDuration = (Number(durationParts[0]) * 3600 + Number(durationParts[1]) * 60 + Number(durationParts[2])) * 1000;
  const validStart = durationParts.every(part => /^\d+$/.test(part)) && Number(durationParts[0]) <= 24 && Number(durationParts[1]) < 60 && Number(durationParts[2]) < 60 && startDuration >= 1000 && startDuration <= 86400000;
  const atLimit = timerRemaining(view) > 86340000;
  const label = timer?.state === 'expired' ? 'Time’s up' : timer?.state === 'stopped' ? 'Timer stopped' : timer ? formatTimer(timerRemaining(view)) : 'Timer';
  const content = <div className={`shared-timer${fullscreenRoot ? ' shared-timer--fullscreen' : ''}${highlight ? ' shared-timer--completed' : ''}`} ref={root} onPointerDown={event => event.stopPropagation()}>
    <button className="shared-timer__trigger" ref={trigger} aria-label={timer ? `Timer: ${label}` : 'Timer'} title={label} aria-expanded={open} aria-controls="shared-timer-controls" onClick={() => setOpen(value => !value)}>
      <MenuIcon name="timer" />
      <span>{label}</span><span className="shared-timer__connection" title={!view.connected ? 'Connection lost. Countdown is estimated until reconnected.' : undefined} aria-label={!view.connected ? 'Connection unavailable' : undefined}>{!view.connected ? '!' : ''}</span>
    </button>
    <span className="shared-timer__announcement" role="status">{timer?.state === 'expired' ? 'Time’s up' : timer?.state === 'stopped' ? 'Timer stopped' : timer?.state === 'paused' ? 'Timer paused' : ''}</span>
    {open && <section id="shared-timer-controls" className="shared-timer__popover" style={{ left: position.left, top: position.top, maxHeight: `calc(100dvh - ${position.top + 16}px)` }} aria-label="Timer controls">
      <div className="shared-timer__heading"><strong>Timer</strong><button aria-label="Close timer controls" onClick={() => { setOpen(false); trigger.current?.focus(); }}><MenuIcon name="close" /></button></div>
      {!view.snapshot ? <p role="status">Loading timer…</p> : timer ? <p className="shared-timer__time">{label}</p> : <p>Choose a duration</p>}
      {!view.connected && <p className="shared-timer__warning" role="status">{timer ? 'Connection lost. Countdown is estimated until reconnected.' : 'Timer unavailable. Reconnecting…'}</p>}
      {timer?.state === 'paused' && <p className="shared-timer__state">Paused</p>}
      {view.message && <p role="status">{view.message}</p>}
      {view.snapshot && !timer && scope.canWrite && <form onSubmit={event => { event.preventDefault(); if (validStart && !disabled) void controller.current?.start(startDuration); }}>
        <div className="shared-timer__presets" aria-label="Duration presets">{[1, 5, 10, 15].map(minutes => <button key={minutes} type="button" disabled={disabled} aria-pressed={startDuration === minutes * 60000} onClick={() => setDurationParts(['0', String(minutes), '0'])}>{minutes} min</button>)}</div>
        <div className="shared-timer__duration">{['Hours', 'Minutes', 'Seconds'].map((label, index) => <label key={label}>{label}<input type="number" min="0" max={index === 0 ? 24 : 59} step="1" value={durationParts[index]} disabled={disabled} onChange={event => setDurationParts(parts => parts.map((part, i) => i === index ? event.target.value : part))} /></label>)}</div>
        {!validStart && <p role="status">Enter a duration between 1 second and 24 hours.</p>}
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
            <label>Remaining seconds<input type="number" min="1" max="86400" step="1" value={remainingSeconds} disabled={disabled} onChange={event => setRemainingSeconds(event.target.value)} /></label>
            <button disabled={disabled || !validDuration} type="submit">Apply</button>
          </form>
        </> : <button className="djai-primary" disabled={disabled} onClick={() => { void controller.current?.command('restart'); }}>Restart</button>}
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
