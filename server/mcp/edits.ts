import { createHash, randomUUID } from 'node:crypto';
import * as Y from 'yjs';
import { diagramShape, diagramLink } from '../../src/diagrams/catalog.js';
import { label, tile, type Bounds } from '../../src/templates/workshop-canvas.js';
import type { TemplateObject } from '../../src/templates/types.js';
import { applyNativeUpdate, nativeObjectIds } from '../boards/change-footprint.js';
import { commitNativeChange, documentBytes } from '../boards/documents.js';
import type { CollaborationBroker } from '../boards/reservations.js';
import type { BoardRow } from '../boards/routes.js';
import type { AccountDatabase } from '../storage/database.js';
import { durableWritesAvailable } from '../storage/write-admission.js';
import { project, withCanvas, type Elements } from './canvas.js';

type Fields=Record<string,unknown>;
type Entry=ReturnType<typeof project>;
type Receipt={digest:string; result:{status:string;revision:number;ids:string[]}};
export type AgentHistory={
  receipts:Map<string,Receipt>;
  review?:{operationId:string; revision:number; objects:Entry[]};
  undo?:{revision:number;inverse:Buffer};
  latest?:{revision:number;description:string};
};
type Context={
  db:AccountDatabase; broker:CollaborationBroker; now:()=>number; authorize:()=>BoardRow|undefined;
  board:BoardRow; account:string; grantId:string; history:AgentHistory;
};

