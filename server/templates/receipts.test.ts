import { afterEach, beforeEach, expect, it } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import { buildApp } from '../app.js';
import { openDatabase, type AccountDatabase } from '../storage/database.js';
import { readRecoveryEpoch } from '../storage/recovery-state.js';
import { createOidcProvider, IDENTITY_COOKIE } from '../../tests/oidc-provider.js';
import type { FastifyInstance } from 'fastify';
import { syntheticCanaries } from '../../tests/access-fixtures.js';
import { imageHash } from '../boards/blobs.js';
import { templateIntentDigest, validateTemplateIntent } from './repository.js';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { publishBackup } from '../storage/backup.js';
import { expireTemplateStages } from './receipts.js';

let database: AccountDatabase, app: FastifyInstance;
let provider: Awaited<ReturnType<typeof createOidcProvider>>;
let actors: Record<string, { cookie: string; accountId: string }>;
let board: { summary: { id: string }; revision: number; recoveryEpoch: string };
let barrier: () => Promise<void>;
let now: number;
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


const scope = (value: object) => {
  const { intent } = validateTemplateIntent(value);
  const { name: _name, envelope: _envelope, ...identity } = intent;
  return { ...identity, digest: templateIntentDigest(intent) };
};
const check = (value: ReturnType<typeof scope>, actor = 'owner') => app.inject({ url: `/api/templates/operations/${value.operationId}?digest=${value.digest}`, headers: headers(actor) });
const reconcile = (value: ReturnType<typeof scope>, actor = 'owner') => app.inject({ method: 'POST', url: '/api/templates/reconcile', headers: headers(actor), payload: value });

it('@10-03 unknown lookup remains unknown until deliberate reconciliation fences it', async () => {
  const input = intent(), identity = scope(input);
  const unknown = await check(identity); expect(unknown.statusCode).toBe(200); expect(unknown.json().status).toBe('unknown');
  const fenced = await reconcile(identity); expect(fenced.statusCode).toBe(200); expect(fenced.json().status).toBe('rejected');
  expect((await create(input)).json()).toEqual({ acknowledged: false, operationId: input.operationId, code: 'TEMPLATE_NOT_APPLIED' });
  expect(database.prepare('SELECT * FROM templates').all()).toEqual([]);
});

it('@10-03 held original cannot publish after a definitive rejection', async () => {
  const input = intent(), identity = scope(input);
  let release!: () => void, entered!: () => void;
  const arrived = new Promise<void>(resolve => { entered = resolve; });
  const gate = new Promise<void>(resolve => { release = resolve; });
  barrier = async () => { entered(); await gate; };
  const sending = create(input).then(response => response);
  try {
    await arrived;
    expect((await check(identity)).json().status).toBe('unknown');
    const result = await reconcile(identity); expect(result.statusCode).toBe(200); expect(result.json().status).toBe('rejected');
    release(); expect((await sending).json().acknowledged).toBe(false);
    expect(database.prepare('SELECT * FROM templates').all()).toEqual([]);
    expect(database.prepare('SELECT status FROM template_receipts').all()).toEqual([{ status: 'rejected' }]);
  } finally { release(); await sending; }
});

it('@10-03 lookup alone does not cancel a held original or permit changed semantics', async () => {
  const input = intent(), identity = scope(input);
  let release!: () => void, entered!: () => void;
  const arrived = new Promise<void>(resolve => { entered = resolve; });
  const gate = new Promise<void>(resolve => { release = resolve; });
  barrier = async () => { entered(); await gate; };
  const sending = create(input).then(response => response);
  try {
    await arrived; expect((await check(identity)).json().status).toBe('unknown');
    release(); expect((await sending).statusCode).toBe(201);
    expect((await check(identity)).json().status).toBe('committed');
    expect((await reconcile({ ...identity, digest: 'a'.repeat(64) })).statusCode).toBe(409);
    expect((await reconcile({ ...identity, sourceRevision: 999 })).statusCode).toBe(409);
  } finally { release(); await sending; }
});

it('@10-03 terminal receipts are creator-scoped and survive source and template deletion', async () => {
  const input = intent(), identity = scope(input);
  const created = await create(input); expect(created.statusCode).toBe(201);
  database.prepare('DELETE FROM templates WHERE id=?').run(created.json().templateId);
  database.prepare('DELETE FROM boards WHERE id=?').run(board.summary.id);
  const status = await check(identity); expect(status.statusCode).toBe(200); expect(status.headers['cache-control']).toBe('no-store');
  expect(status.json()).toEqual({ status: 'committed', result: created.json() });
  expect((await check(identity, 'editor')).json()).toEqual({ status: 'unknown' });
  expect((await reconcile(identity)).json()).toEqual(status.json());
  const stored = database.prepare('SELECT * FROM template_receipts').get();
  expect(JSON.stringify(stored)).not.toContain(input.name); expect(JSON.stringify(stored)).not.toContain('Synthetic idea');
});

