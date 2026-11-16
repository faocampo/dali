import { afterEach, beforeEach, expect, it } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import { buildApp } from '../app.js';
import { openDatabase, type AccountDatabase } from '../storage/database.js';
import { readRecoveryEpoch } from '../storage/recovery-state.js';
import { createOidcProvider, IDENTITY_COOKIE } from '../../tests/oidc-provider.js';
import type { FastifyInstance } from 'fastify';
import { syntheticCanaries } from '../../tests/access-fixtures.js';
import { imageHash } from '../boards/blobs.js';
import { validateTemplateEnvelope, templateIntentDigest, validateTemplateIntent } from './repository.js';
import { proofSource } from '../../src/templates/proof-source.js';

it('@11-01 saves and reads the supported native screen marker while rejecting malformed or unknown versions', async () => {
  const screen = (marker: unknown, present = true) => ({ ...envelope(), objects: [{
    id: 'screen', kind: 'affine:frame', props: { xywh: '[0,0,1280,800]', title: [{ insert: 'Synthetic screen' }], background: '#ffffff', childElementIds: {}, ...(present ? { daliMockupScreen: marker } : {}) },
  }] });
  const content = screen(1);
  const saved = await create({ ...intent(), envelope: content });
  expect(saved.statusCode, saved.body).toBe(201);
  const read = await app.inject({ url: `/api/templates/${saved.json().templateId}`, headers: headers() });
  expect(read.json().envelope).toEqual(content);
  const ordinary = await create({ ...intent(), envelope: screen(undefined, false) });
  expect(ordinary.statusCode).toBe(201);
  for (const marker of [null, 0, 2, '1', true, {}, []]) {
    expect((await create({ ...intent(), envelope: screen(marker) })).statusCode).toBe(400);
  }
});

it('@10-06 preserves optional native brush pressure and rejects malformed points', async () => {
  for (const points of [[[0, 0], [10, 10]], [[0, 0, 0], [10, 10, 1]]]) {
    const value = { ...envelope(), objects: [{ id: 'brush', kind: 'brush', props: { xywh: '[0,0,20,20]', points, color: '#123456', lineWidth: 2 } }] };
    expect((await create({ ...intent(), envelope: value })).statusCode).toBe(201);
  }
  for (const points of [[[0]], [[0, 0, 0, 0]], [[0, 0, -0.1]], [[0, 0, 1.1]], [[0, 0, null]], [[0, 'bad']]]) {
    const value = { ...envelope(), objects: [{ id: 'brush', kind: 'brush', props: { xywh: '[0,0,20,20]', points, color: '#123456', lineWidth: 2 } }] };
    expect((await create({ ...intent(), envelope: value })).statusCode).toBe(400);
  }
});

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

it('@10-05 admits native derived container bounds while preserving primitive geometry and references', async () => {
  const native=proofSource();
  for(const object of native.objects) if(['group','mindmap','connector'].includes(object.kind)) delete object.props.xywh;
  const content={...native,assets:native.assets.map(asset=>({...asset,bytes:Buffer.from(asset.bytes).toString('base64')}))};
  const saved=await create({...intent(),envelope:content});expect(saved.statusCode).toBe(201);
  const detail=await app.inject({url:'/api/templates/'+saved.json().templateId,headers:headers()});
  expect(detail.json().envelope.objects.filter((object:{kind:string})=>['group','mindmap','connector'].includes(object.kind))).toEqual(content.objects.filter(object=>['group','mindmap','connector'].includes(object.kind)));
  const missingBounds=structuredClone(content);delete missingBounds.objects[0]!.props.xywh;
  expect((await create({...intent(),envelope:missingBounds})).statusCode).toBe(400);
  const missingEndpoint=structuredClone(content);missingEndpoint.objects.find(object=>object.kind==='connector')!.props.source={id:'missing'};
  expect((await create({...intent(),envelope:missingEndpoint})).statusCode).toBe(400);
  const invalidBounds=structuredClone(content);invalidBounds.objects.find(object=>object.kind==='group')!.props.xywh='[0,0,-1,2]';
  expect((await create({...intent(),envelope:invalidBounds})).statusCode).toBe(400);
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
    { ...envelope(), objects: [{ id: 'bad', kind: 'shape', props: { xywh: '[0,0,1,1]', fillColor: { participants: ['private'] } } }] },
    { ...envelope(), objects: [{ id: 'bad', kind: 'connector', props: { source: { id: 'missing' }, target: { id: 'missing' } } }] },
  ];
  for (const value of invalid) expect((await create({ ...intent(), envelope: value as ReturnType<typeof envelope> })).statusCode).toBe(400);
  expect((await app.inject({ url: '/api/templates', headers: headers() })).json()).toEqual([]);
});

