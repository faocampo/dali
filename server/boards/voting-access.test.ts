import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CollaborationBroker } from './reservations.js';
import { VotingStorage, votingDigest } from '../../src/canvas/voting/storage.js';
import { installVoting } from '../../src/canvas/account/voting.js';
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

it('@09-06 voting reads reject a stale recovery epoch without protected fields', async () => {
  await active(); await joinActor();
  const response = await app.inject({ url: `/api/boards/${board.summary.id}/voting`, headers: { ...headers(), 'x-dali-recovery-epoch': 'retired-epoch' } });
  expect(response.statusCode).toBe(409);
  expect(response.json()).toEqual({ code: 'RECOVERY_EPOCH_MISMATCH' });
});

export const lifecycleAccessCases = ['end','cancel'] as const;
export const accessFaults = ['downgrade','revoke','system-viewer','logout','epoch'] as const;
for (const action of ['start','join','add','remove',...lifecycleAccessCases] as const) for (const fault of accessFaults) it(`@09-06 ${action} rechecks ${fault} after admission`, async () => {
  seedVotingCard(database,board.contentDocId);
  if (action !== 'start') await active();
  if (action === 'add' || action === 'remove') await joinActor('editor');
  if (action === 'remove') expect((await act(await personal('add','editor'),'editor')).statusCode).toBe(200);
  const snapshot = (await read('editor')).json();
  const input = action === 'start' ? intent() : action === 'end' || action === 'cancel' ? {
    action, boardId: board.summary.id, docId: board.contentDocId, epoch: board.recoveryEpoch,
    tabId: 'terminal-editor', operationId: randomUUID(), expectedRevision: snapshot.revision, sessionId: snapshot.session.id,
  } : await personal(action,'editor');
  const before = database.prepare('SELECT * FROM voting_ballots').all();
  let entered!: () => void, release!: () => void;
  const admitted = new Promise<void>(resolve => { entered = resolve; });
  const held = new Promise<void>(resolve => { release = resolve; });
  barrier = async () => { entered(); await held; };
  const sending = act(input,'editor').then(r => r);
  await admitted;
  if (fault === 'downgrade') database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(board.summary.id,actors.editor!.accountId);
  if (fault === 'revoke') database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(board.summary.id,actors.editor!.accountId);
  if (fault === 'system-viewer') database.prepare("UPDATE members SET system_role='viewer' WHERE id=?").run(actors.editor!.accountId);
  if (fault === 'logout') database.prepare('DELETE FROM sessions WHERE member_id=?').run(actors.editor!.accountId);
  if (fault === 'epoch') database.prepare('UPDATE recovery_state SET epoch=?').run(randomUUID());
  release();
  const result = await sending;
  expect(result.statusCode).toBe(fault === 'logout' ? 401 : fault === 'revoke' ? 404 : fault === 'epoch' ? 409 : 403);
  expect(Object.keys(result.json())).toEqual(['code']);
  expect(database.prepare('SELECT * FROM voting_ballots').all()).toEqual(before);
  if (action === 'end' || action === 'cancel') expect(database.prepare('SELECT state FROM voting_sessions').get()).toEqual({ state: 'active' });
  if (action === 'start') expect(database.prepare('SELECT count(*) AS n FROM voting_sessions').get()).toEqual({ n: 0 });
});

