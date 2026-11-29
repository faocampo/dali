import { describe, expect, it } from 'vitest';
import { laneSnapshot, planDiagramEdit, type DiagramObject } from './edit-plan';

function shape(id: string, role: string, x = 0, y = 0, ownerId?: string): DiagramObject {
  return {id,role,family:'swimlanes',label:id,displayName:id,x,y,w:role === 'lane'?400:64,h:role === 'lane'?150:32,ownerId,connector:false,selected:false};
}
const line = (id: string, sourceId: string, targetId: string) => ({...shape(id,'crossing-arrow'),sourceId,targetId,connector:true});
const laneA = shape('Research','lane'), laneB = shape('Delivery','lane',0,170);
const task = shape('Interview','activity',42,30,laneA.id), other = shape('Test','activity',154,196,laneB.id);
const edge = line('Handoff',task.id,other.id);
const board = [laneA,laneB,task,other,edge];
describe('atomic diagram operations', () => {
  it('joins the visible area of a rotated lane when moving an ordinary shape', () => {
    const lane = { ...laneA, rotate: 90 }, square = shape('square', 'shape', 0, 0);
    const move = (cx:number, cy:number) => planDiagramEdit([lane,square], {
      type:'move', id:square.id, dx:cx-square.w/2, dy:cy-square.h/2,
    }).patches;
    expect(move(200,230)).toContainEqual({id:square.id,owner:lane.id});
    expect(move(20,75)).not.toContainEqual({id:square.id,owner:lane.id});
  });
  it('moves the whole UML classifier when an editable compartment is dragged', () => {
    const classifier = shape('loan', 'uml-class');
    const fields = shape('fields', 'uml-attributes', 0, 42, classifier.id);
    const methods = shape('methods', 'uml-operations', 0, 84, classifier.id);
    const plan = planDiagramEdit([classifier, fields, methods], { type: 'move', id: fields.id, dx: 20, dy: 10 });
    expect(plan.patches).toEqual([
      { id: 'loan', bounds: [20, 10, 64, 32] },
      { id: 'fields', bounds: [20, 52, 64, 32] },
      { id: 'methods', bounds: [20, 94, 64, 32] },
    ]);
  });
  it('moves a participant and its entire lifeline without changing message order or attachments', () => {
    const participant = shape('Client','participant'), lifeline = shape('Lifeline','lifeline',32,42,'Client'), target = shape('Service','participant',240);
    const call = line('Call','Lifeline','Service'), response = line('Return','Service','Lifeline');
    const p = planDiagramEdit([participant,lifeline,target,call,response],{type:'move',id:'Client',dx:60,dy:0});
    expect(p.patches).toEqual([{id:'Client',bounds:[60,0,64,32]},{id:'Lifeline',bounds:[92,42,64,32]}]);
    expect(p.ids).toEqual(['Call','Client','Lifeline','Return','Service']);
  });
  it('moves lane members together and preserves cross-lane edges', () => {
    const p = planDiagramEdit(board,{type:'move-lane',id:laneB.id,direction:-1});
    expect(p.patches).toEqual([{id:'Delivery',bounds:[0,0,400,150]},{id:'Test',bounds:[154,26,64,32]},
      {id:'Research',bounds:[0,170,400,150]},{id:'Interview',bounds:[42,200,64,32]}]);
    expect(p.removed).toEqual([]);
  });
  it('assigns activity ownership by its dropped center and can detach it on canvas', () => {
    const move = (dy: number) => planDiagramEdit(board,{type:'move',id:task.id,dx:0,dy});
    expect(move(160).patches).toContainEqual({id:task.id,owner:laneB.id});
    expect(move(380).patches).toContainEqual({id:task.id,owner:null});
    expect(planDiagramEdit(board,{type:'assign-lane',id:task.id,laneId:laneB.id}).patches).toEqual([
      {id:task.id,bounds:[42,200,64,32]},{id:task.id,owner:laneB.id}]);
  });
  it('requires explicit, current disposition of a populated lane', () => {
    const expected = laneSnapshot(board,laneA.id);
    expect(() => planDiagramEdit(board,{type:'delete',id:laneA.id})).toThrow(/where to keep/);
    expect(() => planDiagramEdit([...board,shape('New','activity',76,45,laneA.id)],{type:'remove-lane',id:laneA.id,destination:null,expected})).toThrow(/changed/);
    expect(() => planDiagramEdit(board.filter(n => n !== laneB),{type:'remove-lane',id:laneA.id,destination:laneB.id,expected})).toThrow(/changed/);
    const keep = planDiagramEdit(board,{type:'remove-lane',id:laneA.id,destination:null,expected});
    expect(keep.removed).toEqual([laneA.id]); expect(keep.patches).toEqual([{id:task.id,owner:null}]);
    const transfer = planDiagramEdit(board,{type:'remove-lane',id:laneA.id,destination:laneB.id,expected});
    expect(transfer.patches).toEqual([{id:task.id,bounds:[42,200,64,32]},{id:task.id,owner:laneB.id}]);
  });
  it('includes directly attached arrows in lane removal and keeps member-to-member arrows', () => {
    const rows = [...board,line('lane relationship',laneA.id,laneB.id)];
    expect(planDiagramEdit(rows,{type:'remove-lane',id:laneA.id,destination:null,expected:laneSnapshot(rows,laneA.id)}).removed)
      .toEqual([laneA.id,'lane relationship']);
  });
  it('restores a symbol and all attached arrows through a single removal plan', () => {
    expect(planDiagramEdit(board,{type:'delete',id:task.id}).removed).toEqual([task.id,edge.id]);
  });
  it('preserves contents when removing section dividers and retains one labeled section', () => {
    const frame = shape('f','condition'), first=shape('if','section',0,10,'f'), second=shape('else','section',0,60,'f');
    const rows = [frame,first,second,shape('message','activation',40,30)];
    expect(planDiagramEdit(rows,{type:'remove-section',id:first.id}).removed).toEqual(['if']);
    expect(() => planDiagramEdit(rows.filter(n=>n!==first),{type:'remove-section',id:second.id})).toThrow(/at least one/);
    expect(planDiagramEdit(rows,{type:'add-section',id:'f',label:'otherwise'}).additions[0]).toMatchObject({owner:'f',label:'otherwise',role:'section'});
  });
  it('rejects a stale name and keeps endpoints, style and label when retargeting', () => {
    expect(() => planDiagramEdit(board,{type:'rename',id:task.id,label:'New',expectedLabel:'Older'})).toThrow(/item changed/);
    expect(planDiagramEdit(board,{type:'retarget',id:edge.id,sourceId:laneA.id,targetId:other.id}).patches)
      .toEqual([{id:edge.id,endpoints:[laneA.id,other.id]}]);
    expect(() => planDiagramEdit(board,{type:'retarget',id:edge.id,sourceId:'missing',targetId:other.id})).toThrow(/no longer available/);
  });
  it('never targets an unrelated peer edit and detects changes to connected identities', () => {
    const cmd = {type:'delete' as const,id:task.id};
    const before = planDiagramEdit(board,cmd);
    expect(planDiagramEdit([...board,shape('untouched','action')],cmd).stamp).toBe(before.stamp);
    expect(planDiagramEdit([...board,line('new',task.id,other.id)],cmd).stamp).not.toBe(before.stamp);
  });
  it('moves a mixed selection once per affected object even when a child and its lane are both selected', () => {
    const plain = {...shape('plain','shape'),external:true};
    const result = planDiagramEdit([...board,plain],{type:'move',id:task.id,alsoMove:[laneA.id,plain.id],dx:25,dy:20});
    expect(result.patches).toEqual([{id:task.id,bounds:[67,50,64,32]}, {id:laneA.id,bounds:[25,20,400,150]}, {id:plain.id,bounds:[25,20,64,32]}, {id:plain.id, owner:laneA.id}]);
    expect(result.ids).toContain(edge.id);
  });
  it('keeps one section until its parent is also removed and deletes attached arrows as part of the selection', () => {
    const frame=shape('condition','condition'), a=shape('if','section',0,20,frame.id), b=shape('else','section',0,80,frame.id);
    const unrelated = {...shape('plain','shape'),external:true}, edge=line('edge',frame.id,unrelated.id);
    const rows=[frame,a,b,unrelated,edge];
    expect(() => planDiagramEdit(rows,{type:'delete',id:a.id,alsoDelete:[b.id,unrelated.id]})).toThrow(/at least one/);
    expect(planDiagramEdit(rows,{type:'delete',id:a.id,alsoDelete:[frame.id,unrelated.id]}).removed.sort()).toEqual(rows.map(n=>n.id).sort());
  });
  it('preserves lane members and deletes other selected objects in a single confirmed transaction', () => {
    const rows=[...board,{...shape('plain','shape'),external:true}];
    const command = {type:'remove-lane' as const,id:laneA.id,destination:null,alsoDelete:['plain'],expected:laneSnapshot(rows,laneA.id,['plain'])};
    const result=planDiagramEdit(rows,command);
    expect(result.patches).toEqual([{id:task.id,owner:null}]);
    expect(result.removed).toEqual([laneA.id,'plain']);
    expect(() => planDiagramEdit(rows.map(n => n.id==='plain' ? {...n,x:300} : n),command)).toThrow(/changed/);
  });
});
