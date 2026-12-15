import { useCallback, useEffect, useRef, useState } from 'react';
import type { SessionDescriptor } from '../auth/AuthBoundary';
import type { BoardDescriptor } from '../boards/BoardLibrary';
import { AccountMenu } from '../header/AccountMenu';
import { MenuIcon } from '../header/MenuIcon';
import './agents.css';

interface Actor {
  id:string; name:string; actor:string; expires:number; mine:boolean; canRevoke:boolean;
  undo?:{revision:number}; latest?:{revision:number;description:string};
  review?:{operationId:string; stale:boolean; objects:{id:string;type:string;text?:string;bounds?:number[];source?:string;target?:string}[]};
}
type Access={configured:boolean;enabled:boolean;resource:string;agents:Actor[]};
type Invitation={name:string;origin:string;boards:{id:string;title:string}[]};
async function send<T>(path:string,accountId:string,data?:object,signal?:AbortSignal):Promise<T> {
  const response=await fetch(path,{signal,cache:'no-store',credentials:'same-origin',
    headers:{'X-Dali-Account':accountId,'X-Dali-Request':'1','Content-Type':'application/json'},
    method:data?'POST':'GET',body:data?JSON.stringify(data):undefined});
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}
function AgentIcon() {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="6" width="18" height="14" rx="5"/><path d="M12 6V3m-2 0h4M8 12v2m8-2v2M1 12v2m22-2v2"/>
  </svg>;
}

export function AgentConsent({ticket,member}:{ticket:string;member:SessionDescriptor}) {
  const [invite,setInvite]=useState<Invitation>();
  const [boardId,choose]=useState('');
  const [busy,setBusy]=useState(false);
  const [failed,setFailed]=useState(false);
  const path='/api/agents/consent/'+encodeURIComponent(ticket);
  useEffect(()=>{
    if (window.self!==window.top) {setFailed(true);return;}
    const controller=new AbortController();
    void send<Invitation>(path,member.accountId,undefined,controller.signal).then(setInvite)
      .catch(()=>{if(!controller.signal.aborted) setFailed(true);});
    return ()=>controller.abort();
  },[path,member.accountId]);
  async function respond(approve:boolean) {
    if (!invite || busy || (approve && !boardId)) return;
    setBusy(true);
    try {
      const result=await send<{redirect:string}>(path,member.accountId,{approve,boardId});
      if (new URL(result.redirect).origin!==invite.origin) throw new Error();
      window.location.replace(result.redirect);
    } catch { setFailed(true); setBusy(false); }
  }
  return <main className="agent-consent"><section className="agent-surface">
    <span className="agent-mark"><AgentIcon/> Dalí</span>
    {failed ? <><h1>Connection unavailable</h1><p role="alert">This request may have expired. Start a new connection from your agent.</p><a href="/">Back to boards</a></> :
    !invite ? <p role="status">Checking request…</p> : <>
      <h1>Connect {invite.name}</h1>
      <p>{invite.origin} wants to work on one board as your agent.</p>
      <p>Signed in as <strong>{member.email}</strong></p>
      {invite.boards.length ? <label>Board to share
        <select value={boardId} onChange={event=>choose(event.target.value)} disabled={busy}>
          <option value="">Choose a board</option>
          {invite.boards.map(board=><option key={board.id} value={board.id}>{board.title}</option>)}
        </select>
      </label> : <p role="status">No boards available. Ask the board owner to enable agents in the account menu.</p>}
      <ul>
        <li>Read canvas text, structure, positions and styles.</li>
        <li>Create and edit objects directly. You review deletions in Dalí.</li>
        <li>Images, comments, votes, members and private templates stay private.</li>
      </ul>
      <p>Access ends in one hour or when you sign out, whichever comes first. You can disconnect at any time.</p>
      <div className="agent-actions"><button disabled={busy} onClick={()=>void respond(false)}>Cancel</button>
        <button className="agent-primary" disabled={busy || !boardId} onClick={()=>void respond(true)}>Allow access</button></div>
    </>}
  </section></main>;
}

