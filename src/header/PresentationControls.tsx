import { ParticipantTooltip } from './ParticipantTooltip';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { getPresentation, subscribePresentation, startPresenting, joinPresentation, leavePresentation, cancelPresentation, retryPresentation, exitPresentationFullscreen } from '../canvas/account/presentation';
import './participants.css';
import { MenuIcon } from './MenuIcon';
import { followersOf, participantInitials } from './participant-view';
import { getPresence, subscribePresence } from '../canvas/account/presence';

export function PresentationControls({ fullscreen = false, status = false }: { fullscreen?: boolean; status?: boolean }) {
  const view = useSyncExternalStore(subscribePresentation, getPresentation);
  const presence = useSyncExternalStore(subscribePresence, getPresence);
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
      else if (!status && !view.invitation) (start.current && !start.current.disabled ? start.current : document.querySelector<HTMLElement>('.participant-follow, .board-account summary'))?.focus();
    }
    previous.current = view?.state;
  }, [fullscreen, status, view?.state]);
  if (!view) return null;
  const own = presence && presence.boardId === view.boardId ? presence.participants.find(person => person.accountId === presence.accountId) : undefined;
  const followers = own && presence?.state === 'ready' ? followersOf(own.accountId, presence.participants) : 0;
  const engaged = ['starting', 'joining', 'presenting', 'joined', 'exit-recovery'].includes(view.state);
  if (fullscreen !== engaged) return null;
  const conflict = view.invitation ? `${view.invitation.name} is already presenting. Join their presentation or wait until it ends.` : undefined;
  if (!fullscreen && !status) return view.canStart ? <div className="presentation-controls">
    <button ref={start} className="presentation-start" aria-label="Start presenting" title="Start presenting" disabled={!!view.invitation} aria-describedby={conflict ? 'presentation-conflict' : undefined} onClick={() => { void startPresenting(); }}><MenuIcon name="present" /><span>Present</span></button>
  </div> : null;
  if (status) return <>
    {view.invitation && <div className="presentation-controls presentation-invitation" role="group" aria-label="Presentation invitation">
      <MenuIcon name="present" />
      <span className="follow-status-name" tabIndex={0} title={`${view.invitation.name} is presenting`}><span className="participant-truncated">{view.invitation.name} is presenting</span><ParticipantTooltip>{view.invitation.name}</ParticipantTooltip></span>
      <button ref={join} aria-describedby="presentation-join-description" onClick={() => { void joinPresentation(view.invitation!.id); }}><MenuIcon name="fit" />Join</button>
      <span className="follow-announcement" id="presentation-join-description">Join enters full screen and follows {view.invitation.name}.</span>
      {view.canStart && <span className="follow-announcement" id="presentation-conflict">{conflict}</span>}
    </div>}
    {view.message && <div className="presentation-controls presentation-notice"><span id="presentation-message">{view.message}</span>
      {view.canRetry && <button aria-describedby="presentation-message" onClick={() => { void retryPresentation(); }}><MenuIcon name="refresh" />Try again</button>}
    </div>}
  </>;
  return <div className={fullscreen ? 'presentation-controls presentation-fullscreen' : 'presentation-controls'}>
    {view.state === 'joined' ? <span className="presentation-person" tabIndex={0} aria-label={`Following ${view.name || 'Participant'}`}>
      <span className="participant-avatar">{participantInitials(view.name || 'Participant')}</span>
      <span className="participant-eye" aria-hidden="true"><MenuIcon name="View" /></span>
      <ParticipantTooltip>Following {view.name || 'Participant'}</ParticipantTooltip>
    </span> : view.state === 'presenting' && own ? <span className="presentation-person" tabIndex={0} aria-label={`${own.name} · You`}>
      <span className="participant-avatar">{participantInitials(own.name)}</span>
      {followers > 0 && <span className="participant-followers" aria-label={`${followers} ${followers === 1 ? 'person' : 'people'} following you`}><MenuIcon name="View" />{followers}</span>}
      <ParticipantTooltip>{own.name} · {followers} {followers === 1 ? 'person' : 'people'} following you</ParticipantTooltip>
    </span> : <MenuIcon name="present" />}
    <span id="presentation-mode-status" role="status" className={view.state === 'joined' ? 'follow-announcement' : undefined}>{view.state === 'starting' ? 'Starting presentation…' : view.state === 'joining' ? 'Joining presentation…' :
      view.state === 'presenting' ? 'Presenting' : view.state === 'joined' ? `Following ${view.name || 'Participant'}` : view.message || 'Leaving presentation…'}</span>
    {view.state === 'starting' || view.state === 'joining' ? <button ref={action} aria-describedby="presentation-mode-status" onClick={cancelPresentation}><MenuIcon name="close" />{view.state === 'starting' ? 'Cancel presentation start' : 'Cancel joining'}</button> :
      view.state === 'presenting' || view.state === 'joined' ? <button ref={action} onClick={() => leavePresentation()}><MenuIcon name={view.state === 'presenting' ? 'stop' : 'logout'} />{view.state === 'presenting' ? 'Stop presenting' : 'Leave presentation'}</button> :
      view.state === 'exit-recovery' ? <button ref={action} aria-describedby="presentation-mode-status" onClick={exitPresentationFullscreen}><MenuIcon name="fit" />Exit full screen</button> : null}
  </div>;
}
