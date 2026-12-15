import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { EditorHost } from '@blocksuite/affine/std';
import { accessScopeCurrent } from '../canvas/account/mutation-guard';
import { finishCanvasEditing } from '../canvas/account/reservations';
import { getActiveAccessScope, subscribeAccessScope, synchronizeActiveBoard, type CanvasRuntime } from '../canvas/runtime';
import { validDescriptor, type BoardDescriptor } from '../boards/BoardLibrary';
import { captureTemplateContent, type TemplateCapture } from './capture';
import { templatePreview } from './preview';
import { TemplatePendingStore, subscribeTemplateInvalidation, pendingTemplateManagement, type TemplatePending } from './pending';
import { clearTemplateDraft, prepareTemplateCreate, TemplateOperation, TemplatePendingConflict, validTemplateName, type TemplateDraftMemory, type TemplateGalleryHandoff, type TemplateSaved } from './api';
import './templates.css';

export function TemplateCaptureDialog({host,runtime,selection,onClose,onOpenGallery,replacement,onReplaced,onReviewLatest,draftMemory}: {
  host:EditorHost; runtime:CanvasRuntime; selection:readonly string[]; onClose():void; onOpenGallery(value:TemplateGalleryHandoff):void;
  replacement?: { id:string; name:string; revision:number }; onReplaced?(id:string):void; onReviewLatest?(revision:number):void;
  draftMemory?: TemplateDraftMemory;
}) {
  const restored = useRef(draftMemory?.current);
  const dialog=useRef<HTMLDialogElement>(null), input=useRef<HTMLInputElement>(null);
  const alive=useRef(false), flight=useRef(false), generation=useRef(0), previewUrl=useRef<string>(undefined);
  const initialFocus=useRef(false);
  const transferringFocus=useRef(false);
  const requestScope=useRef<AbortController>(undefined);
  const operation=useRef<TemplateOperation>(undefined); const journal=useRef(new TemplatePendingStore());
  const [name,setName]=useState(restored.current?.name ?? replacement?.name ?? `${getActiveAccessScope()?.title ?? runtime.descriptor.summary.title} template`);
  const [capture,setCapture]=useState<TemplateCapture | undefined>(restored.current?.capture), [url,setUrl]=useState<string | undefined>(restored.current?.url), [summary,setSummary]=useState(restored.current?.summary ?? '');
  const [busy,setBusy]=useState(true), [unknown,setUnknown]=useState(false), [ack,setAck]=useState(restored.current?.acknowledged ?? false), [composing,setComposing]=useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error,setError]=useState(''), [result,setResult]=useState<TemplateSaved>(), [writable,setWritable]=useState(accessScopeCurrent(runtime.scope,true));
  const [conflictRevision,setConflictRevision]=useState<number>();
  useEffect(() => {
    if (!draftMemory || !accessScopeCurrent(runtime.scope) || result) return;
    draftMemory.current = { accountId:runtime.scope.accountId, boardId:runtime.scope.boardId, epoch:runtime.descriptor.recoveryEpoch, selection, name, capture, url, summary, acknowledged:ack, replacement };
  }, [draftMemory,runtime,selection,name,capture,url,summary,ack,replacement,result]);
  useEffect(() => {
    if(!busy && !initialFocus.current) {initialFocus.current=true;if(unknown)dialog.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();else if(replacement)dialog.current?.querySelector<HTMLElement>('h2')?.focus();else input.current?.focus();}
  },[busy,unknown]);
  const assertRead=() => { if(!alive.current || !host.isConnected || !accessScopeCurrent(runtime.scope)) throw new Error('Template access changed. Reopen the intended board.'); };
  const assertWrite=() => { assertRead(); if(!accessScopeCurrent(runtime.scope,true) || !runtime.workspace.live?.connected) throw new Error('Reconnect to a writable board before saving this template.'); };
  const setPreview=(next?:string) => { if(previewUrl.current) URL.revokeObjectURL(previewUrl.current); previewUrl.current=next;setUrl(next); };
  const makeOperation=(pending:TemplatePending,signal=requestScope.current?.signal) => {
    const next=new TemplateOperation(pending,journal.current,fetch,() => {assertRead();if(next.state==='preparing' || next.state==='submitting') assertWrite();},signal);
    return next;
  };
  const reflect=() => {
    assertRead(); const current=operation.current;
    setUnknown(current?.state==='unknown'); if(current?.result) { if(draftMemory)clearTemplateDraft(draftMemory); if(replacement) onReplaced?.(current.result.templateId); else setResult(current.result); }
    if(current?.state==='definitivelyRejected') { operation.current=undefined;setError('This template was not saved. Review your capture and save again.'); }
  };
  const refresh=async () => {
    if(flight.current || unknown || result) return;
    flight.current=true;setBusy(true);setError('');setAck(false);const version=++generation.current;
    try {
      assertWrite();await finishCanvasEditing(host);assertWrite();
      const frozen=await captureTemplateContent(host,selection);assertWrite();
      if(version!==generation.current) return;setCapture(frozen);
      const preview=await templatePreview(frozen);assertRead();if(version!==generation.current) return;
      setSummary(preview.summary);setPreview(preview.thumbnail ? URL.createObjectURL(preview.thumbnail) : undefined);
    } catch(cause) {
      if(alive.current && accessScopeCurrent(runtime.scope) && version===generation.current) {
        const message = cause instanceof Error ? cause.message : '';
        setCapture(undefined);setPreview();setSummary('');setError(message === 'There is no canvas content to save.' ? 'There’s no canvas content to save. Add objects, then open Save as template again.' : message === 'This capture has no supported content.' ? 'This capture has no supported content. Choose supported objects and try again.' : message || 'This capture could not be prepared. Your details are kept here. Refresh capture to try again.');
      }
    } finally {flight.current=false;if(alive.current && version===generation.current)setBusy(false);}
  };
  const check=async (fence:boolean) => {
    if(flight.current || !operation.current) return;
    flight.current=true;setBusy(true);setError('');
    try {await operation.current.check(fence);reflect();}
    catch(cause) {if(alive.current && accessScopeCurrent(runtime.scope)){setUnknown(true);setError(cause instanceof Error ? cause.message : 'Template status could not be checked.');}}
    finally {flight.current=false;if(alive.current)setBusy(false);}
  };
  useLayoutEffect(() => {
    alive.current=true;requestScope.current=new AbortController();previewUrl.current=restored.current?.url;const previous=document.activeElement;const panel=dialog.current!;panel.showModal();input.current?.focus();
    const recover=async () => {
      try {
        const pending=await (replacement ? pendingTemplateManagement(journal.current,runtime.scope.accountId,replacement.id) : journal.current.read(runtime.scope.accountId,'create',runtime.scope.boardId));assertRead();
        if(pending) {operation.current=makeOperation(pending);operation.current.state='unknown';setName(replacement?.name ?? '');setUnknown(true);setBusy(false);return;}
        if(restored.current) {setBusy(false);return;}
        await refresh();if(alive.current)input.current?.focus();
      } catch(cause) {if(alive.current){setError(cause instanceof Error ? cause.message : 'Template recovery is unavailable.');setBusy(false);}}
    };
    void recover();
    const access=() => {
      if(!accessScopeCurrent(runtime.scope)){requestScope.current?.abort();generation.current++;if(!getActiveAccessScope()?.readRetained){if(draftMemory)clearTemplateDraft(draftMemory);setCapture(undefined);setName('');setPreview();}onClose();return;}
      setWritable(accessScopeCurrent(runtime.scope,true) && !!runtime.workspace.live?.connected);
    };
    const reconcile=() => {
      access();if(!alive.current || !accessScopeCurrent(runtime.scope) || flight.current || !navigator.onLine || !runtime.workspace.live?.connected || requestScope.current?.signal.aborted) return;
      if(operation.current?.state==='unknown') void check(false);
      else if(!operation.current) void (replacement ? pendingTemplateManagement(journal.current,runtime.scope.accountId,replacement.id) : journal.current.read(runtime.scope.accountId,'create',runtime.scope.boardId)).then(pending => {
        assertRead();if(pending && !flight.current && !operation.current){operation.current=makeOperation(pending);operation.current.state='unknown';setUnknown(true);}
      }).catch(() => {});
    };
    const unsubscribe=subscribeAccessScope(access), connection=runtime.workspace.live?.subscribeConnection(reconcile), notifications=subscribeTemplateInvalidation(reconcile);
    const suspend=() => requestScope.current?.abort();
    const resume=(event:PageTransitionEvent) => {
      if(!event.persisted) return;
      try {assertRead();} catch {return;}
      requestScope.current=new AbortController();
      const previousOperation=operation.current;
      if(previousOperation && ['preparing','submitting','unknown'].includes(previousOperation.state)) {
        operation.current=makeOperation(previousOperation.pending);operation.current.state='unknown';setUnknown(true);
      }
      access();
    };
    window.addEventListener('online',reconcile);
    window.addEventListener('pagehide',suspend);window.addEventListener('pageshow',resume);
    return () => {alive.current=false;requestScope.current?.abort();generation.current++;unsubscribe();connection?.();notifications();window.removeEventListener('online',reconcile);window.removeEventListener('pagehide',suspend);window.removeEventListener('pageshow',resume);if(previewUrl.current && draftMemory?.current?.url!==previewUrl.current)URL.revokeObjectURL(previewUrl.current);panel.close();if(!transferringFocus.current && accessScopeCurrent(runtime.scope) && previous instanceof HTMLElement && previous.isConnected)previous.focus();};
  },[host,runtime]);
  const save=async () => {
    if(flight.current || unknown || result || composing || !capture || !validTemplateName(name) || capture.requiresAcknowledgement && !ack) return;
    flight.current=true;setBusy(true);setSubmitting(true);setError('');
    const lifetime=requestScope.current?.signal;
    const assertAction=() => {lifetime?.throwIfAborted();assertWrite();};
    try {
      assertAction();await synchronizeActiveBoard(runtime.scope.accountId,runtime.scope.boardId);assertAction();
      const response=await fetch(`/api/boards/${encodeURIComponent(runtime.scope.boardId)}`,{cache:'no-store',headers:{'X-Dali-Account':runtime.scope.accountId}});
      assertAction();if(!response.ok) throw new Error('Board access could not be checked. Refresh capture and try again.');
      const board=await response.json() as BoardDescriptor;assertAction();
      if(!validDescriptor(board,runtime.scope.accountId) || board.summary.id!==runtime.scope.boardId || !['owner','editor'].includes(board.summary.role)) throw new Error('Open a writable board to save this template.');
      if(replacement) {
        const current=await fetch('/api/templates/'+encodeURIComponent(replacement.id),{cache:'no-store',headers:{'X-Dali-Account':runtime.scope.accountId}});assertAction();
        if(current.status===404) throw new Error('This template was already deleted. Choose another template.');
        if(!current.ok) throw new Error('Template access could not be checked.');
        const latest=await current.json() as {revision:number};assertAction();
        if(latest.revision!==replacement.revision) {setConflictRevision(latest.revision);throw new Error('This template changed. Review the latest preview before continuing.');}
      }
      const prepared=await prepareTemplateCreate(runtime.scope.accountId,runtime.scope.boardId,board.revision,board.recoveryEpoch,name,capture,replacement ? {targetId:replacement.id,expectedRevision:replacement.revision} : undefined);assertAction();
      const previous=await (replacement ? pendingTemplateManagement(journal.current,runtime.scope.accountId,replacement.id) : journal.current.read(runtime.scope.accountId,'create',runtime.scope.boardId));assertAction();
      if(previous){operation.current=makeOperation(previous,lifetime);operation.current.state='unknown';setUnknown(true);return;}
      operation.current=makeOperation(prepared.pending,lifetime);await operation.current.submit(prepared.body,prepared.assets);lifetime?.throwIfAborted();reflect();
    } catch(cause) {
      if(alive.current && accessScopeCurrent(runtime.scope) && !lifetime?.aborted){
        if(cause instanceof TemplatePendingConflict){operation.current=makeOperation(cause.pending,lifetime);operation.current.state='unknown';}
        setUnknown(operation.current?.state==='unknown');setError(cause instanceof Error ? cause.message : 'The template could not be saved.');
      }
    } finally {flight.current=false;if(alive.current){setBusy(false);setSubmitting(false);}}
  };
  const locked=busy || unknown; const close=() => {if(!locked && !flight.current){if(draftMemory)clearTemplateDraft(draftMemory);onClose();}};
  const nameInvalid=!validTemplateName(name); const title=replacement ? 'Replace template content' : selection.length ? 'Save selection as template' : 'Save board as template';
  return createPortal(<dialog ref={dialog} className="template-capture" aria-label={title} aria-busy={busy}
    onCancel={event => {event.preventDefault();event.stopPropagation();if(!composing)close();}}
    onKeyDown={event => {event.stopPropagation();if(event.key==='Escape' && (composing || event.nativeEvent.isComposing))event.preventDefault();
      if(event.key==='Tab'){const items=[...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),[tabindex="0"]')];const first=items[0],last=items.at(-1);if(event.shiftKey && document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first?.focus();}}
    }} onKeyUp={event => event.stopPropagation()} onPointerDown={event => event.stopPropagation()}>
    <header><h2 tabIndex={-1}>{title}</h2><span>Private to you</span></header>
    <div className="template-capture__body">
      {result ? <div className="template-capture__success" role="status"><h3>Template saved</h3><p>Your saved content is ready for future boards.</p></div> : <>
        {replacement ? <><h3>{replacement.name}</h3><p>Future insertions will use this content. Existing copies stay as they are.</p></> : <label className="template-capture__field">Template name<input ref={input} value={name} disabled={locked} aria-invalid={!composing && nameInvalid} aria-describedby={!composing && nameInvalid ? 'template-name-error' : undefined}
          onChange={event => setName(event.target.value)} onCompositionStart={() => setComposing(true)} onCompositionEnd={() => setComposing(false)} /></label>}
        {!composing && nameInvalid && !unknown && <p id="template-name-error" className="template-capture__error">Enter a template name from 1 to 120 characters.</p>}
        {capture && <><p className="template-capture__scope">{selection.length ? 'Selected content' : 'Whole board'}: {capture.objects.length} object{capture.objects.length === 1 ? '' : 's'}</p>
          <div className="template-capture__preview">{url ? <img src={url} alt={`Captured template preview: ${summary}`} /> : <span>Preview unavailable</span>}</div>
          <p className="template-capture__summary">Included: {summary || Object.entries(capture.counts).map(([kind,count]) => `${count} ${kind}`).join(', ')}</p>
          {capture.findings.length>0 && <section className="template-capture__findings"><h3>Review content that will be left out</h3><ul>{capture.findings.map((finding,index) => <li key={index}>{finding.count} {finding.kind}: {finding.message}</li>)}</ul><label><input type="checkbox" checked={ack} disabled={locked} onChange={event => setAck(event.target.checked)} />Save supported content only</label></section>}
        </>}
        <p className="template-capture__note">Comments, drafts, participant and access details, timers, and voting state are excluded.</p>
        {!writable && <p role="status">Reconnect to a writable board before saving this template.</p>}
        {unknown && <p role="status">This action is unconfirmed. Check its status before trying again or closing this dialog.</p>}
        {!unknown && <button type="button" disabled={busy || !writable} onClick={() => void refresh()}>Refresh capture</button>}
      </>}
      {error && <p className="template-capture__error" role="alert">{error}</p>}
      {conflictRevision && !unknown && <button type="button" disabled={busy} onClick={() => onReviewLatest?.(conflictRevision)}>Review latest preview</button>}
    </div>
    <footer><p className="template-capture__note" role="status">{busy ? unknown ? 'Checking template status…' : submitting ? replacement ? 'Replacing template content…' : 'Saving template…' : 'Preparing template content…' : unknown ? 'Closing is unavailable until this save is resolved.' : result ? 'Future copies are independently editable.' : 'Closing discards this unsaved template draft.'}</p>
      <div className="template-capture__actions"><button type="button" disabled={locked} onClick={close}>{result ? 'Close templates' : replacement ? 'Keep current content' : 'Discard template draft'}</button>
        {result ? <button type="button" className="djai-primary" onClick={() => {assertRead();transferringFocus.current=true;onOpenGallery({tab:'mine',templateId:result.templateId,revision:result.revision});}}>Open My templates</button> : unknown ?
          <button key="check-status" type="button" disabled={busy} onClick={() => void check(true)}>Check status</button> :
          <button key="save-template" type="button" className="djai-primary" disabled={busy || composing || nameInvalid || !writable || !capture || !!conflictRevision || capture.requiresAcknowledgement && !ack} onClick={() => void save()}>{replacement ? 'Replace template content' : 'Save template'}</button>}
      </div>
    </footer>
  </dialog>,document.fullscreenElement ?? document.body);
}
