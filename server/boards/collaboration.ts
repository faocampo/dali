import { votingSnapshot } from './voting.js';
import { timerSnapshot } from './timer.js';
import { createHash } from 'node:crypto';
import { registerCommentRoutes } from './comments.js';
import { PresenceRegistry, type PresenceIdentity } from './presence.js';
import { PresentationRegistry } from './presentation.js';
import type { FastifyInstance } from 'fastify';
import type { AuthConfig } from '../app.js';
import { runMigrations, type AccountDatabase } from '../storage/database.js';
import { requireMutation } from '../auth/session-store.js';
import { requireBoardCapability } from './routes.js';
import { documentBytes } from './documents.js';
import { initializeBackupSchedule, readRecoveryEpoch } from '../storage/recovery-state.js';
import * as Y from 'yjs';
import { nativeObjectIds, nativeReservationTargets } from './change-footprint.js';
import { acknowledgedAction, acknowledgedActions, historyEligible } from './history-provenance.js';

export { CollaborationBroker } from './reservations.js';
import { CollaborationBroker, type LiveConnection } from './reservations.js';

const semanticJson = (value: unknown): string => JSON.stringify(value, (_key, item: unknown) =>
  item && typeof item === 'object' && !Array.isArray(item)
    ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b))) : item);

/** Only movement of existing native shapes is admitted by the first tracer. */
export function movedShapeIds(before: import('yjs').Doc, after: import('yjs').Doc): string[] | null {
  const oldBlocks = before.getMap('blocks').toJSON() as Record<string, Record<string, unknown>>;
  const newBlocks = after.getMap('blocks').toJSON() as Record<string, Record<string, unknown>>;
  if (semanticJson(before.getMap('meta').toJSON()) !== semanticJson(after.getMap('meta').toJSON())) return null;
  if (Object.keys(oldBlocks).sort().join('\0') !== Object.keys(newBlocks).sort().join('\0')) return null;
  const changed: string[] = [];
  for (const [id, oldBlock] of Object.entries(oldBlocks)) {
    const newBlock = newBlocks[id]!;
    if (oldBlock['sys:flavour'] !== 'affine:surface') {
      if (semanticJson(oldBlock) !== semanticJson(newBlock)) return null;
      continue;
    }
    const oldElements = (oldBlock['prop:elements'] as { value?: Record<string, Record<string, unknown>> })?.value;
    const newElements = (newBlock['prop:elements'] as { value?: Record<string, Record<string, unknown>> })?.value;
    if (!oldElements || !newElements) return null;
    const boxMetadata = (block: Record<string, unknown>) => Object.fromEntries(Object.entries(block['prop:elements'] as Record<string, unknown>).filter(([key]) => key !== 'value'));
    if (semanticJson(boxMetadata(oldBlock)) !== semanticJson(boxMetadata(newBlock))) return null;
    const withoutElements = (block: Record<string, unknown>) => Object.fromEntries(Object.entries(block).filter(([key]) => key !== 'prop:elements'));
    if (semanticJson(withoutElements(oldBlock)) !== semanticJson(withoutElements(newBlock))) return null;
    if (Object.keys(oldElements).sort().join('\0') !== Object.keys(newElements).sort().join('\0')) return null;
    for (const [elementId, oldElement] of Object.entries(oldElements)) {
      const next = newElements[elementId]!;
      if (semanticJson(oldElement) === semanticJson(next)) continue;
      const withoutBounds = (element: Record<string, unknown>) => Object.fromEntries(Object.entries(element).filter(([key]) => key !== 'xywh'));
      if (oldElement.type !== 'shape' || semanticJson(withoutBounds(oldElement)) !== semanticJson(withoutBounds(next))) return null;
      let bounds: unknown;
      try { bounds = JSON.parse(next.xywh as string); } catch { return null; }
      if (!Array.isArray(bounds) || bounds.length !== 4 || !bounds.every(Number.isFinite) || bounds[2] <= 0 || bounds[3] <= 0) return null;
      changed.push(elementId);
    }
  }
  return changed;
}

