import type { EditorHost } from '@blocksuite/affine/std';
import type { TemplateEnvelope, TemplateObject } from './types';
import { validateMindmapState } from '../canvas/mindmap-state';
import { captureTemplateAssets } from './assets';

export type CaptureBlock = { id: string; flavour: string; version?: number; props: Record<string, unknown>; children: CaptureBlock[] };
export type CaptureFinding = { kind: string; count: number; reason: 'unsupported' | 'external-connection'; message: string };
export type TemplateCapture = TemplateEnvelope & { scope: 'selection' | 'whole-board'; counts: Record<string, number>; findings: CaptureFinding[]; requiresAcknowledgement: boolean };
const fields: Record<TemplateObject['kind'], string> = {
  shape: 'daliGantt daliDiagramRole daliDiagramOwner shapeType shapeStyle radius filled fillColor strokeColor strokeWidth strokeStyle roughness shadow text fontFamily fontSize fontWeight fontStyle color textAlign textHorizontalAlign textVerticalAlign textDisplay textResizing padding maxWidth',
  text: 'text fontFamily fontSize fontWeight fontStyle color textAlign hasMaxWidth',
  brush: 'points color lineWidth',
  group: 'children title showTitle',
  mindmap: 'children layoutType style',
  connector: 'daliDiagramRole source target mode stroke strokeWidth strokeStyle rough roughness frontEndpointStyle rearEndpointStyle text labelXYWH labelOffset labelStyle labelDisplay labelConstraints controllers',
  'affine:frame': 'title childElementIds background daliMockupScreen',
  'affine:note': 'background displayMode edgeless',
  'affine:paragraph': 'text type collapsed',
  'affine:image': 'sourceId width height size caption',
  'djai:image-visual-edit': 'imageId sourceId processedSourceId brightness contrast cropLeft cropTop cropRight cropBottom baseX baseY baseWidth baseHeight basePixelWidth basePixelHeight baseSize',
};
const excluded = /^(djai:|dali:)(comment|draft|timer|vot|participant|access)/;
function rect(value: unknown): number[] {
  const bounds: unknown = typeof value === 'string' ? JSON.parse(value) : null;
  if (!Array.isArray(bounds) || bounds.length !== 4 || !bounds.every(Number.isFinite) || bounds[2] < 0 || bounds[3] < 0) throw new Error('Template geometry is invalid.');
  return bounds;
}
function freeze<T>(value: T): T {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
}
function decode(value: unknown, depth = 0): unknown {
  if (depth > 128) throw new Error('Template nesting limit exceeded.');
  if (typeof value === 'number' && !Number.isFinite(value)) throw new Error('Template geometry is invalid.');
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(item => decode(item, depth + 1));
  const record = value as Record<string, unknown>;
  if (record['affine:surface:text'] || record['$blocksuite:internal:text$']) return decode(record.delta, depth + 1);
  if (record['affine:surface:ymap']) return decode(record.json, depth + 1);
  return Object.fromEntries(Object.entries(record).map(([key, item]) => [key, decode(item, depth + 1)]));
}

