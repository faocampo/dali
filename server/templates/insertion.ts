import { createHash } from 'node:crypto';
import * as Y from 'yjs';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { AuthConfig } from '../app.js';
import type { AccountDatabase } from '../storage/database.js';
import type { CollaborationBroker } from '../boards/collaboration.js';
import { commitDocumentUpdate, documentBytes, type BeforeCommit } from '../boards/documents.js';
import { applyNativeUpdate, changedNativeObjects, nativeObjectIds } from '../boards/change-footprint.js';
import { requireBoardCapability } from '../boards/routes.js';
import { requireMutation } from '../auth/session-store.js';
import { requireRecoveryEpoch } from '../storage/recovery-state.js';
import { requireDurableWriteAdmission } from '../storage/write-admission.js';
import { IMAGE_LIMITS, validateStoredImage } from '../boards/blobs.js';
import { templateActor } from './routes.js';
import { templateIdentity, type TemplateRow } from './repository.js';
import { builtinEnvelope, templateWireContent } from "../../src/templates/catalog.js";
import type { TemplateEnvelope } from '../../src/templates/types.js';
import { diagramItems } from '../../src/diagrams/catalog.js';
import { canJoinLane } from '../../src/diagrams/metadata.js';
import { laneAtPoint, type LaneBounds } from '../../src/diagrams/lane-geometry.js';

type Intent = { operationId: string; boardId: string; docId: string; epoch: string; templateId: string; templateRevision: number;
  baseline: string; sourceDigest: string; delta: string; ids: string[]; connectionId: string; reservation: string; targetFrameId?: string };
const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
function baselineDigest(bytes: Buffer) {
  const doc = new Y.Doc();
  try { Y.applyUpdate(doc,bytes); return hash(Buffer.from(Y.encodeStateAsUpdate(doc))); }
  finally { doc.destroy(); }
}
function validate(value: unknown): Intent {
  const v = value as Intent;
  if (!v || typeof v !== 'object' || Array.isArray(v) || Object.keys(v).filter(key => key !== 'targetFrameId').sort().join(',') !== 'baseline,boardId,connectionId,delta,docId,epoch,ids,operationId,reservation,sourceDigest,templateId,templateRevision' ||
    ('targetFrameId' in v && !templateIdentity(v.targetFrameId)) ||
    ![v.operationId,v.boardId,v.docId,v.templateId,v.connectionId,v.reservation].every(templateIdentity) || !/^[0-9a-f-]{36}$/.test(v.epoch) ||
    !Number.isSafeInteger(v.templateRevision) || v.templateRevision < 1 || !/^[a-f0-9]{64}$/.test(v.baseline) || !/^[a-f0-9]{64}$/.test(v.sourceDigest) ||
    typeof v.delta !== 'string' || v.delta.length > 12 * 1024 * 1024 || Buffer.from(v.delta, 'base64').toString('base64') !== v.delta ||
    !Array.isArray(v.ids) || !v.ids.length || v.ids.length > 10000 || !v.ids.every(templateIdentity) || new Set(v.ids).size !== v.ids.length) throw new Error('Invalid insertion');
  Y.decodeUpdate(Buffer.from(v.delta, 'base64')); return v;
}
function identity(v: Intent) {
  return JSON.stringify(['template-insert', v.boardId, v.docId, v.epoch, v.templateId, v.templateRevision,
    hash(JSON.stringify([v.baseline,v.sourceDigest,v.delta,v.ids,v.connectionId,v.reservation,...(v.targetFrameId ? [v.targetFrameId] : [])]))]);
}

