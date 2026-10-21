import { describe, expect, it } from 'vitest';
import { installPresentation } from './presentation';
import { getFollow, installFollow, startFollowing, stopFollowing } from './follow';

describe('linked camera admission', () => {
  for (const cancel of [false, true]) it(`awaits follow admission and fences a late result, canceled=${cancel}`, async () => {
    const root = {}; let actual: object | null = null; let inhibited = false;
    const intent = deferred<void>(); const releases: string[] = []; const moves: number[][] = [];
    const disposeFollow = installFollow({
      isCurrent: () => true, publish: async () => {},
      sendIntent: value => value.targetConnectionId ? intent.promise : Promise.resolve(),
      viewport: { width: 800, height: 600, viewScale: 1, minZoom: 0.1, maxZoom: 6, setViewport: (_zoom, center) => { moves.push(center); } },
    });
    const controller = installPresentation({
      root, isCurrent: () => true, canWrite: () => true,
      fullscreen: { request: async () => { actual = root; }, exit: async () => { actual = null; }, current: () => actual, subscribe: () => () => {} },
      finishEditing: async () => {}, admit: async () => ({ presentationId: 'synthetic', ownerConnectionId: 'owner' }),
      confirm: async () => {}, release: async id => { releases.push(id); }, inhibit: value => { inhibited = value; },
      activated: () => startFollowing({ connectionId: 'owner', name: 'Synthetic Owner', camera: { centerX: 900, centerY: 400, zoom: 1, width: 800, height: 600, sequence: 1, originConnectionId: 'owner' } }),
      detached: stopFollowing,
    });
    try {
      const joining = controller.join('synthetic');
      for (let i = 0; i < 6; i++) await Promise.resolve();
      expect(controller.get().state).toBe('joining'); expect(moves).toEqual([]);
      if (cancel) { controller.cancel(); intent.resolve(); } else intent.reject(new Error('Synthetic camera refusal'));
      await joining;
      for (let i = 0; i < 6; i++) await Promise.resolve();
      expect(controller.get().state).toBe(cancel ? 'idle' : 'error');
      expect(getFollow()?.targetConnectionId).toBeNull(); expect(inhibited).toBe(false);
      expect(releases).toEqual(['synthetic']); expect(actual).toBeNull(); expect(moves).toEqual([]);
    } finally { controller.dispose(); disposeFollow(); }
  });
});

