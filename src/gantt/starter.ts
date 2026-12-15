import { tile, type Workshop } from '../templates/workshop-canvas.js';
import type { GanttTask } from './calendar.js';
import type { GanttChart } from './model.js';

export function chartObject(tasks: GanttTask[] = []) {
  const shape = tile('schedule', [0, 0, 800, 304], '', '#ffffff');
  shape.props.daliGantt = { version: 1, tasks } satisfies GanttChart;
  return shape;
}

// Fixed civil dates keep catalog digests identical across time zones and deployments.
export const ganttWorkshop: Workshop = {
  id: 'gantt', name: 'Gantt chart', category: 'Planning',
  description: 'Plan a product launch. Move a bar to reschedule work or drag its ends to change the dates.',
  compose: () => [chartObject([
    { id: 'research', name: 'Customer interviews', start: '2026-06-01', end: '2026-06-04', color: 'teal' },
    { id: 'design', name: 'Prototype', start: '2026-06-03', end: '2026-06-08', color: 'violet' },
    { id: 'trial', name: 'Pilot sessions', start: '2026-06-09', end: '2026-06-11', color: 'blue' },
    { id: 'release', name: 'Launch', start: '2026-06-12', end: '2026-06-12', color: 'rose' },
  ])],
};
