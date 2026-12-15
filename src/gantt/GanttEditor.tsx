import { useLayoutEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { dayCount, localToday, sameTask, taskColors, validateTask, type GanttTask, type TaskFields } from './calendar';
import { Timeline } from './Timeline';
import './gantt.css';

export type GanttEdit =
  | { type: 'add'; fields: TaskFields }
  | { type: 'update'; original: GanttTask; fields: TaskFields }
  | { type: 'remove'; original: GanttTask };

type Draft = { original?: GanttTask; fields: TaskFields };
type Props = {
  tasks: readonly GanttTask[];
  onChange?: (edit: GanttEdit) => Promise<void> | void;
  onClose: () => void;
  onNew?: () => void;
  unavailable?: string;
};

const staleMessage = 'This task changed. Open the latest version to edit it.';
const taskFields = [['name', 'Task name'], ['start', 'Start'], ['end', 'End'], ['color', 'Color']] as const;

export function GanttEditor({ tasks, onChange, onClose, onNew, unavailable }: Props) {
  const [draft, setDraft] = useState<Draft>();
  const [issue, setIssue] = useState<ReturnType<typeof validateTask>>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState(() => ({ date: tasks.reduce((first, t) => !first || t.start < first ? t.start : first, '') || localToday() }));
  const nameInput = useRef<HTMLInputElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLButtonElement | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const invalidField = useRef<HTMLDivElement>(null);
  const writable = !!onChange && !unavailable;
  const original = draft?.original;
  const latest = original && tasks.find(t => t.id === original.id);
  const stale = !!original && !sameTask(latest, original);
  const colors = Object.keys(taskColors);
  const editing = !!draft;
  const correction = writable && !stale ? issue : undefined;
  useLayoutEffect(() => {
    const field = invalidField.current;
    const editor = field?.closest('.gantt-editor');
    if (!field || !editor) return;
    // Resizing can stack the fields after the browser has already focused the error.
    const observer = new ResizeObserver(() => {
      if (field.contains(document.activeElement)) field.scrollIntoView({ block: 'nearest' });
    });
    observer.observe(editor);
    return () => observer.disconnect();
  }, [correction]);
  useLayoutEffect(() => {
    if (editing) nameInput.current?.focus();
  }, [editing, original]);
  useLayoutEffect(() => {
    const previous = previousFocus.current;
    if (editing || busy || !previous) return;
    previousFocus.current = null;
    (previous.isConnected && !previous.disabled ? previous : addButton.current ?? closeButton.current)?.focus({ preventScroll: true });
  }, [editing, busy]);
  function open(task?: GanttTask, trigger?: HTMLButtonElement) {
    if (busy || editing) return;
    if (task) setTarget({ date: task.start });
    if (!writable) return;
    // A pointer activation need not focus its button in WebKit.
    previousFocus.current = trigger ?? addButton.current;
    setIssue(undefined);
    setError('');
    const date = localToday();
    if (task) {
      const { name, start, end, color } = task;
      setDraft({ original: task, fields: { name, start, end, color } });
    } else setDraft({ fields: { name: '', start: date, end: date, color: 'violet' } });
  }
  function dismiss() {
    setDraft(undefined);
    setError('');
    setIssue(undefined);
  }
  async function commit(edit: GanttEdit) {
    if (!writable || busy || !onChange) return;
    if (edit.type !== 'add' && !sameTask(tasks.find(t => t.id === edit.original.id), edit.original)) {
      setError(staleMessage);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onChange(edit);
      if (draft) {
        if (edit.type !== 'remove') setTarget({ date: edit.fields.start });
        dismiss();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save this change. Check the chart and try again.');
    } finally {
      setBusy(false);
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || stale) return;
    const fields = { ...draft.fields, name: draft.fields.name.trim() };
    const problem = validateTask(fields);
    setError('');
    setIssue(problem);
    if (problem) {
      event.currentTarget.querySelector<HTMLElement>('[name="' + problem.field + '"]')?.focus();
      return;
    }
    if (original && sameTask(original, { ...fields, id: original.id })) return dismiss();
    void commit(original ? { type: 'update', original, fields } : { type: 'add', fields });
  }
  const duration = draft && dayCount(draft.fields);
  const problem = unavailable || (stale ? staleMessage : error);
  return <section className="gantt-editor" aria-label="Gantt chart" aria-busy={busy}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
        event.preventDefault();
        if (!busy) editing ? dismiss() : onClose();
      }
    }}>
    <header className="gantt-heading">
      <h2>Gantt chart</h2>
      <button type="button" onClick={() => setTarget({ date: localToday() })}>Today</button>
      {!writable && <span>Read only</span>}
      {onNew && <button type="button" disabled={busy || editing} onClick={onNew}>New chart</button>}
      {writable && <button type="button" className="gantt-primary" ref={addButton} disabled={busy || editing} onClick={() => open()}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
        Add task
      </button>}
      <button type="button" className="gantt-close" ref={closeButton} aria-label="Close Gantt chart" disabled={busy} onClick={onClose}>
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="m4 4 10 10M4 14 14 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
      </button>
    </header>
    <Timeline tasks={tasks} target={target}
      disabled={busy || editing} readOnly={!writable} onEdit={open} onMove={(initial, updated) => {
        const { name, start, end, color } = updated;
        void commit({ type: 'update', original: initial, fields: { name, start, end, color } });
      }} />
    {!tasks.length && !draft && <div className="gantt-empty"><strong>No tasks yet</strong>
      {writable && <p>Add a task to start your timeline.</p>}
    </div>}
    {draft && <form className="gantt-form" onSubmit={submit} noValidate>
      <fieldset disabled={!writable || stale || busy}>
        <legend>{original ? 'Edit task' : 'New task'}</legend>
        <div className="gantt-fields">
          {taskFields.map(([field, label]) => {
            const invalid = correction?.field === field;
            const control = {
              name: field, value: draft.fields[field],
              'aria-invalid': invalid || undefined, 'aria-describedby': invalid ? 'gantt-error' : undefined,
              onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
                if (invalid || (field === 'start' && issue?.field === 'end')) setIssue(undefined);
                setDraft({ ...draft, fields: { ...draft.fields, [field]: event.target.value } });
              },
            };
            return <div key={field} ref={invalid ? invalidField : undefined}>
              <label>{label}
                {field === 'color' ? <select {...control}>
                  {colors.map(color => <option key={color} value={color}>{color[0]!.toUpperCase() + color.slice(1)}</option>)}
                </select> : <input {...control} ref={field === 'name' ? nameInput : undefined}
                  type={field === 'name' ? 'text' : 'date'} required autoComplete="off"/>}
              </label>
              {invalid && <p role="alert" id="gantt-error">{correction.message}</p>}
            </div>;
          })}
        </div>
      </fieldset>
      <div className="gantt-actions">
        {original && <button type="button" className="gantt-remove" disabled={!writable || stale || busy}
          onClick={() => void commit({ type: 'remove', original })}>Remove task</button>}
        {duration !== undefined && duration > 0 && <output>{duration} {duration === 1 ? 'day' : 'days'}</output>}
        <button type="button" disabled={busy} onClick={dismiss}>Cancel</button>
        {stale && latest && <button type="button" disabled={!writable || busy} onClick={() => {
          const { name, start, end, color } = latest;
          setDraft({ original: latest, fields: { name, start, end, color } });
          setIssue(undefined);
          setError('');
        }}>Reload task</button>}
        {!stale && <button type="submit" className="gantt-primary" disabled={!writable || busy}>{busy ? 'Saving…' : 'Save task'}</button>}
      </div>
    </form>}
    {problem && <p role="alert">{problem}</p>}
  </section>;
}
