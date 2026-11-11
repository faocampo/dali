import { afterEach, beforeEach, expect, it } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import { buildApp } from '../app.js';
import { openDatabase, type AccountDatabase } from '../storage/database.js';
import { readRecoveryEpoch } from '../storage/recovery-state.js';
import { createOidcProvider, IDENTITY_COOKIE } from '../../tests/oidc-provider.js';
import type { FastifyInstance } from 'fastify';
import { syntheticCanaries } from '../../tests/access-fixtures.js';
import { imageHash } from '../boards/blobs.js';
import { templateIntentDigest, validateTemplateIntent, validateTemplateStorage } from './repository.js';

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
const create = (payload: object = intent(), actor = 'owner') => app.inject({ method: 'POST', url: '/api/templates', headers: headers(actor), payload });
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

const mutate = (payload: object, actor = 'owner') => create(payload, actor);
const change = (targetId: string, kind: 'rename' | 'replace' | 'delete', expectedRevision = 1) => ({
  operationId: randomUUID(), kind, targetId, expectedRevision, epoch: board.recoveryEpoch,
  ...(kind === 'rename' ? { name: 'Renamed exercise' } : {}),
  ...(kind === 'replace' ? { sourceBoardId: board.summary.id, sourceRevision: board.revision, envelope: envelope() } : {}),
});
it('@10-08 renames using exact revision and Unicode names with minimal replay receipts', async () => {
  const saved = (await create()).json();
  const input = { ...change(saved.templateId, 'rename'), name: '🎨'.repeat(120) };
  const result = await mutate(input);
  expect(result.statusCode).toBe(200);
  expect(result.json().revision).toBe(2);
  expect((await mutate(input)).json()).toEqual(result.json());
  expect((await mutate({ ...input, name: 'Different semantics' })).statusCode).toBe(409);
  expect((await mutate(change(saved.templateId, 'rename'))).statusCode).toBe(409);
  expect((await mutate({ ...change(saved.templateId, 'rename', 2), name: '🎨'.repeat(121) })).statusCode).toBe(400);
  expect((await mutate({ ...change(saved.templateId, 'rename', 2), name: ' ' })).statusCode).toBe(400);
  expect((await mutate(change(saved.templateId, 'rename', 2), 'editor')).statusCode).toBe(404);
  const row = database.prepare('SELECT * FROM template_receipts WHERE operation_id=?').get(input.operationId);
  expect(JSON.stringify(row)).not.toContain(input.name);
  expect(Object.keys(result.json()).sort()).toEqual(['acknowledged','operationId','revision','templateId']);
});

it('@10-08 replaces frozen content and rejects unseen two-tab revisions', async () => {
  const saved = (await create()).json();
  const input = change(saved.templateId, 'replace');
  const result = await mutate(input); expect(result.statusCode).toBe(200);
  expect(result.json().revision).toBe(2);
  expect((await mutate(change(saved.templateId, 'replace'))).statusCode).toBe(409);
  const detail = (await app.inject({ url: '/api/templates/' + saved.templateId, headers: headers() })).json();
  expect(detail.name).toBe('Synthetic exercise'); expect(detail.envelope).toEqual(input.envelope);
  expect((await mutate({ ...change(saved.templateId, 'replace', 2), sourceRevision: 999 })).statusCode).toBe(409);
});

