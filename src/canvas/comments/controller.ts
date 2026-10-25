import { commentDigest, type CommentScope, type CommentOperation, type CommentReceipt, type CommentMessage, type CommentDraft, type CommentAction, type CommentThread, type CommentRecoveryEnvelope } from './types';
import { COMMENT_STORAGE_ERROR, rememberCommentCapture, type CommentStorage, type RecoveredCommentPacket } from './storage';
export type CommentHistory = { messages: CommentMessage[]; nextCursor: string | null; thread?: CommentThread | null; revision?: number };
export type CommentTransport = { history(scope: CommentScope, cursor?: string): Promise<CommentHistory>; submit(operation: CommentOperation): Promise<CommentReceipt>; check(operation: CommentOperation, mode?: 'cancel'): Promise<CommentReceipt> };
export type CommentControllerOptions = { storage: Pick<CommentStorage, 'writeDraft' | 'readDraft' | 'readDrafts' | 'writeSubmission' | 'readSubmissions' | 'reconcileSubmission'>; transport: CommentTransport; authority(scope: CommentScope, write?: boolean): boolean; connected(): boolean; epoch(): string; transportTabId(): string; tabId: string };
export type CommentState = { hidden?: boolean; thread?: CommentThread | null; scope?: CommentScope; draft: string; draftVersion: number; saved: boolean; savedTabs: CommentDraft[]; restored: boolean; loaded: boolean; loading: boolean; messages: CommentMessage[]; nextCursor: string | null; status: 'draft' | 'submitting' | 'acknowledged' | 'rejected' | 'unknown'; pending?: CommentOperation; error?: string; notice?: string };
export const emptyCommentState = (): CommentState => ({ draft: '', draftVersion: 0, saved: false, savedTabs: [], restored: false, loaded: false, loading: false, messages: [], nextCursor: null, status: 'draft' });
export class CommentAccessError extends Error {}
export type CommentReading = { messageId?: string; offset: number; atEnd: boolean };
export const PARTIAL_HISTORY_ERROR = 'Some comments could not be loaded. Try again to load the rest.';
const recoveryControllers = new Set<CommentController>();
const recoveryListeners = new Set<() => void>();
export function subscribeCommentRecovery(listener: () => void) { recoveryListeners.add(listener); return () => { recoveryListeners.delete(listener); }; }
export async function restoreCommentDrafts({ scope, packet, storage, authorize, current }: { scope: CommentScope; packet: Pick<RecoveredCommentPacket, 'accountId' | 'boardId' | 'docId' | 'operationId' | 'provenance'>; storage: Pick<CommentStorage, 'restoreRecovery'>; authorize: () => Promise<void>; current: () => boolean }) {
  const assert = () => { if (!current() || packet.provenance !== 'local' || packet.accountId !== scope.accountId || packet.boardId !== scope.boardId || packet.docId !== scope.docId) throw new CommentAccessError('Private recovery requires current same-account authorization'); };
  assert(); await authorize(); assert(); await storage.restoreRecovery(scope, packet.operationId, assert); assert();
  for (const controller of recoveryControllers) await controller.refreshRecoveredDrafts(scope);
  recoveryListeners.forEach(listener => listener());
}
export function captureCommentsForRecovery(source: CommentRecoveryEnvelope['source'], generation: number): CommentRecoveryEnvelope {
  for (const controller of recoveryControllers) { const captured = controller.captureForRecovery(source, generation); if (captured) { rememberCommentCapture(captured); return captured; } }
  return { schemaVersion: 1, source: { ...source }, capturedRevision: 0, coverage: 'unavailable', threads: [], anchorMap: {}, privateDrafts: [], privateSubmissions: [] };
}
function mergeMessages(previous: CommentMessage[], incoming: CommentMessage[]) {
  const rows = new Map(previous.map(row => [row.id, row]));
  for (const row of incoming) if ((rows.get(row.id)?.version ?? 0) <= row.version) rows.set(row.id, row);
  return [...rows.values()].sort((a, b) => a.sequence - b.sequence || a.id.localeCompare(b.id));
}
/** Every async result is fenced to the selected authorized scope; publication is explicit. */
export class CommentController {
  async refreshRecoveredDrafts(scope: CommentScope) {
    const generation = this.generation; const selected = this.scope;
    if (!selected || selected.accountId !== scope.accountId || selected.boardId !== scope.boardId || !this.current(generation, true)) return;
    try { const drafts = await this.options.storage.readDrafts(selected);
      if (this.current(generation, true)) this.publish({ savedTabs: drafts.filter(draft => draft.tabId !== this.options.tabId && draft.text), notice: 'Draft ready' });
    } catch { if (this.current(generation)) this.publish({ error: COMMENT_STORAGE_ERROR }); }
  }
  private state = emptyCommentState();
  private listeners = new Set<() => void>();
  private generation = 0;
  private disposed = false;
  private scope?: CommentScope;
  private reading = new Map<string, CommentReading>();
  private unseen = new Map<string, string[]>();
  private loadedCounts = new Map<string, number>();
  private recoveryCache = new Map<string, CommentState>();
  private recoverySubmissions = new Map<string, CommentOperation[]>();
  private recoveryRevision = 0;
  captureForRecovery(source: CommentRecoveryEnvelope['source'], generation: number): CommentRecoveryEnvelope | undefined {
    if (this.disposed || !this.scope || this.scope.generation !== generation || !Object.entries(source).every(([key, value]) => this.scope![key as keyof CommentScope] === value)) return;
    if (!this.options.authority(this.scope)) { this.hide(); return; }
    const rows = [...this.recoveryCache.values()].filter(row => row.scope && row.scope.generation === generation && Object.entries(source).every(([key, value]) => row.scope![key as keyof CommentScope] === value));
    const threads: CommentRecoveryEnvelope['threads'] = rows.filter(row => row.thread).map(row => ({ ...row.thread!, entityId: row.scope!.entityId, anchorState: 'live', messages: row.messages }));
    const privateDrafts: CommentRecoveryEnvelope['privateDrafts'] = rows.flatMap(row => [
      ...(row.draft ? [{ text: row.draft, version: row.draftVersion, tabId: this.options.tabId, scope: row.scope!, saved: row.saved }] : []),
      ...row.savedTabs.filter(draft => draft.text).map(draft => ({ ...draft, scope: row.scope!, saved: true })),
    ]);
    const privateSubmissions = rows.flatMap(row => this.recoverySubmissions.get(row.scope!.entityId) ?? []);
    const anchors = new Set([...threads.map(row => row.entityId), ...privateDrafts.map(row => row.scope.entityId), ...privateSubmissions.map(row => row.scope.entityId)]);
    // Selected/cached pages cannot establish complete board-wide history.
    return structuredClone({ schemaVersion: 1, source: { ...source }, capturedRevision: this.recoveryRevision, coverage: rows.some(row => row.loaded) || privateDrafts.length || privateSubmissions.length ? 'partial' : 'unavailable', threads, anchorMap: Object.fromEntries([...anchors].map(id => [id, id])), privateDrafts, privateSubmissions });
  }
  private readingKey() { return JSON.stringify(this.scope); }
  getReading = (): CommentReading => this.reading.get(this.readingKey()) ?? { offset: 0, atEnd: true };
  setReading(value: CommentReading) { if (this.scope && this.current(this.generation)) this.reading.set(this.readingKey(), value); }
  getNewReplies = (): readonly string[] => this.unseen.get(this.readingKey()) ?? [];
  revealNewReplies() {
    const first = this.getNewReplies()[0];
    if (!first) return;
    this.setReading({ messageId: first, offset: 0, atEnd: false });
    this.unseen.delete(this.readingKey()); this.publish({});
  }
  constructor(readonly options: CommentControllerOptions) { recoveryControllers.add(this); }
  getState = () => this.state;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  private publish(change: Partial<CommentState>) {
    this.state = { ...this.state, ...change };
    if (this.scope && this.options.authority(this.scope)) {
      const previous = this.recoveryCache.get(this.scope.entityId);
      this.recoveryCache.set(this.scope.entityId, structuredClone({ ...this.state, ...(!this.state.loaded && previous ? { thread: previous.thread, messages: previous.messages, loaded: previous.loaded } : {}), ...(!this.state.restored && this.state.draftVersion === 0 && previous ? { draft: previous.draft, draftVersion: previous.draftVersion, saved: previous.saved, savedTabs: previous.savedTabs } : {}) }));
      if (this.state.pending) { const rows = this.recoverySubmissions.get(this.scope.entityId) ?? []; this.recoverySubmissions.set(this.scope.entityId, [...rows.filter(row => row.operationId !== this.state.pending!.operationId), structuredClone(this.state.pending)]); }
    }
    for (const listener of this.listeners) listener();
    recoveryListeners.forEach(listener => listener());
  }
  private hide() { this.recoveryCache.clear(); this.recoverySubmissions.clear(); this.recoveryRevision = 0; this.reading.clear(); this.unseen.clear(); this.loadedCounts.clear(); this.state = { ...emptyCommentState(), hidden: true }; for (const listener of this.listeners) listener(); }
  private current(generation: number, write = false) {
    if (this.disposed || generation !== this.generation || !this.scope) return false;
    if (!this.options.authority(this.scope)) { this.hide(); return false; }
    return !write || this.options.authority(this.scope, true);
  }
  async selectEntity(scope: CommentScope): Promise<void> {
    if (this.disposed) return;
    if (this.scope && ['accountId', 'boardId', 'docId', 'generation'].some(key => this.scope![key as keyof CommentScope] !== scope[key as keyof CommentScope])) this.hide();
    if (JSON.stringify(scope) === JSON.stringify(this.state.scope)) return;
    if (this.scope) this.loadedCounts.set(this.readingKey(), this.state.messages.length);
    this.commentRevision = -1; this.refreshSerial++;
    const generation = ++this.generation; this.scope = { ...scope }; this.state = { ...emptyCommentState(), scope: { ...scope } };
    if (!this.current(generation)) return;
    this.publish({ loading: true });
    const restore = async () => {
      try {
        const [drafts, submissions] = await Promise.all([this.options.storage.readDrafts(scope), this.options.storage.readSubmissions(scope)]);
        if (!this.current(generation)) return;
        this.recoverySubmissions.set(scope.entityId, structuredClone(submissions));
        const own = drafts.find(draft => draft.tabId === this.options.tabId);
        const pending = submissions[0];
        this.publish({ restored: true, ...(own && this.state.draftVersion === 0 ? { draft: own.text, draftVersion: own.version, saved: true } : {}), savedTabs: drafts.filter(draft => draft.tabId !== this.options.tabId && draft.text),
          ...(pending ? { pending, status: 'unknown', notice: 'Checking whether your comment was sent. Choose Check again before retrying.' } : {}) });
      } catch { if (this.current(generation)) this.publish({ error: COMMENT_STORAGE_ERROR }); }
    };
    await Promise.all([restore(), this.loadHistory(generation)]);
  }
  private async loadHistory(generation: number, more = false) {
    if (!this.scope || !this.current(generation)) return;
    const scope = this.scope; const cursor = more ? this.state.nextCursor ?? undefined : undefined;
    this.publish({ loading: true });
    try {
      let history = await this.options.transport.history(scope, cursor);
      if (!Array.isArray(history.messages)) throw new Error('Invalid history');
      if (!this.current(generation)) return;
      // Returning to a long conversation restores enough authorized pages to find its anchor.
      const restored: CommentMessage[] = [...history.messages];
      const wanted = more ? 0 : this.loadedCounts.get(this.readingKey()) ?? 0;
      while (history.nextCursor && restored.length < wanted) {
        history = await this.options.transport.history(scope, history.nextCursor);
        if (!Array.isArray(history.messages)) throw new Error('Invalid history');
        if (!this.current(generation)) return;
        restored.push(...history.messages);
      }
      const messages = mergeMessages(this.state.messages, restored);
      this.recoveryRevision = Math.max(this.recoveryRevision, history.revision ?? 0);
      this.publish({ messages, thread: history.thread, error: undefined, nextCursor: history.nextCursor, loaded: true, loading: false });
    } catch (error) {
      if (error instanceof CommentAccessError) { if (generation === this.generation) this.hide(); return; }
      if (this.current(generation)) this.publish({ loading: false, error: this.state.messages.length ? PARTIAL_HISTORY_ERROR : 'Comments could not be loaded. Try again.' });
    }
  }
  private commentRevision = -1;
  private refreshSerial = 0;
  clearProtected() { this.generation++; this.hide(); }
  async applySnapshot(snapshot: { revision: number; resync?: boolean; serial?: number }) {
    const generation = this.generation;
    if (!this.scope || !this.current(generation) || (!snapshot.resync && snapshot.revision <= this.commentRevision)) return;
    const serial = ++this.refreshSerial; const scope = this.scope; const previous = this.state.messages;
    try {
      let cursor: string | undefined; let history: CommentHistory; const messages: CommentMessage[] = [];
      do { history = await this.options.transport.history(scope, cursor); if (!Array.isArray(history.messages)) throw new Error('Invalid history'); messages.push(...history.messages); cursor = history.nextCursor ?? undefined; } while (cursor && messages.length < Math.max(100, previous.length + 100));
      if (!this.current(generation) || serial !== this.refreshSerial) return;
      const latest = this.state.messages;
      const lastSequence = Math.max(0, ...latest.map(row => row.sequence));
      const replies = messages.filter(row => row.sequence > lastSequence && !latest.some(old => old.id === row.id));
      if (latest.length && !this.getReading().atEnd && replies.length) this.unseen.set(this.readingKey(), [...new Set([...this.getNewReplies(), ...replies.map(row => row.id)])]);
      this.commentRevision = Math.max(snapshot.revision, history.revision ?? 0);
      this.recoveryRevision = Math.max(this.recoveryRevision, this.commentRevision);
      this.publish({ messages: mergeMessages(latest, messages), thread: history.thread, nextCursor: history.nextCursor, loaded: true, loading: false, error: undefined });
    } catch (error) { if (generation !== this.generation || serial !== this.refreshSerial) return; if (error instanceof CommentAccessError) this.clearProtected(); else if (this.current(generation)) this.publish({ error: this.state.messages.length ? PARTIAL_HISTORY_ERROR : 'Comments could not be loaded. Try again.' }); }
  }
  async loadMore() { if (!this.state.loading) await this.loadHistory(this.generation, this.state.loaded); }
  async setDraft(text: string): Promise<void> {
    const generation = this.generation; if (!this.current(generation) || !this.scope) return;
    const version = this.state.draftVersion + 1; const scope = this.scope;
    this.publish({ draft: text, draftVersion: version, saved: false, error: undefined });
    try {
      await this.options.storage.writeDraft(scope, { text, version, tabId: this.options.tabId });
      if (this.current(generation) && this.state.draftVersion === version) this.publish({ saved: true });
    } catch { if (this.current(generation) && this.state.draftVersion === version) this.publish({ saved: false, error: COMMENT_STORAGE_ERROR }); }
  }
  async send(action: CommentAction = 'send', payload?: Partial<Pick<CommentOperation, 'body' | 'expectedVersion' | 'messageId'>>): Promise<void> {
    const generation = this.generation;
    if (!this.current(generation, true) || !this.scope || !this.options.connected() || !this.state.restored || this.state.pending || this.state.status === 'submitting') return;
    const body = payload?.body ?? this.state.draft;
    if ((['send', 'edit'].includes(action) && !body.trim()) || new TextEncoder().encode(body).length > 16384) { this.publish({ error: 'Comments must be 16,384 UTF-8 bytes or fewer.' }); return; }
    const input = { scope: { ...this.scope }, operationId: crypto.randomUUID(), tabId: this.options.transportTabId(), epoch: this.options.epoch(), action, body, expectedVersion: payload?.expectedVersion ?? null, ...(payload?.messageId ? { messageId: payload.messageId } : {}), draftVersion: this.state.draftVersion, draftTabId: this.options.tabId };
    this.publish({ status: 'submitting', notice: action === 'edit' ? 'Saving changes…' : action === 'delete' ? 'Deleting comment…' : action === 'resolve' ? 'Resolving…' : action === 'reopen' ? 'Reopening…' : 'Sending…', error: undefined });
    let operation: CommentOperation;
    try { operation = { ...input, digest: await commentDigest(input) }; await this.options.storage.writeSubmission(operation); }
    catch { if (this.current(generation)) this.publish({ status: 'draft', notice: undefined, error: COMMENT_STORAGE_ERROR }); return; }
    if (!this.current(generation)) return;
    this.publish({ pending: operation });
    if (!this.current(generation, true) || !this.options.connected() || operation.epoch !== this.options.epoch()) { this.unknown(generation); return; }
    try { await this.accept(operation, await this.options.transport.submit(operation), generation); }
    catch (error) { if (error instanceof CommentAccessError) { if (generation === this.generation) this.hide(); } else this.unknown(generation); }
  }
  /** A live user Send may survive the authorized runtime transition; reload never consumes it. */
  async prepareActivationSend(): Promise<CommentOperation | undefined> {
    const generation = this.generation;
    if (!this.scope || !this.current(generation, true) || !this.state.restored || !this.state.loaded || this.state.status === 'submitting') return;
    if (this.state.pending) return this.state.pending;
    const body = this.state.draft;
    if (!body.trim() || new TextEncoder().encode(body).length > 16384) return;
    this.publish({ status: 'submitting', notice: 'Preparing to send…', error: undefined });
    const input = { scope: { ...this.scope }, operationId: crypto.randomUUID(), tabId: crypto.randomUUID(), epoch: this.options.epoch(), action: 'send' as const, body, expectedVersion: null, draftVersion: this.state.draftVersion, draftTabId: this.options.tabId };
    try {
      const operation = { ...input, digest: await commentDigest(input) };
      await this.options.storage.writeSubmission(operation);
      if (!this.current(generation, true)) return;
      this.publish({ pending: operation, status: 'unknown', notice: 'Preparing to send…' }); return operation;
    } catch { if (this.current(generation)) this.publish({ status: 'draft', notice: undefined, error: COMMENT_STORAGE_ERROR }); return; }
  }
  async continueExplicitSend(operation: CommentOperation): Promise<void> {
    const generation = this.generation;
    if (!this.current(generation, true) || this.state.status === 'submitting' || !this.options.connected() || this.state.pending?.operationId !== operation.operationId || this.state.pending.digest !== operation.digest || operation.epoch !== this.options.epoch() || operation.tabId !== this.options.transportTabId()) return;
    this.publish({ status: 'submitting', notice: 'Sending…' });
    try { await this.accept(operation, await this.options.transport.submit(operation), generation); }
    catch (error) { if (error instanceof CommentAccessError) { if (generation === this.generation) this.hide(); } else this.unknown(generation); }
  }
  private unknown(generation: number) { if (this.current(generation)) this.publish({ status: 'unknown', notice: 'Checking whether your comment was sent. Choose Check again before retrying.' }); }
  private async accept(operation: CommentOperation, receipt: CommentReceipt, generation: number) {
    if (!this.current(generation)) return;
    if (!['acknowledged', 'rejected'].includes(receipt.status)) { this.unknown(generation); return; }
    const result = receipt.result;
    if (!result || result.operationId !== operation.operationId || (receipt.status === 'acknowledged' && (result.acknowledged !== true || (operation.action === 'send' && typeof result.message?.id !== 'string'))) || (receipt.status === 'rejected' && result.rejected !== true)) { this.unknown(generation); return; }
    const matchesDraft = this.state.draftVersion === operation.draftVersion && this.state.draft === operation.body && (operation.draftTabId ?? operation.tabId) === this.options.tabId;
    let recovered: CommentDraft | undefined;
    try {
      if (receipt.status === 'rejected' && ['send', 'edit'].includes(operation.action) && !matchesDraft) {
        recovered = { text: operation.body, version: 1, tabId: 'rejected:' + operation.operationId };
        await this.options.storage.writeDraft(operation.scope, recovered);
      }
      await this.options.storage.reconcileSubmission(operation, receipt);
    } catch { if (this.current(generation)) { this.unknown(generation); this.publish({ error: COMMENT_STORAGE_ERROR }); } return; }
    if (!this.current(generation)) return;
    // Re-evaluate after the storage transaction: typing can advance while it completes.
    const remaining = await this.options.storage.readSubmissions(operation.scope).catch(() => []);
    if (!this.current(generation)) return;
    this.recoverySubmissions.set(operation.scope.entityId, structuredClone(remaining)); this.recoveryRevision = Math.max(this.recoveryRevision, result.revision ?? 0);
    const clear = receipt.status === 'acknowledged' && operation.action === 'send' && this.state.draftVersion === operation.draftVersion && this.state.draft === operation.body && (operation.draftTabId ?? operation.tabId) === this.options.tabId;
    if (receipt.status === 'rejected') await this.loadHistory(generation);
    if (!this.current(generation)) return;
    this.publish({ ...(receipt.status === 'acknowledged' && result.thread ? { thread: result.thread } : {}), pending: remaining[0], status: remaining.length ? 'unknown' : receipt.status === 'acknowledged' ? 'acknowledged' : 'rejected', ...(clear ? { draft: '', saved: false } : {}),
      messages: receipt.status === 'acknowledged' && result.message ? mergeMessages(this.state.messages, [result.message]) : this.state.messages,
      ...(recovered ? { savedTabs: [...this.state.savedTabs, recovered] } : {}), error: receipt.status === 'rejected' ? 'Your comment could not be sent. Your draft is ready to try again.' : undefined,
      notice: remaining.length ? 'Checking whether your comment was sent. Choose Check again before retrying.' : receipt.status === 'acknowledged' ? operation.action === 'edit' ? 'Comment updated' : operation.action === 'delete' ? 'Comment deleted' : operation.action === 'resolve' ? 'Thread resolved' : operation.action === 'reopen' ? 'Thread reopened' : 'Comment sent' : undefined });
  }
  async checkOperation(mode?: 'cancel'): Promise<void> {
    const generation = this.generation; const operation = this.state.pending;
    if (!operation || !this.current(generation) || !this.options.connected() || this.state.status === 'submitting') return;
    this.publish({ status: 'submitting', notice: 'Checking whether your comment was sent' });
    try { await this.accept(operation, await (mode ? this.options.transport.check(operation, mode) : this.options.transport.check(operation)), generation); }
    catch (error) { if (error instanceof CommentAccessError) { if (generation === this.generation) this.hide(); } else this.unknown(generation); }
  }
  refreshAuthority() {
    if (!this.current(this.generation)) return;
    if (!this.state.pending && this.state.draft && this.options.connected() && this.options.authority(this.scope!, true)) this.publish({ notice: `Draft ready. Review it and choose ${this.state.messages.length ? 'Send reply' : 'Send comment'}.` });
  }
  dispose() { recoveryControllers.delete(this); this.disposed = true; this.generation++; this.scope = undefined; this.hide(); this.listeners.clear(); }
}
