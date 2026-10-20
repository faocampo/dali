import type { CollaborationBroker, LiveConnection } from './reservations.js';
export type PresenceIdentity = { name: string; role: 'owner' | 'editor' | 'viewer' };
export type CameraSnapshot = { centerX: number; centerY: number; width: number; height: number; zoom: number; sequence: number; originConnectionId: string };
export type FollowIntent = { requestId: string; intentSequence: number; targetConnectionId: string | null };
export type CameraSession = { connectionId: string; camera: CameraSnapshot | null; targetConnectionId: string | null; independentNavigationRank: number; intentSequence: number; requestId: string | null };
export type PresenceParticipant = PresenceIdentity & { accountId: string; idle: boolean; activity: number; cursor: { x: number; y: number } | null; selection: string[]; cameraSessions: CameraSession[] };
type Activity = { at: number; sequence: number; cursor: PresenceParticipant['cursor']; selection: string[]; session?: CameraSession; cameraSequence?: number };
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const finite = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const sequence = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
/** Connection activity is ephemeral; identity and capability are always resolved by the server. */
export class PresenceRegistry {
  private activity = new Map<string, Activity>();
  private sequence = 0;
  private navigationRank = 0;
  constructor(private broker: CollaborationBroker, private identity: (boardId: string, accountId: string) => PresenceIdentity | undefined, private now: () => number, private identities?: (boardId: string, accountIds: string[]) => Map<string, PresenceIdentity>) {}
  update(connection: LiveConnection, input: unknown) {
    if (!record(input) || Object.keys(input).some(key => !['cursor', 'selection', 'camera', 'follow'].includes(key))) throw new Error('Invalid presence');
    const previous = this.activity.get(connection.id);
    const { cursor = previous?.cursor ?? null, selection = previous?.selection ?? [], camera, follow } = input;
    if (cursor !== null && (typeof cursor !== 'object' || Array.isArray(cursor) || Object.keys(cursor).sort().join(',') !== 'x,y' ||
      !Object.values(cursor).every(value => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= 10_000_000))) throw new Error('Invalid cursor');
    if (!Array.isArray(selection) || selection.length > 128 || selection.some(id => typeof id !== 'string' || !id || id.length > 256) || new Set(selection).size !== selection.length) throw new Error('Invalid selection');
    if ('camera' in input && (!record(camera) || Object.keys(camera).sort().join(',') !== 'centerX,centerY,height,sequence,width,zoom' ||
      !finite(camera.centerX, -10_000_000, 10_000_000) || !finite(camera.centerY, -10_000_000, 10_000_000) ||
      !finite(camera.width, Number.MIN_VALUE, 20_000_000) || !finite(camera.height, Number.MIN_VALUE, 20_000_000) ||
      !finite(camera.zoom, 0.1, 6) || !sequence(camera.sequence))) throw new Error('Invalid camera');
    if ('follow' in input && (!record(follow) || Object.keys(follow).sort().join(',') !== 'intentSequence,requestId,targetConnectionId' ||
      typeof follow.requestId !== 'string' || !follow.requestId.length || follow.requestId.length > 256 || !sequence(follow.intentSequence) ||
      (follow.targetConnectionId !== null && (typeof follow.targetConnectionId !== 'string' || !follow.targetConnectionId.length || follow.targetConnectionId.length > 256)))) throw new Error('Invalid follow');
    const identity = this.identity(connection.boardId, connection.accountId); if (!identity) throw new Error('Access changed');
    if (this.broker.find(connection.id, connection.boardId, connection.accountId) !== connection) throw new Error('Connection expired');
    // Reconcile expiry and authorization before validating the entire proposed edge.
    this.roster(connection.boardId);
    const current = this.activity.get(connection.id);
    const intent = follow as FollowIntent | undefined;
    const newerIntent = intent && intent.intentSequence > (current?.session?.intentSequence ?? -1);
    if (newerIntent && intent.targetConnectionId !== null) {
      const target = this.broker.list().find(item => item.id === intent.targetConnectionId && item.boardId === connection.boardId);
      if (!target || !this.identity(target.boardId, target.accountId)) throw new Error('Follow target unavailable');
      const visited = new Set([connection.id]);
      let next: string | null = target.id;
      while (next !== null) {
        if (visited.has(next)) throw new Error('Follow cycle');
        visited.add(next);
        next = this.activity.get(next)?.session?.targetConnectionId ?? null;
      }
    }
    this.broker.touch(connection);
    let session = current?.session && { ...current.session };
    if (camera || intent) session ??= { connectionId: connection.id, camera: null, targetConnectionId: null, independentNavigationRank: 0, intentSequence: -1, requestId: null };
    if (session && newerIntent) Object.assign(session, intent);
    const snapshot = camera as Omit<CameraSnapshot, 'originConnectionId'> | undefined;
    const newerCamera = snapshot && snapshot.sequence > (current?.cameraSequence ?? -1);
    if (session && newerCamera && session.targetConnectionId === null) {
      session.camera = { ...snapshot, originConnectionId: connection.id };
      session.independentNavigationRank = ++this.navigationRank;
    }
    this.activity.set(connection.id, { at: this.now(), sequence: ++this.sequence, session,
      cameraSequence: newerCamera ? snapshot.sequence : current?.cameraSequence,
      cursor: identity.role === 'viewer' ? null : cursor as PresenceParticipant['cursor'], selection: identity.role === 'viewer' ? [] : [...selection] });
  }
  roster(boardId: string): PresenceParticipant[] {
    const connections = this.broker.list(); const active = new Set(connections.map(connection => connection.id));
    for (const id of this.activity.keys()) if (!active.has(id)) this.activity.delete(id);
    const boardConnections = connections.filter(connection => connection.boardId === boardId);
    const identities = this.identities?.(boardId, [...new Set(boardConnections.map(connection => connection.accountId))]);
    const authorized = new Map<string, PresenceIdentity>();
    for (const connection of boardConnections) {
      const identity = identities ? identities.get(connection.accountId) : this.identity(boardId, connection.accountId);
      if (identity) authorized.set(connection.id, identity);
      else { this.broker.disconnect(connection); this.activity.delete(connection.id); }
    }
    for (const connection of boardConnections) {
      const session = this.activity.get(connection.id)?.session;
      if (session?.targetConnectionId && !authorized.has(session.targetConnectionId)) session.targetConnectionId = null;
    }
    const resolveCamera = (id: string): CameraSnapshot | null => {
      const visited = new Set<string>();
      let session = this.activity.get(id)?.session;
      while (session?.targetConnectionId) {
        if (visited.has(session.connectionId)) return null;
        visited.add(session.connectionId);
        session = this.activity.get(session.targetConnectionId)?.session;
      }
      return session?.camera ?? null;
    };
    const people = new Map<string, PresenceParticipant>();
    for (const connection of boardConnections) {
      const identity = authorized.get(connection.id);
      if (!identity) continue;
      let activity = this.activity.get(connection.id);
      if (!activity) { activity = { at: this.now(), sequence: 0, cursor: null, selection: [] }; this.activity.set(connection.id, activity); }
      activity.session ??= { connectionId: connection.id, camera: null, targetConnectionId: null, independentNavigationRank: 0, intentSequence: -1, requestId: null };
      const previous = people.get(connection.accountId);
      const cameraSessions = previous?.cameraSessions ?? [];
      if (activity.session) {
        activity.session.camera = resolveCamera(connection.id);
        cameraSessions.push({ ...activity.session, camera: activity.session.camera && { ...activity.session.camera } });
      }
      if (previous && previous.activity > activity.sequence) continue;
      people.set(connection.accountId, { accountId: connection.accountId, name: identity.name.trim() || 'Participant', role: identity.role,
        idle: this.now() - activity.at >= 30_000, activity: activity.sequence,
        cursor: identity.role === 'viewer' ? null : activity.cursor, selection: identity.role === 'viewer' ? [] : activity.selection, cameraSessions });
    }
    return [...people.values()].sort((a, b) => a.accountId.localeCompare(b.accountId));
  }
}
