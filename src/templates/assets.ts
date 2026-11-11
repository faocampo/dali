import type { TemplateEnvelope } from './types';

export async function captureTemplateAssets(_envelope: TemplateEnvelope, _read: (key: string) => Promise<Blob | null>, _validate?: (blob: Blob) => Promise<void>): Promise<TemplateEnvelope['assets']> {
  return [];
}
