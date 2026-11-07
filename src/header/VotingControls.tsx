import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { getActiveAccessScope, subscribeAccessScope } from '../canvas/runtime';
import { selectedVotingCards, currentVotingCards, locateVotingCard, locallyAvailableVotingCards, type VotingCard } from '../canvas/voting/anchors';
import { getSaveStatus, subscribeSaveStatus } from '../canvas/save-status';
import type { BoardDescriptor } from '../boards/BoardLibrary';
import './timer.css';

import { installVoting, initialVotingView, type VotingView, type Participant } from '../canvas/account/voting';
export { installVoting } from '../canvas/account/voting';

function VotingConfirmation({ action, busy, dismiss, confirm }: { action: 'end' | 'cancel'; busy: boolean; dismiss(): void; confirm(): void }) {
  const dialog = useRef<HTMLDialogElement>(null), keep = useRef<HTMLButtonElement>(null);
  useEffect(() => { const element = dialog.current!, previous = document.activeElement; element.showModal(); keep.current?.focus(); return () => { element.close(); if (previous instanceof HTMLElement && previous.isConnected) previous.focus(); }; }, []);
  const title = action === 'end' ? 'End voting and reveal results?' : 'Cancel this voting session?';
  return createPortal(<dialog ref={dialog} className="board-action-dialog" aria-label={title} aria-busy={busy}
    onKeyDown={event => event.stopPropagation()} onKeyUp={event => event.stopPropagation()}
    onCancel={event => { event.preventDefault(); dismiss(); }} onPointerDown={event => {
      event.stopPropagation(); const b = event.currentTarget.getBoundingClientRect();
      if (event.target === event.currentTarget && (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom)) dismiss();
    }}>
    <h2>{title}</h2><p>{action === 'end' ? 'Voting will close. Everyone with board access will see the final totals. Individual votes will be removed.' : 'All votes in this session will be discarded. No results will be shown.'}</p>
    {busy && <p role="status">{action === 'end' ? 'Ending voting…' : 'Canceling voting…'}</p>}
    <button ref={keep} onClick={dismiss}>Keep voting</button>
    <button className={action === 'cancel' ? 'access-destructive' : 'djai-primary'} disabled={busy} onClick={confirm}>{action === 'end' ? 'End and show results' : 'Cancel voting'}</button>
  </dialog>, document.fullscreenElement ?? document.body);
}

