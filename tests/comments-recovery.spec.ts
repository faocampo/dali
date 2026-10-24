import { randomUUID } from 'node:crypto';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { createIdentityContexts } from './access-fixtures';
import { createDurabilityService } from './durability-fixtures';
import { seedCollaborationShapes } from './collaboration-fixtures';
import { openDatabase } from '../server/storage/database';
import { readRecoveryEpoch } from '../server/storage/recovery-state';

async function selectShape(page: Page, id: string) {
  const point = await page.locator('affine-edgeless-root').evaluate((element, id) => {
    const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
    const model = gfx.getElementById(id)!;
    if (!('elementBound' in model)) throw new Error('Missing native canvas bounds');
    const bound = model.elementBound;
    const [x, y] = gfx.viewport.toViewCoord(bound.x + bound.w / 2, bound.y + bound.h / 2);
    const rect = element.getBoundingClientRect();
    return { x: x + rect.left, y: y + rect.top };
  }, id);
  await page.mouse.click(point.x, point.y);
  await expect(page.getByRole('button', { name: /^(Add comment|Open comments)$/ })).toBeVisible();
  await page.getByRole('button', { name: /^(Add comment|Open comments)$/ }).click();
}


for (const scenario of ['lost response and newer draft', 'storage failure and explicit reconnect']) test(`@07-03-03 ${scenario}`, async ({ browser, baseURL }) => {
  const service = await createDurabilityService(baseURL!); const database = openDatabase(service.databasePath); const identities = await createIdentityContexts(browser, service.origin);
  let release = () => {};
  try {
    const context = identities.contexts.owner; const page = context.pages()[0]!;
    const accountId = (await (await context.request.get('/api/session')).json()).accountId;
    const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': accountId, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(database) };
    const created = await context.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic draft recovery' } }); expect(created.status()).toBe(201); const board = await created.json();
    const [shape] = await seedCollaborationShapes(page, database, board.summary.id);
    await page.goto(`/?board=${board.summary.id}`); await expect(page.locator('affine-edgeless-root')).toBeVisible(); await selectShape(page, shape!);
    const composer = page.getByRole('textbox', { name: /^Write a/ });
    let mutations = 0; page.on('request', request => { if (request.method() === 'POST' && request.url().endsWith(`/comments/${shape}/operations`)) mutations++; });
    if (scenario === 'lost response and newer draft') {
      let committed = false; const held = new Promise<void>(resolve => { release = resolve; });
      await page.route(`**/comments/${shape}/operations`, async route => { if (mutations > 1) return route.continue(); await route.fetch(); committed = true; await held; await route.abort('failed'); });
      await composer.fill('Synthetic submitted text'); await expect(page.getByText('Saved on this device', { exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Send comment', exact: true }).click(); await expect.poll(() => committed).toBe(true);
      await composer.fill('Synthetic newer private text'); await expect(page.getByText('Saved on this device', { exact: true })).toBeVisible(); release();
      await expect(page.getByRole('button', { name: 'Check again', exact: true })).toBeVisible();
      await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible(); await selectShape(page, shape!);
      await expect(composer).toHaveValue('Synthetic newer private text'); await page.getByRole('button', { name: 'Check again', exact: true }).click();
      await expect(page.getByText('Comment sent', { exact: true })).toBeVisible(); await expect(composer).toHaveValue('Synthetic newer private text'); expect(mutations).toBe(1);
      await expect(page.getByTestId('comment-message')).toHaveText('Synthetic submitted text');
      expect(database.prepare('SELECT count(*) AS n FROM comment_messages').get()).toEqual({ n: 1 });
    } else {
      await page.evaluate(() => { const open = indexedDB.open.bind(indexedDB); indexedDB.open = ((name: string, version?: number) => { if (name === 'dali-comments') throw new DOMException('Synthetic quota failure', 'QuotaExceededError'); return open(name, version); }) as typeof indexedDB.open; });
      await composer.fill('Synthetic memory text'); await expect(page.getByText('Your draft could not be saved on this device. Keep this page open and try again.', { exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Send comment', exact: true }).click(); await expect(composer).toHaveValue('Synthetic memory text'); expect(mutations).toBe(0);
      await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible(); await selectShape(page, shape!); await composer.fill('Synthetic offline private draft');
      await expect(page.getByText('Saved on this device', { exact: true })).toBeVisible();
      await context.setOffline(true); await expect(page.getByRole('button', { name: 'Send comment', exact: true })).toBeDisabled();
      // The established server poll may remain held for 20 seconds; wait for its actual disconnection before reconnecting.
      await expect(page.getByRole('button', { name: 'Reconnect', exact: true })).toBeVisible({ timeout: 30_000 });
      await context.setOffline(false); await page.getByRole('button', { name: 'Reconnect', exact: true }).click(); await expect(page.getByRole('button', { name: 'Send comment', exact: true })).toBeEnabled(); expect(mutations).toBe(0);
      await expect(composer).toHaveValue('Synthetic offline private draft'); await page.getByRole('button', { name: 'Close comments', exact: true }).click();
      await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible(); await selectShape(page, shape!); await expect(composer).toHaveValue('Synthetic offline private draft'); expect(mutations).toBe(0);
      await page.getByRole('button', { name: 'Send comment', exact: true }).click(); await expect(page.getByTestId('comment-message')).toHaveText('Synthetic offline private draft'); expect(mutations).toBe(1);
    }
  } finally {
    release();
    // Fault injection deliberately produces these exact Chromium network diagnostics.
    const expected = scenario === 'lost response and newer draft' ? 'owner: Failed to load resource: net::ERR_FAILED' : 'owner: Failed to load resource: net::ERR_INTERNET_DISCONNECTED';
    expect(identities.runtimeErrors.every(error => error === expected), 'only injected network failures are allowed').toBe(true);
    identities.runtimeErrors.length = 0;
    await identities.close(); database.close(); await service.close();
  }
});
