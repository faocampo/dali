import { afterEach, beforeEach, expect, it } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import { buildApp } from '../app.js';
import { openDatabase, type AccountDatabase } from '../storage/database.js';
import { readRecoveryEpoch } from '../storage/recovery-state.js';
import { createOidcProvider, IDENTITY_COOKIE } from '../../tests/oidc-provider.js';
import type { FastifyInstance } from 'fastify';
import { syntheticCanaries } from '../../tests/access-fixtures.js';
import { imageHash } from '../boards/blobs.js';
import { validateTemplateStorage } from './repository.js';

let database: AccountDatabase, app: FastifyInstance;
let provider: Awaited<ReturnType<typeof createOidcProvider>>;
let actors: Record<string, { cookie: string; accountId: string }>;
let board: { summary: { id: string }; revision: number; recoveryEpoch: string };
let now: number;
let barrier: () => Promise<void>;
const origin = 'http://127.0.0.1:5499';
const headers = (actor = 'owner') => ({ cookie: actors[actor]!.cookie, 'x-dali-account': actors[actor]!.accountId,
  'x-dali-request': '1', origin, 'x-dali-recovery-epoch': readRecoveryEpoch(database) });
const envelope = () => ({ version: 1, serializer: 'blocksuite-0.22.4', objects: [{ id: 'card', kind: 'shape', props: { xywh: '[0,0,160,80]', text: [{ insert: 'Synthetic idea', attributes: { bold: true } }] } }], assets: [] });
const intent = () => ({ operationId: randomUUID(), kind: 'create', sourceBoardId: board.summary.id, sourceRevision: board.revision,
  epoch: board.recoveryEpoch, name: 'Synthetic exercise', envelope: envelope() });
const create = (payload: object = intent(), actor = 'owner') => app.inject({ method: 'POST', url: '/api/templates', headers: headers(actor), payload });
beforeEach(async () => {
  barrier = async () => {}; now = Date.now();
  const client = { clientId: 'synthetic-templates', clientSecret: randomBytes(32).toString('hex'), redirectUri: origin + '/auth/callback' };
  provider = await createOidcProvider({ port: 0, clients: [client] }); database = openDatabase(':memory:');
  app = await buildApp({ now: () => now, database, storagePolicy: { kind: 'fixture' }, beforeCommit: () => barrier(), config: {
    DALI_ORIGIN: origin, DALI_DATABASE_PATH: ':memory:', DALI_SESSION_SECRET: randomBytes(32).toString('hex'), DALI_SESSION_TTL_MS: '259200000',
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

it('@10-10 expires abandoned bytes at exactly 24 hours and retains nonreplayable minimal receipts', async () => {
  const bytes = syntheticCanaries().imageBytes, key = imageHash(bytes);
  const original = intent();
  const completed = await create(original); expect(completed.statusCode).toBe(201);
  const payload = { ...intent(), envelope: { ...envelope(), objects: [{ id: 'image', kind: 'affine:image', props: { xywh: '[0,0,32,32]', sourceId: key } }], assets: [{ key, mime: 'image/png', size: bytes.length }] } };
  const stage = () => app.inject({ method: 'POST', url: '/api/templates/stages', headers: headers(), payload });
  expect((await stage()).statusCode).toBe(201);
  expect((await app.inject({ method: 'PUT', url: `/api/templates/stages/${payload.operationId}/media/${encodeURIComponent(key)}`, headers: { ...headers(), 'content-type': 'image/png' }, payload: bytes })).statusCode).toBe(200);
  now += 86400000 - 1;
  expect((await stage()).json().status).toBe('staging');
  expect(database.prepare('SELECT bytes FROM template_stage_blobs').get()).toEqual({ bytes });
  now += 1;
  const expired = await stage();
  expect(expired.json()).toEqual({ status: 'expired', result: { acknowledged: false, operationId: payload.operationId, code: 'TEMPLATE_STAGE_EXPIRED' } });
  expect(database.prepare('SELECT * FROM template_stages').all()).toEqual([]);
  expect(database.prepare('SELECT * FROM template_stage_blobs').all()).toEqual([]);
  expect((await stage()).json()).toEqual(expired.json());
  const lateCommit = await app.inject({ method: 'POST', url: `/api/templates/stages/${payload.operationId}/commit`, headers: headers(), payload: {} });
  expect(lateCommit.statusCode).toBe(200);
  expect(lateCommit.json()).toEqual(expired.json().result);
  expect(database.prepare('SELECT * FROM template_stages').all()).toEqual([]);
  expect((await create(original)).json()).toEqual(completed.json());
  const receipts = database.prepare('SELECT * FROM template_receipts').all();
  expect(receipts).toHaveLength(2);
  for (const forbidden of [original.name, 'Synthetic idea', bytes.toString('base64'), 'envelope', 'content_json']) expect(JSON.stringify(receipts)).not.toContain(forbidden);
  validateTemplateStorage(database);
});

it('@10-10 replacement and deletion remove exact live payloads while independently owned board pixels survive', async () => {
  const bytes = syntheticCanaries().imageBytes, key = imageHash(bytes);
  const payload = { ...intent(), envelope: { ...envelope(), objects: [{ id: 'image', kind: 'affine:image', props: { xywh: '[0,0,32,32]', sourceId: key } }], assets: [{ key, mime: 'image/png', bytes: bytes.toString('base64') }] } };
  const saved = await create(payload); expect(saved.statusCode).toBe(201);
  expect((await app.inject({ method: 'PUT', url: `/api/boards/${board.summary.id}/blobs/${encodeURIComponent(key)}`, headers: { ...headers(), 'content-type': 'image/png' }, payload: bytes })).statusCode).toBe(200);
  const replacement = { ...intent(), kind: 'replace', targetId: saved.json().templateId, expectedRevision: 1 };
  const { name: _name, ...replace } = replacement;
  expect((await create(replace)).statusCode).toBe(200);
  expect(database.prepare('SELECT * FROM template_blobs').all()).toEqual([]);
  const content = database.prepare('SELECT content_json FROM templates').get();
  expect(JSON.stringify(content)).not.toContain(key);
  expect((await create({ operationId: randomUUID(), kind: 'delete', targetId: saved.json().templateId, expectedRevision: 2, epoch: board.recoveryEpoch })).statusCode).toBe(200);
  expect(database.prepare('SELECT * FROM templates').all()).toEqual([]);
  expect(database.prepare('SELECT bytes FROM board_blobs WHERE blob_key=?').get(key)).toEqual({ bytes });
  expect(database.prepare('SELECT * FROM template_receipts').all()).toHaveLength(3);
  validateTemplateStorage(database);
});
