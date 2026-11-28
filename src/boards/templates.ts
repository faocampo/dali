import type { Store } from "@blocksuite/affine/store";
import { BUILTIN_TEMPLATES, builtinEnvelope, type BoardTemplate } from "../templates/catalog";
import { materializeTemplateObjects } from "../templates/native";
export type TemplateId = typeof BUILTIN_TEMPLATES[number]["id"];
export type { BoardTemplate } from "../templates/catalog";
export const BOARD_TEMPLATES = BUILTIN_TEMPLATES;

export function boardTemplate(id: TemplateId): BoardTemplate {
  const template = BOARD_TEMPLATES.find(item => item.id === id);
  if (!template) throw new Error(`Unknown board template: ${id}`);
  return template;
}

/** Reusable seeding preserves existing history; new boards reset only their baseline. */
export function seedBoardTemplate(store: Store, template: BoardTemplate): void {
  const envelope = builtinEnvelope(template.id);
  if (envelope) materializeTemplateObjects(store, envelope);
}

export function applyBoardTemplate(store: Store, template: BoardTemplate): void {
  seedBoardTemplate(store, template);
  store.resetHistory();
}

export function templatePreviewKinds(template: BoardTemplate) {
  const kinds = new Set<'sticky' | 'shape' | 'text'>();
  for (const object of template.compose()) {
    if (object.kind === 'text' || object.kind === 'shape') kinds.add(object.kind);
    if (object.kind === 'affine:note') kinds.add('sticky');
  }
  return [...kinds];
}