export function BoardAgents({board,member,signOut}:{board:BoardDescriptor;member:SessionDescriptor;signOut?:()=>Promise<void>}) {
  const [state,setState]=useState<Access>();
  const [busy,setBusy]=useState(false);
  const [failure,setFailure]=useState('');
  const dialog=useRef<HTMLDialogElement>(null);
  const path='/api/boards/'+encodeURIComponent(board.summary.id)+'/agents';
  const current=useRef<AbortController>(undefined);
  const writing=useRef(false);
  const refresh=useCallback(async(data?:object)=>{
    if (writing.current || window.self!==window.top) return;
    current.current?.abort();
    const controller=new AbortController();
    current.current=controller;
    if (data) { writing.current=true; setBusy(true); setFailure(''); }
    try {
      const next=await send<Access>(path,member.accountId,data,controller.signal);
      if (current.current===controller) { setState(next); if (!data) setFailure(old=>old.startsWith('Unable')?'':old); }
    } catch(error) {
      if (controller.signal.aborted) return;
      if (error instanceof Error && ['401','403','404'].includes(error.message)) {
        setState(undefined); dialog.current?.close();
      }
      setFailure(data?'The change could not be confirmed. Check the board and try again.':'Unable to check connections. Try again.');
    } finally { if(data) {writing.current=false;setBusy(false);} }
  },[path,member.accountId]);
  useEffect(()=>{
    void refresh();
    return ()=>current.current?.abort();
  },[refresh]);
  useEffect(()=>{
    if (!state?.configured) return;
    const update=()=>{ if (document.visibilityState==='visible') void refresh(); };
    const timer=window.setInterval(update,state.enabled?3000:6000);
    window.addEventListener('focus',update);
    return ()=>{window.clearInterval(timer);window.removeEventListener('focus',update);};
  },[state?.configured,state?.enabled,refresh]);
  const open=()=>{setFailure(''); dialog.current?.showModal();void refresh();};
  const agents=state?.agents??[];
  const owner=board.summary.role==='owner';
  const attention=agents.some(agent=>agent.review);
  const label=attention?'Review deletion':agents.map(agent=>agent.name+' · '+agent.actor).join(', ');
  return <>
    <span className="agent-live" role="status">{attention?'An agent is waiting for deletion review.':''}</span>
    {agents.length>0 && <button className={'agent-indicator'+(attention?' pending':'')} aria-label={label} title={label}
      onClick={event=>{event.currentTarget.focus();open();}}><AgentIcon/><span>{attention?'Review':agents[0]!.name}</span></button>}
    <AccountMenu member={member} role={board.summary.role} boardId={board.summary.id} signOut={signOut}
      onAgents={state?.configured || failure ? open:undefined}/>
    <dialog ref={dialog} aria-labelledby="agent-heading" className="agent-surface agent-dialog">
      <header><h2 id="agent-heading">Agent access</h2><button aria-label="Close agent access" onClick={()=>dialog.current?.close()}><MenuIcon name="close"/></button></header>
      <div className="agent-body" aria-busy={busy}>
        <strong>{board.summary.title}</strong>
        {failure && <p role="alert">{failure} <button onClick={()=>{setFailure('');void refresh();}}>Refresh</button></p>}
        {state && <>
          {!attention && <p>{state.enabled?'Each editor chooses whether to connect an agent. Access ends after one hour, on sign-out or on server restart.':
            owner?'Let editors connect an agent to this board. Each person must authorize their own connection.':'The owner must enable agents for this board.'}</p>}
          {!attention && state.enabled && board.summary.role!=='viewer' && <label>MCP server URL<input readOnly onFocus={event=>event.target.select()} value={state.resource}/></label>}
          {state.enabled && !agents.length && <p>Waiting for a connection. Use this URL in a registered client, then sign in to choose this board.</p>}
          {[...agents].sort((a,b)=>Number(!!b.review)-Number(!!a.review)).map(agent=><section className="agent-row" key={agent.id}>
            <div className="agent-name"><AgentIcon/><strong>{agent.name}</strong></div>
            <p>{agent.actor} · Until {new Date(agent.expires).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</p>
            {agent.latest && !agent.review && <p>{agent.latest.description} · Revision {agent.latest.revision}</p>}
            {agent.review && <section className="agent-review">
              <strong>Review deletion</strong>
              <p>{agent.review.stale?'The board changed. Decline this request and ask for a new one.':'These objects and attached connections will be removed.'}</p>
              <ul>{agent.review.objects.map(object=><li key={object.id}>
                <b>{object.text || object.type}</b>
                <small>{object.type} {object.bounds ? '· '+object.bounds.slice(0,2).map(Math.round).join(', '):''}</small>
                {object.source && object.target && <small>{object.source} → {object.target}</small>}
              </li>)}</ul>
              <div className="agent-actions">
                <button disabled={busy} onClick={()=>void refresh({action:'decline',id:agent.id,operationId:agent.review!.operationId})}>Decline</button>
                <button className="agent-delete" disabled={busy || agent.review.stale} onClick={()=>void refresh({action:'approve',id:agent.id,operationId:agent.review!.operationId})}>
                  Delete {agent.review.objects.length} {agent.review.objects.length===1?'object':'objects'}</button>
              </div>
            </section>}
            <div className="agent-actions">
              {agent.undo && <button disabled={busy} onClick={()=>void refresh({action:'undo',id:agent.id,revision:agent.undo!.revision})}>Undo change</button>}
              {agent.canRevoke && <button disabled={busy} onClick={()=>void refresh({action:'revoke',id:agent.id})}>Disconnect</button>}
            </div>
          </section>)}
          {owner && <div className="agent-policy">
            {state.enabled && <p>This disconnects all agents on this board.</p>}
            <button disabled={busy} className={state.enabled?'':'agent-primary'} onClick={()=>void refresh({action:state.enabled?'disable':'enable'})}>
              {state.enabled?'Disable agents':'Enable agents'}</button>
          </div>}
        </>}
      </div>
    </dialog>
  </>;
}
