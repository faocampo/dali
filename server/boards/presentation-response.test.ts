import { expect, it } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import { buildApp } from '../app.js';
import { openDatabase } from '../storage/database.js';
import { readRecoveryEpoch } from '../storage/recovery-state.js';
import { createOidcProvider, IDENTITY_COOKIE } from '../../tests/oidc-provider.js';

it('presentation action receipts carry the authoritative public revision without bypassing access fences', async () => {
  const origin = 'http://127.0.0.1:5499';
  const registration = { clientId: 'synthetic-presentation', clientSecret: randomBytes(32).toString('hex'), redirectUri: origin + '/auth/callback' };
  const provider = await createOidcProvider({ port: 0, clients: [registration] }), database = openDatabase(':memory:');
  const app = await buildApp({ storagePolicy: { kind: 'fixture' }, database, config: {
    DALI_ORIGIN: origin, DALI_DATABASE_PATH: ':memory:', DALI_SESSION_SECRET: randomBytes(32).toString('hex'), DALI_SESSION_TTL_MS: '86400000',
    DALI_OIDC_ISSUER: provider.issuer, DALI_OIDC_CLIENT_ID: registration.clientId, DALI_OIDC_CLIENT_SECRET: registration.clientSecret,
    DALI_OIDC_CALLBACK_URL: registration.redirectUri, DALI_INTERNAL_CLAIM: 'membership', DALI_INTERNAL_VALUES_JSON: '["internal"]', DALI_INTERNAL_EMAIL_DOMAINS_JSON: '["example.org"]',
  } });
  try {
    const actors: Record<string, { cookie: string; accountId: string }> = {};
    const cookieOf = (value: string | string[] | undefined) => (Array.isArray(value) ? value.at(-1) : value)!.split(';')[0]!;
    for (const identity of ['owner', 'viewer']) {
      const start = await app.inject('/auth/start');
      const auth = await fetch(start.headers.location!, { redirect: 'manual', headers: { cookie: `${IDENTITY_COOKIE}=${identity}` } });
      const callback = new URL(auth.headers.get('location')!);
      const reply = await app.inject({ url: callback.pathname + callback.search, headers: { cookie: cookieOf(start.headers['set-cookie']) } });
      const cookie = cookieOf(reply.headers['set-cookie']);
      const session = await app.inject({ url: '/api/session', headers: { cookie } }); expect(session.statusCode).toBe(200);
      actors[identity] = { cookie, accountId: session.json().accountId };
    }
    const headers = (actor: string) => ({ origin, cookie: actors[actor]!.cookie, 'x-dali-account': actors[actor]!.accountId, 'x-dali-request': '1', 'x-dali-recovery-epoch': readRecoveryEpoch(database) });
    const created = await app.inject({ method: 'POST', url: '/api/boards', headers: headers('owner'), payload: { operationId: randomUUID(), title: 'Synthetic presentation receipt' } }); expect(created.statusCode).toBe(201);
    const board = created.json().summary.id as string;
    database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board, actors.viewer!.accountId, 'viewer');
    const call = (actor: string, action: string, payload: object, overrides = {}) => app.inject({ method: 'POST', url: `/api/boards/${board}/live/${action}`, headers: { ...headers(actor), ...overrides }, payload });
    const owner = (await call('owner', 'connect', { tabId: 'presenter', activate: true })).json();
    const viewer = (await call('viewer', 'connect', { tabId: 'observer' })).json();
    const attemptId = 'ordered:1:synthetic', startInput = { connectionId: owner.connectionId, attemptId };
    const started = await call('owner', 'presentation/start', startInput); expect(started.statusCode).toBe(200);
    expect(Object.keys(started.json()).sort()).toEqual(['acknowledged', 'claim', 'presentation']);
    const claim = started.json().claim;
    expect(started.json().presentation).toEqual({ active: null, version: expect.any(Number), enrollments: [] });
    const confirmed = await call('owner', 'presentation/confirm', { ...startInput, presentationId: claim.presentationId }); expect(confirmed.statusCode).toBe(200);
    expect(confirmed.json().presentation.active).toEqual(confirmed.json().claim);
    expect(confirmed.json().presentation.version).toBeGreaterThan(started.json().presentation.version);
    const joined = await call('viewer', 'presentation/join', { connectionId: viewer.connectionId, presentationId: claim.presentationId }); expect(joined.statusCode).toBe(200);
    expect(Object.keys(joined.json().presentation).sort()).toEqual(['active', 'enrollments', 'version']);
    expect(joined.json().presentation.enrollments).toEqual([{ connectionId: viewer.connectionId, presentationId: claim.presentationId }]);
    const poll = await call('viewer', 'poll', { connectionId: viewer.connectionId, revision: 0, epoch: readRecoveryEpoch(database), waitMs: 0 });
    expect(poll.json().presentation).toEqual(joined.json().presentation);
    const left = await call('viewer', 'presentation/leave', { connectionId: viewer.connectionId, presentationId: claim.presentationId }); expect(left.statusCode).toBe(200);
    expect(left.json().presentation.enrollments).toEqual([]); expect(left.json().presentation.version).toBeGreaterThan(joined.json().presentation.version);
    const stopped = await call('owner', 'presentation/stop', { ...startInput, presentationId: claim.presentationId }); expect(stopped.statusCode).toBe(200);
    expect(stopped.json().presentation.active).toBeNull(); expect(stopped.json().presentation.version).toBeGreaterThan(left.json().presentation.version);
    const successor = { connectionId: owner.connectionId, attemptId: 'ordered:2:synthetic' };
    const provisional = await call('owner', 'presentation/start', successor); expect(provisional.statusCode).toBe(200);
    const canceled = await call('owner', 'presentation/cancel', successor); expect(canceled.statusCode).toBe(200);
    expect(canceled.json().presentation.active).toBeNull(); expect(canceled.json().presentation.version).toBeGreaterThan(provisional.json().presentation.version);
    expect((await call('owner', 'presentation/start', { ...startInput, extra: true })).statusCode).toBe(400);
    expect((await call('viewer', 'presentation/start', { connectionId: viewer.connectionId, attemptId: 'denied' })).statusCode).toBe(403);
    expect((await call('owner', 'presentation/start', startInput, { 'x-dali-recovery-epoch': randomUUID() })).statusCode).toBe(409);
    database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(board, actors.viewer!.accountId);
    const denied = await call('viewer', 'presentation/join', { connectionId: viewer.connectionId, presentationId: claim.presentationId });
    expect(denied.statusCode).toBe(404); expect(denied.json()).not.toHaveProperty('presentation');
  } finally { await app.close(); database.close(); await provider.close(); }
});
