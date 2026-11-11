import { describe, expect, it, vi } from 'vitest';
vi.mock('@blocksuite/affine/model', () => ({ DefaultTheme: { FillColorShortMap: {}, NoteBackgroundColorMap: {} }, FontWeight: { SemiBold: '600' }, ShapeStyle: { General: 'General' }, ShapeType: { Rect: 'rect', Ellipse: 'ellipse' } }));
vi.mock('@blocksuite/affine/store', () => ({ Text: class { constructor(public value: unknown) {} } }));
vi.mock("../templates/native", () => ({ materializeTemplateObjects: vi.fn() }));
import { builtinEnvelope, templateContentDigest } from "../templates/catalog";
import { BOARD_TEMPLATES } from './templates';

describe('built-in exercise catalog', () => {
  it('includes all five approved editable exercises and preserves legacy starters', () => {
    expect(BOARD_TEMPLATES.map(item => item.id)).toEqual(expect.arrayContaining(['blank', 'brainstorm', 'mood-board', 'storyboard', 'customer-roles', 'pmf', 'assumptions', 'design-sprint', 'roadmap']));
  });
  it('keeps Blank empty and every other starter populated with unique identity', () => {
    expect(BOARD_TEMPLATES.find(item => item.id === 'blank')!.primitives).toEqual([]);
    expect(new Set(BOARD_TEMPLATES.map(item => item.id)).size).toBe(BOARD_TEMPLATES.length);
    for (const item of BOARD_TEMPLATES.filter(item => item.id !== 'blank')) expect(item.primitives.length).toBeGreaterThan(0);
  });
});

it("canonical exercises include editable instructions, examples and ordinary roadmap objects", async () => {
  for (const id of ["customer-roles","pmf","assumptions","design-sprint","roadmap"]) {
    const envelope = builtinEnvelope(id)!;
    expect(envelope.objects.length).toBeGreaterThan(5);
    expect(JSON.stringify(envelope)).toContain("Example:");
    expect(await templateContentDigest(envelope)).toBe(await templateContentDigest(builtinEnvelope(id)!));
  }
  expect(builtinEnvelope("blank")).toBeUndefined();
  expect(builtinEnvelope("unknown")).toBeUndefined();
  expect(builtinEnvelope("design-sprint")!.objects.filter(o => o.kind === "affine:frame")).toHaveLength(5);
  expect(builtinEnvelope("roadmap")!.objects.filter(o => o.kind === "connector")).toHaveLength(2);
});
