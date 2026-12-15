import { AgentConsent } from './agents/Agents';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AuthBoundary, type SessionDescriptor } from './auth/AuthBoundary';
import { BoardLibrary, validDescriptor, type BoardDescriptor } from './boards/BoardLibrary';
import BlockSuiteCanvas from './canvas/BlockSuiteCanvas';
import type { MockupsBrowseState } from './mockups/MockupsTool';
import { Header } from './header/Header';
import { disposeCanvasRuntime, preserveCanvasRuntime, getCanvasRuntime, getRecoveryDecision, getActiveAccessScope, subscribeAccessScope, nextAccessGeneration, suspendAccessScope, type CanvasRuntime } from './canvas/runtime';
import { RecoveryStateView, RecoveryVersionChoice } from './canvas/RecoveryStateView';
import { accountBoardUrl, accountIntent } from './boards/preferences';
import { createAccountBoard, renameOpenAccountBoard } from './boards/operations';
import { type RecoveryCandidate } from './canvas/account/outbox';
import { getSessionState, interruptSession, preserveBeforeNavigation, recoveryBoard, subscribeSession } from './auth/session';

import { getAccountSaveSnapshot, subscribeSaveStatus } from './canvas/save-status';
import { installBoardNavigationGuard, requestBoardNavigation, shouldWarnOnLeave, type NavigationOperation } from './canvas/leave-policy';
import { LeaveRecoveryDialog } from './header/LeaveRecoveryDialog';
import { accessScopeCurrent } from './canvas/account/mutation-guard';
import type { ExplicitCommentSend, TemplateEntry } from './canvas/runtime';
import type { CommentOperation } from './canvas/comments/types';
import { clearTemplateDraft, type TemplateCaptureDraft } from './templates/api';

