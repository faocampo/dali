import { afterEach, beforeEach, expect, it } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildApp } from '../app.js';
import { openDatabase, type AccountDatabase } from '../storage/database.js';
import { readRecoveryEpoch, resetRestoredRecoveryState } from '../storage/recovery-state.js';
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

const votingTables = ['voting_board_state', 'voting_sessions', 'voting_cards', 'voting_participants', 'voting_ballots', 'voting_results', 'voting_receipts'];
const votingRows = (id: string) => votingTables.map(table => database.prepare(`SELECT * FROM ${table} WHERE board_id=?`).all(id));
async function sourceVoting(state: 'active' | 'completed' | 'canceled') {
  seedVotingCard(database, board.contentDocId);
  expect((await act(intent())).statusCode).toBe(200);
  for (const action of ['join', 'add'] as const) {
    const snapshot = (await read()).json();
    expect((await act({ action, boardId: board.summary.id, docId: board.contentDocId, epoch: board.recoveryEpoch,
      tabId: 'source-private-tab', operationId: randomUUID(), expectedRevision: snapshot.revision,
      sessionId: snapshot.session.id, privateRevision: snapshot.invitation.revision,
      ...(action === 'add' ? { cardId: 'synthetic-card', generation: 1 } : {}) })).statusCode).toBe(200);
  }
  if (state !== 'active') {
    const snapshot = (await read()).json();
    expect((await act({ action: state === 'completed' ? 'end' : 'cancel', boardId: board.summary.id,
      docId: board.contentDocId, epoch: board.recoveryEpoch, tabId: 'terminal-tab', operationId: randomUUID(),
      expectedRevision: snapshot.revision, sessionId: snapshot.session.id })).statusCode).toBe(200);
  }
}

