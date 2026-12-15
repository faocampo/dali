import { tile } from '../templates/workshop-canvas.js';
import type { GanttTask } from './calendar.js';
import type { GanttChart } from './model.js';

export function chartObject(tasks: GanttTask[] = []) {
  const shape = tile('schedule', [0, 0, 800, 304], '', '#ffffff');
  shape.props.daliGantt = { version: 1, tasks } satisfies GanttChart;
  return shape;
}
