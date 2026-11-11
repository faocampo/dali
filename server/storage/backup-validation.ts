import { isTemplateBoardKind } from '../templates/new-board.js';
import { isRecoveryForkKind } from '../boards/recovery-forks.js';
import Database from 'better-sqlite3';
import { validateStoredDocument } from '../boards/documents.js';
import { IMAGE_LIMITS, validateStoredImage, validateImageBytes, validBlobKey } from '../boards/blobs.js';
import type { BoardRow } from '../boards/routes.js';
import { readRecoveryEpoch } from './recovery-state.js';
import { createHash } from 'node:crypto';
import * as Y from 'yjs';
import { validateRecoveredComments } from '../boards/comments.js';
import { validateTemplateStorage, templateTables } from '../templates/repository.js';

export const BACKUP_DATABASE_VERSION = 15;
const tables = ['schema_migrations', 'members', 'sessions', 'login_transactions', 'boards', 'board_grants', 'pending_grants', 'board_documents', 'operations', 'board_thumbnails', 'board_blobs', 'import_staging', 'import_staging_blobs', 'recovery_state'];
// Version 12 is an immutable backup contract, independent of runtime migrations.
const commentSchemaV12 = `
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
  `;
// Version 13 is frozen independently of future runtime migrations.
const timerSchemaV13 = `
    CREATE TABLE board_timers (
      board_id TEXT PRIMARY KEY REFERENCES boards(id) ON DELETE CASCADE, timer_id TEXT NOT NULL,
      revision INTEGER NOT NULL CHECK(revision>0), state TEXT NOT NULL CHECK(state IN ('running','paused','stopped','expired')),
      original_duration_ms INTEGER NOT NULL CHECK(original_duration_ms BETWEEN 1000 AND 86400000),
      remaining_ms INTEGER NOT NULL CHECK(remaining_ms BETWEEN 0 AND 86400000),
      ends_at INTEGER, updated_at INTEGER NOT NULL,
      CHECK((state='running' AND ends_at IS NOT NULL) OR (state<>'running' AND ends_at IS NULL))
    );
    CREATE TABLE board_timer_receipts (
      board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE, account_id TEXT NOT NULL REFERENCES members(id),
      tab_id TEXT NOT NULL, operation_id TEXT NOT NULL, epoch TEXT NOT NULL, digest TEXT NOT NULL, result_json TEXT NOT NULL,
      PRIMARY KEY(board_id,account_id,tab_id,operation_id,epoch)
    );
  `;
