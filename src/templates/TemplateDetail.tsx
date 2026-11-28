import { useCallback, useEffect, useRef, useState } from 'react';
import type { TemplateEnvelope } from './types';
import { BUILTIN_TEMPLATES, builtinEnvelope, templateContentDigest } from './catalog';
import { templatePreview } from './preview';

export type GalleryTemplate = { id: string; name: string; description: string; category?: string; revision: number; kind: 'builtin' | 'mine' };
export type ReviewedTemplate = GalleryTemplate & { envelope: TemplateEnvelope; digest: string };
export class TemplateUnavailable extends Error {}

function assertRequiredClosure(objects: TemplateEnvelope['objects']) {
  const fail = (): never => { throw new Error('Template content is incomplete. Required objects could not be loaded. Choose another template or retry.'); };
  const identities = new Map<string, number>(), dependencies = new Map<string, string[]>();
  const record = (value: unknown): Record<string, unknown> => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return fail();
    return value as Record<string, unknown>;
  };
  if (objects.length > 10000) fail();
  objects.forEach((object, index) => {
    if (!object || typeof object.id !== 'string' || !object.id || identities.has(object.id)) fail();
    record(object.props); identities.set(object.id, index);
  });
  objects.forEach((object, index) => {
    const refs: string[] = [];
    const require = (id: unknown, forward = false) => {
      if (typeof id !== 'string' || !identities.has(id) || (!forward && identities.get(id)! >= index)) fail();
      refs.push(id as string);
    };
    if (object.parentId !== undefined) require(object.parentId);
    if (object.kind === 'group' || object.kind === 'mindmap') {
      const children = record(object.props.children);
      for (const [id, detail] of Object.entries(children)) {
        require(id);
        if (object.kind === 'mindmap') {
          const parent = record(detail).parent;
          if (parent !== undefined && (typeof parent !== 'string' || !Object.hasOwn(children, parent))) fail();
        }
      }
    }
    if (object.kind === 'affine:frame') for (const id of Object.keys(record(object.props.childElementIds ?? {}))) require(id, true);
    if (object.kind === 'connector') for (const endpoint of ['source', 'target']) require(record(object.props[endpoint]).id);
    if (object.kind === 'djai:image-visual-edit') require(object.props.imageId);
    dependencies.set(object.id, refs);
  });
  const active = new Set<string>(), complete = new Set<string>();
  const visit = (id: string, depth = 0) => {
    if (active.has(id) || depth > 128) fail();
    if (complete.has(id)) return;
    active.add(id); dependencies.get(id)!.forEach(child => visit(child, depth + 1));
    active.delete(id); complete.add(id);
  };
  identities.forEach((_index, id) => visit(id));
}

export async function readGalleryTemplate(item: GalleryTemplate, accountId: string, signal: AbortSignal, assertCurrent: () => void): Promise<ReviewedTemplate> {
  assertCurrent();
  if (item.kind === 'builtin') {
    const envelope = builtinEnvelope(item.id);
    const definition = BUILTIN_TEMPLATES.find(value => value.id === item.id);
    if (!envelope || !definition) throw new TemplateUnavailable('This template is unavailable. Choose another template.');
    const digest = await templateContentDigest(envelope); assertCurrent();
    return { ...item, name: definition.name, description: definition.description, revision: 1, envelope, digest };
  }
  const request = async (path: string, image = false) => {
    assertCurrent();
    const response = await fetch(path, { signal, credentials: 'same-origin', cache: 'no-store', headers: { 'X-Dali-Account': accountId } });
    assertCurrent();
    if (!response.ok && image) throw new Error('Required images could not be loaded. Retry loading before using this template.');
    if (response.status === 404) throw new TemplateUnavailable('This template was removed. Choose another template.');
    if (!response.ok) throw new Error('This template could not be loaded. Retry loading when connected.');
    return response;
  };
  const raw = await (await request(`/api/templates/${encodeURIComponent(item.id)}`)).json() as { id: string; name: string; revision: number; envelope: Omit<TemplateEnvelope, 'assets'> & { assets: { key: string; mime: 'image/png' | 'image/jpeg'; size: number }[] } };
  assertCurrent();
  if (raw.envelope?.version !== 1 || raw.envelope.serializer !== 'blocksuite-0.22.4') throw new Error('This template uses unsupported content. Choose another template or check for an application update.');
  if (raw.id !== item.id || typeof raw.name !== 'string' || !Number.isSafeInteger(raw.revision) || raw.revision < 1 || !Array.isArray(raw.envelope.objects) || !raw.envelope.objects.length || !Array.isArray(raw.envelope.assets)) throw new Error('Template content is unavailable. Choose another template.');
  assertRequiredClosure(raw.envelope.objects);
  const assets: TemplateEnvelope['assets'] = [];
  for (const asset of raw.envelope.assets) {
    const response = await request(`/api/templates/${encodeURIComponent(item.id)}/media/${encodeURIComponent(asset.key)}`, true);
    const bytes = new Uint8Array(await response.arrayBuffer()); assertCurrent();
    if (bytes.length !== asset.size) throw new Error('Required images could not be loaded. Retry loading before using this template.');
    assets.push({ key: asset.key, mime: asset.mime, bytes });
  }
  const envelope: TemplateEnvelope = { ...raw.envelope, assets };
  const digest = await templateContentDigest(envelope); assertCurrent();
  return { ...item, name: raw.name, revision: raw.revision, envelope, digest };
}

