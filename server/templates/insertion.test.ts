import { afterEach, beforeEach, expect, it } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import { buildApp } from '../app.js';
import { openDatabase, type AccountDatabase } from '../storage/database.js';
import { readRecoveryEpoch } from '../storage/recovery-state.js';
import { createOidcProvider, IDENTITY_COOKIE } from '../../tests/oidc-provider.js';
import type { FastifyInstance } from 'fastify';
import * as Y from 'yjs';
import { createHash } from 'node:crypto';
import { syntheticCanaries } from '../../tests/access-fixtures.js';
import { imageHash } from '../boards/blobs.js';
import { validateBackupDatabase } from '../storage/backup-validation.js';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { builtinEnvelope, templateWireContent } from '../../src/templates/catalog.js';

it('@10-06 admits only server-known built-in identities, exact revisions and content', async () => {
  const input = await insertion();
  expect((await insert({ ...input, templateId: 'invented-builtin' })).statusCode).toBe(404);
  expect((await insert({ ...input, templateId: 'builtin-native-proof-v1' })).statusCode).toBe(404);
  const source = builtinEnvelope('roadmap')!;
  const builtin = { ...input, templateId: 'roadmap', sourceDigest: createHash('sha256').update(JSON.stringify(templateWireContent(source))).digest('hex') };
  expect((await insert({ ...builtin, templateRevision: 2 })).json().code).toBe('TEMPLATE_REVISION_CONFLICT');
  expect((await insert({ ...builtin, sourceDigest: '0'.repeat(64) })).json().code).toBe('TEMPLATE_SOURCE_CHANGED');
  expect((await insert(builtin)).json().code).toBe('TEMPLATE_DELTA_MISMATCH');
  expect(database.prepare('SELECT count(*) AS n FROM document_receipts WHERE operation_id=?').get(input.operationId)).toEqual({ n: 0 });
});