it('@10-08 deletes live content and media while independent board bytes survive', async () => {
  const bytes = syntheticCanaries().imageBytes, key = imageHash(bytes);
  const content = { ...envelope(), objects: [{ id: 'image', kind: 'affine:image', props: { xywh: '[0,0,32,32]', sourceId: key } }], assets: [{ key, mime: 'image/png', bytes: bytes.toString('base64') }] };
  const saved = (await create({ ...intent(), envelope: content })).json();
  const upload = await app.inject({ method: 'PUT', url: `/api/boards/${board.summary.id}/blobs/${encodeURIComponent(key)}`, headers: { ...headers(), 'content-type': 'image/png' }, payload: bytes });
  expect(upload.statusCode).toBe(200);
  const input = change(saved.templateId, 'delete'); const result = await mutate(input);
  expect(result.statusCode).toBe(200);
  expect(database.prepare('SELECT * FROM templates WHERE id=?').all(saved.templateId)).toEqual([]);
  expect(database.prepare('SELECT * FROM template_blobs WHERE template_id=?').all(saved.templateId)).toEqual([]);
  const image = await app.inject({ url: `/api/boards/${board.summary.id}/blobs/${encodeURIComponent(key)}`, headers: headers() });
  expect(image.rawPayload).toEqual(bytes);
  expect((await mutate(input)).json()).toEqual(result.json());
  expect((await mutate(change(saved.templateId, 'delete'))).statusCode).toBe(404);
  expect(JSON.stringify(database.prepare('SELECT * FROM template_receipts').all())).not.toContain('Synthetic exercise');
  validateTemplateStorage(database);
});

it('@10-08 staged replacement owns complete assets and purges superseded live media', async () => {
  const bytes = syntheticCanaries().imageBytes, key = imageHash(bytes);
  const content = { ...envelope(), objects: [{ id: 'image', kind: 'affine:image', props: { xywh: '[0,0,32,32]', sourceId: key } }], assets: [{ key, mime: 'image/png', size: bytes.length }] };
  const saved = (await create()).json();
  const input = { ...change(saved.templateId, 'replace'), envelope: content };
  const stage = await app.inject({ method: 'POST', url: '/api/templates/stages', headers: headers(), payload: input });
  expect(stage.statusCode).toBe(201);
  const commit = () => app.inject({ method: 'POST', url: `/api/templates/stages/${input.operationId}/commit`, headers: headers(), payload: {} });
  expect((await commit()).statusCode).toBe(409);
  expect((await app.inject({ method: 'PUT', url: `/api/templates/stages/${input.operationId}/media/${encodeURIComponent(key)}`, headers: { ...headers(), 'content-type': 'image/png' }, payload: bytes })).statusCode).toBe(200);
  expect((await commit()).json().revision).toBe(2);
  expect(database.prepare('SELECT bytes FROM template_blobs WHERE template_id=?').get(saved.templateId)).toEqual({ bytes });
  expect((await mutate(change(saved.templateId, 'replace', 2))).statusCode).toBe(200);
  expect(database.prepare('SELECT * FROM template_blobs WHERE template_id=?').all(saved.templateId)).toEqual([]);
  expect(database.prepare('SELECT * FROM template_stages').all()).toEqual([]);
  validateTemplateStorage(database);
});

it('@10-08 rechecks source write access and target revision after held replacement', async () => {
  const saved = (await create(intent(), 'editor')).json();
  let release!: () => void, entered!: () => void;
  const arrived = new Promise<void>(resolve => { entered = resolve; });
  const gate = new Promise<void>(resolve => { release = resolve; });
  barrier = async () => { entered(); await gate; };
  const sending = mutate(change(saved.templateId, 'replace'), 'editor').then(response => response);
  try {
    await Promise.race([arrived, sending]);
    database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(board.summary.id, actors.editor!.accountId);
    release(); expect((await sending).statusCode).toBe(404);
    expect((database.prepare('SELECT revision FROM templates WHERE id=?').get(saved.templateId) as { revision: number }).revision).toBe(1);
  } finally { release(); await sending; }
});

it('@10-08 fences unknown management requests and rejects changed original semantics', async () => {
  const saved = (await create()).json(); const input = change(saved.templateId, 'rename');
  const prepared = validateTemplateIntent(input).intent;
  const { name: _name, envelope: _envelope, ...identity } = prepared;
  const fenced = await app.inject({ method: 'POST', url: '/api/templates/reconcile', headers: headers(), payload: { ...identity, digest: templateIntentDigest(prepared) } });
  expect(fenced.json().status).toBe('rejected');
  expect((await mutate(input)).json()).toEqual(fenced.json().result);
  expect((await mutate({ ...input, name: 'Different' })).statusCode).toBe(409);
  expect((database.prepare('SELECT revision FROM templates WHERE id=?').get(saved.templateId) as { revision: number }).revision).toBe(1);
});
