import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { getActiveAccessScope, subscribeAccessScope } from '../canvas/runtime';
import { selectedVotingCards, currentVotingCards, locateVotingCard, locallyAvailableVotingCards, clearVotingReveal, type VotingCard } from '../canvas/voting/anchors';
import { getSaveStatus, subscribeSaveStatus } from '../canvas/save-status';
import { observeVotingCanvas } from '../canvas/voting/observe';
import type { BoardDescriptor } from '../boards/BoardLibrary';
import { MenuIcon } from './MenuIcon';
import { announceBoardTool, useBoardToolSlot, useBoardToolsPortal } from './TimerControls';
import './voting.css';
import { VoteStepper } from '../canvas/voting/VoteStepper';
import { displayVotingBadges } from '../canvas/voting/VotingBadges';
import { getFollow, stopFollowing } from '../canvas/account/follow';
import { getPresentation, leavePresentation } from '../canvas/account/presentation';

import { installVoting, initialVotingView, type VotingView, type Participant } from '../canvas/account/voting';
export { installVoting } from '../canvas/account/voting';

function containTab(event: ReactKeyboardEvent<HTMLElement>) {
  if (event.key !== 'Tab') return;
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), summary, [tabindex="0"]')].filter(item => item.getClientRects().length > 0);
  const index = items.indexOf(document.activeElement as HTMLElement);
  event.preventDefault();
  items[(index + (event.shiftKey ? -1 : 1) + items.length) % items.length]?.focus();
}

function CardLabel({ label }: { label: string }) {
  return <span className="voting-label">{label}</span>;
}

function VotingPanel({ anchor, close, children, confirmation }: { anchor: RefObject<HTMLButtonElement | null>; close(): void; children: ReactNode; confirmation: boolean }) {
  const panel = useRef<HTMLDialogElement>(null), heading = useRef<HTMLHeadingElement>(null);
  const [viewport, setViewport] = useState(() => ({ width: window.visualViewport?.width ?? innerWidth, height: window.visualViewport?.height ?? innerHeight, left: window.visualViewport?.offsetLeft ?? 0, top: window.visualViewport?.offsetTop ?? 0 }));
  const narrow = viewport.width < 600;
  useEffect(() => {
    const update = () => setViewport({ width: window.visualViewport?.width ?? innerWidth, height: window.visualViewport?.height ?? innerHeight, left: window.visualViewport?.offsetLeft ?? 0, top: window.visualViewport?.offsetTop ?? 0 });
    window.addEventListener('resize', update); window.visualViewport?.addEventListener('resize', update); window.visualViewport?.addEventListener('scroll', update);
    return () => { window.removeEventListener('resize', update); window.visualViewport?.removeEventListener('resize', update); window.visualViewport?.removeEventListener('scroll', update); };
  }, []);
  useLayoutEffect(() => {
    const element = panel.current!, previous = document.activeElement;
    if (narrow) element.showModal(); else element.show();
    (previous instanceof HTMLElement && element.contains(previous) ? previous : heading.current)?.focus({ preventScroll: true });
    return () => element.close();
  }, [narrow]);
  useEffect(() => {
    const element = panel.current!;
    let lastFocused: HTMLElement | undefined;
    const remember = (event: FocusEvent) => { if (event.target instanceof HTMLElement) lastFocused = event.target; };
    const observer = new MutationObserver(() => {
      if (lastFocused && !lastFocused.isConnected && !confirmation && document.activeElement === document.body) {
        heading.current?.focus({ preventScroll: true }); lastFocused = undefined;
      }
    });
    element.addEventListener('focusin', remember); observer.observe(element, { childList: true, subtree: true });
    return () => { element.removeEventListener('focusin', remember); observer.disconnect(); };
  }, [confirmation]);
  const bounds = anchor.current?.getBoundingClientRect(), width = narrow ? viewport.width - 32 : 360;
  const left = narrow ? viewport.left + 16 : Math.max(viewport.left + 16, Math.min((bounds?.right ?? 376) - width, viewport.left + viewport.width - width - 16));
  const top = narrow ? viewport.top + 16 : Math.max(viewport.top + 16, Math.min((bounds?.bottom ?? 56) + 8, viewport.top + viewport.height - 160));
  return <dialog ref={panel} role={narrow ? 'dialog' : 'region'} aria-modal={narrow || undefined} aria-label="Voting controls" className="voting-panel"
    style={{ left, top, width, maxHeight: Math.min(600, viewport.height - (top - viewport.top) - (narrow && document.fullscreenElement ? 80 : 16)) }}
    onCancel={event => { event.preventDefault(); if (!confirmation) close(); }}
    onKeyDown={event => { event.stopPropagation(); if (narrow) containTab(event); if (event.key === 'Escape' && !confirmation && !event.nativeEvent.isComposing) { event.preventDefault(); close(); } }}
    onKeyUp={event => event.stopPropagation()} onPointerDown={event => event.stopPropagation()}>
    <header className="voting-panel__heading"><h2 ref={heading} tabIndex={-1}>Voting</h2><button aria-label="Close voting controls" onClick={close}><MenuIcon name="close" /></button></header>
    <div className="voting-panel__body">{children}</div>
  </dialog>;
}

