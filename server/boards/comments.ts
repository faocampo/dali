import { createHash, randomUUID } from 'node:crypto';
import * as Y from 'yjs';
import type { FastifyInstance, FastifyReply } from 'fastify';
import type { AuthConfig } from '../app.js';
import { requireMutation } from '../auth/session-store.js';
import { runMigrations, type AccountDatabase } from '../storage/database.js';
import { readRecoveryEpoch } from '../storage/recovery-state.js';
import { requireBoardCapability, type BoardRow } from './routes.js';
import { documentBytes } from './documents.js';
import { nativeReservationTargets } from './change-footprint.js';
import type { CollaborationBroker } from './reservations.js';
import type { CommentRecoveryEnvelope } from '../../src/canvas/comments/types.js';

/** Recovery claims never establish local authorship without an authorized source comparison. */
export function validateRecoveredComments(input: unknown, mapping: unknown, doc: Y.Doc): CommentRecoveryEnvelope {
  const envelope = input as CommentRecoveryEnvelope;
  const object = (value: unknown) => !!value && typeof value === 'object' && !Array.isArray(value);
  const integer = (value: unknown, min = 0) => Number.isSafeInteger(value) && Number(value) >= min;
  const fail = (): never => { throw new Error('INVALID_COMMENTS'); };
  if (!object(envelope) || Buffer.byteLength(JSON.stringify(envelope)) > COMMENT_LIMITS.companionBytes || envelope.schemaVersion !== 1 || !object(envelope.source) || ![envelope.source.accountId, envelope.source.boardId, envelope.source.docId].every(id) || !integer(envelope.capturedRevision) || !['partial', 'complete', 'unavailable'].includes(envelope.coverage) || !Array.isArray(envelope.threads) || envelope.threads.length > 10000 || !object(envelope.anchorMap) || !object(mapping) || !Array.isArray(envelope.privateDrafts) || envelope.privateDrafts.length || !Array.isArray(envelope.privateSubmissions) || envelope.privateSubmissions.length) fail();
  const maps = Object.entries(mapping as Record<string, string>); const destinations = new Set<string>();
  if (maps.length > 20000) fail();
  for (const [old, next] of maps) { if (!id(old) || !id(next) || old === next || destinations.has(next)) fail(); destinations.add(next); }
  const anchors = Object.entries(envelope.anchorMap); if (anchors.length > 10000 || new Set(anchors.map(([, next]) => next)).size !== anchors.length) fail();
  for (const [old, next] of anchors) if (!id(old) || !id(next) || !destinations.has(next)) fail();
  const nativeIds = new Set(doc.getMap('blocks').keys());
  for (const block of doc.getMap<Y.Map<unknown>>('blocks').values()) { const box = block.get('prop:elements'); const values = box instanceof Y.Map ? box.get('value') : undefined; if (values instanceof Y.Map) for (const key of values.keys()) { if (nativeIds.has(key)) fail(); nativeIds.add(key); } }
  const threads = new Set<string>(); const entities = new Set<string>(); const messages = new Set<string>();
  for (const thread of envelope.threads) {
    if (!object(thread) || !id(thread.id) || threads.has(thread.id) || !id(thread.entityId) || entities.has(thread.entityId) || !anchors.some(([, next]) => next === thread.entityId) || !integer(thread.version, 1) || ![true, false, 0, 1].includes(thread.resolved) || !['live', 'hidden'].includes(thread.anchorState) || !Array.isArray(thread.messages)) fail();
    if (thread.anchorState === 'live' ? !validateCommentAnchor(doc, thread.entityId) : nativeIds.has(thread.entityId)) fail();
    threads.add(thread.id); entities.add(thread.entityId); let sequence = 0;
    for (const message of thread.messages) {
      if (!object(message) || !id(message.id) || messages.has(message.id) || message.threadId !== thread.id || !integer(message.sequence, sequence + 1) || !integer(message.version, 1) || typeof message.body !== 'string' || Buffer.byteLength(message.body) > COMMENT_LIMITS.bodyBytes || typeof message.deleted !== 'boolean' || (!message.deleted && !message.body.trim()) || !integer(message.createdAt) || (message.editedAt !== undefined && !integer(message.editedAt)) || (message.author != null && (!object(message.author) || typeof message.author.name !== 'string' || message.author.name.length > 4000)) || (message.trustedAuthorId != null && !id(message.trustedAuthorId))) fail();
      sequence = message.sequence; messages.add(message.id); if (messages.size > COMMENT_LIMITS.companionMessages) fail();
    }
  }
  if (threads.size && (envelope.coverage === 'unavailable' || envelope.capturedRevision < 1)) fail();
  return structuredClone(envelope);
}

