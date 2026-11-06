import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures';
import { accessIdentityLabels } from './access-fixtures';
import type { Browser, BrowserContext } from '@playwright/test';
import { createDurabilityService } from './durability-fixtures';
import { openDatabase } from '../server/storage/database';
import { readRecoveryEpoch } from '../server/storage/recovery-state';

async function timerIdentities(browser: Browser, origin: string) {
  const contexts = {} as Record<'owner' | 'viewer', BrowserContext>;
  const runtimeErrors: string[] = [];
  const close = async () => {
    await Promise.all(Object.values(contexts).map(context => context.close()));
    expect(runtimeErrors).toEqual([]);
  };
  try {
    for (const role of ['owner', 'viewer'] as const) {
      const context = await browser.newContext({ baseURL: origin }); contexts[role] = context;
      const page = await context.newPage();
      page.on('pageerror', error => runtimeErrors.push(error.message));
      page.on('console', message => { if (message.type() === 'error') runtimeErrors.push(message.text()); });
      await test.step(`Sign in ${role}`, async () => {
        await page.goto('/auth/start');
        await page.getByRole('link', { name: accessIdentityLabels[role], exact: true }).click();
        await page.waitForURL(url => url.origin === origin && !url.pathname.startsWith('/auth/'));
        expect((await context.request.get('/api/session')).status()).toBe(200);
      });
    }
    return { contexts, runtimeErrors, close };
  } catch (error) { await close(); throw error; }
}

test('@08-01 Owner starts a timer and Viewer sees it after a cold service restart', async ({ browser, baseURL }) => {
  const service = await createDurabilityService(baseURL!);
  const database = openDatabase(service.databasePath);
  let identities = await timerIdentities(browser, service.origin);
  try {
    const owner = identities.contexts.owner, viewer = identities.contexts.viewer;
    const account = async (context: typeof owner) => (await (await context.request.get('/api/session')).json()).accountId as string;
    const ownerId = await account(owner), viewerId = await account(viewer);
    const response = await owner.request.post('/api/boards', { headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': ownerId, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(database) }, data: { operationId: randomUUID(), title: 'Synthetic shared timer' } });
    expect(response.status()).toBe(201); const board = await response.json();
    database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board.summary.id, viewerId, 'viewer');
    await test.step('Open Owner and Viewer canvases', async () => {
      for (const context of [owner, viewer]) {
        await context.pages()[0]!.goto(`/?board=${board.summary.id}`);
        await expect(context.pages()[0]!.locator('affine-edgeless-root')).toBeVisible();
      }
    });
    const page = owner.pages()[0]!;
    await expect(page.getByRole('button', { name: 'Timer', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Timer', exact: true }).click();
    await page.getByRole('button', { name: 'Start timer', exact: true }).click();
    await expect(viewer.pages()[0]!.getByRole('button', { name: /Timer: 0[45]:/ })).toBeVisible();
    await viewer.pages()[0]!.getByRole('button', { name: /Timer: 0[45]:/ }).click();
    await expect(viewer.pages()[0]!.getByRole('button', { name: 'Start timer', exact: true })).toHaveCount(0);
    const before = database.prepare('SELECT timer_id,ends_at FROM board_timers WHERE board_id=?').get(board.summary.id);
    await identities.close();
    await test.step('Cold server restart', () => service.killAndRestart());
    identities = await timerIdentities(browser, service.origin);
    const fresh = identities.contexts.viewer.pages()[0]!;
    await test.step('Reopen Viewer canvas', async () => { await fresh.goto(`/?board=${board.summary.id}`); await expect(fresh.locator('affine-edgeless-root')).toBeVisible(); });
    await expect(fresh.getByRole('button', { name: /Timer: 0[45]:/ })).toBeVisible();
    expect(database.prepare('SELECT timer_id,ends_at FROM board_timers WHERE board_id=?').get(board.summary.id)).toEqual(before);
    expect(identities.runtimeErrors).toEqual([]);
  } finally { await identities.close(); database.close(); await service.close(); }
});

test('@08-02 two writers share timer controls and Restart keeps the original duration', async ({ browser, baseURL }) => {
  const { setupFollowBoard } = await import('./follow-me-fixtures');
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
  try {
    const { owner, editor } = h.pages;
    await owner.getByRole('button', { name: 'Timer', exact: true }).click();
    await owner.getByRole('button', { name: 'Start timer', exact: true }).click();
    await expect(editor.getByRole('button', { name: /Timer: 0[45]:/ })).toBeVisible();
    await expect(editor.getByText('A shared timer has started', { exact: true })).toBeVisible();
    await editor.getByRole('button', { name: /Timer: 0[45]:/ }).click();
    await expect(editor.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
    await editor.getByRole('button', { name: 'Pause', exact: true }).click();
    await expect(owner.getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
    await owner.getByRole('spinbutton', { name: 'Remaining minutes', exact: true }).fill('1.5');
    await owner.getByRole('button', { name: 'Apply', exact: true }).click();
    await expect(editor.getByRole('button', { name: 'Timer: 01:30', exact: true })).toBeVisible();
    await editor.getByRole('button', { name: '+1 min', exact: true }).click();
    await expect(owner.getByRole('button', { name: 'Timer: 02:30', exact: true })).toBeVisible();
    await owner.getByRole('button', { name: 'Resume', exact: true }).click();
    await expect(editor.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
    await editor.getByRole('button', { name: 'Stop timer', exact: true }).click();
    await expect(owner.getByRole('button', { name: 'Timer', exact: true })).toBeVisible();
    await owner.getByRole('button', { name: 'Restart previous timer', exact: true }).click();
    await expect(editor.getByRole('button', { name: /Timer: 0[45]:/ })).toBeVisible();
  } finally { await h.close(); }
});
