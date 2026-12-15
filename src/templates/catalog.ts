import { chartObject, ganttWorkshop } from '../gantt/starter.js';
import { diagramEnvelope } from '../diagrams/catalog.js';
import { mockupEnvelope } from '../mockups/catalog.js';
import { creativeStarters, discoveryWorkshops } from './creative-workshops.js';
import { frameworkWorkshops } from './framework-workshops.js';
import type { TemplateEnvelope } from './types.js';
import type { Workshop } from './workshop-canvas.js';

export type LegacyTemplateId = 'blank' | 'brainstorm' | 'mood-board' | 'storyboard';
export type BoardTemplate = Workshop & { boardTitle: string };

function boardTemplate(workshop: Workshop): BoardTemplate {
  return { ...workshop, boardTitle: workshop.name };
}

const blank: BoardTemplate = { id: 'blank', name: 'Blank', boardTitle: 'Untitled board', category: 'Blank',
  description: 'Start with an empty infinite canvas.', compose: () => [] };
const starters = creativeStarters.map(boardTemplate);
export const LEGACY_TEMPLATES: readonly BoardTemplate[] = [blank, ...starters];
export const EXERCISE_TEMPLATES: readonly BoardTemplate[] = [...frameworkWorkshops, ...discoveryWorkshops, ganttWorkshop].map(boardTemplate);
export const BUILTIN_TEMPLATES: readonly BoardTemplate[] = [blank, ...EXERCISE_TEMPLATES, ...starters];

/** Browser previews, board creation and server admission resolve the same fresh graph. */
export function builtinEnvelope(id: string): TemplateEnvelope | undefined {
  if (id.startsWith('diagram-')) return diagramEnvelope(id);
  if (id.startsWith('mockup-')) return mockupEnvelope(id);
  const objects = id === 'gantt-blank' ? [chartObject()] : BUILTIN_TEMPLATES.find(item => item.id === id)?.compose();
  if (!objects?.length) return;
  return { version: 1, serializer: 'blocksuite-0.22.4', objects, assets: [] };
}

export function templateWireContent(envelope: TemplateEnvelope) {
  return { ...envelope, assets: envelope.assets.map(({ key, mime, bytes }) => ({ key, mime, size: bytes.length })) };
}

export async function templateContentDigest(envelope: TemplateEnvelope) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(templateWireContent(envelope))));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}
