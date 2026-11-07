import { afterEach, beforeEach, expect, it } from 'vitest';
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

const finish = async (action: 'end' | 'cancel', actor = 'owner') => {
  const snapshot = (await read(actor)).json();
  return { action, boardId: board.summary.id, docId: board.contentDocId, epoch: board.recoveryEpoch,
    tabId: 'terminal-tab', operationId: randomUUID(), expectedRevision: snapshot.revision, sessionId: snapshot.session.id };
};
it('@09-07 end freezes zero-inclusive competition ranks and removes personal ballots', async () => {
  for (const card of ['first','second','third','zero']) seedVotingCard(database,board.contentDocId,card);
  expect((await act({ ...intent(), cardIds: ['first','second','third','zero'], participants: [{ accountId: actors.owner!.accountId, allowance: 9 }] })).statusCode).toBe(200);
  await joinActor();
  for (const [cardId,n] of [['first',4],['second',4],['third',1]] as const) for (let i=0;i<n;i++) expect((await act(await personal('add','owner',{ cardId }))).statusCode).toBe(200);
  const input = await finish('end','editor');
  const result = await act(input,'editor');
  expect(result.statusCode).toBe(200);
  expect(result.json().session.results.map((r: { id: string; total: number; rank: number }) => [r.id,r.total,r.rank])).toEqual([['first',4,1],['second',4,1],['third',1,3],['zero',0,4]]);
  expect(result.json().invitation).toBeNull();
  expect(database.prepare('SELECT * FROM voting_ballots').all()).toEqual([]);
  expect((await read('viewer')).json()).toEqual((await read()).json());
  expect((await act(input,'editor')).json()).toEqual(result.json());
  const query = new URLSearchParams({ tabId: input.tabId, docId: input.docId, epoch: input.epoch, digest: await votingDigest(input) });
  const receipt = await app.inject({ url: `/api/boards/${board.summary.id}/voting/receipts/${input.operationId}?${query}`, headers: headers('editor') });
  expect(receipt.json()).toEqual({ status: 'acknowledged', result: { acknowledged: true, operationId: input.operationId, sessionId: input.sessionId } });
});
it.each(['end','cancel'] as const)('@09-07 %s is terminal and zero votes stay aggregate-only', async action => {
  await active();
  const input = await finish(action);
  expect((await act(input,'viewer')).statusCode).toBe(403);
  expect((await act(input)).statusCode).toBe(200);
  const snapshot = (await read()).json();
  expect(snapshot.invitation).toBeNull();
  expect(snapshot.session.state).toBe(action === 'end' ? 'ended' : 'canceled');
  expect(snapshot.session.results).toEqual(action === 'end' ? [{ id: 'synthetic-card', label: 'Synthetic voting card', available: 1, total: 0, rank: 1 }] : []);
  expect(snapshot.session.cards).toEqual([]);
  expect((await act({ ...input, operationId: randomUUID() })).statusCode).toBe(409);
  expect(database.prepare('SELECT * FROM voting_ballots').all()).toEqual([]);
});

