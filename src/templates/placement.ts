import { findInsertionRect } from '../canvas/insertion-geometry';
import { validRect, type Rect } from '../canvas/measurement-geometry';

export function templatePlacement(view: Rect, size: { w: number; h: number }, occupied: Rect[]) {
  if (!validRect(view) || !Number.isFinite(size.w) || !Number.isFinite(size.h) || size.w <= 0 || size.h <= 0 || occupied.some(rect => !validRect(rect))) throw new Error('Template placement geometry is invalid.');
  const rect = findInsertionRect(view, size, occupied, 32);
  const clear = occupied.every(other => rect.x >= other.x + other.w + 32 || rect.x + rect.w + 32 <= other.x || rect.y >= other.y + other.h + 32 || rect.y + rect.h + 32 <= other.y);
  const visible = rect.x >= view.x && rect.y >= view.y && rect.x + rect.w <= view.x + view.w && rect.y + rect.h <= view.y + view.h;
  if (clear && visible) return { rect, fallback: false };
  return { rect: { x: Math.max(view.x, ...occupied.map(other => other.x + other.w)) + 32, y: view.y, w: size.w, h: size.h }, fallback: true };
}
