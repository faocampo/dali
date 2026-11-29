import type { ShapeElementModel } from '@blocksuite/affine/model';
import { getFontString, measureTextInDOM, wrapTextDeltas } from '@blocksuite/affine/gfx/text';
import { deltaInsertsToChunks } from '@blocksuite/affine/std/inline';

// Use the same wrapped lines as the native text editor and PNG renderer.
export function laneTitleHeight(model: ShapeElementModel) {
  const [vertical, horizontal] = model.padding;
  const { lineHeight, lineGap } = measureTextInDOM(model.fontFamily, model.fontSize, model.fontWeight);
  const lines = model.text && model.w > 2 * horizontal
    ? deltaInsertsToChunks(wrapTextDeltas(model.text, getFontString(model), model.w - 2 * horizontal)).length : 1;
  return Math.min(model.h, 2 * vertical + lineGap + lineHeight * Math.max(1, lines) + 4);
}

export function drawLaneTitleBand(model: ShapeElementModel, ctx: CanvasRenderingContext2D, matrix: DOMMatrix, ink: string) {
  const inset = Math.max(0, model.strokeWidth);
  const w = model.w - 2 * inset, h = model.h - 2 * inset;
  if (w <= 0 || h <= 0) return;
  const band = Math.min(h, laneTitleHeight(model));
  const radius = model.radius < 1 ? model.radius * Math.min(w, h) : model.radius;
  ctx.save();
  ctx.setTransform(DOMMatrix.fromMatrix(matrix).translateSelf(model.w / 2, model.h / 2)
    .rotateSelf(model.rotate).translateSelf(-model.w / 2, -model.h / 2));
  ctx.beginPath();
  ctx.roundRect(inset, inset, w, h, Math.max(0, radius - inset));
  ctx.clip();
  ctx.fillStyle = ink;
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * .10;
  ctx.fillRect(inset, inset, w, band);
  ctx.globalAlpha = alpha * .55;
  if (band < h) ctx.fillRect(inset, inset + band, w, 1);
  ctx.restore();
}

export function drawDomLaneTitleBand(model: ShapeElementModel, element: HTMLElement, zoom: number, outline: string, textColor: string) {
  const band = element.ownerDocument.createElement('div');
  Object.assign(band.style, {
    boxSizing: 'border-box', height: laneTitleHeight(model) * zoom + 'px',
    background: `color-mix(in srgb, ${outline} 10%, transparent)`, borderBottom: `1px solid ${outline}`,
    paddingInline: model.padding[1] * zoom + 'px', paddingBlock: model.padding[0] * zoom + 'px',
    fontFamily: model.fontFamily, fontWeight: model.fontWeight, fontSize: model.fontSize * zoom + 'px',
    color: textColor, overflow: 'hidden', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere',
  });
  band.textContent = model.text?.toString() ?? '';
  element.replaceChildren(band);
}
