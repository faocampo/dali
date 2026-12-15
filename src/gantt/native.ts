import type { EditorHost } from '@blocksuite/affine/std';
import { ShapeElementModel } from '@blocksuite/affine/model';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { accessScopeCurrent } from '../canvas/account/mutation-guard';
import { getPresentation } from '../canvas/account/presentation';
import { withCanvasReservation } from '../canvas/account/reservations';
import type { CanvasRuntime } from '../canvas/runtime';
import { builtinEnvelope, templateContentDigest } from '../templates/catalog';
import { commitPreparedTemplateInsertion, prepareTemplateInsertion } from '../templates/native';
import { sameTask } from './calendar';
import { isChart, type GanttChart } from './model';
import type { GanttEdit } from './GanttEditor';

export function chartAccess(host: EditorHost, runtime: CanvasRuntime) {
  if (!host.isConnected || host.store !== runtime.store || !accessScopeCurrent(runtime.scope, true) ||
      host.store.readonly || getPresentation()?.suspended) return 'You can view this schedule in read-only mode.';
  if (!navigator.onLine || !runtime.workspace.live?.connected || !runtime.workspace.live.canEdit)
    return 'Reconnect to change the schedule.';
  return '';
}

export function readChart(model: unknown) {
  if (!(model instanceof ShapeElementModel)) return;
  const chart = model.yMap.get('daliGantt');
  if (isChart(chart)) return { id: model.id, model, chart };
}

export async function insertChart(host: EditorHost, runtime: CanvasRuntime) {
  const templateId = 'gantt-blank';
  const envelope = builtinEnvelope(templateId)!;
  const prepared = await prepareTemplateInsertion(host, runtime, envelope, {
    templateId, templateRevision: 1, sourceDigest: await templateContentDigest(envelope),
  });
  const result = await commitPreparedTemplateInsertion(prepared, 'caller');
  return result.ids[0]!;
}

const changed = 'The chart changed. Review the latest tasks before saving.';
const unconfirmed = new WeakSet<EditorHost>();
const checkSave = 'Check the board save status and reopen the board before editing again.';

export async function editChart(host: EditorHost, runtime: CanvasRuntime,
  target: NonNullable<ReturnType<typeof readChart>>, edit: GanttEdit) {
  const { id, model, chart } = target;
  const gfx = host.std.get(GfxControllerIdentifier);
  function check() {
    if (unconfirmed.has(host)) throw new Error(checkSave);
    const issue = chartAccess(host, runtime);
    if (issue) throw new Error(issue);
    const current = readChart(gfx.getElementById(id));
    if (!current || current.model !== model || current.chart !== chart) throw new Error(changed);
    if (model.isLocked()) throw new Error('Unlock the chart to change its tasks.');
  }
  check();
  const tasks = chart.tasks.slice();
  if (edit.type === 'add') tasks.push({ ...edit.fields, id: crypto.randomUUID() });
  else {
    const index = tasks.findIndex(task => task.id === edit.original.id);
    if (!sameTask(tasks[index], edit.original)) throw new Error(changed);
    if (edit.type === 'remove') tasks.splice(index, 1);
    else tasks[index] = { ...edit.fields, id: edit.original.id };
  }
  const next: GanttChart = { version: 1, tasks };
  if (!isChart(next)) throw new Error('Check the task name, dates and color.');
  let applied = false;
  try {
    await withCanvasReservation(host, [id], false, () => {
      check();
      host.store.captureSync();
      try {
        host.store.transact(() => {
          model.yMap.set('daliGantt', next);
          applied = true;
        });
      } finally { host.store.captureSync(); }
    }, true, 'caller');
  } catch (error) {
    if (!applied) throw error;
    // The live journal owns this submission. Replaying an add could duplicate it.
    unconfirmed.add(host);
    throw new Error(checkSave, { cause: error });
  }
}
