import { randomUUID } from 'node:crypto';
import { test, expect } from './browser-fixtures';
import { createRestoreService } from './durability-fixtures';
import { insertLifetimeTemplate, captureLifetimeTemplate, completeLifetimeSource, waitForLifetimeInsertion, editLifetimeKinds, insertPersonalTemplate, lifetimeTemplate, publishProofTemplate, templateGraph, templatePixels } from './templates-fixtures';

test('@10-10 actual backup restore reopens rich native content and fences old intent', async ({ browser, baseURL }) => {
  const service = await createRestoreService(baseURL!);
  const first = await browser.newContext({ baseURL: service.origin });
  try {
    const page = await first.newPage(); page.setDefaultTimeout(15000); await page.goto('/auth/start');
    await page.getByRole('link', { name: 'Synthetic Owner', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Your boards', exact: true })).toBeVisible();
    const member = await (await first.request.get('/api/session')).json();
    const epoch = service.currentEpoch();
    const headers = { Origin: service.origin, 'X-Dali-Account': member.accountId, 'X-Dali-Request': '1', 'X-Dali-Recovery-Epoch': epoch };
    const response = await first.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic restore' } });
    expect(response.status()).toBe(201); const board = (await response.json()).summary.id;
    service.database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board);
    await page.goto('/?board=' + board); await expect(page.locator('editor-host')).toBeVisible();
    await publishProofTemplate(page, board, 'Restore seed', lifetimeTemplate());
    await insertPersonalTemplate(page, 'Restore seed');
    await waitForLifetimeInsertion(page);
    await test.step('Complete acknowledged native source and crop', () => completeLifetimeSource(page));
    const saved = await captureLifetimeTemplate(page, 'Restored composition');
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    const graph = await templateGraph(page), pixels = await templatePixels(page);
    const selected = await service.backup(); await first.close();
    const report = await service.restore(selected, undefined, true);
    expect(report.epoch).not.toBe(epoch); service.openIngress();
    const cold = await browser.newContext({ baseURL: service.origin });
    try {
      expect(await cold.storageState()).toEqual({ cookies: [], origins: [] });
      const reopened = await cold.newPage(); await reopened.goto('/auth/start');
      await reopened.getByRole('link', { name: 'Synthetic Owner', exact: true }).click();
      await expect(reopened.getByRole('heading', { name: 'Your boards', exact: true })).toBeVisible();
      await reopened.goto('/?board=' + board); await expect(reopened.locator('editor-host')).toBeVisible();
      await expect.poll(async () => (await templateGraph(reopened)).blocks).toEqual(graph.blocks);
      expect(await templatePixels(reopened)).toEqual(pixels);
      const edited = await editLifetimeKinds(reopened, 'Edited after actual restore');
      await reopened.reload(); await expect(reopened.locator('editor-host')).toBeVisible();
      await expect.poll(async () => (await templateGraph(reopened)).blocks).toEqual(edited.blocks);
      const currentHeaders = { ...headers, 'X-Dali-Recovery-Epoch': report.epoch };
      const freshBoard = await cold.request.post('/api/boards', { headers: currentHeaders, data: { operationId: randomUUID(), title: 'Instance from restored template' } });
      expect(freshBoard.status()).toBe(201); const freshId = (await freshBoard.json()).summary.id as string;
      service.database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(freshId);
      await reopened.goto('/?board=' + freshId); await expect(reopened.locator('editor-host')).toBeVisible();
      await insertLifetimeTemplate(reopened, saved);
      expect(await templatePixels(reopened)).toEqual(pixels);
      await editLifetimeKinds(reopened, 'Fresh instance after restore');
      const rename = { operationId: randomUUID(), kind: 'rename', targetId: saved.templateId, expectedRevision: 1, epoch, name: 'Fresh restored composition' };
      expect((await cold.request.post('/api/templates', { headers, data: rename })).status()).toBe(409);
      expect((await cold.request.post('/api/templates', { headers: { ...headers, 'X-Dali-Recovery-Epoch': report.epoch }, data: { ...rename, operationId: randomUUID(), epoch: report.epoch } })).status()).toBe(200);
    } finally { await cold.close(); }
  } finally { await first.close(); await service.close(); }
});
