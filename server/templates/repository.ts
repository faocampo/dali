import { validateChart } from '../../src/gantt/model.js';
import { diagramMetadata, isDiagramConnector, validDiagramOwner } from '../../src/diagrams/metadata.js';
import { createHash, randomUUID } from 'node:crypto';
import type { TemplateEnvelope, TemplateObject } from '../../src/templates/types.js';
import { validateMindmapState } from '../../src/canvas/mindmap-state.js';
import { IMAGE_LIMITS, validateStoredImage } from '../boards/blobs.js';
import { runMigrations, type AccountDatabase } from '../storage/database.js';

export const TEMPLATE_LIMITS = { content: 8 * 1024 * 1024, request: 12 * 1024 * 1024, objects: 10000, stageMs: 86400000 };
export const templateSchemaV15 = `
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
export function migrateTemplates(database: AccountDatabase) { runMigrations(database, [{ version: 15, sql: templateSchemaV15 }]); }
export const templateIdentity = (value: unknown): value is string => typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value);
export function templateName(value: unknown): string {
  if (typeof value !== 'string' || !value.trim() || [...value.trim()].length > 120) throw new Error('Invalid template name');
  return value.trim();
}
function record(value: unknown): asserts value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) throw new Error('Invalid template object');
}
function keys(value: Record<string, unknown>, allowed: string) {
  if (Object.keys(value).some(key => !allowed.split(' ').includes(key))) throw new Error('Unexpected template property');
}
function finiteJson(value: unknown, depth = 0): void {
  if (depth > 128) throw new Error('Template nesting limit');
  if (typeof value === 'number') { if (!Number.isFinite(value)) throw new Error('Nonfinite template property'); return; }
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return;
  if (Array.isArray(value)) { value.forEach(item => finiteJson(item, depth + 1)); return; }
  record(value);
  for (const [key, item] of Object.entries(value)) {
    if (['__proto__','prototype','constructor'].includes(key)) throw new Error('Unsafe template property');
    finiteJson(item, depth + 1);
  }
}
const fields: Record<TemplateObject['kind'], string> = {
  shape: 'daliGantt daliDiagramRole daliDiagramOwner shapeType shapeStyle radius filled fillColor strokeColor strokeWidth strokeStyle roughness shadow text fontFamily fontSize fontWeight fontStyle color textAlign textHorizontalAlign textVerticalAlign textDisplay textResizing padding maxWidth',
  text: 'text fontFamily fontSize fontWeight fontStyle color textAlign hasMaxWidth', brush: 'points color lineWidth', group: 'children title showTitle', mindmap: 'children layoutType style',
  connector: 'daliDiagramRole source target mode stroke strokeWidth strokeStyle rough roughness frontEndpointStyle rearEndpointStyle text labelXYWH labelOffset labelStyle labelDisplay labelConstraints controllers',
  'affine:frame': 'title childElementIds background daliMockupScreen', 'affine:note': 'background displayMode edgeless', 'affine:paragraph': 'text type collapsed',
  'affine:image': 'sourceId width height size caption',
  'djai:image-visual-edit': 'imageId sourceId processedSourceId brightness contrast cropLeft cropTop cropRight cropBottom baseX baseY baseWidth baseHeight basePixelWidth basePixelHeight baseSize',
};
function rect(value: unknown): number[] {
  const parsed: unknown = typeof value === 'string' ? JSON.parse(value) : null;
  if (!Array.isArray(parsed) || parsed.length !== 4 || !parsed.every(Number.isFinite) || parsed[2] < 0 || parsed[3] < 0) throw new Error('Invalid template bounds');
  return parsed;
}
function richText(value: unknown) {
  if (!Array.isArray(value)) throw new Error('Invalid template rich text');
  for (const delta of value) {
    record(delta); keys(delta, 'insert attributes'); if (typeof delta.insert !== 'string') throw new Error('Invalid text insert');
    if (delta.attributes !== undefined) {
      record(delta.attributes); keys(delta.attributes, 'bold italic underline strike code link color background');
      for (const [key, attribute] of Object.entries(delta.attributes)) {
        if (key === 'link' && (typeof attribute !== 'string' || !/^(https?:|mailto:)/i.test(attribute))) throw new Error('Invalid template link');
        if (!['string','boolean'].includes(typeof attribute)) throw new Error('Invalid text attribute');
      }
    }
  }
}
function color(value: unknown) {
  if (typeof value === 'string') return;
  record(value); keys(value, 'normal dark light');
  if (!(typeof value.normal === 'string' && Object.keys(value).length === 1) && !(typeof value.dark === 'string' && typeof value.light === 'string' && Object.keys(value).length === 2)) throw new Error('Invalid native color');
}
function nativeProperties(props: Record<string, unknown>) {
  const structured = new Set(['daliGantt','text','title','children','childElementIds','source','target','points','padding','shadow','edgeless','labelXYWH','labelOffset','labelStyle','labelConstraints','controllers']);
  for (const [field, value] of Object.entries(props)) {
    if (['fillColor','strokeColor','color','stroke','background'].includes(field)) { color(value); continue; }
    if (!structured.has(field) && value !== null && !['string','number','boolean'].includes(typeof value)) throw new Error('Invalid native scalar');
  }
  if (props.text !== undefined) richText(props.text);
  for (const field of ['padding','labelXYWH']) if (props[field] !== undefined) {
    const value = props[field];
    if (!Array.isArray(value) || value.length !== (field === 'padding' ? 2 : 4) || !value.every(Number.isFinite)) throw new Error('Invalid native tuple');
  }
  if (props.points !== undefined && (!Array.isArray(props.points) || !props.points.every(point => Array.isArray(point) && (point.length === 2 || point.length === 3 && point[2] >= 0 && point[2] <= 1) && point.every(Number.isFinite)))) throw new Error('Invalid brush points');
  const shapes: Record<string, string> = { shadow: 'blur offsetX offsetY color', labelOffset: 'distance anchor', labelConstraints: 'hasMaxWidth maxWidth', labelStyle: 'color fontFamily fontSize fontStyle fontWeight textAlign' };
  for (const [field, allowed] of Object.entries(shapes)) if (props[field] !== undefined && props[field] !== null) {
    const value = props[field]; record(value); keys(value, allowed);
    for (const [key, item] of Object.entries(value)) if (key === 'color') color(item); else if (!['string','number','boolean'].includes(typeof item)) throw new Error('Invalid native style');
  }
  if (props.edgeless !== undefined) {
    record(props.edgeless); keys(props.edgeless, 'style'); record(props.edgeless.style); keys(props.edgeless.style, 'borderRadius borderSize borderStyle shadowType');
    if (Object.values(props.edgeless.style).some(value => !['string','number'].includes(typeof value))) throw new Error('Invalid note style');
  }
}
export type TemplateManifest = { key: string; mime: 'image/png' | 'image/jpeg'; size: number }[];
export type TemplateContent = Omit<TemplateEnvelope, 'assets'> & { assets: TemplateManifest };
/** Accept native bytes internally and canonical base64 at the HTTP boundary. */
export function validateTemplateEnvelope(input: unknown, staged = false): TemplateEnvelope | TemplateContent {
  record(input); keys(input, 'version serializer objects assets');
  if (input.version !== 1 || input.serializer !== 'blocksuite-0.22.4' || !Array.isArray(input.objects) || !input.objects.length || input.objects.length > TEMPLATE_LIMITS.objects || !Array.isArray(input.assets)) throw new Error('Invalid template format');
  finiteJson(input.objects);
  if (Buffer.byteLength(JSON.stringify(input.objects)) > TEMPLATE_LIMITS.content) throw new Error('Template content limit');
  const objects = input.objects as TemplateObject[];
  const seen = new Map<string, TemplateObject>(); const edges = new Map<string, string[]>(); const required = new Set<string>();
  for (const object of objects) {
    record(object); keys(object, 'id kind parentId props'); record(object.props);
    if (!templateIdentity(object.id) || seen.has(object.id) || !Object.hasOwn(fields, object.kind)) throw new Error('Invalid template identity or kind');
    keys(object.props, 'xywh rotate index ' + fields[object.kind]);
    if (object.kind === 'affine:frame' && Object.hasOwn(object.props, 'daliMockupScreen') && object.props.daliMockupScreen !== 1) throw new Error('Unsupported mockup screen marker');
    const role = object.props.daliDiagramRole, owner = object.props.daliDiagramOwner;
    if (role !== undefined || owner !== undefined) {
      const metadata = diagramMetadata(role, owner);
      if (!metadata || isDiagramConnector(metadata.role) !== (object.kind === 'connector')) throw new Error('Invalid diagram role');
      if (owner !== undefined && (typeof owner !== 'string' || !validDiagramOwner(metadata.role, seen.get(owner)?.props.daliDiagramRole))) throw new Error('Invalid diagram membership');
    }
    validateChart(object.kind, object.props);
    nativeProperties(object.props);
    const dependencies: string[] = [];
    if (object.parentId !== undefined) {
      if (!templateIdentity(object.parentId) || !['affine:note','affine:paragraph'].includes(seen.get(object.parentId)?.kind ?? '') || object.kind !== 'affine:paragraph') throw new Error('Invalid block parent');
      dependencies.push(object.parentId);
    }
    if (object.props.xywh !== undefined) rect(object.props.xywh);
    // Native containers and connectors derive geometry from their validated
    // children/endpoints and omit xywh from their persisted snapshots.
    if (!['affine:paragraph','djai:image-visual-edit','group','mindmap','connector'].includes(object.kind) && object.props.xywh === undefined) throw new Error('Missing template geometry');
    for (const field of ['text', 'title']) if (object.props[field] !== undefined && typeof object.props[field] !== 'string') richText(object.props[field]);
    if (object.kind === 'group' || object.kind === 'mindmap') {
      record(object.props.children);
      const children = Object.entries(object.props.children);
      if (!children.length || children.some(([id]) => !seen.has(id))) throw new Error('Invalid template children');
      dependencies.push(...children.map(([id]) => id));
      if (object.kind === 'mindmap') {
        const nodes = children.map(([id, detail]) => {
          record(detail); keys(detail, 'parent index collapsed');
          if (typeof detail.index !== 'string' || (detail.parent !== undefined && typeof detail.parent !== 'string') || (detail.collapsed !== undefined && typeof detail.collapsed !== 'boolean')) throw new Error('Invalid mind map detail');
          return { id, index: detail.index, parent: detail.parent, collapsed: detail.collapsed, bounds: rect(seen.get(id)!.props.xywh) };
        });
        const validated = validateMindmapState(nodes);
        if ([...validated.depth.values()].some(depth => depth > 128)) throw new Error('Mind map depth');
      } else if (children.some(([, detail]) => detail !== true)) throw new Error('Invalid group membership');
    }
    if (object.kind === 'connector') for (const endpoint of ['source','target']) {
      const value = object.props[endpoint]; record(value); keys(value, 'id position');
      if (!templateIdentity(value.id) || !seen.has(value.id)) throw new Error('Unresolved connection');
      if (value.position !== undefined && (!Array.isArray(value.position) || value.position.length !== 2 || !value.position.every(Number.isFinite))) throw new Error('Invalid endpoint');
      dependencies.push(value.id);
    }
    if (object.kind === 'affine:image' || object.kind === 'djai:image-visual-edit') {
      for (const field of object.kind === 'affine:image' ? ['sourceId'] : ['sourceId','processedSourceId']) {
        const key = object.props[field]; if (typeof key !== 'string' || !/^[A-Za-z0-9_-]{43}=$/.test(key)) throw new Error('Invalid image reference'); required.add(key);
      }
      if (object.kind === 'djai:image-visual-edit') {
        const image = seen.get(String(object.props.imageId));
        if (!image || image.kind !== 'affine:image' || image.props.sourceId !== object.props.processedSourceId) throw new Error('Invalid image companion');
        dependencies.push(image.id);
      }
    }
    seen.set(object.id, object); edges.set(object.id, dependencies);
  }
  for (const object of objects) if (object.kind === 'affine:frame' && object.props.childElementIds !== undefined) {
    record(object.props.childElementIds);
    for (const [id, included] of Object.entries(object.props.childElementIds)) {
      if (included !== true || !seen.has(id) || id === object.id) throw new Error('Invalid frame membership');
      edges.get(object.id)!.push(id);
    }
  }
  const visiting = new Set<string>(), done = new Set<string>();
  const visit = (id: string, depth = 0) => { if (depth > 128 || visiting.has(id)) throw new Error('Template graph cycle'); if (done.has(id)) return; visiting.add(id); for (const child of edges.get(id) ?? []) visit(child, depth + 1); visiting.delete(id); done.add(id); };
  for (const id of seen.keys()) visit(id);
  const identities = new Set<string>(); let total = 0;
  const assets = input.assets.map(value => {
    record(value); keys(value, staged ? 'key mime size' : 'key mime bytes');
    if (typeof value.key !== 'string' || !required.has(value.key) || identities.has(value.key) || !['image/png','image/jpeg'].includes(String(value.mime))) throw new Error('Invalid image manifest');
    identities.add(value.key); const mime = value.mime as 'image/png' | 'image/jpeg';
    if (staged) {
      if (!Number.isSafeInteger(value.size) || (value.size as number) <= 0 || (value.size as number) > IMAGE_LIMITS.bytes) throw new Error('Invalid image size');
      total += value.size as number; return { key: value.key, mime, size: value.size as number };
    }
    if (!(value.bytes instanceof Uint8Array) && typeof value.bytes !== 'string') throw new Error('Invalid image bytes');
    if (typeof value.bytes === 'string' && value.bytes.length > Math.ceil(IMAGE_LIMITS.bytes / 3) * 4) throw new Error('Image byte limit');
    const bytes = Buffer.from(value.bytes as string, typeof value.bytes === 'string' ? 'base64' : undefined);
    if (typeof value.bytes === 'string' && bytes.toString('base64') !== value.bytes) throw new Error('Invalid base64');
    validateStoredImage(bytes, mime, value.key); total += bytes.length; return { key: value.key, mime, bytes };
  });
  if (total > IMAGE_LIMITS.boardBytes || identities.size !== required.size) throw new Error('Incomplete template media');
  return { version: 1, serializer: 'blocksuite-0.22.4', objects: structuredClone(objects), assets } as TemplateEnvelope | TemplateContent;
}
export function templateContent(envelope: TemplateEnvelope): TemplateContent {
  return { ...envelope, assets: envelope.assets.map(asset => ({ key: asset.key, mime: asset.mime, size: asset.bytes.length })) };
}
function canonical(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.entries(value).sort(([a],[b]) => a.localeCompare(b)).map(([key,item]) => JSON.stringify(key) + ':' + canonical(item)).join(',') + '}';
  return JSON.stringify(value);
}
export type TemplateIntent = { operationId: string; kind: 'create' | 'rename' | 'replace' | 'delete'; epoch: string; targetId?: string; expectedRevision?: number; sourceBoardId?: string; sourceRevision?: number; name?: string; envelope?: TemplateContent };
export function templateIntentDigest(intent: TemplateIntent): string { return createHash('sha256').update(canonical(intent)).digest('hex'); }
export function validateTemplateIntent(value: unknown, staged = false): { intent: TemplateIntent; envelope?: TemplateEnvelope } {
  record(value); keys(value, 'operationId kind epoch targetId expectedRevision sourceBoardId sourceRevision name envelope');
  if (!templateIdentity(value.operationId) || !['create','rename','replace','delete'].includes(String(value.kind)) || typeof value.epoch !== 'string' || !/^[0-9a-f-]{36}$/.test(value.epoch)) throw new Error('Invalid template intent');
  const capture = value.kind === 'create' || value.kind === 'replace';
  if (capture ? !templateIdentity(value.sourceBoardId) || !Number.isSafeInteger(value.sourceRevision) || Number(value.sourceRevision) < 1 : value.sourceBoardId !== undefined || value.sourceRevision !== undefined || value.envelope !== undefined) throw new Error('Invalid source scope');
  if (value.kind === 'create' ? value.targetId !== undefined || value.expectedRevision !== undefined : !templateIdentity(value.targetId) || !Number.isSafeInteger(value.expectedRevision) || Number(value.expectedRevision) < 1) throw new Error('Invalid target scope');
  if (value.kind === 'create' || value.kind === 'rename') { if (templateName(value.name) !== value.name) throw new Error('Template name must be trimmed'); }
  else if (value.name !== undefined) throw new Error('Unexpected template name');
  const envelope = capture ? validateTemplateEnvelope(value.envelope, staged) : undefined;
  const intent = { ...value, ...(envelope ? { envelope: staged ? envelope : templateContent(envelope as TemplateEnvelope) } : {}) } as TemplateIntent;
  return { intent, ...(!staged && envelope ? { envelope: envelope as TemplateEnvelope } : {}) };
}
export type TemplateRow = { id: string; member_id: string; name: string; revision: number; content_json: string; created_at: number; updated_at: number };
export type TemplateReceipt = { member_id: string; operation_id: string; kind: TemplateIntent['kind']; target_id: string | null; source_id: string | null; source_revision: number | null; expected_revision: number | null; epoch: string; digest: string; status: 'staging' | 'committed' | 'rejected' | 'expired'; result_json: string };
export const readTemplateReceipt = (database: AccountDatabase, member: string, operation: string) => database.prepare('SELECT * FROM template_receipts WHERE member_id=? AND operation_id=?').get(member, operation) as TemplateReceipt | undefined;
export function writeTemplateReceipt(database: AccountDatabase, member: string, intent: TemplateIntent, status: TemplateReceipt['status'], result: object) {
  database.prepare(`INSERT INTO template_receipts(member_id,operation_id,kind,target_id,source_id,source_revision,expected_revision,epoch,digest,status,result_json) VALUES(?,?,?,?,?,?,?,?,?,?,?)`)
    .run(member, intent.operationId, intent.kind, intent.targetId ?? null, intent.sourceBoardId ?? null, intent.sourceRevision ?? null, intent.expectedRevision ?? null, intent.epoch, templateIntentDigest(intent), status, JSON.stringify(result));
}
export function publishTemplate(database: AccountDatabase, member: string, intent: TemplateIntent, envelope: TemplateEnvelope | undefined, now: number) {
  if (!database.inTransaction) throw new Error('Template publication requires transaction');
  if (intent.kind === 'create' || intent.kind === 'replace') validateTemplateEnvelope(envelope);
  const id = intent.kind === 'create' ? randomUUID() : intent.targetId!;
  const revision = intent.kind === 'create' ? 1 : intent.expectedRevision! + 1;
  if (intent.kind === 'create') database.prepare('INSERT INTO templates(id,member_id,name,revision,content_json,created_at,updated_at) VALUES(?,?,?,1,?,?,?)').run(id, member, intent.name!, JSON.stringify(templateContent(envelope!)), now, now);
  else {
    const current = database.prepare('SELECT revision FROM templates WHERE id=? AND member_id=?').get(id, member) as { revision: number } | undefined;
    if (current?.revision !== intent.expectedRevision) throw new Error('Template revision changed');
    if (intent.kind === 'delete') database.prepare('DELETE FROM templates WHERE id=? AND member_id=?').run(id, member);
    else if (intent.kind === 'rename') database.prepare('UPDATE templates SET name=?,revision=?,updated_at=? WHERE id=? AND member_id=?').run(templateName(intent.name), revision, now, id, member);
    else {
      database.prepare('UPDATE templates SET content_json=?,revision=?,updated_at=? WHERE id=? AND member_id=?').run(JSON.stringify(templateContent(envelope!)), revision, now, id, member);
      database.prepare('DELETE FROM template_blobs WHERE template_id=?').run(id);
    }
  }
  if (intent.kind === 'create' || intent.kind === 'replace') for (const asset of envelope!.assets) database.prepare('INSERT INTO template_blobs(template_id,blob_key,mime,bytes,hash) VALUES(?,?,?,?,?)').run(id, asset.key, asset.mime, Buffer.from(asset.bytes), asset.key);
  const result = { acknowledged: true, operationId: intent.operationId, templateId: id, revision };
  const prior = readTemplateReceipt(database, member, intent.operationId);
  if (prior) {
    if (prior.status !== 'staging' || prior.digest !== templateIntentDigest(intent)) throw new Error('Template stage changed');
    database.prepare("UPDATE template_receipts SET status='committed',result_json=? WHERE member_id=? AND operation_id=?").run(JSON.stringify(result), member, intent.operationId);
    database.prepare('DELETE FROM template_stages WHERE member_id=? AND operation_id=?').run(member, intent.operationId);
  } else writeTemplateReceipt(database, member, intent, 'committed', result);
  return result;
}

export const templateTables = ['templates','template_blobs','template_receipts','template_stages','template_stage_blobs'];
/** Validate a completed copy without migrating or mutating any durable records. */
export function validateTemplateStorage(database: AccountDatabase) {
  for (const row of database.prepare('SELECT * FROM templates').iterate() as Iterable<TemplateRow>) {
    if (!templateIdentity(row.id) || !templateIdentity(row.member_id) || templateName(row.name) !== row.name || !Number.isSafeInteger(row.revision) || row.revision < 1 ||
        !Number.isSafeInteger(row.created_at) || row.created_at < 0 || !Number.isSafeInteger(row.updated_at) || row.updated_at < row.created_at || Buffer.byteLength(row.content_json) > TEMPLATE_LIMITS.request) throw new Error('Invalid saved template');
    const content = validateTemplateEnvelope(JSON.parse(row.content_json), true) as TemplateContent;
    const assets = database.prepare('SELECT blob_key AS key,mime,bytes,hash FROM template_blobs WHERE template_id=? ORDER BY blob_key').all(row.id) as { key: string; mime: string; bytes: Buffer; hash: string }[];
    for (const asset of assets) {
      validateStoredImage(asset.bytes, asset.mime, asset.key, asset.hash);
      const expected = content.assets.find(value => value.key === asset.key);
      if (!expected || expected.mime !== asset.mime || expected.size !== asset.bytes.length) throw new Error('Template manifest mismatch');
    }
    validateTemplateEnvelope({ ...content, assets: assets.map(({ key, mime, bytes }) => ({ key, mime, bytes })) });
  }
  for (const receipt of database.prepare('SELECT * FROM template_receipts').iterate() as Iterable<TemplateReceipt>) {
    if (![receipt.member_id, receipt.operation_id].every(templateIdentity) || !['create','rename','replace','delete'].includes(receipt.kind) || !/^[a-f0-9]{64}$/.test(receipt.digest) || !/^[0-9a-f-]{36}$/.test(receipt.epoch) || receipt.result_json.length > 1024) throw new Error('Invalid template receipt');
    const capture = receipt.kind === 'create' || receipt.kind === 'replace';
    if (capture ? !templateIdentity(receipt.source_id) || !Number.isSafeInteger(receipt.source_revision) || receipt.source_revision! < 1 : receipt.source_id !== null || receipt.source_revision !== null) throw new Error('Invalid receipt source');
    if (receipt.kind === 'create' ? receipt.target_id !== null || receipt.expected_revision !== null : !templateIdentity(receipt.target_id) || !Number.isSafeInteger(receipt.expected_revision) || receipt.expected_revision! < 1) throw new Error('Invalid receipt target');
    const result = JSON.parse(receipt.result_json); record(result);
    if (result.operationId !== receipt.operation_id) throw new Error('Invalid receipt operation');
    if (receipt.status === 'committed') {
      if (Object.keys(result).sort().join(',') !== 'acknowledged,operationId,revision,templateId' || result.acknowledged !== true || !templateIdentity(result.templateId) || !Number.isSafeInteger(result.revision) || Number(result.revision) < 1 || (receipt.target_id !== null && result.templateId !== receipt.target_id)) throw new Error('Invalid committed template receipt');
    } else if (receipt.status === 'staging') {
      if (Object.keys(result).join(',') !== 'operationId' || !capture) throw new Error('Invalid staging receipt');
    } else if (receipt.status === 'rejected' || receipt.status === 'expired') {
      if (Object.keys(result).sort().join(',') !== 'acknowledged,code,operationId' || result.acknowledged !== false || result.code !== (receipt.status === 'expired' ? 'TEMPLATE_STAGE_EXPIRED' : 'TEMPLATE_NOT_APPLIED')) throw new Error('Invalid rejected template receipt');
    } else throw new Error('Invalid receipt state');
    const stage = database.prepare('SELECT * FROM template_stages WHERE member_id=? AND operation_id=?').get(receipt.member_id, receipt.operation_id) as { intent_json: string; issued_at: number; expires_at: number } | undefined;
    if ((receipt.status === 'staging') !== !!stage) throw new Error('Invalid stage lifetime');
    if (!stage) continue;
    if (!Number.isSafeInteger(stage.issued_at) || stage.issued_at < 0 || !Number.isSafeInteger(stage.expires_at) || stage.expires_at !== stage.issued_at + TEMPLATE_LIMITS.stageMs || Buffer.byteLength(stage.intent_json) > TEMPLATE_LIMITS.request) throw new Error('Invalid stage expiry');
    const intent = validateTemplateIntent(JSON.parse(stage.intent_json), true).intent;
    if (intent.operationId !== receipt.operation_id || intent.kind !== receipt.kind || intent.epoch !== receipt.epoch || (intent.targetId ?? null) !== receipt.target_id || (intent.expectedRevision ?? null) !== receipt.expected_revision || (intent.sourceBoardId ?? null) !== receipt.source_id || (intent.sourceRevision ?? null) !== receipt.source_revision || templateIntentDigest(intent) !== receipt.digest) throw new Error('Invalid immutable stage');
    for (const image of database.prepare('SELECT * FROM template_stage_blobs WHERE member_id=? AND operation_id=?').iterate(receipt.member_id, receipt.operation_id) as Iterable<{ blob_key: string; mime: string; bytes: Buffer; hash: string }>) {
      validateStoredImage(image.bytes, image.mime, image.blob_key, image.hash);
      const expected = intent.envelope!.assets.find(asset => asset.key === image.blob_key);
      if (!expected || expected.mime !== image.mime || expected.size !== image.bytes.length) throw new Error('Invalid staged template image');
    }
  }
}
