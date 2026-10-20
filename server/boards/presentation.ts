import { randomUUID } from 'node:crypto';
import type { CollaborationBroker, LiveConnection } from './reservations.js';

export type PresentationClaim = Readonly<{ boardId: string; ownerConnectionId: string; presentationId: string; attemptId: string; state: 'provisional' | 'active'; expiresAt: number }>;
export type PresentationSnapshot = { active: PresentationClaim | null; version: number; enrollments: { connectionId: string; presentationId: string }[] };
export class PresentationRegistry {
  private claims = new Map<string, PresentationClaim>();
  private attempts = new Map<LiveConnection, Set<string>>();
  private retired = new Map<LiveConnection, Set<string>>();
  private joined = new Map<LiveConnection, { presentationId: string; attemptId?: string }>();
  private revision = 0;
  private unsubscribe: () => void;
  constructor(private broker: CollaborationBroker, private eligible: (connection: LiveConnection) => 'owner' | 'editor' | 'viewer' | undefined, private now: () => number) {
    this.unsubscribe = broker.subscribeDisconnect(connection => {
      const claim = this.claims.get(connection.boardId);
      if (claim?.ownerConnectionId === connection.id) this.retire(claim);
      if (this.joined.delete(connection)) this.revision++;
      this.attempts.delete(connection); this.retired.delete(connection);
    });
  }
  private require(connection: LiveConnection, write = false) {
    // Failed confirmation must also retire the provisional ownership; restoring
    // the role later cannot revive an attempt rejected under lost authority.
    this.prune(connection.boardId);
    const role = this.eligible(connection);
    if (this.broker.find(connection.id, connection.boardId, connection.accountId) !== connection || !role || (write && role === 'viewer')) throw new Error('PRESENTATION_DENIED');
  }
  private remember(connection: LiveConnection, attempt: string) {
    const attempts = this.attempts.get(connection) ?? new Set<string>();
    if (!attempts.has(attempt) && attempts.size >= 64) throw new Error('PRESENTATION_ATTEMPT_LIMIT');
    attempts.add(attempt); this.attempts.set(connection, attempts);
  }
  private retire(claim: PresentationClaim) {
    if (this.claims.get(claim.boardId) !== claim) return;
    this.claims.delete(claim.boardId);
    const connection = this.broker.list().find(item => item.id === claim.ownerConnectionId);
    if (connection) { const retired = this.retired.get(connection) ?? new Set<string>(); retired.add(claim.attemptId); this.retired.set(connection, retired); }
    for (const [connection, enrollment] of this.joined) if (enrollment.presentationId === claim.presentationId) this.joined.delete(connection);
    this.revision++;
  }
  private prune(boardId: string) {
    const claim = this.claims.get(boardId); if (!claim) return;
    const owner = this.broker.list().find(item => item.id === claim.ownerConnectionId);
    const role = owner && this.eligible(owner);
    if (!owner || !role || role === 'viewer' || (claim.state === 'provisional' && this.now() >= claim.expiresAt)) this.retire(claim);
  }
  start(connection: LiveConnection, attemptId: string): PresentationClaim {
    this.require(connection, true); this.prune(connection.boardId); this.remember(connection, attemptId);
    if (this.retired.get(connection)?.has(attemptId)) throw new Error('PRESENTATION_RETIRED');
    const prior = this.claims.get(connection.boardId);
    if (prior?.ownerConnectionId === connection.id && prior.attemptId === attemptId) return prior;
    if (prior) throw new Error('PRESENTATION_CONFLICT');
    const claim: PresentationClaim = Object.freeze({ boardId: connection.boardId, ownerConnectionId: connection.id, attemptId, presentationId: randomUUID(), state: 'provisional', expiresAt: this.now() + 15000 });
    this.claims.set(connection.boardId, claim); this.revision++; return claim;
  }
  confirm(connection: LiveConnection, attemptId: string, presentationId: string): PresentationClaim {
    this.require(connection, true); this.prune(connection.boardId);
    const claim = this.claims.get(connection.boardId);
    if (!claim || claim.ownerConnectionId !== connection.id || claim.attemptId !== attemptId || claim.presentationId !== presentationId) throw new Error('PRESENTATION_ENDED');
    if (claim.state === 'active') return claim;
    const active = Object.freeze({ ...claim, state: 'active' as const });
    this.claims.set(connection.boardId, active); this.revision++; return active;
  }
  cancel(connection: LiveConnection, attemptId: string) {
    this.require(connection); this.remember(connection, attemptId);
    const retired = this.retired.get(connection) ?? new Set<string>(); retired.add(attemptId); this.retired.set(connection, retired);
    if (this.joined.get(connection)?.attemptId === attemptId) { this.joined.delete(connection); this.revision++; }
    const claim = this.claims.get(connection.boardId);
    if (claim?.ownerConnectionId === connection.id && claim.attemptId === attemptId) this.retire(claim);
  }
  stop(connection: LiveConnection, attemptId: string, presentationId: string) {
    this.require(connection);
    const claim = this.claims.get(connection.boardId);
    if (claim?.ownerConnectionId === connection.id && claim.attemptId === attemptId && claim.presentationId === presentationId) this.cancel(connection, attemptId);
  }
  join(connection: LiveConnection, presentationId: string, attemptId?: string): PresentationClaim {
    this.require(connection); const claim = this.snapshot(connection.boardId);
    if (attemptId) {
      this.remember(connection, attemptId);
      if (this.retired.get(connection)?.has(attemptId)) throw new Error('PRESENTATION_RETIRED');
    }
    if (!claim || claim.presentationId !== presentationId || claim.ownerConnectionId === connection.id) throw new Error('PRESENTATION_ENDED');
    const prior = this.joined.get(connection);
    if (prior?.presentationId !== presentationId || prior.attemptId !== attemptId) { this.joined.set(connection, { presentationId, attemptId }); this.revision++; }
    return claim;
  }
  leave(connection: LiveConnection, presentationId: string, attemptId?: string) {
    this.require(connection);
    const enrollment = this.joined.get(connection);
    if (enrollment?.presentationId === presentationId && enrollment.attemptId === attemptId) { this.joined.delete(connection); this.revision++; }
  }
  snapshot(boardId: string): PresentationClaim | null {
    this.prune(boardId); const claim = this.claims.get(boardId);
    return claim?.state === 'active' ? claim : null;
  }
  delivery(boardId: string): PresentationSnapshot {
    const active = this.snapshot(boardId);
    for (const [connection] of this.joined) {
      if (connection.boardId === boardId && (!this.eligible(connection) ||
          this.broker.find(connection.id, boardId, connection.accountId) !== connection)) {
        this.joined.delete(connection); this.revision++;
      }
    }
    return { active, version: this.revision, enrollments: [...this.joined].filter(([connection]) => connection.boardId === boardId).map(([connection, enrollment]) => ({ connectionId: connection.id, presentationId: enrollment.presentationId })) };
  }
  dispose() { this.unsubscribe(); this.claims.clear(); this.joined.clear(); this.attempts.clear(); this.retired.clear(); }
}
