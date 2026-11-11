import { afterEach, beforeEach, expect, it } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, mkdir, rm, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../app.js';
import { openDatabase, type AccountDatabase } from './database.js';
import { readRecoveryEpoch } from './recovery-state.js';
import { publishBackup, backupDigest, inspectBackupSet } from './backup.js';
import { restoreBackup, verifyRestore } from './restore.js';
import { validateBackupDatabase } from './backup-validation.js';
import { createOidcProvider, IDENTITY_COOKIE } from '../../tests/oidc-provider.js';
import { syntheticCanaries } from '../../tests/access-fixtures.js';
import { imageHash } from '../boards/blobs.js';

let directory: string, destination: string, database: AccountDatabase, app: FastifyInstance;
let config: Record<string, string>, actor: { cookie: string; accountId: string };
let provider: Awaited<ReturnType<typeof createOidcProvider>>;
let board: { summary: { id: string }; revision: number; recoveryEpoch: string };
const origin = 'http://127.0.0.1:5499';
const bytes = syntheticCanaries().imageBytes, key = imageHash(bytes);
const headers = (epoch = readRecoveryEpoch(database)) => ({ cookie: actor.cookie, 'x-dali-account': actor.accountId, 'x-dali-request': '1', origin, 'x-dali-recovery-epoch': epoch });
const options = () => ({ database, destination: { directory: destination, independentStorage: true as const }, applicationVersion: '0.1.0' });
const input = () => ({ operationId: randomUUID(), kind: 'create', sourceBoardId: board.summary.id, sourceRevision: board.revision, epoch: board.recoveryEpoch, name: 'Synthetic reusable exercise',
  envelope: { version: 1, serializer: 'blocksuite-0.22.4', objects: [{ id: 'image', kind: 'affine:image', props: { xywh: '[0,0,32,32]', sourceId: key } }], assets: [{ key, mime: 'image/png', bytes: bytes.toString('base64') }] } });
async function signIn(identity = 'owner') {
  const cookieOf = (value: string | string[] | undefined) => (Array.isArray(value) ? value.at(-1) : value)!.split(';')[0]!;
  const start = await app.inject('/auth/start');
  const auth = await fetch(start.headers.location!, { redirect: 'manual', headers: { cookie: `${IDENTITY_COOKIE}=${identity}` } });
  const callback = new URL(auth.headers.get('location')!);
  const reply = await app.inject({ url: callback.pathname + callback.search, headers: { cookie: cookieOf(start.headers['set-cookie']) } });
  const cookie = cookieOf(reply.headers['set-cookie']);
  const session = await app.inject({ url: '/api/session', headers: { cookie } }); expect(session.statusCode).toBe(200);
  return { cookie, accountId: session.json().accountId as string };
}
beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'dali-template-backup-')); destination = join(directory, 'backups'); await mkdir(destination, { mode: 0o700 });
  const client = { clientId: 'synthetic-template-backup', clientSecret: randomBytes(32).toString('hex'), redirectUri: origin + '/auth/callback' };
  provider = await createOidcProvider({ port: 0, clients: [client] }); database = openDatabase(join(directory, 'live.sqlite'));
  config = { DALI_ORIGIN: origin, DALI_DATABASE_PATH: database.name, DALI_SESSION_SECRET: randomBytes(32).toString('hex'), DALI_SESSION_TTL_MS: '86400000',
    DALI_OIDC_ISSUER: provider.issuer, DALI_OIDC_CLIENT_ID: client.clientId, DALI_OIDC_CLIENT_SECRET: client.clientSecret, DALI_OIDC_CALLBACK_URL: client.redirectUri,
    DALI_INTERNAL_CLAIM: 'membership', DALI_INTERNAL_VALUES_JSON: '["internal"]', DALI_INTERNAL_EMAIL_DOMAINS_JSON: '["example.org"]' };
  app = await buildApp({ database, config, storagePolicy: { kind: 'fixture' } }); actor = await signIn();
  const result = await app.inject({ method: 'POST', url: '/api/boards', headers: headers(), payload: { operationId: randomUUID(), title: 'Synthetic source' } });
  expect(result.statusCode).toBe(201); board = result.json();
});
afterEach(async () => { await app?.close(); if (database?.open) database.close(); await provider?.close(); if (directory) await rm(directory, { recursive: true, force: true }); });
async function create() {
  const payload = input();
  const response = await app.inject({ method: 'POST', url: '/api/templates', headers: headers(), payload });
  expect(response.statusCode).toBe(201); return { ...response.json(), payload };
}

it('@10-03 publishes a verified populated template backup', async () => {
  await create();
  const result = await publishBackup(options()).then(value => value.manifest.databaseVersion, error => String(error));
  expect(result).toBe(15);
});

it('@10-03 restores independent template bytes and fences the previous epoch', async () => {
  const created = await create();
  const published = await publishBackup(options());
  expect(published.manifest.counts.templates).toBe(1); expect(published.manifest.counts.template_blobs).toBe(1); expect(published.manifest.counts.template_receipts).toBe(1);
  const selected = join(destination, published.id), restored = join(directory, 'restored'); await mkdir(restored, { mode: 0o700 });
  const report = await restoreBackup({ backup: selected, destination: restored, sourceDatabase: database.name,
    expectedManifestDigest: await backupDigest(join(selected, 'manifest.json')), maintenanceConfirmed: true, fencing: { method: 'writer-stopped', evidence: 'Synthetic offline fixture' } });
  expect((await verifyRestore(restored)).counts).toEqual(report.counts); expect(report.epoch).not.toBe(board.recoveryEpoch);
  await app.close(); database.close(); database = openDatabase(join(restored, 'database.sqlite'));
  app = await buildApp({ database, config, storagePolicy: { kind: 'fixture' } }); actor = await signIn();
  const detail = await app.inject({ url: `/api/templates/${created.templateId}`, headers: headers() }); expect(detail.statusCode).toBe(200);
  expect((await app.inject({ url: `/api/templates/${created.templateId}/media/${encodeURIComponent(key)}`, headers: headers() })).rawPayload).toEqual(bytes);
  const stale = await app.inject({ method: 'POST', url: '/api/templates', headers: headers(board.recoveryEpoch), payload: input() }); expect(stale.statusCode).toBe(409);
  actor = await signIn('editor'); expect((await app.inject({ url: `/api/templates/${created.templateId}`, headers: headers() })).statusCode).toBe(404);
});

