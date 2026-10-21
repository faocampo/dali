import type { CameraSnapshot, FollowIntent, PresenceParticipant } from '../../../server/boards/presence';
import type { EditorHost } from '@blocksuite/affine/std';
import type { GfxController } from '@blocksuite/affine/std/gfx';
export type { CameraSnapshot };
type Viewport = { width: number; height: number; viewScale: number; minZoom: number; maxZoom: number; setViewport(zoom: number, center: number[], smooth: boolean): void };
type Target = { connectionId: string; name: string; accountId?: string; camera?: CameraSnapshot | null };
export type FollowView = { boardId?: string; targetConnectionId: string | null; name: string; pending: boolean; message?: string };
type Options = {
  viewport: Viewport; boardId?: string; connectionId?: string; isCurrent(): boolean;
  publish(value: { camera: Omit<CameraSnapshot, 'originConnectionId'> }): Promise<void>;
  sendIntent?(intent: FollowIntent): Promise<void>;
  readCamera?(): Omit<CameraSnapshot, 'originConnectionId' | 'sequence'>;
};
let session: ReturnType<typeof createSession> | undefined;
let view: FollowView | null = null;
const listeners = new Set<() => void>();
const emit = (next: FollowView | null) => { view = next; listeners.forEach(fn => fn()); };
export const getFollow = () => view;
export const subscribeFollow = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export function installFollow(options: Options) {
  session?.dispose();
  const next = createSession(options); session = next;
  return () => { next.dispose(); if (session === next) session = undefined; };
}
export const startFollowing = (target: Target) => session?.start(target);
export const stopFollowing = () => session?.stop();
export const applyFollowCamera = (camera: CameraSnapshot) => session?.apply(camera);
export const resizeFollowCamera = () => session?.resize();
export const publishLocalCamera = () => session?.queue();
export const updateFollowParticipants = (people: PresenceParticipant[]) => session?.refresh(people);
export const followConnectionLost = () => session?.disconnect();
let presentationNavigation: (() => boolean) | undefined;
export function onPresentationManualNavigation(handler: () => boolean) {
  presentationNavigation = handler;
  return () => { if (presentationNavigation === handler) presentationNavigation = undefined; };
}
export function beforeManualCanvasNavigation() {
  if (presentationNavigation?.()) return;
  session?.stop();
}
/** Install after native handlers: the pinned dispatcher prepends newly added
 * handlers. These events have already passed native gesture classification. */
