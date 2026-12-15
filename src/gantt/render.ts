import type { ShapeElementModel } from '@blocksuite/affine/model';
import { barLayout, calendarDate, calendarDay, taskColors } from './calendar';
import type { GanttChart } from './model';

const ink = '#211c35';
const muted = '#645e78';
const width = 800;
const left = 222;
const grid = width - left - 24;

function draw(ctx: CanvasRenderingContext2D, { tasks }: GanttChart) {
  const height = Math.max(304, 104 + 48 * tasks.length);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.roundRect(1, 1, width - 2, height - 2, 16);
  ctx.fill();
  ctx.strokeStyle = '#d8d4e4';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = ink;
  ctx.font = '600 21px Inter, sans-serif';
  ctx.fillText('Gantt chart', 24, 32);
  if (!tasks.length) {
    ctx.textAlign = 'center';
    ctx.fillText('No tasks yet', 400, 140);
    ctx.fillStyle = muted;
    ctx.font = '16px Inter, sans-serif';
    ctx.fillText('Double-click to add a task.', 400, 172);
    return;
  }
  let first = Infinity, last = -Infinity;
  for (const task of tasks) {
    first = Math.min(first, calendarDay(task.start));
    last = Math.max(last, calendarDay(task.end));
  }
  const days = last - first + 1;
  ctx.textAlign = 'right';
  ctx.fillStyle = muted;
  ctx.font = '14px Inter, sans-serif';
  ctx.fillText(calendarDate(first) + '  –  ' + calendarDate(last), width - 24, 32);
  const step = Math.ceil(days / 8);
  ctx.textAlign = 'left';
  for (let day = 0; day < days; day += step) {
    const x = left + grid * day / days;
    ctx.fillStyle = day / step % 2 ? '#f5f4fa' : '#faf9fd';
    ctx.fillRect(x, 60, Math.min(step, days - day) * grid / days, height - 84);
    ctx.fillStyle = muted;
    const date = calendarDate(first + day);
    if (width - x >= 80) ctx.fillText(days > 365 ? date.slice(0, 7) : date.slice(5), x + 6, 76);
  }
  ctx.font = '600 14px Inter, sans-serif';
  ctx.fillStyle = muted;
  ctx.fillText('Task', 24, 76);
  tasks.forEach((task, i) => {
    const y = 116 + 48 * i;
    ctx.fillStyle = '#e4e1ec';
    ctx.fillRect(24, y - 24, width - 48, 1);
    const span = barLayout(task, first, days)!;
    const size = Math.max(2, span.width * grid / days);
    const x = Math.min(width - 24 - size, left + span.offset * grid / days);
    ctx.fillStyle = taskColors[task.color];
    ctx.beginPath();
    ctx.roundRect(x, y - 15, size, 30, 6);
    ctx.fill();
    function label(x: number, max: number, color: string) {
      ctx.fillStyle = color;
      let text = task.name.slice(0, 80);
      if (text.length < task.name.length || ctx.measureText(text).width > max) {
        while (text && ctx.measureText(text + '…').width > max) text = text.slice(0, -1);
        text += '…';
      }
      ctx.fillText(text, x, y);
    }
    label(24, left - 40, ink);
    if (size >= 74) label(x + 10, size - 20, '#fff');
    else {
      const after = width - 32 - x - size;
      const before = x - left - 8;
      if (after >= before) label(x + size + 8, after, ink);
      else {
        ctx.textAlign = 'right';
        label(x - 8, before, ink);
        ctx.textAlign = 'left';
      }
    }
  });
}

/** Share the board drawing with thumbnails and exports. */
export function paintChart(model: ShapeElementModel, ctx: CanvasRenderingContext2D, matrix: DOMMatrix, chart: GanttChart) {
  const transform = DOMMatrix.fromMatrix(matrix).translateSelf(model.w / 2, model.h / 2)
    .rotateSelf(model.rotate).translateSelf(-model.w / 2, -model.h / 2)
    .scaleSelf(model.w / width, model.h / Math.max(304, 104 + chart.tasks.length * 48));
  ctx.save();
  try {
    ctx.setTransform(transform);
    draw(ctx, chart);
  } finally { ctx.restore(); }
}

export function paintDomChart(element: HTMLElement, chart: GanttChart) {
  const canvas = element.ownerDocument.createElement('canvas');
  canvas.width = width * 2;
  const height = Math.max(304, 104 + chart.tasks.length * 48);
  canvas.height = Math.min(8192, height * 2);
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(2, canvas.height / height);
  draw(ctx, chart);
  element.replaceChildren(canvas);
}
