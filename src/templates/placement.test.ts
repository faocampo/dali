import { describe, expect, it } from 'vitest';
import { templatePlacement } from './placement';

describe('templatePlacement', () => {
  it('uses a visible vacancy with 32px clearance without modifying existing geometry', () => {
    const occupied = [{ x: 300, y: 100, w: 200, h: 200 }];
    const before = structuredClone(occupied);
    const result = templatePlacement({ x: 0, y: 0, w: 900, h: 600 }, { w: 200, h: 200 }, occupied);
    expect(result.fallback).toBe(false);
    expect(result.rect.x >= 532 || result.rect.x + result.rect.w <= 268 || result.rect.y >= 332 || result.rect.y + result.rect.h <= 68).toBe(true);
    expect(occupied).toEqual(before);
  });
  it('places an oversized copy beside all content with 32px clearance', () => {
    expect(templatePlacement({ x: 0, y: 0, w: 300, h: 200 }, { w: 480, h: 400 }, [{ x: 400, y: 0, w: 160, h: 120 }])).toEqual({ rect: { x: 592, y: 0, w: 480, h: 400 }, fallback: true });
  });
  it('falls back beside content when every visible vacancy is occupied', () => {
    expect(templatePlacement({ x: 0, y: 0, w: 600, h: 400 }, { w: 100, h: 100 }, [{ x: 0, y: 0, w: 600, h: 400 }])).toEqual({ rect: { x: 632, y: 0, w: 100, h: 100 }, fallback: true });
  });
  it('rejects nonfinite geometry before placement', () => {
    expect(() => templatePlacement({ x: 0, y: 0, w: Infinity, h: 400 }, { w: 100, h: 100 }, [])).toThrow('geometry');
  });
});
