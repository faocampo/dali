import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { installVoting, deliverVoting } from '../../src/canvas/account/voting.js';
import { VotingStorage } from '../../src/canvas/voting/storage.js';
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

it.each(['shape','note','topic'])('@09-04 real Undo and Redo preserve identity with fresh generations: %s', async kind => {
  await active(2,kind); await joinActor(); expect((await act(await personal('add'))).statusCode).toBe(200);
  const oldIntent = await personal('add');
  const doc = new Y.Doc(); Y.applyUpdate(doc,bytes());
  const blocks = doc.getMap<Y.Map<unknown>>('blocks');
  const surface = [...blocks.values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
  const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<unknown>;
  const undo = new Y.UndoManager(blocks,{ captureTimeout: 0 });
  const mutate = async (change: () => void) => { const vector = Y.encodeStateVector(doc); change(); expect((await push(Y.encodeStateAsUpdate(doc,vector))).statusCode).toBe(200); };
  try {
    await mutate(() => doc.transact(() => { elements.delete('synthetic-card'); elements.delete('synthetic-map'); blocks.delete('synthetic-card'); }));
    await mutate(() => { undo.undo(); });
    const restored = (await read()).json();
    expect(restored.session.cards).toMatchObject([{ id: 'synthetic-card', available: 1, generation: 3 }]);
    expect(restored.invitation).toMatchObject({ remaining: 2, counts: [] });
    expect((await act(oldIntent)).statusCode).toBe(409);
    expect((await act(await personal('add','owner',{ generation: 1 }))).json().code).toBe('VOTING_CARD_CHANGED');
    expect((await act(await personal('add','owner',{ generation: 3 }))).statusCode).toBe(200);
    await mutate(() => { undo.redo(); });
    expect((await read()).json()).toMatchObject({ session: { state: 'active', cards: [{ available: 0, generation: 4 }] }, invitation: { remaining: 2, counts: [] } });
  } finally { undo.destroy(); doc.destroy(); }
});

it('@09-04 native live history admission restores exact identity and rejects pre-delete intent', async () => {
  await active(); await joinActor(); expect((await act(await personal('add'))).statusCode).toBe(200);
  const delayed = await personal('add'), extra = await reserveDeletion();
  const doc = new Y.Doc(); Y.applyUpdate(doc,bytes()); const blocks = doc.getMap<Y.Map<unknown>>('blocks');
  const surface = [...blocks.values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
  const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<unknown>;
  const undo = new Y.UndoManager(blocks);
  try {
    let vector = Y.encodeStateVector(doc); elements.delete('synthetic-card');
    expect((await push(Y.encodeStateAsUpdate(doc,vector),extra)).statusCode).toBe(200);
    const connectionId = extra['x-dali-connection'];
    expect((await live('release',{ connectionId, token: extra['x-dali-reservation'] })).statusCode).toBe(200);
    const reservation = await live('reserve',{ connectionId, objectIds: [`$dali:create:${connectionId}`] });
    expect(reservation.statusCode).toBe(200); const token = reservation.json().token as string;
    expect((await live('history',{ connectionId, token, actionId: extra['x-dali-reservation'] })).json()).toEqual({ eligible: true });
    vector = Y.encodeStateVector(doc); undo.undo();
    expect((await push(Y.encodeStateAsUpdate(doc,vector),{ ...extra, 'x-dali-reservation': token, 'x-dali-operation': randomUUID() })).statusCode).toBe(200);
    expect((await act(delayed)).statusCode).toBe(409);
    expect((await read()).json()).toMatchObject({ session: { cards: [{ available: 1, generation: 3 }] }, invitation: { remaining: 2, counts: [] } });
    expect((await act(await personal('add','owner',{ generation: 3, epoch: randomUUID() }))).json().code).toBe('VOTING_SCOPE_CHANGED');
    await joinActor('editor'); const revoked = await personal('add','editor',{ generation: 3 });
    database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(board.summary.id,actors.editor!.accountId);
    expect((await act(revoked,'editor')).statusCode).toBe(403);
    expect(database.prepare('SELECT count FROM voting_ballots').all()).toEqual([]);
  } finally { undo.destroy(); doc.destroy(); }
});

it('@09-04 movement, erased text, collapsed descendants and new duplicate IDs never refund', async () => {
  await active(2,'topic'); await joinActor(); expect((await act(await personal('add'))).statusCode).toBe(200);
  const before = (await read()).json(), doc = new Y.Doc(); Y.applyUpdate(doc,bytes());
  try {
    const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
    const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>;
    const vector = Y.encodeStateVector(doc), shape = elements.get('synthetic-card')!;
    shape.set('xywh','[10000,10000,160,120]'); const text = shape.get('text') as Y.Text; text.delete(0,text.length);
    const children = elements.get('synthetic-map')!.get('children') as Y.Map<unknown>;
    children.set('synthetic-card',{ index: 'a0', collapsed: true });
    const duplicate = new Y.Map<unknown>(); duplicate.set('id','new-id'); duplicate.set('type','shape'); duplicate.set('shapeType','rect'); duplicate.set('xywh','[0,0,160,120]'); duplicate.set('text',new Y.Text('Copied card')); elements.set('new-id',duplicate);
    expect((await push(Y.encodeStateAsUpdate(doc,vector))).statusCode).toBe(200);
    const after = (await read()).json(); expect(after.invitation).toEqual(before.invitation); expect(after.revision).toBe(before.revision);
    expect(after.session.cards.map((card: { id: string }) => card.id)).toEqual(['synthetic-card']);
    expect((await act(await personal('add','owner',{ cardId: 'new-id' }))).statusCode).toBe(409);
  } finally { doc.destroy(); }
});

it.each([1,2,0])('@09-04 controller announces only an authoritative own refund once: %s', async votes => {
  await active(); await joinActor();
  for (let i=0;i<votes;i++) expect((await act(await personal('add'))).statusCode).toBe(200);
  const before = (await read()).json(); expect((await push(deletion())).statusCode).toBe(200); const after = (await read()).json();
  vi.stubGlobal('window',new EventTarget()); vi.stubGlobal('navigator',{ onLine: true });
  vi.stubGlobal('fetch',vi.fn(async () => new Response(JSON.stringify(before))));
  const controller = installVoting({ boardId: board.summary.id, docId: board.contentDocId, accountId: actors.owner!.accountId, epoch: board.recoveryEpoch, isCurrent: () => true, canWrite: () => true });
  try {
    await controller.read(); deliverVoting(board.summary.id,actors.owner!.accountId,after);
    expect(controller.get().message).toBe(votes ? `A card was deleted. ${votes} of your votes ${votes === 1 ? 'was' : 'were'} returned.` : 'A card was deleted. You had no votes on it.');
    deliverVoting(board.summary.id,actors.owner!.accountId,after);
    expect(controller.get().snapshot?.invitation?.remaining).toBe(2);
  } finally { controller.dispose(); vi.unstubAllGlobals(); }
});

it('@09-04 local absence and offline delivery retain confirmed counts until authorized readback', async () => {
  await active(); await joinActor(); expect((await act(await personal('add'))).statusCode).toBe(200);
  const before = (await read()).json(); expect((await push(deletion())).statusCode).toBe(200); const after = (await read()).json();
  const window = new EventTarget(), navigator = { onLine: true }; let response = before, present = false;
  vi.stubGlobal('window',window); vi.stubGlobal('navigator',navigator);
  const journal = vi.spyOn(VotingStorage.prototype,'read').mockResolvedValue(undefined);
  const fetcher = vi.fn(async (_url: unknown, _init?: RequestInit) => new Response(JSON.stringify(response))); vi.stubGlobal('fetch',fetcher);
  const controller = installVoting({ boardId: board.summary.id, docId: board.contentDocId, accountId: actors.owner!.accountId, epoch: board.recoveryEpoch, isCurrent: () => true, canWrite: () => true, canUseCard: () => present });
  try {
    await controller.read(); const requests = fetcher.mock.calls.length;
    await controller.add('synthetic-card'); expect(fetcher.mock.calls.length).toBe(requests);
    expect(controller.get().snapshot?.invitation?.remaining).toBe(1); expect(controller.get().message).toBeUndefined();
    present = true; await controller.read(); expect(controller.get().snapshot?.invitation?.remaining).toBe(1);
    navigator.onLine = false; window.dispatchEvent(new Event('offline'));
    deliverVoting(board.summary.id,actors.owner!.accountId,after);
    expect(controller.get().snapshot?.invitation?.remaining).toBe(1); expect(controller.get().connected).toBe(false);
    navigator.onLine = true; response = after; await controller.read();
    expect(controller.get().snapshot?.invitation?.remaining).toBe(2);
    expect(fetcher.mock.calls.every(call => call[1]?.method !== 'POST')).toBe(true);
  } finally { controller.dispose(); journal.mockRestore(); vi.unstubAllGlobals(); }
});

it('@09-04 root-document metadata writes cannot alter content-card voting', async () => {
  await active(); await joinActor(); expect((await act(await personal('add'))).statusCode).toBe(200);
  const snapshot = (await read()).json();
  const root = database.prepare('SELECT root_doc_id FROM boards WHERE id=?').get(board.summary.id) as { root_doc_id: string };
  const row = database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(root.root_doc_id) as { update_bytes: Buffer };
  const doc = new Y.Doc(); Y.applyUpdate(doc,row.update_bytes);
  try {
    const vector = Y.encodeStateVector(doc), pages = doc.getMap('meta').get('pages') as Y.Array<unknown>;
    const entry = pages.get(0); const detail = entry instanceof Y.Map ? entry.toJSON() : entry as object;
    pages.delete(0,1); pages.insert(0,[{ ...detail, title: 'Renamed synthetic board' }]);
    const result = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/docs/${root.root_doc_id}/push`, headers: { ...headers(), 'content-type': 'application/octet-stream' }, payload: Buffer.from(Y.encodeStateAsUpdate(doc,vector)) });
    expect(result.statusCode).toBe(200); expect((await read()).json()).toEqual(snapshot);
  } finally { doc.destroy(); }
});
