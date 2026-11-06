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

it('@09-01 session starts without joining and survives cold reopen', async () => {
  seedVotingCard(database, board.contentDocId);
  expect((await read()).json()).toMatchObject({ revision: 0, session: null });
  const result = await act(intent()); expect(result.statusCode).toBe(200);
  const snapshot = (await read()).json();
  expect(snapshot).toMatchObject({ revision: 1, session: { state: 'active', cards: [{ id: 'synthetic-card', generation: 1 }] }, invitation: { allowance: 5, joined: false } });
  expect((await read('viewer')).json()).toMatchObject({ invitation: null });
  const observer = (await read('viewer')).json();
  expect(Object.keys(observer).sort()).toEqual(['epoch','invitation','revision','session']);
  expect(Object.keys(observer.session).sort()).toEqual(['cards','docId','id','state']);
  expect(Object.keys(observer.session.cards[0]).sort()).toEqual(['available','generation','id','label']);
  await app.close(); database.close(); database = openDatabase(join(directory, 'live.sqlite')); app = await startApp();
  expect((await read()).json()).toEqual(snapshot);
});
it('@09-01 rejects stale scope, forged cards, invalid allowances and unauthorized writers', async () => {
  seedVotingCard(database, board.contentDocId);
  expect((await act(intent(), 'viewer')).statusCode).toBe(403);
  expect((await read('nonMember')).statusCode).toBe(404);
  for (const change of [{ epoch: 'stale' }, { docId: 'wrong' }, { boardId: 'wrong' }]) expect((await act({ ...intent(), ...change })).statusCode).toBe(409);
  for (const allowance of [0, 100, 1.5]) expect((await act({ ...intent(), participants: [{ accountId: actors.owner!.accountId, allowance }] })).statusCode).toBe(400);
  expect((await act({ ...intent(), cardIds: ['missing'] })).statusCode).toBe(409);
  expect((await act({ ...intent(), extra: true })).statusCode).toBe(400);
  expect((await read()).json()).toMatchObject({ session: null });
});
it('@09-01 serializes competing starts and binds exact receipts', async () => {
  seedVotingCard(database, board.contentDocId);
  const payload = intent();
  const results = await Promise.all([act(payload), act(intent(), 'editor')]);
  expect(results.map(result => result.statusCode).sort()).toEqual([200, 409]);
  expect((await act(payload)).statusCode).toBe(200);
  expect((await act({ ...payload, participants: [{ accountId: actors.owner!.accountId, allowance: 6 }] })).statusCode).toBe(409);
  expect(database.prepare('SELECT count(*) AS n FROM voting_sessions').get()).toEqual({ n: 1 });
});
it('@09-01 transaction rechecks writer access and roster exposes only current eligible identities', async () => {
  seedVotingCard(database, board.contentDocId);
  const roster = await app.inject({ url: `/api/boards/${board.summary.id}/voting/participants`, headers: headers() });
  expect(roster.statusCode).toBe(200);
  expect(roster.json().participants.map((p: { accountId: string }) => p.accountId).sort()).toEqual([actors.owner!.accountId, actors.editor!.accountId].sort());
  expect((await app.inject({ url: `/api/boards/${board.summary.id}/voting/participants`, headers: headers('viewer') })).statusCode).toBe(403);
  barrier = async () => { database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(board.summary.id, actors.editor!.accountId); };
  expect((await act(intent(), 'editor')).statusCode).toBe(404);
  expect((await read()).json()).toMatchObject({ session: null });
});

it('@09-02 rejects malformed native geometry and unsupported shapes', async () => {
  seedVotingCard(database, board.contentDocId);
  const row = database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(board.contentDocId) as { update_bytes: Buffer };
  const doc = new Y.Doc();
  try {
    Y.applyUpdate(doc, row.update_bytes);
    const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(b => b.get('sys:flavour') === 'affine:surface')!;
    const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>;
    const shape = elements.get('synthetic-card')!;
    for (const [property, value] of [['xywh', '[0,0,-1,120]'], ['xywh', '[0,0,null,120]'], ['shapeType', 'unsupported']]) {
      shape.set('xywh', '[0,0,160,120]'); shape.set('shapeType', 'rect'); shape.set(property!, value);
      database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)), board.contentDocId);
      expect((await act(intent())).statusCode).toBe(409);
    }
  } finally { doc.destroy(); }
});

it('@09-02 retains stale draft identities and rechecks invitees after the commit barrier', async () => {
  seedVotingCard(database, board.contentDocId);
  barrier = async () => { database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(board.summary.id, actors.editor!.accountId); };
  const reply = await act({ ...intent(), participants: [{ accountId: actors.editor!.accountId, allowance: 5 }] });
  expect(reply.statusCode).toBe(409);
  expect(reply.json()).toMatchObject({ code: 'VOTING_SETUP_CHANGED', invalidCardIds: [], invalidParticipantIds: [actors.editor!.accountId] });
  expect((await read()).json().session).toBeNull();
});

