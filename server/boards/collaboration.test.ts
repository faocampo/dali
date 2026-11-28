import { readRecoveryEpoch } from '../storage/recovery-state.js';
import { afterEach, beforeEach, vi } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../app.js';
import { openDatabase, type AccountDatabase } from '../storage/database.js';
import { createOidcProvider, IDENTITY_COOKIE } from '../../tests/oidc-provider.js';

import { describe, expect, it } from 'vitest';
import * as Y from 'yjs';
import { CollaborationBroker, movedShapeIds } from './collaboration.js';

describe('live collaboration reservation boundary', () => {
  it('@05-01-01 reserves independent objects and fences competing actions', () => {
    const broker = new CollaborationBroker(() => 0);
    const a = broker.connect('board', 'alice', 'tab-a');
    const b = broker.connect('board', 'bob', 'tab-b');
    const first = broker.acquire(a, ['shape-a']);
    expect(first).toBeTruthy();
    expect(broker.acquire(b, ['shape-a', 'shape-b'])).toBeNull();
    expect(broker.acquire(b, ['shape-b'])).toBeTruthy();
    expect(broker.owns(a, first!, ['shape-a'])).toBe(true);
    expect(broker.owns(b, first!, ['shape-a'])).toBe(false);
    broker.release(a, first!);
    expect(broker.acquire(b, ['shape-a'])).toBeTruthy();
  });
  it('@05-01-02 disconnect invalidates old tokens and releases reservations', () => {
    const broker = new CollaborationBroker(() => 0);
    const a = broker.connect('board', 'alice', 'tab');
    const token = broker.acquire(a, ['shape'])!;
    broker.disconnect(a);
    const next = broker.connect('board', 'alice', 'tab');
    expect(broker.owns(next, token, ['shape'])).toBe(false);
    expect(broker.acquire(next, ['shape'])).toBeTruthy();
    expect(() => broker.acquire(a, ['shape'])).toThrow();
  });
  it('@05-01-02 idle heartbeats retain reservations; lost connections expire', () => {
    let clock = 0;
    const broker = new CollaborationBroker(() => clock);
    const a = broker.connect('board', 'alice', 'a');
    const token = broker.acquire(a, ['shape'])!;
    for (let i = 0; i < 10; i++) { clock += 10000; broker.touch(a); }
    expect(broker.owns(a, token, ['shape'])).toBe(true);
    clock += 40000;
    const b = broker.connect('board', 'bob', 'b');
    expect(broker.acquire(b, ['shape'])).toBeTruthy();
    expect(broker.owns(a, token, ['shape'])).toBe(false);
  });
  it('@05-01-02 rejects duplicate and oversized object sets and scopes tokens to boards', () => {
    const broker = new CollaborationBroker(() => 0);
    const a = broker.connect('one', 'alice', 'a');
    const b = broker.connect('two', 'alice', 'b');
    expect(() => broker.acquire(a, [])).toThrow();
    expect(() => broker.acquire(a, ['same', 'same'])).toThrow();
    expect(() => broker.acquire(a, Array.from({ length: 10001 }, (_, i) => String(i)))).toThrow();
    const token = broker.acquire(a, ['shape'])!;
    expect(broker.owns(b, token, ['shape'])).toBe(false);
  });
});

function shapeDocument() {
  const doc = new Y.Doc();
  const surface = new Y.Map<unknown>();
  surface.set('sys:flavour', 'affine:surface');
  const box = new Y.Map<unknown>(); const elements = new Y.Map<unknown>();
  box.set('type', '$blocksuite:internal:native$'); box.set('value', elements);
  surface.set('prop:elements', box); doc.getMap('blocks').set('surface', surface);
  for (const id of ['a', 'b']) { const shape = new Y.Map<unknown>(); shape.set('type', 'shape'); shape.set('xywh', '[0,0,100,100]'); elements.set(id, shape); }
  return { doc, elements };
}
describe('authoritative native effect classification', () => {
  it('@05-01-01 derives moved objects from content rather than client claims', () => {
    const { doc, elements } = shapeDocument(); const before = new Y.Doc(); Y.applyUpdate(before, Y.encodeStateAsUpdate(doc));
    (elements.get('a') as Y.Map<unknown>).set('xywh', '[10,20,100,100]');
    expect(movedShapeIds(before, doc)).toEqual(['a']); before.destroy(); doc.destroy();
  });
  it('@05-01-02 ignores property insertion order when classifying native effects', () => {
    const original = shapeDocument(); const reordered = shapeDocument();
    const shape = reordered.elements.get('a') as Y.Map<unknown>;
    shape.delete('type'); shape.set('type', 'shape');
    expect(movedShapeIds(original.doc, reordered.doc)).toEqual([]);
    original.doc.destroy(); reordered.doc.destroy();
  });
  it('@05-01-02 rejects mutations to the native container wrapper', () => {
    const { doc } = shapeDocument(); const before = new Y.Doc(); Y.applyUpdate(before, Y.encodeStateAsUpdate(doc));
    ((doc.getMap('blocks').get('surface') as Y.Map<unknown>).get('prop:elements') as Y.Map<unknown>).set('type', 'foreign');
    expect(movedShapeIds(before, doc)).toBeNull(); before.destroy(); doc.destroy();
  });
  it('@05-01-02 refuses hidden formatting, deletion, and root metadata effects', () => {
    const { doc, elements } = shapeDocument(); const before = new Y.Doc(); Y.applyUpdate(before, Y.encodeStateAsUpdate(doc));
    (elements.get('a') as Y.Map<unknown>).set('fillColor', 'red');
    expect(movedShapeIds(before, doc)).toBeNull();
    elements.delete('b'); expect(movedShapeIds(before, doc)).toBeNull(); before.destroy(); doc.destroy();
  });
});