for (const fault of accessFaults) it(`@09-06 held poll rechecks ${fault} before any protected delivery`, async () => {
  await active(); await joinActor('editor');
  const live = (action: string, payload: object) => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/${action}`, headers: headers('editor'), payload });
  const connection = (await live('connect',{ tabId: 'held-editor' })).json();
  const first = (await live('poll',{ connectionId: connection.connectionId, epoch: connection.epoch, revision: connection.revision, waitMs: 0 })).json();
  let entered!: () => void; const admitted = new Promise<void>(resolve => { entered = resolve; });
  const original = CollaborationBroker.prototype.subscribeComments;
  const spy = vi.spyOn(CollaborationBroker.prototype,'subscribeComments').mockImplementation(function(this: CollaborationBroker, id, listener) {
    const release = original.call(this,id,listener); entered(); return release;
  });
  const pending = live('poll',{ connectionId: connection.connectionId, epoch: first.epoch, revision: first.revision, presenceVersion: first.presenceVersion, commentRevision: first.commentRevision, timerRevision: first.timer.revision, votingRevision: first.voting.revision, votingPrivateRevision: first.voting.invitation.revision, waitMs: 1000 }).then(r => r);
  try {
    await admitted;
    if (fault === 'downgrade') database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(board.summary.id,actors.editor!.accountId);
    if (fault === 'revoke') database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(board.summary.id,actors.editor!.accountId);
    if (fault === 'system-viewer') database.prepare("UPDATE members SET system_role='viewer' WHERE id=?").run(actors.editor!.accountId);
    if (fault === 'logout') database.prepare('DELETE FROM sessions WHERE member_id=?').run(actors.editor!.accountId);
    if (fault === 'epoch') database.prepare('UPDATE recovery_state SET epoch=?').run(randomUUID());
    const response = await pending;
    if (fault === 'downgrade' || fault === 'system-viewer') {
      expect(response.statusCode).toBe(200);
      expect(Object.keys(response.json()).sort()).toEqual(['epoch','revision','role']);
      expect(response.json().role).toBe('viewer');
      expect((await read('editor')).json().invitation.joined).toBe(true);
    } else {
      expect(response.statusCode).toBe(fault === 'logout' ? 401 : fault === 'revoke' ? 404 : 409);
      expect(Object.keys(response.json())).toEqual(['code']);
    }
  } finally { spy.mockRestore(); await pending; }
});

it('@09-06 rejects forged scope and retains actor-bound minimal receipts after write loss', async () => {
  await active(); await joinActor('editor');
  const input = await personal('add','editor');
  expect((await act(input,'editor')).statusCode).toBe(200);
  const query = new URLSearchParams({ tabId: input.tabId, docId: input.docId, epoch: input.epoch, digest: await votingDigest(input) });
  const receipt = (actor: string, q = query) => app.inject({ url: `/api/boards/${board.summary.id}/voting/receipts/${input.operationId}?${q}`, headers: headers(actor) });
  expect((await receipt('owner')).json()).toEqual({ status: 'unknown' });
  for (const [key,value] of [['tabId','wrong-tab'],['digest','0'.repeat(64)],['docId','wrong-doc'],['epoch',randomUUID()]]) {
    const changed = new URLSearchParams(query); changed.set(key!,value!);
    const response = await receipt('editor',changed);
    expect(response.json()).not.toHaveProperty('result');
  }
  for (const change of [{ boardId: 'wrong' },{ docId: 'wrong' },{ sessionId: 'wrong' },{ epoch: randomUUID() }]) {
    const response = await act({ ...await personal('add','editor'), ...change },'editor');
    expect(response.statusCode).toBe(409); expect(Object.keys(response.json())).toEqual(['code']);
  }
  for (const extra of [{ 'x-dali-account': actors.owner!.accountId },{ origin: 'https://attacker.example.org' }]) {
    const response = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/voting/actions`, headers: { ...headers('editor'), ...extra }, payload: await personal('add','editor') });
    expect(response.statusCode).toBe('origin' in extra ? 403 : 409); expect(Object.keys(response.json())).toEqual(['code']);
  }
  database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(board.summary.id,actors.editor!.accountId);
  expect((await receipt('editor')).json()).toEqual({ status: 'acknowledged', result: { acknowledged: true, operationId: input.operationId, sessionId: input.sessionId } });
  expect((await read('editor')).json().invitation.counts).toEqual([{ cardId: 'synthetic-card', count: 1 }]);
});

it('@09-06 creator retains Owner capability under system Viewer restriction', async () => {
  seedVotingCard(database,board.contentDocId);
  database.prepare("UPDATE members SET system_role='viewer' WHERE id=?").run(actors.owner!.accountId);
  expect((await act(intent())).statusCode).toBe(200);
});

it('@09-06 a replacement login cannot reuse the previous session live connection', async () => {
  await active();
  const connection = (await app.inject({ method: 'POST',url: `/api/boards/${board.summary.id}/live/connect`,headers: headers(),payload: { tabId: 'old-login' } })).json();
  const replacement = await signInVotingActor(app,'owner');
  expect(replacement.accountId).toBe(actors.owner!.accountId);
  const response = await app.inject({ method: 'POST',url: `/api/boards/${board.summary.id}/live/poll`,headers: { ...headers(),cookie: replacement.cookie },payload: { connectionId: connection.connectionId,revision: connection.revision,epoch: connection.epoch,waitMs: 0 } });
  expect(response.statusCode).toBe(409);
  expect(response.json()).toEqual({ code: 'CONNECTION_EXPIRED' });
});

it('@09-06 denied mutation clears protected client state even when receipt lookup is denied', async () => {
  await active();
  const snapshot = (await read()).json();
  vi.stubGlobal('window',new EventTarget()); vi.stubGlobal('navigator',{ onLine: true });
  vi.spyOn(VotingStorage.prototype,'read').mockResolvedValue(undefined);
  vi.spyOn(VotingStorage.prototype,'claim').mockResolvedValue(true);
  vi.stubGlobal('fetch',vi.fn(async (url: string) => url.endsWith('/voting') ? new Response(JSON.stringify(snapshot)) : new Response(JSON.stringify({ code: 'CAPABILITY_REQUIRED' }),{ status: 403 })));
  const controller = installVoting({ boardId: board.summary.id,docId: board.contentDocId,accountId: actors.owner!.accountId,epoch: board.recoveryEpoch,isCurrent: () => true,canWrite: () => true });
  try {
    await vi.waitFor(() => expect(controller.get().connected).toBe(true));
    await controller.join();
    expect(controller.get().snapshot).toBeUndefined();
    expect(controller.get().participants).toBeUndefined();
    expect(controller.get().connected).toBe(false);
    expect(controller.get().uncertain).toBe(true);
  } finally { controller.dispose(); vi.unstubAllGlobals(); vi.restoreAllMocks(); }
});
