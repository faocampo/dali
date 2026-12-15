import { validateTask, type GanttTask } from './calendar.js';

export type GanttChart = { version: 1; tasks: GanttTask[] };

export function isChart(value: unknown): value is GanttChart {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 2 ||
      !('version' in value) || value.version !== 1 || !('tasks' in value) || !Array.isArray(value.tasks)) return false;
  const ids = new Set<string>();
  for (const task of value.tasks) {
    if (!task || typeof task !== 'object' || Object.keys(task).length !== 5 ||
        typeof task.id !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(task.id) || ids.has(task.id) ||
        typeof task.name !== 'string' || typeof task.start !== 'string' || typeof task.end !== 'string' ||
        typeof task.color !== 'string' || validateTask(task)) return false;
    ids.add(task.id);
  }
  return true;
}

export function validateChart(kind: unknown, props: Record<string, unknown>) {
  if ('daliGantt' in props && (kind !== 'shape' || 'daliDiagramRole' in props || 'daliDiagramOwner' in props ||
      !isChart(props.daliGantt))) throw new Error('Invalid Gantt chart');
}
