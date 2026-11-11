import type { TemplateEnvelope } from './types';

export async function templatePreview(envelope: TemplateEnvelope, _render: (envelope: TemplateEnvelope) => Promise<Blob>) {
  return { envelope, thumbnail: null as Blob | null, status: 'unavailable', summary: '' };
}
