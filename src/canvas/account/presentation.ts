export type FullscreenAdapter = { request(): Promise<void>; exit(): Promise<void>; current(): object | null; subscribe(listener: () => void): () => void };
type Claim = { presentationId: string; ownerConnectionId: string };
export type PresentationView = { state: 'idle' | 'starting' | 'joining' | 'presenting' | 'joined' | 'error' | 'exit-recovery'; root: object; boardId?: string; name?: string; message?: string; suspended: boolean; canStart?: boolean; canRetry?: boolean; invitation?: { id: string; name: string } };
type Options = {
  fullscreen: FullscreenAdapter; root: object; boardId?: string; isCurrent(): boolean; canWrite(): boolean; finishEditing(): Promise<void>;
  admit(kind: 'start' | 'join', id: string | undefined, attemptId: string): Promise<Claim>;
  confirm(id: string, attemptId: string): Promise<void>;
  release(id: string, kind?: 'start' | 'join', attemptId?: string): Promise<void>;
  cancelAttempt?(attemptId: string): Promise<void>;
  inhibit(active: boolean): void;
  nextAttemptId?(): string;
  activated?(kind: 'start' | 'join', claim: Claim): void | Promise<boolean | void>;
  detached?(): void;
};
const listeners = new Set<() => void>();
// Ownership spans controller replacement as well as attempts on the same root.
const rootOwners = new WeakMap<object, object>();
const exitingRoots = new WeakSet<object>();
type Controller = { start(): Promise<void>; join(id: string): Promise<void>; cancel(): void; leave(reason?: 'connection-lost' | 'permission-lost'): void; exit(): void; retry(): Promise<void> | undefined; get(): PresentationView; update(next: Pick<PresentationView, 'canStart' | 'invitation' | 'name'>): void; reconcile(activeId: string | undefined): void; dispose(): void };
let installed: Controller | undefined;
let view: PresentationView | null = null;
export const getPresentation = () => view;
export const subscribePresentation = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const startPresenting = () => installed?.start();
export const joinPresentation = (id: string) => installed?.join(id);
export const leavePresentation = () => installed?.leave();
export const cancelPresentation = () => installed?.cancel();
export const retryPresentation = () => installed?.retry();
export const exitPresentationFullscreen = () => installed?.exit();