it('@10-03 reconcile binds rename replace and delete identities without captured content', async () => {
  const created = await create(); const targetId = created.json().templateId;
  for (const kind of ['rename','replace','delete'] as const) {
    const value = kind === 'replace' ? { ...intent(), kind, targetId, expectedRevision: 1, name: undefined } :
      { operationId: randomUUID(), kind, targetId, expectedRevision: 1, epoch: board.recoveryEpoch, ...(kind === 'rename' ? { name: 'Renamed synthetic' } : {}) };
    const clean = JSON.parse(JSON.stringify(value)); const identity = scope(clean);
    expect((await reconcile(identity)).json().status).toBe('rejected');
    expect((await reconcile({ ...identity, expectedRevision: 2 })).statusCode).toBe(409);
    expect((await check(identity)).json().result).toEqual({ acknowledged: false, operationId: identity.operationId, code: 'TEMPLATE_NOT_APPLIED' });
  }
});

it('@10-03 expires staged bytes exactly at 24 hours and prevents replay of the identity', async () => {
  const bytes = syntheticCanaries().imageBytes, key = imageHash(bytes), input = intent();
  const full = { ...input, envelope: { ...envelope(), objects: [{ id: 'image', kind: 'affine:image', props: { xywh: '[0,0,32,32]', sourceId: key } }], assets: [{ key, mime: 'image/png', bytes: bytes.toString('base64') }] } };
  const staged = { ...full, envelope: { ...full.envelope, assets: [{ key, mime: 'image/png', size: bytes.length }] } };
  const identity = scope(full);
  const begin = () => app.inject({ method: 'POST', url: '/api/templates/stages', headers: headers(), payload: staged });
  expect((await begin()).statusCode).toBe(201);
  expect((await app.inject({ method: 'PUT', url: `/api/templates/stages/${input.operationId}/media/${encodeURIComponent(key)}`, headers: { ...headers(), 'content-type': 'image/png' }, payload: bytes })).statusCode).toBe(200);
  now += 86400000 - 1; expect((await check(identity)).json().status).toBe('staging');
  expect(database.prepare('SELECT count(*) AS n FROM template_stage_blobs').get()).toEqual({ n: 1 });
  now++; expect((await check(identity)).json().status).toBe('expired');
  expect(database.prepare('SELECT * FROM template_stages').all()).toEqual([]); expect(database.prepare('SELECT * FROM template_stage_blobs').all()).toEqual([]);
  expect((await begin()).json().status).toBe('expired'); expect((await create(full)).json().code).toBe('TEMPLATE_STAGE_EXPIRED');
  expect(database.prepare('SELECT * FROM templates').all()).toEqual([]);
});

it('@10-03 expiry defeats a held original commit and never erases committed outcomes', async () => {
  const input = intent(), identity = scope(input);
  const begin = await app.inject({ method: 'POST', url: '/api/templates/stages', headers: headers(), payload: input }); expect(begin.statusCode).toBe(201);
  let release!: () => void, entered!: () => void;
  const arrived = new Promise<void>(resolve => { entered = resolve; }); const gate = new Promise<void>(resolve => { release = resolve; });
  barrier = async () => { entered(); await gate; };
  const sending = app.inject({ method: 'POST', url: `/api/templates/stages/${input.operationId}/commit`, headers: headers(), payload: {} }).then(response => response);
  try {
    await arrived; now += 86400000;
    expect((await check(identity)).json().status).toBe('expired');
    release(); expect((await sending).json().code).toBe('TEMPLATE_STAGE_EXPIRED');
    expect(database.prepare('SELECT * FROM templates').all()).toEqual([]);
  } finally { release(); await sending; }
  barrier = async () => {};
  const fresh = intent();
  expect((await app.inject({ method: 'POST', url: '/api/templates/stages', headers: headers(), payload: fresh })).statusCode).toBe(201);
  const saved = await app.inject({ method: 'POST', url: `/api/templates/stages/${fresh.operationId}/commit`, headers: headers(), payload: {} }); expect(saved.statusCode).toBe(201);
  now += 86400000; expireTemplateStages(database, now);
  expect((await check(scope(fresh))).json()).toEqual({ status: 'committed', result: saved.json() });
});

it('@10-03 verified backups retain only minimal rejection and expiry tombstones', async () => {
  const rejected = scope(intent()); expect((await reconcile(rejected)).json().status).toBe('rejected');
  const expired = intent(); expect((await app.inject({ method: 'POST', url: '/api/templates/stages', headers: headers(), payload: expired })).statusCode).toBe(201);
  now += 86400000; expireTemplateStages(database, now);
  const directory = await mkdtemp(join(tmpdir(), 'dali-template-receipt-backup-'));
  try {
    const backup = () => publishBackup({ database, destination: { directory, independentStorage: true }, applicationVersion: '0.1.0' });
    const result = await backup(); expect(result.manifest.counts.template_receipts).toBe(2); expect(result.manifest.counts.template_stages).toBe(0);
    const terminal = database.prepare('SELECT status,result_json FROM template_receipts ORDER BY operation_id').all() as { status: string; result_json: string }[];
    expect(terminal.map(row => row.status).sort()).toEqual(['expired','rejected']);
    expect(terminal.every(row => Object.keys(JSON.parse(row.result_json)).sort().join(',') === 'acknowledged,code,operationId')).toBe(true);
    database.prepare('UPDATE template_receipts SET result_json=? WHERE operation_id=?').run(JSON.stringify({ acknowledged: false, operationId: expired.operationId, code: 'TEMPLATE_STAGE_EXPIRED', name: 'Terminal private name' }), expired.operationId);
    await expect(backup()).rejects.toThrow();
  } finally { await rm(directory, { recursive: true, force: true }); }
});
