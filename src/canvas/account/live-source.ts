import { decodeVoting, deliverVoting, type VotingSnapshot } from './voting';
import { decodeTimer, deliverTimer, type TimerSnapshot } from './timer';
import type { PresenceParticipant, CameraSnapshot, FollowIntent } from '../../../server/boards/presence';
import type { PresentationClaim, PresentationSnapshot } from '../../../server/boards/presentation';
import * as Y from 'yjs';
import { RecoveryEpochError, SourceAccessError, type SourceOptions } from './doc-source';
export type CommentLiveSnapshot = { revision: number; threads: { id: string; docId: string; entityId: string; version: number; resolved: number }[]; resync: boolean; serial: number };
export type LiveSnapshot = { voting?: VotingSnapshot; timer?: TimerSnapshot; commentRevision?: number; commentThreads?: CommentLiveSnapshot['threads']; commentReset?: boolean; role?: 'owner' | 'editor' | 'viewer'; connectionId?: string; revision: number; epoch: string; root?: string; content?: string; title?: string; presence?: PresenceParticipant[]; presenceVersion?: string; presentation?: PresentationSnapshot };
const decode = (value: string) => Uint8Array.from(atob(value), character => character.charCodeAt(0));
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const id = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length <= 256;
function validParticipant(value: unknown): boolean {
  if (!object(value) || !id(value.accountId) || typeof value.name !== 'string' ||
    !['owner', 'editor', 'viewer'].includes(value.role as string) || !Array.isArray(value.cameraSessions)) return false;
  return value.cameraSessions.every(session => {
    if (!object(session) || !id(session.connectionId) || (session.targetConnectionId !== null && !id(session.targetConnectionId)) ||
      !Number.isSafeInteger(session.independentNavigationRank) || (session.independentNavigationRank as number) < 0 ||
      !Number.isSafeInteger(session.intentSequence) || (session.intentSequence as number) < -1 ||
      (session.requestId !== null && !id(session.requestId))) return false;
    const camera = session.camera;
    if (camera === null) return true;
    return object(camera) && id(camera.originConnectionId) && Number.isSafeInteger(camera.sequence) && (camera.sequence as number) >= 0 &&
      ['centerX', 'centerY'].every(key => typeof camera[key] === 'number' && Number.isFinite(camera[key]) && Math.abs(camera[key] as number) <= 10_000_000) &&
      ['width', 'height'].every(key => typeof camera[key] === 'number' && Number.isFinite(camera[key]) && (camera[key] as number) > 0 && (camera[key] as number) <= 20_000_000) &&
      typeof camera.zoom === 'number' && camera.zoom >= 0.1 && camera.zoom <= 6;
  });
}
/** A connection belongs to exactly one runtime; recovery creates a fresh one. */
export class BoardLiveSource {
  private timerRevision = 0;
  private votingRevision = 0;
  private votingPrivateRevision = 0;
  private comments: CommentLiveSnapshot | null = null;
  private commentSerial = 0;
  private commentListeners = new Set<() => void>();
  subscribeComments = (listener: () => void) => { this.commentListeners.add(listener); return () => { this.commentListeners.delete(listener); }; };
  getCommentSnapshot = () => this.comments;
  private clearComments() { this.comments = null; this.commentListeners.forEach(listener => listener()); }
  private applyComments(snapshot: LiveSnapshot) {
    const revision = snapshot.commentRevision;
    if (revision === undefined) { if (this.comments) { this.comments = { ...this.comments, resync: true, serial: ++this.commentSerial }; this.commentListeners.forEach(listener => listener()); } return; }
    if (!Number.isSafeInteger(revision) || revision < 0 || !Array.isArray(snapshot.commentThreads) || snapshot.commentThreads.length > 100 || typeof snapshot.commentReset !== 'boolean' || snapshot.commentThreads.some(row => !object(row) || !id(row.id) || !id(row.docId) || !id(row.entityId) || !Number.isSafeInteger(row.version) || row.version < 1 || ![0, 1].includes(row.resolved))) throw new Error('Invalid comment snapshot');
    if (this.comments && revision === this.comments.revision) return;
    const previous = this.comments?.revision ?? -1;
    this.comments = { revision: Math.max(previous, revision), threads: revision < previous ? this.comments!.threads : snapshot.commentThreads, resync: snapshot.commentReset || revision < previous || revision > previous + 1, serial: ++this.commentSerial };
    this.commentListeners.forEach(listener => listener()); this.current();
  }