describe('UI recovery outcomes', () => {
  for (const nativeEvent of [false, true]) it(`clears exit recovery after leaving, fullscreen event=${nativeEvent}`, async () => {
    const root = {}; let actual: object | null = root; let changed = () => {};
    let refuse = true;
    const controller = installPresentation({
      root, isCurrent: () => true, canWrite: () => true,
      fullscreen: { request: async () => { actual = root; }, exit: async () => {
        if (refuse) throw new Error('Synthetic exit refusal');
        actual = null; if (nativeEvent) changed();
      }, current: () => actual, subscribe: listener => { changed = listener; return () => {}; } },
      finishEditing: async () => {}, admit: async () => ({ presentationId: 'synthetic', ownerConnectionId: 'owner' }),
      confirm: async () => {}, release: async () => {}, inhibit: () => {},
    });
    try {
      controller.update({ invitation: { id: 'synthetic', name: 'Synthetic Presenter' } });
      await controller.join('synthetic'); controller.leave();
      await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
      expect(controller.get().state).toBe('exit-recovery');
      expect(controller.get().message).toBe('Full screen is still open.');
      controller.update({ invitation: { id: 'synthetic', name: 'Synthetic Presenter' } });
      refuse = false; controller.exit();
      await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
      expect(controller.get().state).toBe('idle'); expect(controller.get().message).toBeUndefined();
      expect(controller.get().invitation?.id).toBe('synthetic');
      expect(controller.get().suspended).toBe(false);
      controller.update({ invitation: { id: 'synthetic', name: 'Synthetic Presenter' } });
      expect(controller.get().message).toBeUndefined();
    } finally { controller.dispose(); }
  });
  for (const [kind, code, message] of [
    ['start', 'PRESENTATION_CONFLICT', 'Synthetic Presenter is already presenting. Join their presentation or wait until it ends.'],
    ['join', 'PRESENTATION_ENDED', 'This presentation has ended.'],
    ['start', 'NETWORK', 'Presentation could not start. Check your connection and try again.'],
    ['join', 'NETWORK', 'The presentation could not be joined. Check your connection and try again.'],
  ] as const) it(`retains ${kind} ${code} copy through asynchronous fullscreen rollback`, async () => {
    const root = {}; let actual: object | null = null;
    const exit = deferred<void>();
    const controller = installPresentation({
      root, isCurrent: () => true, canWrite: () => true,
      fullscreen: { request: async () => { actual = root; }, exit: () => exit.promise.then(() => { actual = null; }), current: () => actual, subscribe: () => () => {} },
      finishEditing: async () => {}, admit: async () => { throw Object.assign(new Error('Synthetic admission failure'), { code }); },
      confirm: async () => {}, release: async () => {}, inhibit: () => {},
    });
    try {
      controller.update({ invitation: { id: 'synthetic', name: 'Synthetic Presenter' } });
      if (kind === 'start') await controller.start(); else await controller.join('synthetic');
      expect(controller.get().state).toBe('exit-recovery');
      exit.resolve(); await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
      expect(controller.get().state).toBe('error'); expect(controller.get().message).toBe(message);
      if (code === 'PRESENTATION_ENDED') expect(controller.get().canRetry).toBe(false);
      controller.update({ invitation: undefined });
      if (kind === 'join') expect(controller.get().canRetry).toBe(false);
    } finally { controller.dispose(); }
  });
  for (const reason of ['connection-lost', 'permission-lost'] as const) it(`retains ${reason} after actual exit settles`, async () => {
    const root = {}; let actual: object | null = root;
    const exit = deferred<void>();
    const controller = installPresentation({
      root, isCurrent: () => true, canWrite: () => true,
      fullscreen: { request: async () => {}, exit: () => exit.promise.then(() => { actual = null; }), current: () => actual, subscribe: () => () => {} },
      finishEditing: async () => {}, admit: async () => ({ presentationId: 'synthetic', ownerConnectionId: 'owner' }),
      confirm: async () => {}, release: async () => {}, inhibit: () => {},
    });
    try {
      await controller.start(); controller.leave(reason);
      expect(controller.get().state).toBe('exit-recovery');
      exit.resolve(); await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
      expect(controller.get().state).toBe('idle');
      expect(controller.get().message).toBe(reason === 'permission-lost'
        ? 'Your presentation ended because your editing access changed.'
        : 'Following stopped because the connection was lost. Reconnect, then choose whom to follow.');
      expect(controller.get().name).toBeUndefined();
    } finally { controller.dispose(); }
  });
});

