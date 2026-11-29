import type { GfxController } from '@blocksuite/affine/std/gfx';
import { ShapeElementModel } from '@blocksuite/affine/model';
import { laneAtPoint } from './lane-geometry';

export function swimlanes(gfx: GfxController) {
  return gfx.layer.canvasElements.filter((model): model is ShapeElementModel =>
    model instanceof ShapeElementModel && model.yMap.get('daliDiagramRole') === 'lane');
}

export const swimlaneAt = (gfx: GfxController, x: number, y: number) => laneAtPoint(swimlanes(gfx), x, y);

/** Supply membership at native creation so the shape and its owner share one Undo. */
export function createInSwimlane(gfx: GfxController, lane: ShapeElementModel | undefined, create: () => void) {
  const surface = gfx.surface;
  if (!surface) { create(); return; }
  if (lane && (lane.isLocked() || gfx.getElementById(lane.id) !== lane)) throw new Error('This lane changed. Place the shape again.');
  const original = surface.addElement;
  surface.addElement = props => {
    if (props.type !== 'shape') return original.call(surface, props);
    const member = { ...props, daliDiagramOwner: lane?.id };
    if (!lane) delete member.daliDiagramOwner; // A side-arrow copy may carry its source's owner.
    return original.call(surface, member);
  };
  try { create(); } finally { surface.addElement = original; }
}
