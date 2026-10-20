import type { PresenceParticipant } from '../../server/boards/presence';

export const participantInitials = (name: string) => name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase();

/** Count people once even when several tabs follow, including a follow chain. */
export function followersOf(accountId: string, people: PresenceParticipant[]) {
  const sessions = new Map(people.flatMap(person => person.cameraSessions.map(session => [session.connectionId, { ...session, accountId: person.accountId }] as const)));
  return people.filter(person => person.accountId !== accountId && person.cameraSessions.some(session => {
    const seen = new Set<string>();
    let target = session.targetConnectionId;
    while (target && !seen.has(target)) {
      seen.add(target);
      const next = sessions.get(target);
      if (!next) return false;
      if (next.accountId === accountId) return true;
      target = next.targetConnectionId;
    }
    return false;
  })).length;
}
