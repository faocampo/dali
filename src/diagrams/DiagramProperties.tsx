import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { EditorHost } from '@blocksuite/affine/std';
import { diagramFamilies, diagramRoleNames } from './catalog';
import { type DiagramEdit, type DiagramObject, laneRemovalSnapshot, selectDiagramObject } from './operations';
import { DiagramDialog } from './DiagramDialog';
import { isDiagramConnector as isRelationship, type DiagramRole } from './metadata';
type Edit = (command: DiagramEdit) => Promise<boolean>;

function ObjectOptions({ objects }: { objects: DiagramObject[] }) {
  return <>{diagramFamilies.flatMap(family => {
    const members = objects.filter(item => item.family === family.id);
    return [...new Set(members.map(item => item.role))].map(role => {
      const typeName = diagramRoleNames[role as DiagramRole] ?? role;
      return <optgroup key={role} label={`${family.name} · ${typeName}`}>
        {members.filter(item => item.role === role).map(item => <option key={item.id} value={item.id}>{item.displayName}</option>)}
      </optgroup>;
    });
  })}</>;
}

function NameField({ object, edit, disabled, section = false }: {
  object: DiagramObject; edit: Edit; disabled: boolean; section?: boolean;
}) {
  const [draft, setDraft] = useState(object.label);
  const [original, setOriginal] = useState(object.label);
  const fieldId = useId();
  const stale = draft !== original && object.label !== original;
  useEffect(() => {
    if (draft === original && object.label !== original) { setDraft(object.label); setOriginal(object.label); }
  }, [object.label, original, draft]);
  const discard = () => { setDraft(object.label); setOriginal(object.label); };
  return <form className="diagram-form" onSubmit={event => {
    event.preventDefault();
    if (!draft.trim() || disabled || draft === object.label || stale) return;
    void edit({ type: 'rename', id: object.id, label: draft, expectedLabel: original }).then(saved => {
      if (saved) setOriginal(draft);
    });
  }}>
    <label htmlFor={fieldId}>{section ? 'Section name' : 'Name'}</label>
    <textarea id={fieldId} rows={1} disabled={disabled} value={draft} onChange={event => setDraft(event.target.value)} />
    {!draft.trim() && <p role="status">Enter a name before saving.</p>}
    {stale && <p role="alert">This item changed while you were editing. Review its current name: {object.label}</p>}
    <div className="diagram-row-actions">
      {stale ? <button type="button" onClick={() => setOriginal(object.label)}>Keep my draft</button> :
        <button type="submit" disabled={disabled || !draft.trim() || draft === object.label}>{section ? 'Save section name' : 'Save name'}</button>}
      {(section || draft !== original || stale) && <button type="button" onClick={discard} disabled={draft === object.label}>{section ? 'Discard section edits' : 'Discard edits'}</button>}
    </div>
  </form>;
}

function ConnectionForm({ objects, current, role, disabled, edit, onTarget, onConnected }: {
  objects: DiagramObject[]; current?: DiagramObject; role: DiagramRole; disabled: boolean; edit: Edit;
  onTarget(id: string): void; onConnected(): void;
}) {
  const existing = current && isRelationship(current.role) ? current : undefined;
  const [source, setSource] = useState(existing?.sourceId ?? current?.id ?? '');
  const [target, setTarget] = useState(existing?.targetId ?? '');
  const [name, setName] = useState('');
  const [base, setBase] = useState([existing?.sourceId, existing?.targetId]);
  const choices = objects.filter(item => !isRelationship(item.role) && item.role !== 'section');
  const validSource = choices.some(item => item.id === source);
  const validTarget = choices.some(item => item.id === target && item.id !== source);
  const stale = existing && (base[0] !== existing.sourceId || base[1] !== existing.targetId);
  const sourceId = useId(), targetId = useId(), labelId = useId();
  useEffect(() => { onTarget(validTarget ? target : ''); return () => onTarget(''); }, [validTarget, target, onTarget]);
  return <form className="diagram-form" onSubmit={event => {
    event.preventDefault();
    if (disabled || !validSource || !validTarget || stale) return;
    const change: DiagramEdit = existing ? { type: 'retarget', id: existing.id, sourceId: source, targetId: target } :
      { type: 'connect', sourceId: source, targetId: target, role, label: name.trim() || defaultRelationshipLabel(role) };
    void edit(change).then(ok => {
      if (ok) { setBase([source, target]); setTarget(existing ? target : ''); onConnected(); }
    });
  }}>
    <label htmlFor={sourceId}>Source</label>
    <select id={sourceId} disabled={disabled} value={validSource ? source : ''} onChange={event => setSource(event.target.value)}>
      <option value="">Choose source</option><ObjectOptions objects={choices}/>
    </select>
    <label htmlFor={targetId}>Target</label>
    <select id={targetId} disabled={disabled} value={validTarget ? target : ''} onChange={event => setTarget(event.target.value)}>
      <option value="">Choose target</option><ObjectOptions objects={choices.filter(item => item.id !== source)}/>
    </select>
    {!existing && <><label htmlFor={labelId}>Arrow label</label><input id={labelId} disabled={disabled} value={name} placeholder={defaultRelationshipLabel(role)} onChange={event => setName(event.target.value)} /></>}
    {choices.length < 2 && <p role="status">No connection targets available. Add another symbol to connect.</p>}
    {((source && !validSource) || (target && !validTarget)) && <p role="alert">This target is no longer available. Choose another target.</p>}
    {stale && <><p role="alert">This item changed while you were editing. Review it and apply your change again.</p>
      <button type="button" onClick={() => { setBase([existing.sourceId, existing.targetId]); setSource(existing.sourceId ?? ''); setTarget(existing.targetId ?? ''); }}>Review connection</button></>}
    <button type="submit" className="diagram-primary" disabled={disabled || !validSource || !validTarget || !!stale || (!!existing && target === existing.targetId && source === existing.sourceId)}>{existing ? 'Apply connection' : 'Connect objects'}</button>
  </form>;
}

