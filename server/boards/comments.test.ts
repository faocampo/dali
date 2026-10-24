import { afterEach, beforeEach, expect, it } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import type { FastifyInstance } from 'fastify';
import * as Y from 'yjs';
import { buildApp } from '../app.js';
import { openDatabase, type AccountDatabase } from '../storage/database.js';
import { publishBackup } from '../storage/backup.js';
import { readRecoveryEpoch } from '../storage/recovery-state.js';
import { createOidcProvider, IDENTITY_COOKIE } from '../../tests/oidc-provider.js';
import { syntheticCanaries } from '../../tests/access-fixtures.js';
import { imageHash } from './blobs.js';
import { validateCommentAnchor } from './comments.js';
import { nativeReservationTargets } from './change-footprint.js';
import { CollaborationBroker } from './reservations.js';

let directory: string; let destination: string; let database: AccountDatabase; let app: FastifyInstance;
let provider: Awaited<ReturnType<typeof createOidcProvider>>; let config: Record<string, string>;
const origin = 'http://127.0.0.1:5499';
let board: { summary: { id: string }; rootDocId: string; contentDocId: string; recoveryEpoch: string };
let barrier: () => Promise<void> = async () => {};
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
  barrier = async () => {};
  directory = await mkdtemp(join(tmpdir(), 'dali-backup-')); destination = join(directory, 'synthetic-independent'); await mkdir(destination, { mode: 0o700 });
  const registration = { clientId: 'synthetic-backup', clientSecret: randomBytes(32).toString('hex'), redirectUri: origin + '/auth/callback' };
  provider = await createOidcProvider({ port: 0, clients: [registration] }); database = openDatabase(join(directory, 'live.sqlite'));
  config = { DALI_ORIGIN: origin, DALI_DATABASE_PATH: database.name, DALI_SESSION_SECRET: randomBytes(32).toString('hex'), DALI_SESSION_TTL_MS: '86400000',
    DALI_OIDC_ISSUER: provider.issuer, DALI_OIDC_CLIENT_ID: registration.clientId, DALI_OIDC_CLIENT_SECRET: registration.clientSecret,
    DALI_OIDC_CALLBACK_URL: registration.redirectUri, DALI_INTERNAL_CLAIM: 'membership', DALI_INTERNAL_VALUES_JSON: '["internal"]', DALI_INTERNAL_EMAIL_DOMAINS_JSON: '["example.org"]' };
  app = await buildApp({ storagePolicy: { kind: 'fixture' }, database, config, beforeCommit: () => barrier() }); actors = {};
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

async function intent(action = 'send', actor = 'owner') {
  const base = `/api/boards/${board.summary.id}`;
  const connected = await app.inject({ method: 'POST', url: base + '/live/connect', headers: headers(actor), payload: { tabId: 'synthetic-tab-' + actor, activate: true } });
  expect(connected.statusCode).toBe(200); const connectionId = connected.json().connectionId;
  const reserved = await app.inject({ method: 'POST', url: base + '/live/reserve', headers: headers(actor), payload: { connectionId, objectIds: ['synthetic-image'] } });
  expect(reserved.statusCode).toBe(200);
  const semantic = { boardId: board.summary.id, entityId: 'synthetic-image', docId: board.contentDocId, operationId: randomUUID(), tabId: 'synthetic-tab-' + actor, epoch: board.recoveryEpoch, action, body: 'Synthetic exact intent', expectedVersion: null };
  return { ...semantic, connectionId, reservationToken: reserved.json().token };
}