/** Remove only the authorized membership addition before comparing all old content. */
function checkTargetMembership(before: Y.Doc, after: Y.Doc, source: TemplateEnvelope, intent: Intent) {
  const old = before.getMap<Y.Map<unknown>>('blocks').get(intent.targetFrameId!);
  const next = after.getMap<Y.Map<unknown>>('blocks').get(intent.targetFrameId!);
  if (!old || !next || old.get('sys:flavour') !== 'affine:frame' || old.get('prop:daliMockupScreen') !== 1 || old.get('prop:lockedBySelf') === true)
    throw new Error('Source target unavailable');
  const nested = new Set(source.objects.flatMap(object => [
    ...(object.parentId ? [object.id] : []),
    ...Object.keys((object.props.children ?? object.props.childElementIds ?? {}) as object),
  ]));
  const roots = source.objects.flatMap((object, index) => nested.has(object.id) ? [] : [intent.ids[index]!]);
  const oldChildren = old.get('prop:childElementIds');
  const children = (oldChildren instanceof Y.Map ? oldChildren.toJSON() : oldChildren) as Record<string, boolean> | undefined;
  const expected = { ...children, ...Object.fromEntries(roots.map(id => [id, true])) };
  const canonical = (value: unknown) => JSON.stringify(value, (_key, item) => item && typeof item === 'object' && !Array.isArray(item)
    ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b))) : item);
  const nextChildren = next.get('prop:childElementIds');
  if (!roots.length || canonical(nextChildren instanceof Y.Map ? nextChildren.toJSON() : nextChildren) !== canonical(expected)) throw new Error('Source target membership mismatch');
  const normalized = new Y.Doc();
  try {
    Y.applyUpdate(normalized, Y.encodeStateAsUpdate(after));
    const target = normalized.getMap<Y.Map<unknown>>('blocks').get(intent.targetFrameId!)!;
    if (children === undefined) target.delete('prop:childElementIds'); else target.set('prop:childElementIds', children);
    const changes = changedNativeObjects(before, normalized);
    const existing = nativeObjectIds(before);
    if (!changes || changes.some(id => existing.has(id) || id === '$dali:metadata')) throw new Error('Source changes existing content');
  } finally { normalized.destroy(); }
}
type Receipt = { kind: string; result: string };
/** Only a new symbol's root can join an existing lane. The lane itself is read-only
 * for this delta. Its reservation still protects the membership change at commit. */
