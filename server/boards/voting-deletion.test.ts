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
async function signInVotingActor(target: FastifyInstance, identity: string) {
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

function seedVotingCard(db: AccountDatabase, docId: string, kind = 'shape', id = 'synthetic-card') {
  const row = db.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(docId) as { update_bytes: Buffer };
  const doc = new Y.Doc();
  try {
    Y.applyUpdate(doc, row.update_bytes);
    const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
    const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<unknown>;
    const shape = new Y.Map<unknown>();
    shape.set('id', id); shape.set('type', 'shape'); shape.set('shapeType', 'rect'); shape.set('xywh', '[0,0,160,120]'); shape.set('text', new Y.Text('Synthetic voting card'));
    elements.set(id, shape);
    if (kind === 'topic') {
      const map = new Y.Map<unknown>(), children = new Y.Map<unknown>();
      map.set('id','synthetic-map'); map.set('type','mindmap'); children.set(id,{ index: 'a0' }); map.set('children',children); elements.set('synthetic-map',map);
    }
    if (kind === 'note') {
      elements.delete(id);
      const note = new Y.Map<unknown>(); note.set('sys:id',id); note.set('sys:flavour','affine:note'); note.set('sys:children',new Y.Array()); note.set('prop:xywh','[0,0,160,120]');
      doc.getMap('blocks').set(id,note);
    }
    db.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)), docId);
    return id;
  } finally { doc.destroy(); }
}
const read = (actor = 'owner') => app.inject({ url: `/api/boards/${board.summary.id}/voting`, headers: headers(actor) });
const intent = () => ({ action: 'start', boardId: board.summary.id, docId: board.contentDocId,
  epoch: board.recoveryEpoch, tabId: 'synthetic-voting-tab', operationId: randomUUID(), expectedRevision: 0,
  cardIds: ['synthetic-card'], participants: [{ accountId: actors.owner!.accountId, allowance: 5 }] });
const act = (payload: object, actor = 'owner') => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/voting/actions`, headers: headers(actor), payload });


async function active(allowance = 2, kind = 'shape') {
  seedVotingCard(database,board.contentDocId,kind);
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

const bytes = () => (database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(board.contentDocId) as { update_bytes: Buffer }).update_bytes;
function deletion() {
  const doc = new Y.Doc(); Y.applyUpdate(doc,bytes());
  const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
  const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<unknown>;
  const vector = Y.encodeStateVector(doc); elements.delete('synthetic-card'); elements.delete('synthetic-map'); doc.getMap('blocks').delete('synthetic-card');
  const update = Y.encodeStateAsUpdate(doc,vector); doc.destroy(); return update;
}
const push = (update: Uint8Array, extra = {}, actor = 'owner') => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/docs/${board.contentDocId}/push`, headers: { ...headers(actor), 'content-type': 'application/octet-stream', ...extra }, payload: Buffer.from(update) });
const live = (action: string, payload: object) => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/${action}`, headers: headers(), payload });
async function reserveDeletion(kind = 'shape') {
  const connected = await live('connect',{ tabId: 'native-tab', activate: true }); expect(connected.statusCode).toBe(200);
  const connectionId = connected.json().connectionId as string;
  const reserved = await live('reserve',{ connectionId, objectIds: kind === 'topic' ? ['synthetic-card','synthetic-map'] : ['synthetic-card'] }); expect(reserved.statusCode).toBe(200);
  return { 'x-dali-connection': connectionId, 'x-dali-reservation': reserved.json().token as string, 'x-dali-operation': randomUUID() };
}
it.each(['shape','note','topic'])('@09-04 committed non-live deletion returns personal votes atomically: %s', async kind => {
  await active(2,kind); await joinActor(); await joinActor('editor');
  for (const actor of ['owner','editor']) expect((await act(await personal('add',actor),actor)).statusCode).toBe(200);
  expect((await push(deletion())).statusCode).toBe(200);
  expect((await read()).json().invitation.remaining).toBe(2);
  expect(database.prepare('SELECT count FROM voting_ballots').all()).toEqual([]);
  expect((await read()).json()).toMatchObject({ revision: 2, session: { state: 'active', cards: [{ available: 0, generation: 2 }] }, invitation: { revision: 3 } });
  expect((await read('editor')).json().invitation).toMatchObject({ remaining: 2, revision: 3 });
  expect((await read('viewer')).json().invitation).toBeNull();
});
it.each(['shape','note','topic'])('@09-04 live deletion receipt replay returns no second refund: %s', async kind => {
  await active(2,kind); await joinActor(); expect((await act(await personal('add'))).statusCode).toBe(200);
  const extra = await reserveDeletion(kind), update = deletion();
  const result = await push(update,extra); expect(result.statusCode).toBe(200);
  expect((await read()).json().invitation.remaining).toBe(2);
  const snapshot = (await read()).json();
  expect((await push(update,extra)).json()).toEqual(result.json());
  expect((await read()).json()).toEqual(snapshot);
  expect((await act(await personal('add'))).statusCode).toBe(409);
});
it('@09-04 rejected reservation and post-mutation failure preserve document and votes', async () => {
  await active(); await joinActor(); expect((await act(await personal('add'))).statusCode).toBe(200);
  const before = bytes(), snapshot = (await read()).json(), extra = await reserveDeletion(), update = deletion();
  expect((await push(update,{ ...extra, 'x-dali-reservation': 'invalid' })).statusCode).toBe(409);
  expect((await read()).json()).toEqual(snapshot);
  database.exec("CREATE TRIGGER synthetic_document_fault BEFORE INSERT ON document_receipts BEGIN SELECT RAISE(ABORT, 'synthetic rollback'); END;");
  expect((await push(update,extra)).statusCode).toBe(500);
  expect(bytes()).toEqual(before); expect((await read()).json()).toEqual(snapshot);
});
it('@09-04 zero-vote deletion preserves private revisions and leaves the session active', async () => {
  await active(); await joinActor();
  expect((await push(deletion())).statusCode).toBe(200);
  expect((await read()).json()).toMatchObject({ session: { state: 'active', cards: [{ available: 0 }] }, invitation: { revision: 1, remaining: 2 } });
});
it('@09-04 non-live write rejection and document-storage failure cannot refund votes', async () => {
  await active(); await joinActor(); expect((await act(await personal('add'))).statusCode).toBe(200);
  const before = bytes(), snapshot = (await read()).json(), update = deletion();
  expect((await push(update,{},'viewer')).statusCode).toBe(403);
  expect(bytes()).toEqual(before); expect((await read()).json()).toEqual(snapshot);
  database.exec("CREATE TRIGGER synthetic_storage_fault BEFORE UPDATE ON board_documents BEGIN SELECT RAISE(ABORT, 'synthetic rollback'); END;");
  expect((await push(update)).statusCode).toBe(500);
  expect(bytes()).toEqual(before); expect((await read()).json()).toEqual(snapshot);
});