function VotingConfirmation({ action, busy, dismiss, confirm, opener }: { action: 'end' | 'cancel'; busy: boolean; dismiss(): void; confirm(): void; opener: HTMLButtonElement }) {
  const dialog = useRef<HTMLDialogElement>(null), keep = useRef<HTMLButtonElement>(null);
  useEffect(() => { const element = dialog.current!; element.showModal(); keep.current?.focus(); return () => { element.close(); if (opener.isConnected) opener.focus(); }; }, [opener]);
  const title = action === 'end' ? 'End voting and reveal results?' : 'Cancel this voting session?';
  return createPortal(<dialog ref={dialog} className="board-action-dialog voting-confirmation" aria-label={title} aria-busy={busy}
    onKeyDown={event => { event.stopPropagation(); containTab(event); }} onKeyUp={event => event.stopPropagation()}
    onCancel={event => { event.preventDefault(); dismiss(); }} onPointerDown={event => {
      event.stopPropagation(); const b = event.currentTarget.getBoundingClientRect();
      if (event.target === event.currentTarget && (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom)) dismiss();
    }}>
    <h2>{title}</h2><p>{action === 'end' ? 'Voting will close for everyone. Aggregate totals will be visible to everyone with board access. Votes cannot be changed afterward.' : 'All ballots in this session will be discarded. Results will not be revealed.'}</p>
    {busy && <p role="status">{action === 'end' ? 'Ending voting…' : 'Canceling voting…'}</p>}
    <button ref={keep} onClick={dismiss}>Keep voting</button>
    <button className={action === 'cancel' ? 'access-destructive' : 'djai-primary'} disabled={busy} onClick={confirm}>{action === 'end' ? 'End and show results' : 'Cancel voting'}</button>
  </dialog>, document.fullscreenElement ?? document.body);
}

