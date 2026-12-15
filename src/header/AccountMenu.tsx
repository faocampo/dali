import { ParticipantTooltip } from './ParticipantTooltip';
import { MenuIcon } from './MenuIcon';
import type { SessionDescriptor } from '../auth/AuthBoundary';
import { Dropdown } from './Dropdown';
import { useSyncExternalStore } from 'react';
import { getPresence, subscribePresence } from '../canvas/account/presence';
import { followersOf } from './participant-view';
import './participants.css';

export function AccountMenu({ member, signOut, role, boardId, onAgents }: { onAgents?: () => void; member: SessionDescriptor; signOut?: () => Promise<void>; role?: 'owner' | 'editor' | 'viewer'; boardId?: string }) {
  const presence = useSyncExternalStore(subscribePresence, getPresence);
  const followers = boardId && presence?.boardId === boardId && presence.state === 'ready' ? followersOf(member.accountId, presence.participants) : 0;
  const name = member.displayName.trim() || member.email;
  const parts = name.split(/\s+/);
  const initials = [parts[0], ...(parts.length > 1 ? [parts.at(-1)] : [])]
    .map(part => Array.from(part ?? '')[0] ?? '').join('').toLocaleUpperCase();
  const tooltip = `${name} · You${followers ? ` · ${followers} ${followers === 1 ? 'person' : 'people'} following you` : ''}`;
  return <Dropdown className="board-account" label={`Account for ${name}`} summary={<>
    <span className="board-account__avatar" aria-hidden="true">{initials}</span>
    {followers > 0 && <span className="participant-followers" aria-label={`${followers} ${followers === 1 ? 'person' : 'people'} following you`}><MenuIcon name="View" />{followers}</span>}
    <ParticipantTooltip>{tooltip}</ParticipantTooltip>
  </>}>
    {close => <><p className="board-account__identity">{name}</p><p className="board-account__email">{member.email}</p>
      {(role || member.systemRole === 'viewer') && <p className="board-role">{role === 'owner' ? 'Owner' : role === 'viewer' || member.systemRole === 'viewer' ? 'Viewer · View only' : 'Editor'}</p>}
      {onAgents && <button onClick={() => { close(); onAgents(); }}><MenuIcon name="people" />Agent access</button>}
      <button onClick={() => { close(); void signOut?.(); }}><MenuIcon name="logout" />Sign out of Dalí</button></>}
  </Dropdown>;
}
