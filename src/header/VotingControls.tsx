import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { getActiveAccessScope, subscribeAccessScope } from '../canvas/runtime';
import { selectedVotingCards, currentVotingCards, locateVotingCard, type VotingCard } from '../canvas/voting/anchors';
import type { BoardDescriptor } from '../boards/BoardLibrary';
import './timer.css';

type Card = { id: string; label: string; generation: number; available: number };
export type VotingSnapshot = { epoch: string; revision: number; session: null | { id: string; docId: string; state: string; cards: Card[] }; invitation: null | { allowance: number; joined: boolean } };
type Participant = { accountId: string; name: string };
export type VotingView = { snapshot?: VotingSnapshot; participants?: Participant[]; connected: boolean; busy: boolean; uncertain: boolean; message?: string; invalidCardIds?: string[]; invalidParticipantIds?: string[] };
type Options = { boardId: string; docId: string; accountId: string; epoch: string; isCurrent(): boolean; canWrite(): boolean };
function decode(value: unknown, options: Options): VotingSnapshot {
  const v = value as VotingSnapshot;
  if (!v || v.epoch !== options.epoch || !Number.isSafeInteger(v.revision) || v.revision < 0 ||
    (v.session !== null && (!v.session || typeof v.session.id !== 'string' || v.session.docId !== options.docId || !['active','ended','canceled'].includes(v.session.state) || !Array.isArray(v.session.cards) || v.session.cards.some(c => typeof c.id !== 'string' || typeof c.label !== 'string' || !Number.isSafeInteger(c.generation) || c.generation < 1 || ![0,1].includes(c.available)))) ||
    (v.invitation !== null && (!v.invitation || !Number.isSafeInteger(v.invitation.allowance) || v.invitation.allowance < 1 || v.invitation.allowance > 99 || typeof v.invitation.joined !== 'boolean'))) throw new Error('Invalid voting response');
  return v;
}
/** Owns exactly one authenticated board/document lifetime; mutations require explicit intent. */
export function installVoting(options: Options) {
  let view: VotingView = { connected: false, busy: false, uncertain: false }, disposed = false, serial = 0;
  const listeners = new Set<() => void>(), lifetime = new AbortController(), tabId = crypto.randomUUID();
  const current = () => !disposed && options.isCurrent();
  const emit = (next: Partial<VotingView>) => { if (current()) { view = { ...view, ...next }; listeners.forEach(fn => fn()); } };
  const path = `/api/boards/${encodeURIComponent(options.boardId)}/voting`;
  const headers = { 'X-Dali-Account': options.accountId, 'X-Dali-Request': '1', 'X-Dali-Recovery-Epoch': options.epoch, 'Content-Type': 'application/json' };
  const signal = () => AbortSignal.any([lifetime.signal, AbortSignal.timeout(10000)]);
  const read = async () => {
    if (!current() || view.busy) return;
    const turn = ++serial;
    try {
      const response = await fetch(path, { headers, cache: 'no-store', signal: signal() });
      if ([401,403,404,409].includes(response.status)) { emit({ snapshot: undefined, participants: undefined, connected: false }); return; }
      if (!response.ok) throw new Error('Voting unavailable');
      const snapshot = decode(await response.json(),options);
      if (turn !== serial) return;
      let participants: Participant[] | undefined;
      if (options.canWrite() && !snapshot.session) {
        emit({ snapshot, participants: undefined, connected: false });
        const roster = await fetch(path + '/participants', { headers, cache: 'no-store', signal: signal() });
        if (!roster.ok) throw new Error('Roster unavailable');
        const value = await roster.json();
        if (!Array.isArray(value.participants) || value.participants.some((p: Participant) => !p || typeof p.accountId !== 'string' || typeof p.name !== 'string')) throw new Error('Invalid roster');
        participants = value.participants;
      }
      if (turn === serial) emit({ snapshot, participants, connected: navigator.onLine });
    } catch { if (turn === serial) emit({ connected: false, message: 'Voting could not be loaded. Retry loading to get the latest session.' }); }
  };
  const start = async (cardIds: string[], participants: { accountId: string; allowance: number }[]) => {
    if (!current() || !options.canWrite() || !view.connected || view.busy || view.uncertain || !view.snapshot) return;
    ++serial; emit({ busy: true, message: undefined, invalidCardIds: undefined, invalidParticipantIds: undefined });
    let refresh = false;
    const input = { action: 'start', boardId: options.boardId, docId: options.docId, epoch: options.epoch, tabId, operationId: crypto.randomUUID(), expectedRevision: view.snapshot.revision, cardIds, participants };
    try {
      const response = await fetch(path + '/actions', { method: 'POST', headers, body: JSON.stringify(input), signal: signal() });
      if (!response.ok) {
        if (response.status >= 400 && response.status < 500) {
          const failure = await response.json().catch(() => ({})) as { code?: string; invalidCardIds?: unknown; invalidParticipantIds?: unknown };
          if (response.status === 409 && failure.code === 'VOTING_SETUP_CHANGED') {
            const invalid = (value: unknown): string[] => Array.isArray(value) && value.every(id => typeof id === 'string') ? value : [];
            emit({ invalidCardIds: invalid(failure.invalidCardIds), invalidParticipantIds: invalid(failure.invalidParticipantIds), message: 'Some cards or participants changed. Review the marked rows before starting.' });
          } else if (response.status === 409 && failure.code === 'VOTING_VERSION_CONFLICT') {
            emit({ message: 'Another voting session has started. Open the current session to continue.' });
          } else if (response.status === 413) {
            emit({ message: 'This setup exceeds the request size limit. Remove cards or invitations before starting.' });
          } else if (response.status === 400) {
            emit({ message: 'Check the selected cards and invitations. Enter a whole number from 1 to 99.' });
          } else {
            emit({ snapshot: undefined, participants: undefined, connected: false, message: 'Your access changed. Voting controls are unavailable.' });
          }
          refresh = true; return;
        }
        throw new Error('Unconfirmed');
      }
      const payload = await response.json();
      if (payload.acknowledged !== true || payload.operationId !== input.operationId) throw new Error('Unconfirmed');
      emit({ snapshot: decode(payload,options), connected: true, participants: undefined });
    } catch { emit({ uncertain: true, connected: false, message: 'This action is unconfirmed. Check its status before trying again.' }); }
    finally { emit({ busy: false }); if (refresh) await read(); }
  };
  const offline = () => { ++serial; emit({ connected: false, message: 'Connection lost. Voting is paused on this device until connection and access are restored.' }); };
  window.addEventListener('offline',offline);
  void read();
  return { get: () => view, subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; }, read, start,
    reviewRemoved(kind: 'card' | 'participant', id: string) { emit(kind === 'card' ? { invalidCardIds: view.invalidCardIds?.filter(value => value !== id) } : { invalidParticipantIds: view.invalidParticipantIds?.filter(value => value !== id) }); },
    dispose() { disposed = true; ++serial; lifetime.abort(); listeners.clear(); window.removeEventListener('offline',offline); } };
}