export function VotingControls({ board }: { board: BoardDescriptor }) {
  const scope = useSyncExternalStore(subscribeAccessScope,getActiveAccessScope);
  const controller = useRef<ReturnType<typeof installVoting>>();
  const [view,setView] = useState<VotingView>(initialVotingView);
  const [open,setOpen] = useState(false), [cards,setCards] = useState<(VotingCard & { unavailable?: boolean })[]>([]);
  const initialized = useRef(false);
  const [draft,setDraft] = useState(false);
  const [confirmation,setConfirmation] = useState<{ action: 'end' | 'cancel'; sessionId: string }>();
  const [excluded,setExcluded] = useState(0), [selectedCount,setSelectedCount] = useState(0);
  const [locateMessage,setLocateMessage] = useState('');
  const [localCards,setLocalCards] = useState<ReadonlySet<string>>(new Set());
  const [invites,setInvites] = useState<Record<string,string>>({});
  const [filter,setFilter] = useState(''), [knownPeople,setKnownPeople] = useState<Participant[]>([]);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setDraft(false); setConfirmation(undefined); initialized.current = false; setExcluded(0); setLocateMessage(''); setFilter(''); setKnownPeople([]);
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
    if (!open) return;
    const gfx = canvas();
    if (!gfx) return;
    const update = () => {
      setSelectedCount(selectedVotingCards(gfx).cards.length);
      setCards(prior => currentVotingCards(gfx,prior));
      setLocalCards(locallyAvailableVotingCards(gfx));
    };
    const changed = () => { update(); if (controller.current?.get().snapshot?.session) void controller.current.read(); };
    update();
    const selection = gfx.selection.slots.updated.subscribe(update);
    gfx.doc.spaceDoc.on('update',changed);
    const saved = subscribeSaveStatus(() => { if (getSaveStatus().state === 'saved' && controller.current?.get().snapshot?.session) void controller.current.read(); });
    return () => { selection.unsubscribe(); saved(); gfx.doc.spaceDoc.off('update',changed); };
  }, [open,scope?.generation]);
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
  const bounds = trigger.current?.getBoundingClientRect();
  return <div className="shared-timer" onPointerDown={event => event.stopPropagation()}>
    <button ref={trigger} className="shared-timer__trigger" aria-label="Voting" title="Voting" aria-expanded={open} onClick={show}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m8 7 3 3 5-5M7 13H4v7h16v-7h-3M8 2h10v12H8z" /></svg>
    </button>
    {!open && view.message && view.snapshot?.session?.state !== 'active' && <span role="status" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>{view.message}</span>}
    {open && <section aria-label="Voting controls" className="shared-timer__popover" style={{ width: 'min(360px, calc(100vw - 32px))', left: Math.max(16,Math.min((bounds?.right ?? 376)-360,window.innerWidth-376)), top: (bounds?.bottom ?? 56)+8, maxHeight: 'calc(100dvh - 96px)' }}>
      <div className="shared-timer__heading"><strong>Voting</strong><button aria-label="Close voting controls" onClick={() => { setOpen(false); trigger.current?.focus(); }}>×</button></div>
      {view.message && <p role="status">{view.message}</p>}
      {view.uncertain && <button disabled={view.busy} onClick={() => void controller.current?.check()}>Check status</button>}
      {view.checking && <p role="status">Checking vote…</p>}
      {!view.connected && !view.busy && !view.uncertain && <button onClick={() => void controller.current?.read()}>Retry loading</button>}
      {!view.snapshot ? <p>Loading voting…</p> : view.snapshot.session && !draft ? <>
        {view.snapshot.session.state !== 'active' ? <>
          <h3>{view.snapshot.session.state === 'canceled' ? 'Voting canceled' : 'Voting results'}</h3>
          {view.snapshot.session.state === 'ended' && <>
            {view.snapshot.session.results?.length === 0 ? <p>No cards remain in these results.{scope.canWrite ? ' Start a new voting session to choose cards.' : ''}</p> : <>
              {view.snapshot.session.results?.every(row => row.total === 0) && <p>No votes were cast.</p>}
              <ol>{view.snapshot.session.results?.map(row => <li key={row.id} aria-label={`Rank ${row.rank}, ${row.label}, ${row.total} ${row.total === 1 ? 'vote' : 'votes'}`} style={{ overflowWrap: 'anywhere' }}>
                <p>Rank {row.rank} · {row.total} {row.total === 1 ? 'vote' : 'votes'}</p><details><summary>{row.label}</summary><p>{row.label}</p></details>
                {row.available ? <button disabled={!localCards.has(row.id)} aria-label={`Locate card: ${row.label}`} onClick={() => { const gfx = canvas(); setLocateMessage(gfx && locateVotingCard(gfx,row.id) ? '' : 'This card cannot be located yet. Check again after the canvas updates.'); }}>Locate card</button> : <p>This card was deleted. Its final vote total is retained.</p>}
              </li>)}</ol>
            </>}
          </>}
          {scope.canWrite && <button disabled={view.busy || view.uncertain || !view.connected} onClick={() => {
            const gfx = canvas(), selected = gfx ? selectedVotingCards(gfx) : { cards: [], excluded: 0 };
            setCards(selected.cards); setExcluded(selected.excluded); setInvites({}); setFilter(''); setKnownPeople(view.participants ?? []); setLocateMessage(''); setDraft(true); void controller.current?.read();
          }}>New voting session</button>}
        </> : view.snapshot.invitation && scope.canWrite ? view.snapshot.invitation.joined ? <>
          <p aria-live="polite">{view.snapshot.invitation.remaining} of {view.snapshot.invitation.allowance} votes remaining</p>
          <p>Only you can see your votes until voting ends.</p>
          <p>{view.snapshot.invitation.remaining ? 'You can leave votes unused.' : 'All your votes are placed. Remove a vote to move it to another card.'}</p>
        </> : <><h3>Voting is open</h3><p>Join to use your {view.snapshot.invitation.allowance} votes. You can change your votes until voting ends.</p>
          <button disabled={!view.connected || view.busy || view.uncertain} onClick={() => void controller.current?.join()}>Join voting</button>
        </> : <><h3>You are observing this vote</h3><p>{scope.canWrite ? 'Invitations are fixed for this session. You can see the results when voting ends.' : 'You can view the selected cards and final results. Voting requires an invited Owner or Editor.'}</p></>}
        {view.busy && !view.checking && <p role="status">Saving vote…</p>}
        {view.snapshot.session.state === 'active' && view.snapshot.session.cards.every(card => !card.available) && <p>All eligible cards were deleted. An Owner or Editor can end or cancel voting.</p>}
        <ul>{view.snapshot.session.cards.map(card => {
          const own = view.snapshot!.invitation, count = own?.counts.find(c => c.cardId === card.id)?.count ?? 0;
          const checking = card.available === 1 && !localCards.has(card.id);
          return <li key={card.id} style={{ overflowWrap: 'anywhere' }}>
            <details><summary>{card.label}</summary><p>{card.label}</p></details>
            {checking && <p role="status">Checking card availability…</p>}
            {!card.available && <p>Deleted card</p>}
            {card.available === 1 && card.generation > 1 && <p>This card is eligible again. Previous votes were removed; cast your votes again if you choose.</p>}
            {card.available === 1 && <button disabled={checking} aria-label={`Locate card: ${card.label}`} onClick={() => { const gfx = canvas(); setLocateMessage(gfx && locateVotingCard(gfx,card.id) ? '' : 'This card cannot be located yet. Check again after the canvas updates.'); }}>Locate card</button>}
            {own?.joined && scope.canWrite && card.available === 1 && <><p>Your votes: {count}</p>
              <button style={{ minHeight: 44 }} aria-label={`Remove vote: ${card.label}`} disabled={!view.connected || view.busy || view.uncertain || checking || count === 0} onClick={() => void controller.current?.remove(card.id)}>Remove vote</button>
              <button style={{ minHeight: 44 }} aria-label={`Add vote: ${card.label}`} disabled={!view.connected || view.busy || view.uncertain || checking || own.remaining === 0} onClick={() => void controller.current?.add(card.id)}>Add vote</button>
            </>}
          </li>;
        })}</ul>
        {view.snapshot.session.state === 'active' && scope.canWrite && <details><summary>Manage voting</summary>
          <button disabled={!view.connected || view.busy || view.uncertain} onClick={() => setConfirmation({ action: 'end', sessionId: view.snapshot!.session!.id })}>End voting</button>
          <button disabled={!view.connected || view.busy || view.uncertain} onClick={() => setConfirmation({ action: 'cancel', sessionId: view.snapshot!.session!.id })}>Cancel voting</button>
        </details>}
        {locateMessage && <p role="status">{locateMessage}</p>}
      </> : !scope.canWrite ? <p>An Owner or Editor can start a voting session.</p> : <>
        {draft && <button onClick={() => setDraft(false)}>{view.snapshot.session?.state === 'ended' ? 'Back to results' : 'Back to canceled session'}</button>}
        <h3>Cards</h3>
        {cards.length ? <><p>{cards.length} {cards.length === 1 ? 'card' : 'cards'} selected</p><ul>{cards.map(card => <li key={card.id} style={{ overflowWrap: 'anywhere' }}>
          <span>{card.kind}</span><details><summary style={{ overflowWrap: 'anywhere', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }} aria-label={card.label}>{card.label}</summary><p>{card.label}</p></details>
          {(card.unavailable || view.invalidCardIds?.includes(card.id)) && <p>Card unavailable. Remove this card before starting.</p>}
          <button aria-label={`Locate card: ${card.label}`} onClick={() => { const gfx = canvas(); setLocateMessage(gfx && locateVotingCard(gfx,card.id) ? '' : 'This card cannot be located yet. Check again after the canvas updates.'); }}>Locate card</button>
          <button disabled={view.busy || view.uncertain} aria-label={`Remove card from session: ${card.label}`} onClick={() => { setCards(prior => prior.filter(item => item.id !== card.id)); controller.current?.reviewRemoved('card',card.id); }}>Remove card from session</button>
        </li>)}</ul></> : <><h3>Select cards to vote on</h3><p>Select sticky notes, shapes with text, or mind-map topics on the canvas, then add them here.</p></>}
        {excluded > 0 && <p>{excluded} unsupported objects were excluded. Choose sticky notes, shapes with text, or mind-map topics.</p>}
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
        {visiblePeople.map(person => { const name = person.name.trim() || 'Participant unavailable', checked = person.accountId in invites, invalid = checked && invalidAllowance(person.accountId), stale = unavailablePerson(person) || view.invalidParticipantIds?.includes(person.accountId); return <div key={person.accountId} style={{ marginBlock: 16, overflowWrap: 'anywhere' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 44 }}><input type="checkbox" checked={checked} disabled={view.busy || view.uncertain || (!checked && stale)} aria-label={`Invite ${name}`} onChange={event => { if (!event.target.checked) controller.current?.reviewRemoved('participant',person.accountId); setInvites(prior => { const next = { ...prior }; if (event.target.checked) next[person.accountId] = '5'; else delete next[person.accountId]; return next; }); }} />{name}</label>
          {stale && checked && <p>Participant unavailable. Remove this invitation before starting.</p>}
          {checked && <label className="shared-timer__minutes">Votes for {name}<input type="number" min="1" max="99" step="1" value={invites[person.accountId]} aria-invalid={invalid} aria-describedby={invalid ? `voting-allowance-${person.accountId}` : undefined} disabled={view.busy || view.uncertain} onChange={event => setInvites(prior => ({ ...prior, [person.accountId]: event.target.value }))} /></label>}
          {invalid && <p id={`voting-allowance-${person.accountId}`}>Enter a whole number from 1 to 99.</p>}
        </div>; })}
        {participants.some(p => invalidAllowance(p.accountId)) && <button onClick={() => { setFilter(''); requestAnimationFrame(() => document.querySelector<HTMLInputElement>('[aria-label="Voting controls"] input[aria-invalid="true"]')?.focus()); }}>Review allowances</button>}
        <p>Each participant sees only their own votes. Everyone sees totals after voting ends.</p>
        <button className="djai-primary" disabled={!valid || !view.connected || view.busy || view.uncertain} onClick={() => void controller.current?.start(cards.map(card => card.id),participants)}>{view.busy ? 'Starting voting…' : 'Start voting'}</button>
      </>}
    </section>}
    {confirmation && scope.canWrite && <VotingConfirmation action={confirmation.action} busy={view.busy || view.uncertain || !view.connected} dismiss={() => setConfirmation(undefined)} confirm={() => {
      const installed = controller.current, intended = confirmation;
      if (!installed || installed.get().busy || installed.get().uncertain || !installed.get().connected) return;
      void installed[intended.action]().then(() => {
        if (controller.current !== installed) return;
        setConfirmation(undefined);
        if (intended.action === 'end' && installed.get().snapshot?.session?.id === intended.sessionId && installed.get().snapshot?.session?.state === 'ended') { setDraft(false); setOpen(true); }
      });
    }} />}
  </div>;
}