export function registerCollaborationRoutes(app: FastifyInstance, config: AuthConfig, database: AccountDatabase, now: () => number, beforeCommit?: () => Promise<void>) {
  initializeBackupSchedule(database);
  runMigrations(database, [{ version: 10, sql: `
    ALTER TABLE boards ADD COLUMN live_enabled INTEGER NOT NULL DEFAULT 0 CHECK(live_enabled IN (0,1));
    CREATE TABLE document_receipts (
      board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
      account_id TEXT NOT NULL REFERENCES members(id), tab_id TEXT NOT NULL,
      operation_id TEXT NOT NULL, doc_id TEXT NOT NULL, digest TEXT NOT NULL,
      previous_revision INTEGER NOT NULL, revision INTEGER NOT NULL,
      PRIMARY KEY(board_id,account_id,tab_id,operation_id)
    );
  ` }, { version: 11, sql: `
    CREATE TABLE document_action_properties (
      board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
      account_id TEXT NOT NULL REFERENCES members(id), tab_id TEXT NOT NULL,
      action_id TEXT NOT NULL, object_id TEXT NOT NULL, property TEXT NOT NULL,
      revision INTEGER NOT NULL CHECK(revision>0),
      PRIMARY KEY(board_id,account_id,tab_id,action_id,object_id,property)
    );
    CREATE INDEX document_property_versions ON document_action_properties(board_id,object_id,revision);
  ` }]);
  const broker = new CollaborationBroker(now);
  registerCommentRoutes(app, config, database, now, broker, beforeCommit);
  // Reuse SQL compilation while reading current identity/access for every roster.
  const presenceIdentity = database.prepare(`SELECT m.display_name AS name,
      CASE WHEN b.owner_id=m.id THEN 'owner' WHEN m.system_role='viewer' THEN 'viewer' ELSE g.role END AS role
      FROM members m JOIN boards b ON b.id=? LEFT JOIN board_grants g ON g.board_id=b.id AND g.member_id=m.id
      WHERE m.id=? AND (b.owner_id=m.id OR g.member_id IS NOT NULL)`);
  const rosterIdentities = database.prepare(`SELECT m.id AS accountId, m.display_name AS name,
      CASE WHEN b.owner_id=m.id THEN 'owner' WHEN m.system_role='viewer' THEN 'viewer' ELSE g.role END AS role
      FROM members m JOIN json_each(?) active ON active.value=m.id
      JOIN boards b ON b.id=? LEFT JOIN board_grants g ON g.board_id=b.id AND g.member_id=m.id
      WHERE b.owner_id=m.id OR g.member_id IS NOT NULL`);
  const presence = new PresenceRegistry(broker, (boardId, accountId) =>
    presenceIdentity.get(boardId, accountId) as PresenceIdentity | undefined, now,
    (boardId, ids) => new Map((rosterIdentities.all(JSON.stringify(ids), boardId) as (PresenceIdentity & { accountId: string })[]).map(person => [person.accountId, person])));
  const connectionSessions = new WeakMap<LiveConnection, { sessionId: string; role: string }>();
  const liveSession = database.prepare('SELECT 1 FROM sessions WHERE id=? AND member_id=? AND expires_at>?');
  const presentation = new PresentationRegistry(broker, connection => {
    const bound = connectionSessions.get(connection);
    if (!bound || !liveSession.get(bound.sessionId, connection.accountId, now())) return undefined;
    const identity = presenceIdentity.get(connection.boardId, connection.accountId) as PresenceIdentity | undefined;
    return identity?.role === bound.role ? identity.role : undefined;
  }, now);
  app.addHook('onClose', async () => { presentation.dispose(); });
  const presenceSnapshot = (boardId: string) => {
    for (const connection of broker.list()) {
      if (connection.boardId !== boardId) continue;
      const bound = connectionSessions.get(connection);
      const identity = presenceIdentity.get(boardId, connection.accountId) as PresenceIdentity | undefined;
      if (!bound || !liveSession.get(bound.sessionId, connection.accountId, now()) || identity?.role !== bound.role)
        broker.disconnect(connection);
    }
    const participants = presence.roster(boardId);
    const presentationSnapshot = presentation.delivery(boardId);
    return { presence: participants, presentation: presentationSnapshot, presenceVersion: createHash('sha256').update(JSON.stringify([participants, presentationSnapshot])).digest('hex') };
  };
  const commentSnapshot = (boardId: string) => {
    const commentRevision = (database.prepare('SELECT revision FROM comment_revisions WHERE board_id=?').get(boardId) as { revision: number } | undefined)?.revision ?? 0;
    const threads = database.prepare('SELECT id,doc_id AS docId,entity_id AS entityId,version,resolved FROM comment_threads WHERE board_id=? ORDER BY id LIMIT 101').all(boardId);
    return { commentRevision, commentThreads: threads.slice(0, 100), commentReset: threads.length > 100 };
  };
  const polling = new WeakSet<LiveConnection>();
  type Params = { boardId: string };
  const bounded = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length <= 256;
  for (const action of ['start', 'confirm', 'join', 'leave', 'stop', 'cancel'] as const)
    app.post<{ Params: Params; Body: Record<string, unknown> }>(`/api/boards/:boardId/live/presentation/${action}`, {
      bodyLimit: 4096, onRequest: async (request, reply) => { requireMutation(request, reply, config, ['application/json']); },
    }, async (request, reply) => {
      const board = requireBoardCapability(database, request, reply, request.params.boardId, action === 'start' || action === 'confirm' ? 'write' : 'read', now); if (!board) return;
      const keys = action === 'start' || action === 'cancel' ? ['connectionId', 'attemptId'] :
        action === 'join' || action === 'leave' ? ['connectionId', 'presentationId', ...(request.body?.attemptId !== undefined ? ['attemptId'] : [])] : ['connectionId', 'attemptId', 'presentationId'];
      const body = request.body;
      if (!body || Object.keys(body).length !== keys.length || !keys.every(key => bounded(body[key]))) return reply.code(400).send({ code: 'INVALID_PRESENTATION' });
      presenceSnapshot(board.id);
      const connection = broker.find(body.connectionId as string, board.id, request.headers['x-dali-account'] as string);
      if (!connection || connectionSessions.get(connection)?.sessionId !== request.session.sessionId) return reply.code(409).send({ code: 'CONNECTION_EXPIRED' });
      try {
        broker.touch(connection);
        const attempt = body.attemptId as string, id = body.presentationId as string;
        const claim = action === 'start' ? presentation.start(connection, attempt) :
          action === 'confirm' ? presentation.confirm(connection, attempt, id) :
          action === 'join' ? presentation.join(connection, id, attempt) :
          action === 'leave' ? presentation.leave(connection, id, attempt) :
          action === 'stop' ? presentation.stop(connection, attempt, id) : presentation.cancel(connection, attempt);
        return { acknowledged: true, claim: claim ?? null, presentation: presentation.delivery(board.id) };
      } catch (error) { return reply.code(409).send({ code: error instanceof Error ? error.message : 'PRESENTATION_FAILED' }); }
    });
  app.post<{ Params: Params; Body: { tabId?: unknown; activate?: unknown } }>('/api/boards/:boardId/live/connect', {
    bodyLimit: 4096, onRequest: async (request, reply) => { requireMutation(request, reply, config, ['application/json']); },
  }, async (request, reply) => {
    const board = requireBoardCapability(database, request, reply, request.params.boardId, 'read', now); if (!board) return;
    if (!bounded(request.body?.tabId)) return reply.code(400).send({ code: 'INVALID_CONNECTION' });
    if (request.body.activate === true) {
      const admitted = database.transaction(() => {
        if (!requireBoardCapability(database, request, reply, board.id, 'write', now)) return false;
        database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board.id); return true;
      })();
      if (!admitted) return;
    }
    const accountId = request.headers['x-dali-account'] as string;
    const connection = broker.connect(board.id, accountId, request.body.tabId);
    connectionSessions.set(connection, { sessionId: request.session.sessionId, role: board.role });
    // Synchronous reads and revision capture share one SQLite transaction.
    return database.transaction(() => ({ connectionId: connection.id, epoch: readRecoveryEpoch(database), revision: board.revision, title: board.title, ...commentSnapshot(board.id), voting: votingSnapshot(database, board.id, accountId),
      root: documentBytes(database, board, board.root_doc_id)!.toString('base64'), content: documentBytes(database, board, board.content_doc_id)!.toString('base64') }))();
  });
  app.post<{ Params: Params; Body: { connectionId?: unknown; presence?: unknown } }>('/api/boards/:boardId/live/presence', {
    bodyLimit: 64 * 1024, onRequest: async (request, reply) => { requireMutation(request, reply, config, ['application/json']); },
  }, async (request, reply) => {
    const board = requireBoardCapability(database, request, reply, request.params.boardId, 'read', now); if (!board) return;
    if (!bounded(request.body?.connectionId)) return reply.code(400).send({ code: 'INVALID_CONNECTION' });
    const connection = broker.find(request.body.connectionId, board.id, request.headers['x-dali-account'] as string);
    if (!connection) return reply.code(409).send({ code: 'CONNECTION_EXPIRED' });
    try { presence.update(connection, request.body.presence); }
    catch { return reply.code(400).send({ code: 'INVALID_PRESENCE' }); }
    return { acknowledged: true };
  });
  app.post<{ Params: Params; Body: { connectionId?: unknown; objectIds?: unknown; background?: unknown } }>('/api/boards/:boardId/live/reserve', {
    bodyLimit: 1024 * 1024, onRequest: async (request, reply) => { requireMutation(request, reply, config, ['application/json']); },
  }, async (request, reply) => {
    const board = requireBoardCapability(database, request, reply, request.params.boardId, 'write', now); if (!board) return;
    if (!bounded(request.body?.connectionId)) return reply.code(400).send({ code: 'INVALID_CONNECTION' });
    const connection = broker.find(request.body.connectionId, board.id, request.headers['x-dali-account'] as string);
    if (!connection) return reply.code(409).send({ code: 'CONNECTION_EXPIRED' });
    if (Array.isArray(request.body.objectIds) && request.body.objectIds.some(id => typeof id === 'string' && id.startsWith('$dali:create:') && id !== `$dali:create:${connection.id}`)) return reply.code(400).send({ code: 'INVALID_OBJECTS' });
    let token: string | null;
    try { token = broker.acquire(connection, request.body.objectIds as string[]); }
    catch { return reply.code(400).send({ code: 'INVALID_OBJECTS' }); }
    if (!token) {
      if (request.body.background === true) return { busy: true };
      const blocking = broker.blockingAccount(connection, request.body.objectIds as string[]);
      const member = blocking ? database.prepare('SELECT display_name FROM members WHERE id=?').get(blocking) as { display_name: string } | undefined : undefined;
      return reply.code(409).send({ code: 'OBJECT_RESERVED', editor: member?.display_name ?? 'Another participant' });
    }
    return { token };
  });
  app.post<{ Params: Params; Body: { connectionId?: unknown; token?: unknown; objectIds?: unknown } }>('/api/boards/:boardId/live/narrow', {
    bodyLimit: 1024 * 1024, onRequest: async (request, reply) => { requireMutation(request, reply, config, ['application/json']); },
  }, async (request, reply) => {
    const board = requireBoardCapability(database, request, reply, request.params.boardId, 'write', now); if (!board) return;
    if (!bounded(request.body?.connectionId) || !bounded(request.body.token)) return reply.code(400).send({ code: 'INVALID_RESERVATION' });
    const connection = broker.find(request.body.connectionId, board.id, request.headers['x-dali-account'] as string);
    if (!connection || !broker.narrow(connection, request.body.token, request.body.objectIds as string[])) return reply.code(409).send({ code: 'INVALID_RESERVATION' });
    return { acknowledged: true };
  });
  app.post<{ Params: Params; Body: { connectionId?: unknown; token?: unknown; actionId?: unknown; recoveredActionIds?: unknown } }>('/api/boards/:boardId/live/history', {
    bodyLimit: 4096, onRequest: async (request, reply) => { requireMutation(request, reply, config, ['application/json']); },
  }, async (request, reply) => {
    const board = requireBoardCapability(database, request, reply, request.params.boardId, 'write', now); if (!board) return;
    const { connectionId, token, actionId } = request.body ?? {};
    if (!bounded(connectionId) || !bounded(token) || !bounded(actionId)) return reply.code(400).send({ code: 'INVALID_HISTORY' });
    const recovered = request.body.recoveredActionIds ?? [];
    if (!Array.isArray(recovered) || recovered.length > 32 || !recovered.every(bounded) || new Set(recovered).size !== recovered.length || recovered.includes(actionId)) return reply.code(400).send({ code: 'INVALID_HISTORY' });
    const actionIds = [actionId, ...recovered];
    const connection = broker.find(connectionId, board.id, request.headers['x-dali-account'] as string);
    if (!connection) return reply.code(409).send({ code: 'CONNECTION_EXPIRED' });
    return database.transaction(() => {
      const properties = acknowledgedActions(database, connection, actionIds);
      if (!historyEligible(database, connection, properties)) return { eligible: false };
      const doc = new Y.Doc();
      try {
        Y.applyUpdate(doc, documentBytes(database, board, board.content_doc_id)!);
        const existing = nativeObjectIds(doc); const ids = [...new Set(properties.map(item => item.objectId))];
        const targets = nativeReservationTargets(doc, ids.filter(id => existing.has(id)), true);
        if (!targets) return { eligible: false };
        if (ids.includes('$dali:metadata')) targets.push('$dali:metadata');
        if (ids.some(id => id !== '$dali:metadata' && !existing.has(id))) targets.push(`$dali:create:${connection.id}`);
        if (!broker.owns(connection, token, [...new Set(targets)])) return reply.code(409).send({ code: 'RESERVATION_REQUIRED' });
        // A lease already used for a normal action cannot retroactively become
        // a historical inverse. Bind once; every later push rechecks the guard.
        if (acknowledgedAction(database, connection, token).length || !broker.bindHistory(connection, token, actionIds)) return reply.code(409).send({ code: 'INVALID_HISTORY' });
        return { eligible: true };
      } finally { doc.destroy(); }
    })();
  });
  app.post<{ Params: Params; Body: { connectionId?: unknown; epoch?: unknown; revision?: unknown; presenceVersion?: unknown; commentRevision?: unknown; timerRevision?: unknown; votingRevision?: unknown; votingPrivateRevision?: unknown; waitMs?: unknown } }>('/api/boards/:boardId/live/poll', {
    bodyLimit: 4096, onRequest: async (request, reply) => { requireMutation(request, reply, config, ['application/json']); },
  }, async (request, reply) => {
    if (!bounded(request.body?.connectionId) || !Number.isSafeInteger(request.body.revision) || (request.body.revision as number) < 0) return reply.code(400).send({ code: 'INVALID_CURSOR' });
    if (request.body.commentRevision !== undefined && (!Number.isSafeInteger(request.body.commentRevision) || (request.body.commentRevision as number) < 0)) return reply.code(400).send({ code: 'INVALID_COMMENT_CURSOR' });
    if (request.body.timerRevision !== undefined && (!Number.isSafeInteger(request.body.timerRevision) || (request.body.timerRevision as number) < 0)) return reply.code(400).send({ code: 'INVALID_TIMER_CURSOR' });
    for (const key of ['votingRevision', 'votingPrivateRevision'] as const) if (request.body[key] !== undefined && (!Number.isSafeInteger(request.body[key]) || (request.body[key] as number) < 0)) return reply.code(400).send({ code: 'INVALID_VOTING_CURSOR' });
    reply.header('Cache-Control', 'no-store');
    const connection = broker.find(request.body.connectionId, request.params.boardId, request.headers['x-dali-account'] as string);
    if (!connection) return reply.code(409).send({ code: 'CONNECTION_EXPIRED' });
    const waitMs = request.body.waitMs ?? 20000;
    if (typeof waitMs !== 'number' || !Number.isFinite(waitMs) || waitMs < 0 || waitMs > 20000) return reply.code(400).send({ code: 'INVALID_WAIT' });
    if (polling.has(connection)) return reply.code(409).send({ code: 'POLL_ALREADY_ACTIVE' });
    polling.add(connection);
    const releaseHeartbeat = broker.holdPoll(connection);
    const deadline = Date.now() + waitMs;
    try {
    while (!reply.raw.destroyed) {
      // Reauthorize on every wake, including the final delivery. A held request
      // never retains authority from when it was opened.
      const board = requireBoardCapability(database, request, reply, connection.boardId, 'read', now);
      if (!board) { broker.disconnect(connection); return; }
      if (board.role === 'viewer') broker.releaseAll(connection);
      const epoch = readRecoveryEpoch(database);
      if (request.body.epoch !== epoch) { broker.disconnect(connection); return reply.code(409).send({ code: 'RECOVERY_EPOCH_MISMATCH' }); }
      if (connectionSessions.get(connection)?.sessionId !== request.session.sessionId) { broker.disconnect(connection); return reply.code(409).send({ code: 'CONNECTION_EXPIRED' }); }
      if (connectionSessions.get(connection)?.role !== board.role) {
        // A still-readable role change replaces the client runtime through its
        // existing authority path before any presence or document is delivered.
        broker.disconnect(connection);
        return { role: board.role, revision: board.revision, epoch };
      }
      try { broker.touch(connection); } catch { return reply.code(409).send({ code: 'CONNECTION_EXPIRED' }); }
      const delivery = { ...presenceSnapshot(board.id), ...commentSnapshot(board.id), timer: timerSnapshot(database, board.id, now()), voting: votingSnapshot(database, board.id, connection.accountId) };
      if (broker.find(connection.id, board.id, connection.accountId) !== connection) return reply.code(409).send({ code: 'CONNECTION_EXPIRED' });
      if (board.revision !== request.body.revision) return { role: board.role, revision: board.revision, epoch, ...delivery, title: board.title,
        root: documentBytes(database, board, board.root_doc_id)!.toString('base64'), content: documentBytes(database, board, board.content_doc_id)!.toString('base64') };
      if ((request.body.votingRevision !== undefined && request.body.votingRevision !== delivery.voting.revision) || (request.body.votingPrivateRevision !== undefined && request.body.votingPrivateRevision !== (delivery.voting.invitation?.revision ?? 0)) || (request.body.timerRevision !== undefined && request.body.timerRevision !== delivery.timer.revision) || request.body.commentRevision !== delivery.commentRevision || Date.now() >= deadline || (typeof request.body.presenceVersion === 'string' && request.body.presenceVersion !== delivery.presenceVersion)) return { role: board.role, revision: board.revision, epoch, ...delivery };
      await new Promise<void>(resolve => {
        const finish = () => { clearTimeout(timer); unsubscribe(); reply.raw.off('close', finish); resolve(); };
        const unsubscribe = broker.subscribeComments(board.id, finish);
        const timer = setTimeout(finish, Math.min(250, deadline - Date.now()));
        reply.raw.once('close', finish);
      });
    }
    broker.disconnect(connection);
    } finally { releaseHeartbeat(); polling.delete(connection); }
  });
  for (const action of ['release', 'disconnect'] as const) app.post<{ Params: Params; Body: { connectionId?: unknown; token?: unknown } }>(`/api/boards/:boardId/live/${action}`, {
    bodyLimit: 4096, onRequest: async (request, reply) => { requireMutation(request, reply, config, ['application/json']); },
  }, async (request, reply) => {
    const board = requireBoardCapability(database, request, reply, request.params.boardId, 'read', now); if (!board) return;
    if (!bounded(request.body?.connectionId)) return reply.code(400).send({ code: 'INVALID_CONNECTION' });
    const connection = broker.find(request.body.connectionId, board.id, request.headers['x-dali-account'] as string);
    if (connection) {
      if (action === 'disconnect') broker.disconnect(connection);
      else if (bounded(request.body.token)) broker.release(connection, request.body.token);
      else return reply.code(400).send({ code: 'INVALID_RESERVATION' });
    }
    return { acknowledged: true };
  });
  return broker;
}
