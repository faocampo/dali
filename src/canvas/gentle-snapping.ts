import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier, type GfxModel } from '@blocksuite/affine/std/gfx';
import { OverlayIdentifier } from '@blocksuite/affine/blocks/surface';
import type { Bound } from '@blocksuite/global/gfx';

type SnapOverlay = {
  align(bound: Bound): { dx: number; dy: number };
  setMovingElements(elements: GfxModel[], excludes?: GfxModel[]): Bound;
  clear(): void;
};

/** Keep assistance within four CSS pixels, independent of canvas zoom/scale. */
export function gentleSnap(delta: number, scale: number, bypass: boolean) {
  return !bypass && Number.isFinite(delta) && Number.isFinite(scale) && scale > 0 && Math.abs(delta * scale) <= 4 ? delta : 0;
}

/** Instance-scoped adapter for the pinned native overlay. Resize stays native. */
export function installGentleSnapping(host: EditorHost) {
  const gfx = host.std.get(GfxControllerIdentifier);
  const overlay = host.std.getOptional(OverlayIdentifier('snap-manager')) as SnapOverlay | null;
  if (!overlay) return () => {};
  const originalAlign = overlay.align, originalMoving = overlay.setMovingElements;
  let moving: GfxModel[] = [], excluded: GfxModel[] = [], bypass = false;
  const modifier = (event: KeyboardEvent | PointerEvent) => { bypass = event.altKey; };
  const reset = () => { bypass = false; };
  const setMoving: SnapOverlay['setMovingElements'] = function(this: SnapOverlay, elements, excludes = []) {
    moving = elements; excluded = excludes;
    return originalMoving.call(this, elements, excludes);
  };
  const align: SnapOverlay['align'] = function(this: SnapOverlay, bound) {
    const result = originalAlign.call(this, bound);
    const scale = gfx.viewport.zoom * gfx.viewport.viewScale;
    const dx = gentleSnap(result.dx, scale, bypass), dy = gentleSnap(result.dy, scale, bypass);
    if (dx !== result.dx || dy !== result.dy) {
      // Clear stale guides while retaining the moving-element exclusion set.
      this.clear(); originalMoving.call(this, moving, excluded);
    }
    return { dx, dy };
  };
  overlay.setMovingElements = setMoving; overlay.align = align;
  window.addEventListener('keydown', modifier, true); window.addEventListener('keyup', modifier, true);
  host.addEventListener('pointermove', modifier, true); window.addEventListener('blur', reset);
  return () => {
    if (overlay.align === align) overlay.align = originalAlign;
    if (overlay.setMovingElements === setMoving) overlay.setMovingElements = originalMoving;
    window.removeEventListener('keydown', modifier, true); window.removeEventListener('keyup', modifier, true);
    host.removeEventListener('pointermove', modifier, true); window.removeEventListener('blur', reset);
  };
}
