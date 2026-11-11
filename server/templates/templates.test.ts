import { afterEach, beforeEach, expect, it } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import { buildApp } from '../app.js';
import { openDatabase, type AccountDatabase } from '../storage/database.js';
import { readRecoveryEpoch } from '../storage/recovery-state.js';
import { createOidcProvider, IDENTITY_COOKIE } from '../../tests/oidc-provider.js';
import type { FastifyInstance } from 'fastify';

let database: AccountDatabase, app: FastifyInstance;
let provider: Awaited<ReturnType<typeof createOidcProvider>>;
let actors: Record<string, { cookie: string; accountId: string }>;
let board: { summary: { id: string }; revision: number; recoveryEpoch: string };
let barrier: () => Promise<void>;
const origin = 'http://127.0.0.1:5499';
const headers = (actor = 'owner') => ({ cookie: actors[actor]!.cookie, 'x-dali-account': actors[actor]!.accountId,
  'x-dali-request': '1', origin, 'x-dali-recovery-epoch': readRecoveryEpoch(database) });
const envelope = () => ({ version: 1, serializer: 'blocksuite-0.22.4', objects: [{ id: 'card', kind: 'shape', props: { xywh: '[0,0,160,80]', text: [{ insert: 'Synthetic idea', attributes: { bold: true } }] } }], assets: [] });
const intent = () => ({ operationId: randomUUID(), kind: 'create', sourceBoardId: board.summary.id, sourceRevision: board.revision,
  epoch: board.recoveryEpoch, name: 'Synthetic exercise', envelope: envelope() });
const create = (payload = intent(), actor = 'owner') => app.inject({ method: 'POST', url: '/api/templates', headers: headers(actor), payload });
beforeEach(async () => {
  barrier = async () => {};
  const client = { clientId: 'synthetic-templates', clientSecret: randomBytes(32).toString('hex'), redirectUri: origin + '/auth/callback' };
  provider = await createOidcProvider({ port: 0, clients: [client] }); database = openDatabase(':memory:');
  app = await buildApp({ database, storagePolicy: { kind: 'fixture' }, beforeCommit: () => barrier(), config: {
    DALI_ORIGIN: origin, DALI_DATABASE_PATH: ':memory:', DALI_SESSION_SECRET: randomBytes(32).toString('hex'), DALI_SESSION_TTL_MS: '86400000',
    DALI_OIDC_ISSUER: provider.issuer, DALI_OIDC_CLIENT_ID: client.clientId, DALI_OIDC_CLIENT_SECRET: client.clientSecret, DALI_OIDC_CALLBACK_URL: client.redirectUri,
    DALI_INTERNAL_CLAIM: 'membership', DALI_INTERNAL_VALUES_JSON: '["internal"]', DALI_INTERNAL_EMAIL_DOMAINS_JSON: '["example.org"]',
  } });
  actors = {};
  for (const identity of ['owner', 'editor', 'viewer']) {
    const cookieOf = (value: string | string[] | undefined) => (Array.isArray(value) ? value.at(-1) : value)!.split(';')[0]!;
    const start = await app.inject('/auth/start');
    const auth = await fetch(start.headers.location!, { redirect: 'manual', headers: { cookie: `${IDENTITY_COOKIE}=${identity}` } });
    const callback = new URL(auth.headers.get('location')!);
    const response = await app.inject({ url: callback.pathname + callback.search, headers: { cookie: cookieOf(start.headers['set-cookie']) } });
    const cookie = cookieOf(response.headers['set-cookie']);
    const session = await app.inject({ url: '/api/session', headers: { cookie } });
    expect(session.statusCode).toBe(200); actors[identity] = { cookie, accountId: session.json().accountId };
  }
  const created = await app.inject({ method: 'POST', url: '/api/boards', headers: headers(), payload: { operationId: randomUUID(), title: 'Synthetic source' } });
  expect(created.statusCode).toBe(201); board = created.json();
  for (const role of ['editor', 'viewer']) database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board.summary.id, actors[role]!.accountId, role);
});
afterEach(async () => { await app?.close(); if (database?.open) database.close(); await provider?.close(); });