// Native preview rendering owns temporary documents and styles; serialize those
// isolated renders while allowing account-scoped content requests in parallel.
let previewQueue: Promise<unknown> = Promise.resolve();
export function TemplateThumbnail({ item, accountId, assertCurrent, onReady }: { item: GalleryTemplate; accountId: string; assertCurrent(): void; onReady?(value: ReviewedTemplate): void }) {
  const image = useRef<HTMLImageElement | null>(null);
  const attachImage = useCallback((node: HTMLImageElement | null) => {
    if (!node) image.current?.removeAttribute('src');
    image.current = node;
  }, []);
  const [url, setUrl] = useState<string>(), [summary, setSummary] = useState(''), [error, setError] = useState('');
  const [loading, setLoading] = useState(true), [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true, ownedUrl: string | undefined;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    setLoading(true); setError(''); setUrl(undefined); setSummary('');
    const current = () => { if (!active) throw new Error('Preview closed.'); assertCurrent(); };
    void Promise.resolve().then(() => readGalleryTemplate(item, accountId, controller.signal, current)).then(value => {
      clearTimeout(timeout);
      const render = previewQueue.then(async () => {
        current(); const preview = await templatePreview(value.envelope); current();
        setSummary(preview.summary);
        if (preview.thumbnail) { ownedUrl = URL.createObjectURL(preview.thumbnail); setUrl(ownedUrl); }
        onReady?.(value);
      });
      previewQueue = render.catch(() => {});
      return render;
    }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Preview unavailable'); })
      .finally(() => { clearTimeout(timeout); if (active) setLoading(false); });
    return () => {
      active = false; controller.abort(); clearTimeout(timeout);
      if (ownedUrl) {
        if (image.current?.getAttribute('src') === ownedUrl) image.current.removeAttribute('src');
        URL.revokeObjectURL(ownedUrl);
      }
    };
  }, [item.id, item.kind, item.revision, accountId, attempt]);
  return <>
    <div className="template-gallery__preview" aria-busy={loading}>{url ? <img ref={attachImage} src={url} alt={`Template preview: ${item.name}${summary ? `: ${summary}` : ''}`} /> : <span>{loading ? 'Preparing preview…' : 'Preview unavailable'}</span>}</div>
    {onReady && <><p className="template-gallery__summary">{summary ? `Included: ${summary}` : 'Content is being checked before use.'}</p>
      {error && <p role="alert">{error}</p>}
      {!loading && !url && <button type="button" onClick={() => setAttempt(value => value + 1)}>Retry preview</button>}
    </>}
  </>;
}

export function TemplateDetail({ item, accountId, destination, assertCurrent, onReady }: { item: GalleryTemplate; accountId: string; destination: string; assertCurrent(): void; onReady(value: ReviewedTemplate): void }) {
  return <div className="template-gallery__body template-gallery__detail">
    <p>{item.description || 'Reusable canvas content. Each inserted copy can be edited independently.'}</p>
    <TemplateThumbnail key={`${item.id}:${item.revision}`} item={item} accountId={accountId} assertCurrent={assertCurrent} onReady={onReady} />
    <p className="template-gallery__summary">Destination: {destination}</p>
    {item.kind === 'mine' && <p className="template-gallery__summary">Private to you</p>}
  </div>;
}
