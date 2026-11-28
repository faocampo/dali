import { readRecoveryEpoch } from '../storage/recovery-state.js';
import { afterEach, beforeEach } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../app.js';
import { openDatabase, type AccountDatabase } from '../storage/database.js';
import { createOidcProvider, IDENTITY_COOKIE } from '../../tests/oidc-provider.js';

import { describe, expect, it } from 'vitest';
import * as Y from 'yjs';

describe('active access transitions', () => {
  let app: FastifyInstance; let database: AccountDatabase;
  let provider: Awaited<ReturnType<typeof createOidcProvider>>;
  let barrier: () => Promise<void>; let clock: number;
  const origin = 'http://127.0.0.1:5499';
  const actors: Record<string, { cookie: string; accountId: string }> = {};
  type Descriptor = { summary: { id: string }; rootDocId: string; contentDocId: string };
  let board: Descriptor;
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
    board = await create('owner', 'Owner canary');
    for (const role of ['editor', 'viewer']) database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board.summary.id, actors[role]!.accountId, role);
  });
  afterEach(async () => { await app?.close(); database?.close(); await provider?.close(); });


  it('@05-07-01 publishes the effective Viewer role on live delivery after a committed downgrade', async () => {
    const connected = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers('editor'), payload: { tabId: 'editor' } });
    const open = connected.json();
    const grants = (await app.inject({ url: `/api/boards/${board.summary.id}/grants`, headers: headers() })).json();
    const target = grants.grants.find((row: { memberId: string }) => row.memberId === actors.editor!.accountId);
    const changed = await app.inject({ method: 'PATCH', url: `/api/boards/${board.summary.id}/grants/${target.id}`, headers: headers(), payload: { operationId: randomUUID(), revision: target.revision, role: 'viewer' } });
    expect(changed.statusCode).toBe(200);
    const poll = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/poll`, headers: headers('editor'), payload: { connectionId: open.connectionId, revision: open.revision, epoch: open.epoch, waitMs: 0 } });
    expect(poll.statusCode).toBe(200); expect(poll.json().role).toBe('viewer');
    expect((await requestDoc('push', edit(), 'editor')).statusCode).toBe(403);
  });
  it('@05-07-02 revocation prevents live delivery and direct reads', async () => {
    const connected = (await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers('editor'), payload: { tabId: 'editor' } })).json();
    database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(board.summary.id, actors.editor!.accountId);
    const poll = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/poll`, headers: headers('editor'), payload: { connectionId: connected.connectionId, revision: connected.revision, epoch: connected.epoch, waitMs: 0 } });
    expect(poll.statusCode).toBe(404); expect(poll.json()).not.toHaveProperty('content');
    expect((await requestDoc('pull', new Uint8Array(), 'editor')).statusCode).toBe(404);
  });
  for (const fault of ['downgrade', 'revoked', 'system-role', 'sign-out', 'expired'] as const) it(`@05-07-02 ${fault} after admission denies commit and preserves authoritative bytes`, async () => {
    const saved = Buffer.from(bytes()); const update = edit('Rejected pending replay');
    barrier = async () => {
      if (fault === 'downgrade') database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(board.summary.id, actors.editor!.accountId);
      if (fault === 'revoked') database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(board.summary.id, actors.editor!.accountId);
      if (fault === 'system-role') database.prepare("UPDATE members SET system_role='viewer' WHERE id=?").run(actors.editor!.accountId);
      if (fault === 'sign-out') database.prepare('DELETE FROM sessions WHERE member_id=?').run(actors.editor!.accountId);
      if (fault === 'expired') clock += 86400001;
    };
    const response = await requestDoc('push', update, 'editor');
    expect(response.statusCode).toBe(fault === 'revoked' ? 404 : ['sign-out', 'expired'].includes(fault) ? 401 : 403);
    expect(bytes()).toEqual(saved);
  });
  it('@05-07-02 reauthorizes a held poll before delivering a subsequent update', async () => {
    const connected = (await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers('editor'), payload: { tabId: 'editor-held' } })).json();
    let started!: () => void; const admitted = new Promise<void>(resolve => { started = resolve; });
    let settled = false;
    const poll = app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/poll`, headers: headers('editor'), payload: { connectionId: connected.connectionId, revision: connected.revision, commentRevision: connected.commentRevision, epoch: connected.epoch, waitMs: 1000 } }).then(response => { settled = true; return response; });
    // Yield once so the live handler enters its bounded polling wait.
    setTimeout(started, 50); await admitted;
    expect(settled, 'The complete cursor must hold until the subsequent access change').toBe(false);
    database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(board.summary.id, actors.editor!.accountId);
    expect((await requestDoc('push', edit('Protected new revision'))).statusCode).toBe(200);
    const response = await poll; expect(response.statusCode).toBe(404); expect(response.json()).not.toHaveProperty('content');
  });

  for (const rollback of [false, true]) it(`@05-07-01 live role changes only after successful grant commit (rollback=${rollback})`, async () => {
    const connected = (await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/connect`, headers: headers('editor'), payload: { tabId: 'grant-boundary' } })).json();
    const poll = () => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/poll`, headers: headers('editor'), payload: { connectionId: connected.connectionId, revision: connected.revision, epoch: connected.epoch, waitMs: 0 } });
    const grants = (await app.inject({ url: `/api/boards/${board.summary.id}/grants`, headers: headers() })).json();
    const target = grants.grants.find((row: { memberId: string }) => row.memberId === actors.editor!.accountId);
    let entered!: () => void; let release!: () => void;
    const admitted = new Promise<void>(resolve => { entered = resolve; }); const held = new Promise<void>(resolve => { release = resolve; });
    barrier = async () => { entered(); await held; };
    if (rollback) database.exec("CREATE TEMP TRIGGER reject_grant BEFORE UPDATE ON boards BEGIN SELECT RAISE(ABORT,'synthetic rollback'); END");
    const mutation = app.inject({ method: 'PATCH', url: `/api/boards/${board.summary.id}/grants/${target.id}`, headers: headers(), payload: { operationId: randomUUID(), revision: target.revision, role: 'viewer' } }).then(response => response);
    await admitted;
    try { expect((await poll()).json().role).toBe('editor'); } finally { release(); }
    expect((await mutation).statusCode).toBe(rollback ? 500 : 200);
    expect((await poll()).json().role).toBe(rollback ? 'editor' : 'viewer');
  });

});