it('@10-03 publishes an authenticated creator-private standalone template', async () => {
  const result = await create(); expect(result.statusCode).toBe(201);
  const id = result.json().templateId;
  const detail = await app.inject({ url: `/api/templates/${id}`, headers: headers() });
  expect(detail.statusCode).toBe(200); expect(detail.headers['cache-control']).toBe('no-store');
  expect(detail.json().envelope).toEqual(envelope());
  expect((await app.inject({ url: '/api/templates', headers: headers('editor') })).json()).toEqual([]);
  expect((await app.inject({ url: `/api/templates/${id}`, headers: headers('editor') })).statusCode).toBe(404);
  database.prepare('DELETE FROM boards WHERE id=?').run(board.summary.id);
  expect((await app.inject({ url: `/api/templates/${id}`, headers: headers() })).json().envelope).toEqual(envelope());
});

it('@10-03 admits editors and retained owners but denies shared viewers', async () => {
  expect((await create(intent(), 'editor')).statusCode).toBe(201);
  expect((await create(intent(), 'viewer')).statusCode).toBe(403);
  database.prepare("UPDATE members SET system_role='viewer' WHERE id=?").run(actors.editor!.accountId);
  expect((await create(intent(), 'editor')).statusCode).toBe(403);
  database.prepare("UPDATE members SET system_role='viewer' WHERE id=?").run(actors.owner!.accountId);
  expect((await create()).statusCode).toBe(201);
  expect((await app.inject({ method: 'POST', url: '/api/boards', headers: headers(), payload: { operationId: randomUUID() } })).statusCode).toBe(403);
});

it('@10-03 binds operation semantics and current source revision', async () => {
  const input = intent(); const first = await create(input); expect(first.statusCode).toBe(201);
  expect((await create(input)).json()).toEqual(first.json());
  expect((await create({ ...input, name: 'Changed intent' })).statusCode).toBe(409);
  expect((await create({ ...intent(), sourceRevision: 999 })).statusCode).toBe(409);
  expect((await create({ ...intent(), epoch: randomUUID() })).statusCode).toBe(409);
});

it('@10-03 rechecks authority after a held publication', async () => {
  let release!: () => void, entered!: () => void;
  const arrived = new Promise<void>(resolve => { entered = resolve; });
  const gate = new Promise<void>(resolve => { release = resolve; });
  barrier = async () => { entered(); await gate; };
  const sending = create(intent(), 'editor').then(response => response);
  try {
    await Promise.race([arrived, sending]);
    database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(board.summary.id, actors.editor!.accountId);
    release(); expect((await sending).statusCode).toBe(404);
    expect((await app.inject({ url: '/api/templates', headers: headers('editor') })).json().length).toBe(0);
  } finally { release(); await sending; }
});

it('@10-03 rejects malformed native content without publishing partial data', async () => {
  const invalid = [
    { ...envelope(), version: 2 }, { ...envelope(), objects: [] },
    { ...envelope(), objects: [{ id: 'bad', kind: 'iframe', props: {} }] },
    { ...envelope(), objects: [{ id: 'bad', kind: 'shape', props: { xywh: '[0,0,-1,2]' } }] },
    { ...envelope(), objects: [{ id: 'bad', kind: 'shape', props: { participants: ['private'] } }] },
    { ...envelope(), objects: [{ id: 'bad', kind: 'connector', props: { source: { id: 'missing' }, target: { id: 'missing' } } }] },
  ];
  for (const value of invalid) expect((await create({ ...intent(), envelope: value as ReturnType<typeof envelope> })).statusCode).toBe(400);
  expect((await app.inject({ url: '/api/templates', headers: headers() })).json()).toEqual([]);
});
