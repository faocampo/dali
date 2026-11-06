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

const command = async (action: string, actor = 'editor', durationMs?: number) => {
  const snapshot = (await read(actor)).json();
  return act({ operationId: randomUUID(), tabId: 'synthetic-controls', epoch: board.recoveryEpoch,
    expectedRevision: snapshot.revision, action, ...(durationMs === undefined ? {} : { durationMs }) }, actor);
};
it('@08-02 writers pause resume adjust stop and restart the original duration', async () => {
  const first = await act(intent()); expect(first.statusCode).toBe(200);
  now += 10000;
  expect((await command('pause')).json().timer).toMatchObject({ state: 'paused', remainingMs: 290000, endsAt: null });
  now += 60000;
  expect((await read()).json().timer.remainingMs).toBe(290000);
  expect((await command('adjust', 'owner', 15000)).json().timer).toMatchObject({ state: 'paused', remainingMs: 15000, originalDurationMs: 300000 });
  expect((await command('resume')).json().timer).toMatchObject({ state: 'running', endsAt: now + 15000 });
  expect((await command('add-minute')).json().timer.remainingMs).toBe(75000);
  expect((await command('stop')).json().timer).toMatchObject({ state: 'stopped', remainingMs: 0, endsAt: null });
  const restarted = await command('restart');
  expect(restarted.json().timer).toMatchObject({ state: 'running', remainingMs: 300000, originalDurationMs: 300000 });
  expect(restarted.json().timer.id).not.toBe(first.json().timer.id);
  now += 300001;
  expect((await command('pause')).statusCode).toBe(409);
  expect((await command('restart')).json().timer.remainingMs).toBe(300000);
});
it('@08-02 competing commands apply once and exact receipts remain actor bound', async () => {
  await act(intent());
  for (const action of ['pause', 'resume', 'adjust', 'add-minute', 'stop', 'restart']) {
    const revision = (await read()).json().revision;
    const payload = { operationId: randomUUID(), tabId: 'synthetic-race', epoch: board.recoveryEpoch, expectedRevision: revision, action, ...(action === 'adjust' ? { durationMs: 120000 } : {}) };
    const responses = await Promise.all([act(payload), act({ ...payload, operationId: randomUUID() }, 'editor')]);
    expect(responses.map(r => r.statusCode).sort()).toEqual([200, 409]);
    expect((await act(payload)).json()).toEqual(responses[0]!.json());
    expect((await read()).json().revision).toBe(revision + 1);
  }
});
it('@08-02 duration cap and invalid transitions preserve the timer', async () => {
  await act(intent(86400000));
  expect((await command('add-minute')).statusCode).toBe(400);
  expect((await command('resume')).statusCode).toBe(409);
  expect((await command('adjust', 'editor', 999)).statusCode).toBe(400);
  expect((await command('stop', 'viewer')).statusCode).toBe(403);
  expect((await read()).json()).toMatchObject({ revision: 1, timer: { remainingMs: 86400000 } });
});
it('@08-02 receipt lookup is read-authorized and bound to the original account and tab', async () => {
  const value = intent(); const started = await act(value, 'editor'); expect(started.statusCode).toBe(200);
  database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(board.summary.id, actors.editor!.accountId);
  const url = `/api/boards/${board.summary.id}/timer/receipts/${value.operationId}?tabId=${value.tabId}&epoch=${value.epoch}`;
  for (let repeat = 0; repeat < 2; repeat++) expect((await app.inject({ url, headers: headers('editor') })).json()).toEqual({ status: 'confirmed', result: started.json() });
  expect((await app.inject({ url, headers: headers() })).json()).toEqual({ status: 'unknown' });
  expect((await app.inject({ url: url.replace(value.tabId, 'other-tab'), headers: headers('editor') })).json()).toEqual({ status: 'unknown' });
  expect((await act(value, 'editor')).statusCode).toBe(403);
});
it('@08-02 live polling delivers timer revisions independently of canvas edits', async () => {
  const connected = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers(), payload: { tabId: 'synthetic-timer-live', activate: true } });
  expect(connected.statusCode).toBe(200);
  const initial = connected.json();
  await act(intent());
  const poll = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/poll`, headers: headers(), payload: { connectionId: initial.connectionId, epoch: board.recoveryEpoch, revision: initial.revision, timerRevision: 0, waitMs: 0 } });
  expect(poll.statusCode).toBe(200);
  expect(poll.json()).toMatchObject({ revision: initial.revision, timer: { revision: 1, timer: { state: 'running' } } });
});