export function installFollowNavigation(host: EditorHost, gfx: GfxController) {
  const navigate = () => { if (!gfx.viewport.locked) beforeManualCanvasNavigation(); };
  const releases = [
    host.std.event.add('wheel', navigate),
    host.std.event.add('pan', navigate),
    host.std.event.add('pinch', navigate),
    host.std.event.add('dragMove', () => {
      if (gfx.tool.currentToolName$.peek() === 'pan') navigate();
    }),
  ];
  // Native hotkeys are scoped to blocks and execute before global dispatcher
  // handlers, so observe their canvas key events during capture.
  const key = (event: KeyboardEvent) => {
    if (gfx.viewport.locked || gfx.selection.editing || event.isComposing ||
      event.composedPath().some(node => node instanceof Element && node.matches('input,textarea,select,[contenteditable="true"],button,[role="dialog"]'))) return;
    const modifier = navigator.platform.includes('Mac') ? event.metaKey : event.ctrlKey;
    const step = modifier && !event.altKey && !event.shiftKey && ['-', '='].includes(event.key);
    const fit = event.altKey && !modifier && !event.shiftKey && ['0', '1', '2'].includes(event.key);
    if (step || (fit && (event.key !== '2' || gfx.selection.selectedElements.length > 0))) navigate();
  };
  host.addEventListener('keydown', key, true);
  return () => { releases.forEach(release => release()); host.removeEventListener('keydown', key, true); };
}
function createSession(options: Options) {
  let disposed = false, target: Target | undefined, accepted = false, intentSequence = 0;
  let latest: CameraSnapshot | undefined, applied = '', queued = true, sending = false, cameraSequence = 0, lastSent = '';
  const valid = () => !disposed && options.isCurrent();
  const state = (message?: string) => {
    if (!disposed) emit({ boardId: options.boardId, targetConnectionId: target?.connectionId ?? null,
      name: target?.name ?? '', pending: !!target && !latest, message });
  };
  const command = (connectionId: string | null) => {
    const sequence = ++intentSequence;
    const promise = options.sendIntent?.({ requestId: crypto.randomUUID(), intentSequence: sequence, targetConnectionId: connectionId });
    return { sequence, promise };
  };
  const apply = (camera: CameraSnapshot, force = false) => {
    if (!valid() || !target || !accepted) return;
    const key = `${camera.originConnectionId}:${camera.sequence}`;
    if (!force && applied === key) return;
    const { width, height, viewScale, minZoom, maxZoom } = options.viewport;
    if (![width, height, viewScale, camera.width, camera.height].every(n => Number.isFinite(n) && n > 0)) return;
    if (!Number.isFinite(camera.centerX) || !Number.isFinite(camera.centerY)) return;
    latest = camera; applied = key;
    options.viewport.setViewport(Math.max(minZoom, Math.min(maxZoom, width / viewScale / camera.width, height / viewScale / camera.height)), [camera.centerX, camera.centerY], false);
    if (view?.pending) state();
  };
  const stop = (message?: string) => {
    if (disposed || !target) return;
    target = undefined; accepted = false; latest = undefined; applied = ''; queued = true;
    state(message);
    if (valid()) {
      const { promise } = command(null);
      void promise?.catch(() => { /* Local detachment remains immediate; transport handles authority loss. */ });
    } else ++intentSequence;
  };
  const start = (next: Target) => {
    if (!valid()) return Promise.resolve(false);
    target = next; accepted = false; latest = undefined; applied = ''; queued = false; state();
    const { sequence, promise } = command(next.connectionId);
    const activate = () => {
      if (!valid() || sequence !== intentSequence || target !== next) return false;
      accepted = true;
      if (next.camera) apply(next.camera);
      return true;
    };
    if (promise) return promise.then(activate).catch(() => {
      if (!valid() || sequence !== intentSequence) return false;
      stop("This participant's view is unavailable. Try following them again.");
      return false;
    });
    return Promise.resolve(activate());
  };
  const refresh = (people: PresenceParticipant[]) => {
    if (!valid() || !target) return;
    const person = people.find(p => p.cameraSessions?.some(s => s.connectionId === target!.connectionId));
    const source = person?.cameraSessions.find(s => s.connectionId === target!.connectionId);
    if (!source) {
      const stillPresent = people.some(p => p.accountId === target?.accountId);
      stop(stillPresent ? "This participant's view is unavailable. Try following them again." : `${target.name} left the board. You are navigating independently.`);
      return;
    }
    const own = people.flatMap(person => person.cameraSessions).find(item => item.connectionId === options.connectionId);
    if (accepted && own && own.intentSequence >= intentSequence && own.targetConnectionId === null) {
      stop("This participant's view is unavailable. Try following them again.");
      return;
    }
    if (source.camera) apply(source.camera);
  };
  const timer = setInterval(() => {
    if (!valid() || target || !queued || sending || !options.readCamera) return;
    const camera = options.readCamera();
    if (![camera.width, camera.height, camera.zoom].every(n => Number.isFinite(n) && n > 0)) return;
    const encoded = JSON.stringify(camera);
    queued = false; if (encoded === lastSent) return;
    sending = true;
    void options.publish({ camera: { ...camera, sequence: ++cameraSequence } }).then(() => {
      if (valid()) lastSent = encoded;
    }).catch(() => { if (valid()) queued = true; }).finally(() => { sending = false; });
  }, 100);
  state();
  return { start, stop, apply, refresh, resize: () => { if (latest) apply(latest, true); }, queue: () => { if (!target) queued = true; },
    disconnect: () => {
      const following = !!target;
      ++intentSequence; target = undefined; accepted = false; latest = undefined; applied = ''; queued = false;
      if (following) state('Following stopped because the connection was lost. Reconnect, then choose whom to follow.');
    },
    dispose: () => { disposed = true; ++intentSequence; clearInterval(timer); emit(null); } };
}
