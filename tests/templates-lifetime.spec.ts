import { randomUUID } from 'node:crypto';
import { test, expect } from './browser-fixtures';
import { openDatabase } from "../server/storage/database";
import * as Y from 'yjs';
import { applyNativeUpdate } from '../server/boards/change-footprint';
import { createDurabilityService } from './durability-fixtures';
import { insertLifetimeTemplate, completeLifetimeSource, waitForLifetimeInsertion, captureLifetimeTemplate, editLifetimeKinds, insertPersonalTemplate, lifetimeTemplate, publishProofTemplate, templateGraph, templatePixels } from './templates-fixtures';

test('@10-10 independent rich instances survive deletion and an actual process restart', async ({ browser, baseURL }) => {
  const service = await createDurabilityService(baseURL!);
  const first = await browser.newContext({ baseURL: service.origin });
  try {
    const page = await first.newPage(); page.setDefaultTimeout(15000);
    page.on('response', async response => {
      if (new URL(response.url()).pathname === '/api/templates/insertions') {
        console.log('Synthetic insertion response', response.status(), await response.text().catch(() => 'body unavailable'));
        if (!response.ok()) {
          const input = response.request().postDataJSON();
          const database = openDatabase(service.databasePath);
          const before = new Y.Doc(), after = new Y.Doc();
          try {
            const stored = database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(input.docId) as { update_bytes: Buffer };
            Y.applyUpdate(before, stored.update_bytes); Y.applyUpdate(after, stored.update_bytes);
            console.log('Synthetic footprint', applyNativeUpdate(before, after, Buffer.from(input.delta, 'base64')));
          } catch (error) { console.log('Synthetic footprint rejection', String(error)); }
          finally { before.destroy(); after.destroy(); database.close(); }
        }
      }
    });
    await page.goto('/auth/start');
    await page.getByRole('link', { name: 'Synthetic Owner', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Your boards', exact: true })).toBeVisible();
    const member = await (await first.request.get('/api/session')).json();
    const { epoch } = await (await first.request.get('/api/recovery-state', { headers: { 'X-Dali-Account': member.accountId } })).json();
    const headers = { Origin: service.origin, 'X-Dali-Account': member.accountId, 'X-Dali-Request': '1', 'X-Dali-Recovery-Epoch': epoch };
    const boards: string[] = [];
    for (const title of ['Synthetic source', 'Synthetic copy one', 'Synthetic copy two']) {
      const response = await first.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title } });
      expect(response.status()).toBe(201); boards.push((await response.json()).summary.id);
    }
    const database = openDatabase(service.databasePath);
    try { for (const board of boards) database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board); } finally { database.close(); }
    await page.goto('/?board=' + boards[0]); await expect(page.locator('editor-host')).toBeVisible();
    const seed = await publishProofTemplate(page, boards[0]!, 'Lifetime seed', lifetimeTemplate());
    await insertPersonalTemplate(page, 'Lifetime seed');
    await waitForLifetimeInsertion(page);
    await test.step('Complete acknowledged native source and crop', () => completeLifetimeSource(page));
    const saved = await captureLifetimeTemplate(page, 'Lifetime composition');
    const snapshots: Awaited<ReturnType<typeof templateGraph>>[] = [];
    const pixels = (await templatePixels(page)).sort((a,b) => a.key.localeCompare(b.key));
    for (const board of boards.slice(1)) {
      await page.goto('/?board=' + board); await expect(page.locator('editor-host')).toBeVisible();
      await insertLifetimeTemplate(page, saved);
      await waitForLifetimeInsertion(page);
      await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
      snapshots.push(await editLifetimeKinds(page, 'Independent ' + board));
      expect((await templatePixels(page)).sort((a,b) => a.key.localeCompare(b.key))).toEqual(pixels);
    }
    expect(snapshots[0]!.docId).not.toBe(snapshots[1]!.docId);
    expect(await (await first.request.get('/api/templates/' + saved.templateId, { headers })).json()).toEqual(saved.content);
    for (const [index, board] of boards.slice(1).entries()) {
      await page.goto('/?board=' + board); await expect(page.locator('editor-host')).toBeVisible();
      await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(snapshots[index]!.blocks);
    }
    await page.goto('/?board=' + boards[0]); await expect(page.locator('editor-host')).toBeVisible();
    await editLifetimeKinds(page, 'Changed source');
    expect(await (await first.request.get('/api/templates/' + saved.templateId, { headers })).json()).toEqual(saved.content);
    const descriptor = await (await first.request.get('/api/boards/' + boards[0], { headers })).json();
    const replacement = lifetimeTemplate();
    replacement.objects.find(object => object.id === 'first')!.props.text = [{ insert: 'Replacement only' }];
    const replaced = await first.request.post('/api/templates', { headers, data: { operationId: randomUUID(), kind: 'replace', targetId: saved.templateId, expectedRevision: 1, epoch,
      sourceBoardId: boards[0], sourceRevision: descriptor.revision, envelope: { ...replacement, assets: replacement.assets.map(asset => ({ ...asset, bytes: Buffer.from(asset.bytes).toString('base64') })) } } });
    expect(replaced.status()).toBe(200);
    const removed = await first.request.delete('/api/boards/' + boards[0], { headers, data: { operationId: randomUUID(), revision: descriptor.revision } });
    expect(removed.status(), await removed.text()).toBe(200);
    const deleted = await first.request.post('/api/templates', { headers, data: { operationId: randomUUID(), kind: 'delete', targetId: saved.templateId, expectedRevision: 2, epoch } });
    expect(deleted.status()).toBe(200);
    expect((await first.request.post('/api/templates', { headers, data: { operationId: randomUUID(), kind: 'delete', targetId: seed.templateId, expectedRevision: 1, epoch } })).status()).toBe(200);
    await first.close(); await service.killAndRestart();
    const cold = await browser.newContext({ baseURL: service.origin });
    try {
      expect(await cold.storageState()).toEqual({ cookies: [], origins: [] });
      const reopened = await cold.newPage(); await reopened.goto('/auth/start');
      await reopened.getByRole('link', { name: 'Synthetic Owner', exact: true }).click();
      await expect(reopened.getByRole('heading', { name: 'Your boards', exact: true })).toBeVisible();
      for (const [index, board] of boards.slice(1).entries()) {
        await reopened.goto('/?board=' + board); await expect(reopened.locator('editor-host')).toBeVisible();
        await expect.poll(async () => (await templateGraph(reopened)).blocks).toEqual(snapshots[index]!.blocks);
        expect((await templatePixels(reopened)).sort((a,b) => a.key.localeCompare(b.key))).toEqual(pixels);
        const edited = await editLifetimeKinds(reopened, 'Cold edit ' + index);
        await reopened.reload(); await expect(reopened.locator('editor-host')).toBeVisible();
        await expect.poll(async () => (await templateGraph(reopened)).blocks).toEqual(edited.blocks);
      }
    } finally { await cold.close(); }
  } finally { await first.close(); await service.close(); }
});
