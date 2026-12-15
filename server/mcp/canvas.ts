import * as Y from 'yjs';
import type { AccountDatabase } from '../storage/database.js';
import { documentBytes } from '../boards/documents.js';
import type { BoardRow } from '../boards/routes.js';

export type Elements = Y.Map<Y.Map<unknown>>;
export function withCanvas<T>(db: AccountDatabase, board: BoardRow, visit: (doc:Y.Doc, items:Elements) => T): T {
  const doc = new Y.Doc({guid:board.content_doc_id});
  try {
    Y.applyUpdate(doc, documentBytes(db,board,board.content_doc_id)!);
    const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface');
    const items = (surface?.get('prop:elements') as Y.Map<unknown>)?.get('value');
    if (!(items instanceof Y.Map)) throw new Error('Missing canvas');
    return visit(doc,items);
  } finally { doc.destroy(); }
}

const string = (value:unknown) => typeof value === 'string' ? value.slice(0,256) : undefined;
const text = (value:unknown) => value instanceof Y.Text ? value.toString().slice(0,4000) : undefined;
function bounds(value:unknown) {
  if (typeof value !== 'string') return;
  const box:unknown = JSON.parse(value);
  return Array.isArray(box) && box.length === 4 && box.every(Number.isFinite) ? box as number[] : undefined;
}
function reference(endpoint:unknown) {
  return string((endpoint as {id?:unknown} | undefined)?.id);
}
// Never serialize a document, arbitrary native attributes, embedded content or the member record.
export function project(id:string, model:Y.Map<unknown>) {
  const type = string(model.get('type'));
  const children = model.get('children');
  const members = children instanceof Y.Map ? [...children].map(([child, info]) => ({
    id:child, parent:string(info?.parent), index:string(info?.index)
  })) : undefined;
  const style:Record<string,string|number> = {};
  for (const key of ['shapeType','fillColor','strokeColor','strokeWidth','color','fontSize','fontWeight','textAlign','strokeStyle']) {
    const value=model.get(key);
    if (typeof value==='number' || typeof value==='string' && value.length<=100) style[key]=value;
  }
  return { id, type, bounds:bounds(model.get('xywh')), text:text(model.get('text')), style,
    role:string(model.get('daliDiagramRole')), owner:string(model.get('daliDiagramOwner')),
    source:reference(model.get('source')), target:reference(model.get('target')), members };
}
export function readCanvas(db:AccountDatabase,board:BoardRow) {
  return withCanvas(db,board,(doc,items)=>{
    const objects:unknown[]=[];
    for (const [id,model] of items) if (['shape','text','connector','group','mindmap','brush'].includes(String(model.get('type')))) {
      objects.push(project(id,model));
    }
    const blocks=doc.getMap<Y.Map<unknown>>('blocks');
    for (const [id,block] of blocks) {
      const type=block.get('sys:flavour');
      if (type!=='affine:note' && type!=='affine:frame' && type!=='affine:edgeless-text') continue;
      const children=block.get('sys:children');
      const paragraphs=children instanceof Y.Array ? children.toArray().map(key=>text(blocks.get(key)?.get('prop:text'))).filter(Boolean) : [];
      objects.push({ id,type,bounds:bounds(block.get('prop:xywh')),title:text(block.get('prop:title')),text:paragraphs.join('\n').slice(0,4000) });
    }
    return {revision:board.revision,objects};
  });
}