export function commitRecoveredComments(database: AccountDatabase, boardId: string, docId: string, envelope: CommentRecoveryEnvelope, authorizedSource: string | undefined, now: number) {
  if (!database.inTransaction) throw new Error('Comment recovery requires the native commit transaction.');
  const threadIds: string[] = [];
  for (const thread of envelope.threads) {
    const threadId = randomUUID(); threadIds.push(threadId);
    database.prepare('INSERT INTO comment_threads(id,board_id,doc_id,entity_id,version,resolved,created_at) VALUES(?,?,?,?,?,?,?)').run(threadId, boardId, docId, thread.entityId, thread.version, thread.resolved ? 1 : 0, thread.messages[0]?.createdAt ?? now);
    const sourceEntity = Object.entries(envelope.anchorMap).find(([, destination]) => destination === thread.entityId)?.[0];
    for (const entry of thread.messages) {
      let author: string | null = null;
      if (authorizedSource === envelope.source.boardId) {
        const original = database.prepare('SELECT m.* FROM comment_messages m JOIN comment_threads t ON t.id=m.thread_id WHERE t.board_id=? AND t.doc_id=? AND t.entity_id=? AND t.id=? AND m.id=?').get(authorizedSource, envelope.source.docId, sourceEntity, thread.id, entry.id) as MessageRow | undefined;
        if (original && original.version === entry.version && original.sequence === entry.sequence && original.body === entry.body && Boolean(original.tombstone) === entry.deleted && original.created_at === entry.createdAt && (entry.editedAt === undefined || original.updated_at === entry.editedAt) && JSON.stringify(JSON.parse(original.origin_author_json)) === JSON.stringify(entry.author) && original.trusted_author_id === entry.trustedAuthorId) author = original.trusted_author_id ?? null;
      }
      database.prepare('INSERT INTO comment_messages(id,thread_id,sequence,body,version,tombstone,origin_author_json,trusted_author_id,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)').run(randomUUID(), threadId, entry.sequence, entry.body, entry.version, entry.deleted ? 1 : 0, JSON.stringify(entry.author ?? null), author, entry.createdAt, entry.editedAt ?? entry.createdAt);
    }
  }
  database.prepare('INSERT INTO comment_revisions(board_id,revision) VALUES(?,?)').run(boardId, envelope.capturedRevision);
  return threadIds;
}

export const COMMENT_LIMITS = { bodyBytes: 16_384, page: 100, companionBytes: 8 * 1024 * 1024, companionMessages: 10_000 };
export const COMMENT_RECOVERY_VERSION = 1;
const id = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length <= 256;
export type CommentMessage = { id: string; threadId: string; sequence: number; body: string; version: number; deleted: boolean; author: { name: string }; createdAt: number; editedAt?: number; trustedAuthorId?: string | null };
type MessageRow = { id: string; thread_id: string; sequence: number; body: string; version: number; tombstone: number; origin_author_json: string; created_at: number; updated_at?: number; trusted_author_id?: string | null };
const message = (row: MessageRow): CommentMessage => ({ id: row.id, threadId: row.thread_id, sequence: row.sequence, body: row.body,
  version: row.version, deleted: row.tombstone === 1, author: JSON.parse(row.origin_author_json), createdAt: row.created_at, trustedAuthorId: row.trusted_author_id ?? null, ...(row.version > 1 && !row.tombstone ? { editedAt: row.updated_at } : {}) });