function RecoveryDenied({ onCheck, checking, failed }: { onCheck: () => void; checking: boolean; failed: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  return <section className="session-recovery" aria-busy={checking}>
    <h1 ref={heading} tabIndex={-1}>Your access to this board has been removed</h1>
    <p>Any pending local work is preserved in this browser. Editing access is required to recover it.</p>
    {failed && <p role="alert">Access could not be checked. Try again when your connection is available.</p>}
    {checking && <p role="status">Checking access…</p>}
    <a href="/">Back to boards</a>
    <button disabled={checking} onClick={onCheck}>{failed ? 'Try checking again' : 'Check access'}</button>
  </section>;
}

function NewBoardTarget({ member, operationId }: { member: SessionDescriptor; operationId?: string }) {
  const [id] = useState(() => operationId ?? crypto.randomUUID());
  const [error, setError] = useState(false); const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController(); setError(false);
    window.history.replaceState(null, '', '/?new=1&operationId=' + encodeURIComponent(id));
    void createAccountBoard(member.accountId, id, controller.signal).then(board => {
      if (!controller.signal.aborted) window.location.replace(accountBoardUrl(board.summary.id));
    }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [member.accountId, id, retry]);
  return error ? <section><p role="alert">We couldn't create this board. Try again.</p><button onClick={() => setRetry(value => value + 1)}>Try again</button><a href="/">Back to your boards</a></section> : <p role="status">Creating board…</p>;
}

function BoardTarget({ member, target, onOpenBoards, onCopied, signOut }: { member: SessionDescriptor; target: string; onOpenBoards: () => void; onCopied: (boardId: string) => void; signOut: () => Promise<void> }) {
  const templateDraft = useRef<TemplateCaptureDraft>(undefined);
  const mockupsBrowse = useRef<MockupsBrowseState>(undefined);
  useEffect(() => {
    const clear = () => { mockupsBrowse.current = undefined; };
    const sessionChanged = () => { const session = getSessionState(); if (session.phase !== 'authenticated' || session.member?.accountId !== member.accountId) clear(); };
    const session = subscribeSession(sessionChanged);
    return () => { session(); clear(); };
  }, [member.accountId, target]);
  useEffect(() => {
    const clear = () => clearTemplateDraft(templateDraft);
    const sessionChanged = () => { const session = getSessionState(); if (session.phase !== 'authenticated' || session.member?.accountId !== member.accountId) clear(); };
    const accessChanged = () => { const scope = getActiveAccessScope(); if (!scope || scope.accountId !== member.accountId || scope.boardId !== target || scope.phase !== 'active' && !scope.readRetained) clear(); };
    const session = subscribeSession(sessionChanged), access = subscribeAccessScope(accessChanged);
    return () => { session(); access(); clear(); };
  }, [member.accountId, target]);
  const [state, setState] = useState<'loading' | 'denied' | 'expired' | 'error' | 'ready' | 'corrupt' | 'epoch-mismatch' | 'latest-error'>('loading');
  const activeScope = useSyncExternalStore(subscribeAccessScope, getActiveAccessScope);
  const [restored, setRestored] = useState(false);
  const [board, setBoard] = useState<BoardDescriptor>();
  const [runtime, setRuntime] = useState<CanvasRuntime>();
  const [retry, setRetry] = useState(0);
  const [accessChanged, setAccessChanged] = useState(false);
  const commentSend = useRef<ExplicitCommentSend>(undefined);
  const templateEntry = useRef<{ entry: TemplateEntry; accountId: string; boardId: string; epoch: string; controller: AbortController }>(undefined);
  useEffect(() => () => { templateEntry.current?.controller.abort(); templateEntry.current = undefined; }, [member.accountId, target]);
  const activateTemplateEntry = async (origin: CanvasRuntime, entry: TemplateEntry) => {
    const assert = () => { if (!accessScopeCurrent(origin.scope, true) || getActiveAccessScope()?.generation !== origin.scope.generation) throw new Error('Template access changed. Reopen the intended board.'); };
    assert();
    if (templateEntry.current) throw new Error('Template preparation is already running.');
    const job = { entry, accountId: member.accountId, boardId: target, epoch: origin.descriptor.recoveryEpoch, controller: new AbortController() };
    templateEntry.current = job;
    const headers = { 'X-Dali-Account': job.accountId, 'X-Dali-Request': '1', 'X-Dali-Recovery-Epoch': job.epoch, 'Content-Type': 'application/json' };
    let connectionId: string | undefined;
    try {
      await origin.workspace.waitForSynced(); await preserveCanvasRuntime(); assert();
      const response = await fetch(`/api/boards/${encodeURIComponent(target)}/live/connect`, { method: 'POST', credentials: 'same-origin', cache: 'no-store', signal: job.controller.signal, headers, body: JSON.stringify({ tabId: crypto.randomUUID(), activate: true }) });
      if (!response.ok) { if ([401, 403, 404, 409].includes(response.status)) origin.rejectAccess?.(response.status); throw new Error('Template preparation could not be authorized. Check access and try again.'); }
      const snapshot = await response.json(); connectionId = snapshot.connectionId;
      assert();
      if (job.controller.signal.aborted || templateEntry.current !== job || snapshot.epoch !== job.epoch || typeof connectionId !== 'string') throw new Error('Template preparation changed. Reopen the intended board.');
      setRetry(value => value + 1);
    } catch (error) { job.controller.abort(); if (templateEntry.current === job) templateEntry.current = undefined; throw error; }
    finally { if (connectionId) await fetch(`/api/boards/${encodeURIComponent(job.boardId)}/live/disconnect`, { method: 'POST', credentials: 'same-origin', headers, body: JSON.stringify({ connectionId }) }).catch(() => undefined); }
  };
  useEffect(() => () => { if (commentSend.current) { commentSend.current.cancelled = true; commentSend.current.abort(); } commentSend.current = undefined; }, [member.accountId, target]);
  const activateCommentSend = async (origin: CanvasRuntime, operation: CommentOperation) => {
    const assert = () => { if (!accessScopeCurrent(origin.scope, true) || getActiveAccessScope()?.generation !== origin.scope.generation || operation.scope.accountId !== member.accountId || operation.scope.boardId !== target || operation.epoch !== origin.descriptor.recoveryEpoch) throw new Error('Comment activation access changed'); };
    assert(); if (commentSend.current && !commentSend.current.cancelled && !commentSend.current.claimed) throw new Error('Comment activation is already running');
    const activationAbort = new AbortController(); const job: ExplicitCommentSend = { operation, claimed: false, cancelled: false, abort: () => activationAbort.abort() }; commentSend.current = job;
    const headers = { 'X-Dali-Account': member.accountId, 'X-Dali-Request': '1', 'X-Dali-Recovery-Epoch': operation.epoch, 'Content-Type': 'application/json' };
    let connectionId: string | undefined;
    try {
      await origin.workspace.waitForSynced(); await preserveCanvasRuntime(); assert();
      const response = await fetch(`/api/boards/${encodeURIComponent(target)}/live/connect`, { method: 'POST', credentials: 'same-origin', cache: 'no-store', signal: activationAbort.signal, headers, body: JSON.stringify({ tabId: operation.tabId, activate: true }) });
      if (!response.ok) { if ([401, 403, 404, 409].includes(response.status)) origin.rejectAccess?.(response.status); throw new Error('Comment activation could not be authorized'); }
      const snapshot = await response.json(); connectionId = snapshot.connectionId;
      assert(); if (job.cancelled || commentSend.current !== job || snapshot.epoch !== operation.epoch || typeof connectionId !== 'string') throw new Error('Comment activation changed');
      setRetry(value => value + 1);
    } catch (error) { job.cancelled = true; job.abort(); if (commentSend.current === job) commentSend.current = undefined; throw error; }
    finally { if (connectionId) await fetch(`/api/boards/${encodeURIComponent(operation.scope.boardId)}/live/disconnect`, { method: 'POST', credentials: 'same-origin', headers, body: JSON.stringify({ connectionId }) }).catch(() => undefined); }
  };
  const [checkingAccess, setCheckingAccess] = useState(false);
  const [checkFailed, setCheckFailed] = useState(false);
  const checkBusy = useRef(false);
  const checkAccess = () => {
    if (checkBusy.current) return;
    checkBusy.current = true; setAccessChanged(true); setCheckingAccess(true); setCheckFailed(false);
    void preserveCanvasRuntime().then(() => setRetry(value => value + 1)).catch(() => {
      checkBusy.current = false; setCheckingAccess(false); setCheckFailed(true);
    });
  };
  const latestCandidate = useRef<RecoveryCandidate>(undefined);
  const latestJob = useRef<{ resolve: () => void; reject: (error: unknown) => void }>(undefined);
  const [latestChoice, setLatestChoice] = useState<'divergent' | 'unknown' | 'unchanged' | 'restored'>();
  const loadLatest = async () => {
    if (!latestCandidate.current) {
      const decision = await getRecoveryDecision(); await decision.authorize(); decision.assertCurrent();
      latestCandidate.current = decision.candidate; setLatestChoice(activeScope?.recoveryChoice ?? 'unknown');
    }
    return new Promise<void>((resolve, reject) => { latestJob.current = { resolve, reject }; setRetry(value => value + 1); });
  };
  const latestFailed = (error: unknown) => {
    latestJob.current?.reject(error); latestJob.current = undefined; setState('latest-error');
  };
  const latestReady = async () => {
    if (!latestCandidate.current || !latestJob.current || !runtime?.acceptLatest) return;
    await runtime.acceptLatest(); setBoard(runtime.descriptor);
    latestCandidate.current = undefined; setLatestChoice(undefined); latestJob.current.resolve(); latestJob.current = undefined;
  };
  const versions = (activeScope?.recoveryChoice || latestChoice) && <RecoveryVersionChoice reason={latestChoice ?? activeScope?.recoveryChoice} onCopied={onCopied} onRestored={() => setRetry(value => value + 1)} onLatest={loadLatest} onBackToVersions={() => {
    if (!latestCandidate.current) return;
    latestCandidate.current = undefined; setLatestChoice(undefined); setRetry(value => value + 1);
  }} />;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (['expired', 'denied', 'error'].includes(state)) heading.current?.focus(); }, [state, target]);
  const renameBoard = renameOpenAccountBoard;
  useEffect(() => {
    const controller = new AbortController(); const generation = nextAccessGeneration();
    const job = latestJob.current; const selected = latestCandidate.current;
    if (selected && selected.scope.boardId !== target) { latestCandidate.current = undefined; setLatestChoice(undefined); }
    setState('loading'); setBoard(undefined); setRuntime(undefined);
    if (!target) { setState('denied'); return () => controller.abort(); }
    void fetch(`/api/boards/${encodeURIComponent(target)}`, { headers: { 'X-Dali-Account': member.accountId }, cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (controller.signal.aborted) return;
        if (response.status === 401) { void interruptSession(); return; }
        if (response.status === 404) { mockupsBrowse.current = undefined; clearTemplateDraft(templateDraft); templateEntry.current?.controller.abort(); templateEntry.current = undefined; if (recoveryBoard(member.accountId)?.boardId === target) setAccessChanged(true); setState('denied'); return; }
        if (!response.ok) throw new Error('Board unavailable');
        const descriptor = await response.json() as BoardDescriptor;
        if (!validDescriptor(descriptor, member.accountId) || descriptor.summary.id !== target) throw new Error('Invalid descriptor');
        if (!controller.signal.aborted) {
          const sendJob = commentSend.current;
          const loaded = await getCanvasRuntime({ descriptor, accountId: member.accountId, generation, signal: controller.signal, openRestored: restored, recoveryLatest: latestCandidate.current, liveTabId: sendJob && !sendJob.cancelled ? sendJob.operation.tabId : undefined,
            onAuthorizationLost: error => {
              if (controller.signal.aborted) return;
              if (!error.role && error.status !== 403) mockupsBrowse.current = undefined;
              templateEntry.current?.controller.abort(); templateEntry.current = undefined;
              if (commentSend.current) { commentSend.current.cancelled = true; commentSend.current.abort(); }
              latestJob.current?.reject(error); latestJob.current = undefined;
              latestCandidate.current = undefined; setLatestChoice(undefined);
              setRuntime(undefined); setBoard(undefined); setAccessChanged(true);
              setState(error.role || error.status === 403 ? 'loading' : error.status === 401 ? 'expired' : 'denied');
              if (error.role || error.status === 403) void preserveCanvasRuntime().then(() => {
                if (!controller.signal.aborted) setRetry(value => value + 1);
              }).catch(() => { if (!controller.signal.aborted) setState('error'); });
            } });
          if (!controller.signal.aborted) {
            loaded.activateTemplateEntry = entry => activateTemplateEntry(loaded, entry);
            const entryJob = templateEntry.current;
            if (entryJob && !entryJob.controller.signal.aborted && entryJob.accountId === member.accountId && entryJob.boardId === target && entryJob.epoch === loaded.descriptor.recoveryEpoch && accessScopeCurrent(loaded.scope, true)) loaded.explicitTemplateEntry = entryJob.entry;
            templateEntry.current = undefined;
            loaded.activateCommentSend = operation => activateCommentSend(loaded, operation); if (sendJob && !sendJob.cancelled && !sendJob.claimed && sendJob.operation.scope.accountId === member.accountId && sendJob.operation.scope.boardId === target && sendJob.operation.epoch === loaded.descriptor.recoveryEpoch && accessScopeCurrent(loaded.scope, true)) loaded.explicitCommentSend = sendJob; else if (sendJob) sendJob.cancelled = true; setRuntime(loaded); setBoard(loaded.descriptor); setState('ready');
          }
        }
      }).catch((cause: unknown) => {
        if (!controller.signal.aborted) mockupsBrowse.current = undefined;
        clearTemplateDraft(templateDraft);
        templateEntry.current?.controller.abort(); templateEntry.current = undefined;
        if (commentSend.current) commentSend.current.cancelled = true;
        if (!controller.signal.aborted && job) {
          job.reject(cause); if (latestJob.current === job) latestJob.current = undefined;
          if (!(cause instanceof Error && ('status' in cause || 'recoveryState' in cause))) { setState('latest-error'); return; }
        }
        if (!controller.signal.aborted) {
          if (checkBusy.current) setCheckFailed(true);
          if (cause instanceof Error && 'status' in cause && [403, 404].includes(Number(cause.status))) setAccessChanged(true);
        }
        if (!controller.signal.aborted) setState(cause instanceof Error && 'recoveryState' in cause ? cause.recoveryState as 'corrupt' | 'epoch-mismatch' : cause instanceof Error && 'status' in cause ? (cause.status === 401 ? 'expired' : 'denied') : 'error'); }).finally(() => {
        if (!controller.signal.aborted) { checkBusy.current = false; setCheckingAccess(false); }
      });
    return () => { job?.reject(new Error('Latest loading interrupted')); suspendAccessScope('navigation'); queueMicrotask(() => { controller.abort(); disposeCanvasRuntime(generation); }); };
  }, [member.accountId, target, retry, restored]);
  if (state === 'corrupt' || state === 'epoch-mismatch') return <RecoveryStateView state={state} openRestored={() => setRestored(true)} />;
  if (state === 'ready' && activeScope?.recoveryState === 'denied' && board?.summary.role !== 'viewer') return <RecoveryDenied onCheck={checkAccess} checking={checkingAccess} failed={checkFailed} />;
  if (state === 'latest-error') return <><p role="status">Your local version is retained. Retry loading or return to versions.</p>{versions}</>;
  if (accessChanged && (state === 'denied' || state === 'error' || checkingAccess)) return <RecoveryDenied onCheck={checkAccess} checking={checkingAccess} failed={checkFailed} />;
  if (state === 'loading') return <><p role="status">{activeScope?.recoveryState === 'recovering' ? 'Recovering changes…' : activeScope?.phase === 'active' && activeScope.accountId === member.accountId && activeScope.boardId === target && activeScope.recoveryState === 'saved' ? 'Opening board…' : 'Checking access…'}</p>{versions}</>;
  if (state === 'expired') return <section><h1 ref={heading} tabIndex={-1}>Session expired — sign in to continue.</h1><a href={'/auth/start?returnTo=' + encodeURIComponent(window.location.pathname + window.location.search)}>Sign in to continue</a></section>;
  if (state === 'denied') return <section className="session-recovery"><h1 ref={heading} tabIndex={-1}>You don't have access to this board</h1><p>Ask the board owner to grant access to your internal account.</p><a href="/">Back to your boards</a></section>;
  if (state === 'error') return <section className="session-recovery"><h1 ref={heading} tabIndex={-1}>We couldn't open this board.</h1><p role="alert">We couldn't open this board. Try again.</p><button onClick={() => setRetry(value => value + 1)}>Try again</button><a href="/">Back to your boards</a></section>;
  return <><div className="djai-app" data-board-id={board!.summary.id}>
    <Header boardTitle={activeScope?.title ?? board!.summary.title} board={board!} member={member} signOut={signOut} onBoardChanged={setBoard} onOpenBoards={onOpenBoards} onRenameBoard={board?.summary.role !== 'viewer' ? renameBoard : undefined} onOpenRestored={() => { setRestored(true); setRetry(value => value + 1); }} />
    {accessChanged && board!.summary.role === 'viewer' && <p role="status" className="board-recovery">Your access is now read-only. Local changes are kept in this browser until editing access is restored.</p>}
    <main className="djai-canvas-area"><BlockSuiteCanvas runtime={runtime!} templateDraft={templateDraft} mockupsBrowse={mockupsBrowse} onReady={latestReady} onMountError={latestCandidate.current ? latestFailed : undefined} /></main>
  </div>{versions}</>;
}
export default function App() {
  const session = useSyncExternalStore(subscribeSession, getSessionState);
  const [intent, setIntent] = useState(() => accountIntent());
  const [recoveryNotice, setRecoveryNotice] = useState('');
  useEffect(() => { if (!recoveryNotice) return; const timer = setTimeout(() => setRecoveryNotice(''), 12000); return () => clearTimeout(timer); }, [recoveryNotice]);
  const snapshot = useSyncExternalStore(subscribeSaveStatus, getAccountSaveSnapshot);
  const access = useSyncExternalStore(subscribeAccessScope, getActiveAccessScope);
  const [destination, setDestination] = useState<{ run: () => void | Promise<void>; origin: HTMLElement | null; operation: NavigationOperation }>();
  const pendingDestination = useRef(false); const navigating = useRef(false);
  const nativeNavigationApproved = useRef(false);
  const [leaving, setLeaving] = useState(false);
  const currentUrl = useRef(window.location.href);
  useEffect(() => { nativeNavigationApproved.current = false; }, [intent]);
  const finish = async (run: () => void | Promise<void>, confirmed: boolean, operation: NavigationOperation) => {
    if (navigating.current) return;
    navigating.current = true; nativeNavigationApproved.current = true; setLeaving(true);
    try {
      // Sign-out owns preservation and retains its intent if storage needs retry.
      if (operation === 'sign-out' || await preserveBeforeNavigation(confirmed)) {
        await run(); currentUrl.current = window.location.href;
        if (operation === 'sign-out' && getSessionState().phase !== 'signed-out') nativeNavigationApproved.current = false;
      }
      else nativeNavigationApproved.current = false;
    } finally { navigating.current = false; pendingDestination.current = false; setLeaving(false); setDestination(undefined); }
  };
  useEffect(() => installBoardNavigationGuard((run, operation) => {
    if (pendingDestination.current || navigating.current) return;
    const scope = getActiveAccessScope();
    if (scope?.phase === 'active' && scope.role !== 'viewer' && shouldWarnOnLeave(getAccountSaveSnapshot(), scope.stalled)) {
      pendingDestination.current = true; setDestination({ run, operation, origin: document.activeElement instanceof HTMLElement ? document.activeElement : null });
    } else void finish(run, false, operation);
  }), []);
  useEffect(() => {
    if (intent.kind !== 'board' || !access || access.role === 'viewer' || !shouldWarnOnLeave(snapshot, access.stalled)) return;
    const warn = (event: BeforeUnloadEvent) => { if (!nativeNavigationApproved.current) { event.preventDefault(); event.returnValue = true; } };
    window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn);
  }, [snapshot, access, intent.kind]);
  useEffect(() => {
    const go = (href: string, replace = false) => {
      const url = new URL(href);
      if (url.pathname !== '/') { window.location.assign(href); return; }
      if (replace) window.history.replaceState(null, '', href); else window.history.pushState(null, '', href);
      setIntent(accountIntent());
    };
    const changed = () => {
      const href = window.location.href;
      window.history.replaceState(null, '', currentUrl.current);
      requestBoardNavigation(() => go(href, true));
    };
    const clicked = (event: MouseEvent) => {
      const link = event.composedPath().find(node => node instanceof HTMLAnchorElement) as HTMLAnchorElement | undefined;
      if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === '_blank' || link.hasAttribute('download') || getActiveAccessScope()?.phase !== 'active' || new URL(link.href).origin !== location.origin) return;
      event.preventDefault(); event.stopPropagation(); const href = link.href;
      // Mouse activation does not focus links in every browser. The leave
      // dialog must restore the actual trigger when the member stays.
      link.focus({ preventScroll: true });
      requestBoardNavigation(() => go(href));
    };
    window.addEventListener('popstate', changed); document.addEventListener('click', clicked, true);
    return () => { window.removeEventListener('popstate', changed); document.removeEventListener('click', clicked, true); };
  }, []);
  const openBoards = () => requestBoardNavigation(() => { window.history.pushState(null, '', '/'); setIntent({ kind: 'home' }); });
  const ticket=new URLSearchParams(window.location.search).get('agent');
  if (ticket && /^[a-f0-9-]{36}$/.test(ticket)) return <AuthBoundary>{member => <AgentConsent key={member.accountId+ticket} member={member} ticket={ticket}/>}</AuthBoundary>;
  return <><AuthBoundary>{(member, signOut) => intent.kind === 'new' ? <NewBoardTarget key={member.accountId + session.revision} member={member} operationId={intent.operationId} /> : intent.kind === 'board' || intent.kind === 'invalid' ? <BoardTarget key={member.accountId + session.revision} member={member} target={intent.kind === 'board' ? intent.boardId : ''} onOpenBoards={openBoards} onCopied={boardId => { window.history.pushState(null, '', accountBoardUrl(boardId)); currentUrl.current = window.location.href; setRecoveryNotice('Private copy created.'); setIntent({ kind: 'board', boardId }); }} signOut={async () => { requestBoardNavigation(signOut, 'sign-out'); }} /> : <BoardLibrary key={member.accountId + session.revision} member={member} signOut={signOut} />}</AuthBoundary>
    {recoveryNotice && <p className="recovery-copy-notice" role="status">{recoveryNotice}</p>}
    {destination && <LeaveRecoveryDialog preserved={!!snapshot?.preserved} busy={leaving} onStay={() => { const origin = destination.origin; pendingDestination.current = false; setDestination(undefined); requestAnimationFrame(() => { if (origin?.isConnected) origin.focus(); }); }} onLeave={() => { void finish(destination.run, true, destination.operation); }} />}
  </>;
}
