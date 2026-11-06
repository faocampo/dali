import { afterEach, beforeEach, expect, it } from 'vitest';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildApp } from '../app.js';
import { openDatabase, type AccountDatabase } from '../storage/database.js';
import { readRecoveryEpoch } from '../storage/recovery-state.js';
import { createOidcProvider, IDENTITY_COOKIE } from '../../tests/oidc-provider.js';
import type { FastifyInstance } from 'fastify';
import * as Y from 'yjs';
import { publishBackup } from '../storage/backup.js';

let directory: string, database: AccountDatabase, app: FastifyInstance;
let provider: Awaited<ReturnType<typeof createOidcProvider>>;
let config: Record<string, string>, now: number;
let board: { summary: { id: string }; recoveryEpoch: string; contentDocId: string };
let actors: Record<string, { cookie: string; accountId: string }>;
let barrier: () => Promise<void>;
const origin = 'http://127.0.0.1:5499';
const headers = (actor = 'owner') => ({ cookie: actors[actor]!.cookie, 'x-dali-account': actors[actor]!.accountId,
  'x-dali-request': '1', origin, 'x-dali-recovery-epoch': board?.recoveryEpoch ?? readRecoveryEpoch(database) });
const startApp = () => buildApp({ database, config, now: () => now, storagePolicy: { kind: 'fixture' }, beforeCommit: () => barrier() });
export async function signInVotingActor(target: FastifyInstance, identity: string) {
  const cookieOf = (v: string | string[] | undefined) => (Array.isArray(v) ? v.at(-1) : v)!.split(';')[0]!;
  const start = await target.inject('/auth/start');
  const auth = await fetch(start.headers.location!, { redirect: 'manual', headers: { cookie: `${IDENTITY_COOKIE}=${identity}` } });
  const callback = new URL(auth.headers.get('location')!);
  const reply = await target.inject({ url: callback.pathname + callback.search, headers: { cookie: cookieOf(start.headers['set-cookie']) } });
  const cookie = cookieOf(reply.headers['set-cookie']);
  const session = await target.inject({ url: '/api/session', headers: { cookie } });
  expect(session.statusCode).toBe(200);
  return { cookie, accountId: session.json().accountId as string };
}
beforeEach(async () => {
  now = Date.now(); barrier = async () => {}; board = undefined!;
  directory = await mkdtemp(join(tmpdir(), 'dali-voting-'));
  const client = { clientId: 'synthetic-voting', clientSecret: randomBytes(32).toString('hex'), redirectUri: origin + '/auth/callback' };
  provider = await createOidcProvider({ port: 0, clients: [client] });
  database = openDatabase(join(directory, 'live.sqlite'));
  config = { DALI_ORIGIN: origin, DALI_DATABASE_PATH: database.name, DALI_SESSION_SECRET: randomBytes(32).toString('hex'), DALI_SESSION_TTL_MS: '86400000',
    DALI_OIDC_ISSUER: provider.issuer, DALI_OIDC_CLIENT_ID: client.clientId, DALI_OIDC_CLIENT_SECRET: client.clientSecret, DALI_OIDC_CALLBACK_URL: client.redirectUri,
    DALI_INTERNAL_CLAIM: 'membership', DALI_INTERNAL_VALUES_JSON: '["internal"]', DALI_INTERNAL_EMAIL_DOMAINS_JSON: '["example.org"]' };
  app = await startApp(); actors = {};
  for (const identity of ['owner', 'editor', 'viewer', 'nonMember']) actors[identity] = await signInVotingActor(app,identity);
  const created = await app.inject({ method: 'POST', url: '/api/boards', headers: headers(), payload: { operationId: randomUUID(), title: 'Synthetic voting' } });
  expect(created.statusCode).toBe(201); board = created.json();
  for (const role of ['editor', 'viewer']) database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board.summary.id, actors[role]!.accountId, role);
});
afterEach(async () => { await app?.close(); if (database?.open) database.close(); await provider?.close(); if (directory) await rm(directory, { recursive: true, force: true }); });

