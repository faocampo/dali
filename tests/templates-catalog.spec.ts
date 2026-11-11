import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';
import { templateGraph } from './templates-fixtures';

test('@10-06 every built-in exercise inserts an independent editable composition', async ({ browser, baseURL }) => {
  const service = await acceptanceService(baseURL!);
  const identities = await createIdentityContexts(browser, service.origin);
  try {
    const context = identities.contexts.owner;
    const account = (await (await context.request.get('/api/session')).json()).accountId;
    const response = await context.request.post('/api/boards', { headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) }, data: { operationId: randomUUID(), title: 'Synthetic catalog' } });
    expect(response.status()).toBe(201);
    const board = (await response.json()).summary.id as string;
    service.database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board);
    const page = context.pages()[0]!;
    await page.goto(`/?board=${board}`);
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
    for (const name of ['Brainstorm', 'Mood Board', 'Storyboard', 'Customer roles', 'PMF: pains and gains', 'Assumptions and findings', 'Design sprint', 'Roadmap']) {
      const before = await templateGraph(page);
      await page.getByRole('button', { name: 'Templates', exact: true }).click();
      await page.getByRole('button', { name: `Preview ${name}`, exact: true }).click();
      expect(await templateGraph(page)).toEqual(before);
      await page.getByRole('button', { name: 'Insert template', exact: true }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect.poll(async () => (await templateGraph(page)).undo).toBe(before.undo + 1);
      await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    }
    const final = await templateGraph(page);
    await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(final.blocks);
  } finally { await identities.close(); await service.close(); }
});
