import { expect, test } from 'vitest';
import type { PresenceParticipant } from '../../server/boards/presence';
import { followersOf } from './participant-view';

function person(accountId: string, sessions: [string, string | null][]): PresenceParticipant {
  return { accountId, name: accountId, role: 'editor', idle: false, activity: 1, cursor: null, selection: [],
    cameraSessions: sessions.map(([connectionId, targetConnectionId]) => ({ connectionId, targetConnectionId, camera: null, independentNavigationRank: 0, intentSequence: 0, requestId: 'synthetic' })) };
}
test('follower count deduplicates tabs and includes connected follow chains', () => {
  const people = [person('owner', [['a', null], ['a2', null]]), person('editor', [['b', 'a'], ['b2', 'a2']]), person('viewer', [['c', 'b']])];
  expect(followersOf('owner', people)).toBe(2);
  expect(followersOf('editor', people)).toBe(1);
  expect(followersOf('viewer', people)).toBe(0);
  expect(followersOf('owner', people.filter(person => person.accountId !== 'editor'))).toBe(0);
});
test('stale and cyclic sessions do not create followers or loop forever', () => {
  expect(followersOf('owner', [person('owner', [['a', null]]), person('editor', [['b', 'c']]), person('viewer', [['c', 'b']])])).toBe(0);
});
