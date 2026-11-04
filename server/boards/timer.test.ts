import { afterEach, beforeEach, expect, it } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildApp } from '../app.js';
import { openDatabase, type AccountDatabase } from '../storage/database.js';
import { readRecoveryEpoch } from '../storage/recovery-state.js';
import { createOidcProvider, IDENTITY_COOKIE } from '../../tests/oidc-provider.js';
import type { FastifyInstance } from 'fastify';

let directory: string, database: AccountDatabase, app: FastifyInstance;
let provider: Awaited<ReturnType<typeof createOidcProvider>>;
let config: Record<string, string>, now: number;
let board: { summary: { id: string }; recoveryEpoch: string };
let actors: Record<string, { cookie: string; accountId: string }>;
let barrier: () => Promise<void>;
const origin = 'http://127.0.0.1:5499';
const headers = (actor = 'owner') => ({ cookie: actors[actor]!.cookie, 'x-dali-account': actors[actor]!.accountId,
  'x-dali-request': '1', origin, 'x-dali-recovery-epoch': board?.recoveryEpoch ?? readRecoveryEpoch(database) });
const startApp = () => buildApp({ database, config, now: () => now, storagePolicy: { kind: 'fixture' }, beforeCommit: () => barrier() });
beforeEach(async () => {
  now = Date.now(); barrier = async () => {}; board = undefined!;
  directory = await mkdtemp(join(tmpdir(), 'dali-timer-'));
  const client = { clientId: 'synthetic-timer', clientSecret: randomBytes(32).toString('hex'), redirectUri: origin + '/auth/callback' };
  provider = await createOidcProvider({ port: 0, clients: [client] });
  database = openDatabase(join(directory, 'live.sqlite'));
  config = { DALI_ORIGIN: origin, DALI_DATABASE_PATH: database.name, DALI_SESSION_SECRET: randomBytes(32).toString('hex'), DALI_SESSION_TTL_MS: '86400000',
    DALI_OIDC_ISSUER: provider.issuer, DALI_OIDC_CLIENT_ID: client.clientId, DALI_OIDC_CLIENT_SECRET: client.clientSecret, DALI_OIDC_CALLBACK_URL: client.redirectUri,
    DALI_INTERNAL_CLAIM: 'membership', DALI_INTERNAL_VALUES_JSON: '["internal"]', DALI_INTERNAL_EMAIL_DOMAINS_JSON: '["example.org"]' };
  app = await startApp(); actors = {};
  const cookieOf = (v: string | string[] | undefined) => (Array.isArray(v) ? v.at(-1) : v)!.split(';')[0]!;
  for (const identity of ['owner', 'editor', 'viewer', 'nonMember']) {
    const start = await app.inject('/auth/start');
    const auth = await fetch(start.headers.location!, { redirect: 'manual', headers: { cookie: `${IDENTITY_COOKIE}=${identity}` } });
    const callback = new URL(auth.headers.get('location')!);
    const reply = await app.inject({ url: callback.pathname + callback.search, headers: { cookie: cookieOf(start.headers['set-cookie']) } });
    const cookie = cookieOf(reply.headers['set-cookie']);
    const session = await app.inject({ url: '/api/session', headers: { cookie } });
    expect(session.statusCode).toBe(200); actors[identity] = { cookie, accountId: session.json().accountId };
  }
  const created = await app.inject({ method: 'POST', url: '/api/boards', headers: headers(), payload: { operationId: randomUUID(), title: 'Synthetic timer' } });
  expect(created.statusCode).toBe(201); board = created.json();
  for (const role of ['editor', 'viewer']) database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board.summary.id, actors[role]!.accountId, role);
});
afterEach(async () => { await app?.close(); if (database?.open) database.close(); await provider?.close(); if (directory) await rm(directory, { recursive: true, force: true }); });
const read = (actor = 'owner') => app.inject({ url: `/api/boards/${board.summary.id}/timer`, headers: headers(actor) });
const intent = (durationMs = 300_000) => ({ operationId: randomUUID(), tabId: 'synthetic-tab', epoch: board.recoveryEpoch, expectedRevision: 0, action: 'start', durationMs });
const act = (payload: object, actor = 'owner') => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/timer/actions`, headers: headers(actor), payload });

it('@08-01 one durable timer survives cold reopen and accounts for elapsed time', async () => {
  expect((await read()).json()).toMatchObject({ revision: 0, timer: null });
  const result = await act(intent()); expect(result.statusCode).toBe(200);
  const timer = result.json().timer; expect(timer).toMatchObject({ state: 'running', originalDurationMs: 300_000, remainingMs: 300_000, endsAt: now + 300_000 });
  now += 61_000;
  expect((await read('viewer')).json()).toMatchObject({ timer: { id: timer.id, remainingMs: 239_000 } });
  await app.close(); database.close(); database = openDatabase(join(directory, 'live.sqlite')); app = await startApp();
  expect((await read()).json()).toMatchObject({ revision: 1, timer: { id: timer.id, remainingMs: 239_000 } });
  now += 300_000;
  expect((await read()).json()).toMatchObject({ timer: { id: timer.id, state: 'expired', remainingMs: 0 } });
});
it('@08-01 current permissions and transactional rechecks protect timer writes', async () => {
  expect((await act(intent(), 'viewer')).statusCode).toBe(403);
  expect((await read('nonMember')).statusCode).toBe(404);
  barrier = async () => { database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(board.summary.id, actors.editor!.accountId); };
  expect((await act(intent(), 'editor')).statusCode).toBe(404);
  expect((await read()).json()).toMatchObject({ revision: 0, timer: null });
});
it('@08-01 action identity prevents duplicates and stale competing starts', async () => {
  const value = intent(); const first = await act(value); expect(first.statusCode).toBe(200);
  now += 1000;
  expect((await act(value)).json().timer.id).toBe(first.json().timer.id);
  expect((await act({ ...value, durationMs: 60_000 })).statusCode).toBe(409);
  expect((await act(intent(), 'editor')).statusCode).toBe(409);
  expect((await read()).json()).toMatchObject({ revision: 1, timer: { remainingMs: 299_000 } });
});
it('@08-01 invalid duration, epoch, CSRF and payload cannot create a timer', async () => {
  for (const duration of [0, 999, 86_400_001, 1000.5]) expect((await act(intent(duration))).statusCode).toBe(400);
  expect((await act({ ...intent(), epoch: 'stale' })).statusCode).toBe(409);
  expect((await act({ ...intent(), extra: true })).statusCode).toBe(400);
  const bad = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/timer/actions`, headers: { ...headers(), origin: 'https://foreign.example.org' }, payload: intent() });
  expect(bad.statusCode).toBe(403);
  expect((await read()).json()).toMatchObject({ timer: null });
});