it('@10-03 rejects corrupt content, assets, receipts, ownership and count manifests', async () => {
  const created = await create(); const published = await publishBackup(options());
  const original = database.prepare('SELECT content_json FROM templates').get() as { content_json: string };
  const originalReceipt = database.prepare('SELECT result_json FROM template_receipts').get() as { result_json: string };
  const corruptions = [
    () => database.prepare('UPDATE templates SET content_json=?').run('{"version":2}'),
    () => database.prepare('UPDATE template_blobs SET hash=?').run('a'.repeat(43) + '='),
    () => database.prepare('UPDATE template_receipts SET result_json=?').run(JSON.stringify({ acknowledged: true, operationId: created.operationId, templateId: created.templateId, revision: 1, name: 'Private terminal content' })),
  ];
  for (const corrupt of corruptions) {
    corrupt();
    await expect(publishBackup(options())).rejects.toThrow('Backup publication failed');
    database.prepare('UPDATE templates SET content_json=?').run(original.content_json);
    database.prepare('UPDATE template_blobs SET hash=?').run(key);
    database.prepare('UPDATE template_receipts SET result_json=?').run(originalReceipt.result_json);
  }
  expect((database.prepare('SELECT content_json FROM templates').get() as { content_json: string }).content_json).toBe(original.content_json);
  database.pragma('foreign_keys=OFF'); database.prepare('UPDATE templates SET member_id=?').run('missing-member');
  await expect(publishBackup(options())).rejects.toThrow(); database.prepare('UPDATE templates SET member_id=?').run(actor.accountId); database.pragma('foreign_keys=ON');
  const manifestPath = join(destination, published.id, 'manifest.json');
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8')); manifest.counts.template_blobs = 0; await writeFile(manifestPath, JSON.stringify(manifest));
  expect((await inspectBackupSet(options().destination)).length).toBe(0);
});

it('@10-03 upgrades a populated previous schema and normalizes restored template counts', async () => {
  database.exec('DROP TABLE template_stage_blobs; DROP TABLE template_stages; DROP TABLE template_receipts; DROP TABLE template_blobs; DROP TABLE templates; DELETE FROM schema_migrations WHERE version=15');
  const old = await publishBackup(options()); expect(old.manifest.databaseVersion).toBe(14); expect(old.manifest.counts.templates).toBeUndefined();
  const selected = join(destination, old.id), restored = join(directory, 'restored-legacy'); await mkdir(restored, { mode: 0o700 });
  const report = await restoreBackup({ backup: selected, destination: restored, sourceDatabase: database.name, expectedManifestDigest: await backupDigest(join(selected, 'manifest.json')),
    maintenanceConfirmed: true, fencing: { method: 'writer-stopped', evidence: 'Synthetic legacy restore' } });
  expect(report.counts.templates).toBe(0); expect(report.counts.template_receipts).toBe(0); expect((await verifyRestore(restored)).counts.template_blobs).toBe(0);
  await app.close(); database.close(); database = openDatabase(join(restored, 'database.sqlite')); app = await buildApp({ database, config, storagePolicy: { kind: 'fixture' } }); actor = await signIn();
  const current = await app.inject({ url: `/api/boards/${board.summary.id}`, headers: headers() }); expect(current.statusCode).toBe(200); board = current.json();
  await create(); expect((await publishBackup(options())).manifest.counts.templates).toBe(1);
  expect(validateBackupDatabase(join(destination, old.id, 'database.sqlite')).databaseVersion).toBe(14);
});

it('@10-03 verifies incomplete stages and rejects changed manifests and staged pixels', async () => {
  const payload = input();
  const intent = { ...payload, envelope: { ...payload.envelope, assets: [{ key, mime: 'image/png', size: bytes.length }] } };
  const begin = await app.inject({ method: 'POST', url: '/api/templates/stages', headers: headers(), payload: intent }); expect(begin.statusCode).toBe(201);
  const partial = await publishBackup(options()); expect(partial.manifest.counts.template_stages).toBe(1); expect(partial.manifest.counts.template_stage_blobs).toBe(0);
  const uploaded = await app.inject({ method: 'PUT', url: `/api/templates/stages/${intent.operationId}/media/${encodeURIComponent(key)}`, headers: { ...headers(), 'content-type': 'image/png' }, payload: bytes }); expect(uploaded.statusCode).toBe(200);
  expect((await publishBackup(options())).manifest.counts.template_stage_blobs).toBe(1);
  database.prepare('UPDATE template_stage_blobs SET bytes=?').run(Buffer.from([1,2,3])); await expect(publishBackup(options())).rejects.toThrow();
  database.prepare('UPDATE template_stage_blobs SET bytes=?').run(bytes);
  database.prepare('UPDATE template_stages SET intent_json=?').run(JSON.stringify({ ...intent, name: 'Changed stage' })); await expect(publishBackup(options())).rejects.toThrow();
});
