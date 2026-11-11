import { describe, expect, it, vi } from 'vitest';
vi.mock('@blocksuite/affine/model', () => ({ DefaultTheme: { FillColorShortMap: {}, NoteBackgroundColorMap: {} }, FontWeight: { SemiBold: '600' }, ShapeStyle: { General: 'General' }, ShapeType: { Rect: 'rect', Ellipse: 'ellipse' } }));
vi.mock('@blocksuite/affine/store', () => ({ Text: class { constructor(public value: unknown) {} } }));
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