function defaultRelationshipLabel(role: string) {
  const names: Record<string, string> = { 'flow-arrow': 'Next', call: 'Message', return: 'Response', 'crossing-arrow': 'Handoff', relationship: 'Uses' };
  return names[role] ?? diagramRoleNames[role as DiagramRole] ?? 'Relationship';
}
function relationshipFor(family?: string): DiagramRole {
  return family === 'sequence' ? 'call' : family === 'c4' ? 'relationship' : family === 'swimlanes' ? 'crossing-arrow' : family === 'uml' ? 'uml-association' : 'flow-arrow';
}

export function DiagramProperties({ host, objects, disabled, edit, connectRole, onConnectionDone, onTarget, onRemoveLane }: {
  host: EditorHost; objects: DiagramObject[]; disabled: boolean; edit: Edit; connectRole?: DiagramRole;
  onConnectionDone(): void; onTarget(id: string): void; onRemoveLane(id: string): void;
}) {
  const selected = objects.filter(object => object.selected);
  const current = selected.length === 1 ? selected[0] : undefined;
  const objectId = useId(), laneId = useId();
  const sections = current ? objects.filter(item => item.role === 'section' && item.ownerId === current.id) : [];
  const lanes = objects.filter(item => item.role === 'lane').sort((a, b) => a.y - b.y || a.id.localeCompare(b.id));
  return <div className="diagram-props">
    <label htmlFor={objectId}>Diagram object</label>
    <select id={objectId} value={current?.id ?? ''} onChange={event => selectDiagramObject(host, event.target.value)}>
      <option value="">{selected.length > 1 ? `${selected.length} selected` : 'Choose object'}</option>
      <ObjectOptions objects={objects}/>
    </select>
    {!objects.length && <p>No diagram objects yet. Choose a symbol or insert an example.</p>}
    {current && <NameField key={current.id} object={current} disabled={disabled} edit={edit} />}
    {current?.role === 'activity' && <div className="diagram-form"><label htmlFor={laneId}>Lane</label>
      <select id={laneId} value={current.ownerId ?? ''} disabled={disabled} onChange={event => void edit({ type: 'assign-lane', id: current.id, laneId: event.target.value || null })}>
        <option value="">Canvas</option>{lanes.map(lane => <option key={lane.id} value={lane.id}>{lane.displayName}</option>)}
      </select></div>}
    {current?.role === 'lane' && <div className="diagram-row-actions">
      <button type="button" disabled={disabled} onClick={() => void edit({ type: 'add-lane', id: current.id, label: 'New lane' })}>Add lane</button>
      <button type="button" disabled={disabled || lanes[0]?.id === current.id} onClick={() => void edit({ type: 'move-lane', id: current.id, direction: -1 })}>Move up</button>
      <button type="button" disabled={disabled || lanes.at(-1)?.id === current.id} onClick={() => void edit({ type: 'move-lane', id: current.id, direction: 1 })}>Move down</button>
    </div>}
    {current?.role === 'condition' && <section className="diagram-sections" aria-label="Condition sections"><h3>Sections</h3>
      {sections.map(section => <div className="diagram-section" key={section.id}><NameField object={section} section disabled={disabled} edit={edit}/>
        <button type="button" className="diagram-danger" disabled={disabled || sections.length === 1} onClick={() => void edit({ type: 'remove-section', id: section.id })}>Remove section</button>
      </div>)}
      {sections.length === 1 && <p>Keep at least one section in this frame.</p>}
      <button type="button" disabled={disabled} onClick={() => void edit({ type: 'add-section', id: current.id, label: 'New section' })}>Add section</button>
    </section>}
    {(connectRole || current && current.role !== 'section') && <section className="diagram-connection"><h3>{current && isRelationship(current.role) ? 'Connection' : 'Connect objects'}</h3>
      <ConnectionForm key={`${current?.id}:${connectRole}`} current={connectRole && current && isRelationship(current.role) ? undefined : current} role={connectRole ?? relationshipFor(current?.family)} objects={objects} disabled={disabled} edit={edit} onConnected={onConnectionDone} onTarget={onTarget}/>
    </section>}
    {current && <button type="button" className="diagram-danger" disabled={disabled || (current.role === 'section' && objects.filter(item => item.role === 'section' && item.ownerId === current.ownerId).length <= 1)}
      onClick={() => current.role === 'lane' ? onRemoveLane(current.id) : void edit(current.role === 'section' ? { type: 'remove-section', id: current.id } : { type: 'delete', id: current.id })}>
      {current.role === 'lane' ? 'Remove lane' : current.role === 'section' ? 'Remove section' : 'Delete symbol'}
    </button>}
  </div>;
}

