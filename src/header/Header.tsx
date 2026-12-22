import { Button } from '@astryxdesign/core/Button';
import { BoardAgents } from '../agents/Agents';
import { LiveConnectionStatus, Participants } from './Participants';
import { PresentationControls } from './PresentationControls';
import { TimerControls } from './TimerControls';
import { VotingControls } from './VotingControls';
/**
 * The app header: local board access, save state, and shared export dialog.
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { DaliMenu } from './DaliMenu';
import { BoardTitleMenu } from './BoardTitleMenu';
import logo from '../../imgs/png/dali-app-icon-master.svg';
import { recoveryDownloadScope } from '../canvas/recovery-archive';
import { getActiveAccessScope, subscribeAccessScope } from '../canvas/runtime';
import { SaveDetails, saveDetailsCopy } from './SaveDetails';
import { createAccountBoard } from '../boards/operations';
import { accountBoardUrl } from '../boards/preferences';
import { getSaveStatus, getAccountSaveSnapshot, subscribeSaveStatus, getRecoveryDownloadState, subscribeRecoveryDownloadState } from '../canvas/save-status';
import { ExportDialog } from './ExportDialog';
import type { BoardDescriptor } from '../boards/BoardLibrary';
import type { SessionDescriptor } from '../auth/AuthBoundary';
import { ShareBoardDialog } from '../boards/ShareBoardDialog';
import { BoardActionDialog } from '../boards/BoardActionDialog';
import { requestBoardNavigation } from '../canvas/leave-policy';
import { AccountMenu } from './AccountMenu';
import './header-responsive.css';

export function Header({
  boardTitle = 'Untitled board',
  onOpenBoards,
  onRenameBoard, onOpenRestored,
  board, member, signOut, onBoardChanged,
}: {
  boardTitle?: string;
  onOpenBoards?: () => void;
  onRenameBoard?: (title: string) => Promise<void>;
  onOpenRestored?: () => void;
  board?: BoardDescriptor; member?: SessionDescriptor; signOut?: () => Promise<void>; onBoardChanged?: (board: BoardDescriptor) => void;
}) {
  const [exportOpen, setExportOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [action, setAction] = useState<'rename' | 'duplicate' | 'delete'>();
  const [saveHelpOpen, setSaveHelpOpen] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [compactHeader, setCompactHeader] = useState(() => window.matchMedia('(max-width: 1099px)').matches);
  const actionsTrigger = useRef<HTMLButtonElement>(null);
  const actionsRoot = useRef<HTMLDivElement>(null);
  const focusLastAction = useRef(false);
  const actionButtons = () => Array.from(actionsRoot.current?.querySelectorAll<HTMLButtonElement>('.shared-timer__trigger, .voting-tool__trigger, .presentation-start, .header-share') ?? []).filter(button => !button.disabled && button.getClientRects().length > 0);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 1099px)');
    const update = () => {
      setCompactHeader(media.matches);
      // Keep the roster trigger available when it moves into the compact menu.
      setActionsOpen(media.matches && !!actionsRoot.current?.querySelector('.participants-panel'));
    };
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    if (!actionsOpen || !compactHeader) return;
    if (actionsRoot.current?.querySelector('.participants-panel')) return;
    const buttons = actionButtons();
    (focusLastAction.current ? buttons.at(-1) : buttons[0])?.focus();
    focusLastAction.current = false;
  }, [actionsOpen, compactHeader]);
  useEffect(() => {
    if (!actionsOpen) return;
    const outside = (event: PointerEvent) => {
      if (!actionsRoot.current?.contains(event.target as Node) && !actionsTrigger.current?.contains(event.target as Node)) setActionsOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [actionsOpen]);
  useEffect(() => {
    const root = actionsRoot.current;
    if (!root) return;
    const observer = new MutationObserver(records => {
      for (const record of records) {
        const target = record.target as HTMLElement;
        if (record.oldValue === 'true' && target.getAttribute('aria-expanded') === 'false' && target.matches('.shared-timer__trigger, .voting-tool__trigger') && window.matchMedia('(max-width: 1099px)').matches) {
          setActionsOpen(false);
          if (target.matches('.shared-timer__trigger') && target.querySelector('.shared-timer__countdown')) target.focus();
          else actionsTrigger.current?.focus();
        }
      }
    });
    observer.observe(root, { subtree: true, attributes: true, attributeFilter: ['aria-expanded'], attributeOldValue: true });
    return () => observer.disconnect();
  }, []);
  const saveTrigger = useRef<HTMLButtonElement>(null);
  const closeSaveDetails = useCallback((restore = false) => { setSaveHelpOpen(false); if (restore) saveTrigger.current?.focus(); }, []);
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 10000); return () => clearInterval(timer); }, []);
  const saveStatus = useSyncExternalStore(subscribeSaveStatus, getSaveStatus);
  const scope = useSyncExternalStore(subscribeAccessScope, getActiveAccessScope);
  const downloadState = useSyncExternalStore(subscribeRecoveryDownloadState, getRecoveryDownloadState);
  const downloadStatus = scope && downloadState.scope === recoveryDownloadScope(scope) ? downloadState : undefined;
  const accountSave = getAccountSaveSnapshot();
  const saveCopy = saveDetailsCopy(saveStatus, accountSave, scope);
  useEffect(() => setSaveHelpOpen(false), [scope?.accountId, scope?.boardId, scope?.generation]);
  type Creation = { id: string; accountId: string; generation: number; tab: Window | null; state: 'pending' | 'error' | 'ready'; href?: string };
  const [creations, setCreations] = useState<Creation[]>([]);
  const lifetime = useRef(new AbortController());
  useEffect(() => { lifetime.current = new AbortController(); return () => lifetime.current.abort(); }, []);
  const showCreationState = (tab: Window | null, message: string) => {
    if (!tab || tab.closed) return;
    try {
      if (tab.location.href !== 'about:blank') return;
      const status = tab.document.createElement('p'); status.setAttribute('role', 'status'); status.textContent = message;
      tab.document.title = 'New board'; tab.document.body.replaceChildren(status);
    } catch { /* A user-navigated tab remains under their control. */ }
  };
  const completeCreation = async (creation: Creation) => {
    const signal = lifetime.current.signal;
    showCreationState(creation.tab, 'Creating board…');
    setCreations(values => values.map(value => value.id === creation.id ? { ...value, state: 'pending' } : value));
    try {
      const result = await createAccountBoard(creation.accountId, creation.id, signal);
      const scope = getActiveAccessScope();
      if (signal.aborted || scope?.phase !== 'active' || scope.accountId !== creation.accountId || scope.generation !== creation.generation) return;
      const href = accountBoardUrl(result.summary.id);
      if (creation.tab && !creation.tab.closed) { creation.tab.location.replace(href); setCreations(values => values.filter(value => value.id !== creation.id)); }
      else setCreations(values => values.map(value => value.id === creation.id ? { ...value, href, state: 'ready' } : value));
    } catch {
      if (!signal.aborted) {
        showCreationState(creation.tab, "We couldn't confirm this change. Return to the original board and check again before retrying.");
        setCreations(values => values.map(value => value.id === creation.id ? { ...value, state: 'error' } : value));
      }
    }
  };
  const newBoard = () => {
    const scope = getActiveAccessScope(); if (scope?.phase !== 'active' || member?.systemRole === 'viewer') return;
    // Reserve synchronously in the gesture; network completion only navigates it.
    const tab = window.open('about:blank', '_blank'); if (tab) tab.opener = null;
    const creation: Creation = { id: crypto.randomUUID(), accountId: scope.accountId, generation: scope.generation, tab, state: 'pending' };
    setCreations(values => [...values, creation]); void completeCreation(creation);
  };

  const closeExport = useCallback(() => {
    setExportOpen(false);
    requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('.dali-menu-trigger')?.focus());
  }, []);

  useEffect(() => {
    const open = () => setExportOpen(true);
    window.addEventListener('djai:open-export', open);
    return () => window.removeEventListener('djai:open-export', open);
  }, []);

  return (
    <header className="djai-header djai-header--responsive" style={{ zIndex: saveHelpOpen || actionsOpen ? 40 : undefined }}>
      <section className="canvas-document" aria-label="Board and save status">
        <a
          className="djai-brand"
          href="/"
          aria-label="Dalí"
          onClick={(event) => {
            if (!onOpenBoards) return;
            event.preventDefault();
            onOpenBoards();
          }}
        >
          <img src={logo} alt="Dalí" height={34} />
        </a>

        <DaliMenu onOpenBoards={onOpenBoards} onExport={() => setExportOpen(true)} onNewBoard={newBoard} canCreate={member?.systemRole !== 'viewer' && scope?.phase === 'active'} role={scope?.canWrite ? board?.summary.role : 'viewer'} onBoardAction={board && scope?.canWrite ? kind => { if (kind === 'rename' && onRenameBoard) document.querySelector<HTMLButtonElement>('.board-title-label')?.click(); else setAction(kind); } : undefined} />
        <div className="board-document-heading">
          {!onRenameBoard && <h1 className="board-title-readable" title={boardTitle}>{boardTitle}</h1>}
          {onOpenBoards && onRenameBoard && <BoardTitleMenu paused={!scope?.canWrite} title={boardTitle} onRename={onRenameBoard} />}

          <div className="djai-save">
            <button ref={saveTrigger} type="button" className={`djai-save__status djai-save__status--${scope?.role === 'viewer' ? 'saved' : saveStatus.state}`}
              aria-haspopup="dialog" aria-expanded={saveHelpOpen} aria-controls="save-details"
              aria-label={`${saveCopy.label}, Open save details`}
              aria-describedby={saveStatus.savedAt && scope?.role !== 'viewer' ? 'save-age' : undefined}
              title={saveStatus.savedAt && scope?.role !== 'viewer' ? `Last saved ${new Date(saveStatus.savedAt).toLocaleTimeString()}` : undefined}
              onClick={() => setSaveHelpOpen(open => !open)}>
              <span aria-hidden="true" /><span className="header-save-label">{saveCopy.label}</span>
              {saveStatus.savedAt && scope?.role !== 'viewer' && <small id="save-age" className="save-age">{formatSaveAge(saveStatus.savedAt, now)}</small>}
            </button>
            <span className="save-announcement" role={saveStatus.state === 'failed' && scope?.role !== 'viewer' ? 'alert' : 'status'}>{saveCopy.label}{downloadStatus && scope?.role !== 'viewer' && downloadStatus.phase !== 'error' && ` ${downloadStatus.label}`}</span>
            {saveHelpOpen && <SaveDetails key={`${scope?.accountId}:${scope?.boardId}:${scope?.generation}`} status={saveStatus} snapshot={accountSave} scope={scope} downloadStatus={downloadStatus} trigger={saveTrigger} onClose={closeSaveDetails} onOpenRestored={onOpenRestored} />}
            {board && <LiveConnectionStatus boardId={board.summary.id} />}
          </div>
        </div>
      </section>
      <nav className="djai-header-actions">
        {board && <button ref={actionsTrigger} className="header-actions-trigger" aria-label="More board actions" aria-haspopup="dialog" aria-expanded={actionsOpen} aria-controls="header-board-actions"
          onClick={() => setActionsOpen(open => !open)} onKeyDown={event => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              if (actionsOpen) { const buttons = actionButtons(); (event.key === 'ArrowUp' ? buttons.at(-1) : buttons[0])?.focus(); }
              else { focusLastAction.current = event.key === 'ArrowUp'; setActionsOpen(true); }
            }
          }}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg></button>}
        <div ref={actionsRoot} id="header-board-actions" className="header-board-actions" data-open={actionsOpen} role={compactHeader && actionsOpen ? 'dialog' : undefined} aria-label={compactHeader && actionsOpen ? 'Board actions' : undefined} onBlur={event => {
          if (event.relatedTarget && event.relatedTarget !== actionsTrigger.current && !event.currentTarget.contains(event.relatedTarget as Node)) setActionsOpen(false);
        }} onKeyDown={event => {
          if ((event.target as HTMLElement).closest('.shared-timer__popover, .voting-panel, .participants-panel, .participants-more[aria-expanded="true"]')) return;
          if (event.key === 'Escape' && actionsOpen) { event.preventDefault(); event.stopPropagation(); setActionsOpen(false); actionsTrigger.current?.focus(); }
          if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key) && actionsOpen) {
            const buttons = actionButtons(); const index = buttons.indexOf(event.target as HTMLButtonElement);
            if (index < 0) return;
            event.preventDefault();
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
            buttons[next]?.focus();
          }
        }}>
        {actionsOpen && <span className="header-actions-heading">Board actions</span>}
        {board && <div className="board-tools" role="group" aria-label="Board tools"><TimerControls board={board} /><VotingControls board={board} /><PresentationControls /></div>}
        {board?.summary.role === 'owner' && <Button label="Share board" variant="primary" className="header-share studio-action" onClick={event => { event.currentTarget.focus(); setSharing(true); }} />}
        {board && <Participants boardId={board.summary.id} loading={!!board.liveEnabled && scope?.phase === 'active'} />}
        </div>
        {member && (board ? <BoardAgents key={board.summary.id+member.accountId} board={board} member={member} signOut={signOut}/> : <AccountMenu member={member} signOut={signOut}/>)}

      </nav>

      {exportOpen && <ExportDialog onClose={closeExport} />}
      {sharing && board && <ShareBoardDialog board={board.summary} onClose={() => { setSharing(false); if (compactHeader) requestAnimationFrame(() => actionsTrigger.current?.focus()); }} onChanged={state => {
        if (state) onBoardChanged?.({ ...board, summary: { ...board.summary, access: state.grants.length ? 'shared' : 'private', pendingCount: state.grants.filter(grant => grant.status === 'pending').length } });
      }} />}
      {action && board && <BoardActionDialog board={board.summary} kind={action} onClose={() => setAction(undefined)} onComplete={result => {
        setAction(undefined);
        if (result.deleted) onOpenBoards?.();
        else if (action === 'duplicate') requestBoardNavigation(() => window.location.assign('/?focusBoard=' + encodeURIComponent(result.summary.id)));
        else onBoardChanged?.(result);
      }} />}
      {creations.map(creation => <div key={creation.id} role={creation.state === 'error' ? 'alert' : 'status'}>
        {creation.state === 'pending' ? 'Creating board…' : creation.state === 'error' ? <><span>We couldn't open the new board. Your current board is unchanged.</span><button onClick={() => { void completeCreation(creation); }}>Retry new board</button></>
          : <><span>Your new board is ready.</span><a href={creation.href} target="_blank" rel="noopener noreferrer">Open new board</a></>}
      </div>)}
    </header>
  );
}

export function formatSaveAge(savedAt: number, now: number) {
  const seconds = Math.max(0, Math.floor((now - savedAt) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours}h ago` : `${Math.floor(hours / 24)}d ago`;
}
