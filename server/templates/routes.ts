import { registerTemplateBoardRecovery } from './new-board.js';
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import type { AuthConfig } from '../app.js';
import type { AccountDatabase } from '../storage/database.js';
import { currentSession, requireExpectedMember, requireMutation } from '../auth/session-store.js';
import { requireBoardCapability } from '../boards/routes.js';
import type { BeforeCommit } from '../boards/documents.js';
import { IMAGE_LIMITS, validateStoredImage } from '../boards/blobs.js';
import type { TemplateEnvelope } from '../../src/templates/types.js';
import { requireRecoveryEpoch } from '../storage/recovery-state.js';
import { requireDurableWriteAdmission } from '../storage/write-admission.js';
import { migrateTemplates, TEMPLATE_LIMITS, publishTemplate, readTemplateReceipt, templateIntentDigest, validateTemplateIntent, validateTemplateEnvelope, writeTemplateReceipt, type TemplateRow, type TemplateIntent } from './repository.js';
import { expireTemplateStages, registerTemplateReceiptRoutes } from './receipts.js';
import { registerInsertionRoutes } from './insertion.js';
import type { CollaborationBroker } from '../boards/collaboration.js';

export function templateActor(database: AccountDatabase, request: FastifyRequest, reply: FastifyReply, now: () => number) {
  reply.header('Cache-Control', 'no-store');
  const member = currentSession(database, request, now);
  if (!requireExpectedMember(request, reply, member)) return;
  expireTemplateStages(database, now());
  return member!;
}
export function templateSource(database: AccountDatabase, request: FastifyRequest, reply: FastifyReply, intent: TemplateIntent, now: () => number) {
  if (intent.epoch !== requireRecoveryEpoch(database, request, reply)) { if (!reply.sent) reply.code(409).send({ code: 'RECOVERY_EPOCH_MISMATCH' }); return false; }
  const board = requireBoardCapability(database, request, reply, intent.sourceBoardId!, 'write', now);
  if (!board) return false;
  if (board.revision !== intent.sourceRevision) { reply.code(409).send({ code: 'SOURCE_REVISION_CONFLICT' }); return false; }
  return true;
}
export function registerTemplateRoutes(app: FastifyInstance, config: AuthConfig, database: AccountDatabase, now: () => number, beforeCommit?: BeforeCommit, collaboration?: CollaborationBroker) {
  migrateTemplates(database);
  registerTemplateBoardRecovery(app, config, database, now);
  registerTemplateReceiptRoutes(app, config, database, now);
  registerInsertionRoutes(app, config, database, now, beforeCommit, collaboration);
  const target = (member: string, intent: TemplateIntent, reply: FastifyReply) => {
    if (intent.kind === 'create') return true;
    const row = database.prepare('SELECT revision FROM templates WHERE id=? AND member_id=?').get(intent.targetId!, member) as { revision: number } | undefined;
    if (!row) { reply.code(404).send({ code: 'TEMPLATE_UNAVAILABLE' }); return false; }
    if (row.revision !== intent.expectedRevision) { reply.code(409).send({ code: 'TEMPLATE_REVISION_CONFLICT' }); return false; }
    return true;
  };
  const authority = (request: FastifyRequest, reply: FastifyReply, intent: TemplateIntent) => {
    if (intent.kind === 'create' || intent.kind === 'replace') return templateSource(database, request, reply, intent, now);
    if (intent.epoch !== requireRecoveryEpoch(database, request, reply)) { if (!reply.sent) reply.code(409).send({ code: 'RECOVERY_EPOCH_MISMATCH' }); return false; }
    return true;
  };
  app.get('/api/templates', async (request, reply) => {
    const member = templateActor(database, request, reply, now); if (!member) return;
    return database.prepare('SELECT id,name,revision,updated_at AS updatedAt FROM templates WHERE member_id=? ORDER BY updated_at DESC,id').all(member.accountId);
  });
  app.get<{ Params: { templateId: string } }>('/api/templates/:templateId', async (request, reply) => {
    const member = templateActor(database, request, reply, now); if (!member) return;
    const row = database.prepare('SELECT * FROM templates WHERE id=? AND member_id=?').get(request.params.templateId, member.accountId) as TemplateRow | undefined;
    if (!row) return reply.code(404).send({ code: 'TEMPLATE_UNAVAILABLE' });
    return { id: row.id, name: row.name, revision: row.revision, updatedAt: row.updated_at, envelope: JSON.parse(row.content_json) };
  });
  app.get<{ Params: { templateId: string; key: string } }>('/api/templates/:templateId/media/:key', async (request, reply) => {
    const member = templateActor(database, request, reply, now); if (!member) return;
    const row = database.prepare('SELECT b.bytes,b.mime FROM template_blobs b JOIN templates t ON t.id=b.template_id WHERE t.id=? AND t.member_id=? AND b.blob_key=?').get(request.params.templateId, member.accountId, request.params.key) as { bytes: Buffer; mime: string } | undefined;
    if (!row) return reply.code(404).send({ code: 'TEMPLATE_UNAVAILABLE' });
    return reply.header('X-Content-Type-Options', 'nosniff').type(row.mime).send(row.bytes);
  });
  app.post('/api/templates', { bodyLimit: TEMPLATE_LIMITS.request }, async (request, reply) => {
    if (!requireMutation(request, reply, config)) return;
    const member = templateActor(database, request, reply, now); if (!member) return;
    let prepared: ReturnType<typeof validateTemplateIntent>;
    try { prepared = validateTemplateIntent(request.body); }
    catch { return reply.code(400).send({ code: 'INVALID_TEMPLATE' }); }
    const { intent, envelope } = prepared; const digest = templateIntentDigest(intent);
    if (!authority(request, reply, intent)) return;
    await beforeCommit?.();
    return database.transaction(() => {
      const latest = templateActor(database, request, reply, now); if (!latest || latest.accountId !== member.accountId) return;
      if (!authority(request, reply, intent) || !requireDurableWriteAdmission(database, request, reply)) return;
      if (digest !== templateIntentDigest(intent)) return reply.code(409).send({ code: 'TEMPLATE_INTENT_MISMATCH' });
      const previous = readTemplateReceipt(database, latest.accountId, intent.operationId);
      if (previous) {
        if (previous.digest !== digest) return reply.code(409).send({ code: 'TEMPLATE_INTENT_MISMATCH' });
        return JSON.parse(previous.result_json);
      }
      if (!target(latest.accountId, intent, reply)) return;
      const result = publishTemplate(database, latest.accountId, intent, envelope, now()); reply.code(intent.kind === 'create' ? 201 : 200); return result;
    })();
  });
  type Stage = { intent_json: string; issued_at: number; expires_at: number };
  const stageFor = (member: string, operation: string) => database.prepare('SELECT * FROM template_stages WHERE member_id=? AND operation_id=?').get(member, operation) as Stage | undefined;
  app.post('/api/templates/stages', { bodyLimit: TEMPLATE_LIMITS.request }, async (request, reply) => {
    if (!requireMutation(request, reply, config)) return;
    const member = templateActor(database, request, reply, now); if (!member) return;
    let intent: TemplateIntent;
    try { intent = validateTemplateIntent(request.body, true).intent; if (!['create','replace'].includes(intent.kind)) throw new Error(); }
    catch { return reply.code(400).send({ code: 'INVALID_TEMPLATE' }); }
    if (!templateSource(database, request, reply, intent, now)) return;
    await beforeCommit?.();
    return database.transaction(() => {
      const latest = templateActor(database, request, reply, now); if (!latest || latest.accountId !== member.accountId || !templateSource(database, request, reply, intent, now) || !requireDurableWriteAdmission(database, request, reply)) return;
      const prior = readTemplateReceipt(database, member.accountId, intent.operationId);
      if (prior) {
        if (prior.digest !== templateIntentDigest(intent)) return reply.code(409).send({ code: 'TEMPLATE_INTENT_MISMATCH' });
        const stage = stageFor(member.accountId, intent.operationId);
        if (prior.status !== 'staging') return { status: prior.status, result: JSON.parse(prior.result_json) };
        if (!stage || now() >= stage.expires_at) return reply.code(409).send({ code: 'TEMPLATE_STAGE_EXPIRED' });
        return { status: 'staging', operationId: intent.operationId, issuedAt: stage.issued_at, expiresAt: stage.expires_at, digest: prior.digest };
      }
      const issued = now();
      if (!target(member.accountId, intent, reply)) return;
      if (!Number.isSafeInteger(issued) || issued < 0 || !Number.isSafeInteger(issued + TEMPLATE_LIMITS.stageMs)) throw new Error('Invalid stage clock');
      writeTemplateReceipt(database, member.accountId, intent, 'staging', { operationId: intent.operationId });
      database.prepare('INSERT INTO template_stages(member_id,operation_id,intent_json,issued_at,expires_at) VALUES(?,?,?,?,?)').run(member.accountId, intent.operationId, JSON.stringify(intent), issued, issued + TEMPLATE_LIMITS.stageMs);
      reply.code(201); return { status: 'staging', operationId: intent.operationId, issuedAt: issued, expiresAt: issued + TEMPLATE_LIMITS.stageMs, digest: templateIntentDigest(intent) };
    })();
  });
  app.put<{ Params: { operationId: string; key: string }; Body: Buffer }>('/api/templates/stages/:operationId/media/:key', { bodyLimit: IMAGE_LIMITS.bytes,
    onRequest: async (request, reply) => { requireMutation(request, reply, config, ['image/png','image/jpeg']); },
  }, async (request, reply) => {
    const member = templateActor(database, request, reply, now); if (!member) return;
    const mime = String(request.headers['content-type']).split(';')[0]!;
    try { validateStoredImage(request.body, mime, request.params.key); } catch { return reply.code(400).send({ code: 'INVALID_IMAGE' }); }
    await beforeCommit?.();
    return database.transaction(() => {
      const latest = templateActor(database, request, reply, now); if (!latest || latest.accountId !== member.accountId) return;
      const stage = stageFor(member.accountId, request.params.operationId);
      if (!stage) {
        const receipt = readTemplateReceipt(database, member.accountId, request.params.operationId);
        if (receipt && receipt.status !== 'staging') return JSON.parse(receipt.result_json);
        return reply.code(404).send({ code: 'TEMPLATE_STAGE_UNAVAILABLE' });
      }
      if (now() >= stage.expires_at) return reply.code(409).send({ code: 'TEMPLATE_STAGE_EXPIRED' });
      const intent = validateTemplateIntent(JSON.parse(stage.intent_json), true).intent;
      if (!templateSource(database, request, reply, intent, now) || !requireDurableWriteAdmission(database, request, reply)) return;
      const asset = intent.envelope!.assets.find(asset => asset.key === request.params.key);
      if (!asset || asset.mime !== mime || asset.size !== request.body.length) return reply.code(400).send({ code: 'TEMPLATE_MANIFEST_MISMATCH' });
      database.prepare('INSERT INTO template_stage_blobs(member_id,operation_id,blob_key,mime,bytes,hash) VALUES(?,?,?,?,?,?) ON CONFLICT DO NOTHING').run(member.accountId, intent.operationId, asset.key, mime, request.body, asset.key);
      return { acknowledged: true, operationId: intent.operationId, key: asset.key };
    })();
  });
  app.post<{ Params: { operationId: string } }>('/api/templates/stages/:operationId/commit', async (request, reply) => {
    if (!requireMutation(request, reply, config)) return;
    const member = templateActor(database, request, reply, now); if (!member) return;
    await beforeCommit?.();
    return database.transaction(() => {
      const latest = templateActor(database, request, reply, now); if (!latest || latest.accountId !== member.accountId || !requireDurableWriteAdmission(database, request, reply)) return;
      const receipt = readTemplateReceipt(database, member.accountId, request.params.operationId);
      if (receipt && receipt.status !== 'staging') return JSON.parse(receipt.result_json);
      const stage = stageFor(member.accountId, request.params.operationId);
      if (!stage) return reply.code(404).send({ code: 'TEMPLATE_STAGE_UNAVAILABLE' });
      if (now() >= stage.expires_at) return reply.code(409).send({ code: 'TEMPLATE_STAGE_EXPIRED' });
      const intent = validateTemplateIntent(JSON.parse(stage.intent_json), true).intent;
      if (!templateSource(database, request, reply, intent, now) || !target(member.accountId, intent, reply)) return;
      const assets = database.prepare('SELECT blob_key AS key,mime,bytes FROM template_stage_blobs WHERE member_id=? AND operation_id=? ORDER BY blob_key').all(member.accountId, intent.operationId);
      let envelope: TemplateEnvelope;
      try { envelope = validateTemplateEnvelope({ ...intent.envelope, assets }) as TemplateEnvelope; }
      catch { return reply.code(409).send({ code: 'TEMPLATE_MEDIA_INCOMPLETE' }); }
      if (receipt?.digest !== templateIntentDigest(intent)) return reply.code(409).send({ code: 'TEMPLATE_INTENT_MISMATCH' });
      const result = publishTemplate(database, member.accountId, intent, envelope, now()); reply.code(201); return result;
    })();
  });
}
