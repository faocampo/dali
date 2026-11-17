import { test, expect } from './fixtures';
import type { Page } from '@playwright/test';
import type { TemplatePending } from '../src/templates/pending';
import { setupMockupBoard, mockupFrames, selectMockupFrame } from './mockups-fixtures';
import { assertLifetimeAcknowledged, templateGraph } from './templates-fixtures';
import { setupFollowBoard } from './follow-me-fixtures';
import { moveNativeShape, shapeBounds } from './collaboration-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';
import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';

async function pendingRows(page: Page) {
  return page.evaluate(() => new Promise<TemplatePending[]>((resolve, reject) => {
    const opened = indexedDB.open('dali-templates', 1);
    opened.onerror = () => reject(opened.error);
    opened.onsuccess = () => {
      const db = opened.result, tx = db.transaction('pending'), request = tx.objectStore('pending').getAll();
      tx.oncomplete = () => { db.close(); resolve(request.result.map(row => row.pending)); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  }));
}

for (const transient of [false, true]) test(`@11-07-recovery confirmed receipt before ${transient ? 'transient' : 'held'} native echo keeps ${transient ? 'automatic completion' : 'explicit status retry'} bound to original IDs`, async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
  let release = () => {};
  try {
    const page = h.pages.owner;
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await expect(gallery.getByRole('button', { name: 'Insert screen', exact: true })).toBeEnabled();
    let arrived!: () => void, writes = 0, checks = 0;
    let original: { operationId: string; ids: string[] } | undefined;
    const entered = new Promise<void>(resolve => { arrived = resolve; }), gate = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/live/poll', async route => { arrived(); const response = await route.fetch(); await gate; await route.fulfill({ response }); }, { times: 1 });
    await entered;
    await page.route('**/api/templates/insertions', async route => {
      writes++; original = route.request().postDataJSON();
      expect((await route.fetch()).status()).toBe(201);
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{' });
    });
    await page.route('**/api/templates/insertions/status', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{' }));
    page.on('request', request => { if (request.url().endsWith('/api/templates/insertions/reconcile')) checks++; });
    await gallery.getByRole('button', { name: 'Insert screen', exact: true }).click();
    await expect(gallery.getByRole('button', { name: 'Check status', exact: true })).toBeEnabled();
    await expect.poll(() => mockupFrames(h.pages.editor)).toHaveLength(1);
    expect(await mockupFrames(page)).toEqual([]);
    if (transient) page.on('response', response => {
      if (response.url().endsWith('/api/templates/insertions/reconcile')) setTimeout(release, 200);
    });
    await gallery.getByRole('button', { name: 'Check status', exact: true }).click();
    if (transient) await expect(gallery).toHaveCount(0);
    else await expect(gallery.getByRole('alert')).toHaveText('The mockup was added. Waiting for canvas content. Choose Check status to try again.');
    expect(await pendingRows(page)).toEqual([]);
    expect(writes).toBe(1); expect(checks).toBe(1);
    const row = h.service.database.prepare('SELECT result FROM operations WHERE operation_id=?').get(original!.operationId) as { result: string };
    expect(JSON.parse(row.result).ids).toEqual(original!.ids);
    release(); await page.unroute('**/live/poll');
    await expect.poll(() => mockupFrames(page)).toHaveLength(1);
    if (!transient) await gallery.getByRole('button', { name: 'Check status', exact: true }).click();
    await expect(gallery).toHaveCount(0);
    expect(writes).toBe(1); expect(checks).toBe(1);
    expect(h.service.database.prepare('SELECT count(*) AS n FROM document_receipts WHERE operation_id=?').get(original!.operationId)).toEqual({ n: 1 });
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual((await templateGraph(h.pages.editor)).blocks);
  } finally { release(); await h.pages.owner.unrouteAll({ behavior: 'wait' }); await h.close(); }
});

test('@11-07-recovery delayed echo preserves one personal history action and peer edits', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
  let release = () => {};
  try {
    const page = h.pages.owner, peer = h.pages.editor;
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    const before = await templateGraph(page);
    let arrived!: () => void, original: { operationId: string; ids: string[] } | undefined, writes = 0;
    const entered = new Promise<void>(resolve => { arrived = resolve; }), gate = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/api/templates/insertions', async route => {
      writes++; original = route.request().postDataJSON();
      const response = await route.fetch(); expect(response.status()).toBe(201);
      arrived(); await gate; await route.fulfill({ status: 200, contentType: 'application/json', body: '{' });
    });
    await gallery.getByRole('button', { name: 'Insert screen', exact: true }).click(); await entered;
    await expect.poll(() => mockupFrames(peer)).toHaveLength(1);
    expect(await templateGraph(page)).toEqual(before);
    await moveNativeShape(peer, h.shapeIds[0]!, 30); const position = await shapeBounds(peer, h.shapeIds[0]!);
    release(); await expect(gallery).toHaveCount(0);
    await expect.poll(async () => (await templateGraph(page)).undo).toBe(before.undo + 1);
    await expect.poll(() => shapeBounds(page, h.shapeIds[0]!)).toBe(position);
    await assertLifetimeAcknowledged(page);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual((await templateGraph(page)).blocks);
    const row = h.service.database.prepare('SELECT result FROM operations WHERE operation_id=?').get(original!.operationId) as { result: string };
    expect(JSON.parse(row.result).ids).toEqual(original!.ids); expect(writes).toBe(1);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(() => mockupFrames(page)).toEqual([]);
    expect(await shapeBounds(page, h.shapeIds[0]!)).toBe(position);
  } finally { release(); await h.pages.owner.unrouteAll({ behavior: 'wait' }); await h.close(); }
});

test('@11-07-recovery changed recovery epoch retains original ownership and rejects replay', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  const epoch = readRecoveryEpoch(h.service.database);
  let releasePoll = () => {}, releaseThumbnail = () => {};
  try {
    const page = h.pages.owner;
    const thumbnails = new Promise<void>(resolve => { releaseThumbnail = resolve; });
    await page.route('**/thumbnail', async route => { if (route.request().method() === 'PUT') await thumbnails; await route.continue(); });
    let original: unknown, writes = 0;
    await page.route('**/api/templates/insertions', async route => { writes++; original = route.request().postDataJSON(); await route.fulfill({ status: 200, contentType: 'application/json', body: '{' }); });
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await gallery.getByRole('button', { name: 'Insert screen', exact: true }).click();
    await expect(gallery.getByRole('button', { name: 'Check status', exact: true })).toBeEnabled();
    const pending = (await pendingRows(page))[0]!;
    const poll = await h.barrier(page, 'poll'); releasePoll = poll.release; await poll.arrived;
    h.service.database.prepare('UPDATE recovery_state SET epoch=? WHERE singleton=1').run(randomUUID());
    let denied = 0;
    await page.route('**/api/templates/insertions/reconcile', async route => {
      expect(route.request().headers()['x-dali-recovery-epoch']).toBe(epoch);
      const response = await route.fetch(); expect(response.status()).toBe(409);
      expect(await response.json()).toEqual({ code: 'RECOVERY_EPOCH_MISMATCH' }); denied++;
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{' });
    });
    await gallery.getByRole('button', { name: 'Check status', exact: true }).click();
    await expect.poll(() => denied).toBe(1);
    expect(await pendingRows(page)).toEqual([pending]); expect(writes).toBe(1);
    const replay = await page.request.post('/api/templates/insertions', { headers: { Origin: h.service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': h.accounts.owner, 'X-Dali-Recovery-Epoch': epoch }, data: original });
    expect(replay.status()).toBe(409); expect(await replay.json()).toEqual({ code: 'RECOVERY_EPOCH_MISMATCH' });
    expect(h.service.database.prepare('SELECT count(*) AS n FROM document_receipts WHERE operation_id=?').get(pending.operationId)).toEqual({ n: 0 });
  } finally { h.service.database.prepare('UPDATE recovery_state SET epoch=? WHERE singleton=1').run(epoch); releasePoll(); releaseThumbnail(); await h.pages.owner.unrouteAll({ behavior: 'wait' }); await h.close(); }
});

for (const change of ['move', 'delete'] as const) test(`@11-07-recovery target ${change} during uncertainty cannot retarget a deliberate retry`, async ({ browser, baseURL }) => {
  const h = await setupMockupBoard(browser, baseURL!);
  try {
    const { page, peer } = h;
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    await gallery.getByRole('button', { name: 'Preview Blank Desktop', exact: true }).click();
    await gallery.getByRole('button', { name: 'Insert screen', exact: true }).click();
    await expect(gallery).toHaveCount(0); await assertLifetimeAcknowledged(page);
    const frame = (await mockupFrames(page))[0]!;
    await selectMockupFrame(page, frame.id);
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    await gallery.getByRole('tab', { name: 'Components', exact: true }).click();
    await gallery.getByRole('searchbox').fill('button');
    let writes = 0;
    await page.route('**/api/templates/insertions', async route => { writes++; await route.fulfill({ status: 200, contentType: 'application/json', body: '{' }); });
    await gallery.getByRole('button', { name: 'Add component', exact: true }).click();
    await expect(gallery.getByRole('button', { name: 'Check status', exact: true })).toBeEnabled();
    const pending = (await pendingRows(page))[0]!;
    await peer.getByRole('button', { name: 'Fit to screen', exact: true }).click();
    await selectMockupFrame(peer, frame.id);
    if (change === 'delete') await peer.keyboard.press('Delete');
    else {
      const rect = (await peer.locator(`affine-frame-title[data-id="${frame.id}"]`).boundingBox())!;
      const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
      await peer.mouse.move(x, y);
      await Promise.all([peer.waitForResponse(response => response.url().endsWith('/live/reserve') && response.ok()), peer.mouse.down()]);
      await peer.mouse.move(x + 55, y + 35, { steps: 8 }); await peer.mouse.up();
    }
    await assertLifetimeAcknowledged(peer);
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual((await templateGraph(peer)).blocks);
    const before = await templateGraph(page);
    await gallery.getByRole('button', { name: 'Check status', exact: true }).click();
    await expect.poll(() => pendingRows(page)).toEqual([]);
    await gallery.getByRole('button', { name: 'Add component', exact: true }).click();
    await expect(gallery.getByText('The selected screen changed. Select a screen again or choose Canvas.', { exact: true })).toBeVisible();
    expect(await templateGraph(page)).toEqual(before); expect(writes).toBe(1);
    const row = h.service.database.prepare('SELECT result FROM operations WHERE operation_id=?').get(pending.operationId) as { result: string };
    expect(JSON.parse(row.result).code).toBe('TEMPLATE_NOT_APPLIED');
  } finally { await h.page.unrouteAll({ behavior: 'wait' }); await h.identities.close(); await h.service.close(); }
});

for (const component of [false, true]) for (const committed of [false, true]) for (const refresh of [false, true]) {
  test(`@11-07-recovery ${component ? 'targeted component' : 'screen'} ${committed ? 'unreadable committed response' : 'dropped request'} survives ${refresh ? 'refresh' : 'dismissal'} with original receipt`, async ({ browser, baseURL }) => {
    const h = await setupMockupBoard(browser, baseURL!);
    try {
      const { page, peer } = h;
      const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
      let target: string | undefined;
      if (component) {
        await page.getByRole('button', { name: 'Mockups', exact: true }).click();
        await gallery.getByRole('button', { name: 'Preview Blank Desktop', exact: true }).click();
        await gallery.getByRole('button', { name: 'Insert screen', exact: true }).click();
        await expect(gallery).toHaveCount(0); await assertLifetimeAcknowledged(page);
        target = (await mockupFrames(page))[0]!.id;
        await selectMockupFrame(page, target);
      }
      await page.getByRole('button', { name: 'Mockups', exact: true }).click();
      if (component) await gallery.getByRole('tab', { name: 'Components', exact: true }).click();
      await gallery.getByRole('searchbox').fill(component ? 'button' : 'dashboard');
      const action = gallery.getByRole('button', { name: component ? 'Add component' : 'Insert screen', exact: true });
      await expect(action).toBeEnabled();
      const before = await templateGraph(page);
      let writes = 0, original: Record<string, any> | undefined;
      await page.route('**/api/templates/insertions', async route => {
        writes++; original = route.request().postDataJSON();
        if (committed) expect((await route.fetch()).status()).toBe(201);
        await route.fulfill({ status: 200, contentType: 'application/json', body: '{' });
      });
      await page.route('**/api/templates/insertions/status', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{' }));
      await action.click();
      await expect(gallery.getByRole('button', { name: 'Check status', exact: true })).toBeEnabled();
      const pending = (await pendingRows(page))[0]!;
      expect(pending.operationId).toBe(original!.operationId);
      expect(pending.targetId).toBe(h.board); expect(pending.docId).toBe(original!.docId);
      expect(pending.epoch).toBe(original!.epoch);
      expect(original!.targetFrameId).toBe(target);
      expect(writes).toBe(1);
      await page.keyboard.press('Escape');
      if (refresh) { await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible(); }
      await page.getByRole('button', { name: 'Mockups', exact: true }).click();
      await expect(gallery.getByRole('button', { name: 'Check status', exact: true })).toBeEnabled();
      expect(await pendingRows(page)).toEqual([pending]);
      if (!refresh) await expect(gallery.getByRole('searchbox')).toHaveValue(component ? 'button' : 'dashboard');
      // An unreadable receipt lookup retains the same pending identity.
      await page.route('**/api/templates/insertions/reconcile', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{' }));
      await gallery.getByRole('button', { name: 'Check status', exact: true }).click();
      await expect(gallery.getByRole('alert')).toContainText('The original insertion could not be checked.');
      expect(await pendingRows(page)).toEqual([pending]); expect(writes).toBe(1);
      await page.unroute('**/api/templates/insertions/reconcile');
      await gallery.getByRole('button', { name: 'Check status', exact: true }).click();
      await expect.poll(() => pendingRows(page)).toEqual([]);
      const row = h.service.database.prepare('SELECT kind,result FROM operations WHERE operation_id=?').get(pending.operationId) as { kind: string; result: string };
      expect(JSON.parse(row.kind)).toEqual(['template-insert', h.board, pending.docId, pending.epoch, pending.sourceBoardId, pending.sourceRevision, pending.digest]);
      const result = JSON.parse(row.result);
      expect(result.operationId).toBe(pending.operationId); expect(result.acknowledged).toBe(committed);
      expect(h.service.database.prepare('SELECT count(*) AS n FROM document_receipts WHERE operation_id=?').get(pending.operationId)).toEqual({ n: committed ? 1 : 0 });
      if (committed) {
        expect(result.ids).toEqual(original!.ids);
        await expect(gallery).toHaveCount(0);
        await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual((await templateGraph(page)).blocks);
        if (component) expect((await mockupFrames(page)).find(frame => frame.id === target)!.children).toEqual(original!.ids);
      } else {
        await expect(gallery.getByRole('button', { name: refresh || !component ? 'Insert screen' : 'Add component', exact: true })).toBeEnabled();
        expect((await templateGraph(page)).blocks).toEqual(before.blocks);
      }
      // Replaying the original body returns its fenced result, never another insertion.
      const replay = await page.request.post('/api/templates/insertions', {
        headers: { Origin: h.service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': pending.accountId, 'X-Dali-Recovery-Epoch': pending.epoch }, data: original,
      });
      expect(replay.status()).toBe(200); expect(await replay.json()).toEqual(result); expect(writes).toBe(1);
      if (!committed) {
        await page.unroute('**/api/templates/insertions');
        if (refresh && component) {
          await gallery.getByRole('button', { name: 'Close mockups', exact: true }).click();
          await selectMockupFrame(page, target!);
          await page.getByRole('button', { name: 'Mockups', exact: true }).click();
          await gallery.getByRole('tab', { name: 'Components', exact: true }).click();
          await gallery.getByRole('searchbox').fill('button');
        }
        const response = page.waitForResponse(value => value.url().endsWith('/api/templates/insertions') && value.request().method() === 'POST');
        await gallery.getByRole('button', { name: component ? 'Add component' : 'Insert screen', exact: true }).click();
        const fresh = await response; expect(fresh.status()).toBe(201);
        const receipt = await fresh.json();
        expect(receipt.operationId).not.toBe(pending.operationId);
        expect(receipt.ids.every((id: string) => !original!.ids.includes(id))).toBe(true);
        await expect(gallery).toHaveCount(0); await assertLifetimeAcknowledged(page);
        expect(h.service.database.prepare('SELECT count(*) AS n FROM document_receipts WHERE operation_id=?').get(pending.operationId)).toEqual({ n: 0 });
        expect(h.service.database.prepare('SELECT count(*) AS n FROM document_receipts WHERE operation_id=?').get(receipt.operationId)).toEqual({ n: 1 });
        await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual((await templateGraph(page)).blocks);
      }
    } catch (error) {
      const path = test.info().outputPath('recovery-before-cleanup.json');
      await writeFile(path, JSON.stringify({ gallery: await h.page.locator('.mockups-gallery').innerText().catch(() => null), graph: await templateGraph(h.page).catch(() => null), pending: await pendingRows(h.page).catch(() => null) }, null, 2));
      await test.info().attach('recovery-before-cleanup', {
        path,
        contentType: 'application/json',
      });
      throw error;
    } finally { await h.page.unrouteAll({ behavior: 'wait' }); await h.identities.close(); await h.service.close(); }
  });
}
