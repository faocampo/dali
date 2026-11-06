import { afterEach, expect, it, vi } from 'vitest';
import { installVoting } from '../../header/VotingControls';

vi.mock("../runtime", () => ({ getActiveAccessScope: vi.fn(), subscribeAccessScope: vi.fn() }));
vi.mock("../voting/anchors", () => ({}));
const snapshot = { epoch: 'epoch', revision: 1, session: { id: 'session', docId: 'doc', state: 'active', cards: [{ id: 'card', label: 'Synthetic card', generation: 1, available: 1 }] }, invitation: { allowance: 5, joined: false } };
const flush = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); };
let dispose: (() => void) | undefined;
afterEach(() => { dispose?.(); vi.unstubAllGlobals(); });
it('@09-03 refuses another participant metadata in an otherwise valid projection', async () => {
  vi.stubGlobal('window', new EventTarget()); vi.stubGlobal('navigator', { onLine: true });
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ ...snapshot, participants: [{ accountId: 'another', joined: true }] }))));
  const controller = installVoting({ boardId: 'board', docId: 'doc', accountId: 'actor', epoch: 'epoch', isCurrent: () => true, canWrite: () => true }); dispose = controller.dispose;
  await flush();
  expect(controller.get().connected).toBe(false);
  expect(controller.get().snapshot).toBeUndefined();
});
