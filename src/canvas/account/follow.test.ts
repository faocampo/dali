import { afterEach, describe, expect, it, vi } from 'vitest';

type Camera = { centerX: number; centerY: number; width: number; height: number; zoom: number; sequence: number; originConnectionId: string };
type FollowContract = {
  installFollow(options: { viewport: typeof viewport; publish: (value: unknown) => Promise<void>; isCurrent: () => boolean }): () => void;
  startFollowing(target: { connectionId: string; name: string; camera?: Camera }): void;
  stopFollowing(): void;
  getFollow(): { targetConnectionId: string | null } | null;
  applyFollowCamera(camera: Camera): void;
  beforeManualCanvasNavigation(): void;
};
const viewport = { width: 1200, height: 500, viewScale: 2, zoom: 1, center: [0, 0], minZoom: 0.1, maxZoom: 6,
  setViewport(zoom: number, center: number[], smooth: boolean) { expect(smooth).toBe(false); this.zoom = zoom; this.center = center; } };
const sample: Camera = { centerX: 400, centerY: -200, width: 800, height: 600, zoom: 1, sequence: 1, originConnectionId: 'source' };
async function load(): Promise<FollowContract> {
  const path = './follow';
  let module: unknown;
  try { module = await import(/* @vite-ignore */ path); } catch (error) {
    if (!(error instanceof Error) || !/Cannot find module.*\/account\/follow['"]/.test(error.message)) throw error;
    expect.fail('MISSING CAPABILITY: scoped follow controller');
  }
  expect(module, 'MISSING CAPABILITY: installFollow').toHaveProperty('installFollow');
  return module as FollowContract;
}
afterEach(() => { vi.useRealTimers(); viewport.zoom = 1; viewport.center = [0, 0]; viewport.width = 1200; viewport.height = 500; });
describe('camera', () => {
  it('D-01 contains the canonical rectangle at unequal aspect ratio and outer scale', async () => {
    const m = await load(); const dispose = m.installFollow({ viewport, publish: async () => {}, isCurrent: () => true });
    try {
      m.startFollowing({ connectionId: 'source', name: 'Synthetic Viewer', camera: sample });
      expect(viewport.center).toEqual([400, -200]); expect(viewport.zoom).toBeCloseTo(500 / 600 / 2);
      expect(m.getFollow()?.targetConnectionId).toBe('source');
    } finally { dispose(); }
  });
  it('D-04 stop retains view and fences subsequent camera updates', async () => {
    const m = await load(); const dispose = m.installFollow({ viewport, publish: async () => {}, isCurrent: () => true });
    try {
      m.startFollowing({ connectionId: 'source', name: 'Participant', camera: sample });
      const before = { center: [...viewport.center], zoom: viewport.zoom }; m.stopFollowing();
      m.applyFollowCamera({ ...sample, centerX: 999, sequence: 2 });
      expect({ center: viewport.center, zoom: viewport.zoom }).toEqual(before); expect(m.getFollow()?.targetConnectionId ?? null).toBeNull();
    } finally { dispose(); }
  });
  it('suppresses duplicate origins, clamps zoom and fences disposed scope', async () => {
    const m = await load(); let current = true; const publish = vi.fn(async () => {});
    const dispose = m.installFollow({ viewport, publish, isCurrent: () => current });
    try {
      m.startFollowing({ connectionId: 'source', name: 'Participant', camera: { ...sample, width: 1, height: 1 } });
      expect(viewport.zoom).toBe(6);
      m.applyFollowCamera({ ...sample, centerX: 999 }); expect(viewport.center).toEqual([400, -200]);
      current = false; m.applyFollowCamera({ ...sample, sequence: 2, centerX: 800 }); expect(viewport.center).toEqual([400, -200]);
      expect(publish.mock.calls).toHaveLength(0);
    } finally { dispose(); }
  });
});
describe('gestures', () => {
  it('D-03 detaches synchronously before the same manual navigation delta', async () => {
    const m = await load(); const dispose = m.installFollow({ viewport, publish: async () => {}, isCurrent: () => true });
    try {
      m.startFollowing({ connectionId: 'source', name: 'Participant', camera: sample });
      m.beforeManualCanvasNavigation(); expect(m.getFollow()?.targetConnectionId ?? null).toBeNull();
      viewport.setViewport(viewport.zoom, [viewport.center[0]! + 25, viewport.center[1]!], false);
      m.applyFollowCamera({ ...sample, sequence: 2 });
      expect(viewport.center).toEqual([425, -200]);
    } finally { dispose(); }
  });
  it('remote application and resizing retain the chosen source', async () => {
    const m = await load(); const dispose = m.installFollow({ viewport, publish: async () => {}, isCurrent: () => true });
    try {
      m.startFollowing({ connectionId: 'source', name: 'Participant', camera: sample });
      viewport.width = 800; viewport.height = 900; m.applyFollowCamera({ ...sample, sequence: 2 });
      expect(viewport.zoom).toBeCloseTo(0.5); expect(m.getFollow()?.targetConnectionId).toBe('source');
    } finally { dispose(); }
  });
});
