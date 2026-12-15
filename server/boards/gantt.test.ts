import * as Y from 'yjs';
import { expect, it } from 'vitest';
import { changedNativeObjects, nativeReservationTargets } from './change-footprint.js';

const task = { id: 'a', name: 'Design', color: 'rose', start: '2026-06-01', end: '2026-06-03' };
function board(tasks: unknown[], extra = {}) {
  const doc = new Y.Doc();
  const elements = new Y.Map<Y.Map<unknown>>();
  const wrapper = new Y.Map<unknown>();
  wrapper.set('value', elements);
  const surface = new Y.Map<unknown>();
  surface.set('sys:flavour','affine:surface');
  surface.set('prop:elements', wrapper);
  doc.getMap('blocks').set('surface', surface);
  const shape = new Y.Map<unknown>();
  for (const [key, value] of Object.entries({type:'shape', xywh:'[20,30,800,304]', daliGantt: {version:1,tasks}, ...extra})) shape.set(key,value);
  const lane = new Y.Map<unknown>();
  lane.set('type','shape');
  lane.set('xywh','[0,0,900,380]');
  lane.set('daliDiagramRole','lane');
  elements.set('design', lane);
  elements.set('schedule', shape);
  return doc;
}
it('reserves one chart for every task and preserves task order', () => {
  const other = {...task,id:'b'};
  const before = board([task,other]), after = board([other,task]);
  try {
    expect(nativeReservationTargets(before,['schedule'],true)).toEqual(['schedule']);
    expect(changedNativeObjects(before, after)).toEqual(['schedule']);
  } finally { before.destroy(); after.destroy(); }
});
it('includes a containing swimlane in the reservation and rejects a missing lane', () => {
  const chart = board([task], {daliDiagramOwner:'design'});
  const invalid = board([task], {daliDiagramOwner:'absent'});
  try {
    expect(nativeReservationTargets(chart,['schedule'],true)).toEqual(['design','schedule']);
    expect(changedNativeObjects(chart, invalid)).toBeNull();
  } finally { chart.destroy(); invalid.destroy(); }
});
it('rejects invalid schedules and ambiguous roles at board admission', () => {
  const before = board([]);
  const bad = [board([task, task]), board([null]), board([task], {type:'connector'}),
    board([task], {daliDiagramRole:'lane'}), board([task], {daliGantt: { version: 2, tasks: [] }}),
    ...[{id:''}, {color:'invalid'}, {color:'constructor'}, {name: ' '}, {start: '2026-02-29'},
      {end:'2026-05-31'}, {name:123}, {end:null}, {participant:'unexpected'}].map(patch => board([{...task,...patch}]))];
  try {
    for (const after of bad) expect(changedNativeObjects(before,after)).toBeNull();
  } finally { before.destroy(); bad.forEach(doc => doc.destroy()); }
});
