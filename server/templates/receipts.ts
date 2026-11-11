import type { FastifyInstance } from 'fastify';
import type { AuthConfig } from '../app.js';
import type { AccountDatabase } from '../storage/database.js';
import { currentSession, requireExpectedMember, requireMutation } from '../auth/session-store.js';
import { requireRecoveryEpoch } from '../storage/recovery-state.js';
import { requireDurableWriteAdmission } from '../storage/write-admission.js';
import { readTemplateReceipt, templateIdentity, type TemplateIntent, type TemplateReceipt } from './repository.js';

export type TemplateReceiptIntent = Omit<TemplateIntent, 'name' | 'envelope'> & { digest: string };
function validIdentity(value: unknown): value is TemplateReceiptIntent {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const v = value as TemplateReceiptIntent;
  if (Object.keys(v).some(key => !['operationId','kind','epoch','targetId','expectedRevision','sourceBoardId','sourceRevision','digest'].includes(key)) ||
      !templateIdentity(v.operationId) || !['create','rename','replace','delete'].includes(v.kind) || typeof v.epoch !== 'string' || typeof v.digest !== 'string' || !/^[0-9a-f-]{36}$/.test(v.epoch) || !/^[a-f0-9]{64}$/.test(v.digest)) return false;
  const capture = v.kind === 'create' || v.kind === 'replace';
  if (capture ? !templateIdentity(v.sourceBoardId) || !Number.isSafeInteger(v.sourceRevision) || v.sourceRevision! < 1 : v.sourceBoardId !== undefined || v.sourceRevision !== undefined) return false;
  return v.kind === 'create' ? v.targetId === undefined && v.expectedRevision === undefined : templateIdentity(v.targetId) && Number.isSafeInteger(v.expectedRevision) && v.expectedRevision! > 0;
}
function matches(row: TemplateReceipt, intent: TemplateReceiptIntent) {
  return row.digest === intent.digest && row.kind === intent.kind && row.epoch === intent.epoch && row.target_id === (intent.targetId ?? null) &&
    row.expected_revision === (intent.expectedRevision ?? null) && row.source_id === (intent.sourceBoardId ?? null) && row.source_revision === (intent.sourceRevision ?? null);
}
export function expireTemplateStages(database: AccountDatabase, now: number) {
  if (!Number.isSafeInteger(now) || now < 0) throw new Error('Invalid expiry clock');
  return database.transaction(() => {
    const expired = database.prepare(`SELECT s.member_id,s.operation_id FROM template_stages s JOIN template_receipts r USING(member_id,operation_id)
      WHERE s.expires_at<=? AND r.status='staging'`).all(now) as { member_id: string; operation_id: string }[];
    for (const row of expired) {
      const result = { acknowledged: false, operationId: row.operation_id, code: 'TEMPLATE_STAGE_EXPIRED' };
      database.prepare("UPDATE template_receipts SET status='expired',result_json=? WHERE member_id=? AND operation_id=? AND status='staging'").run(JSON.stringify(result), row.member_id, row.operation_id);
      database.prepare('DELETE FROM template_stages WHERE member_id=? AND operation_id=?').run(row.member_id, row.operation_id);
    }
    return expired.length;
  })();
}
export function registerTemplateReceiptRoutes(app: FastifyInstance, config: AuthConfig, database: AccountDatabase, now: () => number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let closed = false;
  const schedule = () => {
    if (timer) clearTimeout(timer);
    if (closed || !database.open) return;
    const next = database.prepare('SELECT min(expires_at) AS deadline FROM template_stages').get() as { deadline: number | null };
    if (next.deadline === null) return;
    timer = setTimeout(() => {
      try { expireTemplateStages(database, now()); schedule(); }
      catch { app.log.error('Template stage expiry failed'); timer = setTimeout(schedule, 60000); timer.unref(); }
    }, Math.max(1, Math.min(2147483647, next.deadline - now())));
    timer.unref();
  };
  app.addHook('onReady', async () => { expireTemplateStages(database, now()); schedule(); });
  app.addHook('onResponse', async request => { if (request.url.startsWith('/api/templates')) schedule(); });
  app.addHook('onClose', async () => { closed = true; if (timer) clearTimeout(timer); });
  app.get<{ Params: { operationId: string }; Querystring: { digest?: string } }>('/api/templates/operations/:operationId', async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    const member = currentSession(database, request, now); if (!requireExpectedMember(request, reply, member)) return;
    if (!templateIdentity(request.params.operationId) || typeof request.query.digest !== 'string' || !/^[a-f0-9]{64}$/.test(request.query.digest)) return reply.code(400).send({ code: 'INVALID_TEMPLATE_INTENT' });
    expireTemplateStages(database, now());
    const receipt = readTemplateReceipt(database, member!.accountId, request.params.operationId);
    if (!receipt) return { status: 'unknown' };
    if (receipt.digest !== request.query.digest) return reply.code(409).send({ code: 'TEMPLATE_INTENT_MISMATCH' });
    return { status: receipt.status, result: JSON.parse(receipt.result_json) };
  });
  app.post('/api/templates/reconcile', async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    if (!requireMutation(request, reply, config)) return;
    const member = currentSession(database, request, now); if (!requireExpectedMember(request, reply, member)) return;
    if (!validIdentity(request.body)) return reply.code(400).send({ code: 'INVALID_TEMPLATE_INTENT' });
    const intent = request.body;
    // There is deliberately no asynchronous commit hook: this transaction fences a held original.
    return database.transaction(() => {
      const current = currentSession(database, request, now); if (!requireExpectedMember(request, reply, current) || current!.accountId !== member!.accountId) return;
      expireTemplateStages(database, now());
      const previous = readTemplateReceipt(database, current!.accountId, intent.operationId);
      if (previous && !matches(previous, intent)) return reply.code(409).send({ code: 'TEMPLATE_INTENT_MISMATCH' });
      if (previous && previous.status !== 'staging') return { status: previous.status, result: JSON.parse(previous.result_json) };
      if (intent.epoch !== requireRecoveryEpoch(database, request, reply)) { if (!reply.sent) reply.code(409).send({ code: 'RECOVERY_EPOCH_MISMATCH' }); return; }
      if (!requireDurableWriteAdmission(database, request, reply)) return;
      const result = { acknowledged: false, operationId: intent.operationId, code: 'TEMPLATE_NOT_APPLIED' };
      if (previous) {
        database.prepare("UPDATE template_receipts SET status='rejected',result_json=? WHERE member_id=? AND operation_id=?").run(JSON.stringify(result), current!.accountId, intent.operationId);
        database.prepare('DELETE FROM template_stages WHERE member_id=? AND operation_id=?').run(current!.accountId, intent.operationId);
      } else database.prepare(`INSERT INTO template_receipts(member_id,operation_id,kind,target_id,source_id,source_revision,expected_revision,epoch,digest,status,result_json)
        VALUES(?,?,?,?,?,?,?,?,?,'rejected',?)`).run(current!.accountId, intent.operationId, intent.kind, intent.targetId ?? null, intent.sourceBoardId ?? null, intent.sourceRevision ?? null,
          intent.expectedRevision ?? null, intent.epoch, intent.digest, JSON.stringify(result));
      return { status: 'rejected', result };
    })();
  });
}
