import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { GanttEditor, type GanttEdit } from '../src/gantt/GanttEditor';
import type { GanttTask } from '../src/gantt/calendar';
import '../src/styles/tokens.css';
import '../src/styles/controls.css';

const sample: GanttTask[] = [
  { id: 'a', name: 'Interview customers', start: '2024-02-27', end: '2024-03-01', color: 'teal' },
  { id: 'b', name: 'Review findings', start: '2024-03-02', end: '2024-03-02', color: 'amber' },
  { id: 'c', name: 'Build prototype', start: '2024-03-04', end: '2024-03-08', color: 'violet' },
];

function Fixture() {
  const [tasks, setTasks] = useState<GanttTask[]>(document.body.dataset.empty ? [] : sample);
  const [readOnly, setReadOnly] = useState(false);
  const [count, setCount] = useState(0);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(true);
  const hold = useRef<Promise<void>>(undefined);
  const release = useRef<() => void>(undefined);
  async function change(edit: GanttEdit) {
    if (failed) throw new Error('Reconnect to save your changes.');
    setCount(n => n + 1);
    if (hold.current) await hold.current;
    if (edit.type === 'add') setTasks([...tasks, { ...edit.fields, id: 'new-' + count }]);
    else if (edit.type === 'remove') setTasks(tasks.filter(t => t.id !== edit.original.id));
    else setTasks(tasks.map(t => t.id === edit.original.id ? { ...edit.fields, id: t.id } : t));
  }
  return <>
    <main style={{ maxWidth: 960, margin: '24px auto', boxShadow: 'var(--dali-shadow-dialog)', borderRadius: 16 }}>
      {open && <GanttEditor tasks={tasks} onClose={() => setOpen(false)} onChange={readOnly ? undefined : change}/>}
    </main>
    <aside hidden>
      <button id="peer" onClick={() => setTasks(tasks.map(t => t.id === 'a' ? { ...t, name: 'Peer edit' } : t))}/>
      <button id="role" onClick={() => setReadOnly(!readOnly)}/>
      <button id="failure" onClick={() => setFailed(!failed)}/>
      <button id="hold" onClick={() => { hold.current = new Promise<void>(resolve => { release.current = resolve; }); }}/>
      <button id="release" onClick={() => { release.current?.(); hold.current = undefined; }}/>
      <div id="count">{count}</div>
    </aside>
  </>;
}
createRoot(document.getElementById('fixture')!).render(<Fixture/>);
