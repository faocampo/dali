import { ParticipantTooltip } from './ParticipantTooltip';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { getPresence, participantColor, subscribePresence } from '../canvas/account/presence';
import { MenuIcon } from './MenuIcon';
import { participantInitials as initials } from './participant-view';
import './participants.css';
import { getFollow, subscribeFollow, startFollowing, stopFollowing } from '../canvas/account/follow';
import type { PresenceParticipant } from '../../server/boards/presence';
import { PresentationControls } from './PresentationControls';
import { getPresentation, subscribePresentation } from '../canvas/account/presentation';

export function LiveConnectionStatus({ boardId }: { boardId: string }) {
  const presence = useSyncExternalStore(subscribePresence, getPresence);
  if (presence?.boardId !== boardId || !presence.connection || presence.connection === 'connected') return null;
  const checking = presence.connection === 'checking';
  return <div className="board-connection">
    <span role="status">{presence.connectionError ?? (checking ? 'Checking access…' : presence.connection === 'connecting' ? 'Connecting…' : 'Disconnected')}</span>
    {presence.connection !== 'connecting' && <button className="djai-ghost" disabled={checking} onClick={presence.reconnect}>Reconnect</button>}
  </div>;
}

export function Participants({ boardId, loading = false }: { boardId: string; loading?: boolean }) {
  const snapshot = useSyncExternalStore(subscribePresence, getPresence);
  const followSnapshot = useSyncExternalStore(subscribeFollow, getFollow);
  const presentationSnapshot = useSyncExternalStore(subscribePresentation, getPresentation);
  const presentation = presentationSnapshot?.boardId === boardId ? presentationSnapshot : null;
  const following = followSnapshot?.boardId === boardId ? followSnapshot : null;
  const stop = useRef<HTMLButtonElement>(null);
  const stoppedAvatar = useRef<HTMLElement | null>(null);
  const previousTarget = useRef<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const strip = useRef<HTMLDivElement>(null);
  const presence = snapshot?.boardId === boardId ? snapshot : loading ? { boardId, accountId: '', state: 'loading' as const, participants: [], retry: () => {} } : null;
  const [avatarLimit, setAvatarLimit] = useState(() => window.innerWidth <= 640 ? 2 : 3);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 640px)');
    const resize = () => setAvatarLimit(query.matches ? 2 : 3);
    query.addEventListener('change', resize); return () => query.removeEventListener('change', resize);
  }, []);
  const [open, setOpen] = useState(false); const trigger = useRef<HTMLButtonElement>(null); const panel = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ top: 72, left: 16 });
  useEffect(() => { setOpen(false); }, [boardId]);
  useEffect(() => {
    if (!presence || presence.state !== 'ready' || presence.participants.filter(person => person.accountId !== presence.accountId).length <= avatarLimit) setOpen(false);
  }, [presence, avatarLimit]);
  useEffect(() => {
    const element = strip.current, header = element?.closest<HTMLElement>('.djai-header');
    if (!element || !header) return;
    // Status changes must not resize an independent participant's canvas.
    // Anchor below the header and scroll within the available viewport instead.
    const sizeStrip = () => { element.style.maxHeight = `${Math.max(44, window.innerHeight - header.getBoundingClientRect().bottom - 16)}px`; };
    const observer = new ResizeObserver(sizeStrip);
    observer.observe(header); sizeStrip();
    window.addEventListener('resize', sizeStrip);
    return () => { observer.disconnect(); window.removeEventListener('resize', sizeStrip); element.style.removeProperty('max-height'); };
  }, [boardId, !!presence]);
  useEffect(() => {
    if (following?.targetConnectionId) stop.current?.focus();
    else if (stoppedAvatar.current) { (stoppedAvatar.current.isConnected ? stoppedAvatar.current : trigger.current ?? document.querySelector<HTMLElement>('.board-account summary'))?.focus(); stoppedAvatar.current = null; }
  }, [following?.targetConnectionId]);
  useEffect(() => {
    const target = following?.targetConnectionId ?? null;
    if (target !== previousTarget.current) {
      setAnnouncement(target ? `Following ${following?.name}` : following?.message || 'You are navigating independently.');
      previousTarget.current = target;
    } else if (following?.message) setAnnouncement(following.message);
  }, [following?.targetConnectionId, following?.name, following?.message]);
  const begin = (person: PresenceParticipant, element: HTMLElement) => {
    const connection = [...(person.cameraSessions ?? [])].sort((a, b) => b.independentNavigationRank - a.independentNavigationRank || a.connectionId.localeCompare(b.connectionId))[0];
    if (!connection) return;
    setOpen(false);
    if (person.cameraSessions.some(session => session.connectionId === following?.targetConnectionId)) {
      stoppedAvatar.current = element; stopFollowing(); return;
    }
    startFollowing({ ...connection, name: person.name || 'Participant', accountId: person.accountId });
  };
  useEffect(() => {
    if (!open) return;
    const positionPanel = () => {
      const rect = trigger.current?.getBoundingClientRect(); if (!rect) return;
      setPosition({ top: Math.min(rect.bottom + 8, window.innerHeight - 120), left: Math.max(16, Math.min(rect.right - 320, window.innerWidth - 336)) });
    };
    positionPanel();
    const outside = (event: Event) => { if (event.target instanceof Node && !panel.current?.contains(event.target) && !trigger.current?.contains(event.target)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); setOpen(false); trigger.current?.focus(); } };
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape); window.addEventListener('resize', positionPanel);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); window.removeEventListener('resize', positionPanel); };
  }, [open]);
  if (!presence || presence.boardId !== boardId) return null;
  const people = presence.state === 'ready' ? [...presence.participants].sort((a, b) => Number(b.accountId === presence.accountId) - Number(a.accountId === presence.accountId) || a.name.localeCompare(b.name) || a.accountId.localeCompare(b.accountId)) : [];
  const label = presence.state === 'ready' ? `Board participants: ${people.length}` : presence.state === 'loading' ? 'Participants loading' : 'Participants unavailable';
  const isFollowing = (person: PresenceParticipant) => person.cameraSessions?.some(session => session.connectionId === following?.targetConnectionId) ?? false;
  const peers = people.filter(person => person.accountId !== presence.accountId).sort((a, b) => Number(isFollowing(b)) - Number(isFollowing(a)));
  const overflow = Math.max(0, peers.length - avatarLimit);
  const followLabel = (person: PresenceParticipant) => isFollowing(person) ? 'Stop following' : `Follow ${person.name || 'Participant'}`;
  const navigationAnnouncement = [following?.message || announcement, presentation?.message,
    presentation?.invitation && `${presentation.invitation.name} is presenting.`].filter(Boolean).join(' ');
  return <div className="board-participants">
    <PresentationControls />
    <div className="participants-avatars" role="group" aria-label={label}>
    {following?.targetConnectionId && !peers.some(isFollowing) && <button ref={stop} className="participant-follow" aria-label="Stop following" aria-pressed="true"
      onClick={event => { stoppedAvatar.current = event.currentTarget; stopFollowing(); }}>
      <span className="participant-avatar">{initials(following.name || 'Participant')}</span>
      <span className="participant-eye" aria-hidden="true"><MenuIcon name="View" /></span>
      <ParticipantTooltip>Following {following.name || 'Participant'} · People unavailable · Click to stop</ParticipantTooltip>
    </button>}
    {peers.slice(0, avatarLimit).map(person => {
      const active = isFollowing(person);
      const tooltip = active ? `${following?.pending ? 'Waiting for' : 'Following'} ${person.name || 'Participant'} · Click to stop` : `Follow ${person.name || 'Participant'} · ${person.role || 'Role pending'}${person.idle ? ' · Idle' : ''}`;
      return <button key={person.accountId} ref={active ? stop : undefined} className="participant-follow" aria-label={followLabel(person)}
        aria-pressed={active} disabled={!person.cameraSessions?.length} data-idle={person.idle || undefined}
        onClick={event => begin(person, event.currentTarget)}>
        <span className="participant-avatar" style={{ borderColor: participantColor(person.accountId) }}>{initials(person.name || 'Participant')}</span>
        {active && <span className="participant-eye" aria-hidden="true"><MenuIcon name="View" /></span>}
        <ParticipantTooltip>{tooltip}</ParticipantTooltip>
      </button>;
    })}
    {overflow > 0 && <button ref={trigger} className="participant-follow participants-more" aria-label={`${overflow} more participants`} aria-haspopup="dialog" aria-expanded={open} aria-controls="board-participants-panel" onClick={() => setOpen(value => !value)}>
      <span className="participant-avatar">+{overflow}</span><ParticipantTooltip>{overflow} more participants</ParticipantTooltip>
    </button>}
    {presence.state === 'loading' && <span className="participant-placeholder" role="status" aria-label="Participants loading" />}
    {presence.state === 'error' && <button ref={trigger} className="participant-follow" aria-label="Retry presence" onClick={presence.retry}><MenuIcon name="refresh" /><ParticipantTooltip>Participants unavailable · Retry</ParticipantTooltip></button>}
    </div>
    {open && overflow > 0 && <div ref={panel} id="board-participants-panel" role="dialog" aria-label="People on this board" className="participants-panel" style={position}>
      <h2>People on this board</h2>
      {people.find(person => person.accountId === presence.accountId)?.role === 'viewer' && <p>Owners and Editors can present. You can follow anyone or join a presentation.</p>}
      <ul>{peers.map(person => <li key={person.accountId}>
        <div className="participant-row">
          <button className="participant-identity" aria-pressed={isFollowing(person)} disabled={!person.cameraSessions?.length}
            aria-label={isFollowing(person) ? `Stop following ${person.name || 'Participant'}` : followLabel(person)}
            onClick={event => begin(person, event.currentTarget)}>
            <span className="participant-avatar" style={{ borderColor: participantColor(person.accountId) }}>{initials(person.name || 'Participant')}</span><span>{person.name || 'Participant'}</span>
          </button>
          <small>{person.role ? person.role[0]!.toUpperCase() + person.role.slice(1) : 'Role pending'}{person.idle && ' · Idle'}</small>
          {isFollowing(person) && <small>Following</small>}
        </div>
      </li>)}</ul>
    </div>}
    <div className="participant-status-strip" ref={strip}>
    {following?.message && <span className="follow-notice">{following.message}</span>}
    <PresentationControls status />
    <span className="follow-announcement" role="status">{navigationAnnouncement ? `Board navigation: ${navigationAnnouncement}` : ''}</span>
    </div>
  </div>;
}