describe('authenticated live collaboration', () => {
  let app: FastifyInstance; let database: AccountDatabase;
  let provider: Awaited<ReturnType<typeof createOidcProvider>>;
  let barrier: () => Promise<void>; let clock: number;
  const origin = 'http://127.0.0.1:5499';
  const actors: Record<string, { cookie: string; accountId: string }> = {};
  type Descriptor = { summary: { id: string }; rootDocId: string; contentDocId: string };
  let board: Descriptor; let foreign: Descriptor;
  const cookieOf = (response: { headers: Record<string, unknown> }) => {
    const values = response.headers['set-cookie'];
    return (Array.isArray(values) ? values.at(-1) : values)?.split(';')[0] as string;
  };
  const headers = (actor = 'owner') => ({ "x-dali-recovery-epoch": readRecoveryEpoch(database), cookie: actors[actor]!.cookie, 'x-dali-account': actors[actor]!.accountId, 'x-dali-request': '1', origin });
  const bytes = (id = board.contentDocId, b = board) => (database.prepare('SELECT update_bytes FROM board_documents WHERE board_id=? AND doc_id=?').get(b.summary.id, id) as { update_bytes: Buffer }).update_bytes;
  const requestDoc = (action: string, payload: Uint8Array, actor = 'owner', id = board.contentDocId, b = board, extra = {}) => app.inject({ method: 'POST', url: `/api/boards/${b.summary.id}/docs/${id}/${action}`, headers: { ...headers(actor), 'content-type': 'application/octet-stream', ...extra }, payload: Buffer.from(payload) });
  const edit = (text = 'authorized-text') => {
    const doc = new Y.Doc(); Y.applyUpdate(doc, bytes()); const state = Y.encodeStateVector(doc);
    doc.getMap('blocks').forEach(value => { if ((value as Y.Map<unknown>).get('sys:flavour') === 'affine:page') ((value as Y.Map<unknown>).get('prop:title') as Y.Text).insert(0, text); });
    const update = Y.encodeStateAsUpdate(doc, state); doc.destroy(); return update;
  };
  beforeEach(async () => {
    clock = Date.now(); barrier = async () => {};
    const registration = { clientId: 'synthetic-resources', clientSecret: randomBytes(32).toString('hex'), redirectUri: origin + '/auth/callback' };
    provider = await createOidcProvider({ clients: [registration] }); database = openDatabase(':memory:');
    app = await buildApp({ storagePolicy: { kind: 'fixture' }, database, now: () => clock, beforeCommit: () => barrier(), config: {
      DALI_ORIGIN: origin, DALI_DATABASE_PATH: ':memory:', DALI_SESSION_SECRET: randomBytes(32).toString('hex'), DALI_SESSION_TTL_MS: '86400000',
      DALI_OIDC_ISSUER: provider.issuer, DALI_OIDC_CLIENT_ID: registration.clientId, DALI_OIDC_CLIENT_SECRET: registration.clientSecret,
      DALI_OIDC_CALLBACK_URL: registration.redirectUri, DALI_INTERNAL_CLAIM: 'membership', DALI_INTERNAL_VALUES_JSON: '["internal"]', DALI_INTERNAL_EMAIL_DOMAINS_JSON: '["example.org"]',
    } });
    for (const identity of ['owner', 'editor', 'viewer', 'nonMember']) {
      const start = await app.inject('/auth/start');
      const authorize = await fetch(start.headers.location!, { redirect: 'manual', headers: { cookie: `${IDENTITY_COOKIE}=${identity}` } });
      const callback = new URL(authorize.headers.get('location')!);
      const response = await app.inject({ url: callback.pathname + callback.search, headers: { cookie: cookieOf(start) } });
      const cookie = cookieOf(response); const session = await app.inject({ url: '/api/session', headers: { cookie } });
      expect(session.statusCode).toBe(200); actors[identity] = { cookie, accountId: session.json().accountId };
    }
    const create = async (actor: string, title: string) => {
      const response = await app.inject({ method: 'POST', url: '/api/boards', headers: headers(actor), payload: { title, operationId: randomUUID() } });
      expect(response.statusCode).toBe(201); return response.json() as Descriptor;
    };
    board = await create('owner', 'Owner canary'); foreign = await create('nonMember', 'Foreign private canary');
    for (const role of ['editor', 'viewer']) database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board.summary.id, actors[role]!.accountId, role);
  });
  afterEach(async () => { await app?.close(); database?.close(); await provider?.close(); });

  it('presentation admission authenticates all actions and fences retries, stale joins and provisional expiry', async () => {
    const call = (actor: string, action: string, payload: object) => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/${action}`, headers: headers(actor), payload });
    const a = (await call('owner', 'connect', { tabId: 'presenter', activate: true })).json();
    const b = (await call('editor', 'connect', { tabId: 'other' })).json();
    const c = (await call('viewer', 'connect', { tabId: 'audience' })).json();
    const action = (actor: string, connectionId: string, name: string, fields = {}) => call(actor, `presentation/${name}`, { connectionId, ...fields });
    const poll = () => call('viewer', 'poll', { connectionId: c.connectionId, revision: 0, epoch: readRecoveryEpoch(database), waitMs: 0 });
    expect((await action('viewer', c.connectionId, 'start', { attemptId: 'viewer' })).statusCode).toBe(403);
    expect((await action('owner', a.connectionId, 'start', { attemptId: 'one', extra: 1 })).statusCode).toBe(400);
    const claim = (await action('owner', a.connectionId, 'start', { attemptId: 'one' })).json().claim;
    expect((await action('owner', a.connectionId, 'start', { attemptId: 'one' })).json().claim).toEqual(claim);
    expect((await poll()).json().presentation.active).toBeNull();
    expect((await action('editor', b.connectionId, 'start', { attemptId: 'race' })).statusCode).toBe(409);
    expect((await action('owner', a.connectionId, 'confirm', { attemptId: 'one', presentationId: claim.presentationId })).statusCode).toBe(200);
    const before = (await poll()).json();
    expect((await action('viewer', c.connectionId, 'join', { presentationId: claim.presentationId })).statusCode).toBe(200);
    expect((await poll()).json().presenceVersion).not.toBe(before.presenceVersion);
    expect((await action('viewer', c.connectionId, 'leave', { presentationId: claim.presentationId })).statusCode).toBe(200);
    expect((await action('owner', a.connectionId, 'stop', { attemptId: 'one', presentationId: claim.presentationId })).statusCode).toBe(200);
    expect((await action('viewer', c.connectionId, 'join', { presentationId: claim.presentationId })).statusCode).toBe(409);
    expect((await action('owner', a.connectionId, 'cancel', { attemptId: 'cancelled' })).statusCode).toBe(200);
    expect((await action('owner', a.connectionId, 'start', { attemptId: 'cancelled' })).statusCode).toBe(409);
    const provisional = (await action('editor', b.connectionId, 'start', { attemptId: 'expire' })).json().claim;
    clock += 15001;
    expect((await action('editor', b.connectionId, 'confirm', { attemptId: 'expire', presentationId: provisional.presentationId })).statusCode).toBe(409);
    expect((await action('owner', a.connectionId, 'start', { attemptId: 'successor' })).statusCode).toBe(200);
  });

  it.each(['expiry', 'downgrade'])('presentation admission retires idle presenter on %s from another account poll', async reason => {
    const call = (actor: string, action: string, payload: object) => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/${action}`, headers: headers(actor), payload });
    const a = (await call('editor', 'connect', { tabId: 'presenter' })).json();
    const c = (await call('viewer', 'connect', { tabId: 'audience' })).json();
    const claim = (await call('editor', 'presentation/start', { connectionId: a.connectionId, attemptId: 'one' })).json().claim;
    await call('editor', 'presentation/confirm', { connectionId: a.connectionId, attemptId: 'one', presentationId: claim.presentationId });
    if (reason === 'expiry') database.prepare('UPDATE sessions SET expires_at=? WHERE member_id=?').run(clock - 1, actors.editor!.accountId);
    else database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(board.summary.id, actors.editor!.accountId);
    const result = await call('viewer', 'poll', { connectionId: c.connectionId, revision: 0, epoch: readRecoveryEpoch(database), waitMs: 0 });
    expect(result.json().presentation.active).toBeNull();
  });

  it.each(['expiry', 'deletion', 'identity', 'revocation', 'role'])('follow lifecycle retires %s from another participant poll', async reason => {
    const call = (actor: string, action: string, payload: object) => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/${action}`, headers: headers(actor), payload });
    const owner = (await call('owner', 'connect', { tabId: 'follow-owner', activate: true })).json();
    const viewer = (await call('viewer', 'connect', { tabId: 'follow-viewer' })).json();
    expect((await call('viewer', 'presence', { connectionId: viewer.connectionId, presence: { camera: { centerX: 700, centerY: 200, width: 800, height: 600, zoom: 1, sequence: 1 } } })).statusCode).toBe(200);
    expect((await call('owner', 'presence', { connectionId: owner.connectionId, presence: { follow: { requestId: 'follow', intentSequence: 1, targetConnectionId: viewer.connectionId } } })).statusCode).toBe(200);
    const poll = () => call('owner', 'poll', { connectionId: owner.connectionId, revision: 0, epoch: readRecoveryEpoch(database), waitMs: 0 });
    const before = (await poll()).json();
    if (reason === 'expiry') database.prepare('UPDATE sessions SET expires_at=? WHERE member_id=?').run(clock - 1, actors.viewer!.accountId);
    if (reason === 'deletion') database.prepare('DELETE FROM sessions WHERE member_id=?').run(actors.viewer!.accountId);
    if (reason === 'identity') database.prepare('UPDATE sessions SET member_id=? WHERE member_id=?').run(actors.editor!.accountId, actors.viewer!.accountId);
    if (reason === 'revocation') database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(board.summary.id, actors.viewer!.accountId);
    if (reason === 'role') database.prepare("UPDATE board_grants SET role='editor' WHERE board_id=? AND member_id=?").run(board.summary.id, actors.viewer!.accountId);
    const after = (await poll()).json();
    expect(after.presence.some((person: { accountId: string }) => person.accountId === actors.viewer!.accountId)).toBe(false);
    expect(after.presence[0].cameraSessions[0]).toMatchObject({ targetConnectionId: null, camera: { centerX: 700 } });
    expect(after.revision).toBe(before.revision); expect(after.presenceVersion).not.toBe(before.presenceVersion);
    expect(JSON.stringify(after)).not.toContain('sessionId');
  });

  it('reuses the roster lookup statement while immediately reflecting changed and revoked grants', async () => {
    const call = (actor: string, action: string, payload: object) => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/${action}`, headers: headers(actor), payload });
    const owner = (await call('owner', 'connect', { tabId: 'roster-owner', activate: true })).json();
    await call('editor', 'connect', { tabId: 'roster-editor' });
    const prepare = vi.spyOn(database, 'prepare');
    try {
      const poll = () => call('owner', 'poll', { connectionId: owner.connectionId, revision: 0, epoch: readRecoveryEpoch(database), waitMs: 0 });
      for (let i = 0; i < 3; i++) expect((await poll()).json().presence).toEqual(expect.arrayContaining([expect.objectContaining({ accountId: actors.editor!.accountId, role: 'editor' })]));
      expect(prepare.mock.calls.filter(([sql]) => sql.includes('SELECT m.display_name AS name'))).toHaveLength(0);
      database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(board.summary.id, actors.editor!.accountId);
      expect((await poll()).json().presence.some((person: { accountId: string }) => person.accountId === actors.editor!.accountId)).toBe(false);
      await call('editor', 'connect', { tabId: 'roster-editor' });
      expect((await poll()).json().presence).toEqual(expect.arrayContaining([expect.objectContaining({ accountId: actors.editor!.accountId, role: 'viewer' })]));
      database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(board.summary.id, actors.editor!.accountId);
      expect((await poll()).json().presence.some((person: { accountId: string }) => person.accountId === actors.editor!.accountId)).toBe(false);
    } finally { prepare.mockRestore(); }
  });

  async function historyFixture() {
    const native = new Y.Doc(); Y.applyUpdate(native, bytes());
    const surface = [...native.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
    const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<unknown>;
    elements.set('shape', new Y.Map<unknown>([['type', 'shape'], ['xywh', '[0,0,100,100]'], ['fillColor', 'red']]));
    expect((await requestDoc('push', Y.encodeStateAsUpdate(native))).statusCode).toBe(200); native.destroy();
    const connect = async (actor: string, tabId: string) => {
      const response = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers(actor), payload: { tabId, activate: true } });
      expect(response.statusCode).toBe(200);
      const connectionId = response.json().connectionId as string;
      const call = (action: string, body = {}) => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/${action}`, headers: headers(actor), payload: { connectionId, ...body } });
      return { actor, connectionId, call, reserve: async () => {
        const held = await call('reserve', { objectIds: ['shape'] }); expect(held.statusCode).toBe(200); return held.json().token as string;
      }, push: async (token: string, change: (shape: Y.Map<unknown>) => void, extra = {}) => {
        const doc = new Y.Doc(); Y.applyUpdate(doc, bytes()); const vector = Y.encodeStateVector(doc);
        const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
        const shape = ((surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>).get('shape')!;
        change(shape); const update = Y.encodeStateAsUpdate(doc, vector); doc.destroy();
        return requestDoc('push', update, actor, board.contentDocId, board,
          { 'x-dali-connection': connectionId, 'x-dali-reservation': token, 'x-dali-operation': randomUUID(), ...extra });
      } };
    };
    return { owner: await connect('owner', 'owner-tab'), editor: await connect('editor', 'editor-tab'), connect };
  }

  it('@05-08-02 narrows a structural lease without permitting expansion or foreign token use', async () => {
    const { owner, editor } = await historyFixture();
    const held = await owner.call('reserve', { objectIds: ['shape', 'other-topic'] });
    const token = held.json().token;
    expect((await editor.call('narrow', { token, objectIds: ['shape'] })).statusCode).toBe(409);
    expect((await owner.call('narrow', { token, objectIds: ['shape', 'unheld'] })).statusCode).toBe(409);
    expect((await editor.call('reserve', { objectIds: ['other-topic'] })).statusCode).toBe(409);
    expect((await owner.call('narrow', { token, objectIds: ['shape'] })).statusCode).toBe(200);
    expect((await editor.call('reserve', { objectIds: ['other-topic'] })).statusCode).toBe(200);
    expect((await editor.call('reserve', { objectIds: ['shape'] })).statusCode).toBe(409);
    expect((await owner.push(token, shape => shape.set('fillColor', 'blue'))).statusCode).toBe(200);
  });

  it('@05-08-02 background layout admission reports busy without granting any lease', async () => {
    const { owner, editor } = await historyFixture();
    const token = await owner.reserve();
    const busy = await editor.call('reserve', { objectIds: ['shape'], background: true });
    expect(busy.statusCode).toBe(200); expect(busy.json()).toEqual({ busy: true });
    expect((await editor.push(token, shape => shape.set('fillColor', 'blue'))).statusCode).toBe(409);
    await owner.call('release', { token });
    const ready = await editor.call('reserve', { objectIds: ['shape'], background: true });
    expect(ready.statusCode).toBe(200); expect(ready.json().token).toEqual(expect.any(String));
  });

  it.each(['complete', 'intervening-foreign', 'other-tab', 'unknown-fragment'] as const)('@05-05-02 partial action recovery preserves original provenance: %s', async scenario => {
    const f = await historyFixture(); const { owner, editor } = f;
    const original = await owner.reserve();
    expect((await owner.push(original, shape => shape.set('xywh', '[30,0,100,100]'))).statusCode).toBe(200);
    await owner.call('release', { token: original });
    if (scenario === 'intervening-foreign') {
      const foreign = await editor.reserve(); expect((await editor.push(foreign, shape => shape.set('xywh', '[60,0,100,100]'))).statusCode).toBe(200);
      await editor.call('release', { token: foreign });
    }
    const recovery = scenario === 'other-tab' ? await f.connect('owner', 'other-recovery-tab') : await f.connect('owner', 'owner-tab');
    const fragment = await recovery.reserve();
    expect((await recovery.push(fragment, shape => shape.set('fillColor', 'blue'))).statusCode).toBe(200);
    await recovery.call('release', { token: fragment });
    const resumed = await f.connect('owner', 'owner-tab'); const token = await resumed.reserve();
    const saved = Buffer.from(bytes());
    const result = await resumed.call('history', { token, actionId: original, recoveredActionIds: [scenario === 'unknown-fragment' ? randomUUID() : fragment] });
    expect(result.statusCode).toBe(200); expect(result.json()).toEqual({ eligible: scenario === 'complete' });
    if (scenario === 'complete') {
      const inverse = await resumed.push(token, shape => { shape.set('xywh', '[0,0,100,100]'); shape.set('fillColor', 'red'); });
      expect(inverse.statusCode).toBe(200);
      const properties = database.prepare('SELECT action_id,property,revision FROM document_action_properties WHERE action_id IN (?,?) ORDER BY revision').all(original, fragment) as { action_id: string; property: string; revision: number }[];
      expect(properties.map(row => row.property)).toEqual(['xywh', 'fillColor']); expect(properties[0]!.revision).toBeLessThan(properties[1]!.revision);
    } else expect(bytes()).toEqual(saved);
  });

  it('@05-04-01 admits an independent-property inverse and rejects additional unacknowledged paths', async () => {
    const { owner, editor } = await historyFixture();
    const actionId = await owner.reserve();
    expect((await owner.push(actionId, shape => shape.set('xywh', '[30,0,100,100]'))).statusCode).toBe(200);
    await owner.call('release', { token: actionId });
    const remote = await editor.reserve();
    expect((await editor.push(remote, shape => shape.set('fillColor', 'blue'))).statusCode).toBe(200);
    await editor.call('release', { token: remote });
    const token = await owner.reserve();
    const admitted = await owner.call('history', { token, actionId });
    expect(admitted.statusCode).toBe(200); expect(admitted.json()).toEqual({ eligible: true });
    const saved = Buffer.from(bytes());
    const invalid = await owner.push(token, shape => { shape.set('xywh', '[0,0,100,100]'); shape.set('fillColor', 'red'); });
    expect(invalid.statusCode).toBe(409); expect(invalid.json().code).toBe('HISTORY_CONFLICT'); expect(bytes()).toEqual(saved);
    expect((await owner.push(token, shape => shape.set('xywh', '[0,0,100,100]'))).statusCode).toBe(200);
    const restored = new Y.Doc(); Y.applyUpdate(restored, bytes());
    expect(JSON.stringify(restored.getMap('blocks').toJSON())).toContain('blue'); restored.destroy();
    expect(database.prepare('SELECT property FROM document_action_properties WHERE action_id=?').all(actionId)).toEqual([{ property: 'xywh' }]);
  });

  it.each(['editor', 'same-account-tab'])('@05-04-02 rejects coalesced ABA by %s and prevents borrowing another tab history', async other => {
    const f = await historyFixture(); const owner = f.owner;
    const peer = other === 'editor' ? f.editor : await f.connect('owner', 'other-owner-tab');
    const actionId = await owner.reserve();
    expect((await owner.push(actionId, shape => shape.set('fillColor', 'green'))).statusCode).toBe(200);
    await owner.call('release', { token: actionId });
    const remote = await peer.reserve();
    expect((await peer.call('history', { token: remote, actionId })).json()).toEqual({ eligible: false });
    expect((await peer.push(remote, shape => { shape.set('fillColor', 'blue'); shape.set('fillColor', 'green'); })).statusCode).toBe(200);
    await peer.call('release', { token: remote });
    const token = await owner.reserve();
    const saved = Buffer.from(bytes());
    expect((await owner.call('history', { token, actionId })).json()).toEqual({ eligible: false });
    expect(bytes()).toEqual(saved);
  });

  it('@05-04-02 revalidates property provenance inside the commit and rolls back rejected inverses', async () => {
    const { owner, editor } = await historyFixture();
    const actionId = await owner.reserve();
    expect((await owner.push(actionId, shape => shape.set('xywh', '[30,0,100,100]'))).statusCode).toBe(200);
    await owner.call('release', { token: actionId }); const token = await owner.reserve();
    expect((await owner.call('history', { token, actionId })).json()).toEqual({ eligible: true });
    const saved = Buffer.from(bytes());
    // Fault injection at the actual scheduling barrier proves that admission
    // is not treated as a durable version authorization.
    barrier = async () => {
      database.prepare('UPDATE boards SET revision=revision+1 WHERE id=?').run(board.summary.id);
      database.prepare('INSERT INTO document_action_properties(board_id,account_id,tab_id,action_id,object_id,property,revision) SELECT ?,?,?,?,?,?,revision FROM boards WHERE id=?')
        .run(board.summary.id, actors.editor!.accountId, 'editor-tab', randomUUID(), 'shape', 'xywh', board.summary.id);
    };
    const denied = await owner.push(token, shape => shape.set('xywh', '[0,0,100,100]'));
    expect(denied.statusCode).toBe(409); expect(denied.json().code).toBe('HISTORY_CONFLICT'); expect(bytes()).toEqual(saved);
    expect(database.prepare('SELECT 1 FROM document_action_properties WHERE action_id=?').get(token)).toBeUndefined();
    expect((await editor.call('reserve', { objectIds: ['shape'] })).statusCode).toBe(409);
  });

  it('@05-04-02 requires current write access, connection ownership and a fresh held lease for history', async () => {
    const { owner, editor } = await historyFixture(); const actionId = await owner.reserve();
    expect((await owner.push(actionId, shape => shape.set('xywh', '[30,0,100,100]'))).statusCode).toBe(200);
    await owner.call('release', { token: actionId });
    expect((await owner.call('history', { token: actionId, actionId })).statusCode).toBe(409);
    const token = await owner.reserve();
    const forged = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/history`, headers: headers('editor'), payload: { connectionId: owner.connectionId, token, actionId } });
    expect(forged.statusCode).toBe(409);
    const viewer = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/history`, headers: headers('viewer'), payload: { connectionId: owner.connectionId, token, actionId } });
    expect(viewer.statusCode).toBe(403);
    expect((await owner.call('history', { token, actionId })).json()).toEqual({ eligible: true });
    const saved = Buffer.from(bytes());
    barrier = async () => { database.prepare('DELETE FROM sessions WHERE member_id=?').run(actors.owner!.accountId); };
    const denied = await owner.push(token, shape => shape.set('xywh', '[0,0,100,100]'));
    expect(denied.statusCode).toBe(401); expect(bytes()).toEqual(saved);
    expect(database.prepare('SELECT 1 FROM document_action_properties WHERE action_id=?').get(token)).toBeUndefined();
    expect((await editor.call('history', { token, actionId })).json()).toEqual({ eligible: false });
  });

  it('@05-04-02 rechecks an Editor downgrade after history admission but before inverse commit', async () => {
    const { editor } = await historyFixture(); const actionId = await editor.reserve();
    expect((await editor.push(actionId, shape => shape.set('xywh', '[30,0,100,100]'))).statusCode).toBe(200);
    await editor.call('release', { token: actionId }); const token = await editor.reserve();
    expect((await editor.call('history', { token, actionId })).json()).toEqual({ eligible: true });
    const saved = Buffer.from(bytes());
    barrier = async () => { database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(board.summary.id, actors.editor!.accountId); };
    const denied = await editor.push(token, shape => shape.set('xywh', '[0,0,100,100]'));
    expect(denied.statusCode).toBe(403); expect(bytes()).toEqual(saved);
    expect(database.prepare('SELECT 1 FROM document_action_properties WHERE action_id=?').get(token)).toBeUndefined();
    expect((await editor.call('history', { token, actionId })).statusCode).toBe(403);
  });

  it('@05-04-02 rolls back document, receipt and provenance together if provenance persistence fails', async () => {
    const { owner } = await historyFixture(); const token = await owner.reserve(); const saved = Buffer.from(bytes());
    const receipts = database.prepare('SELECT * FROM document_receipts').all();
    database.exec("CREATE TEMP TRIGGER fail_history BEFORE INSERT ON document_action_properties BEGIN SELECT RAISE(ABORT,'synthetic provenance failure'); END");
    expect((await owner.push(token, shape => shape.set('xywh', '[30,0,100,100]'))).statusCode).toBe(500);
    expect(bytes()).toEqual(saved); expect(database.prepare('SELECT * FROM document_receipts').all()).toEqual(receipts);
    expect(database.prepare('SELECT * FROM document_action_properties').all()).toEqual([]);
    database.exec('DROP TRIGGER fail_history');
    expect((await owner.push(token, shape => shape.set('xywh', '[30,0,100,100]'))).statusCode).toBe(200);
  });

  it('@05-03-01 presence routes enforce connection ownership, server identity and current Viewer filtering', async () => {
    const states: Record<string, { connectionId: string; revision: number; epoch: string }> = {};
    for (const actor of ['owner', 'editor', 'viewer']) {
      const open = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers(actor), payload: { tabId: randomUUID() } });
      expect(open.statusCode).toBe(200); states[actor] = open.json();
    }
    const update = (actor: string, presence: unknown, connectionId = states[actor]!.connectionId) => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/presence`, headers: headers(actor), payload: { connectionId, presence } });
    expect((await update('editor', { cursor: { x: 42, y: 24 }, selection: ['shape'] })).statusCode).toBe(200);
    expect((await update('viewer', { cursor: { x: 80, y: 80 }, selection: ['shape'] })).statusCode).toBe(200);
    expect((await update('editor', { name: 'Forged Owner', role: 'owner' })).statusCode).toBe(400);
    expect((await update('viewer', { cursor: null }, states.owner!.connectionId)).statusCode).toBe(409);
    const poll = () => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/poll`, headers: headers(), payload: { ...states.owner, waitMs: 0 } });
    const response = await poll(); expect(response.statusCode).toBe(200);
    const roster = response.json().presence;
    expect(roster).toHaveLength(3);
    expect(roster.find((person: { accountId: string }) => person.accountId === actors.editor!.accountId)).toMatchObject({ name: 'Synthetic Editor', role: 'editor', cursor: { x: 42, y: 24 }, selection: ['shape'] });
    expect(roster.find((person: { accountId: string }) => person.accountId === actors.viewer!.accountId)).toMatchObject({ role: 'viewer', cursor: null, selection: [] });
    database.prepare("UPDATE members SET system_role='viewer' WHERE id=?").run(actors.editor!.accountId);
    expect((await poll()).json().presence.find((person: { accountId: string }) => person.accountId === actors.editor!.accountId)).toBeUndefined();
    expect((await update('editor', { cursor: { x: 42, y: 24 }, selection: ['shape'] })).statusCode).toBe(409);
    const reopened = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers('editor'), payload: { tabId: randomUUID() } });
    expect(reopened.statusCode).toBe(200); states.editor = reopened.json();
    expect((await update('editor', { cursor: { x: 42, y: 24 }, selection: ['shape'] })).statusCode).toBe(200);
    expect((await poll()).json().presence.find((person: { accountId: string }) => person.accountId === actors.editor!.accountId)).toMatchObject({ role: 'viewer', cursor: null, selection: [] });
  });

  it('@05-01-01 opens a consistent authorized snapshot and viewer subscription', async () => {
    for (const actor of ['owner', 'editor', 'viewer']) {
      const response = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers(actor), payload: { tabId: randomUUID() } });
      expect(response.statusCode).toBe(200);
      const state = response.json(); expect(state.connectionId).toBeTruthy(); expect(state.revision).toBeGreaterThan(0);
      const doc = new Y.Doc(); Y.applyUpdate(doc, Buffer.from(state.content, 'base64'));
      expect(doc.getMap('blocks').size).toBe(2); doc.destroy();
    }
  });
  it('@05-01-02 rejects viewers reserving objects and foreign-board connections', async () => {
    const open = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers('viewer'), payload: { tabId: randomUUID() } });
    const held = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/reserve`, headers: headers('viewer'), payload: { connectionId: open.json().connectionId, objectIds: ['shape'] } });
    expect(held.statusCode).toBe(403);
    const denied = await app.inject({ method: 'POST', url: `/api/boards/${foreign.summary.id}/live/connect`, headers: headers('viewer'), payload: { tabId: randomUUID() } });
    expect(denied.statusCode).toBe(404);
  });
  it('keeps an open authorized poll alive across a delayed server heartbeat', async () => {
    const open = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers('viewer'), payload: { tabId: randomUUID() } });
    const state = open.json();
    let settled = false;
    const pending = app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/poll`, headers: headers('viewer'), payload: { connectionId: state.connectionId, revision: state.revision, commentRevision: state.commentRevision, epoch: state.epoch, waitMs: 1000 } }).then(r => { settled = true; return r; });
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(settled, 'The complete native/comment cursor keeps this poll pending').toBe(false);
    // The server has not serviced its heartbeat while this HTTP request stays open.
    clock += 31000;
    expect((await pending).statusCode).toBe(200);
  });
  it('@05-01-02 reauthorizes a held response after access revocation', async () => {
    const open = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers('viewer'), payload: { tabId: randomUUID() } });
    const state = open.json();
    let settled = false;
    const pending = app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/poll`, headers: headers('viewer'), payload: { connectionId: state.connectionId, revision: state.revision, commentRevision: state.commentRevision, epoch: state.epoch, waitMs: 1000 } }).then(r => { settled = true; return r; });
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(settled, 'The complete native/comment cursor keeps this poll pending').toBe(false);
    database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(board.summary.id, actors.viewer!.accountId);
    const response = await pending;
    expect(response.statusCode).toBe(404); expect(response.json()).toEqual({ code: 'BOARD_UNAVAILABLE' });
    expect(response.body).not.toContain(state.content);
  });
  it('@05-01-02 catches a change between snapshot and subscription', async () => {
    const open = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers('viewer'), payload: { tabId: randomUUID() } });
    const state = open.json();
    expect((await requestDoc('push', edit('gap-change'))).statusCode).toBe(200);
    const response = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/poll`, headers: headers('viewer'), payload: { connectionId: state.connectionId, revision: state.revision, epoch: state.epoch, waitMs: 0 } });
    expect(response.statusCode).toBe(200); expect(response.json().revision).toBeGreaterThan(state.revision);
    const doc = new Y.Doc(); Y.applyUpdate(doc, Buffer.from(response.json().content, 'base64'));
    expect(JSON.stringify(doc.getMap('blocks').toJSON())).toContain('gap-change'); doc.destroy();
  });

  it('@05-01-01 commits reserved native movement with an idempotent durable receipt', async () => {
    const native = new Y.Doc(); Y.applyUpdate(native, bytes());
    const blocks = native.getMap<Y.Map<unknown>>('blocks');
    const surface = [...blocks.values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
    const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<unknown>;
    const shape = new Y.Map<unknown>(); shape.set('type', 'shape'); shape.set('xywh', '[0,0,100,100]'); elements.set('shape', shape);
    expect((await requestDoc('push', Y.encodeStateAsUpdate(native))).statusCode).toBe(200);
    database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board.summary.id);
    const open = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers('editor'), payload: { tabId: 'editor-tab' } });
    const connectionId = open.json().connectionId;
    const held = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/reserve`, headers: headers('editor'), payload: { connectionId, objectIds: ['shape'] } });
    expect(held.statusCode).toBe(200);
    const vector = Y.encodeStateVector(native); shape.set('xywh', '[20,30,100,100]'); const update = Y.encodeStateAsUpdate(native, vector);
    const metadata = { 'x-dali-connection': connectionId, 'x-dali-reservation': held.json().token, 'x-dali-operation': randomUUID() };
    expect((await requestDoc('push', update, 'editor')).statusCode).toBe(409);
    const response = await requestDoc('push', update, 'editor', board.contentDocId, board, metadata);
    expect(response.statusCode).toBe(200); expect(response.json().acknowledged).toBe(true);
    expect((await requestDoc('push', update, 'editor', board.contentDocId, board, metadata)).json()).toEqual(response.json());
    expect((database.prepare('SELECT count(*) AS n FROM document_receipts').get() as { n: number }).n).toBe(1);
    const persisted = Buffer.from(bytes());
    shape.set('type', 'foreign');
    const hidden = await requestDoc('push', Y.encodeStateAsUpdate(native, vector), 'editor', board.contentDocId, board, { ...metadata, 'x-dali-operation': randomUUID() });
    expect(hidden.statusCode).toBe(409); expect(bytes()).toEqual(persisted);
    shape.set('type', 'shape');
    database.exec("CREATE TEMP TRIGGER fail_receipt BEFORE INSERT ON document_receipts BEGIN SELECT RAISE(ABORT,'synthetic write failure'); END");
    shape.set('xywh', '[23,30,100,100]');
    const failed = await requestDoc('push', Y.encodeStateAsUpdate(native, vector), 'editor', board.contentDocId, board, { ...metadata, 'x-dali-operation': randomUUID() });
    expect(failed.statusCode).toBe(500); expect(bytes()).toEqual(persisted);
    expect((database.prepare('SELECT count(*) AS n FROM document_receipts').get() as { n: number }).n).toBe(1);
    const unchanged = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/poll`, headers: headers('editor'), payload: { connectionId, revision: response.json().revision, epoch: readRecoveryEpoch(database), waitMs: 0 } });
    expect(unchanged.statusCode).toBe(200); expect(unchanged.json()).toEqual({ role: 'editor', revision: response.json().revision, epoch: readRecoveryEpoch(database), timer: { epoch: readRecoveryEpoch(database), revision: 0, serverNow: expect.any(Number), timer: null }, voting: { epoch: readRecoveryEpoch(database), invitation: null, revision: 0, session: null }, commentRevision: 0, commentThreads: [], commentReset: false, presence: [{ accountId: actors.editor!.accountId, name: 'Synthetic Editor', role: 'editor', idle: false, activity: 0, cursor: null, selection: [], cameraSessions: [{ connectionId, camera: null, independentNavigationRank: 0, intentSequence: -1, requestId: null, targetConnectionId: null }] }], presenceVersion: expect.stringMatching(/^[a-f0-9]{64}$/), presentation: { active: null, enrollments: [], version: 0 } });
    database.exec('DROP TRIGGER fail_receipt');

    shape.set('xywh', '[25,30,100,100]');
    expect((await requestDoc('push', Y.encodeStateAsUpdate(native, vector), 'editor', board.contentDocId, board, metadata)).statusCode).toBe(409);
    native.destroy();
  });

  it('@05-01-01 accepts native synchronization of an unchanged root', async () => {
    database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board.summary.id);
    const open = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers(), payload: { tabId: 'root-tab' } });
    const response = await requestDoc('push', bytes(board.rootDocId), 'owner', board.rootDocId, board, { 'x-dali-connection': open.json().connectionId, 'x-dali-operation': randomUUID() });
    expect(response.statusCode).toBe(200); expect(response.json().previousRevision).toBe(response.json().revision);
  });

  it.each(['expired', 'identity', 'epoch', 'viewer-push'])('@05-01-02 fences %s requests without returning canvas bytes', async fault => {
    const opened = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers('viewer'), payload: { tabId: randomUUID() } });
    const state = opened.json();
    if (fault === 'viewer-push') {
      const result = await requestDoc('push', edit(), 'viewer');
      expect(result.statusCode).toBe(403); return;
    }
    const requestHeaders = headers('viewer');
    if (fault === 'expired') database.prepare('UPDATE sessions SET expires_at=? WHERE member_id=?').run(clock - 1, actors.viewer!.accountId);
    if (fault === 'identity') requestHeaders.cookie = actors.owner!.cookie;
    const result = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/poll`, headers: requestHeaders,
      payload: { connectionId: state.connectionId, revision: 0, epoch: fault === 'epoch' ? randomUUID() : state.epoch, waitMs: 0 } });
    expect(result.statusCode).toBe(fault === 'expired' ? 401 : 409);
    expect(result.json()).not.toHaveProperty('content'); expect(result.json()).not.toHaveProperty('root');
  });
  it('@05-01-02 rejects a stale connection after a same-tab reconnect', async () => {
    const connect = () => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers('editor'), payload: { tabId: 'same-tab' } });
    const first = (await connect()).json(); const second = (await connect()).json();
    expect(first.connectionId).not.toBe(second.connectionId);
    const denied = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/reserve`, headers: headers('editor'), payload: { connectionId: first.connectionId, objectIds: ['shape'] } });
    expect(denied.statusCode).toBe(409);
  });

  it('@05-02-02 creation scopes adopt only their new objects and cannot edit other existing objects', async () => {
    database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board.summary.id);
    const connections: Record<string, { id: string; token: string }> = {};
    for (const actor of ['owner', 'editor']) {
      const opened = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers(actor), payload: { tabId: actor } });
      const id = opened.json().connectionId;
      const held = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/reserve`, headers: headers(actor), payload: { connectionId: id, objectIds: [`$dali:create:${id}`] } });
      expect(held.statusCode).toBe(200); connections[actor] = { id, token: held.json().token };
    }
    for (const actor of ['owner', 'editor']) {
      const native = new Y.Doc(); Y.applyUpdate(native, bytes()); const vector = Y.encodeStateVector(native);
      const surface = [...native.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
      const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<unknown>;
      const shape = new Y.Map<unknown>(); shape.set('type', 'shape'); shape.set('xywh', '[0,0,100,100]'); elements.set(actor, shape);
      const connection = connections[actor]!;
      const extra = { 'x-dali-connection': connection.id, 'x-dali-reservation': connection.token, 'x-dali-operation': randomUUID() };
      if (actor === 'owner') {
        const original = Buffer.from(bytes());
        database.exec("CREATE TEMP TRIGGER fail_creation_receipt BEFORE INSERT ON document_receipts BEGIN SELECT RAISE(ABORT,'synthetic creation failure'); END");
        expect((await requestDoc('push', Y.encodeStateAsUpdate(native, vector), actor, board.contentDocId, board, extra)).statusCode).toBe(500);
        expect(bytes()).toEqual(original);
        database.exec('DROP TRIGGER fail_creation_receipt');
      }
      expect((await requestDoc('push', Y.encodeStateAsUpdate(native, vector), actor, board.contentDocId, board, extra)).statusCode).toBe(200);
      shape.set('xywh', '[5,0,100,100]');
      expect((await requestDoc('push', Y.encodeStateAsUpdate(native, vector), actor, board.contentDocId, board, { ...extra, 'x-dali-operation': randomUUID() })).statusCode).toBe(200);
      if (actor === 'editor') {
        const existing = elements.get('owner') as Y.Map<unknown>;
        existing.set('xywh', '[9,0,100,100]');
        expect((await requestDoc('push', Y.encodeStateAsUpdate(native, vector), actor, board.contentDocId, board, { ...extra, 'x-dali-operation': randomUUID() })).statusCode).toBe(409);
      }
      native.destroy();
    }
    const forged = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/reserve`, headers: headers('editor'), payload: { connectionId: connections.editor!.id, objectIds: [`$dali:create:${connections.owner!.id}`] } });
    expect(forged.statusCode).toBe(400);
  });

  it('@05-02-02 board renaming honors the explicit metadata reservation', async () => {
    database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board.summary.id);
    const opened = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers(), payload: { tabId: 'metadata-editor' } });
    const connectionId = opened.json().connectionId;
    const held = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/reserve`, headers: headers(), payload: { connectionId, objectIds: ['$dali:metadata'] } });
    expect(held.statusCode).toBe(200);
    const revision = (database.prepare('SELECT revision FROM boards WHERE id=?').get(board.summary.id) as { revision: number }).revision;
    const rename = () => app.inject({ method: 'PATCH', url: `/api/boards/${board.summary.id}`, headers: headers(), payload: { operationId: randomUUID(), revision, title: 'Synthetic renamed board' } });
    const denied = await rename(); expect(denied.statusCode).toBe(409); expect(denied.json().code).toBe('OBJECT_RESERVED');
    await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/release`, headers: headers(), payload: { connectionId, token: held.json().token } });
    const accepted = await rename(); expect(accepted.statusCode).toBe(200); expect(accepted.json().summary.title).toBe('Synthetic renamed board');
  });

});
