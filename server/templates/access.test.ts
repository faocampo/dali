import { afterEach, beforeEach, expect, it } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import { buildApp } from '../app.js';
import { openDatabase, type AccountDatabase } from '../storage/database.js';
import { readRecoveryEpoch } from '../storage/recovery-state.js';
import { createOidcProvider, IDENTITY_COOKIE } from '../../tests/oidc-provider.js';
import type { FastifyInstance } from 'fastify';
import { templateIntentDigest, validateTemplateIntent } from './repository.js';

let database: AccountDatabase, app: FastifyInstance;
let provider: Awaited<ReturnType<typeof createOidcProvider>>;
let actors: Record<string, { cookie: string; accountId: string }>;
let board: { summary: { id: string }; revision: number; recoveryEpoch: string };
let barrier: () => Promise<void>;
const origin = 'http://127.0.0.1:5499';
const headers = (actor = 'owner') => ({ cookie: actors[actor]!.cookie, 'x-dali-account': actors[actor]!.accountId,
  'x-dali-request': '1', origin, 'x-dali-recovery-epoch': readRecoveryEpoch(database) });
const envelope = () => ({ version: 1, serializer: 'blocksuite-0.22.4', objects: [{ id: 'card', kind: 'shape', props: { xywh: '[0,0,160,80]', text: [{ insert: 'Synthetic idea', attributes: { bold: true } }] } }], assets: [] });
const intent = () => ({ operationId: randomUUID(), kind: 'create', sourceBoardId: board.summary.id, sourceRevision: board.revision,
  epoch: board.recoveryEpoch, name: 'Synthetic exercise', envelope: envelope() });
const create = (payload: object = intent(), actor = 'owner') => app.inject({ method: 'POST', url: '/api/templates', headers: headers(actor), payload });
beforeEach(async () => {
  barrier = async () => {};
  const client = { clientId: 'synthetic-templates', clientSecret: randomBytes(32).toString('hex'), redirectUri: origin + '/auth/callback' };
  provider = await createOidcProvider({ port: 0, clients: [client] }); database = openDatabase(':memory:');
  app = await buildApp({ database, storagePolicy: { kind: 'fixture' }, beforeCommit: () => barrier(), config: {
    DALI_ORIGIN: origin, DALI_DATABASE_PATH: ':memory:', DALI_SESSION_SECRET: randomBytes(32).toString('hex'), DALI_SESSION_TTL_MS: '86400000',
    DALI_OIDC_ISSUER: provider.issuer, DALI_OIDC_CLIENT_ID: client.clientId, DALI_OIDC_CLIENT_SECRET: client.clientSecret, DALI_OIDC_CALLBACK_URL: client.redirectUri,
    DALI_INTERNAL_CLAIM: 'membership', DALI_INTERNAL_VALUES_JSON: '["internal"]', DALI_INTERNAL_EMAIL_DOMAINS_JSON: '["example.org"]',
  } });
  actors = {};
  for (const identity of ['owner', 'editor', 'viewer']) {
    const cookieOf = (value: string | string[] | undefined) => (Array.isArray(value) ? value.at(-1) : value)!.split(';')[0]!;
    const start = await app.inject('/auth/start');
    const auth = await fetch(start.headers.location!, { redirect: 'manual', headers: { cookie: `${IDENTITY_COOKIE}=${identity}` } });
    const callback = new URL(auth.headers.get('location')!);
    const response = await app.inject({ url: callback.pathname + callback.search, headers: { cookie: cookieOf(start.headers['set-cookie']) } });
    const cookie = cookieOf(response.headers['set-cookie']);
    const session = await app.inject({ url: '/api/session', headers: { cookie } });
    expect(session.statusCode).toBe(200); actors[identity] = { cookie, accountId: session.json().accountId };
  }
  const created = await app.inject({ method: 'POST', url: '/api/boards', headers: headers(), payload: { operationId: randomUUID(), title: 'Synthetic source' } });
  expect(created.statusCode).toBe(201); board = created.json();
  for (const role of ['editor', 'viewer']) database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board.summary.id, actors[role]!.accountId, role);
});
afterEach(async () => { await app?.close(); if (database?.open) database.close(); await provider?.close(); });

it('@10-09 role matrix protects capture and private list detail and receipts', async () => {
  for (const actor of ['owner','editor','viewer']) {
    const body = intent(), response = await create(body, actor);
    expect(response.statusCode).toBe(actor === 'viewer' ? 403 : 201);
    if (actor === 'viewer') continue;
    const id = response.json().templateId;
    const digest = templateIntentDigest(validateTemplateIntent(body).intent);
    for (const reader of ['owner','editor','viewer']) {
      const detail = await app.inject({url:'/api/templates/'+id,headers:headers(reader)});
      expect(detail.statusCode).toBe(reader === actor ? 200 : 404);
      const list = await app.inject({url:'/api/templates',headers:headers(reader)});
      expect(list.json().some((row:{id:string}) => row.id === id)).toBe(reader === actor);
      const receipt = await app.inject({url:'/api/templates/operations/'+body.operationId+'?digest='+digest,headers:headers(reader)});
      expect(receipt.json().status).toBe(reader === actor ? 'committed' : 'unknown');
      expect(JSON.stringify(receipt.json())).not.toContain('Synthetic exercise');
    }
  }
  database.prepare("UPDATE members SET system_role='viewer' WHERE id IN (?,?)").run(actors.owner!.accountId,actors.editor!.accountId);
  expect((await create(intent(),'owner')).statusCode).toBe(201);
  expect((await create(intent(),'editor')).statusCode).toBe(403);
  const boardCreation = await app.inject({method:'POST',url:'/api/boards',headers:headers(),payload:{operationId:randomUUID(),title:'Forbidden new board'}});
  expect(boardCreation.statusCode).toBe(403);
});

for (const transition of ['downgrade','revoke','sign-out'] as const) it(`@10-09 ${transition} during awaited publication cannot commit`, async () => {
  let release!:()=>void, arrived!:()=>void;
  const entered = new Promise<void>(resolve => {arrived=resolve;});
  const gate = new Promise<void>(resolve => {release=resolve;});
  barrier = async () => {arrived();await gate;};
  const body = intent(); const submitted = create(body,'editor');
  await entered;
  if (transition === 'downgrade') database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(board.summary.id,actors.editor!.accountId);
  else if (transition === 'revoke') database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(board.summary.id,actors.editor!.accountId);
  else await app.inject({method:'POST',url:'/api/logout',headers:headers('editor'),payload:{}});
  release();
  expect([401,403,404]).toContain((await submitted).statusCode);
  expect(database.prepare('SELECT count(*) AS n FROM templates').get()).toEqual({n:0});
  expect(database.prepare('SELECT count(*) AS n FROM template_receipts WHERE operation_id=?').get(body.operationId)).toEqual({n:0});
});

it('@10-09 confirmed standalone template survives source read loss and deletion', async () => {
  const saved = await create(intent(),'editor'); expect(saved.statusCode).toBe(201);
  const id = saved.json().templateId;
  database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(board.summary.id,actors.editor!.accountId);
  expect((await app.inject({url:'/api/templates/'+id,headers:headers('editor')})).json().envelope).toEqual(envelope());
  database.prepare('DELETE FROM boards WHERE id=?').run(board.summary.id);
  expect((await app.inject({url:'/api/templates/'+id,headers:headers('editor')})).json().envelope).toEqual(envelope());
});

