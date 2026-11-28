import { findInsertionRect } from '../canvas/insertion-geometry';
import { validRect, type Rect } from '../canvas/measurement-geometry';

export type ScreenBound = readonly [number, number, number, number];
export type ScreenGeometryNode = {
  id: string;
  bound: ScreenBound;
  children?: readonly string[];
  derived?: boolean;
};
export type ScreenGeometry = { origin: ScreenBound; descendants: ScreenGeometryNode[] };

/** Finite edge search preserves the chosen boundary, including crowded screens. */
export function screenComponentPlacement(screen: Rect, size: { w: number; h: number }, occupied: Rect[]) {
  if (![screen, ...occupied].every(rect => validRect(rect) && Number.isFinite(rect.x + rect.w) && Number.isFinite(rect.y + rect.h)) ||
    !Number.isFinite(size.w) || !Number.isFinite(size.h) || size.w <= 0 || size.h <= 0) throw new Error('Screen placement geometry is invalid.');
  const padding = Math.min(24, screen.w / 4, screen.h / 4);
  const view = { x: screen.x + padding, y: screen.y + padding, w: screen.w - 2 * padding, h: screen.h - 2 * padding };
  // Chrome on a screen edge can be outside the padded view while its
  // clearance still reaches inside. Include that clearance in the search.
  const gap = 16;
  const obstacles = occupied.map(({ x, y, w, h }) => ({ x: x - gap, y: y - gap, w: w + gap * 2, h: h + gap * 2 }));
  const rect = findInsertionRect(view, size, obstacles, 0, { x: view.x + size.w / 2, y: view.y + size.h / 2 });
  if (size.w > view.w) rect.x = view.x;
  if (size.h > view.h) rect.y = view.y;
  if (![rect.x, rect.y, rect.x + rect.w, rect.y + rect.h].every(Number.isFinite)) throw new Error('Screen placement geometry is invalid.');
  const crowded = rect.x + rect.w > screen.x + screen.w || rect.y + rect.h > screen.y + screen.h || occupied.some(other =>
    rect.x < other.x + other.w + gap && rect.x + rect.w + gap > other.x && rect.y < other.y + other.h + gap && rect.y + rect.h + gap > other.y);
  return { rect, crowded, fallback: false };
}

export function validScreenBound(value: readonly number[]): value is ScreenBound {
  return value.length === 4 && value.every(Number.isFinite) && value[2]! >= 0 && value[3]! >= 0;
}

/** Capture a complete, unique closure; cycles and unloaded children deny the gesture. */
export function captureScreenGeometry(origin: ScreenBound, children: readonly string[], resolve: (id: string) => ScreenGeometryNode | undefined): ScreenGeometry | null {
  if (!validScreenBound(origin)) return null;
  const visited = new Set<string>(), visiting = new Set<string>(), descendants: ScreenGeometryNode[] = [];
  const visit = (id: string): boolean => {
    if (visiting.has(id)) return false;
    if (visited.has(id)) return true;
    const node = resolve(id);
    if (!node || node.id !== id || !validScreenBound(node.bound)) return false;
    visiting.add(id);
    for (const child of node.children ?? []) if (!visit(child)) return false;
    visiting.delete(id); visited.add(id);
    descendants.push({ ...node, bound: [...node.bound], children: node.children ? [...node.children] : undefined });
    return true;
  };
  return children.every(visit) ? { origin: [...origin], descendants } : null;
}

/** Derived groups follow their leaves; applying an absolute start delta avoids drift. */
export function resizeScreenGeometry(snapshot: ScreenGeometry, next: ScreenBound): { id: string; bound: ScreenBound }[] | null {
  if (!validScreenBound(next)) return null;
  const dx = next[0] - snapshot.origin[0], dy = next[1] - snapshot.origin[1];
  const result = snapshot.descendants.filter(node => !node.derived).map(node => ({
    id: node.id, bound: [node.bound[0] + dx, node.bound[1] + dy, node.bound[2], node.bound[3]] as ScreenBound,
  }));
  return result.every(node => validScreenBound(node.bound)) ? result : null;
}
