import type { TemplateEnvelope } from './types';

export async function captureTemplateAssets(envelope: TemplateEnvelope, read: (key: string) => Promise<Blob | null>): Promise<TemplateEnvelope['assets']> {
  const keys = new Set<string>();
  for (const object of envelope.objects) {
    if (!['affine:image', 'djai:image-visual-edit'].includes(object.kind)) continue;
    for (const field of object.kind === 'affine:image' ? ['sourceId'] : ['sourceId', 'processedSourceId']) {
      const key = object.props[field];
      if (typeof key !== 'string' || !/^[A-Za-z0-9_-]{43}=$/.test(key)) throw new Error('A required template image is missing.');
      keys.add(key);
    }
    if (object.kind === 'djai:image-visual-edit') {
      const image = envelope.objects.find(image => image.id === object.props.imageId && image.kind === 'affine:image');
      if (!image || image.props.sourceId !== object.props.processedSourceId) throw new Error('Template image companion is inconsistent.');
    }
  }
  const result: TemplateEnvelope['assets'] = [];
  let total = 0;
  const { validateImage, IMAGE_LIMITS } = await import('../canvas/image-input');
  for (const key of keys) {
    const blob = await read(key);
    if (!blob) throw new Error('A required template image is missing. Restore the image and retry.');
    if (!['image/png', 'image/jpeg'].includes(blob.type) || !blob.size || blob.size > IMAGE_LIMITS.bytes || (total += blob.size) > 256 * 1024 * 1024) throw new Error('Template image type or byte limit is invalid.');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const hash = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)))).replaceAll('+', '-').replaceAll('/', '_');
    if (hash !== key) throw new Error('Template image integrity check failed.');
    await validateImage(new File([bytes], 'template-image', { type: blob.type }));
    const mime = blob.type as 'image/png' | 'image/jpeg';
    // Typed arrays cannot be deeply frozen. Every consumer receives its own bytes.
    result.push(Object.freeze({ key, mime, get bytes() { return new Uint8Array(bytes); } }));
  }
  return Object.freeze(result) as TemplateEnvelope['assets'];
}