function placementLane(after: Y.Doc, existing: Set<string>, intent: Intent) {
  const item = diagramItems.find(item => item.id === intent.templateId);
  if (!item?.role || !canJoinLane(item.role)) return;
  const blocks = after.getMap<Y.Map<unknown>>('blocks');
  const surface = [...blocks.values()].find(block => block.get('sys:flavour') === 'affine:surface');
  const elements = (surface?.get('prop:elements') as Y.Map<unknown>)?.get('value') as Y.Map<Y.Map<unknown>>;
  const owner = elements.get(intent.ids[0]!)?.get('daliDiagramOwner');
  if (typeof owner !== 'string' || !existing.has(owner)) return;
  const bounds = (element: Y.Map<unknown>) => JSON.parse(String(element.get('xywh'))) as [number, number, number, number];
  const members = intent.ids.map(id => bounds(elements.get(id)!));
  const left = Math.min(...members.map(b => b[0])), right = Math.max(...members.map(b => b[0] + b[2]));
  const top = Math.min(...members.map(b => b[1])), bottom = Math.max(...members.map(b => b[1] + b[3]));
  const lanes: LaneBounds[] = [];
  for (const [id, element] of elements) if (existing.has(id) && element.get('daliDiagramRole') === 'lane') {
    const [x, y, w, h] = bounds(element);
    const angle = element.get('rotate');
    lanes.push({ id, x, y, w, h, rotate: typeof angle === 'number' ? angle : 0 });
  }
  if (laneAtPoint(lanes, (left + right) / 2, (top + bottom) / 2)?.id !== owner || elements.get(owner)?.get('lockedBySelf') === true)
    throw new Error('Source lane changed');
  return owner;
}
const read = (db: AccountDatabase, account: string, id: string) => db.prepare('SELECT kind,result FROM operations WHERE member_id=? AND operation_id=?').get(account,id) as Receipt | undefined;
const rollback = Symbol('rollback');
type RecoveryIdentity = { operationId: string; identity: [string,string,string,string,string,number,string] };
function recoveryIdentity(body: unknown): RecoveryIdentity {
  const value = body as RecoveryIdentity;
  if (!value || typeof value !== 'object' || Object.keys(value).sort().join(',') !== 'identity,operationId' || !templateIdentity(value.operationId) ||
    !Array.isArray(value.identity) || value.identity.length !== 7 || value.identity[0] !== 'template-insert' || ![value.identity[1],value.identity[2],value.identity[4]].every(templateIdentity) ||
    typeof value.identity[3] !== 'string' || !/^[0-9a-f-]{36}$/.test(value.identity[3]) || !Number.isSafeInteger(value.identity[5]) || value.identity[5] < 1 || typeof value.identity[6] !== 'string' || !/^[a-f0-9]{64}$/.test(value.identity[6])) throw new Error();
  return value;
}
export function checkTemplateSource(doc: Y.Doc, source: TemplateEnvelope, ids: string[], initialBoard = false) {
  const blocks = doc.getMap<Y.Map<unknown>>('blocks');
  const surface = [...blocks.values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
  const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>;
  const remap = new Map(source.objects.map((object,index) => [object.id,ids[index]!]));
  if (initialBoard) {
    const page = [...blocks.values()].find(block => block.get('sys:flavour') === 'affine:page')!;
    for (const object of source.objects.filter(object => object.kind.includes(':'))) {
      const expected = object.parentId ? remap.get(object.parentId) : ['affine:note', 'djai:image-visual-edit'].includes(object.kind) ? page.get('sys:id') : surface.get('sys:id');
      const parents = [...blocks.values()].filter(block => (block.get('sys:children') as Y.Array<string>)?.toArray().includes(remap.get(object.id)!));
      if (parents.length !== 1 || parents[0]!.get('sys:id') !== expected) throw new Error('Source parent mismatch');
    }
  }
  const plain = (value: unknown): unknown => {
    if (value instanceof Y.Text) return value.toDelta();
    if (value instanceof Y.Map) return Object.fromEntries([...value].map(([key,child]) => [key,plain(child)]));
    if (value instanceof Y.Array) return value.toArray().map(plain);
    return value;
  };
  const canonical = (value: unknown) => JSON.stringify(value,(_key,v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a],[b]) => a.localeCompare(b))) : v);
  let offset: number[] | undefined;
  for (const [index,object] of source.objects.entries()) {
    const block = object.kind.includes(':'); const model = block ? blocks.get(ids[index]!) : elements.get(ids[index]!);
    if (!model || model.get(block ? 'sys:flavour' : 'type') !== object.kind) throw new Error('Source kind mismatch');
    for (const [key,raw] of Object.entries(object.props)) {
      const actual = plain(model.get(block ? `prop:${key}` : key)); let expected = raw;
      if (key === 'xywh') {
        // Native containers and connectors derive bounds from their members/endpoints.
        if (['group','mindmap','connector'].includes(object.kind)) continue;
        const a = JSON.parse(String(actual)) as number[], e = JSON.parse(String(raw)) as number[];
        if (initialBoard && object.kind === 'text') { if (a[0] !== e[0] || a[1] !== e[1] || a[2]! < 0 || a[3]! < 0) throw new Error('Source text geometry mismatch'); continue; }
        offset ??= [a[0]! - e[0]!, a[1]! - e[1]!];
        if (a[0] !== e[0]! + offset[0]! || a[1] !== e[1]! + offset[1]! || a[2] !== e[2] || a[3] !== e[3]) throw new Error('Source geometry mismatch');
        continue;
      }
      if (key === 'index') continue;
      if (key === 'children') expected = Object.fromEntries(Object.entries(raw as Record<string, unknown>).map(([id,value]) => [remap.get(id),value && typeof value === 'object' && 'parent' in value ? {...value,parent:remap.get(String(value.parent))} : value]));
      if (key === 'childElementIds') expected = Object.fromEntries(Object.keys(raw as object).map(id => [remap.get(id),true]));
      if (['source','target'].includes(key) && object.kind === 'connector') expected = {...raw as object,id:remap.get((raw as {id:string}).id)};
      if (key === 'imageId' || key === 'daliDiagramOwner') expected = remap.get(String(raw));
      if (key === 'labelXYWH' && Array.isArray(raw)) expected = [raw[0] + (offset?.[0] ?? 0), raw[1] + (offset?.[1] ?? 0), raw[2], raw[3]];
      if (key === 'baseX') expected = Number(raw) + (offset?.[0] ?? 0);
      if (key === 'baseY') expected = Number(raw) + (offset?.[1] ?? 0);
      if (key === 'title' && typeof expected === 'string' && Array.isArray(actual)) expected = [{insert:expected}];
      if (canonical(actual) !== canonical(expected)) throw new Error(`Source property mismatch: ${key}`);
    }
  }
}