function holdNextCommit() {
  let entered!: () => void, release!: () => void, first = true;
  const admitted = new Promise<void>(resolve => { entered = resolve; });
  const gate = new Promise<void>(resolve => { release = resolve; });
  barrier = async () => { if (first) { first = false; entered(); await gate; } };
  return { admitted, release };
}
const bytes = () => (database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(board.contentDocId) as { update_bytes: Buffer }).update_bytes;
const push = (update: Uint8Array) => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/docs/${board.contentDocId}/push`, headers: { ...headers(), 'content-type': 'application/octet-stream' }, payload: Buffer.from(update) });
function nativeHistory() {
  const doc = new Y.Doc(); Y.applyUpdate(doc,bytes());
  const blocks = doc.getMap<Y.Map<unknown>>('blocks');
  const surface = [...blocks.values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
  const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<unknown>;
  const undo = new Y.UndoManager(blocks,{ captureTimeout: 0 });
  const update = (fn: () => void) => { const vector = Y.encodeStateVector(doc); fn(); return Y.encodeStateAsUpdate(doc,vector); };
  return { remove: () => update(() => elements.delete('synthetic-card')), undo: () => update(() => { undo.undo(); }), close: () => { undo.destroy(); doc.destroy(); } };
}
it.each(['vote-first','end-first'] as const)('@09-07 deterministic %s ordering includes only committed ballots', async order => {
  await active(); await joinActor();
  const vote = await personal('add'), end = await finish('end');
  const hold = holdNextCommit();
  const pending = act(order === 'vote-first' ? end : vote).then(r => r); await hold.admitted;
  try { expect((await act(order === 'vote-first' ? vote : end)).statusCode).toBe(200); }
  finally { hold.release(); }
  expect((await pending).statusCode).toBe(order === 'vote-first' ? 200 : 409);
  expect((await read()).json().session.results[0].total).toBe(order === 'vote-first' ? 1 : 0);
  expect(database.prepare('SELECT * FROM voting_ballots').all()).toEqual([]);
});
it.each(['end','cancel'] as const)('@09-07 concurrent terminal commands have one winner: %s', async winner => {
  await active(); await joinActor(); expect((await act(await personal('add'))).statusCode).toBe(200);
  const first = await finish(winner), losing = await finish(winner === 'end' ? 'cancel' : 'end');
  const hold = holdNextCommit(); const pending = act(losing).then(r => r); await hold.admitted;
  try { expect((await act(first)).statusCode).toBe(200); } finally { hold.release(); }
  expect((await pending).statusCode).toBe(409);
  const snapshot = (await read()).json(); expect(snapshot.revision).toBe(2);
  expect(snapshot.session.state).toBe(winner === 'end' ? 'ended' : 'canceled');
  expect(database.prepare('SELECT total FROM voting_results').all()).toEqual(winner === 'end' ? [{ total: 1 }] : []);
  expect(database.prepare('SELECT * FROM voting_ballots').all()).toEqual([]);
  expect((await act(first)).json().revision).toBe(2);
});
it.each(['delete-first','end-first'] as const)('@09-07 %s and authoritative Undo preserve the frozen result set', async order => {
  await active(); await joinActor(); expect((await act(await personal('add'))).statusCode).toBe(200);
  const history = nativeHistory();
  try {
    const end = await finish('end'), deletion = history.remove(), hold = holdNextCommit();
    const pending = (order === 'delete-first' ? act(end) : push(deletion)).then(r => r); await hold.admitted;
    try { expect((await (order === 'delete-first' ? push(deletion) : act(end))).statusCode).toBe(200); } finally { hold.release(); }
    expect((await pending).statusCode).toBe(order === 'delete-first' ? 409 : 200);
    if (order === 'delete-first') expect((await act(await finish('end'))).statusCode).toBe(200);
    const snapshot = (await read()).json();
    expect(snapshot.session.results).toEqual(order === 'delete-first' ? [] : [{ id: 'synthetic-card', label: 'Deleted card', available: 0, total: 1, rank: 1 }]);
    expect((await push(history.undo())).statusCode).toBe(200);
    expect((await read()).json().session.results).toEqual(order === 'delete-first' ? [] : [{ id: 'synthetic-card', label: 'Synthetic voting card', available: 1, total: 1, rank: 1 }]);
    expect(database.prepare('SELECT * FROM voting_ballots').all()).toEqual([]);
  } finally { history.close(); }
});
it('@09-07 deletion and Undo before end retain a zero row and reject old generations', async () => {
  await active(); await joinActor(); expect((await act(await personal('add'))).statusCode).toBe(200);
  const delayed = await personal('add'), history = nativeHistory();
  try {
    expect((await push(history.remove())).statusCode).toBe(200);
    expect((await push(history.undo())).statusCode).toBe(200);
    expect((await act(delayed)).statusCode).toBe(409);
    expect((await act(await finish('end'))).statusCode).toBe(200);
    expect((await read()).json().session.results[0]).toMatchObject({ total: 0, rank: 1, available: 1 });
  } finally { history.close(); }
});
it.each(['end','cancel'] as const)('@09-07 %s rolls back ballot cleanup if receipt storage fails', async action => {
  await active(); await joinActor(); expect((await act(await personal('add'))).statusCode).toBe(200);
  const before = (await read()).json(), input = await finish(action);
  database.exec("CREATE TRIGGER synthetic_receipt_failure BEFORE INSERT ON voting_receipts BEGIN SELECT RAISE(ABORT, 'synthetic receipt failure'); END;");
  expect((await act(input)).statusCode).toBe(500);
  expect((await read()).json()).toEqual(before);
  expect(database.prepare('SELECT total FROM voting_results').all()).toEqual([]);
  expect(database.prepare('SELECT count FROM voting_ballots').all()).toEqual([{ count: 1 }]);
});
it('@09-07 fresh start retains historical aggregate receipts and only projects the latest session', async () => {
  const first = await active(); await joinActor(); expect((await act(await personal('add'))).statusCode).toBe(200);
  const end = await finish('end'); expect((await act(end)).statusCode).toBe(200);
  const receipts = database.prepare('SELECT * FROM voting_receipts').all();
  expect((await act({ ...intent(), expectedRevision: 2 })).statusCode).toBe(200);
  const latest = (await read()).json(); expect(latest.session.id).not.toBe(first); expect(latest.session.state).toBe('active');
  expect(latest.session).not.toHaveProperty('results'); expect(latest.invitation).toMatchObject({ joined: false, remaining: 5, counts: [] });
  expect(database.prepare('SELECT total FROM voting_results WHERE session_id=?').all(first)).toEqual([{ total: 1 }]);
  for (const receipt of receipts) expect(database.prepare('SELECT * FROM voting_receipts WHERE operation_id=?').get((receipt as { operation_id: string }).operation_id)).toEqual(receipt);
  expect((await act(end)).json().session.id).toBe(latest.session.id);
  expect((await read()).json()).toEqual(latest);
});

it('@09-07 terminal projections reject personal metadata and malformed ranks', async () => {
  await active(); expect((await act(await finish('end'))).statusCode).toBe(200);
  const snapshot = (await read()).json(), scope = { epoch: board.recoveryEpoch, docId: board.contentDocId };
  expect(decodeVoting(snapshot,scope)).toEqual(snapshot);
  for (const changed of [
    { ...snapshot, invitation: { allowance: 2, joined: true, revision: 0, remaining: 2, counts: [] } },
    { ...snapshot, session: { ...snapshot.session, participants: [actors.owner!.accountId] } },
    { ...snapshot, session: { ...snapshot.session, results: [{ ...snapshot.session.results[0], voters: [actors.owner!.accountId] }] } },
    { ...snapshot, session: { ...snapshot.session, results: [{ ...snapshot.session.results[0], rank: 0 }] } },
  ]) expect(() => decodeVoting(changed,scope)).toThrow();
});
