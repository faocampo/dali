import { FollowRegistry } from "./follow.js";
import type { CollaborationBroker, LiveConnection } from './reservations.js';
export type PresenceIdentity = { name: string; role: 'owner' | 'editor' | 'viewer' };
export type CameraSnapshot = { centerX: number; centerY: number; width: number; height: number; zoom: number; sequence: number; originConnectionId: string };
export type FollowIntent = { requestId: string; intentSequence: number; targetConnectionId: string | null };
export type CameraSession = { connectionId: string; camera: CameraSnapshot | null; targetConnectionId: string | null; independentNavigationRank: number; intentSequence: number; requestId: string | null };
export type PresenceParticipant = PresenceIdentity & { accountId: string; idle: boolean; activity: number; cursor: { x: number; y: number } | null; selection: string[]; cameraSessions: CameraSession[] };
type Activity = { at: number; sequence: number; cursor: PresenceParticipant['cursor']; selection: string[] };
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const finite = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const sequence = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
/** Connection activity is ephemeral; identity and capability are always resolved by the server. */
export class PresenceRegistry {
  private activity = new Map<string, Activity>();
  private sequence = 0;
  private follow = new FollowRegistry();
  constructor(private broker: CollaborationBroker, private identity: (boardId: string, accountId: string) => PresenceIdentity | undefined, private now: () => number, private identities?: (boardId: string, accountIds: string[]) => Map<string, PresenceIdentity>) {
    broker.subscribeDisconnect(connection => { this.follow.retireConnection(connection); this.activity.delete(connection.id); });
  }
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
    if (follow) this.follow.setTarget(connection, follow as FollowIntent, this.broker.list());
    if (camera) this.follow.updateCamera(connection, camera as Omit<CameraSnapshot, 'originConnectionId'>);
    this.broker.touch(connection);
    this.activity.set(connection.id, { at: this.now(), sequence: ++this.sequence,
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
    const people = new Map<string, PresenceParticipant>();
    for (const connection of boardConnections) {
      const identity = authorized.get(connection.id);
      if (!identity) continue;
      let activity = this.activity.get(connection.id);
      if (!activity) { activity = { at: this.now(), sequence: 0, cursor: null, selection: [] }; this.activity.set(connection.id, activity); }
      const previous = people.get(connection.accountId);
      const cameraSessions = previous?.cameraSessions ?? [];
      cameraSessions.push(this.follow.snapshot(connection));
      if (previous && previous.activity > activity.sequence) continue;
      people.set(connection.accountId, { accountId: connection.accountId, name: identity.name.trim() || 'Participant', role: identity.role,
        idle: this.now() - activity.at >= 30_000, activity: activity.sequence,
        cursor: identity.role === 'viewer' ? null : activity.cursor, selection: identity.role === 'viewer' ? [] : activity.selection, cameraSessions });
    }
    return [...people.values()].sort((a, b) => a.accountId.localeCompare(b.accountId));
  }
}
