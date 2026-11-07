import { createHash, randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import * as Y from 'yjs';
import type { AuthConfig } from '../app.js';
import { currentSession, requireMutation } from '../auth/session-store.js';
import { runMigrations, type AccountDatabase } from '../storage/database.js';
import { readRecoveryEpoch, requireRecoveryEpoch } from '../storage/recovery-state.js';
import { requireBoardCapability } from './routes.js';
import { votingCards, votingIdentity } from './voting-eligibility.js';
import type { BeforeCommit } from './documents.js';

export const votingSchemaV14 = `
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
export function migrateVoting(database: AccountDatabase) { runMigrations(database, [{ version: 14, sql: votingSchemaV14 }]); }
/** Called only inside the native document SQL transaction, after admission succeeds. */
export function commitVotingAvailability(database: AccountDatabase, boardId: string, docId: string, before: ReadonlySet<string>, after: ReadonlySet<string>) {
  const session = database.prepare('SELECT s.id,s.state FROM voting_board_state b JOIN voting_sessions s ON s.id=b.session_id WHERE b.board_id=? AND s.doc_id=?').get(boardId,docId) as { id: string; state: string } | undefined;
  if (!session) return;
  const cards = database.prepare('SELECT card_id,available FROM voting_cards WHERE session_id=?').all(session.id) as { card_id: string; available: number }[];
  const resultIds = session.state === 'ended' ? new Set((database.prepare('SELECT card_id FROM voting_results WHERE session_id=?').all(session.id) as { card_id: string }[]).map(row => row.card_id)) : undefined;
  const changed = cards.filter(card => (!resultIds || resultIds.has(card.card_id)) && before.has(card.card_id) !== after.has(card.card_id) && card.available !== Number(after.has(card.card_id)));
  if (!changed.length) return;
  const affected = new Set<string>();
  for (const card of changed) {
    database.prepare('UPDATE voting_cards SET available=?,generation=generation+1 WHERE session_id=? AND card_id=?').run(Number(after.has(card.card_id)),session.id,card.card_id);
    if (session.state === 'active' && !after.has(card.card_id)) {
      const voters = database.prepare('SELECT account_id FROM voting_ballots WHERE session_id=? AND card_id=?').all(session.id,card.card_id) as { account_id: string }[];
      voters.forEach(voter => affected.add(voter.account_id));
      database.prepare('DELETE FROM voting_ballots WHERE session_id=? AND card_id=?').run(session.id,card.card_id);
    }
  }
  for (const accountId of affected) database.prepare('UPDATE voting_participants SET private_revision=private_revision+1 WHERE session_id=? AND account_id=?').run(session.id,accountId);
  database.prepare('UPDATE voting_sessions SET public_revision=public_revision+1 WHERE id=?').run(session.id);
  database.prepare('UPDATE voting_board_state SET public_revision=public_revision+1 WHERE board_id=?').run(boardId);
}
type Start = { action: 'start'; boardId: string; docId: string; epoch: string; tabId: string; operationId: string; expectedRevision: number;
  cardIds: string[]; participants: { accountId: string; allowance: number }[] };
const id = votingIdentity;
function validStart(value: unknown): value is Start {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const v = value as Start;
  return Object.keys(v).sort().join(',') === ['action','boardId','docId','epoch','tabId','operationId','expectedRevision','cardIds','participants'].sort().join(',') &&
    v.action === 'start' && [v.boardId,v.docId,v.epoch,v.tabId,v.operationId].every(id) && Number.isSafeInteger(v.expectedRevision) && v.expectedRevision >= 0 &&
    Array.isArray(v.cardIds) && v.cardIds.length > 0 && v.cardIds.every(id) && new Set(v.cardIds).size === v.cardIds.length &&
    Array.isArray(v.participants) && v.participants.length > 0 && v.participants.every(p => p && Object.keys(p).sort().join(',') === 'accountId,allowance' && id(p.accountId) && Number.isSafeInteger(p.allowance) && p.allowance >= 1 && p.allowance <= 99) && new Set(v.participants.map(p => p.accountId)).size === v.participants.length;
}
type BallotAction = { action: 'join' | 'add' | 'remove'; boardId: string; docId: string; epoch: string; tabId: string; operationId: string; sessionId: string; expectedRevision: number; privateRevision: number; cardId?: string; generation?: number };
function validBallot(value: unknown): value is BallotAction {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const v = value as BallotAction;
  const keys = ['action','boardId','docId','epoch','tabId','operationId','sessionId','expectedRevision','privateRevision'];
  if (v.action !== 'join') keys.push('cardId','generation');
  return ['join','add','remove'].includes(v.action) && Object.keys(v).sort().join(',') === keys.sort().join(',') &&
    [v.boardId,v.docId,v.epoch,v.tabId,v.operationId,v.sessionId].every(id) &&
    Number.isSafeInteger(v.expectedRevision) && v.expectedRevision >= 0 && Number.isSafeInteger(v.privateRevision) && v.privateRevision >= 0 &&
    (v.action === 'join' || (id(v.cardId) && Number.isSafeInteger(v.generation) && v.generation! > 0));
}
type TerminalAction = { action: 'end' | 'cancel'; boardId: string; docId: string; epoch: string; tabId: string; operationId: string; sessionId: string; expectedRevision: number };
function validTerminal(value: unknown): value is TerminalAction {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const v = value as TerminalAction;
  return ['end','cancel'].includes(v.action) && Object.keys(v).sort().join(',') === ['action','boardId','docId','epoch','tabId','operationId','sessionId','expectedRevision'].sort().join(',') &&
    [v.boardId,v.docId,v.epoch,v.tabId,v.operationId,v.sessionId].every(id) && Number.isSafeInteger(v.expectedRevision) && v.expectedRevision >= 0;
}
function votingDigest(input: Start | BallotAction | TerminalAction) {
  const participants = input.action === 'start' ? [...input.participants].sort((a,b) => a.accountId < b.accountId ? -1 : a.accountId > b.accountId ? 1 : 0) : [];
  return createHash('sha256').update(JSON.stringify([input.action,input.boardId,input.docId,input.epoch,input.tabId,input.operationId,input.expectedRevision,input.action === 'start' ? [input.cardIds,participants.map(p => [p.accountId,p.allowance])] : [input.sessionId,'privateRevision' in input ? input.privateRevision : undefined,'cardId' in input ? input.cardId : undefined,'generation' in input ? input.generation : undefined]])).digest('hex');
}
function writers(database: AccountDatabase, boardId: string) {
  return database.prepare(`SELECT m.id AS accountId,m.display_name AS name FROM boards b JOIN members m ON
    m.id=b.owner_id OR (m.system_role='member' AND EXISTS(SELECT 1 FROM board_grants g WHERE g.board_id=b.id AND g.member_id=m.id AND g.role='editor'))
    WHERE b.id=? ORDER BY m.display_name,m.id`).all(boardId) as { accountId: string; name: string }[];
}
function nativeCards(database: AccountDatabase, boardId: string, docId: string, frozen: ReadonlySet<string> = new Set()) {
  const row = database.prepare('SELECT update_bytes FROM board_documents WHERE board_id=? AND doc_id=?').get(boardId,docId) as { update_bytes: Buffer } | undefined;
  if (!row) return null;
  const doc = new Y.Doc();
  try {
    Y.applyUpdate(doc,row.update_bytes);
    return votingCards(doc,frozen);
  } finally { doc.destroy(); }
}
export function votingSnapshot(database: AccountDatabase, boardId: string, accountId: string) {
  const current = database.prepare(`SELECT s.id,s.doc_id,s.state,b.public_revision FROM voting_board_state b JOIN voting_sessions s ON s.id=b.session_id AND s.board_id=b.board_id WHERE b.board_id=?`).get(boardId) as { id: string; doc_id: string; state: string; public_revision: number } | undefined;
  const own = current?.state === 'active' ? database.prepare('SELECT allowance,joined,private_revision FROM voting_participants WHERE session_id=? AND account_id=?').get(current.id,accountId) as { allowance: number; joined: number; private_revision: number } | undefined : undefined;
  const storedCards = current ? database.prepare('SELECT card_id AS id,label,generation,available FROM voting_cards WHERE session_id=? ORDER BY position').all(current.id) as { id: string; label: string; generation: number; available: number }[] : [];
  const native = current ? nativeCards(database,boardId,current.doc_id,new Set(storedCards.map(card => card.id))) : null;
  const counts = own?.joined ? database.prepare('SELECT card_id AS cardId,count FROM voting_ballots WHERE session_id=? AND account_id=? ORDER BY card_id').all(current!.id,accountId) as { cardId: string; count: number }[] : [];
  const totals = current?.state === 'ended' ? database.prepare('SELECT r.card_id AS id,r.total FROM voting_results r JOIN voting_cards c ON c.session_id=r.session_id AND c.card_id=r.card_id WHERE r.session_id=? ORDER BY r.total DESC,c.position').all(current.id) as { id: string; total: number }[] : [];
  let rank = 0;
  const results = totals.map((row,index) => {
    if (index === 0 || row.total !== totals[index-1]!.total) rank = index + 1;
    const card = storedCards.find(card => card.id === row.id)!;
    return { id: row.id, label: card.available ? native?.get(card.id)?.label ?? 'Card' : 'Deleted card', available: card.available, total: row.total, rank };
  });
  return { epoch: readRecoveryEpoch(database), revision: current?.public_revision ?? 0,
    session: current ? { id: current.id, docId: current.doc_id, state: current.state,
      cards: current.state === 'active' ? storedCards.map(card => ({ ...card, label: native?.get(card.id)?.label ?? card.label })) : [], ...(current.state === 'active' ? {} : { results }) } : null,
    invitation: own ? { allowance: own.allowance, joined: own.joined === 1, revision: own.private_revision, counts, remaining: own.allowance - counts.reduce((sum,row) => sum + row.count,0) } : null };
}
export function registerVotingRoutes(app: FastifyInstance, config: AuthConfig, database: AccountDatabase, now: () => number, beforeCommit?: BeforeCommit) {
  migrateVoting(database);
  app.get<{ Params: { boardId: string; operationId: string }; Querystring: { tabId: string; docId: string; epoch: string; digest: string } }>('/api/boards/:boardId/voting/receipts/:operationId', async (request,reply) => {
    reply.header('Cache-Control','no-store');
    const board = requireBoardCapability(database,request,reply,request.params.boardId,'read',now); if (!board) return;
    const { tabId,docId,epoch,digest } = request.query;
    if (![tabId,docId,epoch,request.params.operationId].every(id) || typeof digest !== 'string' || !/^[a-f0-9]{64}$/.test(digest)) return reply.code(400).send({ code: 'INVALID_VOTING_QUERY' });
    if (!requireRecoveryEpoch(database,request,reply)) return;
    if (docId !== board.content_doc_id || epoch !== readRecoveryEpoch(database)) return reply.code(409).send({ code: 'VOTING_SCOPE_CHANGED' });
    const row = database.prepare('SELECT digest,result_json FROM voting_receipts WHERE board_id=? AND account_id=? AND tab_id=? AND operation_id=? AND epoch=? AND doc_id=?').get(request.params.boardId,currentSession(database,request,now)!.accountId,tabId,request.params.operationId,epoch,docId) as { digest: string; result_json: string } | undefined;
    if (!row) return { status: 'unknown' };
    if (row.digest !== digest) return reply.code(409).send({ code: 'VOTING_INTENT_MISMATCH' });
    const result = JSON.parse(row.result_json); return { status: result.acknowledged ? 'acknowledged' : 'rejected', result };
  });
  app.post<{ Params: { boardId: string } }>('/api/boards/:boardId/voting/reconcile', async (request,reply) => {
    reply.header('Cache-Control','no-store');
    if (!requireMutation(request,reply,config)) return;
    if (!validStart(request.body) && !validBallot(request.body) && !validTerminal(request.body)) return reply.code(400).send({ code: 'INVALID_VOTING_ACTION' });
    if (!requireRecoveryEpoch(database,request,reply)) return;
    const input = request.body, digest = votingDigest(input);
    return database.transaction(() => {
      const boardId = request.params.boardId;
      const board = requireBoardCapability(database,request,reply,boardId,'read',now); if (!board) return;
      if (input.boardId !== boardId || input.docId !== board.content_doc_id || input.epoch !== readRecoveryEpoch(database)) return reply.code(409).send({ code: 'VOTING_SCOPE_CHANGED' });
      const key = [boardId,currentSession(database,request,now)!.accountId,input.tabId,input.operationId,input.epoch];
      const row = database.prepare('SELECT digest,result_json FROM voting_receipts WHERE board_id=? AND account_id=? AND tab_id=? AND operation_id=? AND epoch=?').get(...key) as { digest: string; result_json: string } | undefined;
      if (row) {
        if (row.digest !== digest) return reply.code(409).send({ code: 'VOTING_INTENT_MISMATCH' });
        const result = JSON.parse(row.result_json); return { status: result.acknowledged ? 'acknowledged' : 'rejected', result };
      }
      const result = { acknowledged: false, operationId: input.operationId, code: 'VOTING_NOT_APPLIED' };
      database.prepare('INSERT INTO voting_receipts(board_id,account_id,tab_id,operation_id,epoch,doc_id,digest,result_json) VALUES(?,?,?,?,?,?,?,?)').run(...key,input.docId,digest,JSON.stringify(result));
      return { status: 'rejected', result };
    })();
  });
  app.get<{ Params: { boardId: string } }>('/api/boards/:boardId/voting', async (request,reply) => {
    reply.header('Cache-Control','no-store');
    if (!requireBoardCapability(database,request,reply,request.params.boardId,'read',now)) return;
    if (!requireRecoveryEpoch(database,request,reply)) return;
    return votingSnapshot(database,request.params.boardId,currentSession(database,request,now)!.accountId);
  });
  app.get<{ Params: { boardId: string } }>('/api/boards/:boardId/voting/participants', async (request,reply) => {
    reply.header('Cache-Control','no-store');
    if (!requireBoardCapability(database,request,reply,request.params.boardId,'write',now)) return;
    if (!requireRecoveryEpoch(database,request,reply)) return;
    return { participants: writers(database,request.params.boardId) };
  });
  app.post<{ Params: { boardId: string } }>('/api/boards/:boardId/voting/actions', {
    errorHandler(error, _request, reply) {
      if (error instanceof Error && 'code' in error && error.code === 'FST_ERR_CTP_BODY_TOO_LARGE') return reply.code(413).send({ code: 'VOTING_SETUP_TOO_LARGE' });
      throw error;
    },
  }, async (request,reply) => {
    reply.header('Cache-Control','no-store');
    if (!requireMutation(request,reply,config)) return;
    const boardId = request.params.boardId;
    if (!requireBoardCapability(database,request,reply,boardId,'write',now)) return;
    if (!validStart(request.body) && !validBallot(request.body) && !validTerminal(request.body)) return reply.code(400).send({ code: 'INVALID_VOTING_ACTION' });
    if (!requireRecoveryEpoch(database,request,reply)) return;
    const input = request.body, accountId = currentSession(database,request,now)!.accountId;
    const participants = input.action === 'start' ? [...input.participants].sort((a,b) => a.accountId < b.accountId ? -1 : a.accountId > b.accountId ? 1 : 0) : [];
    const digest = votingDigest(input);
    await beforeCommit?.();
    return database.transaction(() => {
      const board = requireBoardCapability(database,request,reply,boardId,'write',now); if (!board) return;
      if (input.boardId !== boardId || input.docId !== board.content_doc_id || input.epoch !== readRecoveryEpoch(database) || currentSession(database,request,now)?.accountId !== accountId) return reply.code(409).send({ code: 'VOTING_SCOPE_CHANGED' });
      const key = [boardId,accountId,input.tabId,input.operationId,input.epoch];
      const receipt = database.prepare('SELECT digest,result_json FROM voting_receipts WHERE board_id=? AND account_id=? AND tab_id=? AND operation_id=? AND epoch=?').get(...key) as { digest: string; result_json: string } | undefined;
      if (receipt) return receipt.digest === digest ? { ...JSON.parse(receipt.result_json), ...votingSnapshot(database,boardId,accountId) } : reply.code(409).send({ code: 'VOTING_INTENT_MISMATCH' });
      const current = votingSnapshot(database,boardId,accountId);
      if (input.action !== 'start') {
        if (current.session?.id !== input.sessionId || current.session.state !== 'active' || current.revision !== input.expectedRevision)
          return reply.code(409).send({ code: 'VOTING_VERSION_CONFLICT' });
        if (!('privateRevision' in input)) {
          if (input.action === 'end') database.prepare(`INSERT INTO voting_results(board_id,session_id,card_id,total)
            SELECT c.board_id,c.session_id,c.card_id,coalesce(sum(b.count),0) FROM voting_cards c LEFT JOIN voting_ballots b ON b.session_id=c.session_id AND b.card_id=c.card_id
            WHERE c.session_id=? AND c.available=1 GROUP BY c.card_id`).run(input.sessionId);
          database.prepare('DELETE FROM voting_ballots WHERE session_id=?').run(input.sessionId);
          database.prepare('UPDATE voting_sessions SET state=?,ended_at=?,public_revision=public_revision+1 WHERE id=?').run(input.action === 'end' ? 'ended' : 'canceled',now(),input.sessionId);
          database.prepare('UPDATE voting_board_state SET public_revision=public_revision+1 WHERE board_id=?').run(boardId);
          const result = { acknowledged: true, operationId: input.operationId, sessionId: input.sessionId };
          database.prepare('INSERT INTO voting_receipts(board_id,account_id,tab_id,operation_id,epoch,doc_id,digest,result_json) VALUES(?,?,?,?,?,?,?,?)').run(...key,input.docId,digest,JSON.stringify(result));
          return { ...result, ...votingSnapshot(database,boardId,accountId) };
        }
        const own = current.invitation;
        if (!own) return reply.code(403).send({ code: 'VOTING_NOT_INVITED' });
        if (own.revision !== input.privateRevision) return reply.code(409).send({ code: 'VOTING_VERSION_CONFLICT' });
        if (input.action === 'join') {
          if (own.joined) return reply.code(409).send({ code: 'VOTING_VERSION_CONFLICT' });
          database.prepare('UPDATE voting_participants SET joined=1,private_revision=private_revision+1 WHERE session_id=? AND account_id=?').run(input.sessionId,accountId);
        } else {
          if (!own.joined) return reply.code(409).send({ code: 'VOTING_JOIN_REQUIRED' });
          const card = current.session.cards.find(card => card.id === input.cardId);
          const native = nativeCards(database,boardId,input.docId,new Set(current.session.cards.map(card => card.id)));
          if (!card || !card.available || card.generation !== input.generation || !native?.has(card.id))
            return reply.code(409).send({ code: 'VOTING_CARD_CHANGED' });
          const previous = own.counts.find(row => row.cardId === card.id)?.count ?? 0;
          if (input.action === 'add' && own.remaining <= 0 || input.action === 'remove' && previous <= 0)
            return reply.code(409).send({ code: 'VOTING_ALLOWANCE_CONFLICT' });
          const count = previous + (input.action === 'add' ? 1 : -1);
          if (count === 0) database.prepare('DELETE FROM voting_ballots WHERE session_id=? AND account_id=? AND card_id=?').run(input.sessionId,accountId,card.id);
          else database.prepare('INSERT INTO voting_ballots(board_id,session_id,card_id,account_id,count,generation) VALUES(?,?,?,?,?,?) ON CONFLICT(session_id,card_id,account_id) DO UPDATE SET count=excluded.count,generation=excluded.generation').run(boardId,input.sessionId,card.id,accountId,count,card.generation);
          database.prepare('UPDATE voting_participants SET private_revision=private_revision+1 WHERE session_id=? AND account_id=?').run(input.sessionId,accountId);
        }
        const result = { acknowledged: true, operationId: input.operationId, sessionId: input.sessionId };
        database.prepare('INSERT INTO voting_receipts(board_id,account_id,tab_id,operation_id,epoch,doc_id,digest,result_json) VALUES(?,?,?,?,?,?,?,?)').run(...key,input.docId,digest,JSON.stringify(result));
        return { ...result, ...votingSnapshot(database,boardId,accountId) };
      }
      if (current.revision !== input.expectedRevision || current.session?.state === 'active') return reply.code(409).send({ code: 'VOTING_VERSION_CONFLICT' });
      const eligible = new Set(writers(database,boardId).filter(p => p.name.trim()).map(p => p.accountId));
      const candidates = nativeCards(database,boardId,input.docId);
      const invalidCardIds = input.cardIds.filter(id => !candidates?.has(id));
      const invalidParticipantIds = participants.filter(p => !eligible.has(p.accountId)).map(p => p.accountId);
      if (invalidCardIds.length || invalidParticipantIds.length) return reply.code(409).send({ code: 'VOTING_SETUP_CHANGED', invalidCardIds, invalidParticipantIds });
      const cards = input.cardIds.map(id => candidates!.get(id)!);
      const sessionId = randomUUID(), revision = current.revision + 1;
      database.prepare("INSERT INTO voting_sessions(id,board_id,doc_id,state,public_revision,created_at) VALUES(?,?,?,'active',?,?)").run(sessionId,boardId,input.docId,revision,now());
      database.prepare('INSERT INTO voting_board_state(board_id,session_id,public_revision) VALUES(?,?,?) ON CONFLICT(board_id) DO UPDATE SET session_id=excluded.session_id,public_revision=excluded.public_revision').run(boardId,sessionId,revision);
      cards.forEach((card,position) => database.prepare('INSERT INTO voting_cards(board_id,session_id,card_id,label,position,available,generation) VALUES(?,?,?,?,?,1,1)').run(boardId,sessionId,card.id,card.label,position));
      participants.forEach(p => database.prepare('INSERT INTO voting_participants(board_id,session_id,account_id,allowance) VALUES(?,?,?,?)').run(boardId,sessionId,p.accountId,p.allowance));
      const result = { acknowledged: true, operationId: input.operationId, sessionId };
      database.prepare('INSERT INTO voting_receipts(board_id,account_id,tab_id,operation_id,epoch,doc_id,digest,result_json) VALUES(?,?,?,?,?,?,?,?)').run(...key,input.docId,digest,JSON.stringify(result));
      return { ...result, ...votingSnapshot(database,boardId,accountId) };
    })();
  });
}
