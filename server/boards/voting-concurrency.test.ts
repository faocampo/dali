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
import * as Y from 'yjs';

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

it('@09-03 same-account last-vote race cannot overspend and independent actors keep private revisions', async () => {
  await active(1); await joinActor(); await joinActor('editor');
  const first = await personal('add'), second = { ...first, tabId: 'second-tab', operationId: randomUUID() };
  let release!: () => void, arrived = 0;
  const gate = new Promise<void>(resolve => { release = resolve; });
  barrier = async () => { if (++arrived === 2) release(); await gate; };
  const outcomes = await Promise.all([act(first),act(second)]);
  expect(outcomes.map(r => r.statusCode).sort()).toEqual([200,409]);
  barrier = async () => {};
  expect((await act(await personal('add','editor'),'editor')).statusCode).toBe(200);
  expect(database.prepare('SELECT count FROM voting_ballots ORDER BY account_id').all()).toEqual([{ count: 1 },{ count: 1 }]);
  expect((await read()).json()).toMatchObject({ revision: 1, invitation: { revision: 2, remaining: 0 } });
  expect((await read('editor')).json()).toMatchObject({ revision: 1, invitation: { revision: 2, remaining: 0 } });
});
it('@09-03 duplicate exact intent applies once and changed digest conflicts', async () => {
  await active(); await joinActor();
  const input = await personal('add');
  expect((await act(input)).statusCode).toBe(200);
  expect((await act(input)).statusCode).toBe(200);
  expect((await act({ ...input, action: 'remove' })).statusCode).toBe(409);
  expect(database.prepare('SELECT count FROM voting_ballots').all()).toEqual([{ count: 1 }]);
  const receipts = database.prepare('SELECT result_json FROM voting_receipts').all() as { result_json: string }[];
  for (const receipt of receipts) expect(Object.keys(JSON.parse(receipt.result_json)).sort()).toEqual(['acknowledged','operationId','sessionId']);
});
it('@09-03 independent participant requests both commit against the same public revision', async () => {
  await active(); await joinActor(); await joinActor('editor');
  const owner = await personal('add'), editor = await personal('add','editor');
  let release!: () => void, arrived = 0;
  const gate = new Promise<void>(resolve => { release = resolve; });
  barrier = async () => { if (++arrived === 2) release(); await gate; };
  const results = await Promise.all([act(owner),act(editor,'editor')]);
  expect(results.map(r => r.statusCode)).toEqual([200,200]);
  for (const result of results) expect(result.json()).toMatchObject({ revision: 1, invitation: { revision: 2, remaining: 1, counts: [{ cardId: 'synthetic-card', count: 1 }] } });
  expect(database.prepare('SELECT count FROM voting_ballots').all()).toEqual([{ count: 1 },{ count: 1 }]);
});
it('@09-03 join is explicit and zero removal, exhausted allowance and stale generation are rejected', async () => {
  await active(1);
  expect((await act(await personal('add'))).statusCode).toBe(409);
  await joinActor();
  expect((await act(await personal('remove'))).statusCode).toBe(409);
  expect((await act(await personal('add','owner',{ generation: 2 }))).statusCode).toBe(409);
  expect((await act(await personal('add','owner',{ sessionId: 'stale' }))).statusCode).toBe(409);
  expect((await act(await personal('add'))).statusCode).toBe(200);
  expect((await act(await personal('add'))).statusCode).toBe(409);
  expect((await act(await personal('remove'))).statusCode).toBe(200);
  expect(database.prepare('SELECT count FROM voting_ballots').all()).toEqual([]);
  expect((await read()).json().invitation.remaining).toBe(1);
});
it('@09-03 concurrent add and remove serialize against the same private revision', async () => {
  await active(3); await joinActor();
  expect((await act(await personal('add'))).statusCode).toBe(200);
  const add = await personal('add'), remove = await personal('remove');
  const results = await Promise.all([act(add),act(remove)]);
  expect(results.map(r => r.statusCode).sort()).toEqual([200,409]);
  const own = (await read()).json().invitation;
  const sum = (database.prepare('SELECT coalesce(sum(count),0) AS n FROM voting_ballots').get() as { n: number }).n;
  expect(own.remaining).toBe(3-sum);
  expect(own.revision).toBe(3);
});
it('@09-03 write loss at the barrier preserves confirmed ballots and prevents join or vote', async () => {
  await active(); await joinActor('editor');
  expect((await act(await personal('add','editor'),'editor')).statusCode).toBe(200);
  const input = await personal('add','editor');
  barrier = async () => { database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(board.summary.id,actors.editor!.accountId); };
  expect((await act(input,'editor')).statusCode).toBe(403);
  expect(database.prepare('SELECT count FROM voting_ballots').all()).toEqual([{ count: 1 }]);
  expect((await read('viewer')).json().invitation).toBeNull();
  expect((await read('owner')).json().invitation).toMatchObject({ joined: false, remaining: 2, counts: [] });
});
it('@09-03 transaction failure rolls back ballot and private revision with its receipt', async () => {
  await active(); await joinActor();
  database.exec("CREATE TRIGGER synthetic_receipt_fault BEFORE INSERT ON voting_receipts BEGIN SELECT RAISE(ABORT, 'synthetic rollback'); END;");
  expect((await act(await personal('add'))).statusCode).toBe(500);
  expect(database.prepare('SELECT count FROM voting_ballots').all()).toEqual([]);
  expect((await read()).json().invitation).toMatchObject({ revision: 1, remaining: 2 });
});
it('@09-03 permission loss and session expiry at the barrier prevent joining', async () => {
  await active();
  const editorJoin = await personal('join','editor');
  barrier = async () => { database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(board.summary.id,actors.editor!.accountId); };
  expect((await act(editorJoin,'editor')).statusCode).toBe(403);
  barrier = async () => { now += 86400001; };
  expect((await act(await personal('join'))).statusCode).toBe(401);
  expect(database.prepare('SELECT joined FROM voting_participants').all()).toEqual([{ joined: 0 },{ joined: 0 }]);
});
