import type { ShapeElementModel } from '@blocksuite/affine/model';

/** One editable shape owns both the actor symbol and its native text caption. */
const actorPath = 'M35 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0 M27 20v25 M8 30h38 M27 45 10 70 M27 45l17 25';

function actorLayout(model: ShapeElementModel) {
  const lines = Math.max(2, model.text?.toString().split('\n').length ?? 1);
  const captionHeight = Math.min(model.h * .6, model.fontSize * 1.4 * lines + 8);
  const scale = Math.max(0, Math.min(model.w / 56, (model.h - captionHeight - 4) / 74));
  return { scale, left: (model.w - 54 * scale) / 2, top: 2 };
}

export function umlActorPort(model: ShapeElementModel, side: [number, number]): [number, number] {
  if (model.w <= 0 || model.h <= 0 || side[1] === 1) return side;
  const { scale, left, top } = actorLayout(model);
  if (side[1] === 0) return [.5, (top + 4 * scale) / model.h];
  return [(left + (side[0] === 0 ? 8 : 46) * scale) / model.w, (top + 30 * scale) / model.h];
}

export function paintUmlActor(model: ShapeElementModel, ctx: CanvasRenderingContext2D, matrix: DOMMatrix, ink: string) {
  const { scale, left, top } = actorLayout(model);
  const transform = DOMMatrix.fromMatrix(matrix).translateSelf(model.w / 2, model.h / 2)
    .rotateSelf(model.rotate).translateSelf(-model.w / 2 + left, -model.h / 2 + top).scaleSelf(scale);
  ctx.save();
  ctx.setTransform(transform);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.stroke(new Path2D(actorPath));
  ctx.restore();
}

export function paintDomUmlActor(model: ShapeElementModel, element: HTMLElement, ink: string) {
  const { scale, left, top } = actorLayout(model);
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${model.w} ${model.h}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', actorPath);
  path.setAttribute('transform', `translate(${left} ${top}) scale(${scale})`);
  path.setAttribute('stroke', ink);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke-width', '2.6');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.append(path);
  svg.classList.add('dali-uml-actor');
  element.querySelector('.dali-uml-actor')?.remove();
  element.append(svg);
}
