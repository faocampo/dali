import { afterEach, beforeEach, expect, it } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import { buildApp } from '../app.js';
import { openDatabase, type AccountDatabase } from '../storage/database.js';
import { readRecoveryEpoch } from '../storage/recovery-state.js';
import { createOidcProvider, IDENTITY_COOKIE } from '../../tests/oidc-provider.js';
import type { FastifyInstance } from 'fastify';

import { createHash } from 'node:crypto';
import * as Y from 'yjs';
import { seedDocuments, type BoardRow } from '../boards/routes.js';
import { expireTemplateBoardStages } from './new-board.js';
import { syntheticCanaries } from '../../tests/access-fixtures.js';
import { imageHash } from '../boards/blobs.js';
import { validateBackupDatabase } from '../storage/backup-validation.js';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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

async function boardIntent(withImage = false) {
  const imageBytes = syntheticCanaries().imageBytes, key = imageHash(imageBytes);
  const content = withImage ? { version: 1, serializer: 'blocksuite-0.22.4', objects: [{ id: 'image', kind: 'affine:image', props: { xywh: '[0,0,32,32]', sourceId: key } }], assets: [{ key, mime: 'image/png', bytes: imageBytes.toString('base64') }] } : envelope();
  const saved = await create({ ...intent(), envelope: content }); expect(saved.statusCode).toBe(201);
  const templateId = saved.json().templateId as string;
  const row = database.prepare('SELECT content_json FROM templates WHERE id=?').get(templateId) as { content_json: string };
  const title = 'Synthetic template board', manifest: string[] = withImage ? [key] : [], epoch = readRecoveryEpoch(database);
  const sourceDigest = createHash('sha256').update(row.content_json).digest('hex');
  const digest = createHash('sha256').update(JSON.stringify([title, manifest, templateId, 1, sourceDigest, epoch])).digest('hex');
  return { operationId: randomUUID(), title, manifest, template: { templateId, templateRevision: 1, sourceDigest, digest } };
}
const reserve = (payload: object, actor = 'owner') => app.inject({ method: 'POST', url: '/api/imports', headers: headers(actor), payload });
const commit = (id: string) => app.inject({ method: 'POST', url: `/api/imports/${id}/commit`, headers: headers(), payload: {} });
const reconcile = (input: Awaited<ReturnType<typeof boardIntent>>) => app.inject({ method: 'POST', url: '/api/templates/boards/reconcile', headers: headers(), payload: { operationId: input.operationId, epoch: readRecoveryEpoch(database), templateId: input.template.templateId, templateRevision: input.template.templateRevision, digest: input.template.digest } });
async function stage(withImage = false) {
  const input = await boardIntent(withImage), reserved = await reserve(input); expect(reserved.statusCode).toBe(200);
  const d = reserved.json().result;
  // Use the production native seed serializer in a rolled-back fixture transaction.
  let root!: Buffer, content!: Buffer;
  const rollback = Symbol('fixture');
  try { database.transaction(() => {
    database.prepare('INSERT INTO boards(id,owner_id,title,root_doc_id,content_doc_id,created_at,updated_at,revision) VALUES(?,?,?,?,?,?,?,1)').run(d.summary.id, actors.owner!.accountId, d.summary.title, d.rootDocId, d.contentDocId, Date.now(), Date.now());
    seedDocuments(database, { id: d.summary.id, root_doc_id: d.rootDocId, content_doc_id: d.contentDocId, title: d.summary.title, created_at: Date.now() } as BoardRow);
    root = (database.prepare('SELECT update_bytes FROM board_documents WHERE board_id=? AND doc_id=?').get(d.summary.id, d.rootDocId) as { update_bytes: Buffer }).update_bytes;
    content = (database.prepare('SELECT update_bytes FROM board_documents WHERE board_id=? AND doc_id=?').get(d.summary.id, d.contentDocId) as { update_bytes: Buffer }).update_bytes;
    throw rollback;
  })(); } catch (cause) { if (cause !== rollback) throw cause; }
  const doc = new Y.Doc(); Y.applyUpdate(doc, content);
  const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
  const id = randomUUID();
  if (withImage) {
    const image = new Y.Map<unknown>(); image.set('sys:id', id); image.set('sys:flavour', 'affine:image'); image.set('sys:version', 1); image.set('sys:children', new Y.Array()); image.set('prop:xywh', '[0,0,32,32]'); image.set('prop:sourceId', input.manifest[0]);
    doc.getMap('blocks').set(id, image); (surface.get('sys:children') as Y.Array<string>).push([id]);
  } else {
    const shape = new Y.Map<unknown>(); shape.set('id', id); shape.set('type', 'shape'); shape.set('xywh', '[0,0,160,80]');
    const text = new Y.Text(); text.applyDelta([{ insert: 'Synthetic idea', attributes: { bold: true } }]); shape.set('text', text);
    ((surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<unknown>).set(id, shape);
  }
  const payload = { root: root.toString('base64'), content: Buffer.from(Y.encodeStateAsUpdate(doc)).toString('base64'), manifest: input.manifest, templateIds: [id] }; doc.destroy();
  const uploaded = await app.inject({ method: 'PUT', url: `/api/imports/${input.operationId}/document`, headers: headers(), payload });
  expect(uploaded.statusCode, uploaded.body).toBe(200);
  const imageBytes = withImage ? (database.prepare('SELECT bytes FROM template_blobs WHERE template_id=?').get(input.template.templateId) as { bytes: Buffer }).bytes : undefined;
  if (withImage) expect((await app.inject({ method: 'PUT', url: `/api/imports/${input.operationId}/blobs/${input.manifest[0]}`, headers: { ...headers(), 'content-type': 'image/png' }, payload: imageBytes })).statusCode).toBe(200);
  return { input, d, payload, imageBytes };
}

it('@10-07 reserves a board bound to its exact reviewed private template', async () => {
  const input = await boardIntent();
  const response = await reserve(input);
  expect(response.statusCode).toBe(200);
  expect(response.json().status).toBe('staging');
  expect((await reserve(input)).json()).toEqual(response.json());
  expect((await reserve({ ...input, title: 'Changed attempted title' })).statusCode).toBe(409);
});

it('@10-07 blocks stale, deleted and foreign reviewed sources before reserving', async () => {
  const input = await boardIntent();
  expect((await reserve(input, 'editor')).statusCode).toBe(404);
  database.prepare('UPDATE templates SET revision=revision+1 WHERE id=?').run(input.template.templateId);
  expect((await reserve(input)).statusCode).toBe(409);
  database.prepare('DELETE FROM templates WHERE id=?').run(input.template.templateId);
  expect((await reserve(input)).statusCode).toBe(404);
  expect(database.prepare('SELECT count(*) AS n FROM import_staging').get()).toEqual({ n: 0 });
});

it('@10-07 retained Owner under global Viewer cannot reserve a template board', async () => {
  const input = await boardIntent();
  database.prepare("UPDATE members SET system_role='viewer' WHERE id=?").run(actors.owner!.accountId);
  expect((await reserve(input)).statusCode).toBe(403);
  expect(database.prepare('SELECT count(*) AS n FROM import_staging').get()).toEqual({ n: 0 });
});

it('@10-07 atomically publishes independent complete bytes and a minimal durable receipt', async () => {
  const { input, d, imageBytes } = await stage(true);
  expect((await commit(input.operationId)).statusCode).toBe(200);
  const receipt = database.prepare('SELECT result FROM operations WHERE operation_id=?').get(input.operationId) as { result: string };
  expect(JSON.parse(receipt.result)).toEqual({ acknowledged: true, operationId: input.operationId, boardId: d.summary.id, epoch: d.recoveryEpoch });
  database.prepare('DELETE FROM templates WHERE id=?').run(input.template.templateId);
  expect((await commit(input.operationId)).json().summary.id).toBe(d.summary.id);
  expect((await reconcile(input)).json().result.summary.id).toBe(d.summary.id);
  expect(database.prepare('SELECT bytes FROM board_blobs WHERE board_id=?').get(d.summary.id)).toEqual({ bytes: imageBytes });
  expect(database.prepare('SELECT count(*) AS n FROM import_staging').get()).toEqual({ n: 0 });
});

it.each(['revision', 'deleted', 'missing-image'] as const)('@10-07 blocks %s source changes after complete staging', async change => {
  const { input, d } = await stage(change === 'missing-image');
  if (change === 'revision') database.prepare('UPDATE templates SET revision=revision+1 WHERE id=?').run(input.template.templateId);
  if (change === 'deleted') database.prepare('DELETE FROM templates WHERE id=?').run(input.template.templateId);
  if (change === 'missing-image') database.prepare('DELETE FROM template_blobs WHERE template_id=?').run(input.template.templateId);
  expect([404, 409]).toContain((await commit(input.operationId)).statusCode);
  expect(database.prepare('SELECT id FROM boards WHERE id=?').get(d.summary.id)).toBeUndefined();
  expect((await reconcile(input)).json().result.code).toBe('TEMPLATE_NOT_APPLIED');
  expect((await commit(input.operationId)).json().acknowledged).toBe(false);
});

it('@10-07 rechecks global creation capability after awaited commit validation', async () => {
  const { input, d } = await stage();
  let release!: () => void, entered!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const arrived = new Promise<void>(resolve => { entered = resolve; });
  barrier = async () => { entered(); await gate; };
  const sending = commit(input.operationId).then(response => response);
  await arrived;
  database.prepare("UPDATE members SET system_role='viewer' WHERE id=?").run(actors.owner!.accountId);
  release(); expect((await sending).statusCode).toBe(403);
  expect(database.prepare('SELECT id FROM boards WHERE id=?').get(d.summary.id)).toBeUndefined();
  expect((await reconcile(input)).json().result.code).toBe('TEMPLATE_NOT_APPLIED');
});

it('@10-07 fences unknown originals and expires staged content after 24 hours', async () => {
  const absent = await boardIntent(); expect((await reconcile(absent)).json().result.acknowledged).toBe(false);
  expect((await reserve(absent)).json().result.acknowledged).toBe(false);
  const { input, d } = await stage();
  expireTemplateBoardStages(database, Date.now() + 86400001);
  expect((await reconcile(input)).json().result.code).toBe('TEMPLATE_STAGE_EXPIRED');
  expect((await commit(input.operationId)).json().acknowledged).toBe(false);
  expect(database.prepare('SELECT id FROM boards WHERE id=?').get(d.summary.id)).toBeUndefined();
  expect(database.prepare('SELECT count(*) AS n FROM import_staging').get()).toEqual({ n: 0 });
});

it('@10-07 freezes submitted document bytes and excludes comment companions', async () => {
  const { input, payload } = await stage();
  const upload = (body: object) => app.inject({ method: 'PUT', url: `/api/imports/${input.operationId}/document`, headers: headers(), payload: body });
  expect((await upload({ ...payload, commentEnvelope: {} })).statusCode).toBe(400);
  const doc = new Y.Doc(); Y.applyUpdate(doc, Buffer.from(payload.content, 'base64'));
  const page = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:page')!;
  (page.get('prop:title') as Y.Text).insert(0, 'Tampered');
  expect((await upload({ ...payload, content: Buffer.from(Y.encodeStateAsUpdate(doc)).toString('base64') })).statusCode).toBe(409);
  doc.destroy();
});

it('@10-07 rejects excluded metadata and altered native parent relationships', async () => {
  const { input, payload } = await stage(true);
  const upload = (content: string) => app.inject({ method: 'PUT', url: `/api/imports/${input.operationId}/document`, headers: headers(), payload: { ...payload, content } });
  const extra = new Y.Doc(); Y.applyUpdate(extra, Buffer.from(payload.content, 'base64'));
  extra.getMap('meta').set('comments', 'Excluded synthetic state');
  expect((await upload(Buffer.from(Y.encodeStateAsUpdate(extra)).toString('base64'))).statusCode).toBe(400); extra.destroy();
  const moved = new Y.Doc(); Y.applyUpdate(moved, Buffer.from(payload.content, 'base64'));
  const surface = [...moved.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
  (surface.get('sys:children') as Y.Array<string>).delete(0, 1);
  expect((await upload(Buffer.from(Y.encodeStateAsUpdate(moved)).toString('base64'))).statusCode).toBe(400); moved.destroy();
});

it('@10-07 includes staged, completed and rejected template board operations in verified backups', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'template-board-backup-'));
  const staged = await stage(true);
  const completed = await stage(); expect((await commit(completed.input.operationId)).statusCode).toBe(200);
  const absent = await boardIntent(); expect((await reconcile(absent)).statusCode).toBe(200);
  const path = join(directory, 'synthetic.sqlite'); await database.backup(path);
  expect((await validateBackupDatabase(path)).counts.stagedImports).toBe(1);
  expect(database.prepare('SELECT operation_id FROM import_staging').get()).toEqual({ operation_id: staged.input.operationId });
});

it('@10-07 fences a held reservation and rejects restored epochs and another account receipts', async () => {
  const input = await boardIntent();
  let release!: () => void, entered!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const arrived = new Promise<void>(resolve => { entered = resolve; });
  barrier = async () => { entered(); await gate; };
  const sending = reserve(input).then(response => response); await arrived;
  expect((await reconcile(input)).json().result.code).toBe('TEMPLATE_NOT_APPLIED');
  release(); expect((await sending).json().result.acknowledged).toBe(false);
  barrier = async () => {};
  const other = await app.inject({ url: `/api/operations/${input.operationId}`, headers: headers('editor') });
  expect(other.json()).toEqual({ status: 'unknown' });
  const stale = await app.inject({ method: 'POST', url: '/api/templates/boards/reconcile', headers: { ...headers(), 'x-dali-recovery-epoch': randomUUID() }, payload: { operationId: input.operationId, epoch: readRecoveryEpoch(database), templateId: input.template.templateId, templateRevision: 1, digest: input.template.digest } });
  expect(stale.statusCode).toBe(409);
  expect(database.prepare('SELECT count(*) AS n FROM import_staging').get()).toEqual({ n: 0 });
});