/** Fullscreen activation is called in the initiating event, before any await. */
export function installPresentation(options: Options): Controller {
  installed?.dispose();
  type Attempt = { id: string; kind: 'start' | 'join'; target?: string; claim?: Claim; retired: boolean; entered: boolean; activated?: boolean };
  let attempt: Attempt | undefined, disposed = false;
  let exiting: Promise<void> | undefined;
  let retry: { kind: 'start' | 'join'; target?: string } | undefined;
  let outcome: { state: 'idle' | 'error'; message?: string } = { state: 'idle' };
  let state: PresentationView = { state: 'idle', root: options.root, boardId: options.boardId, suspended: false };
  const emit = (next: Partial<PresentationView>) => {
    state = { ...state, ...next }; if (disposed) return;
    state.canRetry = state.state === 'error' && !!retry && options.isCurrent() &&
      (retry.kind === 'start' ? options.canWrite() && !state.invitation : retry.target === state.invitation?.id);
    view = state; listeners.forEach(fn => fn());
  };
  const current = (a: Attempt) => !disposed && options.isCurrent() && attempt === a && !a.retired;
  const exit = (owner = attempt) => {
    if (!owner || rootOwners.get(options.root) !== owner || exiting) return;
    if (options.fullscreen.current() !== options.root) { emit({ message: undefined, ...outcome, suspended: false }); return; }
    emit({ state: 'exit-recovery', suspended: false, name: undefined, message: undefined });
    const reportExitFailure = () => {
      if (rootOwners.get(options.root) === owner && options.fullscreen.current() === options.root && state.state === 'exit-recovery')
        emit({ message: 'Full screen is still open.' });
    };
    try {
      exitingRoots.add(options.root);
      exiting = options.fullscreen.exit().then(() => {
        if (rootOwners.get(options.root) === owner && options.fullscreen.current() !== options.root && state.state === 'exit-recovery') emit({ message: undefined, ...outcome });
        else reportExitFailure();
      }).catch(reportExitFailure).finally(() => { exiting = undefined; exitingRoots.delete(options.root); });
    } catch { exitingRoots.delete(options.root); reportExitFailure(); }
  };
  const retire = (a = attempt) => {
    if (!a || a !== attempt || a.retired) return;
    a.retired = true;
    options.inhibit(false);
    if (a.activated) options.detached?.();
    if (a.claim) void options.release(a.claim.presentationId, a.kind, a.id).catch(() => {});
    void options.cancelAttempt?.(a.id).catch(() => {});
    emit({ message: undefined, ...outcome, suspended: false, name: undefined }); exit(a);
  };
  const enter = async (kind: 'start' | 'join', target?: string) => {
    if (disposed || !options.isCurrent() || exitingRoots.has(options.root) || (attempt && !attempt.retired) || state.state === 'exit-recovery' || (kind === 'start' && !options.canWrite())) return;
    const a: Attempt = { id: options.nextAttemptId?.() ?? crypto.randomUUID(), kind, target, retired: false, entered: false };
    attempt = a; rootOwners.set(options.root, a); retry = { kind, target };
    outcome = { state: 'idle' };
    emit({ state: kind === 'start' ? 'starting' : 'joining', message: undefined, suspended: false,
      name: kind === 'join' && state.invitation?.id === target ? state.invitation?.name : state.name });
    let requested: Promise<void>;
    try { requested = options.fullscreen.request(); }
    catch { retry = undefined; emit({ state: 'error', message: 'This browser cannot enter full screen. Use a browser that supports full screen to present or join.' }); a.retired = true; return; }
    let stage = 'fullscreen';
    try {
      await requested;
      if (!current(a)) { exit(a); return; }
      a.entered = options.fullscreen.current() === options.root;
      stage = 'editing';
      await options.finishEditing();
      if (!current(a)) return;
      if (options.fullscreen.current() !== options.root) throw new Error('Fullscreen lost');
      options.inhibit(true); emit({ suspended: true });
      stage = 'admission';
      const claim = await options.admit(kind, target, a.id); a.claim = claim;
      if (!current(a) || options.fullscreen.current() !== options.root) {
        void options.release(claim.presentationId, kind, a.id).catch(() => {}); if (current(a)) retire(a); return;
      }
      if (kind === 'start') await options.confirm(claim.presentationId, a.id);
      if (!current(a) || options.fullscreen.current() !== options.root) { retire(a); return; }
      // Entry still finishes pending edits before admission. Once accepted,
      // the presenter edits through normal reservations and acknowledgments;
      // joined participants keep their viewing-only presentation session.
      options.inhibit(kind === 'join');
      a.activated = true;
      const activated = await options.activated?.(kind, claim);
      if (!current(a)) return;
      if (activated === false || options.fullscreen.current() !== options.root) throw new Error('Camera admission failed');
      emit({ state: kind === 'start' ? 'presenting' : 'joined', suspended: true });
    } catch (error) {
      if (!current(a)) return;
      const code = (error as { code?: string }).code;
      if (code === 'PRESENTATION_ENDED') retry = undefined;
      const message = stage === 'fullscreen' ? 'Full screen could not start. Allow full screen in your browser, then try again.' :
        code === 'PRESENTATION_ENDED' ? 'This presentation has ended.' :
        code === 'PRESENTATION_CONFLICT' ? `${state.invitation?.name || 'Another participant'} is already presenting. Join their presentation or wait until it ends.` :
        kind === 'start' ? 'Presentation could not start. Check your connection and try again.' : 'The presentation could not be joined. Check your connection and try again.';
      outcome = { state: 'error', message };
      retire(a);
    }
  };
  const unsubscribe = options.fullscreen.subscribe(() => {
    const a = attempt;
    if (a && !a.retired) {
      if (options.fullscreen.current() === options.root) a.entered = true;
      if (!options.isCurrent() || (a.entered && options.fullscreen.current() !== options.root)) retire();
    }
    if (state.state === 'exit-recovery' && options.fullscreen.current() !== options.root) emit({ message: undefined, ...outcome });
  });
  const controller: Controller = {
    start: () => enter('start'), join: (id: string) => enter('join', id), cancel: retire,
    leave: reason => {
      if (reason) outcome = { state: 'idle', message: reason === 'permission-lost' ? 'Your presentation ended because your editing access changed.' : 'Following stopped because the connection was lost. Reconnect, then choose whom to follow.' };
      retire();
    }, exit,
    retry: () => state.canRetry && retry ? enter(retry.kind, retry.target) : undefined,
    get: () => state,
    update: (next: Pick<PresentationView, 'canStart' | 'invitation' | 'name'>) => {
      if (!options.isCurrent()) {
        retry = undefined; retire();
        emit({ canStart: false, name: undefined, invitation: undefined });
      } else emit(state.state === 'exit-recovery' ? { ...next, name: undefined, invitation: undefined } : next);
    },
    reconcile: (activeId: string | undefined) => {
      if (attempt?.claim && ['presenting', 'joined'].includes(state.state) && activeId !== attempt.claim.presentationId) {
        outcome = { state: 'idle', message: 'The presentation ended. You are navigating independently.' };
        retire();
      }
    },
    dispose: () => { retire(); disposed = true; unsubscribe(); if (installed === controller) { installed = undefined; view = null; listeners.forEach(fn => fn()); } },
  };
  installed = controller; emit({}); return controller;
}
