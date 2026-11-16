import { describe, expect, it } from 'vitest';
import { captureScreenGeometry, resizeScreenGeometry, type ScreenGeometryNode } from './geometry';

describe('screen geometry', () => {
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
