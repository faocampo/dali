import { afterEach, beforeEach, expect, it } from 'vitest';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import type { FastifyInstance } from 'fastify';
import * as Y from 'yjs';
import { buildApp } from '../app.js';
import { openDatabase, type AccountDatabase } from '../storage/database.js';
import { publishBackup } from '../storage/backup.js';
import { readRecoveryEpoch } from '../storage/recovery-state.js';
import { createOidcProvider, IDENTITY_COOKIE } from '../../tests/oidc-provider.js';
import { syntheticCanaries } from '../../tests/access-fixtures.js';
import { imageHash } from './blobs.js';

let directory: string; let destination: string; let database: AccountDatabase; let app: FastifyInstance;
let provider: Awaited<ReturnType<typeof createOidcProvider>>; let config: Record<string, string>;
const origin = 'http://127.0.0.1:5499';
let board: { summary: { id: string }; rootDocId: string; contentDocId: string; recoveryEpoch: string };
let barrier: () => Promise<void> = async () => {};
let actors: Record<string, { cookie: string; accountId: string }>;
const headers = (actor = 'owner') => ({ cookie: actors[actor]!.cookie, 'x-dali-account': actors[actor]!.accountId, 'x-dali-request': '1', 'x-dali-recovery-epoch': board?.recoveryEpoch ?? readRecoveryEpoch(database), origin });
const png = syntheticCanaries().imageBytes; const imageKey = imageHash(png);
const options = () => ({ database, destination: { directory: destination, independentStorage: true as const }, applicationVersion: '0.1.0' });
async function signIn(target: FastifyInstance, identity: string) {
  const cookieOf = (values: string | string[] | undefined) => (Array.isArray(values) ? values.at(-1) : values)!.split(';')[0]!;
  const start = await target.inject('/auth/start');
  const authorize = await fetch(start.headers.location!, { redirect: 'manual', headers: { cookie: `${IDENTITY_COOKIE}=${identity}` } });
  const callback = new URL(authorize.headers.get('location')!);
  const response = await target.inject({ url: callback.pathname + callback.search, headers: { cookie: cookieOf(start.headers['set-cookie']) } });
  const cookie = cookieOf(response.headers['set-cookie']);
  const session = await target.inject({ url: '/api/session', headers: { cookie } });
  expect(session.statusCode).toBe(200); return { cookie, accountId: session.json().accountId as string };
}
beforeEach(async () => {
  barrier = async () => {};
  directory = await mkdtemp(join(tmpdir(), 'dali-backup-')); destination = join(directory, 'synthetic-independent'); await mkdir(destination, { mode: 0o700 });
  const registration = { clientId: 'synthetic-backup', clientSecret: randomBytes(32).toString('hex'), redirectUri: origin + '/auth/callback' };
  provider = await createOidcProvider({ port: 0, clients: [registration] }); database = openDatabase(join(directory, 'live.sqlite'));
  config = { DALI_ORIGIN: origin, DALI_DATABASE_PATH: database.name, DALI_SESSION_SECRET: randomBytes(32).toString('hex'), DALI_SESSION_TTL_MS: '86400000',
    DALI_OIDC_ISSUER: provider.issuer, DALI_OIDC_CLIENT_ID: registration.clientId, DALI_OIDC_CLIENT_SECRET: registration.clientSecret,
    DALI_OIDC_CALLBACK_URL: registration.redirectUri, DALI_INTERNAL_CLAIM: 'membership', DALI_INTERNAL_VALUES_JSON: '["internal"]', DALI_INTERNAL_EMAIL_DOMAINS_JSON: '["example.org"]' };
  app = await buildApp({ storagePolicy: { kind: 'fixture' }, database, config, beforeCommit: () => barrier() }); actors = {};
  for (const identity of ['owner', 'editor', 'viewer', 'nonMember']) actors[identity] = await signIn(app, identity);
  board = undefined as unknown as typeof board;
  const created = await app.inject({ method: 'POST', url: '/api/boards', headers: headers(), payload: { operationId: randomUUID(), title: 'Synthetic backup' } });
  expect(created.statusCode).toBe(201); board = created.json();
  for (const role of ['editor', 'viewer']) database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board.summary.id, actors[role]!.accountId, role);
  const image = await app.inject({ method: 'PUT', url: `/api/boards/${board.summary.id}/blobs/${imageKey}`, headers: { ...headers(), 'content-type': 'image/png' }, payload: png }); expect(image.statusCode).toBe(200);
  const row = database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(board.contentDocId) as { update_bytes: Buffer };
  const doc = new Y.Doc(); Y.applyUpdate(doc, row.update_bytes);
  const imageBlock = new Y.Map(); imageBlock.set('sys:id', 'synthetic-image'); imageBlock.set('sys:flavour', 'affine:image'); imageBlock.set('prop:sourceId', imageKey);
  doc.getMap('blocks').set('synthetic-image', imageBlock); doc.getMap('meta').set('synthetic-padding', 'x'.repeat(600_000));
  const pushed = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/docs/${board.contentDocId}/push`, headers: { ...headers(), 'content-type': 'application/octet-stream' }, payload: Buffer.from(Y.encodeStateAsUpdate(doc)) }); doc.destroy(); expect(pushed.statusCode).toBe(200);
});
afterEach(async () => { await app?.close(); if (database?.open) database.close(); await provider?.close(); if (directory) await rm(directory, { recursive: true, force: true }); });

async function intent(action = 'send') {
  const base = `/api/boards/${board.summary.id}`;
  const connected = await app.inject({ method: 'POST', url: base + '/live/connect', headers: headers(), payload: { tabId: 'synthetic-tab', activate: true } });
  expect(connected.statusCode).toBe(200); const connectionId = connected.json().connectionId;
  const reserved = await app.inject({ method: 'POST', url: base + '/live/reserve', headers: headers(), payload: { connectionId, objectIds: ['synthetic-image'] } });
  expect(reserved.statusCode).toBe(200);
  const semantic = { boardId: board.summary.id, entityId: 'synthetic-image', docId: board.contentDocId, operationId: randomUUID(), tabId: 'synthetic-tab', epoch: board.recoveryEpoch, action, body: 'Synthetic exact intent', expectedVersion: null };
  return { ...semantic, digest: createHash('sha256').update(JSON.stringify(semantic)).digest('hex'), connectionId, reservationToken: reserved.json().token };
}
const operationUrl = (value: { operationId: string }) => `/api/boards/${board.summary.id}/comments/operations/${value.operationId}`;
const send = (value: object) => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/comments/synthetic-image/operations`, headers: headers(), payload: value });
const check = (value: { operationId: string; tabId: string; digest: string; epoch: string }, actor = 'owner') => app.inject({ url: operationUrl(value) + `?tabId=${value.tabId}&digest=${value.digest}&epoch=${value.epoch}`, headers: headers(actor) });
it('@07-03-02 exact receipt lookup survives restart and hidden anchor without a valid lease', async () => {
  const value = await intent(); const sent = await send(value); expect(sent.statusCode).toBe(200);
  const result = sent.json(); expect((await check(value)).json()).toEqual({ status: 'acknowledged', result });
  await app.close(); database.close(); database = openDatabase(join(directory, 'live.sqlite'));
  app = await buildApp({ database, config, storagePolicy: { kind: 'fixture' } });
  expect((await check(value)).json()).toEqual({ status: 'acknowledged', result });
  const row = database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(board.contentDocId) as { update_bytes: Buffer };
  const doc = new Y.Doc(); Y.applyUpdate(doc, row.update_bytes); doc.getMap('blocks').delete('synthetic-image');
  database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)), board.contentDocId); doc.destroy();
  expect((await check(value)).json()).toEqual({ status: 'acknowledged', result });
  expect((await send({ ...value, connectionId: 'expired', reservationToken: 'expired' })).json()).toEqual(result);
  expect((await send({ ...value, body: 'Changed' })).statusCode).toBe(409);
  expect((await check({ ...value, digest: 'a'.repeat(64) })).statusCode).toBe(409);
  expect(database.prepare('SELECT count(*) AS n FROM comment_messages').get()).toEqual({ n: 1 });
});
for (const action of ['send', 'edit', 'delete', 'resolve', 'reopen']) it(`@07-03-02 cancellation permanently fences delayed ${action} and preserves backup compatibility`, async () => {
  const value = await intent(action);
  expect((await check(value)).json()).toEqual({ status: 'unknown' });
  const cancelled = await app.inject({ method: 'POST', url: operationUrl(value) + '/reconcile', headers: headers(), payload: { ...value, mode: 'cancel' } });
  expect(cancelled.statusCode).toBe(200); expect(cancelled.json().status).toBe('rejected');
  expect((await send(value)).json()).toEqual(cancelled.json().result);
  expect((await send({ ...value, body: 'Changed' })).statusCode).toBe(409);
  expect(database.prepare('SELECT count(*) AS n FROM comment_messages').get()).toEqual({ n: 0 });
  expect((await publishBackup(options())).manifest.counts.comment_receipts).toBe(1);
});
it('@07-03-02 commit boundary rechecks revoked authority', async () => {
  const value = await intent();
  barrier = async () => { database.prepare('UPDATE boards SET owner_id=? WHERE id=?').run(actors.editor!.accountId, board.summary.id); database.prepare('DELETE FROM board_grants WHERE board_id=?').run(board.summary.id); };
  expect((await send(value)).statusCode).toBe(404);
  expect(database.prepare('SELECT count(*) AS n FROM comment_messages').get()).toEqual({ n: 0 });
});
it('@07-03-02 delayed commit remains unknown until cancellation fences it', async () => {
  const value = await intent(); let release!: () => void; let entered = false;
  const held = new Promise<void>(resolve => { release = resolve; });
  barrier = async () => { entered = true; await held; };
  const sending = send(value).then(response => response);
  try {
    await new Promise(resolve => setTimeout(resolve, 20)); expect(entered).toBe(true);
    expect((await check(value)).json()).toEqual({ status: 'unknown' });
    barrier = async () => {};
    const cancelled = await app.inject({ method: 'POST', url: operationUrl(value) + '/reconcile', headers: headers(), payload: { ...value, mode: 'cancel' } });
    expect(cancelled.json().status).toBe('rejected'); release(); expect((await sending).json()).toEqual(cancelled.json().result);
  } finally { release(); await sending; }
});
it('@07-03-02 foreign and revoked accounts cannot inspect private receipts', async () => {
  const value = await intent(); await send(value);
  expect((await check(value, 'viewer')).json()).toEqual({ status: 'unknown' });
  database.prepare('DELETE FROM board_grants WHERE board_id=?').run(board.summary.id);
  expect((await check(value, 'viewer')).statusCode).toBe(404);
});

for (const order of [['First', 'Second'], ['Second', 'First']]) it(`@07-03-02 first sends converge in ${order.join('-')} arrival order`, async () => {
  const value = await intent();
  const responses = await Promise.all(order.map(body => send({ ...value, operationId: randomUUID(), body })));
  for (const response of responses) expect(response.statusCode).toBe(200);
  expect(database.prepare('SELECT count(*) AS n FROM comment_threads').get()).toEqual({ n: 1 });
  expect(database.prepare('SELECT body,sequence FROM comment_messages ORDER BY sequence').all()).toEqual(order.map((body, index) => ({ body, sequence: index + 1 })));
});
