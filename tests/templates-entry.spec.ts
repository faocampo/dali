import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { randomUUID } from 'node:crypto';
import { readRecoveryEpoch } from '../server/storage/recovery-state';

for (const action of ['insert', 'capture', 'selection capture'] as const) {
  test(`@10-12 ordinary new board supports template ${action} without a prior comment`, async ({ browser, baseURL }) => {
    const service = await acceptanceService(baseURL!);
    const identities = await createIdentityContexts(browser, service.origin);
    try {
      const page = identities.contexts.owner.pages()[0]!;
      await page.goto('/?library=1');
      await page.getByRole('button', { name: 'Create from template', exact: true }).click();
      await page.getByRole('button', { name: 'Preview Roadmap', exact: true }).click();
      const detail = page.getByRole('dialog', { name: 'Roadmap template', exact: true });
      await detail.getByLabel('Board name', { exact: true }).fill('Synthetic ordinary template board');
      await detail.getByRole('button', { name: 'Create board', exact: true }).click();
      await expect(page.locator('affine-edgeless-root')).toBeVisible();
      const boardId = new URL(page.url()).searchParams.get('board')!;
      expect(service.database.prepare('SELECT live_enabled FROM boards WHERE id=?').get(boardId)).toEqual({ live_enabled: 0 });
      if (action === 'insert') {
        await page.getByRole('button', { name: 'Templates', exact: true }).click();
        await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
        await page.getByRole('button', { name: 'Preview Roadmap', exact: true }).click();
        await expect(page.getByRole('button', { name: 'Insert template', exact: true })).toBeEnabled();
        await page.getByRole('button', { name: 'Insert template', exact: true }).click();
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
      } else {
        if (action === 'selection capture') await page.locator('affine-edgeless-root').evaluate(element => {
          const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
          const selected = gfx.gfxElements.find(model => 'type' in model && model.type === 'shape')!;
          gfx.selection.set({ elements: [selected.id], editing: false });
        });
        await page.getByRole('button', { name: 'Templates', exact: true }).click();
        await page.getByRole('button', { name: 'Save as template', exact: true }).click();
        if (action === 'selection capture') {
          await expect(page.getByText('Selected content: 1 object', { exact: true })).toBeVisible();
          await expect(page.getByRole('button', { name: 'Save template', exact: true })).toBeDisabled();
          await page.getByRole('checkbox', { name: 'Save supported content only', exact: true }).check();
        }
        await page.getByRole('textbox', { name: 'Template name', exact: true }).fill('Synthetic ordinary capture');
        await expect(page.getByRole('button', { name: 'Save template', exact: true })).toBeEnabled();
        await page.getByRole('button', { name: 'Save template', exact: true }).click();
        await expect(page.getByRole('heading', { name: 'Template saved', exact: true })).toBeVisible();
        expect(service.database.prepare('SELECT count(*) AS n FROM templates WHERE name=?').get('Synthetic ordinary capture')).toEqual({ n: 1 });
      }
    } finally { await identities.close(); await service.close(); }
  });
}

for (const boundary of ['navigation', 'reload access loss'] as const) {
  test(`@10-12 template activation cancels its entry after ${boundary}`, async ({ browser, browserName, baseURL }) => {
    const service = await acceptanceService(baseURL!);
    const identities = await createIdentityContexts(browser, service.origin);
    let release = () => {};
    try {
      const context = identities.contexts.owner, page = context.pages()[0]!;
      const account = (await (await context.request.get('/api/session')).json()).accountId;
      const response = await context.request.post('/api/boards', { headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) }, data: { operationId: randomUUID(), title: 'Synthetic activation boundary' } });
      expect(response.status()).toBe(201);
      const board = (await response.json()).summary.id;
      await page.goto('/?board=' + board);
      await expect(page.locator('affine-edgeless-root')).toBeVisible();
      let entered!: () => void;
      const seen = new Promise<void>(resolve => { entered = resolve; });
      const held = new Promise<void>(resolve => { release = resolve; });
      if (boundary === 'navigation') {
        await page.route(`**/api/boards/${board}/live/connect`, async route => {
          if (!route.request().postDataJSON().activate) return route.continue();
          entered(); await held; await route.continue().catch(() => undefined);
        });
      } else {
        let denied = false;
        await page.route(`**/api/boards/${board}`, async route => {
          if (route.request().method() !== 'GET' || denied) return route.continue();
          denied = true; await route.fulfill({ status: 404, contentType: 'application/json', body: '{"code":"BOARD_NOT_FOUND"}' }); entered();
        });
      }
      await page.getByRole('button', { name: 'Templates', exact: true }).click();
      await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
      await seen;
      if (boundary === 'reload access loss') await expect(page.getByRole('heading', { name: /access to this board/ })).toBeVisible();
      await page.goto('/?library=1');
      await expect(page.getByRole('heading', { name: 'Your boards', exact: true })).toBeVisible();
      release(); await page.unrouteAll({ behavior: 'wait' });
      await page.goto('/?board=' + board);
      await expect(page.locator('affine-edgeless-root')).toBeVisible();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      expect(service.database.prepare('SELECT count(*) AS n FROM templates').get()).toEqual({ n: 0 });
      if (boundary === 'reload access loss') {
        const expected = identities.runtimeErrors.filter(error => error === 'owner: Failed to load resource: the server responded with a status of 404 (Not Found)');
        expect(expected).toHaveLength(browserName === 'firefox' ? 0 : 1);
        for (const error of expected) identities.runtimeErrors.splice(identities.runtimeErrors.indexOf(error), 1);
      }
    } finally { release(); await identities.close(); await service.close(); }
  });
}
