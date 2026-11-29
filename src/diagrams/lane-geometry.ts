export type LaneBounds = { id: string; x: number; y: number; w: number; h: number; rotate?: number };

/** The smallest lane containing the shape's center wins, including on overlapping boards. */
export function laneAtPoint<T extends LaneBounds>(lanes: Iterable<T>, x: number, y: number): T | undefined {
  let best: T | undefined;
  for (const lane of lanes) {
    const dx = x - lane.x - lane.w / 2, dy = y - lane.y - lane.h / 2;
    const angle = (lane.rotate ?? 0) * Math.PI / 180;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    if (Math.abs(dx * cos + dy * sin) > lane.w / 2 + 1e-8 ||
        Math.abs(dy * cos - dx * sin) > lane.h / 2 + 1e-8) continue;
    const area = lane.w * lane.h;
    if (!best || area < best.w * best.h || (area === best.w * best.h && lane.id < best.id)) best = lane;
  }
  return best;
}
