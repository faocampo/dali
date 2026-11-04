import { createHash, randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type { AuthConfig } from '../app.js';
import { currentSession, requireMutation } from '../auth/session-store.js';
import { runMigrations, type AccountDatabase } from '../storage/database.js';
import { readRecoveryEpoch, requireRecoveryEpoch } from '../storage/recovery-state.js';
import { requireBoardCapability } from './routes.js';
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
type Start = { operationId: string; tabId: string; epoch: string; expectedRevision: number; action: 'start'; durationMs: number };
function startInput(value: unknown): value is Start {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  return Object.keys(v).sort().join(',') === 'action,durationMs,epoch,expectedRevision,operationId,tabId' &&
    ['operationId', 'tabId', 'epoch'].every(key => typeof v[key] === 'string' && (v[key] as string).length > 0 && (v[key] as string).length <= 256) &&
    Number.isSafeInteger(v.expectedRevision) && (v.expectedRevision as number) >= 0 && v.action === 'start' &&
    Number.isSafeInteger(v.durationMs) && (v.durationMs as number) >= 1000 && (v.durationMs as number) <= 86_400_000;
}
export function registerTimerRoutes(app: FastifyInstance, config: AuthConfig, database: AccountDatabase, now: () => number, beforeCommit?: BeforeCommit) {
  migrateTimers(database);
  app.get<{ Params: { boardId: string } }>('/api/boards/:boardId/timer', async (request, reply) => {
    if (!requireBoardCapability(database, request, reply, request.params.boardId, 'read', now)) return;
    return timerSnapshot(database, request.params.boardId, now());
  });
  app.post<{ Params: { boardId: string } }>('/api/boards/:boardId/timer/actions', async (request, reply) => {
    if (!requireMutation(request, reply, config)) return;
    const { boardId } = request.params;
    if (!requireBoardCapability(database, request, reply, boardId, 'write', now)) return;
    if (!startInput(request.body)) return reply.code(400).send({ code: 'INVALID_TIMER_ACTION' });
    const input = request.body;
    if (!requireRecoveryEpoch(database, request, reply)) return;
    if (input.epoch !== readRecoveryEpoch(database)) return reply.code(409).send({ code: 'RECOVERY_EPOCH_MISMATCH' });
    const accountId = currentSession(database, request, now)!.accountId;
    const digest = createHash('sha256').update(JSON.stringify([input.action, input.expectedRevision, input.durationMs])).digest('hex');
    await beforeCommit?.();
    return database.transaction(() => {
      if (!requireBoardCapability(database, request, reply, boardId, 'write', now)) return;
      if (input.epoch !== readRecoveryEpoch(database) || currentSession(database, request, now)?.accountId !== accountId) return reply.code(409).send({ code: 'TIMER_SCOPE_CHANGED' });
      const key = [boardId, accountId, input.tabId, input.operationId, input.epoch];
      const receipt = database.prepare('SELECT digest,result_json FROM board_timer_receipts WHERE board_id=? AND account_id=? AND tab_id=? AND operation_id=? AND epoch=?').get(...key) as { digest: string; result_json: string } | undefined;
      if (receipt) return receipt.digest === digest ? JSON.parse(receipt.result_json) : reply.code(409).send({ code: 'TIMER_INTENT_MISMATCH' });
      const time = now(); const current = timerSnapshot(database, boardId, time);
      if (current.revision !== input.expectedRevision || current.timer) return reply.code(409).send({ code: 'TIMER_VERSION_CONFLICT' });
      database.prepare('INSERT INTO board_timers(board_id,timer_id,revision,state,original_duration_ms,remaining_ms,ends_at,updated_at) VALUES(?,?,1,?,?,?,?,?)')
        .run(boardId, randomUUID(), 'running', input.durationMs, input.durationMs, time + input.durationMs, time);
      const result = { ...timerSnapshot(database, boardId, time), operationId: input.operationId, acknowledged: true };
      database.prepare('INSERT INTO board_timer_receipts(board_id,account_id,tab_id,operation_id,epoch,digest,result_json) VALUES(?,?,?,?,?,?,?)').run(...key, digest, JSON.stringify(result));
      return result;
    })();
  });
}
