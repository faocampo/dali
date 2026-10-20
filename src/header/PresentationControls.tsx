import { useEffect, useRef, useSyncExternalStore } from 'react';
import { getPresentation, subscribePresentation, startPresenting, joinPresentation, leavePresentation, cancelPresentation, retryPresentation, exitPresentationFullscreen } from '../canvas/account/presentation';
import './participants.css';

export function PresentationControls({ fullscreen = false, status = false }: { fullscreen?: boolean; status?: boolean }) {
  const view = useSyncExternalStore(subscribePresentation, getPresentation);
  const action = useRef<HTMLButtonElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const join = useRef<HTMLButtonElement>(null);
  const previous = useRef(view?.state);
  useEffect(() => {
    const wasEngaged = ['starting', 'joining', 'presenting', 'joined', 'exit-recovery'].includes(previous.current ?? '');
    const engaged = ['starting', 'joining', 'presenting', 'joined', 'exit-recovery'].includes(view?.state ?? '');
    if (fullscreen && engaged) action.current?.focus();
    // A missing view means protected content was replaced; that surface owns focus.
    if (view && !fullscreen && wasEngaged && !engaged && !document.fullscreenElement) {
      if (status && view.invitation) join.current?.focus();
      else if (!status) (start.current && !start.current.disabled ? start.current : document.querySelector<HTMLButtonElement>('.participants-trigger'))?.focus();
    }
    previous.current = view?.state;
  }, [fullscreen, status, view?.state]);
  if (!view) return null;
  const engaged = ['starting', 'joining', 'presenting', 'joined', 'exit-recovery'].includes(view.state);
  if (fullscreen !== engaged) return null;
  const conflict = view.invitation ? `${view.invitation.name} is already presenting. Join their presentation or wait until it ends.` : undefined;
  if (!fullscreen && !status) return view.canStart ? <div className="presentation-controls">
    <button ref={start} disabled={!!view.invitation} aria-describedby={conflict ? 'presentation-conflict' : undefined} onClick={() => { void startPresenting(); }}>Start presenting</button>
  </div> : null;
  if (status) return <>
    {view.invitation && <div className="presentation-controls presentation-invitation" role="group" aria-label="Presentation invitation">
      <span className="follow-status-name" tabIndex={0} title={`${view.invitation.name} is presenting`}><span className="participant-truncated">{view.invitation.name} is presenting</span><span className="participant-tooltip" aria-hidden="true">{view.invitation.name}</span></span>
      <button ref={join} aria-describedby="presentation-join-description" onClick={() => { void joinPresentation(view.invitation!.id); }}>Join</button>
      <small id="presentation-join-description">Join enters full screen and follows {view.invitation.name}.</small>
      {view.canStart && <small id="presentation-conflict">{conflict}</small>}
    </div>}
    {view.message && <div className="presentation-controls presentation-notice"><span id="presentation-message">{view.message}</span>
      {view.canRetry && <button aria-describedby="presentation-message" onClick={() => { void retryPresentation(); }}>Try again</button>}
    </div>}
  </>;
  return <div className={fullscreen ? 'presentation-controls presentation-fullscreen' : 'presentation-controls'}>
    <span id="presentation-mode-status" role="status" title={view.name}>{view.state === 'starting' ? 'Starting presentation…' : view.state === 'joining' ? 'Joining presentation…' :
      view.state === 'presenting' ? 'Presenting' : view.state === 'joined' ? `Following ${view.name || 'Participant'}` : view.message}</span>
    {view.state === 'starting' || view.state === 'joining' ? <button ref={action} aria-describedby="presentation-mode-status" onClick={cancelPresentation}>{view.state === 'starting' ? 'Cancel presentation start' : 'Cancel joining'}</button> :
      view.state === 'presenting' || view.state === 'joined' ? <button ref={action} onClick={() => leavePresentation()}>{view.state === 'presenting' ? 'Stop presenting' : 'Leave presentation'}</button> :
      view.state === 'exit-recovery' ? <button ref={action} aria-describedby="presentation-mode-status" onClick={exitPresentationFullscreen}>Exit full screen</button> : null}
  </div>;
}
