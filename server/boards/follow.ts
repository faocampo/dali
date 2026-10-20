import type { LiveConnection } from './reservations.js';
import type { CameraSession, CameraSnapshot, FollowIntent } from './presence.js';

/** One ephemeral camera and edge per live connection. Graph mutations are synchronous. */
export class FollowRegistry {
  private states = new Map<string, { connection: LiveConnection; session: CameraSession; cameraSequence: number }>();
  private ranks = new Map<string, number>();
  private state(connection: LiveConnection) {
    let state = this.states.get(connection.id);
    if (!state) {
      state = { connection, cameraSequence: -1, session: { connectionId: connection.id, camera: null,
        targetConnectionId: null, independentNavigationRank: 0, intentSequence: -1, requestId: null } };
      this.states.set(connection.id, state);
    }
    return state;
  }
  setTarget(connection: LiveConnection, intent: FollowIntent, live: LiveConnection[]) {
    const current = this.state(connection);
    if (intent.intentSequence <= current.session.intentSequence) return;
    const allowed = new Set(live.filter(item => item.boardId === connection.boardId).map(item => item.id));
    let next = intent.targetConnectionId;
    const visited = new Set([connection.id]);
    while (next !== null) {
      if (!allowed.has(next)) throw new Error('Follow target unavailable');
      if (visited.has(next)) throw new Error('Follow cycle');
      visited.add(next);
      next = this.states.get(next)?.session.targetConnectionId ?? null;
    }
    // Capture the final canonical rectangle before changing the edge.
    current.session.camera = this.snapshot(connection).camera;
    Object.assign(current.session, intent);
  }
  updateCamera(connection: LiveConnection, camera: Omit<CameraSnapshot, 'originConnectionId'>) {
    const state = this.state(connection);
    if (camera.sequence <= state.cameraSequence) return;
    state.cameraSequence = camera.sequence;
    if (state.session.targetConnectionId !== null) return;
    const previous = state.session.camera;
    state.session.camera = { ...camera, originConnectionId: connection.id };
    // A size-only resize updates framing, but cannot steal account-tab selection.
    if (!previous || previous.centerX !== camera.centerX || previous.centerY !== camera.centerY || previous.zoom !== camera.zoom) {
      const rank = (this.ranks.get(connection.boardId) ?? 0) + 1;
      this.ranks.set(connection.boardId, rank);
      state.session.independentNavigationRank = rank;
    }
  }
  snapshot(connection: LiveConnection): CameraSession {
    const state = this.state(connection);
    let source = state;
    const visited = new Set<string>();
    while (source.session.targetConnectionId) {
      if (visited.has(source.connection.id)) throw new Error('Follow cycle');
      visited.add(source.connection.id);
      const next = this.states.get(source.session.targetConnectionId);
      if (!next) return { ...state.session, camera: null };
      source = next;
    }
    return { ...state.session, camera: source.session.camera && { ...source.session.camera } };
  }
  retireConnection(connection: LiveConnection) {
    const retired = this.states.get(connection.id);
    if (retired && retired.connection !== connection) return;
    // Resolve all dependent cameras before removing any edge.
    const affected = [...this.states.values()].filter(state => {
      let next = state.session.targetConnectionId;
      while (next) {
        if (next === connection.id) return true;
        next = this.states.get(next)?.session.targetConnectionId ?? null;
      }
      return false;
    }).map(state => ({ state, camera: this.snapshot(state.connection).camera }));
    for (const { state, camera } of affected) { state.session.camera = camera; state.session.targetConnectionId = null; }
    this.states.delete(connection.id);
    if (![...this.states.values()].some(state => state.connection.boardId === connection.boardId)) this.ranks.delete(connection.boardId);
  }
}