function freshDocument(destination: { contentDocId: string }) {
  const source = new Y.Doc(), content = new Y.Doc(), root = new Y.Doc();
  try {
    Y.applyUpdate(source, (database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(board.contentDocId) as { update_bytes: Buffer }).update_bytes);
    const ids = new Map([...source.getMap('blocks').keys()].map(id => [id, randomUUID()]));
    source.getMap<Y.Map<unknown>>('blocks').forEach((block, id) => {
      const clone = block.clone(); clone.set('sys:id', ids.get(id));
      const children = clone.get('sys:children');
      if (children instanceof Y.Array) clone.set('sys:children', Y.Array.from(children.toArray().map(child => ids.get(child) ?? child)));
      if (block.get('sys:flavour') === 'affine:surface') {
        const elements = ((block.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>);
        const box = new Y.Map(), values = new Y.Map();
        elements.forEach(shape => { const id = randomUUID(), copy = shape.clone(); copy.set('id', id); values.set(id, copy); });
        box.set('value', values); clone.set('prop:elements', box);
      }
      content.getMap('blocks').set(ids.get(id)!, clone);
    });
    root.getMap('spaces').set(destination.contentDocId, new Y.Doc({ guid: destination.contentDocId }));
    root.getMap('meta').set('pages', Y.Array.from([{ id: destination.contentDocId, title: 'Synthetic transfer', createDate: now, tags: [] }]));
    return { root: Buffer.from(Y.encodeStateAsUpdate(root)).toString('base64'), content: Buffer.from(Y.encodeStateAsUpdate(content)).toString('base64'), manifest: [] };
  } finally { source.destroy(); content.destroy(); root.destroy(); }
}

const transferCases = (['active', 'completed', 'canceled'] as const).flatMap(state =>
  (['owner', 'editor', 'original-owner'] as const).flatMap(role => [false, true].map(restored => ({ state, role, restored }))));
it.each(transferCases)('@09-08 $state $role restored=$restored voting stays on source across duplicate, import and recovery fork', async ({ state, role, restored }) => {
  await sourceVoting(state);
  const originalVoting = votingRows(board.summary.id);
  if (restored) {
    const oldEpoch = board.recoveryEpoch;
    board.recoveryEpoch = resetRestoredRecoveryState(database);
    for (const identity of ['owner', 'editor', 'viewer']) actors[identity] = await signInVotingActor(app, identity);
    expect((await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/recovery-forks`, headers: { ...headers(), 'x-dali-recovery-epoch': oldEpoch },
      payload: { operationId: randomUUID(), title: 'Stale fork', snapshotDigest: 'a'.repeat(64), manifest: [] } })).statusCode).toBe(409);
    expect(votingRows(board.summary.id)).toEqual(originalVoting);
  }
  if (role === 'original-owner') database.prepare("UPDATE members SET system_role='viewer' WHERE id=?").run(actors.owner!.accountId);
  const actor = role === 'editor' ? 'editor' : 'owner';
  const before = votingRows(board.summary.id);
  const documents = database.prepare('SELECT * FROM board_documents WHERE board_id=?').all(board.summary.id);
  for (const route of role === 'original-owner' ? ['duplicate', 'recovery-forks'] : ['duplicate', 'import', 'recovery-forks']) {
    const operationId = randomUUID();
    const reserved = await app.inject({ method: 'POST', url: route === 'import' ? '/api/imports' : `/api/boards/${board.summary.id}/${route}`, headers: headers(actor),
      payload: { operationId, ...(route === 'duplicate' ? { revision: 1 } : { title: 'Synthetic transfer', manifest: [], ...(route === 'recovery-forks' ? { snapshotDigest: 'a'.repeat(64) } : {}) }) } });
    expect(reserved.statusCode, reserved.body).toBe(200);
    const destination = reserved.json().result;
    expect((await app.inject({ method: 'PUT', url: `/api/imports/${operationId}/document`, headers: headers(actor), payload: freshDocument(destination) })).statusCode).toBe(200);
    const committed = await app.inject({ method: 'POST', url: `/api/imports/${operationId}/commit`, headers: headers(actor), payload: {} });
    expect(committed.statusCode, committed.body).toBe(200);
    expect(votingRows(destination.summary.id)).toEqual(votingTables.map(() => []));
    const readback = await app.inject({ url: `/api/boards/${destination.summary.id}/voting`, headers: headers(actor) });
    expect(readback.json()).toMatchObject({ revision: 0, session: null, invitation: null });
    expect(votingRows(board.summary.id)).toEqual(before);
    expect(database.prepare('SELECT * FROM board_documents WHERE board_id=?').all(board.summary.id)).toEqual(documents);
    const doc = new Y.Doc();
    try {
      Y.applyUpdate(doc, (database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(destination.contentDocId) as { update_bytes: Buffer }).update_bytes);
      expect(JSON.stringify(doc.getMap('blocks').toJSON())).toContain('Synthetic voting card');
      const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
      const ids = [...((surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<unknown>).keys()];
      expect(ids).not.toContain('synthetic-card');
      const started = await app.inject({ method: 'POST', url: `/api/boards/${destination.summary.id}/voting/actions`, headers: headers(actor), payload: {
        ...intent(), boardId: destination.summary.id, docId: destination.contentDocId, cardIds: ids, participants: [{ accountId: actors[actor]!.accountId, allowance: 5 }] } });
      expect(started.statusCode, started.body).toBe(200);
      expect(votingRows(board.summary.id)).toEqual(before);
    } finally { doc.destroy(); }
  }
});

it('@09-08 Viewer cannot copy, export or fork and system Viewer cannot import', async () => {
  await sourceVoting('active'); const before = votingRows(board.summary.id);
  const boards = database.prepare('SELECT * FROM boards').all();
  for (const route of ['duplicate', 'recovery-forks', 'editable-export']) {
    const response = await app.inject({ method: route === 'editable-export' ? 'GET' : 'POST', url: `/api/boards/${board.summary.id}/${route}`, headers: headers('viewer'),
      ...(route === 'editable-export' ? {} : { payload: route === 'duplicate' ? { operationId: randomUUID(), revision: 1 } : { operationId: randomUUID(), title: 'Denied', snapshotDigest: 'a'.repeat(64), manifest: [] } }) });
    expect(response.statusCode).toBe(403);
  }
  database.prepare("UPDATE members SET system_role='viewer' WHERE id=?").run(actors.owner!.accountId);
  expect((await app.inject({ method: 'POST', url: '/api/imports', headers: headers(), payload: { operationId: randomUUID(), title: 'Denied import', manifest: [] } })).statusCode).toBe(403);
  expect(database.prepare('SELECT * FROM boards').all()).toEqual(boards);
  expect(database.prepare('SELECT * FROM import_staging').all()).toEqual([]);
  expect(votingRows(board.summary.id)).toEqual(before);
});
