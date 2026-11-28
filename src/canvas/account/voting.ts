import { VotingStorage, votingDigest, subscribeVotingInvalidation, VOTING_STORAGE_ERROR, type PendingVote, type VotingIntent } from '../voting/storage.js';
type Card = { id: string; label: string; generation: number; available: number };
export type VotingSnapshot = { epoch: string; revision: number; session: null | { id: string; docId: string; state: 'active' | 'ended' | 'canceled'; cards: Card[]; results?: { id: string; label: string; available: number; total: number; rank: number }[] }; invitation: null | { allowance: number; joined: boolean; revision: number; remaining: number; counts: { cardId: string; count: number }[] } };
export type Participant = { accountId: string; name: string };
type VotingState = { snapshot?: VotingSnapshot; participants?: Participant[]; connected: boolean; busy: boolean; uncertain: boolean; loading?: boolean; checking?: boolean; message?: string; invalidCardIds?: string[]; invalidParticipantIds?: string[] };
export type VotingView = VotingState & (
  | { status: 'loading' | 'disconnected' | 'pending' | 'uncertain' }
  | { status: 'ready'; snapshot: VotingSnapshot }
);
export const initialVotingView: VotingView = { status: 'loading', connected: false, busy: false, uncertain: false, loading: true };
function classify(state: VotingState): VotingView {
  if (state.uncertain) return { ...state, status: 'uncertain' };
  if (state.busy) return { ...state, status: 'pending' };
  if (!state.connected) return { ...state, status: state.snapshot ? 'disconnected' : 'loading' };
  if (!state.snapshot) return { ...state, connected: false, status: 'loading' };
  return { ...state, status: 'ready', snapshot: state.snapshot };
}
type Options = { boardId: string; docId: string; accountId: string; epoch: string; isCurrent(): boolean; canWrite(): boolean; canUseCard?(id: string): boolean };
const exact = (v: unknown, keys: string[]) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).sort().join(',') === keys.sort().join(',');
const integer = (v: number, min = 0) => Number.isSafeInteger(v) && v >= min;
export function decodeVoting(value: unknown, options: Pick<Options, 'epoch' | 'docId'>): VotingSnapshot {
  const v = value as VotingSnapshot;
  if (!exact(v,['epoch','revision','session','invitation']) || v.epoch !== options.epoch || !integer(v.revision) ||
    (v.session !== null && (!exact(v.session,v.session.state === 'active' ? ['id','docId','state','cards'] : ['id','docId','state','cards','results']) || typeof v.session.id !== 'string' || !v.session.id || v.session.docId !== options.docId || !['active','ended','canceled'].includes(v.session.state) || !Array.isArray(v.session.cards) || v.session.cards.some(c => !exact(c,['id','label','generation','available']) || typeof c.id !== 'string' || !c.id || typeof c.label !== 'string' || !integer(c.generation,1) || ![0,1].includes(c.available)) || new Set(v.session.cards.map(c => c.id)).size !== v.session.cards.length)) ||
    (v.invitation !== null && (!exact(v.invitation,['allowance','joined','revision','counts','remaining']) || v.session?.state !== 'active' || !integer(v.invitation.allowance,1) || v.invitation.allowance > 99 || typeof v.invitation.joined !== 'boolean' || !integer(v.invitation.revision) || !integer(v.invitation.remaining) || !Array.isArray(v.invitation.counts) || v.invitation.counts.some(c => !exact(c,['cardId','count']) || typeof c.cardId !== 'string' || !integer(c.count,1) || !v.session?.cards.some(card => card.id === c.cardId)) || new Set(v.invitation.counts.map(c => c.cardId)).size !== v.invitation.counts.length || (!v.invitation.joined && v.invitation.counts.length > 0) || v.invitation.remaining !== v.invitation.allowance - v.invitation.counts.reduce((sum,c) => sum+c.count,0)))) throw new Error('Invalid voting response');
  if (v.session && v.session.state !== 'active') {
    const rows = v.session.results;
    if (v.session.cards.length || !Array.isArray(rows) || (v.session.state === 'canceled' && rows.length) || rows.some((r,index) =>
      !exact(r,['id','label','available','total','rank']) || typeof r.id !== 'string' || !r.id || typeof r.label !== 'string' || ![0,1].includes(r.available) || !integer(r.total) || !integer(r.rank,1) ||
      r.rank !== (index > 0 && r.total === rows[index-1]!.total ? rows[index-1]!.rank : index+1) || (index > 0 && r.total > rows[index-1]!.total)) || new Set(rows.map(r => r.id)).size !== rows.length) throw new Error('Invalid voting results');
  }
  return v;
}
const deliveries = new Set<(boardId: string, accountId: string, value: unknown) => void>();
export function deliverVoting(boardId: string, accountId: string, value: unknown) { deliveries.forEach(receive => receive(boardId,accountId,value)); }
/** Owns exactly one authenticated board/document lifetime; mutations require explicit intent. */
export function installVoting(options: Options) {
  let view: VotingView = initialVotingView, disposed = false, serial = 0, ownershipSerial = 0;
  const storage = new VotingStorage(), scope = { accountId: options.accountId, boardId: options.boardId, docId: options.docId, epoch: options.epoch };
  let pending: PendingVote | undefined;
  const listeners = new Set<() => void>(), lifetime = new AbortController(), tabId = crypto.randomUUID();
  const current = () => !disposed && options.isCurrent();
  const emit = (next: Partial<VotingState>) => { if (current()) { view = classify({ ...view, ...next }); listeners.forEach(fn => fn()); } };
  const path = `/api/boards/${encodeURIComponent(options.boardId)}/voting`;
  const headers = { 'X-Dali-Account': options.accountId, 'X-Dali-Request': '1', 'X-Dali-Recovery-Epoch': options.epoch, 'Content-Type': 'application/json' };
  const signal = () => AbortSignal.any([lifetime.signal, AbortSignal.timeout(10000)]);
  const accept = (snapshot: VotingSnapshot, next: Partial<VotingState> = {}) => {
    const prior = view.snapshot;
    let message: string | undefined;
    if (prior?.session?.id === snapshot.session?.id && prior?.session?.state === 'active' && snapshot.session?.state === 'active') {
      const changed = snapshot.session.cards.filter(card => card.generation > (prior.session!.cards.find(old => old.id === card.id)?.generation ?? card.generation));
      const refunded = changed.reduce((sum,card) => sum + Math.max(0,(prior.invitation?.counts.find(row => row.cardId === card.id)?.count ?? 0) - (snapshot.invitation?.counts.find(row => row.cardId === card.id)?.count ?? 0)),0);
      if (refunded) message = `A card was deleted. ${refunded} of your votes ${refunded === 1 ? 'was' : 'were'} returned.`;
      else if (changed.some(card => !card.available) && snapshot.invitation?.joined) message = 'A card was deleted. You had no votes on it.';
    }
    if (prior?.session?.state === 'active' && snapshot.session?.state === 'ended') message = 'Voting ended. Results are available.';
    if (prior?.session?.state === 'active' && snapshot.session?.state === 'canceled') message = 'Voting canceled.';
    emit({ snapshot, ...next, ...(message ? { message } : {}) });
  };
  const read = async () => {
    if (!current() || view.busy) return;
    const turn = ++serial, ownershipTurn = ++ownershipSerial;
    emit({ loading: true, ...(!view.snapshot ? { message: undefined } : {}) });
    try {
      // Projection reads can start while the outgoing document still owns this scope.
      // WebKit needs keepalive in that interval; scope disposal still aborts the request.
      const response = await fetch(path, { headers, cache: 'no-store', keepalive: true, signal: signal() });
      if (!current() || ownershipTurn !== ownershipSerial) return;
      const superseded = turn !== serial;
      if (!superseded && [401,403,404,409].includes(response.status)) { emit({ snapshot: undefined, participants: undefined, connected: false }); return; }
      if (!superseded && !response.ok) throw new Error('Voting unavailable');
      const snapshot = superseded ? view.snapshot : decodeVoting(await response.json(),options);
      if (!snapshot || !current() || ownershipTurn !== ownershipSerial) return;
      let restored: PendingVote | undefined;
      try { restored = await storage.read(scope); }
      catch {
        if (current() && ownershipTurn === ownershipSerial) {
          const failure = { connected: false, participants: undefined, message: VOTING_STORAGE_ERROR };
          if (turn === serial) accept(snapshot, failure); else emit(failure);
        }
        return;
      }
      if (!current() || ownershipTurn !== ownershipSerial) return;
      pending = restored;
      // A newer authorized projection replaces values, not pending-operation ownership.
      if (turn !== serial) {
        emit({ connected: navigator.onLine, uncertain: !!pending, ...(pending ? { message: 'This action is unconfirmed. Check its status before trying again.' } : {}) });
        return;
      }
      let participants: Participant[] | undefined;
      if (options.canWrite() && snapshot.session?.state !== 'active') {
        emit({ snapshot, participants: undefined, connected: false });
        const roster = await fetch(path + '/participants', { headers, cache: 'no-store', keepalive: true, signal: signal() });
        if (!roster.ok) throw new Error('Roster unavailable');
        const value = await roster.json();
        if (!Array.isArray(value.participants) || value.participants.some((p: Participant) => !p || typeof p.accountId !== 'string' || typeof p.name !== 'string')) throw new Error('Invalid roster');
        participants = value.participants;
      }
      if (turn === serial) accept(snapshot,{ participants, connected: navigator.onLine, uncertain: !!pending, ...(pending ? { message: 'This action is unconfirmed. Check its status before trying again.' } : {}) });
    } catch { if (turn === serial) emit({ connected: false, message: 'Voting could not be loaded. Retry loading to get the latest session.' }); }
    finally { if (ownershipTurn === ownershipSerial) emit({ loading: false }); }
  };
  const terminal = async (value: PendingVote) => {
    const input = value.input;
    const query = new URLSearchParams({ tabId: input.tabId, docId: input.docId, epoch: input.epoch, digest: value.digest });
    const checked = await fetch(path + '/receipts/' + encodeURIComponent(input.operationId) + '?' + query, { headers, cache: 'no-store', signal: signal() });
    if (!checked.ok) throw new Error('Unconfirmed');
    let result = await checked.json();
    if (!current()) throw new Error('Scope changed');
    if (exact(result,['status']) && result.status === 'unknown') {
      const fenced = await fetch(path + '/reconcile',{ method: 'POST', headers, body: JSON.stringify(input), signal: signal() });
      if (!fenced.ok) throw new Error('Unconfirmed');
      result = await fenced.json();
    }
    if (!current() || !exact(result,['status','result']) || !['acknowledged','rejected'].includes(result.status) || result.result?.operationId !== input.operationId ||
      (result.status === 'acknowledged' ? !exact(result.result,['acknowledged','operationId','sessionId']) || result.result.acknowledged !== true || typeof result.result.sessionId !== 'string' || (input.sessionId !== undefined && result.result.sessionId !== input.sessionId) : !exact(result.result,['acknowledged','operationId','code']) || result.result.acknowledged !== false || result.result.code !== 'VOTING_NOT_APPLIED')) throw new Error('Unconfirmed');
    await storage.resolve(value);
    if (!current()) throw new Error('Scope changed');
    pending = undefined;
    return result.status as 'acknowledged' | 'rejected';
  };
  const check = async () => {
    if (!current() || view.busy) return;
    await read();
    if (!current() || !view.connected || !pending) return;
    const original = pending;
    ++serial; emit({ busy: true, checking: true });
    try {
      const status = await terminal(original);
      emit({ uncertain: false, connected: false, message: status === 'rejected' ? 'Your vote was not saved. Review your votes and choose again.' : 'Your action was confirmed.' });
    } catch { emit({ uncertain: true, connected: false, message: 'This action is unconfirmed. Check its status before trying again.' }); }
    finally { emit({ busy: false, checking: false }); }
    if (current() && !pending) await read();
  };
  const command = async (action: 'start' | 'join' | 'add' | 'remove' | 'end' | 'cancel', cardIds: string[] = [], participants: { accountId: string; allowance: number }[] = [], cardId?: string) => {
    if (!current() || !options.canWrite() || !view.connected || view.busy || view.uncertain || !view.snapshot) return;
    const session = view.snapshot.session, own = view.snapshot.invitation;
    if ((action === 'end' || action === 'cancel') && session?.state !== 'active') return;
    if (['join','add','remove'].includes(action) && (!session || session.state !== 'active' || !own || (action === 'join' ? own.joined : !own.joined))) return;
    const card = session?.cards.find(card => card.id === cardId);
    if ((action === 'add' || action === 'remove') && (!card?.available || options.canUseCard?.(card.id) === false || (action === 'add' ? own!.remaining <= 0 : !own!.counts.some(c => c.cardId === cardId)))) return;
    ++serial; ++ownershipSerial; emit({ busy: true, loading: false, message: undefined, invalidCardIds: undefined, invalidParticipantIds: undefined });
    let refresh = false;
    const input: VotingIntent = structuredClone({ action, boardId: options.boardId, docId: options.docId, epoch: options.epoch, tabId, operationId: crypto.randomUUID(), expectedRevision: view.snapshot.revision, ...(action === 'start' ? { cardIds, participants } : { sessionId: session!.id, ...(action === 'end' || action === 'cancel' ? {} : { privateRevision: own!.revision, ...(action === 'join' ? {} : { cardId, generation: card!.generation }) }) }) });
    let persisted = false;
    try {
      const value: PendingVote = { version: 1, scope, input, digest: await votingDigest(input) };
      if (!current()) return;
      if (!await storage.claim(value)) { emit({ uncertain: true, message: 'Another action is unconfirmed. Check its status before voting again.' }); refresh = true; return; }
      persisted = true; pending = value;
      if (!current() || !options.canWrite()) return;
      const response = await fetch(path + '/actions', { method: 'POST', headers, body: JSON.stringify(input), signal: signal() });
      if (!current()) return;
      if (!response.ok) {
        if (response.status >= 400 && response.status < 500) {
          const failure = await response.json().catch(() => ({})) as { code?: string; invalidCardIds?: unknown; invalidParticipantIds?: unknown };
          if ([401,403,404].includes(response.status) || failure.code === 'IDENTITY_CHANGED' || failure.code === 'RECOVERY_EPOCH_MISMATCH') {
            emit({ snapshot: undefined, participants: undefined, connected: false, message: 'Your access changed. Voting controls are unavailable.' });
          }
          await terminal(value);
          emit({ uncertain: false });
          if (response.status === 409 && failure.code === 'VOTING_SETUP_CHANGED') {
            const invalid = (value: unknown): string[] => Array.isArray(value) && value.every(id => typeof id === 'string') ? value : [];
            emit({ invalidCardIds: invalid(failure.invalidCardIds), invalidParticipantIds: invalid(failure.invalidParticipantIds), message: 'Some cards or participants changed. Review the marked rows before starting.' });
          } else if (response.status === 409 && failure.code === 'VOTING_VERSION_CONFLICT') {
            emit({ message: action === 'start' ? 'Another voting session has started. Open the current session to continue.' : 'Voting changed. Review the latest session before choosing again.' });
          } else if (response.status === 409) {
            emit({ message: 'Voting changed. Review the latest session before choosing again.' });
          } else if (response.status === 413) {
            emit({ message: 'This setup exceeds the request size limit. Remove cards or invitations before starting.' });
          } else if (response.status === 400) {
            emit({ message: 'Check the selected cards and invitations. Enter a whole number from 1 to 99.' });
          } else {
            emit({ snapshot: undefined, participants: undefined, connected: false, message: 'Your access changed. Voting controls are unavailable.' });
          }
          emit({ connected: false }); refresh = true; return;
        }
        throw new Error('Unconfirmed');
      }
      const payload = await response.json();
      if (payload.acknowledged !== true || payload.operationId !== input.operationId) throw new Error('Unconfirmed');
      if (!exact(payload,['acknowledged','operationId','sessionId','epoch','revision','session','invitation']) || typeof payload.sessionId !== 'string' || (action !== 'start' && payload.sessionId !== session!.id)) throw new Error('Unconfirmed');
      const { acknowledged: _ack, operationId: _op, sessionId: _session, ...projection } = payload;
      const snapshot = decodeVoting(projection,options);
      if (!current()) return;
      await storage.resolve(value); pending = undefined;
      accept(snapshot,{ connected: false, participants: undefined, uncertain: false }); refresh = true;
    } catch { emit({ uncertain: persisted, connected: false, message: persisted ? 'This action is unconfirmed. Check its status before trying again.' : VOTING_STORAGE_ERROR }); }
    finally { emit({ busy: false }); if (refresh) await read(); }
  };
  const offline = () => { ++serial; ++ownershipSerial; emit({ connected: false, loading: false, message: 'Connection lost. Voting is paused on this device until connection and access are restored.' }); };
  const receive = (boardId: string, accountId: string, value: unknown) => {
    if (!current() || view.busy || view.uncertain || !navigator.onLine || boardId !== options.boardId || accountId !== options.accountId) return;
    try {
      const snapshot = decodeVoting(value,options), prior = view.snapshot;
      if (prior && (snapshot.revision < prior.revision || snapshot.revision === prior.revision && (snapshot.session?.id !== prior.session?.id || (snapshot.invitation?.revision ?? 0) < (prior.invitation?.revision ?? 0)))) return;
      // An unchanged poll must not retire the read that is still loading its roster.
      if (prior && options.canWrite() && prior.session?.state !== 'active' && !view.participants && snapshot.revision === prior.revision && snapshot.session?.id === prior.session?.id) return;
      ++serial; accept(snapshot,{ connected: true });
    } catch { emit({ connected: false }); }
  };
  deliveries.add(receive);
  const invalidate = subscribeVotingInvalidation(() => { if (!view.busy) void read(); });
  const online = () => { void check(); };
  window.addEventListener('offline',offline);
  window.addEventListener('online',online);
  void read();
  return { get: () => view, subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; }, read, load: read, start: (cardIds: string[], participants: { accountId: string; allowance: number }[]) => command('start',cardIds,participants), join: () => command('join'), end: () => command('end'), cancel: () => command('cancel'), add: (cardId: string) => command('add',[],[],cardId), remove: (cardId: string) => command('remove',[],[],cardId),
    reviewRemoved(kind: 'card' | 'participant', id: string) { emit(kind === 'card' ? { invalidCardIds: view.invalidCardIds?.filter(value => value !== id) } : { invalidParticipantIds: view.invalidParticipantIds?.filter(value => value !== id) }); },
    check,
    dispose() { invalidate(); deliveries.delete(receive); disposed = true; ++serial; ++ownershipSerial; lifetime.abort(); listeners.clear(); window.removeEventListener('offline',offline); window.removeEventListener('online',online); } };
}