it('@10-03 owns exact independent images and keeps foreign media private', async () => {
  const bytes = syntheticCanaries().imageBytes, key = imageHash(bytes);
  const content = { ...envelope(), objects: [{ id: 'image', kind: 'affine:image', props: { xywh: '[0,0,32,32]', sourceId: key } }], assets: [{ key, mime: 'image/png', bytes: bytes.toString('base64') }] };
  const result = await create({ ...intent(), envelope: content }); expect(result.statusCode).toBe(201);
  const url = `/api/templates/${result.json().templateId}/media/${encodeURIComponent(key)}`;
  expect((await app.inject({ url, headers: headers('editor') })).statusCode).toBe(404);
  database.prepare('DELETE FROM boards WHERE id=?').run(board.summary.id);
  const image = await app.inject({ url, headers: headers() });
  expect(image.statusCode).toBe(200); expect(image.rawPayload).toEqual(bytes); expect(image.headers['cache-control']).toBe('no-store');
});

it('@10-03 stages exact image manifests and publishes only complete content', async () => {
  const bytes = syntheticCanaries().imageBytes, key = imageHash(bytes);
  const input = { ...intent(), envelope: { ...envelope(), objects: [{ id: 'image', kind: 'affine:image', props: { xywh: '[0,0,32,32]', sourceId: key } }], assets: [{ key, mime: 'image/png', size: bytes.length }] } };
  const staged = await app.inject({ method: 'POST', url: '/api/templates/stages', headers: headers(), payload: input });
  expect(staged.statusCode).toBe(201); expect(staged.json().expiresAt - staged.json().issuedAt).toBe(86400000);
  const commit = () => app.inject({ method: 'POST', url: `/api/templates/stages/${input.operationId}/commit`, headers: headers(), payload: {} });
  expect((await commit()).statusCode).toBe(409);
  const upload = await app.inject({ method: 'PUT', url: `/api/templates/stages/${input.operationId}/media/${encodeURIComponent(key)}`, headers: { ...headers(), 'content-type': 'image/png' }, payload: bytes });
  expect(upload.statusCode).toBe(200);
  const result = await commit(); expect(result.statusCode).toBe(201);
  expect((await commit()).json()).toEqual(result.json());
  expect(database.prepare('SELECT * FROM template_stages').all()).toEqual([]);
  expect(database.prepare('SELECT * FROM template_stage_blobs').all()).toEqual([]);
  const receipt = database.prepare('SELECT result_json FROM template_receipts WHERE operation_id=?').get(input.operationId) as { result_json: string };
  expect(Object.keys(JSON.parse(receipt.result_json)).sort()).toEqual(['acknowledged','operationId','revision','templateId']);
  expect(receipt.result_json).not.toContain(input.name);
});

it('@10-03 pure admission rejects cycles, extra media, invalid text and digest changes', () => {
  for (const value of [
    { ...envelope(), objects: [envelope().objects[0], envelope().objects[0]] },
    { ...envelope(), objects: [{ id: 'loop', kind: 'group', props: { xywh: '[0,0,1,1]', children: { loop: true } } }] },
    { ...envelope(), objects: [{ id: 'text', kind: 'text', props: { xywh: '[0,0,1,1]', text: [{ insert: { image: 'https://example.org' } }] } }] },
    { ...envelope(), assets: [{ key: 'unreferenced', mime: 'image/png', bytes: '' }] },
  ]) expect(() => validateTemplateEnvelope(value)).toThrow();
  const original = validateTemplateIntent(intent()).intent;
  expect(templateIntentDigest(original)).toHaveLength(64);
  expect(templateIntentDigest(original)).not.toBe(templateIntentDigest({ ...original, name: 'Changed' }));
});