async function insertion(withImage = false) {
  const bytes = syntheticCanaries().imageBytes, key = imageHash(bytes);
  const content = withImage ? { version:1,serializer:'blocksuite-0.22.4',objects:[{id:'image',kind:'affine:image',props:{xywh:'[0,0,32,32]',sourceId:key}}],assets:[{key,mime:'image/png',bytes:bytes.toString('base64')}] } : envelope();
  const published = await create({...intent(),envelope:content}); expect(published.statusCode).toBe(201);
  const stored = (database.prepare('SELECT update_bytes FROM board_documents WHERE board_id=? AND doc_id=?').get(board.summary.id, board.contentDocId) as { update_bytes: Buffer }).update_bytes;
  const doc = new Y.Doc(); Y.applyUpdate(doc, stored); const vector = Y.encodeStateVector(doc);
  const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
  const wrapper = surface.get('prop:elements') as Y.Map<unknown>;
  const elements = wrapper.get('value') as Y.Map<unknown>;
  const shape = new Y.Map<unknown>(); shape.set('id', 'inserted-card'); shape.set('type', 'shape'); shape.set('xywh', '[0,0,160,80]');
  const text = new Y.Text(); text.applyDelta([{ insert: 'Synthetic idea', attributes: { bold: true } }]); shape.set('text',text);
  if (withImage) {
    const image = new Y.Map<unknown>(); image.set('sys:id','inserted-card'); image.set('sys:flavour','affine:image'); image.set('sys:version',1); image.set('sys:children',new Y.Array());
    image.set('prop:xywh','[0,0,32,32]'); image.set('prop:sourceId',key); doc.getMap('blocks').set('inserted-card',image);
    (surface.get('sys:children') as Y.Array<string>).push(['inserted-card']);
  } else elements.set('inserted-card', shape);
  const delta = Buffer.from(Y.encodeStateAsUpdate(doc, vector)).toString('base64'); doc.destroy();
  const connected = (await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers(), payload: { tabId: 'insertion-tab', activate: true } })).json();
  const reserved = (await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/reserve`, headers: headers(), payload: { connectionId: connected.connectionId, objectIds: [`$dali:create:${connected.connectionId}`] } })).json();
  expect(typeof reserved.token).toBe('string');
  const source = database.prepare('SELECT content_json FROM templates WHERE id=?').get(published.json().templateId) as { content_json: string };
  return { operationId: randomUUID(), templateId: published.json().templateId, templateRevision: 1, sourceDigest: createHash('sha256').update(source.content_json).digest('hex'), epoch: board.recoveryEpoch,
    boardId: board.summary.id, docId: board.contentDocId, baseline: createHash('sha256').update(stored).digest('hex'), delta, ids: ['inserted-card'],
    connectionId: connected.connectionId, reservation: reserved.token };
}
const insert = (payload: object) => app.inject({ method: 'POST', url: '/api/templates/insertions', headers: headers(), payload });
const recovery = (input: Awaited<ReturnType<typeof insertion>>) => ({operationId:input.operationId,identity:['template-insert',input.boardId,input.docId,input.epoch,input.templateId,input.templateRevision,
  createHash('sha256').update(JSON.stringify([input.baseline,input.sourceDigest,input.delta,input.ids,input.connectionId,input.reservation])).digest('hex')]});
const check = (input: Awaited<ReturnType<typeof insertion>>, action = 'reconcile', actor = 'owner') => app.inject({method:'POST',url:`/api/templates/insertions/${action}`,headers:headers(actor),payload:recovery(input)});
const stored = () => (database.prepare('SELECT update_bytes FROM board_documents WHERE board_id=? AND doc_id=?').get(board.summary.id,board.contentDocId) as {update_bytes:Buffer}).update_bytes;

async function targetedInsertion(withImage = false) {
  const seed = new Y.Doc(); Y.applyUpdate(seed, stored());
  const blocks = seed.getMap<Y.Map<unknown>>('blocks');
  const surface = [...blocks.values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
  const frame = new Y.Map<unknown>();
  for (const [key, value] of Object.entries({ 'sys:id': 'target-screen', 'sys:flavour': 'affine:frame', 'sys:version': 1,
    'prop:xywh': '[0,0,1280,800]', 'prop:daliMockupScreen': 1, 'prop:childElementIds': {} })) frame.set(key, value);
  frame.set('sys:children', new Y.Array()); frame.set('prop:title', new Y.Text('Synthetic screen'));
  frame.set('prop:childElementIds', new Y.Map());
  blocks.set('target-screen', frame); (surface.get('sys:children') as Y.Array<string>).push(['target-screen']);
  database.prepare('UPDATE board_documents SET update_bytes=? WHERE board_id=? AND doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(seed)), board.summary.id, board.contentDocId);
  seed.destroy();
  const input = await insertion(withImage);
  await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/release`, headers: headers(), payload: { connectionId: input.connectionId, token: input.reservation } });
  const reserved = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/reserve`, headers: headers(),
    payload: { connectionId: input.connectionId, objectIds: ['target-screen', `$dali:create:${input.connectionId}`] } });
  expect(reserved.statusCode).toBe(200);
  const doc = new Y.Doc(); Y.applyUpdate(doc, stored()); const vector = Y.encodeStateVector(doc);
  Y.applyUpdate(doc, Buffer.from(input.delta, 'base64'));
  (doc.getMap<Y.Map<unknown>>('blocks').get('target-screen')!.get('prop:childElementIds') as Y.Map<boolean>).set('inserted-card', true);
  const delta = Buffer.from(Y.encodeStateAsUpdate(doc, vector)).toString('base64'); doc.destroy();
  return { ...input, delta, reservation: reserved.json().token as string, targetFrameId: 'target-screen' };
}

it('@11-04-target admits exact screen membership and binds receipt to that destination', async () => {
  const input = await targetedInsertion(); const response = await insert(input);
  expect(response.statusCode, response.body).toBe(201);
  expect((await insert(input)).json()).toEqual(response.json());
  expect((await insert({ ...input, targetFrameId: 'another-screen' })).json().code).toBe('TEMPLATE_INTENT_MISMATCH');
  const doc = new Y.Doc(); Y.applyUpdate(doc, stored());
  expect((doc.getMap<Y.Map<unknown>>('blocks').get(input.targetFrameId)!.get('prop:childElementIds') as Y.Map<boolean>).toJSON()).toEqual({ 'inserted-card': true });
  doc.destroy();
});

it('@11-04-target rejects changed target properties and missing membership without durable effects', async () => {
  const input = await targetedInsertion(); const before = stored();
  for (const patch of [{ 'prop:title': 'Changed' }, { 'prop:childElementIds': {} }, { 'prop:daliMockupScreen': 2 }]) {
    const doc = new Y.Doc(); Y.applyUpdate(doc, before); const vector = Y.encodeStateVector(doc);
    Y.applyUpdate(doc, Buffer.from(input.delta, 'base64'));
    const frame = doc.getMap<Y.Map<unknown>>('blocks').get(input.targetFrameId)!;
    for (const [key, value] of Object.entries(patch)) frame.set(key, value);
    const delta = Buffer.from(Y.encodeStateAsUpdate(doc, vector)).toString('base64'); doc.destroy();
    expect((await insert({ ...input, delta })).statusCode).toBe(409);
    expect(stored()).toEqual(before);
    expect(database.prepare('SELECT count(*) AS n FROM operations WHERE operation_id=?').get(input.operationId)).toEqual({ n: 0 });
  }
});

it('@11-04-races preserves nonempty membership and rejects old-child removal, unrelated edits and extra roots', async () => {
  const input = await targetedInsertion();
  const seed = new Y.Doc(); Y.applyUpdate(seed, stored());
  const blocks = seed.getMap<Y.Map<unknown>>('blocks');
  const surface = [...blocks.values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
  const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<unknown>;
  for (const id of ['old-child', 'outside']) {
    const shape = new Y.Map<unknown>(); shape.set('id', id); shape.set('type', 'shape'); shape.set('xywh', '[800,500,20,20]'); elements.set(id, shape);
  }
  (blocks.get(input.targetFrameId)!.get('prop:childElementIds') as Y.Map<boolean>).set('old-child', true);
  const baseline = Buffer.from(Y.encodeStateAsUpdate(seed)); seed.destroy();
  database.prepare('UPDATE board_documents SET update_bytes=? WHERE board_id=? AND doc_id=?').run(baseline, board.summary.id, board.contentDocId);
  // Acquire the complete current closure, including the existing child.
  await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/release`, headers: headers(), payload: { connectionId: input.connectionId, token: input.reservation } });
  const reserved = (await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/reserve`, headers: headers(), payload: { connectionId: input.connectionId, objectIds: ['target-screen', 'old-child', `$dali:create:${input.connectionId}`] } })).json();
  for (const kind of ['remove', 'extra', 'unrelated', 'metadata', 'bounds']) {
    const doc = new Y.Doc(); Y.applyUpdate(doc, baseline); const vector = Y.encodeStateVector(doc); Y.applyUpdate(doc, Buffer.from(input.delta, 'base64'));
    const frame = doc.getMap<Y.Map<unknown>>('blocks').get(input.targetFrameId)!;
    if (kind === 'remove') (frame.get('prop:childElementIds') as Y.Map<boolean>).delete('old-child');
    if (kind === 'extra') (frame.get('prop:childElementIds') as Y.Map<boolean>).set('outside', true);
    if (kind === 'bounds') frame.set('prop:xywh', '[0,0,100,100]');
    if (kind === 'metadata') doc.getMap('meta').set('tampered', true);
    if (kind === 'unrelated') {
      const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
      ((surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>).get('outside')!.set('xywh', '[0,0,20,20]');
    }
    const delta = Buffer.from(Y.encodeStateAsUpdate(doc, vector)).toString('base64'); doc.destroy();
    expect((await insert({ ...input, delta, baseline: createHash('sha256').update(baseline).digest('hex'), reservation: reserved.token })).statusCode, kind).toBe(409);
    expect(stored()).toEqual(baseline);
    expect(database.prepare('SELECT count(*) AS n FROM document_receipts WHERE operation_id=?').get(input.operationId)).toEqual({ n: 0 });
  }
  const valid = new Y.Doc(); Y.applyUpdate(valid, baseline); const vector = Y.encodeStateVector(valid); Y.applyUpdate(valid, Buffer.from(input.delta, 'base64'));
  const delta = Buffer.from(Y.encodeStateAsUpdate(valid, vector)).toString('base64'); valid.destroy();
  expect((await insert({ ...input, delta, baseline: createHash('sha256').update(baseline).digest('hex'), reservation: reserved.token })).statusCode).toBe(201);
  const committed = new Y.Doc(); Y.applyUpdate(committed, stored());
  expect((committed.getMap<Y.Map<unknown>>('blocks').get(input.targetFrameId)!.get('prop:childElementIds') as Y.Map<boolean>).toJSON()).toEqual({ 'old-child': true, 'inserted-card': true }); committed.destroy();
});

it('@11-04-races rejects missing, unmarked, locked and foreign target identities', async () => {
  const input = await targetedInsertion(); const baseline = stored();
  for (const targetFrameId of ['missing-screen', 'inserted-card', board.contentDocId]) {
    expect((await insert({ ...input, targetFrameId })).statusCode).toBe(409); expect(stored()).toEqual(baseline);
  }
  for (const patch of [{ 'prop:daliMockupScreen': 2 }, { 'prop:daliMockupScreen': undefined }, { 'prop:lockedBySelf': true }]) {
    const doc = new Y.Doc(); Y.applyUpdate(doc, baseline);
    const frame = doc.getMap<Y.Map<unknown>>('blocks').get(input.targetFrameId)!;
    for (const [key, value] of Object.entries(patch)) value === undefined ? frame.delete(key) : frame.set(key, value);
    const bytes = Buffer.from(Y.encodeStateAsUpdate(doc)); doc.destroy();
    database.prepare('UPDATE board_documents SET update_bytes=? WHERE board_id=? AND doc_id=?').run(bytes, board.summary.id, board.contentDocId);
    expect((await insert({ ...input, baseline: createHash('sha256').update(bytes).digest('hex') })).statusCode).toBe(409);
    expect(stored()).toEqual(bytes);
  }
});

it('@11-04-races preserves strict byte, count, graph and target field validation', async () => {
  const input = await targetedInsertion(); const before = stored();
  for (const patch of [{ targetFrameId: null }, { targetFrameId: '' }, { targetFrameId: {} }, { extra: true }, { ids: [] }, { ids: [input.ids[0], input.ids[0]] }, { ids: Array.from({ length: 10001 }, (_, i) => `id-${i}`) }, { delta: 'invalid' }]) {
    expect((await insert({ ...input, ...patch })).statusCode).toBe(400); expect(stored()).toEqual(before);
  }
  // The inherited application error handler maps Fastify's body-limit error to 500.
  // Preserve that observed status while proving the size boundary has no durable effect.
  expect((await insert({ ...input, delta: 'a'.repeat(12 * 1024 * 1024 + 4) })).statusCode).toBe(500);
  expect(stored()).toEqual(before);
  const doc = new Y.Doc(); Y.applyUpdate(doc, before); Y.applyUpdate(doc, Buffer.from(input.delta, 'base64'));
  (doc.getMap<Y.Map<unknown>>('blocks').get(input.targetFrameId)!.get('prop:childElementIds') as Y.Map<boolean>).set(input.targetFrameId, true);
  expect((await insert({ ...input, delta: Buffer.from(Y.encodeStateAsUpdate(doc)).toString('base64') })).statusCode).toBe(409); doc.destroy();
  expect(stored()).toEqual(before);
});

it('@11-04-races target admission preserves authority baseline epoch and complete reservation checks', async () => {
  const input = await targetedInsertion(); const before = stored();
  for (const patch of [{ baseline: '0'.repeat(64) }, { sourceDigest: '0'.repeat(64) }, { templateRevision: 2 }, { epoch: randomUUID() }, { boardId: randomUUID() }, { docId: randomUUID() }, { connectionId: randomUUID() }, { reservation: randomUUID() }]) {
    expect((await insert({ ...input, ...patch })).statusCode).toBeGreaterThanOrEqual(400); expect(stored()).toEqual(before);
  }
  for (const actor of ['editor', 'viewer']) expect((await app.inject({ method: 'POST', url: '/api/templates/insertions', headers: headers(actor), payload: input })).statusCode).toBeGreaterThanOrEqual(400);
  await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/release`, headers: headers(), payload: { connectionId: input.connectionId, token: input.reservation } });
  const reserved = (await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/reserve`, headers: headers(), payload: { connectionId: input.connectionId, objectIds: [`$dali:create:${input.connectionId}`] } })).json();
  expect((await insert({ ...input, reservation: reserved.token })).json().code).toBe('RESERVATION_REQUIRED');
  expect(stored()).toEqual(before);
});

it('@11-04-races late failure rolls back target membership assets receipts and expanded reservation', async () => {
  const input = await targetedInsertion(true); const before = stored();
  database.exec("CREATE TRIGGER fail_target BEFORE INSERT ON operations WHEN NEW.kind LIKE '%template-insert%' BEGIN SELECT RAISE(ABORT,'synthetic target rollback'); END");
  expect((await insert(input)).statusCode).toBe(500); expect(stored()).toEqual(before);
  for (const table of ['board_blobs', 'document_receipts', 'document_action_properties']) expect(database.prepare(`SELECT count(*) AS n FROM ${table} WHERE board_id=?`).get(board.summary.id)).toEqual({ n: 0 });
  expect(database.prepare('SELECT count(*) AS n FROM operations WHERE operation_id=?').get(input.operationId)).toEqual({ n: 0 });
  database.exec('DROP TRIGGER fail_target');
  expect((await insert(input)).statusCode).toBe(201);
  const digest = createHash('sha256').update(JSON.stringify([input.baseline, input.sourceDigest, input.delta, input.ids, input.connectionId, input.reservation, input.targetFrameId])).digest('hex');
  const identity = ['template-insert', input.boardId, input.docId, input.epoch, input.templateId, input.templateRevision, digest];
  const response = await app.inject({ method: 'POST', url: '/api/templates/insertions/status', headers: headers(), payload: { operationId: input.operationId, identity } });
  expect(response.json().acknowledged).toBe(true);
  expect((await check(input, 'status')).json().code).toBe('TEMPLATE_INTENT_MISMATCH');
});

it('@11-04-races rejects a canonical new block attached to the wrong native parent', async () => {
  const input = await targetedInsertion(true), before = stored();
  const doc = new Y.Doc(); Y.applyUpdate(doc, before); const vector = Y.encodeStateVector(doc); Y.applyUpdate(doc, Buffer.from(input.delta, 'base64'));
  const blocks = [...doc.getMap<Y.Map<unknown>>('blocks').values()];
  const surface = blocks.find(block => block.get('sys:flavour') === 'affine:surface')!;
  const page = blocks.find(block => block.get('sys:flavour') === 'affine:page')!;
  const children = surface.get('sys:children') as Y.Array<string>;
  children.delete(children.toArray().indexOf('inserted-card'), 1); (page.get('sys:children') as Y.Array<string>).push(['inserted-card']);
  const delta = Buffer.from(Y.encodeStateAsUpdate(doc, vector)).toString('base64'); doc.destroy();
  expect((await insert({ ...input, delta })).statusCode).toBe(409); expect(stored()).toEqual(before);
});

let database: AccountDatabase, app: FastifyInstance;
let provider: Awaited<ReturnType<typeof createOidcProvider>>;
let actors: Record<string, { cookie: string; accountId: string }>;
let board: { summary: { id: string }; contentDocId: string; revision: number; recoveryEpoch: string };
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

it('@10-04 commits one native insertion with its original result identities', async () => {
  const input = await insertion(); const response = await insert(input);
  expect(response.statusCode).toBe(201);
  expect(response.json().ids).toEqual(['inserted-card']);
  expect((await insert(input)).json()).toEqual(response.json());
  expect((await insert({ ...input, ids: ['other'] })).statusCode).toBe(409);
});

it('@10-04 copies destination assets and survives source deletion with one receipt', async () => {
  const input = await insertion(true); const response = await insert(input); expect(response.statusCode).toBe(201);
  expect(database.prepare('SELECT count(*) AS n FROM board_blobs WHERE board_id=?').get(board.summary.id)).toEqual({n:1});
  database.prepare('DELETE FROM templates WHERE id=?').run(input.templateId);
  expect((await check(input,'status')).json()).toEqual(response.json());
  expect((await insert(input)).json()).toEqual(response.json());
  expect(database.prepare('SELECT count(*) AS n FROM document_receipts WHERE operation_id=?').get(input.operationId)).toEqual({n:1});
});

it('@10-04 rolls back destination assets, document, history and receipt on commit failure', async () => {
  const input = await insertion(true); const before = stored();
  database.exec("CREATE TRIGGER fail_insertion BEFORE INSERT ON operations WHEN NEW.kind LIKE '%template-insert%' BEGIN SELECT RAISE(ABORT,'synthetic rollback'); END");
  expect((await insert(input)).statusCode).toBe(500);
  expect(stored()).toEqual(before);
  for (const table of ['board_blobs','document_receipts','document_action_properties']) expect((database.prepare(`SELECT count(*) AS n FROM ${table} WHERE board_id=?`).get(board.summary.id) as {n:number}).n).toBe(0);
  expect((await check(input,'status')).json()).toEqual({status:'unknown'});
  database.exec('DROP TRIGGER fail_insertion'); expect((await insert(input)).statusCode).toBe(201);
});

it('@10-04 rejects stale source, destination, epoch and reservation identities', async () => {
  const input = await insertion(); const before = stored();
  for (const patch of [{templateRevision:2},{sourceDigest:'0'.repeat(64)},{baseline:'0'.repeat(64)},{epoch:randomUUID()},{reservation:randomUUID()},{docId:randomUUID()}]) {
    expect((await insert({...input,...patch})).statusCode).toBe(409); expect(stored()).toEqual(before);
  }
  expect((await app.inject({method:'POST',url:'/api/templates/insertions',headers:headers('viewer'),payload:input})).statusCode).toBe(403);
  expect((await app.inject({method:'POST',url:'/api/templates/insertions',headers:headers('editor'),payload:input})).statusCode).toBe(404);
});

it('@10-04 refuses a changed source property and leaves existing content unchanged', async () => {
  const input = await insertion(); const doc = new Y.Doc(); Y.applyUpdate(doc,stored()); Y.applyUpdate(doc,Buffer.from(input.delta,'base64'));
  const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(value => value.get('sys:flavour') === 'affine:surface')!;
  const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>;
  (elements.get('inserted-card')!.get('text') as Y.Text).insert(0,'Tampered ');
  const before = stored(); const delta = Buffer.from(Y.encodeStateAsUpdate(doc)).toString('base64'); doc.destroy();
  expect((await insert({...input,delta})).statusCode).toBe(409); expect(stored()).toEqual(before);
});

it('@10-04 deliberate reconciliation fences a held original while lookup remains unknown', async () => {
  const input = await insertion(); const before = stored();
  expect((await check(input,'status')).json()).toEqual({status:'unknown'});
  let release!: () => void, arrived!: () => void;
  const entered = new Promise<void>(resolve => {arrived=resolve;}); const gate = new Promise<void>(resolve => {release=resolve;});
  barrier = async () => {arrived(); await gate;};
  const sending = insert(input).then(response => response);
  try {
    await entered; const fenced = await check(input); expect(fenced.json().code).toBe('TEMPLATE_NOT_APPLIED');
    release(); expect((await sending).json()).toEqual(fenced.json()); expect(stored()).toEqual(before);
  } finally {release(); await sending;}
});

it('@10-04 hides outcomes after access loss and preserves uncertainty in a restored epoch', async () => {
  const input = await insertion(); expect((await insert(input)).statusCode).toBe(201);
  expect((await check(input,'status','editor')).json()).toEqual({status:'unknown'});
  database.prepare('UPDATE recovery_state SET epoch=?').run(randomUUID());
  expect((await check(input)).statusCode).toBe(409);
});

it('@10-04 verifies insertion receipts in backups and rejects corrupted result identities', async () => {
  const input = await insertion(true); expect((await insert(input)).statusCode).toBe(201);
  const directory = await mkdtemp(join(tmpdir(),'dali-insertion-'));
  try {
    const path = join(directory,'valid.sqlite'); await database.backup(path);
    expect(validateBackupDatabase(path).databaseVersion).toBe(15);
    database.prepare("UPDATE operations SET result=? WHERE operation_id=?").run(JSON.stringify({acknowledged:true,operationId:input.operationId,ids:[],previousRevision:1,revision:2}),input.operationId);
    const corrupt = join(directory,'corrupt.sqlite'); await database.backup(corrupt);
    expect(() => validateBackupDatabase(corrupt)).toThrow('Backup database validation failed');
  } finally { await rm(directory,{recursive:true,force:true}); }
});

it('@10-04 validates durable connector endpoints while native bounds remain local', async () => {
  const input = await insertion(); const doc = new Y.Doc(); Y.applyUpdate(doc,stored()); const vector = Y.encodeStateVector(doc);
  Y.applyUpdate(doc,Buffer.from(input.delta,'base64'));
  const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(value => value.get('sys:flavour') === 'affine:surface')!;
  const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>;
  const other = new Y.Map<unknown>(); other.set('id','second-card'); other.set('type','shape'); other.set('xywh','[200,0,160,80]'); elements.set('second-card',other);
  const connector = new Y.Map<unknown>(); connector.set('id','link'); connector.set('type','connector');
  connector.set('source',{id:'inserted-card',position:[1,0.5]}); connector.set('target',{id:'second-card',position:[0,0.5]}); elements.set('link',connector);
  const content = {...envelope(),objects:[...envelope().objects,{id:'second',kind:'shape',props:{xywh:'[200,0,160,80]'}},
    {id:'connector',kind:'connector',props:{xywh:'[160,40,40,0]',source:{id:'card',position:[1,0.5]},target:{id:'second',position:[0,0.5]}}}]};
  const json = JSON.stringify(content); database.prepare('UPDATE templates SET content_json=? WHERE id=?').run(json,input.templateId);
  input.sourceDigest = createHash('sha256').update(json).digest('hex'); input.ids.push('second-card','link'); input.delta = Buffer.from(Y.encodeStateAsUpdate(doc,vector)).toString('base64'); doc.destroy();
  expect((await insert(input)).statusCode).toBe(201);
});

it('@10-04 matches exact causal baselines despite private Undo retaining deleted values', async () => {
  const doc = new Y.Doc(); Y.applyUpdate(doc,stored());
  const page = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(value => value.get('sys:flavour') === 'affine:page')!;
  const manager = new Y.UndoManager(page);
  page.set('prop:title',new Y.Text('First title')); manager.stopCapturing(); page.set('prop:title',new Y.Text('Second title'));
  const raw = Buffer.from(Y.encodeStateAsUpdate(doc));
  database.prepare('UPDATE board_documents SET update_bytes=? WHERE board_id=? AND doc_id=?').run(raw,board.summary.id,board.contentDocId);
  const canonical = new Y.Doc(); Y.applyUpdate(canonical,raw); const normalized = Buffer.from(Y.encodeStateAsUpdate(canonical));
  expect(normalized.equals(raw)).toBe(false);
  const input = await insertion(); input.baseline = createHash('sha256').update(normalized).digest('hex');
  expect((await insert(input)).statusCode).toBe(201);
  manager.destroy(); doc.destroy(); canonical.destroy();
});