/** Pure bounded closure over a stored snapshot; live views never define membership. */
export function captureTemplateSnapshot(root: CaptureBlock, selection: readonly string[]): TemplateCapture {
  const all = new Map<string, { id: string; kind: string; props: Record<string, unknown>; parentId?: string }>();
  let visited = 0;
  const walk = (block: CaptureBlock, parentId?: string, depth = 0) => {
    if (++visited > 10002 || depth > 128) throw new Error('Template content limit exceeded.');
    if (Object.hasOwn(fields, block.flavour) && block.version !== undefined && block.version !== 1) throw new Error('This template serializer version is unavailable.');
    if (block.flavour === 'affine:surface') {
      for (const [id, raw] of Object.entries(block.props.elements ?? {})) {
        const props = decode(raw) as Record<string, unknown>;
        if (all.has(id)) throw new Error('Duplicate template identity.');
        all.set(id, { id, kind: String(props.type), props });
        if (all.size > 10000) throw new Error('Template content limit exceeded.');
      }
    } else if (block.flavour !== 'affine:page') {
      if (all.has(block.id)) throw new Error('Duplicate template identity.');
      all.set(block.id, { id: block.id, kind: block.flavour, props: decode(block.props) as Record<string, unknown>, ...(parentId ? { parentId } : {}) });
    }
    for (const child of block.children) walk(child, block.flavour === 'affine:note' || block.flavour === 'affine:paragraph' ? block.id : undefined, depth + 1);
  };
  walk(root);
  if (all.size > 10000) throw new Error('Template content limit exceeded.');
  const included = new Set<string>(); const active = new Set<string>();
  const maps = [...all.values()].filter(object => object.kind === 'mindmap');
  for (const map of maps) {
    const children = map.props.children as Record<string, { parent?: string; index: string; collapsed?: boolean }>;
    const state = validateMindmapState(Object.entries(children).map(([id, detail]) => ({ id, ...detail, bounds: rect(all.get(id)?.props.xywh) })));
    if ([...state.depth.values()].some(depth => depth > 128)) throw new Error('Template nesting limit exceeded.');
  }
  const include = (id: string, depth = 0) => {
    if (depth > 128 || active.has(id)) throw new Error('Template container cycle or nesting limit.');
    if (included.has(id)) return;
    const object = all.get(id); if (!object) throw new Error('Captured selection has an unresolved object reference.');
    active.add(id);
    if (object.kind === 'group' || object.kind === 'mindmap') for (const child of Object.keys(object.props.children as object)) include(child, depth + 1);
    if (object.kind === 'affine:frame') {
      for (const child of Object.keys((object.props.childElementIds ?? {}) as object)) include(child, depth + 1);
      const [x, y, w, h] = rect(object.props.xywh) as [number, number, number, number];
      for (const candidate of all.values()) {
        if (object.props.daliMockupScreen === 1) break;
        if (candidate.id === id || !candidate.props.xywh) continue;
        const [cx, cy, cw, ch] = rect(candidate.props.xywh) as [number, number, number, number];
        if (cx >= x && cy >= y && cx + cw <= x + w && cy + ch <= y + h && (cw < w || ch < h)) include(candidate.id, depth + 1);
      }
    }
    for (const child of all.values()) if (child.parentId === id || child.props.daliDiagramOwner === id || (child.kind === 'djai:image-visual-edit' && child.props.imageId === id)) include(child.id, depth + 1);
    active.delete(id); included.add(id);
  };
  for (const id of selection.length ? selection : all.keys()) include(id);
  if (selection.length) for (const map of maps) {
    if (included.has(map.id)) continue;
    const children = map.props.children as Record<string, { parent?: string }>;
    const roots = Object.keys(children).filter(id => included.has(id));
    if (!roots.length) continue;
    const branch = (id: string) => { include(id); for (const [child, detail] of Object.entries(children)) if (detail.parent === id) branch(child); };
    roots.forEach(branch); included.add(map.id);
  }
  const findings: CaptureFinding[] = [];
  const finding = (kind: string, reason: CaptureFinding['reason']) => {
    const existing = findings.find(item => item.kind === kind && item.reason === reason);
    if (existing) existing.count++; else findings.push({ kind, count: 1, reason, message: reason === 'unsupported' ? 'Unsupported object will be omitted.' : 'Connection to an object outside this capture will be omitted.' });
  };
  for (const id of included) {
    const object = all.get(id)!;
    if (!Object.hasOwn(fields, object.kind)) { included.delete(id); if (!excluded.test(object.kind)) finding(object.kind, 'unsupported'); }
  }
  for (const object of all.values()) if (object.kind === 'connector') {
    const endpoints = ['source', 'target'].map(key => (object.props[key] as { id?: string })?.id);
    if (endpoints.some(id => id && !all.has(id))) throw new Error('Template connection has an unresolved object reference.');
    if (endpoints.every(id => id && included.has(id))) included.add(object.id);
    else if (included.has(object.id) || endpoints.some(id => id && included.has(id))) { included.delete(object.id); finding('connector', 'external-connection'); }
  }
  const objects: TemplateObject[] = [];
  const pending = new Set(included);
  while (pending.size) {
    const before = pending.size;
    for (const id of pending) {
      const object = all.get(id)!; const kind = object.kind as TemplateObject['kind'];
      if (object.parentId && pending.has(object.parentId)) continue;
      if (typeof object.props.daliDiagramOwner === 'string' && pending.has(object.props.daliDiagramOwner)) continue;
      if ((kind === 'group' || kind === 'mindmap') && Object.keys(object.props.children as object).some(id => pending.has(id))) continue;
      if (kind === 'connector' && ['source', 'target'].some(key => pending.has((object.props[key] as { id: string }).id))) continue;
      if (kind === 'djai:image-visual-edit' && pending.has(String(object.props.imageId))) continue;
      const props = Object.fromEntries(('xywh rotate index ' + fields[kind]).split(' ').filter(key => Object.hasOwn(object.props, key)).map(key => [key, structuredClone(object.props[key])]));
      if (props.xywh !== undefined) rect(props.xywh);
      if (typeof props.daliDiagramOwner === 'string' && !included.has(props.daliDiagramOwner)) delete props.daliDiagramOwner;
      if (kind === 'group' || kind === 'mindmap') props.children = Object.fromEntries(Object.entries(props.children as Record<string, unknown>).filter(([id]) => included.has(id)).map(([id, detail]) => {
        if (kind === 'mindmap') { const value = { ...(detail as Record<string, unknown>) }; if (!included.has(String(value.parent))) delete value.parent; return [id, value]; }
        return [id, detail];
      }));
      if (kind === 'affine:frame') {
        props.childElementIds = Object.fromEntries(Object.keys((props.childElementIds ?? {}) as object).filter(id => included.has(id)).map(id => [id, true]));
        if (props.daliMockupScreen !== 1) delete props.daliMockupScreen;
      }
      objects.push({ id, kind, props, ...(object.parentId && included.has(object.parentId) ? { parentId: object.parentId } : {}) }); pending.delete(id);
    }
    if (pending.size === before) throw new Error('Template container cycle.');
  }
  if (!objects.length) throw new Error(findings.length ? 'This capture has no supported content.' : 'There is no canvas content to save.');
  if (new TextEncoder().encode(JSON.stringify(objects)).length > 8 * 1024 * 1024) throw new Error('Template content byte limit exceeded.');
  const counts: Record<string, number> = {};
  for (const object of objects) counts[object.kind] = (counts[object.kind] ?? 0) + 1;
  return freeze({ version: 1, serializer: 'blocksuite-0.22.4', objects, assets: [], scope: selection.length ? 'selection' : 'whole-board', counts, findings, requiresAcknowledgement: findings.length > 0 });
}
export async function captureTemplateContent(host: EditorHost, selection: readonly string[]) {
  const store = host.store;
  if (!host.isConnected || store.readonly) throw new Error('Open an editable board to capture a template.');
  const transformer = host.store.getTransformer();
  let captured: TemplateCapture;
  try {
    const snapshot = transformer.docToSnapshot(host.store);
    if (!snapshot) throw new Error('Capture unavailable.');
    captured = captureTemplateSnapshot(snapshot.blocks, [...selection]);
  } finally { transformer[Symbol.dispose](); }
  const { getActiveAccessScope, getRecoveryRuntime } = await import('../canvas/runtime');
  const { runtime } = getRecoveryRuntime();
  const assertCurrent = () => {
    const scope = getActiveAccessScope();
    if (!host.isConnected || host.store !== store || store !== runtime.store || store.readonly || scope?.phase !== 'active' || !scope.canWrite ||
        scope.accountId !== runtime.scope.accountId || scope.boardId !== runtime.scope.boardId || scope.generation !== runtime.scope.generation || !runtime.workspace.live?.connected || !runtime.workspace.live.canEdit) throw new Error('Template capture access changed. Reopen the intended board.');
  };
  assertCurrent();
  const assets = await captureTemplateAssets(captured, async key => { assertCurrent(); const value = await store.blobSync.get(key); assertCurrent(); return value; });
  assertCurrent();
  return Object.freeze({ ...captured, assets, imageManifest: Object.freeze(assets.map(asset => Object.freeze({ key: asset.key, mime: asset.mime, bytes: asset.bytes.length }))) });
}
