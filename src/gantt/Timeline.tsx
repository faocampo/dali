import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import {
  barLayout, calendarDate, calendarDay, dayCount, localToday, maxDay, minDay,
  moveRange, sameTask, taskColors, type GanttTask, type Gesture,
} from './calendar';

const step = 48;
const windowDays = 180;
const anchor = windowDays / 2;
const month = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const weekday = new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' });
const dateAt = (day: number) => new Date(day * 86_400_000);
const originFor = (day: number) => Math.max(minDay, Math.min(maxDay - windowDays + 1, day - anchor));

type Drag = { task: GanttTask; id: number; x: number; mode: Gesture };
type Props = {
  tasks: readonly GanttTask[];
  target: { date: string };
  disabled: boolean;
  readOnly: boolean;
  onEdit(task: GanttTask, trigger: HTMLButtonElement): void;
  onMove(initial: GanttTask, changed: GanttTask): void;
};

export function Timeline({ tasks, target, disabled, readOnly, onEdit, onMove }: Props) {
  const grid = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLDivElement>(null);
  const [origin, setOrigin] = useState(() => originFor(calendarDay(target.date)));
  const [visible, setVisible] = useState({ from: 0, count: 1 });
  const appliedTarget = useRef<typeof target>(undefined);
  const pendingLeft = useRef<number>(undefined);
  const drag = useRef<Drag>(undefined);
  const suppressClick = useRef(false);
  const [preview, setPreview] = useState<GanttTask>();
  const today = localToday();
  const canDrag = !disabled && !readOnly;

  // Rebase the finite scroll track at its edges, keeping the same date under the pointer.
  function measure() {
    const el = grid.current;
    if (!el?.clientWidth || el.scrollWidth <= el.clientWidth || appliedTarget.current !== target) return;
    const count = Math.max(1, Math.ceil((el.clientWidth - names.current!.offsetWidth) / step));
    const from = Math.floor(el.scrollLeft / step);
    if (from < 20 || from + count > windowDays - 20) {
      const next = originFor(origin + from);
      if (next !== origin) {
        pendingLeft.current = el.scrollLeft + (origin - next) * step;
        setOrigin(next);
        return;
      }
    }
    setVisible(prev => prev.from === from && prev.count === count ? prev : { from, count });
  }
  function positionTimeline() {
    // A native dialog may still be closed during its children's first layout.
    // Keep the requested date pending until the timeline can actually scroll.
    const el = grid.current;
    if (!el?.clientWidth || el.scrollWidth <= el.clientWidth) return;
    if (appliedTarget.current !== target) {
      const day = calendarDay(target.date);
      const next = originFor(day);
      // Measure against the requested calendar, never the previous scroll origin.
      if (origin !== next) {
        setOrigin(next);
        return;
      }
      const offset = el.clientWidth - names.current!.offsetWidth >= step * 5 ? 2 : 0;
      el.scrollLeft = Math.max(0, (day - origin - offset) * step);
      appliedTarget.current = target;
      pendingLeft.current = undefined;
    } else if (pendingLeft.current !== undefined) {
      el.scrollLeft = pendingLeft.current;
      pendingLeft.current = undefined;
    }
    measure();
  }
  useLayoutEffect(() => {
    positionTimeline();
    const observer = new ResizeObserver(positionTimeline);
    observer.observe(grid.current!);
    return () => observer.disconnect();
  }, [origin, target]);

  function cancelDrag() {
    if (drag.current) suppressClick.current = true;
    drag.current = undefined;
    setPreview(undefined);
  }
  useLayoutEffect(() => {
    const start = drag.current?.task;
    if (!canDrag || (start && !sameTask(tasks.find(t => t.id === start.id), start))) cancelDrag();
  }, [tasks, canDrag]);

  const position = (x: number) => x + grid.current!.scrollLeft + origin * step;
  function begin(event: PointerEvent<HTMLButtonElement>, task: GanttTask) {
    if (event.button !== 0 || !event.isPrimary || drag.current || !canDrag) return;
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    const edge = (event.target as HTMLElement).dataset.edge;
    suppressClick.current = false;
    drag.current = { task, id: event.pointerId, x: position(event.clientX), mode: edge === 'start' || edge === 'end' ? edge : 'move' };
    setPreview(task);
  }
  function update(event: PointerEvent, finish = false) {
    const active = drag.current;
    if (!active || event.pointerId !== active.id) return;
    const result = moveRange(active.task, active.mode, (position(event.clientX) - active.x) / step);
    const changed = !sameTask(active.task, result);
    if (changed || active.mode !== 'move') suppressClick.current = true;
    if (!finish) return setPreview(result);
    drag.current = undefined;
    setPreview(undefined);
    if (changed && canDrag) onMove(active.task, result);
  }
  const first = origin + visible.from;
  const last = Math.min(maxDay, first + visible.count - 1);
  const firstMonth = month.format(dateAt(first)), lastMonth = month.format(dateAt(last));
  const columns = Array.from({ length: Math.min(windowDays - visible.from, visible.count + 1) }, (_, i) => {
    const day = first + i;
    const date = dateAt(day);
    return { day, date, iso: calendarDate(day), weekend: [0, 6].includes(date.getUTCDay()) };
  });
  return <>
    <div className="gantt-period">
      <strong>{firstMonth}{firstMonth !== lastMonth && ' – ' + lastMonth}</strong>
      <span role="status">{preview
        ? preview.start + ' – ' + preview.end + ' · ' + dayCount(preview) + (dayCount(preview) === 1 ? ' day' : ' days')
        : tasks.length + (tasks.length === 1 ? ' task' : ' tasks')}</span>
    </div>
    <div ref={grid} className="gantt-scroll" role="region" tabIndex={0} aria-label="Task timeline"
      style={{ '--gantt-track': windowDays * step + 'px', '--gantt-day': step + 'px' } as CSSProperties}
      onScroll={measure} onPointerMove={event => update(event)} onPointerUp={event => update(event, true)}
      onPointerCancel={cancelDrag} onLostPointerCapture={cancelDrag}
      onKeyDown={event => {
        if (event.key === 'Escape' && drag.current) {
          event.stopPropagation();
          event.preventDefault();
          cancelDrag();
          return;
        }
        const delta = { ArrowLeft: -1, ArrowRight: 1, PageDown: visible.count, PageUp: -visible.count }[event.key];
        if (delta && !event.altKey && !event.metaKey && !event.ctrlKey) {
          event.preventDefault();
          grid.current!.scrollLeft += delta * step;
        }
      }}>
      <div className="gantt-sheet">
        <div className="gantt-stripes" aria-hidden="true">
          {columns.map(({ day, iso, weekend }) => <i key={day} className={weekend ? 'weekend' : ''}
            data-today={iso === today || undefined} style={{ left: (day - origin) * step }}/>)}
        </div>
        <div className="gantt-axis">
          <div ref={names} className="gantt-corner">Task</div>
          <div className="gantt-days">
            {columns.map(({ day, iso, date }) => <time key={day} dateTime={iso} title={iso}
              aria-current={iso === today ? 'date' : undefined} style={{ left: (day - origin) * step }}>
              {weekday.format(date)}<strong>{date.getUTCDate()}</strong>
            </time>)}
          </div>
        </div>
        {tasks.map(task => {
          const row = preview?.id === task.id ? preview : task;
          const layout = barLayout(row, origin, windowDays);
          const color = taskColors[row.color];
          const label = row.name + ', ' + row.start + ' to ' + row.end + ', ' + row.color;
          return <div className="gantt-row" key={task.id}>
            <button type="button" className="gantt-name" title={label} aria-label={label}
              disabled={disabled} onClick={event => onEdit(task, event.currentTarget)}>
              <i style={{ backgroundColor: color }}/><span>{row.name}</span>
            </button>
            <div className="gantt-rail">
              {layout && <button type="button" className="gantt-bar" title={label} aria-label={'Schedule ' + label}
                tabIndex={-1} disabled={!canDrag} data-dragging={row === preview || undefined}
                style={{ left: layout.offset * step + 1, width: layout.width * step - 2, backgroundColor: color }}
                onPointerDown={event => begin(event, task)} onClick={event => {
                  if (!event.detail || !suppressClick.current) onEdit(task, event.currentTarget);
                  suppressClick.current = false;
                }}>
                {layout.startVisible && <i data-edge="start"/>}
                <span className={layout.width < 2 ? 'gantt-short' : ''}>{row.name}</span>
                {layout.endVisible && <i data-edge="end"/>}
              </button>}
            </div>
          </div>;
        })}
      </div>
    </div>
  </>;
}