export function VotingControls({ board }: { board: BoardDescriptor }) {
  const scope = useSyncExternalStore(subscribeAccessScope,getActiveAccessScope);
  const controller = useRef<ReturnType<typeof installVoting>>();
  const [view,setView] = useState<VotingView>({ connected: false, busy: false, uncertain: false });
  const [open,setOpen] = useState(false), [cards,setCards] = useState<(VotingCard & { unavailable?: boolean })[]>([]);
  const initialized = useRef(false);
  const [excluded,setExcluded] = useState(0), [selectedCount,setSelectedCount] = useState(0);
  const [locateMessage,setLocateMessage] = useState('');
  const [invites,setInvites] = useState<Record<string,string>>({});
  const [filter,setFilter] = useState(''), [knownPeople,setKnownPeople] = useState<Participant[]>([]);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    initialized.current = false; setExcluded(0); setLocateMessage(''); setFilter(''); setKnownPeople([]);
    setOpen(false); setInvites({}); setCards([]); setView({ connected: false, busy: false, uncertain: false });
    if (!scope || scope.phase !== 'active' || scope.boardId !== board.summary.id) return;
    const matches = () => { const active = getActiveAccessScope(); return active?.phase === 'active' && active.generation === scope.generation && active.accountId === scope.accountId && active.boardId === scope.boardId; };
    const installed = installVoting({ boardId: board.summary.id, docId: board.contentDocId, epoch: board.recoveryEpoch, accountId: scope.accountId, isCurrent: matches, canWrite: () => matches() && getActiveAccessScope()?.canWrite === true });
    controller.current = installed;
    const unsubscribe = installed.subscribe(() => setView(installed.get()));
    return () => { unsubscribe(); installed.dispose(); controller.current = undefined; };
  }, [scope?.generation,scope?.phase,scope?.canWrite,scope?.accountId,board.summary.id,board.contentDocId,board.recoveryEpoch]);
  useEffect(() => {
    if (!view.participants) return;
    setKnownPeople(prior => [...view.participants!, ...prior.filter(p => p.accountId in invites && !view.participants!.some(current => current.accountId === p.accountId))]);
  }, [view.participants,invites]);
  useEffect(() => {
    if (!open) return;
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.stopPropagation(); setOpen(false); trigger.current?.focus(); } };
    document.addEventListener('keydown',escape,true); return () => document.removeEventListener('keydown',escape,true);
  }, [open]);
  const canvas = () => document.querySelector<HTMLElement & { gfx: GfxController }>('affine-edgeless-root')?.gfx;
  useEffect(() => {
    if (!open) return;
    const gfx = canvas();
    if (!gfx) return;
    const update = () => {
      setSelectedCount(selectedVotingCards(gfx).cards.length);
      setCards(prior => currentVotingCards(gfx,prior));
    };
    update();
    const selection = gfx.selection.slots.updated.subscribe(update);
    gfx.doc.spaceDoc.on('update',update);
    return () => { selection.unsubscribe(); gfx.doc.spaceDoc.off('update',update); };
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
    {open && <section aria-label="Voting controls" className="shared-timer__popover" style={{ width: 'min(360px, calc(100vw - 32px))', left: Math.max(16,Math.min((bounds?.right ?? 376)-360,window.innerWidth-376)), top: (bounds?.bottom ?? 56)+8, maxHeight: 'calc(100dvh - 96px)' }}>
      <div className="shared-timer__heading"><strong>Voting</strong><button aria-label="Close voting controls" onClick={() => { setOpen(false); trigger.current?.focus(); }}>×</button></div>
      {view.message && <p role="status">{view.message}</p>}
      {!view.connected && !view.busy && <button onClick={() => void controller.current?.read()}>Retry loading</button>}
      {!view.snapshot ? <p>Loading voting…</p> : view.snapshot.session ? <>
        <ul>{view.snapshot.session.cards.map(card => <li key={card.id}>{card.label}</li>)}</ul>
        {view.snapshot.invitation && scope.canWrite ? <p>Join to use your {view.snapshot.invitation.allowance} votes. You can change your votes until voting ends.</p> : <><h3>You are observing this vote</h3><p>{scope.canWrite ? 'Invitations are fixed for this session. You can see the results when voting ends.' : 'You can view the selected cards and final results. Voting requires an invited Owner or Editor.'}</p></>}
      </> : !scope.canWrite ? <p>An Owner or Editor can start a voting session.</p> : <>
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
  </div>;
}
