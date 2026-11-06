import { createHash, randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type { AuthConfig } from '../app.js';
import { currentSession, requireMutation } from '../auth/session-store.js';
import { runMigrations, type AccountDatabase } from '../storage/database.js';
import { readRecoveryEpoch, requireRecoveryEpoch } from '../storage/recovery-state.js';
import { requireBoardCapability } from './routes.js';
import type { CollaborationBroker } from './reservations.js';
import type { BeforeCommit } from './documents.js';

export function migrateTimers(database: AccountDatabase) {
  runMigrations(database, [{ version: 13, sql: `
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
  ` }]);
}
type TimerRow = { timer_id: string; revision: number; state: 'running' | 'paused' | 'stopped' | 'expired'; original_duration_ms: number; remaining_ms: number; ends_at: number | null; updated_at: number };
export function timerSnapshot(database: AccountDatabase, boardId: string, serverNow: number) {
  const row = database.prepare('SELECT * FROM board_timers WHERE board_id=?').get(boardId) as TimerRow | undefined;
  const remaining = row?.state === 'running' ? Math.max(0, row.ends_at! - serverNow) : row?.remaining_ms ?? 0;
  return { epoch: readRecoveryEpoch(database), serverNow, revision: row?.revision ?? 0,
    timer: row ? { id: row.timer_id, state: row.state === 'running' && remaining === 0 ? 'expired' : row.state,
      originalDurationMs: row.original_duration_ms, remainingMs: remaining, endsAt: row.ends_at, updatedAt: row.updated_at } : null };
}
type TimerAction = { operationId: string; tabId: string; epoch: string; expectedRevision: number } &
  ({ action: 'start' | 'adjust'; durationMs: number } | { action: 'pause' | 'resume' | 'add-minute' | 'stop' | 'restart' });
function actionInput(value: unknown): value is TimerAction {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  const duration = v.action === 'start' || v.action === 'adjust';
  const keys = ['action', 'epoch', 'expectedRevision', 'operationId', 'tabId', ...(duration ? ['durationMs'] : [])];
  return Object.keys(v).sort().join(',') === keys.sort().join(',') &&
    ['operationId', 'tabId', 'epoch'].every(key => typeof v[key] === 'string' && (v[key] as string).length > 0 && (v[key] as string).length <= 256) &&
    Number.isSafeInteger(v.expectedRevision) && (v.expectedRevision as number) >= 0 &&
    ['start', 'adjust', 'pause', 'resume', 'add-minute', 'stop', 'restart'].includes(v.action as string) &&
    (!duration || Number.isSafeInteger(v.durationMs) && (v.durationMs as number) >= 1000 && (v.durationMs as number) <= 86_400_000);
}
export function registerTimerRoutes(app: FastifyInstance, config: AuthConfig, database: AccountDatabase, now: () => number, beforeCommit?: BeforeCommit, broker?: CollaborationBroker) {
  migrateTimers(database);
  app.get<{ Params: { boardId: string } }>('/api/boards/:boardId/timer', async (request, reply) => {
    if (!requireBoardCapability(database, request, reply, request.params.boardId, 'read', now)) return;
    return timerSnapshot(database, request.params.boardId, now());
  });
  app.get<{ Params: { boardId: string; operationId: string }; Querystring: { tabId?: string; epoch?: string } }>('/api/boards/:boardId/timer/receipts/:operationId', async (request, reply) => {
    if (!requireBoardCapability(database, request, reply, request.params.boardId, 'read', now)) return;
    if (request.query.epoch !== readRecoveryEpoch(database)) return reply.code(409).send({ code: 'RECOVERY_EPOCH_MISMATCH' });
    if (typeof request.query.tabId !== 'string' || !request.query.tabId || request.query.tabId.length > 256) return reply.code(400).send({ code: 'INVALID_TIMER_RECEIPT' });
    const receipt = database.prepare('SELECT result_json FROM board_timer_receipts WHERE board_id=? AND account_id=? AND tab_id=? AND operation_id=? AND epoch=?')
      .get(request.params.boardId, currentSession(database, request, now)!.accountId, request.query.tabId, request.params.operationId, request.query.epoch) as { result_json: string } | undefined;
    return receipt ? { status: 'confirmed', result: JSON.parse(receipt.result_json) } : { status: 'unknown' };
  });
  app.post<{ Params: { boardId: string } }>('/api/boards/:boardId/timer/actions', async (request, reply) => {
    if (!requireMutation(request, reply, config)) return;
    const { boardId } = request.params;
    if (!requireBoardCapability(database, request, reply, boardId, 'write', now)) return;
    if (!actionInput(request.body)) return reply.code(400).send({ code: 'INVALID_TIMER_ACTION' });
    const input = request.body;
    if (!requireRecoveryEpoch(database, request, reply)) return;
    if (input.epoch !== readRecoveryEpoch(database)) return reply.code(409).send({ code: 'RECOVERY_EPOCH_MISMATCH' });
    const accountId = currentSession(database, request, now)!.accountId;
    const digest = createHash('sha256').update(JSON.stringify([input.action, input.expectedRevision, ('durationMs' in input ? input.durationMs : null)])).digest('hex');
    await beforeCommit?.();
    const outcome = database.transaction(() => {
      if (!requireBoardCapability(database, request, reply, boardId, 'write', now)) return;
      if (input.epoch !== readRecoveryEpoch(database) || currentSession(database, request, now)?.accountId !== accountId) return reply.code(409).send({ code: 'TIMER_SCOPE_CHANGED' });
      const key = [boardId, accountId, input.tabId, input.operationId, input.epoch];
      const receipt = database.prepare('SELECT digest,result_json FROM board_timer_receipts WHERE board_id=? AND account_id=? AND tab_id=? AND operation_id=? AND epoch=?').get(...key) as { digest: string; result_json: string } | undefined;
      if (receipt) return receipt.digest === digest ? JSON.parse(receipt.result_json) : reply.code(409).send({ code: 'TIMER_INTENT_MISMATCH' });
      const time = now(); const current = timerSnapshot(database, boardId, time);
      if (current.revision !== input.expectedRevision) return reply.code(409).send({ code: 'TIMER_VERSION_CONFLICT' });
      const prior = current.timer;
      const active = prior?.state === 'running' || prior?.state === 'paused';
      if ((input.action === 'start' && active) || (input.action !== 'start' && !prior) ||
        (input.action === 'pause' && prior?.state !== 'running') || (input.action === 'resume' && prior?.state !== 'paused') ||
        (['adjust', 'add-minute', 'stop'].includes(input.action) && !active) || (input.action === 'restart' && active))
        return reply.code(409).send({ code: 'TIMER_VERSION_CONFLICT' });
      const fresh = input.action === 'start' || input.action === 'restart';
      const original = input.action === 'start' ? input.durationMs : prior!.originalDurationMs;
      const state = fresh || input.action === 'resume' ? 'running' : input.action === 'pause' ? 'paused' : input.action === 'stop' ? 'stopped' : prior!.state;
      const remaining = fresh ? original : input.action === 'stop' ? 0 : input.action === 'adjust' ? input.durationMs : prior!.remainingMs + (input.action === 'add-minute' ? 60000 : 0);
      if (remaining > 86400000) return reply.code(400).send({ code: 'TIMER_DURATION_LIMIT' });
      database.prepare(`INSERT INTO board_timers(board_id,timer_id,revision,state,original_duration_ms,remaining_ms,ends_at,updated_at)
        VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(board_id) DO UPDATE SET timer_id=excluded.timer_id,revision=excluded.revision,state=excluded.state,
        original_duration_ms=excluded.original_duration_ms,remaining_ms=excluded.remaining_ms,ends_at=excluded.ends_at,updated_at=excluded.updated_at`)
        .run(boardId, fresh ? randomUUID() : prior!.id, current.revision + 1, state, original, remaining, state === 'running' ? time + remaining : null, time);
      const result = { ...timerSnapshot(database, boardId, time), operationId: input.operationId, acknowledged: true };
      database.prepare('INSERT INTO board_timer_receipts(board_id,account_id,tab_id,operation_id,epoch,digest,result_json) VALUES(?,?,?,?,?,?,?)').run(...key, digest, JSON.stringify(result));
      return result;
    })();
    if (!reply.sent && outcome?.acknowledged) broker?.notifyComments(boardId);
    return outcome;
  });
}