export function RemoveLane({ host, lane, objects, alsoDelete, edit, disabled, close }: {
  host: EditorHost; lane: DiagramObject; objects: DiagramObject[]; alsoDelete: string[]; edit: Edit; disabled: boolean; close(): void;
}) {
  const snapshot = laneRemovalSnapshot(host, lane.id, alsoDelete);
  const [seen, setSeen] = useState(snapshot);
  const [changed, setChanged] = useState(false);
  const [choice, setChoice] = useState<'' | 'move' | 'keep'>('');
  const [target, setTarget] = useState('');
  const members = objects.filter(item => item.ownerId === lane.id);
  const activities = members.every(item => item.role === 'activity');
  const plural = activities ? 'activities' : 'shapes';
  const count = members.length;
  const siblings = objects.filter(item => item.role === 'lane' && item.id !== lane.id && !alsoDelete.includes(item.id));
  const targetItem = siblings.find(item => item.id === target);
  const formId = useId();
  const targetSnapshot = targetItem ? laneRemovalSnapshot(host, targetItem.id) : '';
  const targetBase = useRef('');
  const isStale = seen !== snapshot || !!target && targetBase.current !== targetSnapshot;
  useLayoutEffect(() => {
    if (!isStale) return;
    setChoice(''); setTarget(''); targetBase.current = ''; setSeen(snapshot); setChanged(true);
  }, [isStale, snapshot]);
  return <DiagramDialog title={`Remove ${lane.label}?`} confirmation onClose={close}>
    <div className="diagram-body"><p>This lane contains {count} {count === 1 ? (activities ? 'activity' : 'shape') : plural}. Choose where to keep {count === 1 ? 'it' : 'them'}.</p>
      {alsoDelete.length > 0 && <p>Also removes {alsoDelete.length} other selected {alsoDelete.length === 1 ? 'object' : 'objects'}.</p>}
      {changed && <p role="alert">This lane or its destination changed. Review the {plural} and choose again.</p>}
      <fieldset disabled={disabled}><legend className="share-sr-only">Destination</legend>
        <label className="diagram-choice"><input type="radio" name={formId} disabled={!siblings.length} checked={choice === 'move'} onChange={() => { setChoice('move'); setChanged(false); }}/>Move {plural} to another lane</label>
        {choice === 'move' && <label className="diagram-form">Destination lane<select value={target} onChange={event => { const id = event.target.value; targetBase.current = id ? laneRemovalSnapshot(host, id) : ''; setTarget(id); }}>
          <option value="">Choose lane</option>{siblings.map(item => <option key={item.id} value={item.id}>{item.displayName}</option>)}</select></label>}
        {!siblings.length && <p>Add another lane to move these {plural}, or keep them on the canvas.</p>}
        <label className="diagram-choice"><input type="radio" name={formId} checked={choice === 'keep'} onChange={() => { setChoice('keep'); setTarget(''); setChanged(false); }}/>Keep {plural} on canvas</label>
      </fieldset>
    </div>
    <footer className="diagram-footer"><button type="button" data-initial-focus onClick={close}>Keep lane</button>
      <button type="button" className="diagram-danger" disabled={disabled || isStale || (!choice || choice === 'move' && !targetItem)} onClick={() => {
        if (choice === 'move' && targetBase.current !== laneRemovalSnapshot(host, target)) { setChanged(true); setChoice(''); setTarget(''); return; }
        void edit({ type: 'remove-lane', id: lane.id, expected: seen, alsoDelete, destination: choice === 'keep' ? null : target }).then(ok => { if (ok) close(); });
      }}>Remove lane</button></footer>
  </DiagramDialog>;
}