const send = (value: object, actor = 'owner', entity = 'synthetic-image') => app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/comments/${entity}/operations`, headers: headers(actor), payload: value });
const history = () => app.inject({ url: `/api/boards/${board.summary.id}/comments/synthetic-image?docId=${board.contentDocId}`, headers: headers() });
it('@07-06-01 selectable linked blocks admit comments independently of native mutation admission', async () => {
 const row = database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(board.contentDocId) as { update_bytes: Buffer };
 const doc = new Y.Doc(); Y.applyUpdate(doc, row.update_bytes);
 doc.getMap('blocks').set('linked', new Y.Map<unknown>([['sys:id', 'linked'], ['sys:flavour', 'affine:embed-linked-doc'], ['prop:xywh', '[0,0,200,100]']]));
 database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)), board.contentDocId); doc.destroy();
 const response = await app.inject({ url: `/api/boards/${board.summary.id}/comments/linked?docId=${board.contentDocId}`, headers: headers() });
 expect(response.statusCode).toBe(200); expect(response.json().messages).toEqual([]);
});
it('@07-06-01 native kind matrix rejects infrastructure and preserves parent-child reservation arrival order', () => {
 const doc = new Y.Doc(); const blocks = doc.getMap<Y.Map<unknown>>('blocks'); const elements = new Y.Map<Y.Map<unknown>>();
 blocks.set('surface', new Y.Map<unknown>([['sys:flavour', 'affine:surface'], ['prop:elements', new Y.Map<unknown>([['type', '$blocksuite:internal:native$'], ['value', elements]])]]));
 for (const type of ['shape', 'text', 'brush', 'connector', 'group']) elements.set(type, new Y.Map<unknown>([['type', type], ['xywh', '[0,0,120,80]']]));
 for (const flavour of ['affine:note', 'affine:frame', 'affine:image', 'affine:edgeless-text', 'affine:embed-linked-doc', 'affine:embed-synced-doc', 'affine:paragraph', 'djai:image-visual-edit']) blocks.set(flavour, new Y.Map<unknown>([['sys:id', flavour], ['sys:flavour', flavour], ['prop:xywh', '[0,0,120,80]'], ...(flavour === 'djai:image-visual-edit' ? [['prop:imageId', 'affine:image'] as [string, unknown]] : [])]));
 elements.get('group')!.set('children', { shape: true });
 for (const entity of ['shape', 'text', 'brush', 'connector', 'group', 'affine:note', 'affine:frame', 'affine:image', 'affine:edgeless-text', 'affine:embed-linked-doc', 'affine:embed-synced-doc']) expect(validateCommentAnchor(doc, entity)).toContain(entity);
 for (const entity of ['surface', 'forged', 'affine:paragraph', 'djai:image-visual-edit']) expect(validateCommentAnchor(doc, entity)).toBeNull();
 expect(nativeReservationTargets(doc, ['affine:embed-linked-doc'])).toBeNull();
 for (const first of ['shape', 'group']) {
  const broker = new CollaborationBroker(() => 0); const a = broker.connect('board', 'a', 'a'); const b = broker.connect('board', 'b', 'b');
  const token = broker.acquire(a, validateCommentAnchor(doc, first)!)!;
  expect(broker.acquire(b, validateCommentAnchor(doc, first === 'shape' ? 'group' : 'shape')!)).toBeNull(); broker.release(a, token);
  expect(broker.acquire(b, validateCommentAnchor(doc, 'group')!)).toBeTruthy();
 }
 const shape = elements.get('shape')!; elements.get('group')!.set('children', {}); elements.delete('shape'); expect(validateCommentAnchor(doc, 'shape')).toBeNull();
 const restored = new Y.Map<unknown>(); for (const [key, value] of shape.entries()) restored.set(key, value); // Deleted Y.Map contents may be collected; restore the native identity explicitly.
 restored.set('type', 'shape'); restored.set('xywh', '[0,0,120,80]'); elements.set('shape', restored); expect(validateCommentAnchor(doc, 'shape')).toEqual(['shape']); doc.destroy();
});
it('@07-06-01 retained history hides on removal returns on undo and bounded marker pages reauthorize', async () => {
 const operation = await intent(); expect((await send(operation)).statusCode).toBe(200); await release(operation);
 const saved = (await history()).json();
 const row = database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(board.contentDocId) as { update_bytes: Buffer };
 const doc = new Y.Doc(); Y.applyUpdate(doc, row.update_bytes); doc.getMap('blocks').delete('synthetic-image');
 database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)), board.contentDocId);
 expect((await history()).statusCode).toBe(404); database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(row.update_bytes, board.contentDocId); doc.destroy();
 expect((await history()).json().messages).toEqual(saved.messages);
 for (let index = 0; index < 105; index++) database.prepare('INSERT INTO comment_threads(id,board_id,doc_id,entity_id,created_at) VALUES(?,?,?,?,?)').run(`synthetic-${index.toString().padStart(3, '0')}`, board.summary.id, board.contentDocId, `entity-${index}`, 1000);
 const first = await app.inject({ url: `/api/boards/${board.summary.id}/comments`, headers: headers('viewer') }); expect(first.statusCode).toBe(200); expect(first.json().threads).toHaveLength(100);
 const second = await app.inject({ url: `/api/boards/${board.summary.id}/comments?cursor=${first.json().nextCursor}`, headers: headers('viewer') }); expect(second.json().threads).toHaveLength(6);
 database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(board.summary.id, actors.viewer!.accountId);
 expect((await app.inject({ url: `/api/boards/${board.summary.id}/comments?cursor=${first.json().nextCursor}`, headers: headers('viewer') })).statusCode).toBe(404);
});
async function release(value: { connectionId: string; reservationToken: string }, actor = 'owner') {
  await app.inject({ method: 'POST', url: `/api/boards/${board.summary.id}/live/release`, headers: headers(actor), payload: { connectionId: value.connectionId, token: value.reservationToken } });
}
it('@07-04-01 author edits and deletes with stable identity order and reusable all-deleted thread', async () => {
 const value = await intent(); const first = (await send(value)).json();
 const second = (await send({ ...value, operationId: randomUUID(), body: 'Second reply' })).json();
 const edited = await send({ ...value, operationId: randomUUID(), action: 'edit', messageId: first.message.id, expectedVersion: 1, body: 'Edited exact text\n🧭' });
 expect(edited.statusCode).toBe(200); expect(edited.json().message).toMatchObject({ id: first.message.id, sequence: 1, version: 2, body: 'Edited exact text\n🧭' });
 const deleted = await send({ ...value, operationId: randomUUID(), action: 'delete', messageId: first.message.id, expectedVersion: 2, body: '' });
 expect(deleted.statusCode).toBe(200); expect(deleted.json().message).toMatchObject({ id: first.message.id, sequence: 1, version: 3, deleted: true, body: '' });
 expect((await history()).json().messages[1].body).toBe('Second reply');
 expect((await send({ ...value, operationId: randomUUID(), action: 'delete', messageId: second.message.id, expectedVersion: 1, body: '' })).statusCode).toBe(200);
 const third = (await send({ ...value, operationId: randomUUID(), body: 'Reusable thread' })).json();
 expect(third.threadId).toBe(first.threadId); expect(third.message.sequence).toBe(3);
 expect((await publishBackup(options())).manifest.counts.comment_messages).toBe(3);
});
for (const actor of ['owner', 'editor']) it(`@07-04-01 ${actor} foreign authorship grants only Owner moderation`, async () => {
 const firstValue = await intent('send', actor === 'owner' ? 'editor' : 'owner'); const first = (await send(firstValue, actor === 'owner' ? 'editor' : 'owner')).json(); await release(firstValue, actor === 'owner' ? 'editor' : 'owner');
 const value = await intent('edit', actor);
 const edit = await send({ ...value, messageId: first.message.id, expectedVersion: 1 }, actor);
 expect(edit.json()).toMatchObject({ rejected: true, code: 'COMMENT_AUTHOR_REQUIRED' });
 const deletion = await send({ ...value, operationId: randomUUID(), action: 'delete', body: '', messageId: first.message.id, expectedVersion: 1 }, actor);
 expect(deletion.json()).toMatchObject(actor === 'owner' ? { acknowledged: true } : { rejected: true, code: 'COMMENT_AUTHOR_REQUIRED' });
});
it('@07-04-01 historical author text never establishes edit permission', async () => {
 const value = await intent(); const first = (await send(value)).json();
 database.prepare('UPDATE comment_messages SET trusted_author_id=NULL WHERE id=?').run(first.message.id);
 expect((await send({ ...value, operationId: randomUUID(), action: 'edit', messageId: first.message.id, expectedVersion: 1 })).json()).toMatchObject({ rejected: true, code: 'COMMENT_AUTHOR_REQUIRED' });
});
it('@07-04-01 version conflict is durable and does not replace acknowledged body', async () => {
 const value = await intent(); const first = (await send(value)).json();
 const update = { ...value, operationId: randomUUID(), action: 'edit', messageId: first.message.id, expectedVersion: 1, body: 'Winner' };
 expect((await send(update)).statusCode).toBe(200);
 const losing = { ...update, operationId: randomUUID(), body: 'Losing text' }; const rejected = (await send(losing)).json();
 expect(rejected).toMatchObject({ rejected: true, code: 'COMMENT_VERSION_CONFLICT' }); expect((await send(losing)).json()).toEqual(rejected);
 expect((await history()).json().messages[0].body).toBe('Winner'); expect((await publishBackup(options())).manifest.counts.comment_receipts).toBe(3);
});
it('@07-04-01 viewer downgrade and current system viewer retain only creator Owner exception', async () => {
 const value = await intent(); const first = (await send(value)).json();
 database.prepare("UPDATE members SET system_role='viewer' WHERE id=?").run(actors.owner!.accountId);
 expect((await send({ ...value, operationId: randomUUID(), action: 'edit', messageId: first.message.id, expectedVersion: 1 })).statusCode).toBe(200);
 await release(value); const editor = await intent('edit', 'editor');
 database.prepare("UPDATE board_grants SET role='viewer' WHERE member_id=?").run(actors.editor!.accountId);
 expect((await send({ ...editor, messageId: first.message.id, expectedVersion: 2 }, 'editor')).statusCode).toBe(403);
 expect((await send({ ...value, operationId: randomUUID() }, 'viewer')).statusCode).toBe(403);
});
it('@07-04-01 foreign message identity is rejected without mutation', async () => {
 const value = await intent(); await send(value);
 const other = (await app.inject({ method: 'POST', url: '/api/boards', headers: headers(), payload: { operationId: randomUUID(), title: 'Synthetic other board' } })).json();
 for (const destination of [{ boardId: board.summary.id, docId: board.contentDocId }, { boardId: other.summary.id, docId: other.contentDocId }]) {
  const threadId = randomUUID(); const messageId = randomUUID();
  database.prepare('INSERT INTO comment_threads(id,board_id,doc_id,entity_id,created_at) VALUES(?,?,?,?,?)').run(threadId, destination.boardId, destination.docId, 'synthetic-other-anchor', 1);
  database.prepare('INSERT INTO comment_messages(id,thread_id,sequence,body,origin_author_json,trusted_author_id,created_at,updated_at) VALUES(?,?,1,?,?,?,?,?)').run(messageId, threadId, 'Foreign scoped text', JSON.stringify({ name: 'Synthetic Owner' }), actors.owner!.accountId, 1, 1);
  expect((await send({ ...value, operationId: randomUUID(), action: 'delete', messageId, expectedVersion: 1, body: '' })).json()).toMatchObject({ rejected: true, code: 'COMMENT_MESSAGE_UNAVAILABLE' });
  expect(database.prepare('SELECT tombstone FROM comment_messages WHERE id=?').get(messageId)).toEqual({ tombstone: 0 });
 }
 expect((await history()).json().messages[0].deleted).toBe(false);
});

for (const actor of ['owner', 'editor']) it(`@07-04-02 ${actor} resolves and explicitly reopens the original thread with exact receipts`, async () => {
 const value = await intent('send', actor); const first = (await send(value, actor)).json();
 const thread = (await history()).json().thread;
 const resolve = { ...value, operationId: randomUUID(), action: 'resolve', expectedVersion: thread.version, body: '' };
 const resolved = await send(resolve, actor); expect(resolved.statusCode).toBe(200); expect(resolved.json().thread).toMatchObject({ id: first.threadId, resolved: 1, version: thread.version + 1 });
 expect((await send(resolve, actor)).json()).toEqual(resolved.json());
 const blocked = await send({ ...value, operationId: randomUUID(), body: 'Keep private text' }, actor); expect(blocked.json()).toMatchObject({ rejected: true, code: 'COMMENT_THREAD_RESOLVED' });
 const reopened = await send({ ...resolve, operationId: randomUUID(), action: 'reopen', expectedVersion: resolved.json().thread.version }, actor);
 expect(reopened.json().thread).toMatchObject({ id: first.threadId, resolved: 0 }); expect((await history()).json().messages[0].id).toBe(first.message.id);
 expect((await publishBackup(options())).manifest.counts.comment_threads).toBe(1);
});
it('@07-04-02 resolution rejects stale versions and Viewer authority', async () => {
 const value = await intent(); await send(value);
 expect((await send({ ...value, operationId: randomUUID(), action: 'resolve', expectedVersion: 99, body: '' })).json()).toMatchObject({ rejected: true, code: 'COMMENT_VERSION_CONFLICT' });
 expect((await send({ ...value, operationId: randomUUID(), action: 'resolve', expectedVersion: 1, body: '' }, 'viewer')).statusCode).toBe(403);
 expect((await history()).json().thread.resolved).toBe(0);
});
it('@07-04-02 201 bounded chronological messages use a bound sequence and identity cursor', async () => {
 const value = await intent();
 for (let index = 1; index <= 201; index++) expect((await send({ ...value, operationId: randomUUID(), body: `Message ${index}` })).statusCode).toBe(200);
 const first = (await history()).json(); expect(first.messages).toHaveLength(100); expect(first.nextCursor).toContain(first.messages[99].id);
 const page = (cursor: string) => app.inject({ url: `/api/boards/${board.summary.id}/comments/synthetic-image?docId=${board.contentDocId}&cursor=${encodeURIComponent(cursor)}`, headers: headers() });
 const second = (await page(first.nextCursor)).json(); const last = (await page(second.nextCursor)).json();
 expect(second.messages).toHaveLength(100); expect(last.messages).toHaveLength(1); expect(last.nextCursor).toBeNull(); expect([...first.messages, ...second.messages, ...last.messages].map(row => row.sequence)).toEqual(Array.from({length:201}, (_, index) => index + 1));
 for (const cursor of ['100', '0:invalid', '100:foreign-message', '-1', '1.5', '']) expect((await page(cursor)).statusCode).toBe(400);
});
it('@07-04-02 whitespace and byte bounds reject without losing exact accepted Unicode', async () => {
 const value = await intent();
 for (const [body, status] of [[' \n\t', 400], ['🧭'.repeat(4097), 413]] as const) expect((await send({ ...value, operationId: randomUUID(), body })).statusCode).toBe(status);
 const body = '  Exact café 🧭\n\nSecond line  '; expect((await send({ ...value, body })).json().message.body).toBe(body);
});

it('@07-04-02 lifecycle backup rejects forged thread version state scope and revision', async () => {
 const value = await intent(); await send(value); const thread = (await history()).json().thread;
 const operation = { ...value, operationId: randomUUID(), action: 'resolve', expectedVersion: thread.version, body: '' }; const result = (await send(operation)).json(); expect(result.acknowledged).toBe(true);
 for (const changed of [{ ...result, thread: { ...result.thread, version: 99 } }, { ...result, thread: { ...result.thread, resolved: 0 } }, { ...result, threadId: 'foreign-thread' }, { ...result, revision: 999 }, { ...result, message: { id: 'foreign-message' } }]) {
  database.prepare('UPDATE comment_receipts SET result_json=? WHERE operation_id=?').run(JSON.stringify(changed), operation.operationId);
  await expect(publishBackup(options())).rejects.toThrow();
 }
 database.prepare('UPDATE comment_receipts SET result_json=? WHERE operation_id=?').run(JSON.stringify(result), operation.operationId);
 expect((await publishBackup(options())).manifest.counts.comment_threads).toBe(1);
});

it('@07-05-01 independent comment cursor wakes held poll without native document bytes', async () => {
 const value = await intent(); const base = `/api/boards/${board.summary.id}/live`;
 const connected = (await app.inject({ method: 'POST', url: base + '/connect', headers: headers('viewer'), payload: { tabId: 'synthetic-reader' } })).json();
 expect(connected.commentRevision).toBe(0); expect(connected.commentThreads).toEqual([]);
 const held = app.inject({ method: 'POST', url: base + '/poll', headers: headers('viewer'), payload: { connectionId: connected.connectionId, epoch: connected.epoch, revision: connected.revision, commentRevision: 0, waitMs: 1000 } }).then(response => response);
 const sent = (await send(value)).json(); const delivery = (await held).json();
 expect(delivery.commentRevision).toBe(1); expect(delivery.revision).toBe(connected.revision); expect(delivery.root).toBeUndefined(); expect(delivery.content).toBeUndefined();
 expect(delivery.commentThreads).toEqual([{ id: sent.threadId, docId: board.contentDocId, entityId: 'synthetic-image', version: 1, resolved: 0 }]);
 expect(JSON.stringify(delivery.commentThreads)).not.toContain('Synthetic exact intent');
});
it('@07-05-01 held poll revocation delivers no comment metadata or history', async () => {
 const value = await intent(); await send(value); const base = `/api/boards/${board.summary.id}/live`;
 const connected = (await app.inject({ method: 'POST', url: base + '/connect', headers: headers('viewer'), payload: { tabId: 'synthetic-revoked' } })).json();
 const pending = app.inject({ method: 'POST', url: base + '/poll', headers: headers('viewer'), payload: { connectionId: connected.connectionId, epoch: connected.epoch, revision: connected.revision, commentRevision: connected.commentRevision, waitMs: 1000 } }).then(response => response);
 await new Promise(resolve => setTimeout(resolve, 20));
 database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(board.summary.id, actors.viewer!.accountId);
 const denied = await pending; expect(denied.statusCode).toBe(404); expect(denied.json().commentThreads).toBeUndefined();
});
it('@07-05-01 initial comment summaries are bounded and missing cursors request a current snapshot', async () => {
 const value = await intent(); await send(value);
 for (let index = 0; index < 110; index++) database.prepare('INSERT INTO comment_threads(id,board_id,doc_id,entity_id,created_at) VALUES(?,?,?,?,?)').run(randomUUID(), board.summary.id, board.contentDocId, `synthetic-${index}`, 1);
 const base = `/api/boards/${board.summary.id}/live`;
 const connected = (await app.inject({ method: 'POST', url: base + '/connect', headers: headers(), payload: { tabId: 'bounded-reader' } })).json();
 expect(connected.commentThreads).toHaveLength(100); expect(connected.commentReset).toBe(true);
 const delivery = (await app.inject({ method: 'POST', url: base + '/poll', headers: headers(), payload: { connectionId: connected.connectionId, epoch: connected.epoch, revision: connected.revision, waitMs: 0 } })).json();
 expect(delivery.commentRevision).toBe(1); expect(delivery.commentThreads).toHaveLength(100); expect(delivery.content).toBeUndefined();
});