export function VotingControls({ board }: { board: BoardDescriptor }) {
  const scope = useSyncExternalStore(subscribeAccessScope,getActiveAccessScope);
  const controller = useRef<ReturnType<typeof installVoting>>(undefined);
  const [view,setView] = useState<VotingView>(initialVotingView);
  const [open,setOpen] = useState(false), [cards,setCards] = useState<(VotingCard & { unavailable?: boolean })[]>([]);
  const fullscreenRoot = useBoardToolsPortal();
  useBoardToolSlot('voting', board.summary.id, scope?.generation, () => { setOpen(false); setConfirmation(undefined); });
  useEffect(() => { if (open && scope?.phase === 'active') announceBoardTool('voting', scope); }, [open, scope?.generation]);
  const initialized = useRef(false);
  const [draft,setDraft] = useState(false);
  const [confirmation,setConfirmation] = useState<{ action: 'end' | 'cancel'; sessionId: string; opener: HTMLButtonElement }>();
  const [excluded,setExcluded] = useState(0), [selectedCount,setSelectedCount] = useState(0);
  const [locateMessage,setLocateMessage] = useState('');
  const [pendingLocate, setPendingLocate] = useState<string>();
  const [dismissedInvitation, setDismissedInvitation] = useState<string>();
  const [localCards,setLocalCards] = useState<ReadonlySet<string>>(new Set());
  const [invites,setInvites] = useState<Record<string,string>>({});
  const [filter,setFilter] = useState(''), [knownPeople,setKnownPeople] = useState<Participant[]>([]);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (draft || !scope || scope.phase !== 'active') return;
    return displayVotingBadges({ scope, view, voteMode: !confirmation && !!view.snapshot?.invitation?.joined && view.snapshot?.session?.state === 'active', add: id => { void controller.current?.add(id); }, remove: id => { void controller.current?.remove(id); }, focus: id => {
      setOpen(true);
      requestAnimationFrame(() => {
        const active = getActiveAccessScope();
        if (active?.generation !== scope.generation || active.phase !== 'active') return;
        const row = document.querySelector<HTMLElement>(`[data-voting-row="${CSS.escape(id)}"]`);
        row?.scrollIntoView({ block: 'nearest', behavior: 'instant' }); row?.focus({ preventScroll: true });
      });
    } });
  }, [open, draft, scope, view, confirmation]);
  useEffect(() => {
    setDraft(false); setDismissedInvitation(undefined); setConfirmation(undefined); initialized.current = false; setExcluded(0); setLocateMessage(''); setFilter(''); setKnownPeople([]);
    setOpen(false); setInvites({}); setCards([]); setView(initialVotingView);
    if (!scope || scope.phase !== 'active' || scope.boardId !== board.summary.id) return;
    const matches = () => { const active = getActiveAccessScope(); return active?.phase === 'active' && active.generation === scope.generation && active.accountId === scope.accountId && active.boardId === scope.boardId; };
    const installed = installVoting({ boardId: board.summary.id, docId: board.contentDocId, epoch: board.recoveryEpoch, accountId: scope.accountId, isCurrent: matches, canWrite: () => matches() && getActiveAccessScope()?.canWrite === true, canUseCard: id => { const gfx = canvas(); return !!gfx && locallyAvailableVotingCards(gfx).has(id); } });
    controller.current = installed;
    const unsubscribe = installed.subscribe(() => setView(installed.get()));
    return () => { unsubscribe(); installed.dispose(); controller.current = undefined; };
  }, [scope?.generation,scope?.phase,scope?.canWrite,scope?.accountId,board.summary.id,board.contentDocId,board.recoveryEpoch]);
  useEffect(() => {
    if (!view.participants) return;
    setKnownPeople(prior => [...view.participants!, ...prior.filter(p => p.accountId in invites && !view.participants!.some(current => current.accountId === p.accountId))]);
  }, [view.participants,invites]);
  useEffect(() => {
    if (!open || confirmation) return;
    const escape = (event: KeyboardEvent) => { if (event.target instanceof Element && event.target.closest('dialog')) return; if (event.key === 'Escape') { event.stopPropagation(); setOpen(false); trigger.current?.focus(); } };
    document.addEventListener('keydown',escape,true); return () => document.removeEventListener('keydown',escape,true);
  }, [open,confirmation]);
  useEffect(() => {
    if (view.snapshot?.session?.state === 'active') setDraft(false);
    if (confirmation && (!scope?.canWrite || view.snapshot?.session?.id !== confirmation.sessionId || view.snapshot.session.state !== 'active')) setConfirmation(undefined);
  }, [view.snapshot?.session?.id,view.snapshot?.session?.state,scope?.canWrite,confirmation]);
  const canvas = () => document.querySelector<HTMLElement & { gfx: GfxController }>('affine-edgeless-root')?.gfx;
  useEffect(() => {
    if (!open) setPendingLocate(undefined);
    const gfx = canvas();
    return () => { if (gfx) clearVotingReveal(gfx); };
  }, [open, scope?.generation]);
  const locate = (id: string) => {
    if (getFollow()?.targetConnectionId || getPresentation()?.state === 'joined') {
      setPendingLocate(id); setLocateMessage('Stop following to locate this card.'); return;
    }
    setPendingLocate(undefined);
    const gfx = canvas();
    setLocateMessage(gfx && locateVotingCard(gfx, id) ? '' : 'This card cannot be located yet. Check again after the canvas updates.');
  };
  useEffect(() => {
    if (!open && !view.snapshot?.session) return;
    const update = (gfx: GfxController | undefined) => {
      if (!gfx) { setSelectedCount(0); setLocalCards(new Set()); return; }
      setSelectedCount(selectedVotingCards(gfx).cards.length);
      setCards(prior => currentVotingCards(gfx,prior));
      setLocalCards(locallyAvailableVotingCards(gfx));
    };
    const changed = () => { if (controller.current?.get().snapshot?.session) void controller.current.read(); };
    const dispose = observeVotingCanvas({ current: canvas, update, documentChanged: changed, frame: callback => requestAnimationFrame(callback), cancelFrame: id => cancelAnimationFrame(id), observeMount: notify => {
      const root = document.querySelector('[data-presentation-root]');
      const observer = new MutationObserver(records => {
        if (records.some(record => [...record.addedNodes, ...record.removedNodes].some(node => node instanceof Element && (node.matches('editor-host, affine-edgeless-root') || node.querySelector('editor-host, affine-edgeless-root'))))) notify();
      });
      if (root) observer.observe(root, { childList: true, subtree: true });
      return () => observer.disconnect();
    } });
    const saved = subscribeSaveStatus(() => { if (getSaveStatus().state === 'saved' && controller.current?.get().snapshot?.session) void controller.current.read(); });
    return () => { dispose(); saved(); };
  }, [open,scope?.generation,!!view.snapshot?.session]);
  if (!scope || scope.phase !== 'active' || scope.boardId !== board.summary.id) return null;
  const show = () => {
    if (!initialized.current) {
      const gfx = canvas(), selected = gfx ? selectedVotingCards(gfx) : { cards: [], excluded: 0 };
      setCards(selected.cards); setExcluded(selected.excluded); initialized.current = true;
    }
    setOpen(value => !value); void controller.current?.read();
  };
  const participants = Object.entries(invites).map(([accountId,value]) => ({ accountId, allowance: Number(value) }));
  const invalidAllowance = (accountId: string) => invites[accountId]!.trim() === '' || !Number.isSafeInteger(Number(invites[accountId])) || Number(invites[accountId]) < 1 || Number(invites[accountId]) > 99;
  const unavailablePerson = (person: Participant) => !person.name.trim() || !view.participants?.some(current => current.accountId === person.accountId && current.name.trim());
  const valid = cards.length > 0 && !cards.some(card => card.unavailable || view.invalidCardIds?.includes(card.id)) && participants.length > 0 && participants.every(p => !invalidAllowance(p.accountId) && !view.invalidParticipantIds?.includes(p.accountId) && view.participants?.some(person => person.accountId === p.accountId && person.name.trim()));
  const visiblePeople = knownPeople.filter(person => (person.name || 'Participant unavailable').toLocaleLowerCase().includes(filter.toLocaleLowerCase()));
  const close = () => { setOpen(false); (trigger.current?.isConnected ? trigger.current : document.querySelector<HTMLElement>('editor-host'))?.focus({ preventScroll: true }); };
  const tooltip = !view.snapshot ? view.loading ? 'Loading voting…' : 'Voting unavailable' : view.snapshot.session?.state === 'ended' ? 'Voting results' : view.snapshot.invitation && !view.snapshot.invitation.joined ? 'Voting invitation' : 'Voting';
  const content = <div className="voting-tool" onPointerDown={event => event.stopPropagation()}>
    <button ref={trigger} className="voting-tool__trigger" aria-label="Voting" title={tooltip} aria-expanded={open} onClick={show}>
      <MenuIcon name="ballot" /><span className="voting-tool__tooltip" role="tooltip">{tooltip}</span>
    </button>
    {!open && view.message && view.snapshot?.session?.state !== 'active' && <span role="status" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>{view.message}</span>}
    {createPortal(<>{!open && view.snapshot?.session?.state === 'active' && view.snapshot.invitation && !view.snapshot.invitation.joined && scope.canWrite && dismissedInvitation !== view.snapshot.session.id && <aside className="voting-invitation" aria-label="Voting invitation" aria-live="polite">
      <MenuIcon name="ballot" /><div><strong>Voting is open</strong><span>{view.snapshot.invitation.allowance} votes available</span></div>
      <button className="djai-primary" disabled={!view.connected || view.busy || view.uncertain} onClick={() => { void controller.current?.join(); }}>Join voting</button>
      <button aria-label="Dismiss voting invitation" onClick={() => setDismissedInvitation(view.snapshot!.session!.id)}><MenuIcon name="close" /></button>
    </aside>}
    {view.snapshot?.session?.state === 'active' && view.snapshot.invitation?.joined && scope.canWrite && <div className="voting-status" aria-label="Canvas voting">
      <MenuIcon name="ballot" />
      <span role="status">{view.uncertain ? 'Check vote status' : view.busy ? (open ? 'Saving…' : 'Saving vote…') : `${view.snapshot.invitation.remaining} ${view.snapshot.invitation.remaining === 1 ? 'vote' : 'votes'} left`}</span>
      {!open && view.uncertain && <button disabled={view.busy} onClick={() => void controller.current?.check()}>Check status</button>}
      {!open && view.message && <span role="status">{view.message}</span>}
    </div>}</>, fullscreenRoot ?? document.body)}
    {open && <VotingPanel anchor={trigger} close={close} confirmation={!!confirmation}>
      {pendingLocate && <button onClick={() => { const id = pendingLocate; if (getPresentation()?.state === 'joined') leavePresentation(); stopFollowing(); locate(id); }}>Stop following</button>}
      {view.message && <p role="status" className={view.message === 'Voting ended. Results are available.' ? 'voting-result-notice' : undefined}>{view.message === 'Voting ended. Results are available.' && <MenuIcon name="check" />}{view.message}</p>}
      {view.uncertain && <button disabled={view.busy} onClick={() => void controller.current?.check()}>Check status</button>}
      {view.checking && <p role="status">Checking vote…</p>}
      {!view.connected && !view.loading && !view.busy && !view.uncertain && <button onClick={() => void controller.current?.read()}>Retry loading</button>}
      {!view.snapshot ? view.loading ? <p>Loading voting…</p> : !view.message && <p>Voting is unavailable. Retry loading to check the current session.</p> : view.snapshot.session && !draft ? <>
        {view.snapshot.session.state !== 'active' ? <>
          <h3>{view.snapshot.session.state === 'canceled' ? 'Voting canceled' : 'Voting results'}</h3>
          {view.snapshot.session.state === 'ended' && <>
            {view.snapshot.session.results?.length === 0 ? <p>No cards remain in these results.{scope.canWrite ? ' Start a new voting session to choose cards.' : ''}</p> : <>
              {view.snapshot.session.results?.every(row => row.total === 0) && <p>No votes were cast.</p>}
              <ol className="voting-results">{view.snapshot.session.results?.map(row => <li className="voting-result" key={row.id} data-voting-row={row.id} tabIndex={-1} aria-label={`Rank ${row.rank}, ${row.label}, ${row.total} ${row.total === 1 ? 'vote' : 'votes'}`} style={{ overflowWrap: 'anywhere' }}>
                <div className="voting-result__content"><CardLabel label={row.label} /><p className="voting-result__meta">Rank {row.rank}<span aria-hidden="true"> · </span><strong>{row.total} {row.total === 1 ? 'vote' : 'votes'}</strong></p></div>
                {row.available ? <button disabled={!localCards.has(row.id)} title={`Locate card: ${row.label}`} aria-label={`Locate card: ${row.label}`} onClick={() => locate(row.id)}><MenuIcon name="fit" /></button> : <p className="voting-result__deleted">This card was deleted. Its final vote total is retained.</p>}
              </li>)}</ol>
            </>}
          </>}
          {scope.canWrite && <button className="voting-new-session" disabled={view.busy || view.uncertain || !view.connected} onClick={() => {
            const gfx = canvas(), selected = gfx ? selectedVotingCards(gfx) : { cards: [], excluded: 0 };
            setCards(selected.cards); setExcluded(selected.excluded); setInvites({}); setFilter(''); setKnownPeople(view.participants ?? []); setLocateMessage(''); setDraft(true); void controller.current?.read();
          }}><MenuIcon name="refresh" />New voting session</button>}
        </> : view.snapshot.invitation && scope.canWrite ? view.snapshot.invitation.joined ? <>
          <p aria-live="polite">{view.snapshot.invitation.remaining} of {view.snapshot.invitation.allowance} {view.snapshot.invitation.allowance === 1 ? 'vote' : 'votes'} remaining</p>
          <p className="voting-hint">Your votes stay private until voting ends.</p>
          <p className="voting-hint">Click to vote. Drag to move. Double-click to edit.</p>
        </> : <><h3>Voting is open</h3><p>Join to use your {view.snapshot.invitation.allowance} {view.snapshot.invitation.allowance === 1 ? 'vote' : 'votes'}. You can change your votes until voting ends.</p>
          <p>{view.snapshot.session.cards.filter(card => card.available === 1).length} eligible {view.snapshot.session.cards.filter(card => card.available === 1).length === 1 ? 'card' : 'cards'}</p>
          <p className="voting-hint">Your votes stay private until voting ends.</p>
          <button disabled={!view.connected || view.busy || view.uncertain} onClick={() => { void controller.current?.join(); }}>Join voting</button>
        </> : <><h3>You are observing this vote</h3><p>{scope.canWrite ? 'Invitations are fixed for this session. You can see the results when voting ends.' : 'You can view the selected cards and final results. Voting requires an invited Owner or Editor.'}</p></>}
        {view.busy && !view.checking && <p role="status">Saving vote…</p>}
        {view.snapshot.session.state === 'active' && view.snapshot.session.cards.every(card => !card.available) && <p>All eligible cards were deleted. An Owner or Editor can end or cancel voting.</p>}
        <ul>{view.snapshot.session.cards.map(card => {
          const own = view.snapshot!.invitation, count = own?.counts.find(c => c.cardId === card.id)?.count ?? 0;
          const checking = card.available === 1 && !localCards.has(card.id);
          return <li className="voting-card-row" key={card.id} data-voting-row={card.id} tabIndex={-1} style={{ overflowWrap: 'anywhere' }}>
            <CardLabel label={card.label} />
            {checking && <p role="status">Checking card availability…</p>}
            {!card.available && <p>Deleted card</p>}
            {card.available === 1 && card.generation > 1 && <p>This card is eligible again. Previous votes were removed; cast your votes again if you choose.</p>}
            {card.available === 1 && <button disabled={checking} title={`Locate card: ${card.label}`} aria-label={`Locate card: ${card.label}`} onClick={() => locate(card.id)}><MenuIcon name="fit" /></button>}
            {own?.joined && scope.canWrite && card.available === 1 && <VoteStepper count={count}
              addLabel={`Add vote: ${card.label}, Your votes: ${count}`} removeLabel={`Remove vote: ${card.label}, Your votes: ${count}`}
              pending={view.busy} addDisabled={!view.connected || view.busy || view.uncertain || checking || own.remaining === 0}
              removeDisabled={!view.connected || view.busy || view.uncertain || checking || count === 0}
              onAdd={() => void controller.current?.add(card.id)} onRemove={() => void controller.current?.remove(card.id)} />}

          </li>;
        })}</ul>
        {view.snapshot.session.state === 'active' && scope.canWrite && <details className="voting-management"><summary><MenuIcon name="Settings" /><span>Manage voting</span><svg className="voting-management__chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg></summary>
          <div className="voting-management__actions">
          <button className="voting-management__end" disabled={!view.connected || view.busy || view.uncertain} onClick={event => setConfirmation({ action: 'end', sessionId: view.snapshot!.session!.id, opener: event.currentTarget })}><MenuIcon name="check" />End voting</button>
          <button className="voting-management__cancel" disabled={!view.connected || view.busy || view.uncertain} onClick={event => setConfirmation({ action: 'cancel', sessionId: view.snapshot!.session!.id, opener: event.currentTarget })}><MenuIcon name="close" />Cancel voting</button>
          </div>
        </details>}
        {locateMessage && <p role="status">{locateMessage}</p>}
      </> : !scope.canWrite ? <p>An Owner or Editor can start a voting session.</p> : <>
        {draft && <button onClick={() => setDraft(false)}>{view.snapshot.session?.state === 'ended' ? 'Back to results' : 'Back to canceled session'}</button>}
        <h3>Cards</h3>
        {cards.length ? <><p>{cards.length} {cards.length === 1 ? 'card' : 'cards'} selected</p><ul>{cards.map(card => <li className="voting-card-row" key={card.id} style={{ overflowWrap: 'anywhere' }}>
          <span>{card.kind}</span><CardLabel label={card.label} />
          {(card.unavailable || view.invalidCardIds?.includes(card.id)) && <p>Card unavailable. Remove this card before starting.</p>}
          <button title={`Locate card: ${card.label}`} aria-label={`Locate card: ${card.label}`} onClick={() => locate(card.id)}><MenuIcon name="fit" /></button>
          <button disabled={view.busy || view.uncertain} title="Remove card from session" aria-label={`Remove card from session: ${card.label}`} onClick={() => { setCards(prior => prior.filter(item => item.id !== card.id)); controller.current?.reviewRemoved('card',card.id); }}><MenuIcon name="close" /></button>
        </li>)}</ul></> : <><h3>Select cards to vote on</h3><p>Select sticky notes, shapes with text, or mind-map topics on the canvas, then add them here.</p></>}
        {excluded > 0 && <p>{excluded} unsupported {excluded === 1 ? 'object was' : 'objects were'} excluded. Choose sticky notes, shapes with text, or mind-map topics.</p>}
        {locateMessage && <p role="status">{locateMessage}</p>}
        <button disabled={!selectedCount || view.busy || view.uncertain} onClick={() => { const gfx = canvas(); if (!gfx) return; const selected = selectedVotingCards(gfx); setExcluded(selected.excluded); setCards(prior => [...prior,...selected.cards.filter(card => !prior.some(existing => existing.id === card.id))]); }}>Add selected cards</button>
        <button onClick={() => { setOpen(false); document.querySelector<HTMLElement>('editor-host')?.focus(); }}>Select cards on canvas</button>
        <h3>Participants</h3>
        {!view.participants && <p>Loading participants…</p>}
        {view.participants?.length === 0 && <p>No eligible participants are available. Check board access before starting.</p>}
        {knownPeople.length > 8 && <label>Filter participants<input type="search" value={filter} onChange={event => setFilter(event.target.value)} /></label>}
        {knownPeople.length > 0 && visiblePeople.length === 0 && <p>No participants match this name. Clear the filter to see everyone.</p>}
        <p>Invited: {participants.length}</p>
        {participants.length === 0 && <p>Choose at least one participant to invite.</p>}
        {visiblePeople.map(person => { const name = person.name.trim() || 'Participant unavailable', checked = person.accountId in invites, invalid = checked && invalidAllowance(person.accountId), stale = unavailablePerson(person) || view.invalidParticipantIds?.includes(person.accountId); return <div className="voting-person-row" key={person.accountId}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 44 }}><input type="checkbox" checked={checked} disabled={view.busy || view.uncertain || (!checked && stale)} aria-label={`Invite ${name}`} onChange={event => { if (!event.target.checked) controller.current?.reviewRemoved('participant',person.accountId); setInvites(prior => { const next = { ...prior }; if (event.target.checked) next[person.accountId] = '5'; else delete next[person.accountId]; return next; }); }} />{name}</label>
          {stale && checked && <p>Participant unavailable. Remove this invitation before starting.</p>}
          {checked && <label className="voting-panel__allowance"><span aria-hidden="true">Votes</span><input aria-label={`Votes for ${name}`} type="number" min="1" max="99" step="1" value={invites[person.accountId]} aria-invalid={invalid} aria-describedby={invalid ? `voting-allowance-${person.accountId}` : undefined} disabled={view.busy || view.uncertain} onChange={event => setInvites(prior => ({ ...prior, [person.accountId]: event.target.value }))} /></label>}
          {invalid && <p id={`voting-allowance-${person.accountId}`}>Enter a whole number from 1 to 99.</p>}
        </div>; })}
        {participants.some(p => invalidAllowance(p.accountId)) && <button onClick={() => { setFilter(''); requestAnimationFrame(() => document.querySelector<HTMLInputElement>('[aria-label="Voting controls"] input[aria-invalid="true"]')?.focus()); }}>Review allowances</button>}
        <p>Each participant sees only their own votes. Everyone sees totals after voting ends.</p>
        <footer><button className="djai-primary" disabled={!valid || !view.connected || view.busy || view.uncertain} onClick={() => void controller.current?.start(cards.map(card => card.id),participants)}>{view.busy ? 'Starting voting…' : 'Start voting'}</button></footer>
      </>}
    </VotingPanel>}
    {confirmation && scope.canWrite && <VotingConfirmation action={confirmation.action} opener={confirmation.opener} busy={view.busy || view.uncertain || !view.connected} dismiss={() => setConfirmation(undefined)} confirm={() => {
      const installed = controller.current, intended = confirmation;
      if (!installed || installed.get().busy || installed.get().uncertain || !installed.get().connected) return;
      void installed[intended.action]().then(() => {
        if (controller.current !== installed) return;
        setConfirmation(undefined);
        if (intended.action === 'end' && installed.get().snapshot?.session?.id === intended.sessionId && installed.get().snapshot?.session?.state === 'ended') { setDraft(false); setOpen(true); }
      });
    }} />}
  </div>;
  return fullscreenRoot ? createPortal(content, fullscreenRoot) : content;
}