// Frozen backup contract; deliberately independent of runtime migrations.
const votingSchemaV14 = `
CREATE TABLE voting_sessions (
 id TEXT PRIMARY KEY, board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
 doc_id TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('active','ended','canceled')),
 public_revision INTEGER NOT NULL CHECK(typeof(public_revision)='integer' AND public_revision>0),
 created_at INTEGER NOT NULL, ended_at INTEGER,
 UNIQUE(board_id,id), FOREIGN KEY(board_id,doc_id) REFERENCES board_documents(board_id,doc_id),
 CHECK((state='active' AND ended_at IS NULL) OR (state<>'active' AND ended_at IS NOT NULL))
);
CREATE UNIQUE INDEX voting_one_active ON voting_sessions(board_id) WHERE state='active';
CREATE TABLE voting_board_state (
 board_id TEXT PRIMARY KEY REFERENCES boards(id) ON DELETE CASCADE, session_id TEXT NOT NULL,
 public_revision INTEGER NOT NULL CHECK(typeof(public_revision)='integer' AND public_revision>0),
 FOREIGN KEY(board_id,session_id) REFERENCES voting_sessions(board_id,id) ON DELETE CASCADE
);
CREATE TABLE voting_cards (
 board_id TEXT NOT NULL, session_id TEXT NOT NULL, card_id TEXT NOT NULL, label TEXT NOT NULL,
 position INTEGER NOT NULL CHECK(typeof(position)='integer' AND position>=0),
 available INTEGER NOT NULL CHECK(available IN(0,1)),
 generation INTEGER NOT NULL CHECK(typeof(generation)='integer' AND generation>0),
 PRIMARY KEY(session_id,card_id), UNIQUE(session_id,position), UNIQUE(board_id,session_id,card_id),
 FOREIGN KEY(board_id,session_id) REFERENCES voting_sessions(board_id,id) ON DELETE CASCADE
);
CREATE TABLE voting_participants (
 board_id TEXT NOT NULL, session_id TEXT NOT NULL, account_id TEXT NOT NULL REFERENCES members(id),
 allowance INTEGER NOT NULL CHECK(typeof(allowance)='integer' AND allowance BETWEEN 1 AND 99),
 joined INTEGER NOT NULL DEFAULT 0 CHECK(joined IN(0,1)),
 private_revision INTEGER NOT NULL DEFAULT 0 CHECK(typeof(private_revision)='integer' AND private_revision>=0),
 PRIMARY KEY(session_id,account_id), UNIQUE(board_id,session_id,account_id),
 FOREIGN KEY(board_id,session_id) REFERENCES voting_sessions(board_id,id) ON DELETE CASCADE
);
CREATE TABLE voting_ballots (
 board_id TEXT NOT NULL, session_id TEXT NOT NULL, card_id TEXT NOT NULL, account_id TEXT NOT NULL,
 count INTEGER NOT NULL CHECK(typeof(count)='integer' AND count BETWEEN 1 AND 99),
 generation INTEGER NOT NULL CHECK(typeof(generation)='integer' AND generation>0),
 PRIMARY KEY(session_id,card_id,account_id),
 FOREIGN KEY(board_id,session_id,card_id) REFERENCES voting_cards(board_id,session_id,card_id) ON DELETE CASCADE,
 FOREIGN KEY(board_id,session_id,account_id) REFERENCES voting_participants(board_id,session_id,account_id) ON DELETE CASCADE
);
CREATE TABLE voting_results (
 board_id TEXT NOT NULL, session_id TEXT NOT NULL, card_id TEXT NOT NULL,
 total INTEGER NOT NULL CHECK(typeof(total)='integer' AND total>=0),
 PRIMARY KEY(session_id,card_id),
 FOREIGN KEY(board_id,session_id,card_id) REFERENCES voting_cards(board_id,session_id,card_id) ON DELETE CASCADE
);
CREATE TABLE voting_receipts (
 board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE, account_id TEXT NOT NULL REFERENCES members(id),
 tab_id TEXT NOT NULL, operation_id TEXT NOT NULL, epoch TEXT NOT NULL, doc_id TEXT NOT NULL,
 digest TEXT NOT NULL, result_json TEXT NOT NULL,
 PRIMARY KEY(board_id,account_id,tab_id,operation_id,epoch),
 FOREIGN KEY(board_id,doc_id) REFERENCES board_documents(board_id,doc_id)
);
`;
// Frozen version 15 contract, independent of later runtime migrations.
const templateBackupSchemaV15 = `
CREATE TABLE templates (
 id TEXT PRIMARY KEY, member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 name TEXT NOT NULL, revision INTEGER NOT NULL CHECK(typeof(revision)='integer' AND revision>0),
 content_json TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE TABLE template_blobs (
 template_id TEXT NOT NULL REFERENCES templates(id) ON DELETE CASCADE, blob_key TEXT NOT NULL,
 mime TEXT NOT NULL CHECK(mime IN ('image/png','image/jpeg')), bytes BLOB NOT NULL, hash TEXT NOT NULL,
 PRIMARY KEY(template_id,blob_key)
);
CREATE TABLE template_receipts (
 member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE, operation_id TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('create','rename','replace','delete')), target_id TEXT,
 source_id TEXT, source_revision INTEGER, expected_revision INTEGER, epoch TEXT NOT NULL, digest TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('staging','committed','rejected','expired')), result_json TEXT NOT NULL,
 PRIMARY KEY(member_id,operation_id)
);
CREATE TABLE template_stages (
 member_id TEXT NOT NULL, operation_id TEXT NOT NULL, intent_json TEXT NOT NULL,
 issued_at INTEGER NOT NULL, expires_at INTEGER NOT NULL CHECK(expires_at=issued_at+86400000),
 PRIMARY KEY(member_id,operation_id),
 FOREIGN KEY(member_id,operation_id) REFERENCES template_receipts(member_id,operation_id) ON DELETE CASCADE
);
CREATE TABLE template_stage_blobs (
 member_id TEXT NOT NULL, operation_id TEXT NOT NULL, blob_key TEXT NOT NULL,
 mime TEXT NOT NULL CHECK(mime IN ('image/png','image/jpeg')), bytes BLOB NOT NULL, hash TEXT NOT NULL,
 PRIMARY KEY(member_id,operation_id,blob_key),
 FOREIGN KEY(member_id,operation_id) REFERENCES template_stages(member_id,operation_id) ON DELETE CASCADE
);
`;
const normalizedSql = (sql: string) => sql.replace(/\s+/g, '').replace(/;$/, '').toLowerCase();
const bounded = (value: unknown, maximum = 4000): value is string => typeof value === 'string' && value.length > 0 && value.length <= maximum;
function json(value: string): any {
  if (!bounded(value, 4 * 1024 * 1024)) throw new Error('Invalid stored metadata');
  return JSON.parse(value);
}
/** Opens only an existing copy, never migrates it, and returns aggregate metadata. */
export function validateBackupDatabase(path: string): { databaseVersion: number; epoch: string; counts: Record<string, number> } {
  let database: Database.Database | undefined;
  try {
    database = new Database(path, { readonly: true, fileMustExist: true }); database.pragma('query_only=ON');
    if (JSON.stringify(database.pragma('integrity_check')) !== '[{"integrity_check":"ok"}]' || (database.pragma('foreign_key_check') as unknown[]).length) throw new Error('Invalid database');
    const schema = (database.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all() as { name: string }[]).map(row => row.name);

    const migrations = (database.prepare('SELECT version FROM schema_migrations ORDER BY version').all() as { version: number }[]).map(row => row.version);
    const databaseVersion = migrations.at(-1)!;
    if (![8, 9, 10, 11, 12, 13, 14, BACKUP_DATABASE_VERSION].includes(databaseVersion) || JSON.stringify(migrations) !== JSON.stringify(Array.from({ length: databaseVersion }, (_, index) => index + 1))) throw new Error('Unsupported database version');
    const commentTables = ['comment_threads', 'comment_messages', 'comment_receipts', 'comment_revisions', 'comment_import_staging'];
    const timerTables = ['board_timers', 'board_timer_receipts'];
    const votingTables = ["voting_sessions","voting_board_state","voting_cards","voting_participants","voting_ballots","voting_results","voting_receipts"];
    const expectedTables = [...tables, ...(databaseVersion >= 10 ? ['document_receipts'] : []), ...(databaseVersion >= 11 ? ['document_action_properties'] : []), ...(databaseVersion >= 12 ? commentTables : []), ...(databaseVersion >= 13 ? timerTables : []), ...(databaseVersion >= 14 ? votingTables : []), ...(databaseVersion >= 15 ? templateTables : [])];
    if (JSON.stringify(schema) !== JSON.stringify([...expectedTables].sort())) throw new Error('Unsupported schema');
    if (databaseVersion >= 15) {
      for (const definition of templateBackupSchemaV15.split(';').filter(sql => sql.trim())) {
        const name = /CREATE TABLE (\w+)/.exec(definition)![1]!;
        const stored = database.prepare("SELECT sql FROM sqlite_schema WHERE type='table' AND name=?").get(name) as { sql: string } | undefined;
        if (!stored || normalizedSql(stored.sql) !== normalizedSql(definition)) throw new Error('Unsupported template schema');
      }
      validateTemplateStorage(database);
    }
    if (databaseVersion >= 14) {
      for (const definition of votingSchemaV14.split(';').filter(sql => sql.trim())) {
        const match = /CREATE (TABLE|UNIQUE INDEX) (\w+)/.exec(definition)!;
        const stored = database.prepare('SELECT sql FROM sqlite_schema WHERE type=? AND name=?').get(match[1] === 'TABLE' ? 'table' : 'index',match[2]!) as { sql: string } | undefined;
        if (!stored || normalizedSql(stored.sql) !== normalizedSql(definition)) throw new Error('Unsupported voting schema');
      }
      for (const table of votingTables) for (const row of database.prepare(`SELECT * FROM ${table}`).iterate() as Iterable<Record<string, unknown>>) {
        for (const field of ['board_id','session_id','card_id','account_id','doc_id','tab_id','operation_id','epoch','id']) if (field in row && !bounded(row[field],256)) throw new Error('Invalid voting identity');
        for (const field of ['public_revision','private_revision','position','generation','allowance','count','total','created_at','ended_at']) if (field in row && row[field] !== null && (!Number.isSafeInteger(row[field]) || (row[field] as number) < 0)) throw new Error('Invalid voting number');
        if ('label' in row && !bounded(row.label,4000)) throw new Error('Invalid voting label');
      }
      const invalid = (sql: string) => !!database!.prepare(sql).get();
      if (invalid(`SELECT 1 FROM voting_sessions s JOIN boards b ON b.id=s.board_id WHERE s.doc_id<>b.content_doc_id OR (s.ended_at IS NOT NULL AND s.ended_at<s.created_at)`)) throw new Error('Invalid voting document scope');
      if (invalid(`SELECT 1 FROM voting_board_state b JOIN voting_sessions s ON s.id=b.session_id WHERE b.public_revision<>s.public_revision`)) throw new Error('Invalid voting public revision');
      if (invalid(`SELECT 1 FROM voting_sessions s LEFT JOIN voting_board_state b ON b.board_id=s.board_id WHERE b.board_id IS NULL OR (s.state='active' AND b.session_id<>s.id) OR s.public_revision>b.public_revision`)) throw new Error('Invalid voting latest session');
      if (invalid(`SELECT 1 FROM voting_sessions WHERE state='active' GROUP BY board_id HAVING count(*)>1`)) throw new Error('Multiple active votes');
      if (invalid(`SELECT 1 FROM voting_sessions s WHERE NOT EXISTS(SELECT 1 FROM voting_cards c WHERE c.session_id=s.id) OR NOT EXISTS(SELECT 1 FROM voting_participants p WHERE p.session_id=s.id)`)) throw new Error('Empty voting setup');
      if (invalid(`SELECT 1 FROM voting_participants p LEFT JOIN voting_ballots b ON b.session_id=p.session_id AND b.account_id=p.account_id GROUP BY p.session_id,p.account_id HAVING coalesce(sum(b.count),0)>p.allowance`)) throw new Error('Overspent voting allowance');
      if (invalid(`SELECT 1 FROM voting_ballots b JOIN voting_sessions s ON s.id=b.session_id JOIN voting_cards c ON c.session_id=b.session_id AND c.card_id=b.card_id JOIN voting_participants p ON p.session_id=b.session_id AND p.account_id=b.account_id WHERE s.state<>'active' OR c.available<>1 OR b.generation<>c.generation OR p.joined<>1`)) throw new Error('Invalid voting ballot binding');
      if (invalid(`SELECT 1 FROM voting_results r JOIN voting_sessions s ON s.id=r.session_id WHERE s.state<>'ended'`)) throw new Error('Premature voting result');
      if (invalid(`SELECT 1 FROM voting_cards c JOIN voting_sessions s ON s.id=c.session_id LEFT JOIN voting_results r ON r.session_id=c.session_id AND r.card_id=c.card_id WHERE s.state='ended' AND c.available=1 AND r.card_id IS NULL`)) throw new Error('Incomplete voting results');
      for (const row of database.prepare('SELECT * FROM voting_receipts').iterate() as Iterable<{ board_id: string; doc_id: string; operation_id: string; digest: string; result_json: string }>) {
        if (!bounded(row.result_json,1024) || !/^[a-f0-9]{64}$/.test(row.digest)) throw new Error('Invalid voting receipt');
        const result = json(row.result_json);
        if (result?.acknowledged === false) {
          if (Object.keys(result).sort().join(',') !== 'acknowledged,code,operationId' || result.operationId !== row.operation_id || result.code !== 'VOTING_NOT_APPLIED' ||
            !database.prepare('SELECT 1 FROM boards WHERE id=? AND content_doc_id=?').get(row.board_id,row.doc_id)) throw new Error('Invalid rejected voting receipt');
          continue;
        }
        if (!result || Object.keys(result).sort().join(',') !== 'acknowledged,operationId,sessionId' || result.acknowledged !== true || result.operationId !== row.operation_id || !bounded(result.sessionId,256) ||
          !database.prepare('SELECT 1 FROM voting_sessions WHERE board_id=? AND doc_id=? AND id=?').get(row.board_id,row.doc_id,result.sessionId)) throw new Error('Invalid voting receipt result');
      }
    }
    if (databaseVersion >= 13) {
      for (const definition of timerSchemaV13.split(';').filter(sql => sql.trim())) {
        const name = /CREATE TABLE (\w+)/.exec(definition)![1]!;
        const stored = database.prepare("SELECT sql FROM sqlite_schema WHERE type='table' AND name=?").get(name) as { sql: string } | undefined;
        if (!stored || normalizedSql(stored.sql) !== normalizedSql(definition)) throw new Error('Unsupported timer schema');
      }
      for (const row of database.prepare('SELECT * FROM board_timers').iterate() as Iterable<{ board_id: string; timer_id: string; revision: number; state: string; original_duration_ms: number; remaining_ms: number; ends_at: number | null; updated_at: number }>) {
        if (![row.board_id, row.timer_id].every(value => bounded(value, 256)) || !Number.isSafeInteger(row.revision) || row.revision < 1 ||
          !Number.isSafeInteger(row.original_duration_ms) || row.original_duration_ms < 1000 || row.original_duration_ms > 86400000 ||
          !Number.isSafeInteger(row.remaining_ms) || row.remaining_ms < 0 || row.remaining_ms > 86400000 ||
          !Number.isSafeInteger(row.updated_at) || row.updated_at < 0 ||
          (row.state === 'running' ? !Number.isSafeInteger(row.ends_at) || row.ends_at! <= row.updated_at || row.ends_at! - row.updated_at > 86400000 : row.ends_at !== null) ||
          !['running', 'paused', 'stopped', 'expired'].includes(row.state) || (['stopped', 'expired'].includes(row.state) && row.remaining_ms !== 0)) throw new Error('Invalid timer');
      }
      for (const row of database.prepare('SELECT * FROM board_timer_receipts').iterate() as Iterable<{ board_id: string; account_id: string; tab_id: string; operation_id: string; epoch: string; digest: string; result_json: string }>) {
        const result = json(row.result_json);
        const timer = database.prepare('SELECT revision FROM board_timers WHERE board_id=?').get(row.board_id) as { revision: number } | undefined;
        if (![row.board_id, row.account_id, row.tab_id, row.operation_id, row.epoch].every(value => bounded(value, 256)) || !/^[a-f0-9]{64}$/.test(row.digest) ||
          !timer || result?.acknowledged !== true || result.operationId !== row.operation_id || result.epoch !== row.epoch ||
          !Number.isSafeInteger(result.revision) || result.revision < 1 || result.revision > timer.revision || !bounded(result.timer?.id, 256) ||
          !Number.isSafeInteger(result.serverNow) || result.serverNow < 0 || !['running', 'paused', 'stopped', 'expired'].includes(result.timer.state) ||
          !Number.isSafeInteger(result.timer.originalDurationMs) || result.timer.originalDurationMs < 1000 || result.timer.originalDurationMs > 86400000 ||
          !Number.isSafeInteger(result.timer.remainingMs) || result.timer.remainingMs < 0 || result.timer.remainingMs > 86400000) throw new Error('Invalid timer receipt');
      }
    }
    if (databaseVersion >= 12) {
      for (const definition of commentSchemaV12.split(';').filter(sql => sql.trim())) {
        const name = /CREATE TABLE (\w+)/.exec(definition)![1]!;
        const stored = database.prepare("SELECT sql FROM sqlite_schema WHERE type='table' AND name=?").get(name) as { sql: string } | undefined;
        if (!stored || normalizedSql(stored.sql) !== normalizedSql(definition)) throw new Error('Unsupported comment schema');
      }
      const recoveredThreads = new Map<string, string>();
      for (const operation of database.prepare("SELECT member_id,result FROM operations WHERE status='completed'").iterate() as Iterable<{ member_id: string; result: string }>) {
        const result = json(operation.result); const recovery = result?.commentRecovery;
        if (recovery === undefined) continue;
        if (recovery?.schemaVersion !== 1 || !['partial', 'complete', 'unavailable'].includes(recovery.coverage) || !Number.isSafeInteger(recovery.capturedRevision) || recovery.capturedRevision < 0 || !Number.isSafeInteger(recovery.acknowledgedCount) || recovery.acknowledgedCount < 0 || recovery.acknowledgedCount > 10000 || !Array.isArray(recovery.threadIds) || recovery.threadIds.length > 10000 || new Set(recovery.threadIds).size !== recovery.threadIds.length || (recovery.sourceVerifiedFor !== null && recovery.sourceVerifiedFor !== operation.member_id)) throw new Error('Invalid recovered comment coverage');
        for (const id of recovery.threadIds) {
          const thread = database.prepare('SELECT board_id FROM comment_threads WHERE id=?').get(id) as { board_id: string } | undefined;
          if (!bounded(id, 256) || thread?.board_id !== result.summary?.id || recoveredThreads.has(id)) throw new Error('Invalid recovered comment binding');
          recoveredThreads.set(id, recovery.coverage);
        }
      }
      for (const thread of database.prepare('SELECT * FROM comment_threads').iterate() as Iterable<{ id: string; board_id: string; doc_id: string; entity_id: string; version: number; resolved: number; created_at: number }>) {
        const board = database.prepare('SELECT content_doc_id FROM boards WHERE id=?').get(thread.board_id) as { content_doc_id: string } | undefined;
        if (![thread.id, thread.board_id, thread.doc_id, thread.entity_id].every(value => bounded(value, 256)) || board?.content_doc_id !== thread.doc_id || !Number.isSafeInteger(thread.version) || thread.version < 1 || ![0, 1].includes(thread.resolved) || !Number.isSafeInteger(thread.created_at) || thread.created_at < 0) throw new Error('Invalid comment thread');
        const revision = database.prepare('SELECT revision FROM comment_revisions WHERE board_id=?').get(thread.board_id) as { revision: number } | undefined;
        const sequence = database.prepare('SELECT count(*) AS n,min(sequence) AS first,max(sequence) AS last FROM comment_messages WHERE thread_id=?').get(thread.id) as { n: number; first: number; last: number };
        const partial = recoveredThreads.get(thread.id) === 'partial';
        if (!revision || revision.revision < 1 || (!partial && (sequence.n < 1 || sequence.first !== 1 || sequence.last !== sequence.n)) || (partial && sequence.n > 0 && (!Number.isSafeInteger(sequence.first) || sequence.first < 1 || sequence.last < sequence.first || sequence.last < sequence.n))) throw new Error('Invalid comment sequence or revision');
      }
      for (const row of database.prepare('SELECT * FROM comment_messages').iterate() as Iterable<{ id: string; thread_id: string; body: string; sequence: number; version: number; tombstone: number; origin_author_json: string; created_at: number; updated_at: number }>) {
        const author = json(row.origin_author_json);
        if (![row.id, row.thread_id].every(value => bounded(value, 256)) || typeof row.body !== 'string' || Buffer.byteLength(row.body, 'utf8') > 16384 || (!row.tombstone && !row.body.trim()) || !Number.isSafeInteger(row.sequence) || row.sequence < 1 || !Number.isSafeInteger(row.version) || row.version < 1 || ![0, 1].includes(row.tombstone) || !(author === null && recoveredThreads.has(row.thread_id) || bounded(author?.name)) || !Number.isSafeInteger(row.created_at) || !Number.isSafeInteger(row.updated_at) || row.created_at < 0 || row.updated_at < row.created_at || (row.tombstone === 1 && row.body !== '')) throw new Error('Invalid comment message');
      }
      for (const row of database.prepare('SELECT * FROM comment_receipts').iterate() as Iterable<{ board_id: string; account_id: string; tab_id: string; operation_id: string; epoch: string; doc_id: string; entity_id: string; digest: string; result_json: string }>) {
        const result = json(row.result_json);
        if (![row.board_id, row.account_id, row.tab_id, row.operation_id, row.epoch, row.doc_id, row.entity_id].every(value => bounded(value, 256)) || !/^[a-f0-9]{64}$/.test(row.digest) || result?.operationId !== row.operation_id) throw new Error('Invalid comment receipt');
        if (result.rejected === true) {
          const board = database.prepare('SELECT content_doc_id FROM boards WHERE id=?').get(row.board_id) as { content_doc_id: string } | undefined;
          if (result.acknowledged !== false || !['COMMENT_CANCELLED', 'COMMENT_MESSAGE_UNAVAILABLE', 'COMMENT_AUTHOR_REQUIRED', 'COMMENT_VERSION_CONFLICT', 'COMMENT_THREAD_RESOLVED', 'COMMENT_THREAD_UNAVAILABLE'].includes(result.code) || board?.content_doc_id !== row.doc_id || result.message !== undefined) throw new Error('Invalid rejected comment receipt');
          continue;
        }
        if (result.action === 'resolve' || result.action === 'reopen') {
          const thread = database.prepare('SELECT * FROM comment_threads WHERE id=?').get(result.threadId) as { id: string; board_id: string; doc_id: string; entity_id: string; version: number; resolved: number } | undefined;
          const revision = database.prepare('SELECT revision FROM comment_revisions WHERE board_id=?').get(row.board_id) as { revision: number } | undefined;
          if (result.acknowledged !== true || result.message !== undefined || !thread || thread.board_id !== row.board_id || thread.doc_id !== row.doc_id || thread.entity_id !== row.entity_id || result.thread?.id !== thread.id || !Number.isSafeInteger(result.thread.version) || result.thread.version < 1 || result.thread.version > thread.version || result.thread.resolved !== (result.action === 'resolve' ? 1 : 0) || (result.thread.version === thread.version && result.thread.resolved !== thread.resolved) || !revision || !Number.isSafeInteger(result.revision) || result.revision < 1 || result.revision > revision.revision) throw new Error('Invalid thread lifecycle receipt');
          continue;
        }
        if (result.acknowledged !== true || !bounded(result.message?.id, 256)) throw new Error('Invalid comment receipt');
        const thread = database.prepare('SELECT * FROM comment_threads WHERE id=?').get(result.threadId) as { id: string; board_id: string; doc_id: string; entity_id: string } | undefined;
        const message = database.prepare('SELECT * FROM comment_messages WHERE id=?').get(result.message.id) as { thread_id: string; sequence: number; version: number; body: string; tombstone: number; origin_author_json: string; created_at: number } | undefined;
        const revision = database.prepare('SELECT revision FROM comment_revisions WHERE board_id=?').get(row.board_id) as { revision: number } | undefined;
        if (!thread || thread.board_id !== row.board_id || thread.doc_id !== row.doc_id || thread.entity_id !== row.entity_id || !message || message.thread_id !== thread.id || result.message.threadId !== thread.id || result.message.sequence !== message.sequence ||
            !Number.isSafeInteger(result.revision) || result.revision < 1 || !revision || result.revision > revision.revision || !Number.isSafeInteger(result.message.version) || result.message.version < 1 || result.message.version > message.version ||
            result.message.createdAt !== message.created_at || JSON.stringify(result.message.author) !== JSON.stringify(json(message.origin_author_json)) || typeof result.message.deleted !== 'boolean' || typeof result.message.body !== 'string' || Buffer.byteLength(result.message.body, 'utf8') > 16384 ||
            (result.message.version === message.version && (result.message.body !== message.body || result.message.deleted !== (message.tombstone === 1)))) throw new Error('Invalid comment receipt binding');
      }
      for (const row of database.prepare('SELECT revision FROM comment_revisions').iterate() as Iterable<{ revision: number }>) if (!Number.isSafeInteger(row.revision) || row.revision < 0) throw new Error('Invalid comment revision');
      for (const row of database.prepare('SELECT c.companion_json,s.root,s.content,s.manifest FROM comment_import_staging c JOIN import_staging s USING(member_id,operation_id)').iterate() as Iterable<{ companion_json: string; root: Buffer | null; content: Buffer | null; manifest: string }>) {
        if (Buffer.byteLength(row.companion_json, 'utf8') > 10 * 1024 * 1024) throw new Error('Invalid comment staging');
        const retained = JSON.parse(row.companion_json);
        let companion = retained;
        if (retained?.envelope) {
          if (JSON.stringify(Object.keys(retained).sort()) !== JSON.stringify(['anchorMap', 'digest', 'envelope']) || !row.root || !row.content || !/^[a-f0-9]{64}$/.test(retained.digest)) throw new Error('Invalid comment staging');
          const doc = new Y.Doc();
          try { Y.applyUpdate(doc, row.content); companion = validateRecoveredComments(retained.envelope, retained.anchorMap, doc); } finally { doc.destroy(); }
          const payload = { root: row.root.toString('base64'), content: row.content.toString('base64'), manifest: JSON.parse(row.manifest), commentEnvelope: companion, anchorMap: retained.anchorMap };
          if (createHash('sha256').update(JSON.stringify(payload)).digest('hex') !== retained.digest) throw new Error('Invalid comment staging digest');
        } else if (Buffer.byteLength(row.companion_json, 'utf8') > 8 * 1024 * 1024) throw new Error('Invalid comment staging');
        if (companion?.schemaVersion !== 1 || !Array.isArray(companion.threads) || companion.threads.length > 10000) throw new Error('Invalid comment staging');
        // The recovery parser owns the complete envelope contract. Backups also enforce
        // the aggregate bounds on retained acknowledged thread snapshots.
        let messages = 0;
        for (const thread of companion.threads) {
          if (!thread || !Array.isArray(thread.messages)) throw new Error('Invalid comment staging');
          messages += thread.messages.length;
          if (messages > 10000) throw new Error('Invalid comment staging');
          for (const message of thread.messages) if (!message || typeof message.body !== 'string' || Buffer.byteLength(message.body, 'utf8') > 16384) throw new Error('Invalid comment staging');
        }
      }
    }
    if (databaseVersion >= 10) for (const receipt of database.prepare('SELECT * FROM document_receipts').iterate() as Iterable<{ board_id: string; account_id: string; tab_id: string; operation_id: string; doc_id: string; digest: string; previous_revision: number; revision: number }>) {
      if (![receipt.board_id, receipt.account_id, receipt.tab_id, receipt.operation_id, receipt.doc_id].every(value => bounded(value, 256)) || !/^[a-f0-9]{64}$/.test(receipt.digest) || !Number.isSafeInteger(receipt.previous_revision) || receipt.previous_revision < 1 || !Number.isSafeInteger(receipt.revision) || receipt.revision < receipt.previous_revision || receipt.revision > receipt.previous_revision + 1) throw new Error('Invalid document receipt');
      const board = database.prepare('SELECT root_doc_id,content_doc_id,revision FROM boards WHERE id=?').get(receipt.board_id) as { root_doc_id: string; content_doc_id: string; revision: number } | undefined;
      if (!board || ![board.root_doc_id, board.content_doc_id].includes(receipt.doc_id) || receipt.revision > board.revision) throw new Error('Invalid receipt binding');
    }
    const epoch = readRecoveryEpoch(database);
    if (databaseVersion >= 11) for (const property of database.prepare('SELECT * FROM document_action_properties').iterate() as Iterable<{ board_id: string; account_id: string; tab_id: string; action_id: string; object_id: string; property: string; revision: number }>) {
      if (![property.board_id, property.account_id, property.tab_id, property.object_id, property.property].every(value => bounded(value, 256)) ||
        !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(property.action_id) || !Number.isSafeInteger(property.revision) || property.revision < 1) throw new Error('Invalid history provenance');
      const board = database.prepare('SELECT revision FROM boards WHERE id=?').get(property.board_id) as { revision: number } | undefined;
      if (!board || property.revision > board.revision || !database.prepare('SELECT 1 FROM members WHERE id=?').get(property.account_id)) throw new Error('Invalid history binding');
    }
    if ((database.prepare('SELECT count(*) AS n FROM recovery_state').get() as { n: number }).n !== 1) throw new Error('Invalid recovery state');
    const exists = (table: string, id: string) => !!database!.prepare(`SELECT 1 FROM ${table} WHERE id=?`).get(id);
    for (const member of database.prepare('SELECT * FROM members').iterate() as Iterable<{ id: string; issuer: string; subject: string; email: string; canonical_email: string; display_name: string; system_role: string; email_history: string }>) {
      if (![member.id, member.issuer, member.subject, member.email, member.canonical_email, member.display_name].every(value => bounded(value)) || !['member', 'viewer'].includes(member.system_role) || !Array.isArray(json(member.email_history))) throw new Error('Invalid member');
    }
    let documents = 0;
    for (const board of database.prepare('SELECT * FROM boards').iterate() as Iterable<BoardRow>) {
      if (databaseVersion >= 10 && ![0, 1].includes((board as BoardRow & { live_enabled: number }).live_enabled)) throw new Error('Invalid collaboration state');
      if (![board.id, board.root_doc_id, board.content_doc_id, board.title].every(value => bounded(value)) || board.root_doc_id === board.content_doc_id || !exists('members', board.owner_id) || !Number.isSafeInteger(board.revision) || board.revision < 1) throw new Error('Invalid board');
      const rows = database.prepare('SELECT doc_id,update_bytes FROM board_documents WHERE board_id=?').all(board.id) as { doc_id: string; update_bytes: Buffer }[];
      if (rows.length !== 2 || !rows.some(row => row.doc_id === board.root_doc_id) || !rows.some(row => row.doc_id === board.content_doc_id)) throw new Error('Invalid document bindings');
      for (const row of rows) {
        const keys = validateStoredDocument(row.update_bytes, board, row.doc_id); documents++;
        for (const key of keys) if (!database.prepare('SELECT 1 FROM board_blobs WHERE board_id=? AND blob_key=?').get(board.id, key)) throw new Error('Missing image');
      }
      const imageBytes = (database.prepare('SELECT coalesce(sum(length(bytes)),0) AS n FROM board_blobs WHERE board_id=?').get(board.id) as { n: number }).n;
      if (imageBytes > IMAGE_LIMITS.boardBytes) throw new Error('Image quota exceeded');
    }
    for (const row of database.prepare('SELECT * FROM board_blobs').iterate() as Iterable<{ board_id: string; bytes: Buffer; mime: string; blob_key: string; hash: string }>) {
      if (!exists('boards', row.board_id)) throw new Error('Invalid image association'); validateStoredImage(row.bytes, row.mime, row.blob_key, row.hash);
    }
    for (const row of database.prepare('SELECT * FROM board_thumbnails').iterate() as Iterable<{ board_id: string; bytes: Buffer; mime: string }>) {
      if (!exists('boards', row.board_id) || row.mime !== 'image/png' || row.bytes.length > 512 * 1024) throw new Error('Invalid thumbnail'); validateImageBytes(row.bytes, row.mime);
    }
    for (const table of ['board_grants', 'pending_grants']) for (const row of database.prepare(`SELECT * FROM ${table}`).iterate() as Iterable<{ board_id: string; member_id?: string; issuer?: string; canonical_email?: string; role: string; revision: number }>) {
      if (!exists('boards', row.board_id) || !['editor', 'viewer'].includes(row.role) || !Number.isSafeInteger(row.revision) || row.revision < 1 || (table === 'board_grants' ? !exists('members', row.member_id!) : !bounded(row.issuer) || !bounded(row.canonical_email))) throw new Error('Invalid grant');
    }
    for (const row of database.prepare('SELECT * FROM operations').iterate() as Iterable<{ member_id: string; operation_id: string; board_id: string; kind: string; status: string; result: string }>) {
      if (!exists('members', row.member_id) || !bounded(row.operation_id, 128) || !bounded(row.board_id, 256) || !['staging', 'completed'].includes(row.status)) throw new Error('Invalid receipt');
      const value = json(row.result);
      if (!value || typeof value !== 'object') throw new Error('Invalid receipt result');
      const knownBoard = (id: string) => exists('boards', id) || !!database!.prepare("SELECT 1 FROM operations WHERE kind='delete' AND status='completed' AND board_id=?").get(id);
      if (row.status === 'completed' && row.kind !== 'delete' && !(isTemplateBoardKind(row.kind) && value.acknowledged === false) && !knownBoard((row.kind === 'duplicate' || isRecoveryForkKind(row.kind)) ? value.summary?.id : row.board_id)) throw new Error('Missing receipt resource');
      if (row.kind === 'delete') { if (value.deleted !== true || value.boardId !== row.board_id) throw new Error('Invalid deletion receipt'); }
      else if (['create', 'rename', 'import'].includes(row.kind)) { if (value.summary?.id !== row.board_id) throw new Error('Invalid board receipt'); }
      else if (row.kind === 'duplicate' || isRecoveryForkKind(row.kind)) {
        // A duplicate receipt records its source board separately from the destination descriptor.
        if (!bounded(value.summary?.id, 256) || !bounded(value.rootDocId, 256) || !bounded(value.contentDocId, 256) || value.rootDocId === value.contentDocId) throw new Error('Invalid duplicate receipt');
      }
      else {
        const kind = json(row.kind);
        if (Array.isArray(kind) && kind[0] === 'template-board') {
          if (kind.length !== 5 || !/^[0-9a-f-]{36}$/.test(kind[1]) || !bounded(kind[2],128) || !Number.isSafeInteger(kind[3]) || kind[3] < 1 || !/^[a-f0-9]{64}$/.test(kind[4])) throw new Error('Invalid template board identity');
          if (row.status === 'completed') {
            if (value.operationId !== row.operation_id || !(value.acknowledged === true && value.boardId === row.board_id && value.epoch === kind[1] && Object.keys(value).sort().join(',') === 'acknowledged,boardId,epoch,operationId' || value.acknowledged === false && ['TEMPLATE_NOT_APPLIED','TEMPLATE_STAGE_EXPIRED'].includes(value.code) && Object.keys(value).sort().join(',') === 'acknowledged,code,operationId')) throw new Error('Invalid template board outcome');
          } else if (value.summary?.id !== row.board_id) throw new Error('Invalid template board stage receipt');
        } else if (Array.isArray(kind) && kind[0] === 'template-insert') {
          if (kind.length !== 7 || kind[1] !== row.board_id || !bounded(kind[2],128) || !/^[0-9a-f-]{36}$/.test(kind[3]) || !bounded(kind[4],128) ||
            !Number.isSafeInteger(kind[5]) || kind[5] < 1 || !/^[a-f0-9]{64}$/.test(kind[6]) || row.status !== 'completed' || value.operationId !== row.operation_id ||
            !(value.acknowledged === false && value.code === 'TEMPLATE_NOT_APPLIED' || value.acknowledged === true && Array.isArray(value.ids) && value.ids.length > 0 && value.ids.length <= 10000 && new Set(value.ids).size === value.ids.length && value.ids.every((id: unknown) => bounded(id,128)) && Number.isSafeInteger(value.previousRevision) && value.previousRevision >= 1 && value.revision === value.previousRevision + 1)) throw new Error('Invalid insertion receipt');
        } else if (!Array.isArray(kind) || kind[0] !== 'grant') throw new Error('Unknown receipt');
      }
      // Receipts can outlive deleted boards; their member and recorded resource binding remain checked.
    }
    for (const stage of database.prepare('SELECT * FROM import_staging').iterate() as Iterable<{ member_id: string; operation_id: string; source_id: string | null; descriptor: string; manifest: string; root: Buffer | null; content: Buffer | null }>) {
      const descriptor = json(stage.descriptor); const manifest = json(stage.manifest);
      const receipt = database.prepare("SELECT kind,board_id FROM operations WHERE member_id=? AND operation_id=? AND status='staging'").get(stage.member_id, stage.operation_id) as { kind: string; board_id: string } | undefined;
      if (!exists('members', stage.member_id) || !receipt || receipt.board_id !== ((receipt.kind === 'duplicate' || isRecoveryForkKind(receipt.kind)) ? stage.source_id : descriptor.summary?.id) || descriptor.summary?.accountId !== stage.member_id || !Array.isArray(manifest) || manifest.length > 10000 || !manifest.every(key => typeof key === 'string' && validBlobKey(key)) || new Set(manifest).size !== manifest.length) throw new Error('Invalid staged references');
      if (isTemplateBoardKind(receipt.kind)) {
        const source = descriptor.templateBinding; const kind = json(receipt.kind);
        if (!source || source.templateId !== kind[2] || source.templateRevision !== kind[3] || source.digest !== kind[4] || descriptor.recoveryEpoch !== kind[1] || !/^[a-f0-9]{64}$/.test(source.sourceDigest) || !Number.isSafeInteger(source.issuedAt) || source.issuedAt < 0 || stage.source_id || (stage.content && (!Array.isArray(source.ids) || new Set(source.ids).size !== source.ids.length || !source.ids.every((id: unknown) => bounded(id,128))))) throw new Error('Invalid template board stage binding');
      }
      const binding = { root_doc_id: descriptor.rootDocId, content_doc_id: descriptor.contentDocId } as BoardRow;
      if (!bounded(binding.root_doc_id, 256) || !bounded(binding.content_doc_id, 256) || binding.root_doc_id === binding.content_doc_id || (!!stage.root !== !!stage.content)) throw new Error('Invalid staged binding');
      if (stage.root && stage.content) { validateStoredDocument(stage.root, binding, binding.root_doc_id); for (const key of validateStoredDocument(stage.content, binding, binding.content_doc_id)) if (!manifest.includes(key)) throw new Error('Invalid staged image reference'); }
      let size = 0;
      for (const image of database.prepare('SELECT * FROM import_staging_blobs WHERE member_id=? AND operation_id=?').iterate(stage.member_id, stage.operation_id) as Iterable<{ bytes: Buffer; mime: string; blob_key: string }>) { if (!manifest.includes(image.blob_key)) throw new Error('Invalid staged image'); validateStoredImage(image.bytes, image.mime, image.blob_key); size += image.bytes.length; }
      if (size > IMAGE_LIMITS.boardBytes) throw new Error('Staged quota exceeded');
    }
    const count = (table: string) => (database!.prepare(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n;
    if (count('board_documents') !== documents) throw new Error('Unbound document');
    return { databaseVersion, epoch, counts: { boards: count('boards'), documents, images: count('board_blobs'), grants: count('board_grants'), pendingGrants: count('pending_grants'), members: count('members'), receipts: count('operations'), stagedImports: count('import_staging'), stagedImages: count('import_staging_blobs'), thumbnails: count('board_thumbnails'), ...(databaseVersion >= 10 ? { documentReceipts: count('document_receipts') } : {}), ...(databaseVersion >= 11 ? { historyProperties: count('document_action_properties') } : {}), ...(databaseVersion >= 12 ? Object.fromEntries(commentTables.map(table => [table, count(table)])) : {}), ...(databaseVersion >= 13 ? Object.fromEntries(timerTables.map(table => [table, count(table)])) : {}), ...(databaseVersion >= 14 ? Object.fromEntries(votingTables.map(table => [table, count(table)])) : {}), ...(databaseVersion >= 15 ? Object.fromEntries(templateTables.map(table => [table, count(table)])) : {}) } };
  } catch { throw new Error('Backup database validation failed'); }
  finally { database?.close(); }
}
