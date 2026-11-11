import type { EditorHost } from '@blocksuite/affine/std';
import type { TemplateEnvelope } from './types';

export type CaptureBlock = { id: string; flavour: string; props: Record<string, unknown>; children: CaptureBlock[] };
export function captureTemplateSnapshot(_root: CaptureBlock, _selection: readonly string[]): TemplateEnvelope {
  return { version: 1, serializer: 'blocksuite-0.22.4', objects: [], assets: [] };
}
export async function captureTemplateContent(host: EditorHost, selection: readonly string[]) {
  const transformer = host.store.getTransformer();
  try {
    const snapshot = transformer.docToSnapshot(host.store);
    if (!snapshot) throw new Error('Capture unavailable.');
    return captureTemplateSnapshot(snapshot.blocks, selection);
  } finally { transformer[Symbol.dispose](); }
}