it('@09-02 validates allowance boundaries and duplicate or oversized identities', async () => {
  seedVotingCard(database, board.contentDocId);
  for (const allowance of [0, 100, '', 1.5, Number.MAX_SAFE_INTEGER + 1, '5', null]) {
    expect((await act({ ...intent(), participants: [{ accountId: actors.owner!.accountId, allowance }] })).statusCode).toBe(400);
  }
  const input = intent();
  expect((await act({ ...input, participants: [...input.participants,...input.participants] })).statusCode).toBe(400);
  for (const cardIds of [['synthetic-card','synthetic-card'], ['$dali:reserved'], ['a'.repeat(257)]]) expect((await act({ ...intent(), cardIds })).statusCode).toBe(400);
  expect((await act({ ...intent(), participants: [{ accountId: actors.owner!.accountId, allowance: 1 }, { accountId: actors.editor!.accountId, allowance: 99 }] })).statusCode).toBe(200);
  expect(database.prepare('SELECT allowance FROM voting_participants ORDER BY allowance').all()).toEqual([{ allowance: 1 }, { allowance: 99 }]);
});

it('@09-02 writer roster is minimal and excludes missing metadata and system Viewer editors', async () => {
  database.prepare("UPDATE members SET display_name='' WHERE id=?").run(actors.editor!.accountId);
  const roster = await app.inject({ url: `/api/boards/${board.summary.id}/voting/participants`, headers: headers('editor') });
  expect(roster.statusCode).toBe(200);
  expect(roster.json().participants.every((person: object) => Object.keys(person).sort().join(',') === 'accountId,name')).toBe(true);
  expect(roster.json().participants.find((person: { accountId: string }) => person.accountId === actors.editor!.accountId).name).toBe('');
  seedVotingCard(database, board.contentDocId);
  expect((await act({ ...intent(), participants: [{ accountId: actors.editor!.accountId, allowance: 5 }] })).statusCode).toBe(409);
  database.prepare("UPDATE members SET display_name='Synthetic Editor',system_role='viewer' WHERE id=?").run(actors.editor!.accountId);
  const changed = await app.inject({ url: `/api/boards/${board.summary.id}/voting/participants`, headers: headers() });
  expect(changed.json().participants.map((p: { accountId: string }) => p.accountId)).toEqual([actors.owner!.accountId]);
  expect((await app.inject({ url: `/api/boards/${board.summary.id}/grants`, headers: headers('editor') })).statusCode).toBe(403);
  expect((await app.inject({ url: `/api/members?boardId=${board.summary.id}&q=Synthetic`, headers: headers('editor') })).statusCode).toBe(403);
});

it('@09-02 uses the transport body bound without a participant admission cap', async () => {
  seedVotingCard(database, board.contentDocId);
  const participants = Array.from({ length: 40 }, (_, index) => ({ accountId: `synthetic-offline-${index}`, allowance: 5 }));
  for (const person of participants) {
    database.prepare('INSERT INTO members(id,issuer,subject,email,canonical_email,display_name) VALUES(?,?,?,?,?,?)').run(person.accountId,'https://issuer.example.org',person.accountId,`${person.accountId}@example.org`,`${person.accountId}@example.org`,'Synthetic Offline');
    database.prepare("INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,'editor')").run(board.summary.id,person.accountId);
  }
  expect((await act({ ...intent(), cardIds: ['a'.repeat(2 * 1024 * 1024)] })).statusCode).toBe(413);
  expect((await act({ ...intent(), participants })).statusCode).toBe(200);
  expect(database.prepare('SELECT count(*) AS n FROM voting_participants').get()).toEqual({ n: 40 });
});

it('@09-02 current labels change while frozen card IDs survive text erasure and fresh clones', async () => {
  seedVotingCard(database,board.contentDocId);
  expect((await act(intent())).statusCode).toBe(200);
  seedVotingCard(database,board.contentDocId,'fresh-clone');
  const row = database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(board.contentDocId) as { update_bytes: Buffer };
  const doc = new Y.Doc();
  try {
    Y.applyUpdate(doc,row.update_bytes);
    const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
    const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>;
    elements.get('synthetic-card')!.set('text',new Y.Text(''));
    database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)),board.contentDocId);
    expect((await read()).json().session.cards).toEqual([{ id: 'synthetic-card', label: 'Untitled shape', generation: 1, available: 1 }]);
  } finally { doc.destroy(); }
});
