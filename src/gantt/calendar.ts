const DAY_MS = 86_400_000;
export const taskColors = {
  violet: '#6040c4', teal: '#117369', blue: '#285d9f', amber: '#995702', rose: '#af355c',
};
export type TaskColor = keyof typeof taskColors;
export type DateRange = { start: string; end: string };
export type TaskFields = DateRange & { name: string; color: TaskColor };
export type GanttTask = TaskFields & { id: string };
export type Gesture = 'start' | 'move' | 'end';

export function sameTask(a: GanttTask | undefined, b: GanttTask) {
  return a?.id === b.id && a.name === b.name && a.start === b.start && a.end === b.end && a.color === b.color;
}

/** A day number is only a coordinate. Never convert an entered date to local time. */
export function calendarDay(value: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return NaN;
  const day = Date.parse(value + 'T00:00:00Z') / DAY_MS;
  return Number.isInteger(day) && calendarDate(day) === value ? day : NaN;
}
export function calendarDate(day: number) {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}
export const minDay = calendarDay('0001-01-01');
export const maxDay = calendarDay('9999-12-31');

export function localToday(now = new Date()) {
  return [String(now.getFullYear()).padStart(4, '0'), ...[now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0'))].join('-');
}

export function dayCount(range: DateRange) {
  return calendarDay(range.end) - calendarDay(range.start) + 1;
}

export function validateTask(task: DateRange & { name: string; color: string }): { field: keyof TaskFields; message: string } | undefined {
  if (!task.name.trim()) return { field: 'name', message: 'Enter a task name.' };
  if (!Number.isFinite(calendarDay(task.start))) return { field: 'start', message: 'Enter a valid start date.' };
  if (!Number.isFinite(calendarDay(task.end))) return { field: 'end', message: 'Enter a valid end date.' };
  if (dayCount(task) < 1) return { field: 'end', message: 'End must be on or after Start.' };
  if (!Object.hasOwn(taskColors, task.color)) return { field: 'color', message: 'Choose a task color.' };
}

/** Clip to the rendered window, without inventing draggable endpoints. */
export function barLayout(range: DateRange, firstDay: number, days: number) {
  const start = calendarDay(range.start) - firstDay;
  const limit = calendarDay(range.end) - firstDay + 1;
  const offset = Math.max(0, start);
  const width = Math.min(days, limit) - offset;
  return width > 0 ? { offset, width, startVisible: start >= 0, endVisible: limit <= days } : null;
}

export function moveRange<T extends DateRange>(initial: T, gesture: Gesture, deltaDays: number): T {
  const start = calendarDay(initial.start), end = calendarDay(initial.end);
  const days = Math.sign(deltaDays) * Math.round(Math.abs(deltaDays));
  const shift = Math.max(minDay - start, Math.min(maxDay - end, days));
  if (gesture === 'start') return { ...initial, start: calendarDate(Math.max(minDay, Math.min(end, start + days))) };
  if (gesture === 'end') return { ...initial, end: calendarDate(Math.min(maxDay, Math.max(start, end + days))) };
  return { ...initial, start: calendarDate(start + shift), end: calendarDate(end + shift) };
}