export function seedVotingCard(db: AccountDatabase, docId: string, id = 'synthetic-card') {
  const row = db.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(docId) as { update_bytes: Buffer };
  const doc = new Y.Doc();
  try {
    Y.applyUpdate(doc, row.update_bytes);
    const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
    const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<unknown>;
    const shape = new Y.Map<unknown>();
    shape.set('id', id); shape.set('type', 'shape'); shape.set('shapeType', 'rect'); shape.set('xywh', '[0,0,160,120]'); shape.set('text', new Y.Text('Synthetic voting card'));
    elements.set(id, shape);
    db.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)), docId);
    return id;
  } finally { doc.destroy(); }
}
const read = (actor = 'owner') => app.inject({ url: `/api/boards/${board.summary.id}/voting`, headers: headers(actor) });
const intent = () => ({ action: 'start', boardId: board.summary.id, docId: board.contentDocId,
  epoch: board.recoveryEpoch, tabId: 'synthetic-voting-tab', operationId: randomUUID(), expectedRevision: 0,
  cardIds: ['synthetic-card'], participants: [{ accountId: actors.owner!.accountId, allowance: 5 }] });
const act = (payload: object, actor = 'owner') => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/voting/actions`, headers: headers(actor), payload });


async function active(allowance = 2) {
  seedVotingCard(database,board.contentDocId);
  const started = await act({ ...intent(), participants: ['owner','editor'].map(actor => ({ accountId: actors[actor]!.accountId, allowance })) });
  expect(started.statusCode).toBe(200);
  return started.json().session.id as string;
}
const personal = async (action: 'join' | 'add' | 'remove', actor = 'owner', changes: object = {}) => {
  const snapshot = (await read(actor)).json();
  return { action, boardId: board.summary.id, docId: board.contentDocId, epoch: board.recoveryEpoch,
    tabId: 'tab-' + actor, operationId: randomUUID(), expectedRevision: snapshot.revision,
    sessionId: snapshot.session.id, privateRevision: snapshot.invitation.revision,
    ...(action === 'join' ? {} : { cardId: 'synthetic-card', generation: 1 }), ...changes };
};
const joinActor = async (actor = 'owner') => { expect((await act(await personal('join',actor),actor)).statusCode).toBe(200); };
const digestOf = (input: Awaited<ReturnType<typeof personal>>) => createHash('sha256').update(JSON.stringify([input.action,input.boardId,input.docId,input.epoch,input.tabId,input.operationId,input.expectedRevision,[input.sessionId,input.privateRevision,input.cardId,input.generation]])).digest('hex');
const check = (input: Awaited<ReturnType<typeof personal>>, actor = 'owner', digest = digestOf(input)) => app.inject({ url: `/api/boards/${board.summary.id}/voting/receipts/${input.operationId}?` + new URLSearchParams({ tabId: input.tabId, docId: input.docId, epoch: input.epoch, digest }), headers: headers(actor) });

it('@09-05 exact rejection fences a held original without changing ballots', async () => {
  await active(); await joinActor();
  const input = await personal('add');
  let release!: () => void, entered!: () => void;
  const arrived = new Promise<void>(resolve => { entered = resolve; });
  const gate = new Promise<void>(resolve => { release = resolve; });
  barrier = async () => { entered(); await gate; };
  const sending = act(input).then(response => response);
  try {
    await arrived;
    expect((await check(input)).json()).toEqual({ status: 'unknown' });
    const result = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/voting/reconcile`, headers: headers(), payload: input });
    expect(result.statusCode).toBe(200);
    expect(result.json().status).toBe('rejected');
    release();
    expect((await sending).json().acknowledged).toBe(false);
    expect(database.prepare('SELECT count FROM voting_ballots').all()).toEqual([]);
  } finally { release(); await sending; }
});

