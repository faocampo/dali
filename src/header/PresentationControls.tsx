import { useEffect, useRef, useSyncExternalStore } from 'react';
import { getPresentation, subscribePresentation, startPresenting, joinPresentation, leavePresentation, cancelPresentation, retryPresentation, exitPresentationFullscreen } from '../canvas/account/presentation';
import './participants.css';

export function PresentationControls({ fullscreen = false }: { fullscreen?: boolean }) {
  const view = useSyncExternalStore(subscribePresentation, getPresentation);
  const action = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (fullscreen && ['presenting', 'joined'].includes(view?.state ?? '')) action.current?.focus(); }, [fullscreen, view?.state]);
  if (!view) return null;
  const engaged = ['starting', 'joining', 'presenting', 'joined', 'exit-recovery'].includes(view.state);
  if (fullscreen !== engaged) return null;
  return <div className={fullscreen ? 'presentation-controls presentation-fullscreen' : 'presentation-controls'}>
    <span role="status">{view.state === 'starting' ? 'Starting presentation…' : view.state === 'joining' ? 'Joining presentation…' :
      view.state === 'presenting' ? 'Presenting' : view.state === 'joined' ? `Following ${view.name || 'Participant'}` : view.message}</span>
    {view.state === 'starting' || view.state === 'joining' ? <button onClick={cancelPresentation}>{view.state === 'starting' ? 'Cancel presentation start' : 'Cancel joining'}</button> :
      view.state === 'presenting' || view.state === 'joined' ? <button ref={action} onClick={leavePresentation}>{view.state === 'presenting' ? 'Stop presenting' : 'Leave presentation'}</button> :
      view.state === 'exit-recovery' ? <button onClick={exitPresentationFullscreen}>Exit full screen</button> :
      <>
        {view.canStart && <button disabled={!!view.invitation} title={view.invitation ? `${view.invitation.name} is already presenting. Join their presentation or wait until it ends.` : undefined} onClick={() => { void startPresenting(); }}>Start presenting</button>}
        {view.invitation && <div className="presentation-invitation"><span>{view.invitation.name} is presenting</span><button onClick={() => { void joinPresentation(view.invitation!.id); }}>Join</button><small>Join enters full screen and follows {view.invitation.name}.</small></div>}
        {view.state === 'error' && view.message !== 'This presentation has ended.' && <button onClick={() => { void retryPresentation(); }}>Try again</button>}
      </>}
  </div>;
}
