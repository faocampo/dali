import { readRecoveryEpoch } from '../storage/recovery-state.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../app.js';
import { openDatabase, type AccountDatabase } from '../storage/database.js';
import { createOidcProvider, IDENTITY_COOKIE } from '../../tests/oidc-provider.js';
import * as Y from 'yjs';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { publishBackup, backupDigest } from '../storage/backup.js';
import { restoreBackup } from '../storage/restore.js';
import { validateBackupDatabase } from '../storage/backup-validation.js';

describe('@07-09 comment recovery transactions', () => {
  let provider: Awaited<ReturnType<typeof createOidcProvider>>;
  let app: FastifyInstance; let database: AccountDatabase;
  let barrier: () => Promise<void> = async () => {};
  const origin = 'http://127.0.0.1:5499';
  const actors: Record<string, { cookie: string; accountId: string }> = {};
  const cookieOf = (response: { headers: Record<string, unknown> }) => {
    const values = response.headers['set-cookie'];
    return (Array.isArray(values) ? values.at(-1) : values)?.split(';')[0] as string;
  };
  beforeEach(async () => {
    const registration = { clientId: 'synthetic-library', clientSecret: randomBytes(32).toString('hex'), redirectUri: origin + '/auth/callback' };
    provider = await createOidcProvider({ clients: [registration] }); database = openDatabase(':memory:');
    barrier = async () => {};
    app = await buildApp({ storagePolicy: { kind: 'fixture' }, database, beforeCommit: () => barrier(), config: { DALI_ORIGIN: origin, DALI_DATABASE_PATH: ':memory:',
      DALI_SESSION_SECRET: randomBytes(32).toString('hex'), DALI_SESSION_TTL_MS: '86400000',
      DALI_OIDC_ISSUER: provider.issuer, DALI_OIDC_CLIENT_ID: registration.clientId, DALI_OIDC_CLIENT_SECRET: registration.clientSecret,
      DALI_OIDC_CALLBACK_URL: registration.redirectUri, DALI_INTERNAL_CLAIM: 'membership',
      DALI_INTERNAL_VALUES_JSON: '["internal"]', DALI_INTERNAL_EMAIL_DOMAINS_JSON: '["example.org"]' } });
    for (const identity of ['owner', 'editor', 'viewer', 'nonMember']) {
      const start = await app.inject('/auth/start');
      const authorize = await fetch(start.headers.location!, { redirect: 'manual', headers: { cookie: `${IDENTITY_COOKIE}=${identity}` } });
      const callback = new URL(authorize.headers.get('location')!);
      const response = await app.inject({ url: callback.pathname + callback.search, headers: { cookie: cookieOf(start) } });
      const cookie = cookieOf(response); const session = await app.inject({ url: '/api/session', headers: { cookie } });
      expect(session.statusCode).toBe(200); actors[identity] = { cookie, accountId: session.json().accountId };
    }
  });
  afterEach(async () => { await app?.close(); database?.close(); await provider?.close(); });
  const headers = (identity = 'owner') => ({ "x-dali-recovery-epoch": readRecoveryEpoch(database), cookie: actors[identity]!.cookie, 'x-dali-account': actors[identity]!.accountId, 'x-dali-request': '1', origin });

  const document = (destination: { contentDocId: string }, prefix = 'new') => {
    const root = new Y.Doc(); const content = new Y.Doc();
    root.getMap('spaces').set(destination.contentDocId, new Y.Doc({ guid: destination.contentDocId }));
    root.getMap('meta').set('pages', Y.Array.from([{ id: destination.contentDocId, title: 'Synthetic recovery', createDate: 1, tags: [] }]));
    const elements = new Y.Map<unknown>([[`${prefix}-shape`, new Y.Map<unknown>([['type', 'shape'], ['xywh', '[0,0,100,100]']])]]);
    content.getMap('blocks').set(`${prefix}-page`, new Y.Map([['sys:id', `${prefix}-page`], ['sys:flavour', 'affine:page']]));
    content.getMap('blocks').set(`${prefix}-surface`, new Y.Map<unknown>([['sys:id', `${prefix}-surface`], ['sys:flavour', 'affine:surface'], ['prop:elements', new Y.Map<unknown>([['type', '$blocksuite:internal:native$'], ['value', elements]])]]));
    content.getMap('blocks').set(`${prefix}-frame`, new Y.Map<unknown>([['sys:flavour', 'affine:frame'], ['sys:id', `${prefix}-frame`], ['prop:xywh', '[0,0,100,100]']]));
    const payload = { root: Buffer.from(Y.encodeStateAsUpdate(root)).toString('base64'), content: Buffer.from(Y.encodeStateAsUpdate(content)).toString('base64'), manifest: [] as string[] }; root.destroy(); content.destroy(); return payload;
  };
  const companion = () => ({ schemaVersion: 1, source: { accountId: actors.owner!.accountId, boardId: 'external-board', docId: 'external-doc' }, capturedRevision: 7, coverage: 'partial',
    anchorMap: { shape: 'new-shape', frame: 'new-frame', removed: 'new-hidden' }, privateDrafts: [], privateSubmissions: [],
    threads: ['shape', 'frame', 'removed'].map((kind, index) => ({ id: `old-thread-${kind}`, entityId: `new-${kind === 'removed' ? 'hidden' : kind}`, anchorState: kind === 'removed' ? 'hidden' : 'live', version: 3, resolved: index === 1, messages: [{ id: `old-message-${kind}`, threadId: `old-thread-${kind}`, sequence: 1, version: 2, body: `Exact 日本語 ${kind}\n🧭`, author: { name: 'Historical writer', email: 'synthetic@example.org' }, trustedAuthorId: actors.owner!.accountId, deleted: false, createdAt: 1, editedAt: 2 }] })) });
  const bind = (payload: object) => ({ ...payload, commentDigest: createHash('sha256').update(JSON.stringify(payload)).digest('hex') });
  const reserve = async () => { const operationId = randomUUID(); const response = await app.inject({ method: 'POST', url: '/api/imports', headers: headers(), payload: { operationId, title: 'Synthetic recovery', manifest: [] } }); expect(response.statusCode).toBe(200); return { operationId, destination: response.json().result }; };
  const upload = (operationId: string, payload: object) => app.inject({ method: 'PUT', url: `/api/imports/${operationId}/document`, headers: headers(), payload });
  const commit = (operationId: string) => app.inject({ method: 'POST', url: `/api/imports/${operationId}/commit`, headers: headers(), payload: {} });

  it('@07-09-01 commits acknowledged comments atomically and never trusts forged archive identity', async () => {
    const { operationId, destination } = await reserve(); const commentEnvelope = companion();
    const payload = bind({ ...document(destination), commentEnvelope, anchorMap: commentEnvelope.anchorMap });
    expect((await upload(operationId, payload)).statusCode).toBe(200);
    expect(database.prepare('SELECT count(*) AS n FROM comment_import_staging').get()).toEqual({ n: 1 });
    expect(database.prepare('SELECT count(*) AS n FROM boards').get()).toEqual({ n: 0 });
    const first = await commit(operationId); expect(first.statusCode).toBe(200); expect((await commit(operationId)).json()).toEqual(first.json());
    expect(database.prepare('SELECT count(*) AS n FROM boards').get()).toEqual({ n: 1 });
    const rows = database.prepare('SELECT entity_id,resolved,version FROM comment_threads ORDER BY entity_id').all(); expect(rows).toHaveLength(3);
    expect(rows).toContainEqual({ entity_id: 'new-frame', resolved: 1, version: 3 });
    const messages = database.prepare('SELECT id,body,origin_author_json,trusted_author_id,version,updated_at FROM comment_messages').all() as { id: string; body: string; origin_author_json: string; trusted_author_id: string | null; version: number; updated_at: number }[];
    expect(messages).toHaveLength(3); for (const row of messages) { expect(row.id).not.toMatch(/^old-/); expect(row.trusted_author_id).toBeNull(); expect(JSON.parse(row.origin_author_json).name).toBe('Historical writer'); expect(row.version).toBe(2); expect(row.updated_at).toBe(2); }
    expect(messages.map(row => row.body).sort()).toEqual(commentEnvelope.threads.map(row => row.messages[0]!.body).sort());
    expect(database.prepare('SELECT count(*) AS n FROM comment_import_staging').get()).toEqual({ n: 0 });
  });
  it('@07-09-01 rejects malformed maps private sections oversized bodies and digest replacement without changing staged bytes', async () => {
    const { operationId, destination } = await reserve(); const envelope = companion(); const native = document(destination);
    for (const modify of [
      (value: ReturnType<typeof companion>) => { value.threads[0]!.entityId = 'missing'; },
      (value: ReturnType<typeof companion>) => { value.threads.push(structuredClone(value.threads[0]!)); },
      (value: ReturnType<typeof companion>) => { value.threads[0]!.messages[0]!.body = '🧭'.repeat(4097); },
      (value: ReturnType<typeof companion>) => { value.anchorMap.frame = 'new-shape'; },
      (value: ReturnType<typeof companion>) => { value.threads[0]!.messages[0]!.author.name = 7 as unknown as string; },
      (value: ReturnType<typeof companion>) => { (value.privateDrafts as unknown[]).push({ text: 'Private text' }); },
    ]) { const commentEnvelope = structuredClone(envelope); modify(commentEnvelope); expect((await upload(operationId, bind({ ...native, commentEnvelope, anchorMap: commentEnvelope.anchorMap }))).statusCode).toBe(400); }
    expect(database.prepare('SELECT count(*) AS n FROM comment_import_staging').get()).toEqual({ n: 0 });
    const payload = bind({ ...native, commentEnvelope: envelope, anchorMap: envelope.anchorMap }); expect((await upload(operationId, { ...payload, commentDigest: 'a'.repeat(64) })).statusCode).toBe(400);
    expect((await upload(operationId, payload)).statusCode).toBe(200); const before = database.prepare('SELECT * FROM import_staging').all();
    const changed = structuredClone(envelope); changed.threads[0]!.messages[0]!.body = 'Replacement'; expect((await upload(operationId, bind({ ...native, commentEnvelope: changed, anchorMap: changed.anchorMap }))).statusCode).toBe(409);
    expect((await upload(operationId, native)).statusCode).toBe(409); expect(database.prepare('SELECT * FROM import_staging').all()).toEqual(before);
  });
  it('@07-09-01 transaction rollback retains the complete stage and duplicate source identifiers get independent destination history', async () => {
    const first = await reserve(); const envelope = companion(); expect((await upload(first.operationId, bind({ ...document(first.destination), commentEnvelope: envelope, anchorMap: envelope.anchorMap }))).statusCode).toBe(200);
    database.exec("CREATE TRIGGER synthetic_comment_abort BEFORE INSERT ON comment_messages BEGIN SELECT RAISE(ABORT, 'synthetic failure'); END;");
    expect((await commit(first.operationId)).statusCode).toBe(500); expect(database.prepare('SELECT count(*) AS n FROM boards').get()).toEqual({ n: 0 }); expect(database.prepare('SELECT count(*) AS n FROM comment_threads').get()).toEqual({ n: 0 }); expect(database.prepare('SELECT count(*) AS n FROM comment_import_staging').get()).toEqual({ n: 1 });
    database.exec('DROP TRIGGER synthetic_comment_abort'); expect((await commit(first.operationId)).statusCode).toBe(200);
    const second = await reserve(); envelope.source.boardId = 'second-origin'; expect((await upload(second.operationId, bind({ ...document(second.destination), commentEnvelope: envelope, anchorMap: envelope.anchorMap }))).statusCode).toBe(200); expect((await commit(second.operationId)).statusCode).toBe(200);
    expect(database.prepare('SELECT count(*) AS n FROM comment_messages').get()).toEqual({ n: 6 }); expect(database.prepare('SELECT count(DISTINCT id) AS n FROM comment_messages').get()).toEqual({ n: 6 });
    const legacy = await reserve(); expect((await upload(legacy.operationId, document(legacy.destination))).statusCode).toBe(200); expect((await commit(legacy.operationId)).statusCode).toBe(200); expect(database.prepare('SELECT count(*) AS n FROM comment_threads WHERE board_id=?').get(legacy.destination.summary.id)).toEqual({ n: 0 });
  });
  it('@07-09-02 fork admission rejects a companion claiming a different source board', async () => {
    const created = await app.inject({ method: 'POST', url: '/api/boards', headers: headers(), payload: { operationId: randomUUID(), title: 'Synthetic fork source' } }); expect(created.statusCode).toBe(201); const source = created.json();
    const operationId = randomUUID(); const reserved = await app.inject({ method: 'POST', url: `/api/boards/${source.summary.id}/recovery-forks`, headers: headers(), payload: { operationId, title: 'Synthetic fork', snapshotDigest: 'a'.repeat(64), manifest: [] } }); expect(reserved.statusCode).toBe(200);
    const envelope = companion(); expect((await upload(operationId, bind({ ...document(reserved.json().result), commentEnvelope: envelope, anchorMap: envelope.anchorMap }))).statusCode).toBe(400);
    expect(database.prepare('SELECT count(*) AS n FROM comment_import_staging').get()).toEqual({ n: 0 });
  });
  it('@07-09-02 backup and restore preserve unfinished validated comment stage and populated partial historical authors', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'dali-comment-recovery-'));
    try {
      const backupDir = join(directory, 'backups'); const target = join(directory, 'restored'); await mkdir(backupDir, { mode: 0o700 }); await mkdir(target, { mode: 0o700 });
      const { operationId, destination } = await reserve(); const envelope = companion(); envelope.threads[0]!.messages[0]!.author = null as unknown as typeof envelope.threads[0]['messages'][0]['author']; envelope.threads[0]!.messages[0]!.sequence = 7;
      expect((await upload(operationId, bind({ ...document(destination), commentEnvelope: envelope, anchorMap: envelope.anchorMap }))).statusCode).toBe(200);
      const populated = await reserve(); expect((await upload(populated.operationId, bind({ ...document(populated.destination), commentEnvelope: envelope, anchorMap: envelope.anchorMap }))).statusCode).toBe(200); expect((await commit(populated.operationId)).statusCode).toBe(200);
      const sourceDatabase = join(directory, 'source.sqlite'); await database.backup(sourceDatabase);
      const publication = await publishBackup({ database, destination: { directory: backupDir, independentStorage: true }, applicationVersion: '0.1.0' }); const backup = join(backupDir, publication.id);
      const before = ['comment_threads', 'comment_messages', 'comment_import_staging'].map(table => database.prepare(`SELECT * FROM ${table}`).all());
      const report = await restoreBackup({ backup, destination: target, sourceDatabase, expectedManifestDigest: await backupDigest(join(backup, 'manifest.json')), maintenanceConfirmed: true, fencing: { method: 'storage-fenced', evidence: 'Synthetic closed source snapshot is isolated from the active fixture' } });
      expect(report.counts).toMatchObject({ comment_threads: 3, comment_messages: 3, comment_import_staging: 1 });
      const restored = openDatabase(join(target, 'database.sqlite')); try { expect(['comment_threads', 'comment_messages', 'comment_import_staging'].map(table => restored.prepare(`SELECT * FROM ${table}`).all())).toEqual(before); } finally { restored.close(); }
      expect(validateBackupDatabase(join(backup, 'database.sqlite')).counts.comment_messages).toBe(3);
      const proof = database.prepare("SELECT result FROM operations WHERE operation_id=?").get(populated.operationId) as { result: string };
      const malformed = JSON.parse(proof.result); malformed.commentRecovery.coverage = 'complete'; database.prepare('UPDATE operations SET result=? WHERE operation_id=?').run(JSON.stringify(malformed), populated.operationId);
      const invalid = join(directory, 'invalid.sqlite'); await database.backup(invalid); expect(() => validateBackupDatabase(invalid)).toThrow();
      database.prepare('UPDATE operations SET result=? WHERE operation_id=?').run(proof.result, populated.operationId);
      const stage = database.prepare('SELECT companion_json FROM comment_import_staging WHERE operation_id=?').get(operationId) as { companion_json: string }; const corrupted = JSON.parse(stage.companion_json); corrupted.digest = '0'.repeat(64); database.prepare('UPDATE comment_import_staging SET companion_json=? WHERE operation_id=?').run(JSON.stringify(corrupted), operationId);
      const invalidStage = join(directory, 'invalid-stage.sqlite'); await database.backup(invalidStage); expect(() => validateBackupDatabase(invalidStage)).toThrow();
    } finally { await rm(directory, { recursive: true, force: true }); }
  });
  it('@07-09-02 reauthorizes source and retains only independently verified original writers', async () => {
    const source = await reserve(); const original = companion(); expect((await upload(source.operationId, bind({ ...document(source.destination), commentEnvelope: original, anchorMap: original.anchorMap }))).statusCode).toBe(200); expect((await commit(source.operationId)).statusCode).toBe(200);
    database.prepare('UPDATE comment_messages SET trusted_author_id=?').run(actors.editor!.accountId);
    const thread = database.prepare("SELECT id FROM comment_threads WHERE entity_id='new-shape'").get() as { id: string }; const message = database.prepare('SELECT id FROM comment_messages WHERE thread_id=?').get(thread.id) as { id: string };
    const envelope = companion(); envelope.source = { accountId: actors.owner!.accountId, boardId: source.destination.summary.id, docId: source.destination.contentDocId }; envelope.threads = [envelope.threads[0]!]; Object.assign(envelope.threads[0]!, { id: thread.id, entityId: 'fork-shape' }); Object.assign(envelope.threads[0]!.messages[0]!, { id: message.id, threadId: thread.id, trustedAuthorId: actors.editor!.accountId }); envelope.anchorMap = { 'new-shape': 'fork-shape' } as unknown as typeof envelope.anchorMap;
    const operationId = randomUUID(); const intent = { operationId, title: 'Verified fork', snapshotDigest: 'b'.repeat(64), manifest: [] }; const reserveFork = () => app.inject({ method: 'POST', url: `/api/boards/${source.destination.summary.id}/recovery-forks`, headers: headers(), payload: intent });
    const reserved = await reserveFork(); expect(reserved.statusCode).toBe(200); const destination = reserved.json().result; expect((await reserveFork()).json().result.summary.id).toBe(destination.summary.id);
    expect((await upload(operationId, bind({ ...document(destination, 'fork'), commentEnvelope: envelope, anchorMap: envelope.anchorMap }))).statusCode).toBe(200);
    const expiry = database.prepare('SELECT expires_at FROM sessions WHERE member_id=?').get(actors.owner!.accountId) as { expires_at: number };
    barrier = async () => { database.prepare('UPDATE sessions SET expires_at=0 WHERE member_id=?').run(actors.owner!.accountId); }; expect((await commit(operationId)).statusCode).toBe(401); barrier = async () => {}; database.prepare('UPDATE sessions SET expires_at=? WHERE member_id=?').run(expiry.expires_at, actors.owner!.accountId);
    expect((await commit(operationId)).statusCode).toBe(200);
    const copied = database.prepare('SELECT m.trusted_author_id,m.origin_author_json FROM comment_messages m JOIN comment_threads t ON m.thread_id=t.id WHERE t.board_id=?').get(destination.summary.id) as { trusted_author_id: string; origin_author_json: string };
    expect(copied.trusted_author_id).toBe(actors.editor!.accountId); expect(copied.trusted_author_id).not.toBe(actors.owner!.accountId); expect(JSON.parse(copied.origin_author_json)).toEqual(original.threads[0]!.messages[0]!.author);
  });
});
