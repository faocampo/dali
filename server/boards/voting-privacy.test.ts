import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CollaborationBroker } from './reservations.js';
import { decodeVoting } from '../../src/canvas/account/voting.js';
import { votingDigest } from '../../src/canvas/voting/storage.js';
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
const startApp = async () => {
  const app = await buildApp({ database, config, now: () => now, storagePolicy: { kind: 'fixture' }, beforeCommit: () => barrier() });
  // Node supplies the HTTP Date from its own clock. Use the fixture clock for
  // that default too, so full-header equality isolates the effect of a vote.
  app.addHook('onRequest', async (_request, reply) => { reply.header('Date', new Date(now).toUTCString()); });
  return app;
};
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

it('@09-06 live delivery carries only the authenticated recipient projection', async () => {
  await active();
  for (const actor of ['owner','editor','viewer']) {
    const connected = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers(actor), payload: { tabId: actor } });
    expect(connected.statusCode).toBe(200);
    expect(connected.json()).toHaveProperty("voting");
    expect(connected.json().voting).toEqual((await read(actor)).json());
    const open = connected.json();
    const response = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/poll`, headers: headers(actor), payload: { connectionId: open.connectionId, epoch: open.epoch, revision: open.revision, waitMs: 0 } });
    expect(response.json().voting).toEqual((await read(actor)).json());
  }
});

it('@09-06 another join add and remove leave complete observer responses unchanged', async () => {
  await active(); await joinActor();
  database.prepare("INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,'editor')").run(board.summary.id,actors.nonMember!.accountId);
  const before = await read(); const viewerBefore = await read('viewer'); const uninvitedBefore = await read('nonMember');
  expect(uninvitedBefore.statusCode).toBe(200); expect(uninvitedBefore.json().invitation).toBeNull();
  for (const action of ['join','add','remove'] as const) {
    expect((await act(await personal(action,'editor'),'editor')).statusCode).toBe(200);
    for (const [actor, previous] of [['owner',before],['viewer',viewerBefore],['nonMember',uninvitedBefore]] as const) {
      const after = await read(actor);
      expect(after.body).toBe(previous.body);
      expect(after.headers).toEqual(previous.headers);
    }
  }
});

for (const observer of ['owner','viewer']) it(`@09-06 ${observer} held poll ignores private activity through timeout`, async () => {
  await active();
  const live = (action: string, payload: object, actor = observer) => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/${action}`, headers: headers(actor), payload });
  const connection = (await live('connect',{ tabId: observer })).json();
  const initial = (await live('poll',{ connectionId: connection.connectionId, epoch: connection.epoch, revision: connection.revision, waitMs: 0 })).json();
  let subscribed!: () => void;
  const original = CollaborationBroker.prototype.subscribeComments;
  const spy = vi.spyOn(CollaborationBroker.prototype,'subscribeComments').mockImplementation(function(this: CollaborationBroker, boardId, listener) {
    const release = original.call(this,boardId,listener); subscribed?.(); return release;
  });
  const waiting = () => new Promise<void>(resolve => { subscribed = resolve; });
  const entered = waiting(); let settled = false;
  const response = live('poll',{ connectionId: connection.connectionId, epoch: initial.epoch, revision: initial.revision, presenceVersion: initial.presenceVersion, commentRevision: initial.commentRevision, timerRevision: initial.timer.revision, votingRevision: initial.voting.revision, votingPrivateRevision: initial.voting.invitation?.revision ?? 0, waitMs: 1500 }).then(r => { settled = true; return r; });
  try {
    await entered;
    for (const action of ['join','add','remove'] as const) {
      const nextWait = waiting();
      expect((await act(await personal(action,'editor'),'editor')).statusCode).toBe(200);
      await nextWait;
      expect(settled).toBe(false);
    }
    const result = await response;
    expect(result.json()).toEqual(initial);
    expect(result.headers['cache-control']).toBe('no-store');
  } finally { spy.mockRestore(); await response; }
});

it('@09-06 strict recipient decoder rejects extra private metadata at every level', async () => {
  await active(); await joinActor();
  const clean = (await read()).json();
  for (const path of ['root','session','invitation','card']) {
    const value = structuredClone(clean);
    const target = path === 'root' ? value : path === 'card' ? value.session.cards[0] : value[path];
    target.otherVoterCount = 1;
    expect(() => decodeVoting(value,{ epoch: board.recoveryEpoch, docId: board.contentDocId })).toThrow('Invalid voting response');
  }
});

it('@09-06 exact action replies and minimal receipts reveal no other participant changes', async () => {
  await active();
  const ownJoin = await personal('join');
  const first = await act(ownJoin);
  const query = new URLSearchParams({ docId: ownJoin.docId, epoch: ownJoin.epoch, tabId: ownJoin.tabId, digest: await votingDigest(ownJoin) });
  const receipt = () => app.inject({ url: `/api/boards/${board.summary.id}/voting/receipts/${ownJoin.operationId}?${query}`, headers: headers() });
  const originalReceipt = await receipt();
  for (const action of ['join','add','remove'] as const) {
    expect((await act(await personal(action,'editor'),'editor')).statusCode).toBe(200);
    expect((await act(ownJoin)).body).toBe(first.body);
    expect((await receipt()).body).toBe(originalReceipt.body);
  }
  expect(originalReceipt.json()).toEqual({ status: 'acknowledged', result: { acknowledged: true, operationId: ownJoin.operationId, sessionId: ownJoin.sessionId } });
});

it('@09-06 public start reaches an already waiting Viewer with no personal invitation', async () => {
  const live = (action: string, payload: object) => app.inject({ method: 'POST',url: `/api/boards/${board.summary.id}/live/${action}`,headers: headers('viewer'),payload });
  const connection = (await live('connect',{ tabId: 'public-observer' })).json();
  const initial = (await live('poll',{ connectionId: connection.connectionId,epoch: connection.epoch,revision: connection.revision,waitMs: 0 })).json();
  let entered!: () => void; const admitted = new Promise<void>(resolve => { entered = resolve; });
  const original = CollaborationBroker.prototype.subscribeComments;
  const spy = vi.spyOn(CollaborationBroker.prototype,'subscribeComments').mockImplementation(function(this: CollaborationBroker,id,listener) { const release = original.call(this,id,listener); entered(); return release; });
  let delivered = false;
  const pending = live('poll',{ connectionId: connection.connectionId,epoch: initial.epoch,revision: initial.revision,presenceVersion: initial.presenceVersion,commentRevision: initial.commentRevision,timerRevision: initial.timer.revision,votingRevision: 0,votingPrivateRevision: 0,waitMs: 20000 }).then(r => { delivered = true; return r; });
  try {
    await admitted; await active();
    await vi.waitFor(() => expect(delivered).toBe(true),{ timeout: 2000 });
    const response = await pending;
    expect(response.json().voting).toEqual((await read('viewer')).json());
    expect(response.json().voting).toMatchObject({ revision: 1,invitation: null,session: { state: 'active' } });
  } finally { spy.mockRestore(); await pending; }
});
