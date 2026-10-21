import { describe, expect, it } from 'vitest';
import { CollaborationBroker, type LiveConnection } from './reservations.js';
type Claim = { presentationId: string; attemptId: string; ownerConnectionId: string; state: string };
type Registry = {
  start(connection: LiveConnection, attemptId: string): Claim;
  confirm(connection: LiveConnection, attemptId: string, presentationId: string): Claim;
  cancel(connection: LiveConnection, attemptId: string): void;
  stop(connection: LiveConnection, attemptId: string, presentationId: string): void;
  join(connection: LiveConnection, presentationId: string, attemptId?: string): Claim;
  leave(connection: LiveConnection, presentationId: string, attemptId?: string): void;
  snapshot(boardId: string): Claim | null;
  delivery(boardId: string): { active: Claim | null; enrollments: { connectionId: string; presentationId: string }[] };
  dispose(): void;
};
async function setup() {
  const path = './presentation.js'; let module: { PresentationRegistry: new (broker: CollaborationBroker, eligible: (connection: LiveConnection) => 'owner' | 'editor' | 'viewer' | undefined, now: () => number) => Registry } | undefined;
  try { module = await import(/* @vite-ignore */ path); } catch (error) {
    if (!(error instanceof Error) || !/Cannot find module.*\/boards\/presentation\.js['"]/.test(error.message)) throw error;
    expect.fail('MISSING CAPABILITY: presenter registry');
  }
  expect(module, 'MISSING CAPABILITY: PresentationRegistry').toHaveProperty('PresentationRegistry');
  let now = 1000;
  const broker = new CollaborationBroker(() => now);
  const roles = new Map<string, 'owner' | 'editor' | 'viewer'>([['a', 'owner'], ['b', 'editor'], ['c', 'viewer']]);
  const a = broker.connect('board', 'a', 'a'), b = broker.connect('board', 'b', 'b'), c = broker.connect('board', 'c', 'c');
  const registry = new module!.PresentationRegistry(broker, connection => roles.get(connection.accountId), () => now);
  return { registry, broker, roles, a, b, c, advance: (ms: number) => { now += ms; } };
}
describe('admission', () => {
  it('supports 256 ordered sessions with bounded replay fencing and late cleanup isolation', async () => {
    const h = await setup();
    const id = (n: number) => `ordered:${n}:00000000-0000-4000-8000-000000000001`;
    try {
      for (let n = 1; n <= 256; n++) {
        const claim = h.registry.start(h.a, id(n)); h.registry.confirm(h.a, id(n), claim.presentationId);
        h.registry.join(h.c, claim.presentationId, id(n));
        h.registry.cancel(h.c, id(n)); h.registry.stop(h.a, id(n), claim.presentationId);
        expect(h.registry.delivery('board').enrollments).toEqual([]);
      }
      h.registry.cancel(h.a, id(257));
      expect(() => h.registry.start(h.a, id(257))).toThrow('PRESENTATION_RETIRED');
      const next = h.registry.start(h.a, id(258)); h.registry.confirm(h.a, id(258), next.presentationId);
      h.registry.cancel(h.a, id(1)); h.registry.cancel(h.a, id(257));
      expect(h.registry.snapshot('board')?.presentationId).toBe(next.presentationId);
      expect(() => h.registry.start(h.a, id(1))).toThrow('PRESENTATION_RETIRED');
      expect(() => h.registry.start(h.a, id(258).replace(/1$/, '2'))).toThrow('PRESENTATION_RETIRED');
      expect(() => h.registry.start(h.a, 'legacy-replay')).toThrow('PRESENTATION_RETIRED');
    } finally { h.registry.dispose(); }
  });
  it('bounds retired attempt fences without evicting old cancellations', async () => {
    const h = await setup(); try {
      for (let n = 0; n < 64; n++) h.registry.cancel(h.a, `cancel-${n}`);
      expect(() => h.registry.start(h.a, 'another')).toThrow();
      expect(() => h.registry.start(h.a, 'cancel-0')).toThrow();
    } finally { h.registry.dispose(); }
  });
  it('D-06/D-07 admits one writer, denies Viewer and publishes only confirmed presentation', async () => {
    const h = await setup(); try {
      const claim = h.registry.start(h.a, 'attempt-a'); expect(h.registry.snapshot('board')).toBeNull();
      expect(() => h.registry.start(h.b, 'attempt-b')).toThrow(); expect(() => h.registry.start(h.c, 'attempt-c')).toThrow();
      expect(h.registry.start(h.a, 'attempt-a')).toEqual(claim);
      h.registry.confirm(h.a, 'attempt-a', claim.presentationId);
      expect(h.registry.snapshot('board')).toMatchObject({ presentationId: claim.presentationId, ownerConnectionId: h.a.id, state: 'active' });
      expect(h.registry.join(h.c, claim.presentationId)).toMatchObject({ presentationId: claim.presentationId, ownerConnectionId: h.a.id });
      h.registry.leave(h.c, claim.presentationId); expect(h.registry.snapshot('board')?.presentationId).toBe(claim.presentationId);
    } finally { h.registry.dispose(); }
  });
  it('cancel-before-start tombstones attempts; stale release cannot stop a successor', async () => {
    const h = await setup(); try {
      h.registry.cancel(h.a, 'late'); expect(() => h.registry.start(h.a, 'late')).toThrow();
      const first = h.registry.start(h.a, 'first'); h.registry.stop(h.a, 'first', first.presentationId);
      const next = h.registry.start(h.b, 'next'); h.registry.confirm(h.b, 'next', next.presentationId);
      h.registry.stop(h.a, 'first', first.presentationId); h.registry.cancel(h.a, 'first');
      expect(h.registry.snapshot('board')?.presentationId).toBe(next.presentationId);
      expect(() => h.registry.join(h.c, first.presentationId)).toThrow();
    } finally { h.registry.dispose(); }
  });
  it('provisional admission expires at fifteen seconds and cannot be confirmed afterward', async () => {
    const h = await setup(); try {
      const first = h.registry.start(h.a, 'first'); h.advance(15_001);
      expect(() => h.registry.confirm(h.a, 'first', first.presentationId)).toThrow();
      expect(h.registry.start(h.b, 'next').ownerConnectionId).toBe(h.b.id);
    } finally { h.registry.dispose(); }
  });
  it('rejects cross-board Join without changing current owner', async () => {
    const h = await setup(); try {
      const claim = h.registry.start(h.a, 'first'); h.registry.confirm(h.a, 'first', claim.presentationId);
      const foreign = h.broker.connect('foreign', 'c', 'foreign');
      expect(() => h.registry.join(foreign, claim.presentationId)).toThrow();
      expect(h.registry.snapshot('board')?.presentationId).toBe(claim.presentationId);
    } finally { h.registry.dispose(); }
  });
});
describe('authority', () => {
  it('canceled join cannot enroll late or release a successor on the same presentation', async () => {
    const h = await setup(); try {
      const claim = h.registry.start(h.a, 'owner'); h.registry.confirm(h.a, 'owner', claim.presentationId);
      h.registry.cancel(h.c, 'canceled-join');
      expect(() => h.registry.join(h.c, claim.presentationId, 'canceled-join')).toThrow();
      h.registry.join(h.c, claim.presentationId, 'first-join');
      h.registry.join(h.c, claim.presentationId, 'next-join');
      h.registry.leave(h.c, claim.presentationId, 'first-join'); h.registry.cancel(h.c, 'first-join');
      expect(h.registry.delivery('board').enrollments.length).toBe(1);
      h.registry.leave(h.c, claim.presentationId, 'next-join');
      expect(h.registry.delivery('board').enrollments.length).toBe(0);
      expect(() => h.registry.join(h.c, claim.presentationId, 'next-join')).toThrow('PRESENTATION_RETIRED');
    } finally { h.registry.dispose(); }
  });
  it('fresh delivery removes revoked enrollment even while its presenter remains eligible', async () => {
    const h = await setup(); try {
      const claim = h.registry.start(h.a, 'first'); h.registry.confirm(h.a, 'first', claim.presentationId);
      h.registry.join(h.c, claim.presentationId);
      h.roles.delete('c');
      expect(h.registry.delivery('board').enrollments.length).toBe(0);
      expect(h.registry.snapshot('board')?.presentationId).toBe(claim.presentationId);
      h.roles.set('c', 'viewer');
      expect(h.registry.delivery('board').enrollments).toEqual([]);
    } finally { h.registry.dispose(); }
  });
  it('downgrade between provisional claim and confirm retires the exact claim permanently', async () => {
    const h = await setup(); try {
      const claim = h.registry.start(h.b, 'first'); h.roles.set('b', 'viewer');
      expect(() => h.registry.confirm(h.b, 'first', claim.presentationId)).toThrow();
      h.roles.set('b', 'editor');
      expect(() => h.registry.confirm(h.b, 'first', claim.presentationId)).toThrow();
      expect(h.registry.snapshot('board')).toBeNull();
    } finally { h.registry.dispose(); }
  });
  for (const reason of ['downgrade', 'session-expiry', 'disconnect'] as const)
    it(`D-13/D-14 ${reason} retires the owner at fresh delivery without automatic re-entry`, async () => {
      const h = await setup(); try {
        const claim = h.registry.start(h.a, 'first'); h.registry.confirm(h.a, 'first', claim.presentationId);
        if (reason === 'downgrade') h.roles.set('a', 'viewer');
        if (reason === 'session-expiry') h.roles.delete('a');
        if (reason === 'disconnect') h.broker.disconnect(h.a);
        expect(h.registry.snapshot('board')).toBeNull();
        h.roles.set('a', 'owner'); expect(h.registry.snapshot('board')).toBeNull();
        expect(() => h.registry.confirm(h.a, 'first', claim.presentationId)).toThrow();
      } finally { h.registry.dispose(); }
    });
});
