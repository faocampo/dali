import { describe, expect, it } from 'vitest';
import { CollaborationBroker } from './reservations.js';
import { PresenceRegistry, type PresenceIdentity } from './presence.js';

const camera = (sequence = 1, centerX = 100) => ({ centerX, centerY: 200, width: 800, height: 600, zoom: 1, sequence });
type Session = { connectionId: string; camera: ReturnType<typeof camera> & { originConnectionId: string }; targetConnectionId: string | null };
function setup() {
  let now = 1000;
  const broker = new CollaborationBroker(() => now);
  const identities = new Map<string, PresenceIdentity>([
    ['a', { name: 'Synthetic Owner', role: 'owner' }], ['b', { name: 'Synthetic Viewer', role: 'viewer' }], ['c', { name: 'Synthetic Editor', role: 'editor' }],
  ]);
  const presence = new PresenceRegistry(broker, (_board, account) => identities.get(account), () => now);
  const a = broker.connect('board', 'a', 'a'), b = broker.connect('board', 'b', 'b'), c = broker.connect('board', 'c', 'c');
  const sessions = () => presence.roster('board').flatMap(person =>
    (person as typeof person & { cameraSessions?: Session[] }).cameraSessions ?? []);
  const send = (connection: typeof a, value = camera()) => {
    expect(() => presence.update(connection, { camera: value }), 'MISSING CAPABILITY: authorized camera presence').not.toThrow();
    expect(sessions().find(session => session.connectionId === connection.id), 'MISSING CAPABILITY: camera sessions in roster').toBeDefined();
  };
  const follow = (from: typeof a, target: typeof b | null, intentSequence = 1) =>
    presence.update(from, { follow: { requestId: `intent-${intentSequence}`, intentSequence, targetConnectionId: target?.id ?? null } });
  return { broker, presence, identities, a, b, c, sessions, send, follow, advance: (ms: number) => { now += ms; } };
}

describe('camera', () => {
  it('D-01/D-06 publishes Viewer camera with server-owned origin while filtering cursor decoration', () => {
    const h = setup(); h.send(h.b);
    expect(h.sessions()[0]).toMatchObject({ connectionId: h.b.id, camera: { ...camera(), originConnectionId: h.b.id } });
    expect(h.presence.roster('board').find(p => p.accountId === 'b')).toMatchObject({ role: 'viewer', cursor: null, selection: [] });
    expect(() => h.presence.update(h.b, { camera: { ...camera(2), originConnectionId: h.a.id } })).toThrow();
  });
  it('preserves cursor/selection on camera-only updates and rejects malformed numbers and unknown keys atomically', () => {
    const h = setup(); h.presence.update(h.a, { cursor: { x: 1, y: 2 }, selection: ['shape'] }); h.send(h.a);
    const before = h.sessions();
    for (const invalid of [{ ...camera(2), centerX: Infinity }, { ...camera(2), width: 0 }, { ...camera(2), height: 20_000_001 }, { ...camera(2), sequence: -1 }, { ...camera(2), sequence: 0.5 }, { ...camera(2), role: 'owner' }])
      expect(() => h.presence.update(h.a, { camera: invalid })).toThrow();
    expect(h.sessions()).toEqual(before);
    expect(h.presence.roster('board').find(p => p.accountId === 'a')).toMatchObject({ cursor: { x: 1, y: 2 }, selection: ['shape'] });
  });
});
describe('topology', () => {
  it('D-02 carries the original rectangle through a three-node chain and rejects two/three-node cycles', () => {
    const h = setup(); h.send(h.a); h.send(h.b); h.send(h.c, camera(1, 900));
    h.follow(h.b, h.c); h.follow(h.a, h.b);
    expect(h.sessions().find(s => s.connectionId === h.a.id)?.camera).toEqual(h.sessions().find(s => s.connectionId === h.c.id)?.camera);
    expect(() => h.follow(h.c, h.a)).toThrow();
    expect(() => h.follow(h.b, h.a, 2)).toThrow();
    expect(h.sessions().find(s => s.connectionId === h.b.id)?.targetConnectionId).toBe(h.c.id);
  });
  it('pins an exact tab and ignores late intents, duplicate camera sequence and unrelated pointer activity', () => {
    const h = setup(); const tab = h.broker.connect('board', 'b', 'second');
    h.send(h.a); h.send(h.b); h.send(tab, camera(1, 900)); h.follow(h.a, h.b, 2);
    h.presence.update(tab, { cursor: { x: 8, y: 9 } });
    h.follow(h.a, tab, 1); h.presence.update(h.b, { camera: camera(1, 999) });
    expect(h.sessions().find(s => s.connectionId === h.a.id)).toMatchObject({ targetConnectionId: h.b.id, camera: { centerX: 100 } });
  });
  it('serializes simultaneous cycle-closing intents and rejects cross-board targets', async () => {
    const h = setup(); h.send(h.a); h.send(h.b);
    const results = await Promise.allSettled([Promise.resolve().then(() => h.follow(h.a, h.b)), Promise.resolve().then(() => h.follow(h.b, h.a))]);
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    const foreign = h.broker.connect('foreign', 'c', 'foreign');
    expect(() => h.follow(h.a, foreign, 2)).toThrow();
  });
});
describe('lifecycle', () => {
  for (const retirement of ['disconnect', 'expiry', 'replacement', 'revocation'] as const)
    it(`D-13/D-14 ${retirement} retires pinned source and never re-enrolls on reconnect`, () => {
      const h = setup(); h.send(h.a); h.send(h.b); h.follow(h.a, h.b);
      if (retirement === 'disconnect') h.broker.disconnect(h.b);
      if (retirement === 'expiry') { const release = h.broker.holdPoll(h.a); h.advance(30_001); h.broker.list(); release(); }
      if (retirement === 'replacement') h.broker.connect('board', 'b', 'b');
      if (retirement === 'revocation') h.identities.delete('b');
      expect(h.sessions().some(s => s.connectionId === h.b.id)).toBe(false);
      expect(h.sessions().find(s => s.connectionId === h.a.id)?.targetConnectionId).toBeNull();
      h.identities.set('b', { name: 'Synthetic Viewer', role: 'viewer' });
      h.send(h.broker.connect('board', 'b', 'fresh'));
      expect(h.sessions().find(s => s.connectionId === h.a.id)?.targetConnectionId).toBeNull();
    });
});