/** Migration identity is fixed once persisted; later changes require an additive migration. */
export function migrateComments(database: AccountDatabase) {
  runMigrations(database, [{ version: 12, sql: `
    CREATE TABLE comment_threads (
      id TEXT PRIMARY KEY, board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
      doc_id TEXT NOT NULL, entity_id TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1 CHECK(version>0),
      resolved INTEGER NOT NULL DEFAULT 0 CHECK(resolved IN(0,1)), created_at INTEGER NOT NULL,
      UNIQUE(board_id,doc_id,entity_id)
    );
    CREATE TABLE comment_messages (
      id TEXT PRIMARY KEY, thread_id TEXT NOT NULL REFERENCES comment_threads(id) ON DELETE CASCADE,
      sequence INTEGER NOT NULL CHECK(sequence>0), body TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1 CHECK(version>0), tombstone INTEGER NOT NULL DEFAULT 0 CHECK(tombstone IN(0,1)),
      origin_author_json TEXT NOT NULL, trusted_author_id TEXT REFERENCES members(id),
      created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, UNIQUE(thread_id,sequence)
    );
    CREATE TABLE comment_revisions (
      board_id TEXT PRIMARY KEY REFERENCES boards(id) ON DELETE CASCADE, revision INTEGER NOT NULL CHECK(revision>=0)
    );
    CREATE TABLE comment_receipts (
      board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE, account_id TEXT NOT NULL REFERENCES members(id),
      tab_id TEXT NOT NULL, operation_id TEXT NOT NULL, epoch TEXT NOT NULL, doc_id TEXT NOT NULL, entity_id TEXT NOT NULL,
      digest TEXT NOT NULL, result_json TEXT NOT NULL, PRIMARY KEY(board_id,account_id,tab_id,operation_id,epoch)
    );
    CREATE TABLE comment_import_staging (
      member_id TEXT NOT NULL, operation_id TEXT NOT NULL, companion_json TEXT NOT NULL,
      PRIMARY KEY(member_id,operation_id), FOREIGN KEY(member_id,operation_id) REFERENCES import_staging(member_id,operation_id) ON DELETE CASCADE
    );
  ` }]);
}

/** A missing native anchor hides history without deleting its durable thread. */
function targets(database: AccountDatabase, board: BoardRow, docId: string, entityId: string): string[] | null {
  if (docId !== board.content_doc_id) return null;
  const bytes = documentBytes(database, board, docId); if (!bytes) return null;
  const doc = new Y.Doc();
  try {
    Y.applyUpdate(doc, bytes);
    return validateCommentAnchor(doc, entityId);
  } finally { doc.destroy(); }
}

/** Comment eligibility never expands native document mutation admission. */
export function validateCommentAnchor(doc: Y.Doc, entityId: string): string[] | null {
  if (!id(entityId) || entityId.startsWith('$dali:')) return null;
  let selectable = false;
  const linked = ['affine:embed-linked-doc', 'affine:embed-synced-doc'];
  for (const [key, block] of doc.getMap<Y.Map<unknown>>('blocks')) {
    if (!(block instanceof Y.Map)) continue;
    const flavour = block.get('sys:flavour');
    if (key === entityId && (block.get('sys:id') === undefined || block.get('sys:id') === entityId) && ['affine:note', 'affine:frame', 'affine:image', 'affine:edgeless-text', ...linked].includes(flavour as string)) selectable = true;
    if (flavour !== 'affine:surface') continue;
    const box = block.get('prop:elements'); const values = box instanceof Y.Map ? box.get('value') : undefined;
    const value = values instanceof Y.Map ? values.get(entityId) : undefined;
    if (value instanceof Y.Map && ['shape', 'text', 'brush', 'connector', 'group', 'mindmap'].includes(value.get('type') as string)) selectable = true;
  }
  if (!selectable) return null;
  // Use the existing dependency closure on an isolated shape-equivalent copy of
  // linked blocks. This grants comment leases only; persisted native bytes and
  // the document writer's allowlist stay untouched.
  const copy = new Y.Doc();
  try {
    Y.applyUpdate(copy, Y.encodeStateAsUpdate(doc));
    for (const block of copy.getMap<Y.Map<unknown>>('blocks').values()) if (block instanceof Y.Map && linked.includes(block.get('sys:flavour') as string)) block.set('sys:flavour', 'affine:image');
    return nativeReservationTargets(copy, [entityId]);
  } finally { copy.destroy(); }
}