  presentationState: PresentationSnapshot = { active: null, version: 0, enrollments: [] };
  private presentationSequence = 0;
  private presentationCleanups = new Map<string, { connection: string; completed: boolean; promise?: Promise<void> }>();
  nextPresentationAttemptId() { return `ordered:${++this.presentationSequence}:${crypto.randomUUID()}`; }
  private pollController?: AbortController;
  private presentationListeners = new Set<() => void>();
  subscribePresentation = (listener: () => void) => { this.presentationListeners.add(listener); return () => { this.presentationListeners.delete(listener); }; };
  private applyPresentation(value: unknown) {
    this.current();
    if (!object(value) || !Number.isSafeInteger(value.version) || (value.version as number) < 0 || !Array.isArray(value.enrollments) ||
        value.enrollments.some(e => !object(e) || !id(e.connectionId) || !id(e.presentationId)) ||
        (value.active !== null && (!object(value.active) || value.active.state !== 'active' || !id(value.active.presentationId) || !id(value.active.ownerConnectionId) || !id(value.active.attemptId) || value.active.boardId !== this.options.boardId))) throw new Error('Invalid presentation snapshot');
    const snapshot = value as unknown as PresentationSnapshot;
    if (snapshot.version < this.presentationState.version) return;
    this.presentationState = snapshot; this.presentationListeners.forEach(listener => listener()); this.current();
  }
  private async presentationAction(action: string, body: Record<string, unknown>): Promise<PresentationClaim | null> {
    this.current(); const connection = this.connectionId;
    if (!this.connected) throw new Error('Live source unavailable');
    const result = await this.request(`presentation/${action}`, { connectionId: connection, ...body });
    this.current();
    if (!this.connected || connection !== this.connectionId) throw new Error('Presentation response is stale');
    const claim = result.claim;
    if (claim !== null && (!object(claim) || !id(claim.presentationId) || !id(claim.ownerConnectionId) || !id(claim.attemptId) || claim.boardId !== this.options.boardId || !['active', 'provisional'].includes(claim.state as string))) throw new Error('Invalid presentation response');
    this.applyPresentation(result.presentation);
    if (action === 'stop' || action === 'leave') {
      const cleanup = this.presentationCleanups.get(body.attemptId as string);
      if (cleanup && cleanup.connection === connection) cleanup.completed = true;
    }
    if (claim && (action === 'start' || action === 'join')) {
      const sequence = Number(String(body.attemptId).match(/^ordered:([1-9][0-9]*):/)?.[1]);
      for (const [attemptId, cleanup] of this.presentationCleanups) {
        const prior = Number(attemptId.match(/^ordered:([1-9][0-9]*):/)?.[1]);
        // The server's high-water mark makes every older attempt obsolete.
        if (cleanup.connection === connection && prior < sequence) cleanup.completed = true;
      }
    }
    return claim as PresentationClaim | null;
  }
  startPresentation(attemptId: string) { return this.presentationAction('start', { attemptId }); }
  confirmPresentation(attemptId: string, presentationId: string) { return this.presentationAction('confirm', { attemptId, presentationId }); }
  joinPresentation(presentationId: string, attemptId?: string) { return this.presentationAction('join', { presentationId, ...(attemptId ? { attemptId } : {}) }); }
  leavePresentation(presentationId: string, attemptId?: string) { return this.presentationAction('leave', { presentationId, ...(attemptId ? { attemptId } : {}) }); }
  stopPresentation(attemptId: string, presentationId: string) { return this.presentationAction('stop', { attemptId, presentationId }); }
  cancelPresentation(attemptId: string): Promise<void> {
    const connection = this.connectionId;
    if (!connection || !this.connected) return Promise.resolve();
    const existing = this.presentationCleanups.get(attemptId);
    if (existing?.connection === connection) return existing.promise!;
    const cleanup = { connection, completed: false, promise: undefined as Promise<void> | undefined };
    this.presentationCleanups.set(attemptId, cleanup);
    cleanup.promise = this.retryPresentationCleanup(attemptId, cleanup).finally(() => {
      if (this.presentationCleanups.get(attemptId) === cleanup) this.presentationCleanups.delete(attemptId);
    });
    return cleanup.promise;
  }
  private async retryPresentationCleanup(attemptId: string, cleanup: { connection: string; completed: boolean }) {
    const { connection } = cleanup;
    // Cancellation also releases a claim/enrollment, including admission that
    // has not answered yet. Retries always address the original connection.
    for (const delay of [0, 250, 1000, 3000]) {
      if (delay) await new Promise(resolve => setTimeout(resolve, delay));
      if (cleanup.completed || !this.connected || connection !== this.connectionId) return;
      try {
        const result = await this.request('presentation/cancel', { connectionId: connection, attemptId }, AbortSignal.timeout(3000));
        if (this.connected && connection === this.connectionId) this.applyPresentation(result.presentation);
        return;
      } catch { /* Retry only this idempotent retirement, never admission. */ }
    }
    if (cleanup.completed || connection !== this.connectionId || !this.connected) return;
    this.connectionError = 'Presentation cleanup could not reach the server. Reconnect to continue.';
    this.interruptConnection(connection);
    // Stop heartbeats even if the explicit disconnect cannot reach the server;
    // normal expiry then retires the abandoned claim. Local work stays intact.
    void this.request('disconnect', { connectionId: connection }, AbortSignal.timeout(3000)).catch(() => {});
  }
  connectionState: 'connecting' | 'connected' | 'disconnected' | 'checking' = 'connecting';
  connectionError?: string;
  private connectionListeners = new Set<() => void>();
  subscribeConnection = (listener: () => void) => { this.connectionListeners.add(listener); return () => { this.connectionListeners.delete(listener); }; };
  private connectionChanged(state: typeof this.connectionState) {
    this.connectionState = state;
    if (state !== 'connected') {
      this.presentationState = { active: null, version: 0, enrollments: [] };
      this.presentationListeners.forEach(listener => listener());
    }
    this.connectionListeners.forEach(listener => listener());
  }
  private receive?: (docId: string, bytes: Uint8Array) => void;
  private disconnected?: (reason: string) => void;
  private reconnecting?: Promise<void>;
  private controller = new AbortController();
  private presenceVersion?: string;
  private presencePublishFailed = false;
  private latestParticipants?: PresenceParticipant[];
  private presenceListeners = new Set<() => void>();
  presenceState: { state: 'loading' | 'ready' | 'error'; participants: PresenceParticipant[] } = { state: 'loading', participants: [] };
  subscribePresence = (listener: () => void) => { this.presenceListeners.add(listener); return () => { this.presenceListeners.delete(listener); }; };
  private publishPresence(state: typeof this.presenceState) { this.presenceState = state; this.presenceListeners.forEach(listener => listener()); }
  async updatePresence(data: { cursor: { x: number; y: number } | null; selection: string[] }) {
    if (!this.connected) return;
    const connection = this.connectionId;
    try {
      await this.request('presence', { connectionId: connection, presence: data });
      if (!this.connected || connection !== this.connectionId) return;
      const recovered = this.presencePublishFailed;
      this.presencePublishFailed = false;
      if (recovered && this.connected && this.latestParticipants) this.publishPresence({ state: 'ready', participants: this.latestParticipants });
    } catch {
      if (!this.controller.signal.aborted && connection === this.connectionId && this.connected) {
        this.presencePublishFailed = true;
        this.publishPresence({ state: 'error', participants: [] });
      }
    }
  }
  private connectionId?: string;
  get transportConnectionId() { return this.connectionId; }
  async updateFollowPresence(data: { camera?: Omit<CameraSnapshot, 'originConnectionId'>; follow?: FollowIntent }) {
    this.current();
    if (!this.connected) throw new Error('Live source unavailable');
    const connection = this.connectionId;
    await this.request('presence', { connectionId: connection, presence: data });
    this.current();
    if (!this.connected || connection !== this.connectionId) throw new Error('Follow response is stale');
  }
  private revision = 0;
  private reservation?: string;
  private localAction?: string;
  private reservedObjects = new Set<string>();
  private createdObjects = new Set<string>();
  private get localEditingAllowed() {
    return !!this.connectionId && !!this.epoch && this.connectionState === 'disconnected' && !this.options.readonly &&
      !this.controller.signal.aborted && !this.options.signal?.aborted && this.options.isCurrent?.(this.options.generation) !== false &&
      !!this.options.preserveLocal && this.options.canEditDisconnected?.() === true;
  }
  get canEdit() { return this.connected || this.localEditingAllowed; }
  get actionId() { return this.connected ? this.reservation : this.localEditingAllowed ? this.localAction : undefined; }
  get creationScope() { if (!this.connectionId) throw new Error('No live connection'); return `$dali:create:${this.connectionId}`; }
  get creating() { return !!this.actionId && this.reservedObjects.has(this.creationScope); }
  registerCreated(id: string) { if (this.creating) this.createdObjects.add(id); }
  allowsObject(id: string) { return !!this.actionId && (this.reservedObjects.has(id) || this.createdObjects.has(id)); }
  get editing() { return !!this.actionId && this.reservedObjects.size > 0; }
  isLocalAction(token: string) { return this.localAction === token; }
  private interrupted = false;
  private started = false;
  private readonly tabId: string;
  private recoveredActions = new Map<string, Set<string> | null>();
  get transportTabId() { return this.tabId; }
  recoverAction(original: string, committed: string) {
    if (original === committed || this.recoveredActions.get(original) === null) return;
    const fragments = this.recoveredActions.get(original) ?? new Set<string>(); fragments.add(committed);
    this.recoveredActions.set(original, fragments.size > 32 ? null : fragments);
  }
  private epoch?: string;
  private readonly abort = () => this.dispose();
  constructor(private options: SourceOptions) {
    this.tabId = options.liveTabId ?? crypto.randomUUID();
    options.signal?.addEventListener('abort', this.abort, { once: true });
    if (typeof window !== 'undefined') window.addEventListener('pagehide', this.abort);
  }
  private current() {
    if (this.controller.signal.aborted || this.options.signal?.aborted || this.options.isCurrent?.(this.options.generation) === false) throw new Error('Live source is stale');
  }
  private async request(action: string, body: Record<string, unknown>, signal?: AbortSignal) {
    this.current();
    const response = await (this.options.fetch ?? fetch)(`/api/boards/${encodeURIComponent(this.options.boardId)}/live/${action}`, {
      method: 'POST', credentials: 'same-origin', cache: 'no-store', signal: signal ? AbortSignal.any([this.controller.signal, signal]) : this.controller.signal,
      headers: { 'Content-Type': 'application/json', 'X-Dali-Account': this.options.accountId, 'X-Dali-Request': '1',
        ...(this.options.getRecoveryEpoch ? { 'X-Dali-Recovery-Epoch': this.options.getRecoveryEpoch() } : {}) },
      body: JSON.stringify(body),
    });
    this.current();
    const result = await response.json() as Record<string, unknown>;
    this.current();
    if (!response.ok) {
      if (result.code === 'RECOVERY_EPOCH_MISMATCH') { this.interrupted = true; throw new RecoveryEpochError('RECOVERY_EPOCH_MISMATCH'); }
      if ([401, 403, 404].includes(response.status) || result.code === 'IDENTITY_CHANGED') {
        this.interrupted = true; this.clearComments();
        const error = new SourceAccessError(response.status); this.options.onAuthorizationLost?.(error); throw error;
      }
      throw Object.assign(new Error('Live request failed'), { code: result.code, editor: typeof result.editor === 'string' ? result.editor : undefined });
    }
    return result;
  }
  private apply(snapshot: LiveSnapshot, receive: (docId: string, bytes: Uint8Array) => void) {
    this.current();
    if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 || snapshot.epoch !== this.options.getRecoveryEpoch?.() || (this.epoch && snapshot.epoch !== this.epoch)) throw new Error('Invalid live snapshot');
    if (snapshot.role && this.options.boardRole && snapshot.role !== this.options.boardRole) {
      this.interrupted = true; this.clearComments();
      const error = new SourceAccessError(403, snapshot.role);
      this.options.onAuthorizationLost?.(error);
      throw error;
    }
    if (snapshot.presence !== undefined) {
      if (typeof snapshot.presenceVersion !== 'string' || !Array.isArray(snapshot.presence) || snapshot.presence.some(person => !validParticipant(person))) throw new Error('Invalid camera presence');
      this.presenceVersion = snapshot.presenceVersion;
      this.latestParticipants = snapshot.presence;
      // Reading the roster does not acknowledge our failed cursor publication.
      // Keep retry available until a publication actually succeeds.
      this.publishPresence(this.presencePublishFailed ? { state: 'error', participants: [] } : { state: 'ready', participants: snapshot.presence });
      this.current();
    }
    if (snapshot.presentation !== undefined) {
      this.applyPresentation(snapshot.presentation);
    }
    if (snapshot.timer !== undefined) {
      const timer = decodeTimer(snapshot.timer, snapshot.epoch);
      if (timer.revision >= this.timerRevision) {
        this.timerRevision = timer.revision;
        deliverTimer(this.options.boardId, this.options.accountId, timer); this.current();
      }
    }
    if (snapshot.voting !== undefined) {
      const voting = decodeVoting(snapshot.voting, { epoch: snapshot.epoch, docId: this.options.contentDocId });
      this.votingRevision = voting.revision; this.votingPrivateRevision = voting.invitation?.revision ?? 0;
      deliverVoting(this.options.boardId, this.options.accountId, voting); this.current();
    }
    this.applyComments(snapshot); this.current();
    if (this.epoch && snapshot.revision <= this.revision) return;
    if (snapshot.title !== undefined && (typeof snapshot.title !== 'string' || snapshot.title.length > 4000)) throw new Error('Invalid live title');
    if (!!snapshot.root !== !!snapshot.content) throw new Error('Incomplete live snapshot');
    // Decode the pair before delivering either document.
    const root = snapshot.root ? decode(snapshot.root) : undefined;
    const content = snapshot.content ? decode(snapshot.content) : undefined;
    if (root && content) {
      Y.decodeUpdate(root); Y.decodeUpdate(content);
      if (snapshot.title !== undefined) this.options.onLiveSnapshot?.({ version: 1, epoch: snapshot.epoch, revision: snapshot.revision, titleRevision: snapshot.revision, title: snapshot.title,
        root: { docId: this.options.rootDocId, data: root }, content: { docId: this.options.contentDocId, data: content } });
      receive(this.options.rootDocId, root); this.current(); receive(this.options.contentDocId, content);
    }
    this.revision = snapshot.revision; this.epoch = snapshot.epoch;
    if (snapshot.title !== undefined) this.options.onLiveMetadata?.({ title: snapshot.title, revision: snapshot.revision });
  }
  async start(receive: (docId: string, bytes: Uint8Array) => void, disconnect: (reason: string) => void) {
    if (this.started) throw new Error('Live source already started');
    this.started = true;
    this.receive = receive; this.disconnected = disconnect;
    try {
      const snapshot = await this.request('connect', { tabId: this.tabId, activate: !this.options.readonly }) as LiveSnapshot;
      if (typeof snapshot.connectionId !== 'string' || !snapshot.connectionId) throw new Error('Missing connection');
      this.connectionId = snapshot.connectionId;
      this.apply(snapshot, receive);
      this.connectionChanged('connected');
      void this.poll(receive, disconnect);
    } catch (error) { this.interrupted = true; this.connectionChanged('disconnected'); throw error; }
  }
  /** Explicit clean-session reconnect. Pending local work belongs to the
   * separate recovery path and must never be merged merely by reconnecting.
   */
  reconnect(): Promise<void> {
    if (this.reconnecting) return this.reconnecting;
    this.reconnecting = this.resume().finally(() => { this.reconnecting = undefined; });
    return this.reconnecting;
  }
  private async resume() {
    this.current();
    if (this.connected || !this.started || !this.receive || !this.disconnected) return;
    this.localAction = undefined; this.reservation = undefined; this.reservedObjects.clear(); this.createdObjects.clear();
    this.connectionError = undefined; this.connectionChanged('checking');
    let fresh: string | undefined;
    try {
      if (!await this.options.canReconnectLive?.()) throw new Error('Local changes are pending. Keep this board open to review recovery.');
      this.current();
      const snapshot = await this.request('connect', { tabId: this.tabId, activate: !this.options.readonly }) as LiveSnapshot;
      if (typeof snapshot.connectionId !== 'string' || !snapshot.connectionId) throw new Error('Invalid reconnection');
      fresh = snapshot.connectionId;
      if (!snapshot.root || !snapshot.content || snapshot.epoch !== this.epoch || !Number.isSafeInteger(snapshot.revision) || snapshot.revision < this.revision) throw new Error('Live state changed. Keep this board open to review recovery.');
      const root = decode(snapshot.root); const content = decode(snapshot.content); Y.decodeUpdate(root); Y.decodeUpdate(content);
      if (!await this.options.canReconnectLive?.({ root, content })) throw new Error('Local changes are pending. Keep this board open to review recovery.');
      this.current();
      this.reservation = undefined; this.reservedObjects.clear(); this.createdObjects.clear();
      this.presenceVersion = undefined; this.latestParticipants = undefined; this.presencePublishFailed = false;
      this.apply(snapshot, this.receive);
      this.connectionId = fresh; fresh = undefined; this.interrupted = false;
      this.publishPresence({ state: 'loading', participants: [] });
      this.options.onLiveReconnected?.(); this.connectionChanged('connected');
      void this.poll(this.receive, this.disconnected);
    } catch (error) {
      this.interrupted = true;
      if (fresh) await this.request('disconnect', { connectionId: fresh }).catch(() => {});
      if (!this.controller.signal.aborted && this.options.isCurrent?.(this.options.generation) !== false) {
        this.connectionError = error instanceof Error ? error.message : 'Connection could not be restored. Try again.';
        this.connectionChanged('disconnected');
      }
      throw error;
    }
  }
  private interruptConnection(connection: string) {
    if (connection !== this.connectionId || this.controller.signal.aborted || this.connectionState !== 'connected') return;
    this.interrupted = true; this.pollController?.abort();
    this.reservation = undefined; this.reservedObjects.clear(); this.createdObjects.clear();
    this.connectionChanged('disconnected'); this.publishPresence({ state: 'error', participants: [] });
    this.disconnected?.('live-connection-interrupted');
  }
  private async poll(receive: (docId: string, bytes: Uint8Array) => void, _disconnect: (reason: string) => void) {
    const connection = this.connectionId!;
    const controller = new AbortController(); this.pollController = controller;
    try {
      while (this.connected && connection === this.connectionId) {
        const next = await this.request('poll', { connectionId: connection, revision: this.revision, epoch: this.epoch, presenceVersion: this.presenceVersion ?? '', commentRevision: this.comments?.revision, timerRevision: this.timerRevision, votingRevision: this.votingRevision, votingPrivateRevision: this.votingPrivateRevision }, controller.signal) as LiveSnapshot;
        if (!this.connected || connection !== this.connectionId) return;
        this.apply(next, receive);
      }
    } catch {
      if (!this.controller.signal.aborted) this.interruptConnection(connection);
    }
  }
  get connected() { return !!this.connectionId && !this.interrupted && !this.controller.signal.aborted; }
  writeHeaders(operationId: string, reservation = this.reservation) {
    this.current();
    if (!this.connected) throw new Error('Live recovery requires reconciliation');
    if (reservation?.startsWith('local-')) throw new Error('Local actions require a fresh server reservation.');
    return { 'X-Dali-Connection': this.connectionId!, 'X-Dali-Operation': operationId, ...(reservation ? { 'X-Dali-Reservation': reservation } : {}) };
  }
  acquire(objectIds: string[], background?: false): Promise<string>;
  acquire(objectIds: string[], background: true): Promise<string | undefined>;
  async acquire(objectIds: string[], background = false) {
    this.current();
    if (this.localEditingAllowed) {
      if (this.localAction || !objectIds.length) throw new Error('Finish the current local action first.');
      this.localAction = `local-${crypto.randomUUID()}`; this.reservedObjects = new Set(objectIds); this.createdObjects.clear();
      return this.localAction;
    }
    if (!this.connected) throw new Error('Live source unavailable');
    const connection = this.connectionId;
    const result = await this.request('reserve', { connectionId: connection, objectIds, ...(background ? { background: true } : {}) });
    if (!this.connected || connection !== this.connectionId) throw new Error('Editing response is stale. Try the action again.');
    if (background && result.busy === true) return undefined;
    if (typeof result.token !== 'string') throw new Error('Invalid reservation');
    this.reservation = result.token; this.reservedObjects = new Set(objectIds);
    return result.token;
  }
  async narrow(token: string, ids: string[]) {
    this.current();
    if (this.actionId !== token || !ids.length || ids.some(id => !this.allowsObject(id))) throw new Error('Reservation changed.');
    if (!this.isLocalAction(token)) await this.request('narrow', { connectionId: this.connectionId, token, objectIds: ids });
    this.current();
    if (this.actionId !== token) throw new Error('Reservation changed.');
    this.reservedObjects = new Set(ids); this.createdObjects.clear();
  }
  async release(token: string) {
    if (this.localAction === token) {
      try { await this.options.preserveLocal!(); }
      finally { if (this.localAction === token) { this.localAction = undefined; this.reservedObjects.clear(); this.createdObjects.clear(); } }
      return;
    }
    if (this.connected) await this.request('release', { connectionId: this.connectionId, token });
    if (this.reservation === token) { this.reservation = undefined; this.reservedObjects.clear(); this.createdObjects.clear(); }
  }
  async authorizeHistory(actionId: string): Promise<boolean> {
    if (!this.connected || !this.reservation) throw new Error('History needs fresh editing access.');
    const connection = this.connectionId; const token = this.reservation;
    const fragments = this.recoveredActions.get(actionId);
    if (fragments === null) throw new Error('This recovered history action has too many fragments. Your current canvas is unchanged.');
    const result = await this.request('history', { connectionId: connection, token, actionId, ...(fragments ? { recoveredActionIds: [...fragments] } : {}) });
    if (!this.connected || connection !== this.connectionId || token !== this.reservation) throw new Error('History response is stale. Try the action again.');
    if (typeof result.eligible !== 'boolean') throw new Error('Invalid history authorization');
    return result.eligible;
  }
  private disposal: Promise<void> = Promise.resolve();
  dispose(): Promise<void> {
    if (this.controller.signal.aborted) return this.disposal;
    const connection = this.connectionId;
    this.controller.abort(); this.clearComments(); this.publishPresence({ state: 'error', participants: [] }); this.options.signal?.removeEventListener('abort', this.abort);
    this.connectionChanged('disconnected');
    if (typeof window !== 'undefined') window.removeEventListener('pagehide', this.abort);
    if (connection) {
      // Aborting a long poll does not reliably close its server connection in
      // every browser/proxy. Retire only this original session, even on pagehide.
      // This cleanup never applies a response to a newer runtime.
      try {
        this.disposal = (this.options.disconnectFetch ?? this.options.fetch ?? fetch)(`/api/boards/${encodeURIComponent(this.options.boardId)}/live/disconnect`, {
          method: 'POST', credentials: 'same-origin', cache: 'no-store', keepalive: true, signal: AbortSignal.timeout(3000),
          headers: { 'Content-Type': 'application/json', 'X-Dali-Account': this.options.accountId, 'X-Dali-Request': '1', ...(this.epoch ? { 'X-Dali-Recovery-Epoch': this.epoch } : {}) },
          body: JSON.stringify({ connectionId: connection }),
        }).then(() => {}, () => {});
      } catch { /* Transport expiry remains the fallback when cleanup cannot be sent. */ }
    }
    return this.disposal;
  }
}