function deferred<T>() { let resolve!: (value: T) => void; let reject!: (error: Error) => void; const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; }
type View = { state: string; name?: string; invitation?: { id: string; name: string } };
type Controller = { start(): Promise<void>; join(id: string): Promise<void>; cancel(): void; leave(): void; get(): View; update(next: { name?: string; invitation?: { id: string; name: string } }): void; dispose(): void };
type Options = {
  fullscreen: { request(): Promise<void>; exit(): Promise<void>; current(): object | null; subscribe(listener: () => void): () => void };
  root: object; isCurrent(): boolean; canWrite(): boolean; finishEditing(): Promise<void>;
  admit(kind: 'start' | 'join', id?: string): Promise<{ presentationId: string; ownerConnectionId: string }>;
  confirm(id: string): Promise<void>; release(id: string): Promise<void>; inhibit(active: boolean): void;
};
async function setup() {
  const path = './presentation'; let module: { installPresentation(options: Options): Controller } | undefined;
  try { module = await import(/* @vite-ignore */ path); } catch (error) {
    if (!(error instanceof Error) || !/Cannot find module.*\/account\/presentation['"]/.test(error.message)) throw error;
    expect.fail('MISSING CAPABILITY: presentation controller');
  }
  expect(module, 'MISSING CAPABILITY: installPresentation').toHaveProperty('installPresentation');
  const root = {}; let actual: object | null = null; let current = true; let writable = true; let inhibited = false;
  const fullscreen = deferred<void>(), admission = deferred<{ presentationId: string; ownerConnectionId: string }>(), editing = deferred<void>(), exit = deferred<void>();
  const events: string[] = []; const listeners = new Set<() => void>();
  const controller = module!.installPresentation({
    root, isCurrent: () => current, canWrite: () => writable,
    fullscreen: { request: () => { events.push('request'); return fullscreen.promise; }, exit: () => { events.push('exit'); return exit.promise; }, current: () => actual,
      subscribe: listener => { listeners.add(listener); return () => { listeners.delete(listener); }; } },
    finishEditing: () => { events.push('finish'); return editing.promise; },
    admit: async () => { events.push('admit'); return admission.promise; },
    confirm: async () => { events.push('confirm'); }, release: async id => { events.push(`release:${id}`); },
    inhibit: active => { inhibited = active; },
  });
  return { controller, fullscreen, admission, editing, exit, events, inhibited: () => inhibited,
    actual: (entered: boolean) => { actual = entered ? root : null; listeners.forEach(fn => fn()); },
    revoke: () => { current = false; writable = false; listeners.forEach(fn => fn()); },
    accepted: () => admission.resolve({ presentationId: 'presentation-a', ownerConnectionId: 'owner' }) };
}
describe('fullscreen', () => {
  it('duplicate Start clicks cannot request a second fullscreen or admission', async () => {
    const h = await setup();
    try {
      const pending = h.controller.start();
      await h.controller.start(); expect(h.events).toEqual(['request']);
      h.actual(true); h.fullscreen.resolve(); h.editing.resolve(); h.accepted(); await pending;
      expect(h.events.filter(event => event === 'request')).toHaveLength(1);
      expect(h.events.filter(event => event === 'admit')).toHaveLength(1);
    } finally { h.controller.dispose(); }
  });
  it('D-05 requests fullscreen synchronously and requires actual root plus safe editing and server success', async () => {
    const h = await setup();
    try {
      const pending = h.controller.start(); expect(h.events[0]).toBe('request');
      h.fullscreen.resolve(); h.accepted(); await Promise.resolve();
      expect(h.controller.get().state).not.toBe('presenting'); expect(h.inhibited()).toBe(false);
      h.editing.resolve(); h.actual(true); await pending;
      expect(h.controller.get().state).toBe('presenting'); expect(h.inhibited()).toBe(false); expect(h.events).toContain('confirm');
    } finally { h.controller.dispose(); }
  });
  it('D-09 refused fullscreen never joins or inhibits and requires another deliberate activation', async () => {
    const h = await setup();
    try {
      const pending = h.controller.join('presentation-a'); const settled = pending.catch(() => {});
      h.editing.resolve(); h.accepted(); h.fullscreen.reject(new Error('Synthetic fullscreen refusal')); await settled;
      expect(h.controller.get().state).not.toBe('joined'); expect(h.inhibited()).toBe(false);
      expect(h.events.filter(e => e === 'request')).toHaveLength(1);
    } finally { h.controller.dispose(); }
  });
});
describe('races', () => {
  it('late confirmation from a canceled attempt cannot retire its successor', async () => {
    const root = {}; let actual: object | null = root;
    const confirmation = deferred<void>(); let confirms = 0;
    const releases: string[] = [];
    const controller = installPresentation({
      root, isCurrent: () => true, canWrite: () => true,
      fullscreen: { request: async () => { actual = root; }, exit: async () => { actual = null; }, current: () => actual, subscribe: () => () => {} },
      finishEditing: async () => {},
      admit: async (_kind, _id, attemptId) => ({ presentationId: attemptId, ownerConnectionId: 'owner' }),
      confirm: () => ++confirms === 1 ? confirmation.promise : Promise.resolve(),
      release: async id => { releases.push(id); }, inhibit: () => {},
    });
    try {
      const first = controller.start();
      await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
      expect(confirms).toBe(1);
      controller.cancel();
      await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
      await controller.start();
      expect(controller.get().state).toBe('presenting');
      confirmation.resolve(); await first;
      expect(controller.get().state).toBe('presenting');
      expect(releases).toHaveLength(1);
    } finally { controller.dispose(); }
  });
  it('fullscreen observed by the request promise makes a later native exit permanent', async () => {
    const root = {}; let actual: object | null = root; let event!: () => void;
    const admission = deferred<{ presentationId: string; ownerConnectionId: string }>();
    const controller = installPresentation({
      root, isCurrent: () => true, canWrite: () => true,
      fullscreen: { request: async () => {}, exit: async () => { actual = null; }, current: () => actual, subscribe: fn => { event = fn; return () => {}; } },
      finishEditing: async () => {}, admit: () => admission.promise, confirm: async () => {}, release: async () => {}, inhibit: () => {},
    });
    try {
      const pending = controller.start(); await Promise.resolve(); await Promise.resolve();
      actual = null; event();
      expect(controller.get().state).toBe('idle');
      actual = root;
      admission.resolve({ presentationId: 'old', ownerConnectionId: 'owner' }); await pending;
      expect(controller.get().state).not.toBe('presenting');
    } finally { controller.dispose(); }
  });
  for (const first of ['fullscreen', 'admission', 'neither'] as const)
    it(`D-11 cancellation after ${first} wins over every delayed success`, async () => {
      const h = await setup();
      try {
        const pending = h.controller.start(); const settled = pending.catch(() => {}); h.editing.resolve();
        if (first === 'fullscreen') { h.actual(true); h.fullscreen.resolve(); }
        if (first === 'admission') h.accepted();
        h.controller.cancel(); expect(h.controller.get().state).not.toBe('presenting');
        h.actual(true); h.fullscreen.resolve(); h.accepted(); h.exit.resolve(); await settled;
        expect(h.controller.get().state).not.toBe('presenting'); expect(h.inhibited()).toBe(false);
      } finally { h.controller.dispose(); }
    });
  it('native exit during admission cancels permanently even if request later resolves', async () => {
    const h = await setup();
    try {
      const pending = h.controller.start(); const settled = pending.catch(() => {}); h.editing.resolve();
      h.actual(true); h.actual(false); h.fullscreen.resolve(); h.accepted(); h.exit.resolve(); await settled;
      expect(h.controller.get().state).not.toBe('presenting'); expect(h.inhibited()).toBe(false);
    } finally { h.controller.dispose(); }
  });
  it('D-12 logical leave is immediate while browser exit remains pending', async () => {
    const h = await setup();
    try {
      const pending = h.controller.join('presentation-a'); h.editing.resolve(); h.actual(true); h.fullscreen.resolve(); h.accepted(); await pending;
      expect(h.controller.get().state).toBe('joined'); h.controller.leave();
      expect(h.controller.get().state).toBe('exit-recovery'); expect(h.inhibited()).toBe(false);
      h.actual(false); h.exit.resolve(); await Promise.resolve(); expect(h.controller.get().state).not.toBe('joined');
    } finally { h.controller.dispose(); }
  });
});
describe('authority', () => {
  it('scope replacement purges invitations and rejects stale metadata updates in exit recovery', async () => {
    const h = await setup();
    try {
      const pending = h.controller.join('presentation-a'); h.editing.resolve(); h.actual(true); h.fullscreen.resolve(); h.accepted(); await pending;
      h.controller.update({ name: 'Synthetic Presenter', invitation: { id: 'presentation-a', name: 'Synthetic Presenter' } });
      h.revoke();
      h.controller.update({ name: 'Stale Presenter', invitation: { id: 'presentation-a', name: 'Stale Presenter' } });
      expect(h.controller.get().state).toBe('exit-recovery');
      expect(h.controller.get().name).toBeUndefined(); expect(h.controller.get().invitation).toBeUndefined();
    } finally { h.controller.dispose(); }
  });
  it('D-14 scope replacement fences late admission and purges protected names', async () => {
    const h = await setup();
    try {
      const pending = h.controller.start(); const settled = pending.catch(() => {});
      h.revoke(); h.actual(true); h.fullscreen.resolve(); h.editing.resolve(); h.accepted(); h.exit.resolve(); await settled;
      expect(h.controller.get().state).not.toBe('presenting'); expect(h.controller.get().name).toBeUndefined(); expect(h.inhibited()).toBe(false);
    } finally { h.controller.dispose(); }
  });
});
