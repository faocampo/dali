import type { EditorHost } from '@blocksuite/affine/std';
import type { CanvasRuntime } from '../canvas/runtime';
import { templateContentDigest } from '../templates/catalog';
import { commitPreparedTemplateInsertion, prepareTemplateInsertion } from '../templates/native';
import { diagramEnvelope, diagramItems } from './catalog';
import { isDiagramConnector } from './metadata';

export async function insertDiagram(host: EditorHost, runtime: CanvasRuntime, id: string, point?: { x: number; y: number }): Promise<string[]> {
  const entry = diagramItems.find(item => item.id === id);
  const envelope = diagramEnvelope(id);
  if (!entry || !envelope) throw new Error('This diagram is unavailable.');
  if (entry.role && isDiagramConnector(entry.role)) throw new Error('Choose a source and target to connect.');
  const source = { templateId: id, templateRevision: 1, sourceDigest: await templateContentDigest(envelope) };
  const prepared = await prepareTemplateInsertion(host, runtime, envelope, source, undefined, false, point);
  const result = await commitPreparedTemplateInsertion(prepared);
  return result.ids;
}