export function registerCommentRoutes(app: FastifyInstance, config: AuthConfig, database: AccountDatabase, now: () => number, broker: CollaborationBroker, beforeCommit?: () => Promise<void>) {
  migrateComments(database);
  app.get<{ Params: { boardId: string }; Querystring: { cursor?: string } }>('/api/boards/:boardId/comments', async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    const board = requireBoardCapability(database, request, reply, request.params.boardId, 'read', now); if (!board) return;
    const cursor = request.query.cursor ?? '';
    if (typeof cursor !== 'string' || cursor.length > 256) return reply.code(400).send({ code: 'INVALID_COMMENT_QUERY' });
    const rows = database.prepare('SELECT id,doc_id AS docId,entity_id AS entityId,version,resolved FROM comment_threads WHERE board_id=? AND id>? ORDER BY id LIMIT 101').all(board.id, cursor) as { id: string }[];
    return { threads: rows.slice(0, 100), nextCursor: rows.length > 100 ? rows[99]!.id : null };
  });
  type Params = { boardId: string; entityId: string };
  type OperationParams = { boardId: string; operationId: string };
  const digestFor = (boardId: string, entityId: unknown, input: Record<string, unknown>) => {
    const { docId, operationId, tabId, epoch, action, body, expectedVersion, messageId } = input;
    return createHash('sha256').update(JSON.stringify({ boardId, entityId, docId, operationId, tabId, epoch, action, body, expectedVersion, ...(messageId ? { messageId } : {}) })).digest('hex');
  };
  const lookup = (boardId: string, accountId: string, operationId: string, input: Record<string, unknown>, reply: FastifyReply) => {
    const { tabId, epoch, digest } = input;
    if (![operationId, tabId, epoch].every(id) || typeof digest !== 'string' || !/^[a-f0-9]{64}$/.test(digest)) return reply.code(400).send({ code: 'INVALID_COMMENT_QUERY' });
    const row = database.prepare('SELECT digest,result_json FROM comment_receipts WHERE board_id=? AND account_id=? AND tab_id=? AND operation_id=? AND epoch=?').get(boardId, accountId, tabId, operationId, epoch) as { digest: string; result_json: string } | undefined;
    if (!row) return { status: 'unknown' };
    if (row.digest !== digest) return reply.code(409).send({ code: 'OPERATION_CONFLICT' });
    const result = JSON.parse(row.result_json); return { status: result.rejected === true ? 'rejected' : 'acknowledged', result };
  };
  app.get<{ Params: OperationParams; Querystring: Record<string, unknown> }>('/api/boards/:boardId/comments/operations/:operationId', async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    if (!requireBoardCapability(database, request, reply, request.params.boardId, 'read', now)) return;
    return lookup(request.params.boardId, request.headers['x-dali-account'] as string, request.params.operationId, request.query, reply);
  });
  app.post<{ Params: OperationParams; Body: Record<string, unknown> }>('/api/boards/:boardId/comments/operations/:operationId/reconcile', {
    bodyLimit: 128 * 1024,
    onRequest: async (request, reply) => { requireMutation(request, reply, config, ['application/json']); },
  }, async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    const { boardId, operationId } = request.params; const input = request.body;
    if (!input || !['check', 'cancel'].includes(input.mode as string)) return reply.code(400).send({ code: 'INVALID_COMMENT' });
    if (!requireBoardCapability(database, request, reply, boardId, input.mode === 'cancel' ? 'write' : 'read', now)) return;
    if (input.mode === 'check') return lookup(boardId, request.headers['x-dali-account'] as string, operationId, input, reply);
    const { tabId, epoch, docId, entityId, action, body, expectedVersion } = input;
    if (![operationId, tabId, epoch, docId, entityId].every(id) || input.operationId !== operationId || !['send', 'edit', 'delete', 'resolve', 'reopen'].includes(action as string) || typeof body !== 'string' || Buffer.byteLength(body, 'utf8') > COMMENT_LIMITS.bodyBytes || !(expectedVersion === null || (Number.isSafeInteger(expectedVersion) && (expectedVersion as number) > 0))) return reply.code(400).send({ code: 'INVALID_COMMENT' });
    const digest = digestFor(boardId, entityId, input);
    if (input.digest !== digest) return reply.code(409).send({ code: 'OPERATION_CONFLICT' });
    await beforeCommit?.();
    return database.transaction(() => {
      const board = requireBoardCapability(database, request, reply, boardId, 'write', now); if (!board) return;
      if (epoch !== readRecoveryEpoch(database)) return reply.code(409).send({ code: 'RECOVERY_EPOCH_CHANGED' });
      if (board.content_doc_id !== docId) return reply.code(400).send({ code: 'INVALID_COMMENT' });
      const accountId = request.headers['x-dali-account'] as string;
      const previous = lookup(boardId, accountId, operationId, input, reply);
      if (reply.sent || !('status' in previous) || previous.status !== 'unknown') return previous;
      const result = { acknowledged: false, rejected: true, code: 'COMMENT_CANCELLED', operationId };
      database.prepare('INSERT INTO comment_receipts(board_id,account_id,tab_id,operation_id,epoch,doc_id,entity_id,digest,result_json) VALUES(?,?,?,?,?,?,?,?,?)').run(boardId, accountId, tabId, operationId, epoch, docId, entityId, digest, JSON.stringify(result));
      return { status: 'rejected', result };
    })();
  });
  app.get<{ Params: Params; Querystring: { docId?: string; cursor?: string } }>('/api/boards/:boardId/comments/:entityId', async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    const { boardId, entityId } = request.params;
    const board = requireBoardCapability(database, request, reply, boardId, 'read', now); if (!board) return;
    const { docId, cursor } = request.query;
    const after = cursor === undefined ? 0 : Number(cursor.slice(0, cursor.indexOf(':')));
    if (!id(docId) || !id(entityId) || !Number.isSafeInteger(after) || after < 0 || (cursor !== undefined && !/^[1-9][0-9]*:.+$/.test(cursor))) return reply.code(400).send({ code: 'INVALID_COMMENT_QUERY' });
    if (!targets(database, board, docId, entityId)) return reply.code(404).send({ code: 'COMMENT_ANCHOR_UNAVAILABLE' });
    const thread = database.prepare('SELECT id,version,resolved FROM comment_threads WHERE board_id=? AND doc_id=? AND entity_id=?').get(boardId, docId, entityId) as { id: string; version: number; resolved: number } | undefined;
    if (cursor !== undefined && (!thread || !database.prepare('SELECT id FROM comment_messages WHERE thread_id=? AND sequence=? AND id=?').get(thread.id, after, cursor.slice(cursor.indexOf(':') + 1)))) return reply.code(400).send({ code: 'INVALID_COMMENT_QUERY' });
    const rows = thread ? database.prepare('SELECT * FROM comment_messages WHERE thread_id=? AND sequence>? ORDER BY sequence LIMIT ?').all(thread.id, after, COMMENT_LIMITS.page + 1) as MessageRow[] : [];
    const more = rows.length > COMMENT_LIMITS.page; const messages = rows.slice(0, COMMENT_LIMITS.page).map(message);
    const revision = (database.prepare('SELECT revision FROM comment_revisions WHERE board_id=?').get(boardId) as { revision: number } | undefined)?.revision ?? 0;
    return { thread: thread ?? null, messages, revision, nextCursor: more ? `${messages.at(-1)!.sequence}:${messages.at(-1)!.id}` : null };
  });
  app.post<{ Params: Params; Body: Record<string, unknown> }>('/api/boards/:boardId/comments/:entityId/operations', {
    bodyLimit: 128 * 1024,
    onRequest: async (request, reply) => { requireMutation(request, reply, config, ['application/json']); },
  }, async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    const { boardId, entityId } = request.params;
    if (!requireBoardCapability(database, request, reply, boardId, 'write', now)) return;
    const input = request.body;
    if (!input || typeof input !== 'object' || Array.isArray(input)) return reply.code(400).send({ code: 'INVALID_COMMENT' });
    const { docId, operationId, tabId, connectionId, epoch, action, body, expectedVersion, reservationToken } = input;
    if (![docId, operationId, tabId, connectionId, epoch, reservationToken, entityId].every(id) || !['send', 'edit', 'delete', 'resolve', 'reopen'].includes(action as string) || typeof body !== 'string' || (['send', 'edit'].includes(action as string) && !body.trim()) ||
      !(expectedVersion === null || (Number.isSafeInteger(expectedVersion) && (expectedVersion as number) > 0))) return reply.code(400).send({ code: 'INVALID_COMMENT' });
    if (Buffer.byteLength(body, 'utf8') > COMMENT_LIMITS.bodyBytes) return reply.code(413).send({ code: 'COMMENT_TOO_LARGE' });
    // Transport leases may change on reconciliation; identity and semantic payload do not.
    const digest = digestFor(boardId, entityId, input);
    await beforeCommit?.();
    const result = database.transaction(() => {
      const board = requireBoardCapability(database, request, reply, boardId, 'write', now); if (!board) return;
      if (epoch !== readRecoveryEpoch(database)) return reply.code(409).send({ code: 'RECOVERY_EPOCH_CHANGED' });
      const accountId = request.headers['x-dali-account'] as string;
      const old = database.prepare('SELECT digest,result_json FROM comment_receipts WHERE board_id=? AND account_id=? AND tab_id=? AND operation_id=? AND epoch=?')
        .get(boardId, accountId, tabId, operationId, epoch) as { digest: string; result_json: string } | undefined;
      if (old) return old.digest === digest ? JSON.parse(old.result_json) : reply.code(409).send({ code: 'OPERATION_CONFLICT' });
      const required = targets(database, board, docId as string, entityId);
      if (!required?.length) return reply.code(404).send({ code: 'COMMENT_ANCHOR_UNAVAILABLE' });
      const connection = broker.find(connectionId as string, boardId, accountId);
      if (!connection || connection.tabId !== tabId || !broker.owns(connection, reservationToken as string, required)) return reply.code(409).send({ code: 'RESERVATION_REQUIRED' });
      let thread = database.prepare('SELECT id,version,resolved FROM comment_threads WHERE board_id=? AND doc_id=? AND entity_id=?').get(boardId, docId, entityId) as { id: string; version: number; resolved: number } | undefined;
      const saveReceipt = (result: object) => {
        database.prepare('INSERT INTO comment_receipts(board_id,account_id,tab_id,operation_id,epoch,doc_id,entity_id,digest,result_json) VALUES(?,?,?,?,?,?,?,?,?)').run(boardId, accountId, tabId, operationId, epoch, docId, entityId, digest, JSON.stringify(result)); return result;
      };
      const reject = (code: string) => saveReceipt({ acknowledged: false, rejected: true, code, operationId });
      if (action === 'resolve' || action === 'reopen') {
        if (!thread) return reject('COMMENT_THREAD_UNAVAILABLE');
        if (thread.version !== expectedVersion || Boolean(thread.resolved) === (action === 'resolve')) return reject('COMMENT_VERSION_CONFLICT');
        database.prepare('UPDATE comment_threads SET resolved=?,version=version+1 WHERE id=?').run(action === 'resolve' ? 1 : 0, thread.id);
        database.prepare('UPDATE comment_revisions SET revision=revision+1 WHERE board_id=?').run(boardId);
        const revision = (database.prepare('SELECT revision FROM comment_revisions WHERE board_id=?').get(boardId) as { revision: number }).revision;
        return saveReceipt({ acknowledged: true, operationId, action, threadId: thread.id, thread: { ...thread, resolved: action === 'resolve' ? 1 : 0, version: thread.version + 1 }, revision });
      }
      if (action !== 'send') {
        const row = thread && id(input.messageId) ? database.prepare('SELECT * FROM comment_messages WHERE id=? AND thread_id=?').get(input.messageId, thread.id) as MessageRow | undefined : undefined;
        if (!row) return reject('COMMENT_MESSAGE_UNAVAILABLE');
        if (row.trusted_author_id !== accountId && !(action === 'delete' && board.role === 'owner')) return reject('COMMENT_AUTHOR_REQUIRED');
        if (row.version !== expectedVersion || row.tombstone) return reject('COMMENT_VERSION_CONFLICT');
        const timestamp = now();
        database.prepare('UPDATE comment_messages SET body=?,version=version+1,tombstone=?,updated_at=? WHERE id=?').run(action === 'delete' ? '' : body, action === 'delete' ? 1 : 0, timestamp, row.id);
        database.prepare('UPDATE comment_threads SET version=version+1 WHERE id=?').run(thread!.id);
        database.prepare('UPDATE comment_revisions SET revision=revision+1 WHERE board_id=?').run(boardId);
        const revision = (database.prepare('SELECT revision FROM comment_revisions WHERE board_id=?').get(boardId) as { revision: number }).revision;
        const updated = database.prepare('SELECT * FROM comment_messages WHERE id=?').get(row.id) as MessageRow;
        return saveReceipt({ acknowledged: true, operationId, threadId: thread!.id, thread: { ...thread!, version: thread!.version + 1 }, message: message(updated), revision });
      }
      if (thread?.resolved) return reject('COMMENT_THREAD_RESOLVED');
      if (expectedVersion !== null && expectedVersion !== thread?.version) return reject('COMMENT_VERSION_CONFLICT');
      const timestamp = now();
      if (!thread) {
        thread = { id: randomUUID(), version: 1, resolved: 0 };
        database.prepare('INSERT INTO comment_threads(id,board_id,doc_id,entity_id,created_at) VALUES(?,?,?,?,?)').run(thread.id, boardId, docId, entityId, timestamp);
      }
      else { database.prepare('UPDATE comment_threads SET version=version+1 WHERE id=?').run(thread.id); thread.version++; }
      const sequence = (database.prepare('SELECT coalesce(max(sequence),0)+1 AS n FROM comment_messages WHERE thread_id=?').get(thread.id) as { n: number }).n;
      const author = database.prepare('SELECT display_name FROM members WHERE id=?').get(accountId) as { display_name: string };
      const row: MessageRow = { id: randomUUID(), thread_id: thread.id, sequence, body, version: 1, tombstone: 0, origin_author_json: JSON.stringify({ name: author.display_name }), created_at: timestamp, updated_at: timestamp, trusted_author_id: accountId };
      database.prepare('INSERT INTO comment_messages(id,thread_id,sequence,body,origin_author_json,trusted_author_id,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)')
        .run(row.id, thread.id, sequence, body, row.origin_author_json, accountId, timestamp, timestamp);
      database.prepare('INSERT INTO comment_revisions(board_id,revision) VALUES(?,1) ON CONFLICT(board_id) DO UPDATE SET revision=revision+1').run(boardId);
      const revision = (database.prepare('SELECT revision FROM comment_revisions WHERE board_id=?').get(boardId) as { revision: number }).revision;
      const result = { acknowledged: true, operationId, threadId: thread.id, thread, message: message(row), revision };
      database.prepare('INSERT INTO comment_receipts(board_id,account_id,tab_id,operation_id,epoch,doc_id,entity_id,digest,result_json) VALUES(?,?,?,?,?,?,?,?,?)')
        .run(boardId, accountId, tabId, operationId, epoch, docId, entityId, digest, JSON.stringify(result));
      return result;
    })();
    broker.notifyComments(boardId);
    return result;
  });
}