const title={type:'string',maxLength:2000};
const identity={type:'string',minLength:1,maxLength:256};
const ref={oneOf:[identity,{type:'integer',minimum:0,maximum:31}],description:'Canvas ID or index of an earlier change in the same batch (starting at zero).'};
const keys={operationId:{type:'string',pattern:'^[a-zA-Z0-9-]{1,100}$'},revision:{type:'integer',minimum:1}};
const schema=(properties:Fields,required=Object.keys(properties))=>({type:'object',properties,required,additionalProperties:false});
const geometry={type:'array',items:{type:'number'},minItems:4,maxItems:4,description:'[x, y, width, height] in board coordinates'};
const color={type:'string',pattern:'^#[0-9a-fA-F]{6}$'};
const kinds=['shape','ellipse','text','action','decision','start-end','mindmap'];
export const editTools=[
  {name:'edit_canvas',description:'Apply up to 32 edits atomically. Read first. Use a unique operationId and reuse it with identical arguments if interrupted. Update an existing topic by its shape ID.',
    inputSchema:schema({...keys,changes:{type:'array',minItems:1,maxItems:32,items:{oneOf:[
      schema({kind:{enum:kinds},text:title,bounds:geometry,fill:color,topics:{type:'array',items:title,maxItems:24}},['kind','bounds','text']),
      schema({kind:{const:'update'},id:identity,text:title,bounds:geometry,fill:color},['kind','id']),
      schema({kind:{const:'link'},source:ref,target:ref,text:title},['kind','source','target'])
    ]}}})},
  {name:'request_deletion',description:'Request review of the listed objects and attached links. Only the connected person can approve in Dali. Repeat the identical request to check status.',
    inputSchema:schema({...keys,ids:{type:'array',items:identity,uniqueItems:true,minItems:1,maxItems:32}})}
];
export class EditError extends Error {}
function check(ok:unknown,message='Check the change fields and try again.'):asserts ok {
  if (!ok) throw new EditError(message);
}
const only=(obj:Fields,allowed:string[])=>check(Object.keys(obj).every(k=>allowed.includes(k)));
const isId=(item:unknown):item is string=>typeof item==='string' && item.length>0 && item.length<=256;
const isLabel=(item:unknown):item is string=>typeof item==='string' && item.length<=2000;
function bounds(input:unknown):Bounds {
  check(Array.isArray(input) && input.length===4 && input.every(v=>Number.isFinite(v) && Math.abs(v)<=1e6)
    && input[2]>=10 && input[3]>=10 && input[2]<=10000 && input[3]<=10000);
  return input as Bounds;
}
function insert(items:Elements,object:TemplateObject) {
  const model=new Y.Map<unknown>();
  model.set('id',object.id);
  model.set('type',object.kind);
  model.set('index','a0'+object.id.replaceAll('-','')+'V');
  for (const [name,value] of Object.entries(object.props)) {
    model.set(name,name==='text' && Array.isArray(value)?new Y.Text(value[0]?.insert??''):value);
  }
  items.set(object.id,model);
  return object.id;
}
function editable(items:Elements,id:unknown) {
  check(isId(id));
  const model=items.get(id);
  check(model && ['shape','text','connector'].includes(String(model.get('type'))) && !model.has('daliGantt') &&
    !model.get('locked'), 'Choose an unlocked shape, label or connector.');
  return model;
}
function change(items:Elements,input:unknown,ids:string[]) {
  check(input && typeof input==='object' && !Array.isArray(input));
  const fields=input as Fields;
  const {kind,text,fill}=fields;
  const id=randomUUID();
  check(text===undefined || isLabel(text));
  check(fill===undefined || typeof fill==='string' && /^#[0-9a-f]{6}$/i.test(fill));
  if (kind==='link') {
    only(fields,['kind','source','target','text']);
    const resolve=(value:unknown)=>{
      const key=typeof value==='number' && Number.isInteger(value)?ids[value]:value;
      check(isId(key) && editable(items,key).get('type')==='shape');
      return key;
    };
    const source=resolve(fields.source),target=resolve(fields.target);
    check(source!==target);
    return insert(items,diagramLink(id,'flow-arrow',source,target,text??''));
  }
  if (kind==='update') {
    only(fields,['kind','id','text','fill','bounds']);
    const key=fields.id; check(isId(key));
    const model=editable(items,key);
    check(text!==undefined || fill!==undefined || fields.bounds!==undefined);
    if (text!==undefined) {
      model.set('text',new Y.Text(text));
      if (model.get('type')==='connector') model.set('labelDisplay',!!text);
    }
    if (fill!==undefined) { check(model.get('type')==='shape'); model.set('fillColor',fill); model.set('filled',true); }
    if (fields.bounds!==undefined) {
      check(model.get('type')!=='connector' && !model.get('daliDiagramOwner') &&
        ![...items.values()].some(other=>other.get('daliDiagramOwner')===key),'Move this container in Dali to keep its members together.');
      model.set('xywh',JSON.stringify(bounds(fields.bounds)));
    }
    return key;
  }
  only(fields,['kind','text','bounds','fill','topics']);
  check(typeof kind==='string' && kinds.includes(kind) && isLabel(text) && (kind==='mindmap' || fields.topics===undefined));
  const box=bounds(fields.bounds);
  if (kind==='text') { check(fill===undefined); return insert(items,label(id,box,text)); }
  if (kind==='action'||kind==='decision'||kind==='start-end') {
    const symbol=diagramShape(id,kind,box,text);
    if (fill) symbol.props.fillColor=fill;
    return insert(items,symbol);
  }
  if (kind==='mindmap') {
    const topics=fields.topics;
    check(Array.isArray(topics) && topics.length>0 && topics.length<=24 && topics.every(isLabel));
    const children=new Y.Map<{index:string;parent?:string}>();
    const root=insert(items,tile(randomUUID(),box,text,fill??'#dbeafe',{center:true,bold:true}));
    children.set(root,{index:'a0'});
    topics.forEach((topic,i)=>{
      const [x,y,w,h]=box;
      const child=insert(items,tile(randomUUID(),[x+w+84,y+(i-(topics.length-1)/2)*(h+20),w,h],topic,'#e2f4eb',{center:true}));
      children.set(child,{parent:root,index:'a'+(i+1).toString(36)});
    });
    return insert(items,{kind:'mindmap',id,props:{children,layoutType:0,style:1}});
  }
  return insert(items,tile(id,box,text,fill??'#eae5ff',{center:true,type:kind==='ellipse'?'ellipse':'rect'}));
}
function preview(items:Elements,ids:string[]) {
  const remove=new Set(ids);
  for (const id of ids) {
    const model=items.get(id);
    if (model?.get('type')==='mindmap' && model.get('children') instanceof Y.Map) {
      for (const child of (model.get('children') as Y.Map<unknown>).keys()) remove.add(child);
    } else editable(items,id);
  }
  for (const [id,model] of items) {
    if (model.get('type')==='connector' && ['source','target'].some(key=>remove.has((model.get(key) as {id:string})?.id))) remove.add(id);
  }
  check(remove.size<=100,'Review a smaller set of objects.');
  for (const [id,model] of items) {
    if (remove.has(id)) check(!model.get('locked'));
    else {
      const children=model.get('children');
      check(!remove.has(model.get('daliDiagramOwner') as string) &&
        (!(children instanceof Y.Map) || ![...children.keys()].some(child=>remove.has(child))),
        'This selection belongs to a larger structure. Review it in Dali.');
    }
  }
  const endpointName=(id:string|undefined)=>{
    if (!id) return;
    const item=items.get(id);
    if (!item) return 'Canvas object';
    const point=project(id,item);
    return point.text?.slice(0,80) || (point.type??'Shape')+' at '+point.bounds?.slice(0,2).map(Math.round).join(', ');
  };
  return [...remove].map(id=>{
    const entry=project(id,items.get(id)!);
    return {...entry,source:endpointName(entry.source),target:endpointName(entry.target)};
  });
}

function prepare(ctx:Context,mutate:(items:Elements)=>void) {
  return withCanvas(ctx.db,ctx.board,(doc,items)=>{
    const undo=new Y.UndoManager(items);
    const updates:Buffer[]=[];
    doc.on('update',(data:Uint8Array)=>updates.push(Buffer.from(data)));
    try {
      doc.transact(()=>mutate(items));
      undo.undo();
      check(updates.length===2 && updates[1]!.length<=512*1024,'This change cannot be undone safely.');
      return {update:updates[0]!,inverse:updates[1]!};
    } finally { undo.destroy(); }
  });
}
function save(ctx:Context,update:Buffer,operationId:string) {
  const {broker,board,account,db}=ctx;
  const required=withCanvas(db,board,(before)=>{
    const candidate=new Y.Doc();
    try {
      Y.applyUpdate(candidate,documentBytes(db,board,board.content_doc_id)!);
      const result=applyNativeUpdate(before,candidate,update);
      check(result?.objectIds.length,'Unsupported canvas change.');
      const existing=nativeObjectIds(before);
      return result.objectIds.filter(id=>existing.has(id));
    } finally { candidate.destroy(); }
  });
  const conn=broker.connect(board.id,account,'agent:'+ctx.grantId);
  try {
    const reservation=broker.acquire(conn,[...required,'$dali:create:'+conn.id]);
    check(reservation,'Someone is editing this selection. Try again when they finish.');
    const result=commitNativeChange(db,{params:{boardId:board.id,docId:board.content_doc_id},body:update,
      headers:{'x-dali-connection':conn.id,'x-dali-account':account,'x-dali-operation':operationId,'x-dali-reservation':reservation}},
    ctx.now,broker,()=>{
      const current=ctx.authorize();
      check(current && current.revision===board.revision && durableWritesAvailable(db),'Check access and refresh the board.');
      return current;
    },()=>{ throw new EditError('This change could not be saved. Read the canvas again.'); });
    check(result && result.revision>board.revision);
    return result.revision;
  } finally { broker.disconnect(conn); }
}

export function edit(ctx:Context,name:string,args:Fields) {
  const {operationId,revision}=args;
  const history=ctx.history;
  check(typeof operationId==='string' && /^[a-zA-Z0-9-]{1,100}$/.test(operationId));
  const digest=createHash('sha256').update(JSON.stringify([name,args])).digest('hex');
  const previous=history.receipts.get(operationId);
  if (previous) {
    check(previous.digest===digest,'Operation ID already used for another change.');
    return previous.result;
  }
  check(history.receipts.size<500,'Reconnect to begin another editing session.');
  check(revision===ctx.board.revision,'The board has changed. Read it again before editing.');
  const ids:string[]=[];
  let result:Receipt['result'];
  if (name==='request_deletion') {
    only(args,['revision','operationId','ids']);
    const selected=args.ids;
    check(Array.isArray(selected) && selected.length>0 && selected.length<=32 && selected.every(isId) && new Set(selected).size===selected.length);
    check(!history.review,'There is already a request awaiting review.');
    const objects=withCanvas(ctx.db,ctx.board,(_doc,items)=>preview(items,selected));
    history.review={operationId,revision,objects};
    result={status:'pending',revision,ids:objects.map(o=>o.id)};
  } else {
    only(args,['revision','operationId','changes']);
    const changes=args.changes;
    check(name==='edit_canvas' && Array.isArray(changes) && changes.length>0 && changes.length<=32);
    const {update,inverse}=prepare(ctx,items=>{ for(const row of changes) ids.push(change(items,row,ids)); });
    const next=save(ctx,update,operationId);
    history.undo={revision:next,inverse};
    history.latest={revision:next,description:changes.length===1?'Edited the canvas':'Made '+changes.length+' changes'};
    result={status:'applied',revision:next,ids};
  }
  history.receipts.set(operationId,{digest,result});
  return result;
}

export function humanAction(ctx:Context,fields:Fields) {
  const {history,board}=ctx;
  if (fields.action==='undo') {
    const undo=history.undo;
    check(undo && fields.revision===undo.revision && board.revision===undo.revision);
    const revision=save(ctx,undo.inverse,randomUUID());
    history.latest={revision,description:'Change undone'};
    history.undo=undefined;
    return;
  }
  const review=history.review;
  check(review && fields.operationId===review.operationId);
  const receipt=history.receipts.get(review.operationId)!;
  if (fields.action==='decline') receipt.result.status='declined';
  else {
    check(fields.action==='approve' && review.revision===board.revision);
    const {update,inverse}=prepare(ctx,items=>{ for(const entry of review.objects) items.delete(entry.id); });
    const revision=save(ctx,update,review.operationId);
    history.undo={revision,inverse};
    history.latest={revision,description:'Deletion approved'};
    receipt.result={...receipt.result,revision,status:'approved'};
  }
  history.review=undefined;
}
