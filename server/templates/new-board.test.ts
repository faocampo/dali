import { afterEach, beforeEach, expect, it } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import { buildApp } from '../app.js';
import { openDatabase, type AccountDatabase } from '../storage/database.js';
import { readRecoveryEpoch } from '../storage/recovery-state.js';
import { createOidcProvider, IDENTITY_COOKIE } from '../../tests/oidc-provider.js';
import type { FastifyInstance } from 'fastify';

import { createHash } from 'node:crypto';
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

async function boardIntent() {
  const saved = await create(); expect(saved.statusCode).toBe(201);
  const templateId = saved.json().templateId as string;
  const row = database.prepare('SELECT content_json FROM templates WHERE id=?').get(templateId) as { content_json: string };
  const title = 'Synthetic template board', manifest: string[] = [], epoch = readRecoveryEpoch(database);
  const sourceDigest = createHash('sha256').update(row.content_json).digest('hex');
  const digest = createHash('sha256').update(JSON.stringify([title, manifest, templateId, 1, sourceDigest, epoch])).digest('hex');
  return { operationId: randomUUID(), title, manifest, template: { templateId, templateRevision: 1, sourceDigest, digest } };
}
const reserve = (payload: object, actor = 'owner') => app.inject({ method: 'POST', url: '/api/imports', headers: headers(actor), payload });

it('@10-07 reserves a board bound to its exact reviewed private template', async () => {
  const input = await boardIntent();
  const response = await reserve(input);
  expect(response.statusCode).toBe(200);
  expect(response.json().status).toBe('staging');
  expect((await reserve(input)).json()).toEqual(response.json());
  expect((await reserve({ ...input, title: 'Changed attempted title' })).statusCode).toBe(409);
});

it('@10-07 blocks stale, deleted and foreign reviewed sources before reserving', async () => {
  const input = await boardIntent();
  expect((await reserve(input, 'editor')).statusCode).toBe(404);
  database.prepare('UPDATE templates SET revision=revision+1 WHERE id=?').run(input.template.templateId);
  expect((await reserve(input)).statusCode).toBe(409);
  database.prepare('DELETE FROM templates WHERE id=?').run(input.template.templateId);
  expect((await reserve(input)).statusCode).toBe(404);
  expect(database.prepare('SELECT count(*) AS n FROM import_staging').get()).toEqual({ n: 0 });
});

it('@10-07 retained Owner under global Viewer cannot reserve a template board', async () => {
  const input = await boardIntent();
  database.prepare("UPDATE members SET system_role='viewer' WHERE id=?").run(actors.owner!.accountId);
  expect((await reserve(input)).statusCode).toBe(403);
  expect(database.prepare('SELECT count(*) AS n FROM import_staging').get()).toEqual({ n: 0 });
});
