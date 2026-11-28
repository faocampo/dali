import { test, expect } from './fixtures';
import { setupMockupBoard } from './mockups-fixtures';

type ReadStatus = 'held' | 'failed' | number;

test('timer and voting reads can settle while WebKit replaces the board document', async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== 'webkit', 'Exercises the WebKit provisional navigation loader.');
  const { page, board, identities, service } = await setupMockupBoard(browser, baseURL!);
  const observed = new Map<string, ReadStatus>();
  let settled: (() => void) | undefined;
  await page.exposeFunction('reportProjectionRead', (path: string, status: ReadStatus) => {
    observed.set(path, status);
    if (status !== 'held') settled?.();
  });
  // Hold one real application read until the document starts leaving. The
  // destination is held below so that pagehide cannot dispose its scope first.
  await page.addInitScript(() => {
    const path = new URL(location.href).searchParams.get('holdProjection');
    if (!path) return;
    const report = (status: ReadStatus) => (window as unknown as {
      reportProjectionRead(path: string, status: ReadStatus): Promise<void>;
    }).reportProjectionRead(path, status);
    const original = window.fetch.bind(window);
    let held = false;
    window.fetch = async (input, init) => {
      const url = new URL(input instanceof Request ? input.url : String(input), location.href);
      if (held || url.pathname !== path) return original(input, init);
      held = true;
      await new Promise<void>(resolve => {
        // Queue the read after the beforeunload dispatch, during navigation.
        window.addEventListener('beforeunload', () => setTimeout(resolve, 0), { once: true });
        void report('held');
      });
      try {
        const response = await original(input, init);
        await report(response.status);
        return response;
      } catch (error) {
        await report('failed');
        throw error;
      }
    };
  });
  try {
    for (const resource of ['timer', 'voting', 'voting/participants']) {
      await test.step(resource, async () => {
        const path = '/api/boards/' + board + '/' + resource;
        const finished = new Promise<void>(resolve => { settled = resolve; });
        await page.goto('/?board=' + board + '&holdProjection=' + encodeURIComponent(path));
        await expect.poll(() => observed.get(path)).toBe('held');
        await page.route('**/navigation-complete', async route => {
          await finished;
          await route.fulfill({ contentType: 'text/html', body: '<title>Navigation complete</title>' });
        }, { times: 1 });
        await page.goto('/navigation-complete');
        expect(observed.get(path)).toBe(200);
      });
    }
  } finally {
    try { await identities.close(); } finally { await service.close(); }
  }
});