it('@09-05 exact receipts survive restart, protect actors and contain no ballot snapshots', async () => {
  await active(); await joinActor();
  const input = await personal('add'); expect((await act(input)).statusCode).toBe(200);
  await app.close(); database.close(); database = openDatabase(join(directory,'live.sqlite')); app = await startApp();
  const checked = await check(input);
  expect(checked.statusCode).toBe(200); expect(checked.headers['cache-control']).toBe('no-store');
  expect(checked.json()).toEqual({ status: 'acknowledged', result: { acknowledged: true, operationId: input.operationId, sessionId: input.sessionId } });
  expect((await check(input,'editor')).json()).toEqual({ status: 'unknown' });
  expect((await check(input,'owner','a'.repeat(64))).statusCode).toBe(409);
  const altered = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/voting/reconcile`, headers: headers(), payload: { ...input, action: 'remove' } });
  expect(altered.statusCode).toBe(409);
  expect(database.prepare('SELECT count FROM voting_ballots').all()).toEqual([{ count: 1 }]);
});

it('@09-05 current read access can fence after downgrade but revoked access cannot read receipts', async () => {
  await active(); await joinActor('editor'); const input = await personal('add','editor');
  database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(board.summary.id,actors.editor!.accountId);
  const result = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/voting/reconcile`, headers: headers('editor'), payload: input });
  expect(result.statusCode).toBe(200); expect(result.json().status).toBe('rejected');
  expect(database.prepare('SELECT count FROM voting_ballots').all()).toEqual([]);
  database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(board.summary.id,actors.editor!.accountId);
  expect((await check(input,'editor')).statusCode).toBe(404);
});

it('@09-05 backup validates minimal rejected receipts and rejects private or malformed payloads', async () => {
  await active(); await joinActor(); const input = await personal('add');
  expect((await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/voting/reconcile`, headers: headers(), payload: input })).statusCode).toBe(200);
  const destination = join(directory,'backup'); await mkdir(destination,{ mode: 0o700 });
  const backup = () => publishBackup({ database, destination: { directory: destination, independentStorage: true }, applicationVersion: '0.1.0' });
  expect((await backup()).manifest.counts.voting_receipts).toBe(3);
  for (const result of [
    { acknowledged: false, operationId: input.operationId, code: 'VOTING_NOT_APPLIED', counts: [] },
    { acknowledged: false, operationId: input.operationId, code: 'anything' },
    { acknowledged: false, operationId: 'wrong', code: 'VOTING_NOT_APPLIED' },
  ]) {
    database.prepare('UPDATE voting_receipts SET result_json=? WHERE operation_id=?').run(JSON.stringify(result),input.operationId);
    await expect(backup()).rejects.toThrow();
  }
});

it('@09-05 historical acknowledgments cannot restore ballots or reopen a terminal session', async () => {
  await active(); await joinActor(); const input = await personal('add'); expect((await act(input)).statusCode).toBe(200);
  database.prepare('DELETE FROM voting_ballots WHERE session_id=?').run(input.sessionId);
  database.prepare("UPDATE voting_sessions SET state='canceled',ended_at=? WHERE id=?").run(now,input.sessionId);
  const result = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/voting/reconcile`, headers: headers(), payload: input });
  expect(result.json()).toEqual({ status: 'acknowledged', result: { acknowledged: true, operationId: input.operationId, sessionId: input.sessionId } });
  expect((await act(input)).json()).toMatchObject({ session: { state: 'canceled' }, invitation: null });
  expect(database.prepare('SELECT count FROM voting_ballots').all()).toEqual([]);
});

it('@09-05 start rejection needs no session and epoch/document changes cannot fence another scope', async () => {
  seedVotingCard(database,board.contentDocId); const input = intent();
  const reconcile = (payload: object) => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/voting/reconcile`, headers: headers(), payload });
  expect((await reconcile({ ...input, epoch: 'old-epoch' })).statusCode).toBe(409);
  expect((await reconcile({ ...input, docId: 'other-document' })).statusCode).toBe(409);
  expect((await reconcile(input)).json()).toEqual({ status: 'rejected', result: { acknowledged: false, operationId: input.operationId, code: 'VOTING_NOT_APPLIED' } });
  expect((await act(input)).json().acknowledged).toBe(false);
  expect(database.prepare('SELECT id FROM voting_sessions').all()).toEqual([]);
});
