import { afterEach, beforeEach, expect, it } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, mkdir, readFile, rm, readdir, writeFile, symlink } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import type { FastifyInstance } from 'fastify';
import * as Y from 'yjs';
import { buildApp } from '../app.js';
import { openDatabase, type AccountDatabase } from './database.js';
import { publishBackup, backupDigest } from './backup.js';
import { restoreBackup, verifyRestore } from './restore.js';
import { runOperator } from '../operator.js';
import { readRecoveryEpoch } from './recovery-state.js';
import { createOidcProvider, IDENTITY_COOKIE } from '../../tests/oidc-provider.js';
import { syntheticCanaries } from '../../tests/access-fixtures.js';
import { imageHash } from '../boards/blobs.js';

let directory: string; let destination: string; let database: AccountDatabase; let app: FastifyInstance;
let provider: Awaited<ReturnType<typeof createOidcProvider>>; let config: Record<string, string>;
const origin = 'http://127.0.0.1:5499';
let board: { summary: { id: string }; rootDocId: string; contentDocId: string; recoveryEpoch: string };
let actors: Record<string, { cookie: string; accountId: string }>;
const headers = (actor = 'owner') => ({ cookie: actors[actor]!.cookie, 'x-dali-account': actors[actor]!.accountId, 'x-dali-request': '1', 'x-dali-recovery-epoch': board?.recoveryEpoch ?? readRecoveryEpoch(database), origin });
const png = syntheticCanaries().imageBytes; const imageKey = imageHash(png);
const options = () => ({ database, destination: { directory: destination, independentStorage: true as const }, applicationVersion: '0.1.0' });
async function signIn(target: FastifyInstance, identity: string) {
  const cookieOf = (values: string | string[] | undefined) => (Array.isArray(values) ? values.at(-1) : values)!.split(';')[0]!;
  const start = await target.inject('/auth/start');
  const authorize = await fetch(start.headers.location!, { redirect: 'manual', headers: { cookie: `${IDENTITY_COOKIE}=${identity}` } });
  const callback = new URL(authorize.headers.get('location')!);
  const response = await target.inject({ url: callback.pathname + callback.search, headers: { cookie: cookieOf(start.headers['set-cookie']) } });
  const cookie = cookieOf(response.headers['set-cookie']);
  const session = await target.inject({ url: '/api/session', headers: { cookie } });
  expect(session.statusCode).toBe(200); return { cookie, accountId: session.json().accountId as string };
}
beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'dali-backup-')); destination = join(directory, 'synthetic-independent'); await mkdir(destination, { mode: 0o700 });
  const registration = { clientId: 'synthetic-backup', clientSecret: randomBytes(32).toString('hex'), redirectUri: origin + '/auth/callback' };
  provider = await createOidcProvider({ port: 0, clients: [registration] }); database = openDatabase(join(directory, 'live.sqlite'));
  config = { DALI_ORIGIN: origin, DALI_DATABASE_PATH: database.name, DALI_SESSION_SECRET: randomBytes(32).toString('hex'), DALI_SESSION_TTL_MS: '86400000',
    DALI_OIDC_ISSUER: provider.issuer, DALI_OIDC_CLIENT_ID: registration.clientId, DALI_OIDC_CLIENT_SECRET: registration.clientSecret,
    DALI_OIDC_CALLBACK_URL: registration.redirectUri, DALI_INTERNAL_CLAIM: 'membership', DALI_INTERNAL_VALUES_JSON: '["internal"]', DALI_INTERNAL_EMAIL_DOMAINS_JSON: '["example.org"]' };
  app = await buildApp({ storagePolicy: { kind: 'fixture' }, database, config }); actors = {};
  for (const identity of ['owner', 'editor', 'viewer', 'nonMember']) actors[identity] = await signIn(app, identity);
  board = undefined as unknown as typeof board;
  const created = await app.inject({ method: 'POST', url: '/api/boards', headers: headers(), payload: { operationId: randomUUID(), title: 'Synthetic backup' } });
  expect(created.statusCode).toBe(201); board = created.json();
  for (const role of ['editor', 'viewer']) database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board.summary.id, actors[role]!.accountId, role);
  const image = await app.inject({ method: 'PUT', url: `/api/boards/${board.summary.id}/blobs/${imageKey}`, headers: { ...headers(), 'content-type': 'image/png' }, payload: png }); expect(image.statusCode).toBe(200);
  const row = database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(board.contentDocId) as { update_bytes: Buffer };
  const doc = new Y.Doc(); Y.applyUpdate(doc, row.update_bytes);
  const imageBlock = new Y.Map(); imageBlock.set('sys:id', 'synthetic-image'); imageBlock.set('sys:flavour', 'affine:image'); imageBlock.set('prop:sourceId', imageKey);
  doc.getMap('blocks').set('synthetic-image', imageBlock); doc.getMap('meta').set('synthetic-padding', 'x'.repeat(600_000));
  const pushed = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/docs/${board.contentDocId}/push`, headers: { ...headers(), 'content-type': 'application/octet-stream' }, payload: Buffer.from(Y.encodeStateAsUpdate(doc)) }); doc.destroy(); expect(pushed.statusCode).toBe(200);
});
afterEach(async () => { await app?.close(); if (database?.open) database.close(); await provider?.close(); if (directory) await rm(directory, { recursive: true, force: true }); });

async function selected(now?: () => number) {
  const session = database.prepare('SELECT id FROM sessions LIMIT 1').get() as { id: string };
  database.prepare('INSERT INTO login_transactions(state,browser_id,nonce,verifier,return_to,expires_at) VALUES(?,?,?,?,?,?)')
    .run(randomUUID(), session.id, 'synthetic-nonce', 'synthetic-verifier', '/', Date.now() + 60000);
  const publication = await publishBackup({ ...options(), now }); const backup = join(destination, publication.id);
  const target = join(directory, 'fresh'); await mkdir(target, { mode: 0o700 });
  const sourceDatabase = database.name; await app.close(); database.close();
  return { backup, destination: target, sourceDatabase, expectedManifestDigest: await backupDigest(join(backup, 'manifest.json')),
    maintenanceConfirmed: true, fencing: { method: 'writer-stopped' as const, evidence: 'Synthetic writer closed and awaited' } };
}
it('@09-01 restores a durable invitation with a fresh login and epoch', async () => {
  expect(database.prepare("SELECT name FROM sqlite_schema WHERE name='voting_sessions'").get()).toEqual({ name: 'voting_sessions' });
  const row = database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(board.contentDocId) as { update_bytes: Buffer };
  const doc = new Y.Doc(); Y.applyUpdate(doc, row.update_bytes);
  const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
  const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<unknown>;
  const shape = new Y.Map<unknown>(); shape.set('id', 'synthetic-vote'); shape.set('type', 'shape'); shape.set('shapeType', 'rect'); shape.set('xywh', '[0,0,160,120]'); shape.set('text', new Y.Text('Synthetic vote'));
  elements.set('synthetic-vote', shape);
  database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)), board.contentDocId); doc.destroy();
  const action = { action: 'start', boardId: board.summary.id, docId: board.contentDocId, epoch: board.recoveryEpoch, tabId: 'synthetic-vote', operationId: randomUUID(), expectedRevision: 0,
    cardIds: ['synthetic-vote'], participants: [{ accountId: actors.owner!.accountId, allowance: 5 }] };
  const started = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/voting/actions`, headers: headers(), payload: action });
  expect(started.statusCode).toBe(200);
  const prior = (await app.inject({ url: `/api/boards/${board.summary.id}/voting`, headers: headers() })).json();
  const input = await selected(); const report = await restoreBackup(input);
  expect(report.counts).toMatchObject({ voting_sessions: 1, voting_participants: 1, voting_receipts: 1 });
  await expect(verifyRestore(input.destination)).resolves.toMatchObject({ epoch: report.epoch });
  database = openDatabase(join(input.destination, 'database.sqlite'));
  app = await buildApp({ database, config, storagePolicy: { kind: 'fixture' } });
  expect((await app.inject({ url: '/api/session', headers: headers() })).statusCode).toBe(401);
  actors.owner = await signIn(app, 'owner');
  expect((await app.inject({ url: `/api/boards/${board.summary.id}/voting`, headers: { ...headers(), 'x-dali-recovery-epoch': report.epoch } })).json()).toEqual({ ...prior, epoch: report.epoch });
  expect((await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/voting/actions`, headers: headers(), payload: action })).statusCode).toBe(409);
});

it.each(['active','ended','canceled','excluded'] as const)('@09-07 actual restore retains %s voting state and fences old operations', async state => {
  expect(database.prepare("SELECT name FROM sqlite_schema WHERE name='voting_sessions'").get()).toEqual({ name: 'voting_sessions' });
  const row = database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(board.contentDocId) as { update_bytes: Buffer };
  const doc = new Y.Doc(); Y.applyUpdate(doc, row.update_bytes);
  const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
  const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<unknown>;
  const shape = new Y.Map<unknown>(); shape.set('id', 'synthetic-vote'); shape.set('type', 'shape'); shape.set('shapeType', 'rect'); shape.set('xywh', '[0,0,160,120]'); shape.set('text', new Y.Text('Synthetic vote'));
  elements.set('synthetic-vote', shape);
  database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)), board.contentDocId); doc.destroy();
  const action = { action: 'start', boardId: board.summary.id, docId: board.contentDocId, epoch: board.recoveryEpoch, tabId: 'synthetic-vote', operationId: randomUUID(), expectedRevision: 0,
    cardIds: ['synthetic-vote'], participants: [{ accountId: actors.owner!.accountId, allowance: 5 }] };
  const started = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/voting/actions`, headers: headers(), payload: action });
  expect(started.statusCode).toBe(200);
  const send = (payload: object) => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/voting/actions`, headers: headers(), payload });
  const identity = { boardId: board.summary.id, docId: board.contentDocId, epoch: board.recoveryEpoch, tabId: 'joined-tab', sessionId: started.json().session.id, expectedRevision: 1 };
  expect((await send({ ...identity, operationId: randomUUID(), action: 'join', privateRevision: 0 })).statusCode).toBe(200);
  expect((await send({ ...identity, operationId: randomUUID(), action: 'add', privateRevision: 1, cardId: 'synthetic-vote', generation: 1 })).statusCode).toBe(200);
  const pointInTime = await publishBackup(options());
  if (state === 'excluded') {
    const current = new Y.Doc(); Y.applyUpdate(current,(database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(board.contentDocId) as { update_bytes: Buffer }).update_bytes);
    const nativeSurface = [...current.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
    const vector = Y.encodeStateVector(current);
    ((nativeSurface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<unknown>).delete('synthetic-vote');
    const deleted = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/docs/${board.contentDocId}/push`, headers: { ...headers(), 'content-type': 'application/octet-stream' }, payload: Buffer.from(Y.encodeStateAsUpdate(current,vector)) });
    current.destroy(); expect(deleted.statusCode).toBe(200);
  }
  if (state !== 'active') expect((await send({ ...identity, operationId: randomUUID(), action: state === 'canceled' ? 'cancel' : 'end', expectedRevision: state === 'excluded' ? 2 : 1 })).statusCode).toBe(200);
  const oldCopy = openDatabase(join(destination,pointInTime.id,'database.sqlite'));
  try { expect(oldCopy.prepare('SELECT count FROM voting_ballots').all()).toEqual([{ count: 1 }]); } finally { oldCopy.close(); }
  const preservedReceipts = database.prepare('SELECT result_json FROM voting_receipts ORDER BY operation_id').all();
  const prior = (await app.inject({ url: `/api/boards/${board.summary.id}/voting`, headers: headers() })).json();
  const input = await selected(); const report = await restoreBackup(input);
  expect(report.counts).toMatchObject({ voting_sessions: 1, voting_participants: 1, voting_receipts: state === 'active' ? 3 : 4, voting_ballots: state === 'active' ? 1 : 0, voting_results: state === 'ended' ? 1 : 0 });
  await expect(verifyRestore(input.destination)).resolves.toMatchObject({ epoch: report.epoch });
  database = openDatabase(join(input.destination, 'database.sqlite'));
  app = await buildApp({ database, config, storagePolicy: { kind: 'fixture' } });
  expect((await app.inject({ url: '/api/session', headers: headers() })).statusCode).toBe(401);
  actors.owner = await signIn(app, 'owner');
  expect((await app.inject({ url: `/api/boards/${board.summary.id}/voting`, headers: { ...headers(), 'x-dali-recovery-epoch': report.epoch } })).json()).toEqual({ ...prior, epoch: report.epoch });
  expect(database.prepare('SELECT result_json FROM voting_receipts ORDER BY operation_id').all()).toEqual(preservedReceipts);
  expect((await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/voting/actions`, headers: headers(), payload: action })).statusCode).toBe(409);
});

it.each(['running', 'paused', 'expired'] as const)('@08-06 selected restore preserves %s timer state and fences old actions', async state => {
  const action = { operationId: randomUUID(), tabId: 'synthetic-timer', epoch: board.recoveryEpoch, expectedRevision: 0, action: 'start', durationMs: 300000 };
  const started = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/timer/actions`, headers: headers(), payload: action });
  expect(started.statusCode).toBe(200);
  let snapshot = started.json();
  if (state === 'paused') {
    const paused = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/timer/actions`, headers: headers(), payload: { ...action, operationId: randomUUID(), action: 'pause', expectedRevision: 1, durationMs: undefined } });
    expect(paused.statusCode).toBe(200); snapshot = paused.json();
  }
  const input = await selected();
  const report = await restoreBackup(input);
  expect(report.counts).toMatchObject({ board_timers: 1, board_timer_receipts: state === 'paused' ? 2 : 1 });
  database = openDatabase(join(input.destination, 'database.sqlite'));
  app = await buildApp({ database, config, storagePolicy: { kind: 'fixture' }, now: () => snapshot.serverNow + (state === 'expired' ? 600000 : 60000) });
  actors.owner = await signIn(app, 'owner');
  const current = await app.inject({ url: `/api/boards/${board.summary.id}/timer`, headers: headers() });
  expect(current.json()).toMatchObject({ revision: snapshot.revision, epoch: report.epoch, timer: { id: snapshot.timer.id, state, remainingMs: state === 'paused' ? snapshot.timer.remainingMs : state === 'expired' ? 0 : 240000, endsAt: snapshot.timer.endsAt } });
  const stale = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/timer/actions`, headers: headers(), payload: action });
  expect(stale.statusCode).toBe(409);
});
it('@04-12-01 selected restore preserves content and access while invalidating sessions and rotating epoch', async () => {
  const input = await selected(); const oldBytes = await readFile(input.sourceDatabase);
  await expect(restoreBackup(input)).resolves.toMatchObject({ integrity: 'verified', sessionsInvalidated: true, ingress: 'closed' });
  const report = await verifyRestore(input.destination);
  expect(report.previousEpoch).toBe(board.recoveryEpoch); expect(report.epoch).not.toBe(board.recoveryEpoch);
  expect(report.counts).toMatchObject({ boards: 1, documents: 2, images: 1, members: 4, grants: 2, receipts: 1 });
  expect(await readFile(input.sourceDatabase)).toEqual(oldBytes);
  database = openDatabase(join(input.destination, 'database.sqlite'));
  expect(database.prepare('SELECT count(*) AS n FROM sessions').get()).toEqual({ n: 0 });
  expect(database.prepare('SELECT count(*) AS n FROM login_transactions').get()).toEqual({ n: 0 });
  app = await buildApp({ database, config, storagePolicy: { kind: 'fixture' } });
  expect((await app.inject({ url: '/api/session', headers: { cookie: actors.owner!.cookie } })).statusCode).toBe(401);
  for (const identity of ['owner', 'editor', 'viewer', 'nonMember']) {
    const actor = await signIn(app, identity); const access = { cookie: actor.cookie, 'x-dali-account': actor.accountId };
    const descriptor = await app.inject({ url: `/api/boards/${board.summary.id}`, headers: access });
    expect(descriptor.statusCode).toBe(identity === 'nonMember' ? 404 : 200);
    const image = await app.inject({ url: `/api/boards/${board.summary.id}/blobs/${imageKey}`, headers: access });
    if (identity === 'nonMember') { expect(image.statusCode).toBe(404); continue; }
    expect(image.rawPayload).toEqual(png); expect(descriptor.json().summary.role).toBe(identity);
    const stale = await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/docs/${board.contentDocId}/push`, headers: { ...access, origin, 'x-dali-request': '1', 'x-dali-recovery-epoch': board.recoveryEpoch, 'content-type': 'application/octet-stream' }, payload: Buffer.from([0, 0]) });
    expect(stale.statusCode).toBe(identity === 'viewer' ? 403 : 409);
  }
});
// These rejection checks publish and fsync a real backup before validating it.
// Allow bounded disk contention while retaining all source/destination assertions.
for (const defect of ['digest', 'corrupt', 'incomplete', 'maintenance', 'fencing', 'nonempty', 'symlink', 'source'] as const) it(`@04-12-01 ${defect} refuses restore without changing source or destination`, { timeout: 15_000 }, async () => {
  const input = await selected(); const oldBytes = await readFile(input.sourceDatabase);
  if (defect === 'digest') input.expectedManifestDigest = '0'.repeat(64);
  if (defect === 'corrupt') await writeFile(join(input.backup, 'database.sqlite'), 'invalid');
  if (defect === 'incomplete') await rm(join(input.backup, 'COMPLETE'));
  if (defect === 'maintenance') input.maintenanceConfirmed = false;
  if (defect === 'fencing') input.fencing.evidence = '';
  if (defect === 'nonempty') await writeFile(join(input.destination, 'database.sqlite-wal'), 'old-wal');
  if (defect === 'symlink') { const link = join(directory, 'link'); await symlink(input.destination, link); input.destination = link; }
  if (defect === 'source') input.destination = directory;
  const before = await readdir(input.destination);
  await expect(restoreBackup(input)).rejects.toThrow();
  expect(await readdir(input.destination)).toEqual(before); expect(await readFile(input.sourceDatabase)).toEqual(oldBytes);
});
it('@04-12-01 CLI explicitly inspects selects restores and verifies with sanitized failures', async () => {
  const input = await selected(); const output: string[] = []; const log = (value: string) => output.push(value);
  expect(await runOperator(['inspect', '--backup', input.backup], log)).toBe(0);
  expect(JSON.parse(output.pop()!).manifestDigest).toBe(input.expectedManifestDigest);
  expect(await runOperator(['restore', '--backup', input.backup], log)).toBe(1);
  expect(output.pop()).toBe('{"error":"OPERATOR_VERIFICATION_FAILED","ingress":"closed"}');
  expect(await readdir(input.destination)).toEqual([]);
  expect(await runOperator(['restore', '--backup', input.backup, '--destination', input.destination, '--source-database', input.sourceDatabase,
    '--expected-manifest-digest', input.expectedManifestDigest, '--maintenance-confirmed', '--writer-fenced', 'writer-stopped', '--fence-evidence', 'Synthetic writer exited'], log)).toBe(0);
  expect(await runOperator(['verify', '--destination', input.destination], log)).toBe(0);
  expect(output.join('')).not.toContain(directory); expect(output.join('')).not.toContain('example.org');
  await writeFile(join(input.destination, 'database.sqlite-wal'), 'Unexpected old WAL');
  expect(await runOperator(['verify', '--destination', input.destination], log)).toBe(1);
});
it('@04-12-01 future-dated selected backup cannot publish an unverifiable restore', async () => {
  const input = await selected(() => Date.now() + 3_600_000);
  await expect(restoreBackup(input)).rejects.toThrow();
  expect(await readdir(input.destination)).toEqual([]);
});

for (const version of [8, 9, 10, 11, 12, 13]) it(`@07-02-02 restores version ${version} with zero comment aggregates and upgrades on startup`, async () => {
  database.exec('DROP TABLE template_stage_blobs; DROP TABLE template_stages; DROP TABLE template_receipts; DROP TABLE template_blobs; DROP TABLE templates; DELETE FROM schema_migrations WHERE version=15');
  database.exec('DROP TABLE voting_receipts; DROP TABLE voting_results; DROP TABLE voting_ballots; DROP TABLE voting_participants; DROP TABLE voting_cards; DROP TABLE voting_board_state; DROP TABLE voting_sessions; DELETE FROM schema_migrations WHERE version=14');
  if (version < 13) database.exec('DROP TABLE board_timer_receipts; DROP TABLE board_timers; DELETE FROM schema_migrations WHERE version=13');
  if (version < 12) database.exec('DROP TABLE comment_import_staging; DROP TABLE comment_receipts; DROP TABLE comment_messages; DROP TABLE comment_threads; DROP TABLE comment_revisions; DELETE FROM schema_migrations WHERE version=12');
  if (version < 11) database.exec('DROP TABLE document_action_properties; DELETE FROM schema_migrations WHERE version=11');
  if (version < 10) database.exec('DROP TABLE document_receipts; ALTER TABLE boards DROP COLUMN live_enabled; DELETE FROM schema_migrations WHERE version=10');
  if (version === 8) database.exec('ALTER TABLE recovery_state DROP COLUMN backup_point; ALTER TABLE recovery_state DROP COLUMN backup_completed; ALTER TABLE recovery_state DROP COLUMN backup_checked; DELETE FROM schema_migrations WHERE version=9');
  const documents = database.prepare('SELECT * FROM board_documents ORDER BY doc_id').all();
  const input = await selected();
  const report = await restoreBackup(input);
  expect(report.counts).toMatchObject({ comment_threads: 0, comment_messages: 0, comment_receipts: 0, comment_revisions: 0, comment_import_staging: 0 });
  expect(await verifyRestore(input.destination)).toEqual(report);
  database = openDatabase(join(input.destination, 'database.sqlite'));
  app = await buildApp({ database, config, storagePolicy: { kind: 'fixture' } });
  expect(database.prepare('SELECT max(version) AS n FROM schema_migrations').get()).toEqual({ n: 15 });
  expect(database.prepare('SELECT * FROM board_documents ORDER BY doc_id').all()).toEqual(documents);
  expect(database.prepare('SELECT count(*) AS n FROM comment_messages').get()).toEqual({ n: 0 });
  actors.owner = await signIn(app, 'owner');
  expect((await app.inject({ url: `/api/boards/${board.summary.id}/comments/synthetic-image?docId=${board.contentDocId}`, headers: headers() })).json().messages).toEqual([]);
});

it('@07-02-02 restores saved history, tombstones, hidden anchors, receipts and staging and rejects old epochs', async () => {
  const base = `/api/boards/${board.summary.id}`;
  const connection = await app.inject({ method: 'POST', url: base + '/live/connect', headers: headers(), payload: { tabId: 'synthetic-restore-tab', activate: true } });
  expect(connection.statusCode).toBe(200);
  const connectionId = connection.json().connectionId;
  const lease = await app.inject({ method: 'POST', url: base + '/live/reserve', headers: headers(), payload: { connectionId, objectIds: ['synthetic-image'] } });
  expect(lease.statusCode).toBe(200);
  const pending = { docId: board.contentDocId, operationId: randomUUID(), tabId: 'synthetic-restore-tab', connectionId, epoch: board.recoveryEpoch, action: 'send', body: 'Synthetic saved café 🧭', expectedVersion: null, reservationToken: lease.json().token };
  const sent = await app.inject({ method: 'POST', url: base + '/comments/synthetic-image/operations', headers: headers(), payload: pending });
  expect(sent.statusCode).toBe(200);
  const receipt = sent.json();
  const hidden = randomUUID();
  database.prepare('INSERT INTO comment_threads(id,board_id,doc_id,entity_id,created_at) VALUES(?,?,?,?,?)').run(hidden, board.summary.id, board.contentDocId, 'deleted-native-anchor', 1000);
  database.prepare('INSERT INTO comment_messages(id,thread_id,sequence,body,version,tombstone,origin_author_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)')
    .run(randomUUID(), hidden, 1, '', 2, 1, JSON.stringify({ name: 'Synthetic Historical Author' }), 1000, 2000);
  database.prepare('UPDATE comment_revisions SET revision=2').run();
  const operation = randomUUID(); const descriptor = { summary: { id: randomUUID(), accountId: actors.owner!.accountId }, rootDocId: randomUUID(), contentDocId: randomUUID() };
  database.prepare('INSERT INTO operations(member_id,operation_id,kind,status,board_id,result) VALUES(?,?,?,?,?,?)').run(actors.owner!.accountId, operation, 'import', 'staging', descriptor.summary.id, JSON.stringify(descriptor));
  database.prepare('INSERT INTO import_staging(member_id,operation_id,descriptor,manifest) VALUES(?,?,?,?)').run(actors.owner!.accountId, operation, JSON.stringify(descriptor), '[]');
  database.prepare('INSERT INTO comment_import_staging(member_id,operation_id,companion_json) VALUES(?,?,?)').run(actors.owner!.accountId, operation, JSON.stringify({ schemaVersion: 1, threads: [], messages: [] }));
  const tables = ['comment_threads', 'comment_messages', 'comment_receipts', 'comment_revisions', 'comment_import_staging', 'import_staging'];
  const saved = tables.map(table => database.prepare(`SELECT * FROM ${table}`).all());
  const input = await selected();
  const report = await restoreBackup(input);
  expect(report.epoch).not.toBe(pending.epoch);
  expect(report.counts).toMatchObject({ comment_threads: 2, comment_messages: 2, comment_receipts: 1, comment_import_staging: 1 });
  expect(await verifyRestore(input.destination)).toEqual(report);
  // New-version reports must retain their complete count contract.
  const reportPath = join(input.destination, 'restore-report.json');
  const incomplete = structuredClone(report); delete incomplete.counts.comment_messages;
  await writeFile(reportPath, JSON.stringify(incomplete));
  await expect(verifyRestore(input.destination)).rejects.toThrow();
  await writeFile(reportPath, JSON.stringify(report));
  database = openDatabase(join(input.destination, 'database.sqlite'));
  app = await buildApp({ database, config, storagePolicy: { kind: 'fixture' } });
  expect(tables.map(table => database.prepare(`SELECT * FROM ${table}`).all())).toEqual(saved);
  actors.owner = await signIn(app, 'owner');
  const currentHeaders = { ...headers(), 'x-dali-recovery-epoch': report.epoch };
  const history = await app.inject({ url: base + `/comments/synthetic-image?docId=${board.contentDocId}`, headers: currentHeaders });
  expect(history.statusCode).toBe(200); expect(history.json().messages).toEqual([receipt.message]);
  expect((await app.inject({ url: base + `/comments/deleted-native-anchor?docId=${board.contentDocId}`, headers: currentHeaders })).statusCode).toBe(404);
  for (const operationId of [pending.operationId, randomUUID()]) {
    const stale = await app.inject({ method: 'POST', url: base + '/comments/synthetic-image/operations', headers: currentHeaders, payload: { ...pending, operationId } });
    expect(stale.statusCode).toBe(409); expect(stale.json().code).toBe('RECOVERY_EPOCH_CHANGED');
  }
  expect(tables.map(table => database.prepare(`SELECT * FROM ${table}`).all())).toEqual(saved);
});
