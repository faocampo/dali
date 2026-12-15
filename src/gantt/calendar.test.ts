import { describe, expect, it } from 'vitest';
import { barLayout, calendarDate, calendarDay, dayCount, localToday, moveRange, validateTask } from './calendar';

const base = { name: 'Explore', start: '2024-02-28', end: '2024-03-01', color: 'violet' as const };
describe('Gantt civil dates', () => {
  it.each([
    ['2026-06-03', '2026-06-03', 1],
    ['2026-06-05', '2026-06-08', 4],
    ['2024-02-28', '2024-03-01', 3],
    ['2025-02-28', '2025-03-01', 2],
    ['2026-12-31', '2027-01-01', 2],
    ['2026-03-07', '2026-03-09', 3],
    ['2026-10-31', '2026-11-02', 3],
    ['0099-12-31', '0100-01-01', 2],
  ])('%s through %s covers %i days', (start, end, days) => {
    expect(dayCount({ start, end })).toBe(days);
    expect(calendarDate(calendarDay(start))).toBe(start);
    expect(calendarDate(calendarDay(end))).toBe(end);
  });
  it.each(['', '2026-6-1', '2025-02-29', '2026-04-31', '0000-12-01', '2026-01-01T00:00Z', '2026-13-01'])('rejects %s', value => {
    expect(calendarDay(value)).toBeNaN();
    expect(validateTask({ ...base, start: value })?.field).toBe('start');
    expect(validateTask({ ...base, end: value })?.field).toBe('end');
  });
  it('uses local components only for Today', () => {
    expect(localToday(new Date(2025, 1, 28, 23, 58))).toBe('2025-02-28');
    expect(localToday(new Date(2024, 1, 29, 0, 2))).toBe('2024-02-29');
  });
  it('rejects whitespace-only names, reversed ranges and unknown colors', () => {
    expect(validateTask({ ...base, name: '   ' })?.field).toBe('name');
    expect(validateTask({ ...base, end: '2024-02-25' })?.field).toBe('end');
    expect(validateTask({ ...base, color: 'unknown' })?.field).toBe('color');
    expect(validateTask(base)).toBeUndefined();
  });
});
describe('Gantt geometry and direct editing', () => {
  const first = calendarDay(base.start);
  it('uses the same inclusive boundaries in the grid and task duration', () => {
    expect(barLayout(base, first - 3, 10)).toEqual({ offset: 3, width: 3, startVisible: true, endVisible: true });
    expect(barLayout(base, first - 3, 3)).toBeNull();
    expect(barLayout(base, first + 3, 2)).toBeNull();
    expect(barLayout(base, first + 1, 1)).toEqual({ offset: 0, width: 1, startVisible: false, endVisible: false });
  });
  it('snaps to whole days symmetrically and moves from the initial range', () => {
    expect(moveRange(base, 'move', 0.49)).toEqual(base);
    expect(moveRange(base, 'move', 0.5)).toEqual({ ...base, start: '2024-02-29', end: '2024-03-02' });
    expect(moveRange(base, 'move', -0.5)).toEqual({ ...base, start: '2024-02-27', end: '2024-02-29' });
    expect(base.start).toBe('2024-02-28');
  });
  it('limits resizing to one day without moving the other edge', () => {
    expect(moveRange(base, 'start', 3)).toEqual({ ...base, start: base.end });
    expect(moveRange(base, 'end', -23)).toEqual({ ...base, end: base.start });
    expect(dayCount(moveRange(base, 'start', -2))).toBe(5);
    expect(dayCount(moveRange(base, 'end', 2))).toBe(5);
  });
  it('preserves duration at both supported calendar boundaries', () => {
    expect(moveRange(base, 'move', -1e7)).toEqual({ ...base, start: '0001-01-01', end: '0001-01-03' });
    expect(moveRange(base, 'move', 1e7)).toEqual({ ...base, start: '9999-12-29', end: '9999-12-31' });
  });
});