export function registerInsertionRoutes(app: FastifyInstance, config: AuthConfig, database: AccountDatabase, now: () => number, beforeCommit?: BeforeCommit, collaboration?: CollaborationBroker) {
  app.post('/api/templates/insertions', { bodyLimit: 12 * 1024 * 1024 }, async (request, reply) => {
    if (!requireMutation(request,reply,config)) return;
    const member = templateActor(database,request,reply,now); if (!member) return;
    let intent: Intent; try { intent = validate(request.body); } catch { return reply.code(400).send({ code: 'INVALID_TEMPLATE_INSERTION' }); }
    const kind = identity(intent);
    await beforeCommit?.();
    let expanded = false;
    try { return database.transaction(() => {
      const latest = templateActor(database,request,reply,now); if (!latest || latest.accountId !== member.accountId) return;
      const board = requireBoardCapability(database,request,reply,intent.boardId,'write',now); if (!board) return;
      if (intent.epoch !== requireRecoveryEpoch(database,request,reply)) { if (!reply.sent) reply.code(409).send({ code: 'RECOVERY_EPOCH_MISMATCH' }); return; }
      if (!requireDurableWriteAdmission(database,request,reply)) return;
      const prior = read(database,member.accountId,intent.operationId);
      if (prior) { if (prior.kind !== kind) return reply.code(409).send({ code: 'TEMPLATE_INTENT_MISMATCH' }); return JSON.parse(prior.result); }
      const builtin = builtinEnvelope(intent.templateId);
      const template = builtin ? { id: intent.templateId, revision: 1, content_json: JSON.stringify(templateWireContent(builtin)) } : database.prepare('SELECT * FROM templates WHERE id=? AND member_id=?').get(intent.templateId,member.accountId) as TemplateRow | undefined;
      if (!template) return reply.code(404).send({ code: 'TEMPLATE_UNAVAILABLE' });
      if (!collaboration?.find(intent.connectionId,board.id,member.accountId)) return reply.code(409).send({code:'LIVE_CONNECTION_REQUIRED'});
      if (template.revision !== intent.templateRevision) return reply.code(409).send({ code: 'TEMPLATE_REVISION_CONFLICT' });
      if (hash(template.content_json) !== intent.sourceDigest) return reply.code(409).send({ code: 'TEMPLATE_SOURCE_CHANGED' });
      const stored = documentBytes(database,board,intent.docId);
      if (intent.docId !== board.content_doc_id || !stored || baselineDigest(stored) !== intent.baseline) return reply.code(409).send({ code: 'TEMPLATE_BASELINE_CHANGED' });
      const delta = Buffer.from(intent.delta,'base64');
      const before = new Y.Doc(), after = new Y.Doc();
      try {
        Y.applyUpdate(before,stored); Y.applyUpdate(after,stored);
        const writes = new Set<string>();
        const effects = applyNativeUpdate(before,after,delta,writes); const existing = nativeObjectIds(before);
        const created = [...nativeObjectIds(after)].filter(id => !existing.has(id));
        if (!effects) throw new Error('Source footprint unsupported');
        if (intent.targetFrameId) checkTargetMembership(before, after, JSON.parse(template.content_json), intent);
        else {
          const lane = placementLane(after, existing, intent);
          if (effects.objectIds.some(id => id === '$dali:metadata' || existing.has(id) && (id !== lane || writes.has(id))))
            throw new Error('Source changes existing content');
        }
        if (created.length !== intent.ids.length || created.some(id => !intent.ids.includes(id))) throw new Error('Source identity membership mismatch');
        if (JSON.parse(template.content_json).objects.length !== created.length) throw new Error('Source object count mismatch');
        checkTemplateSource(after,JSON.parse(template.content_json),intent.ids);
      } catch (error) { return reply.code(409).send({ code: 'TEMPLATE_DELTA_MISMATCH', ...(error instanceof Error && error.message.startsWith('Source ') ? {reason:error.message} : {}) }); }
      finally { before.destroy(); after.destroy(); }
      const assets = builtin ? builtin.assets.map(asset => ({blob_key:asset.key,mime:asset.mime,bytes:Buffer.from(asset.bytes),hash:asset.key})) : database.prepare('SELECT blob_key,mime,bytes,hash FROM template_blobs WHERE template_id=?').all(template.id) as { blob_key: string; mime: string; bytes: Buffer; hash: string }[];
      let total = (database.prepare('SELECT coalesce(sum(length(bytes)),0) AS n FROM board_blobs WHERE board_id=?').get(board.id) as { n: number }).n;
      for (const asset of assets) {
        validateStoredImage(asset.bytes,asset.mime,asset.blob_key,asset.hash);
        if (!database.prepare('SELECT 1 FROM board_blobs WHERE board_id=? AND blob_key=?').get(board.id,asset.blob_key)) total += asset.bytes.length;
        if (total > IMAGE_LIMITS.boardBytes) { reply.code(413).send({ code: 'PAYLOAD_REJECTED' }); throw rollback; }
        database.prepare('INSERT INTO board_blobs(board_id,blob_key,bytes,mime,hash) VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING').run(board.id,asset.blob_key,asset.bytes,asset.mime,asset.hash);
      }
      const nativeRequest = Object.assign(Object.create(request), { params: { boardId: board.id, docId: intent.docId }, body: delta,
        headers: { ...request.headers, 'x-dali-connection': intent.connectionId, 'x-dali-operation': intent.operationId, 'x-dali-reservation': intent.reservation } }) as FastifyRequest<{ Params: { boardId: string; docId: string }; Body: Buffer }>;
      const admitted = commitDocumentUpdate(database,nativeRequest,reply,now,collaboration);
      if (reply.sent || !admitted || !('acknowledged' in admitted)) throw rollback;
      expanded = true;
      const result = { ...admitted, operationId: intent.operationId, ids: intent.ids };
      database.prepare("INSERT INTO operations(member_id,operation_id,kind,status,board_id,result) VALUES(?,?,?,'completed',?,?)").run(member.accountId,intent.operationId,kind,board.id,JSON.stringify(result));
      reply.code(201); return result;
    })(); } catch (error) {
      if (expanded) {
        const connection = collaboration?.find(intent.connectionId,intent.boardId,member.accountId);
        if (connection) collaboration!.releaseObjects(connection,intent.reservation,intent.ids);
      }
      if (error === rollback) return reply; throw error;
    }
  });
  for (const action of ['status','reconcile'] as const) app.post(`/api/templates/insertions/${action}`, async (request,reply) => {
    if (!requireMutation(request,reply,config)) return;
    const member = templateActor(database,request,reply,now); if (!member) return;
    let input: RecoveryIdentity; try { input = recoveryIdentity(request.body); } catch { return reply.code(400).send({ code: 'INVALID_TEMPLATE_INSERTION' }); }
    const [,,docId,epoch] = input.identity; const boardId = input.identity[1];
    return database.transaction(() => {
      const board = requireBoardCapability(database,request,reply,boardId,'read',now); if (!board) return;
      if (docId !== board.content_doc_id) return reply.code(409).send({ code:'TEMPLATE_INTENT_MISMATCH' });
      if (epoch !== requireRecoveryEpoch(database,request,reply)) { if (!reply.sent) reply.code(409).send({ code: 'RECOVERY_EPOCH_MISMATCH' }); return; }
      const kind = JSON.stringify(input.identity); const prior = read(database,member.accountId,input.operationId);
      if (prior) { if (prior.kind !== kind) return reply.code(409).send({ code: 'TEMPLATE_INTENT_MISMATCH' }); return JSON.parse(prior.result); }
      if (action === 'status') return { status: 'unknown' };
      if (!requireDurableWriteAdmission(database,request,reply)) return;
      const result = { acknowledged: false, operationId: input.operationId, code: 'TEMPLATE_NOT_APPLIED' };
      database.prepare("INSERT INTO operations(member_id,operation_id,kind,status,board_id,result) VALUES(?,?,?,'completed',?,?)").run(member.accountId,input.operationId,kind,boardId,JSON.stringify(result));
      return result;
    })();
  });
}
