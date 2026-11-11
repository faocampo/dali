import { createHash } from 'node:crypto';
import type { FastifyInstance, FastifyReply } from 'fastify';
import type { AuthConfig } from '../app.js';
import type { AccountDatabase } from '../storage/database.js';
import { currentSession, requireExpectedMember, requireMutation } from '../auth/session-store.js';
import { requireRecoveryEpoch } from '../storage/recovery-state.js';
import { requireDurableWriteAdmission } from '../storage/write-admission.js';
import { operationReceipt } from '../boards/routes.js';
import { builtinEnvelope, templateWireContent } from '../../src/templates/catalog.js';
import { templateIdentity, validateTemplateEnvelope, type TemplateRow } from './repository.js';
import type { TemplateEnvelope } from '../../src/templates/types.js';

export type TemplateBoardBinding = { templateId: string; templateRevision: number; sourceDigest: string; digest: string; issuedAt?: number; ids?: string[] };
export const isTemplateBoardKind = (kind: string) => kind.startsWith('["template-board",');
export const templateBoardKind = (epoch: string, input: Pick<TemplateBoardBinding, 'templateId' | 'templateRevision' | 'digest'>) => JSON.stringify(['template-board', epoch, input.templateId, input.templateRevision, input.digest]);
export function templateBoardDigest(title: string, manifest: string[], epoch: string, binding: TemplateBoardBinding) {
  return createHash('sha256').update(JSON.stringify([title, manifest, binding.templateId, binding.templateRevision, binding.sourceDigest, epoch])).digest('hex');
}
export function templateBoardSource(database: AccountDatabase, account: string, binding: TemplateBoardBinding, reply: FastifyReply): TemplateEnvelope | undefined {
  const builtin = builtinEnvelope(binding.templateId);
  const row = builtin ? { revision: 1, content_json: JSON.stringify(templateWireContent(builtin)) } : database.prepare('SELECT * FROM templates WHERE id=? AND member_id=?').get(binding.templateId, account) as TemplateRow | undefined;
  if (!row) { reply.code(404).send({ code: 'TEMPLATE_UNAVAILABLE' }); return; }
  if (row.revision !== binding.templateRevision || createHash('sha256').update(row.content_json).digest('hex') !== binding.sourceDigest) { reply.code(409).send({ code: 'TEMPLATE_SOURCE_CHANGED' }); return; }
  try {
    const content = validateTemplateEnvelope(JSON.parse(row.content_json), true);
    const assets = builtin?.assets ?? database.prepare('SELECT blob_key AS key,mime,bytes FROM template_blobs WHERE template_id=?').all(binding.templateId) as TemplateEnvelope['assets'];
    if (assets.length !== content.assets.length || content.assets.some(asset => !assets.some(actual => actual.key === asset.key && actual.mime === asset.mime && actual.bytes.length === ('size' in asset ? asset.size : asset.bytes.length)))) throw new Error();
    return validateTemplateEnvelope({ ...content, assets }) as TemplateEnvelope;
  } catch { reply.code(409).send({ code: 'TEMPLATE_CONTENT_UNAVAILABLE' }); return; }
}
export function expireTemplateBoardStages(database: AccountDatabase, now: number) {
  return database.transaction(() => {
    const rows = database.prepare(`SELECT s.member_id,s.operation_id,s.descriptor FROM import_staging s JOIN operations o USING(member_id,operation_id) WHERE o.kind LIKE '["template-board",%' AND o.status='staging'`).all() as { member_id: string; operation_id: string; descriptor: string }[];
    for (const row of rows) {
      const binding = JSON.parse(row.descriptor).templateBinding as TemplateBoardBinding;
      if (Number.isSafeInteger(binding?.issuedAt) && binding.issuedAt! + 86400000 > now) continue;
      database.prepare("UPDATE operations SET status='completed',result=? WHERE member_id=? AND operation_id=?").run(JSON.stringify({ acknowledged: false, operationId: row.operation_id, code: 'TEMPLATE_STAGE_EXPIRED' }), row.member_id, row.operation_id);
      database.prepare('DELETE FROM import_staging WHERE member_id=? AND operation_id=?').run(row.member_id, row.operation_id);
    }
  })();
}
export function registerTemplateBoardRecovery(app: FastifyInstance, config: AuthConfig, database: AccountDatabase, now: () => number) {
  let timer: ReturnType<typeof setInterval> | undefined;
  app.addHook('onReady', async () => { expireTemplateBoardStages(database, now()); timer = setInterval(() => { try { expireTemplateBoardStages(database, now()); } catch { app.log.error('Template board expiry failed'); } }, 60000); timer.unref(); });
  app.addHook('onClose', async () => { if (timer) clearInterval(timer); });
  app.post('/api/templates/boards/reconcile', async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    if (!requireMutation(request, reply, config)) return;
    const member = currentSession(database, request, now); if (!requireExpectedMember(request, reply, member)) return;
    const input = request.body as { operationId: string; epoch: string; templateId: string; templateRevision: number; digest: string };
    if (!input || Object.keys(input).sort().join(',') !== 'digest,epoch,operationId,templateId,templateRevision' || !templateIdentity(input.operationId) || !templateIdentity(input.templateId) || !Number.isSafeInteger(input.templateRevision) || input.templateRevision < 1 || !/^[a-f0-9]{64}$/.test(input.digest)) return reply.code(400).send({ code: 'INVALID_TEMPLATE_INTENT' });
    // A synchronous fence prevents a held original from publishing after absence is confirmed.
    return database.transaction(() => {
      if (input.epoch !== requireRecoveryEpoch(database, request, reply)) { if (!reply.sent) reply.code(409).send({ code: 'RECOVERY_EPOCH_MISMATCH' }); return; }
      if (!requireDurableWriteAdmission(database, request, reply)) return;
      expireTemplateBoardStages(database, now());
      const kind = templateBoardKind(input.epoch, input);
      const prior = database.prepare('SELECT kind,status FROM operations WHERE member_id=? AND operation_id=?').get(member!.accountId, input.operationId) as { kind: string; status: string } | undefined;
      if (prior?.kind !== undefined && prior.kind !== kind) return reply.code(409).send({ code: 'TEMPLATE_INTENT_MISMATCH' });
      if (prior?.status === 'completed') return operationReceipt(database, request, reply, input.operationId, now);
      const result = { acknowledged: false, operationId: input.operationId, code: 'TEMPLATE_NOT_APPLIED' };
      if (prior) database.prepare("UPDATE operations SET status='completed',result=? WHERE member_id=? AND operation_id=?").run(JSON.stringify(result), member!.accountId, input.operationId);
      else database.prepare("INSERT INTO operations(member_id,operation_id,kind,status,board_id,result) VALUES(?,?,?,'completed',?,?)").run(member!.accountId, input.operationId, kind, input.operationId, JSON.stringify(result));
      database.prepare('DELETE FROM import_staging WHERE member_id=? AND operation_id=?').run(member!.accountId, input.operationId);
      return { status: 'completed', result };
    })();
  });
}
