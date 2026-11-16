import { describe, expect, it } from 'vitest';
import { captureScreenGeometry, resizeScreenGeometry, screenComponentPlacement, type ScreenGeometryNode } from './geometry';

describe('screen geometry', () => {
  it('places inside the same screen deterministically and identifies crowded or oversized content', () => {
    const screen = { x: -300, y: 10, w: 1280, h: 800 }, size = { w: 176, h: 52 };
    const first = screenComponentPlacement(screen, size, []);
    expect(first.crowded).toBe(false);
    const second = screenComponentPlacement(screen, size, [first.rect]);
    expect(second).toEqual(screenComponentPlacement(screen, size, [first.rect]));
    expect(second.crowded).toBe(false); expect(second.rect).not.toEqual(first.rect);
    expect(second.rect.x).toBeGreaterThanOrEqual(screen.x); expect(second.rect.y).toBeGreaterThanOrEqual(screen.y);
    expect(second.rect.x + second.rect.w).toBeLessThanOrEqual(screen.x + screen.w);
    expect(second.rect.y + second.rect.h).toBeLessThanOrEqual(screen.y + screen.h);
    expect(screenComponentPlacement(screen, size, [screen]).crowded).toBe(true);
    const small = screenComponentPlacement({ x: 0, y: 0, w: 100, h: 100 }, size, []);
    expect(small.crowded).toBe(true); expect(small.rect.x).toBeGreaterThanOrEqual(0);
    expect(() => screenComponentPlacement({ ...screen, x: Infinity }, size, [])).toThrow();
    expect(() => screenComponentPlacement(screen, { w: NaN, h: 52 }, [])).toThrow();
    expect(() => screenComponentPlacement({ x: Number.MAX_VALUE, y: 0, w: Number.MAX_VALUE, h: 10 }, size, [])).toThrow();
  });
  const leaf: ScreenGeometryNode = { id: 'leaf', bound: [40, 50, 120, 32] };
  const nested: ScreenGeometryNode = { id: 'nested', bound: [40, 50, 120, 32], children: ['leaf'], derived: true };
  const group: ScreenGeometryNode = { id: 'group', bound: [40, 50, 120, 32], children: ['nested', 'leaf'], derived: true };
  const resolve = (id: string) => [leaf, nested, group].find(node => node.id === id);
  it('translates nested leaves once and preserves sizes through repeated origin and fixed-origin resize', () => {
    const snapshot = captureScreenGeometry([10, 20, 400, 300], ['group', 'leaf'], resolve)!;
    expect(snapshot.descendants.map(node => node.id)).toEqual(['leaf', 'nested', 'group']);
    expect(resizeScreenGeometry(snapshot, [20, 40, 1, 1])).toEqual([{ id: 'leaf', bound: [50, 70, 120, 32] }]);
    expect(resizeScreenGeometry(snapshot, [10, 20, 800, 600])).toEqual([{ id: 'leaf', bound: [40, 50, 120, 32] }]);
    expect(resizeScreenGeometry(snapshot, [-10, 0, 420, 320])).toEqual([{ id: 'leaf', bound: [20, 30, 120, 32] }]);
  });
  it('rejects invalid geometry, missing descendants and cycles without returning partial effects', () => {
    expect(captureScreenGeometry([0, 0, NaN, 10], ['leaf'], resolve)).toBeNull();
    expect(captureScreenGeometry([0, 0, 10, 10], ['missing'], resolve)).toBeNull();
    expect(captureScreenGeometry([0, 0, 10, 10], ['cycle'], id => ({ id, bound: [0, 0, 1, 1], children: [id] }))).toBeNull();
    const snapshot = captureScreenGeometry([0, 0, 10, 10], ['leaf'], resolve)!;
    for (const bound of [[0, 0, -1, 10], [Infinity, 0, 10, 10], [0, 0, 10, NaN]] as const)
      expect(resizeScreenGeometry(snapshot, bound)).toBeNull();
    expect(resizeScreenGeometry({ origin: [-Number.MAX_VALUE, 0, 1, 1], descendants: [leaf] }, [Number.MAX_VALUE, 0, 1, 1])).toBeNull();
  });
});
