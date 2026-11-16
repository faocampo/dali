import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';
import * as Y from 'yjs';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';
import { templateGraph, observeTemplateGraph, templateEmissions, assertLifetimeAcknowledged } from './templates-fixtures';
import { mockupBackgroundPixels, mockupFrames, mockupHeading, mockupPoint, mockupContent, setupMockupBoard, selectMockupFrame } from './mockups-fixtures';

async function insertGestureScreen(page: Page) {
  await page.getByRole('button', { name: 'Mockups', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Mockups', exact: true });
  // Supports both the tracer detail and the completed catalog's initial gallery.
  const card = dialog.getByRole('button', { name: 'Preview Dashboard', exact: true });
  if (await card.count()) await card.click();
  await expect(dialog.getByRole('img', { name: 'Dashboard preview', exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Insert screen', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await assertLifetimeAcknowledged(page);
  return (await mockupFrames(page))[0]!;
}

async function resizeScreen(page: Page, id: string, handle: string, dx: number, dy: number) {
  await selectMockupFrame(page, id);
  const target = page.locator(`.handle[aria-label="${handle}"] .resize`).first();
  await expect(target).toBeVisible();
  const rect = (await target.boundingBox())!;
  const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
  await page.mouse.move(x, y); await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 8 }); await page.mouse.up();
  await assertLifetimeAcknowledged(page);
}

test('@11-02-origin northwest resize retains child offsets and one complete personal history operation', async ({ browser, baseURL }) => {
  const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown;
  try {
    const frame = await insertGestureScreen(page);
    const content = await mockupContent(page, frame.id), before = await templateGraph(page);
    await resizeScreen(page, frame.id, 'top-left', 70, 45);
    const after = await templateGraph(page);
    expect(after.blocks[frame.id]!['prop:xywh']).not.toEqual(before.blocks[frame.id]!['prop:xywh']);
    expect(await mockupContent(page, frame.id), 'northwest resize preserves all child sizes, formatting and offsets from the screen origin').toEqual(content);
    expect((await mockupFrames(page))[0]!.children).toEqual(frame.children);
    expect(after.undo).toBe(before.undo + 1);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(after.blocks);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(before.blocks);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(before.blocks);
    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(after.blocks);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(after.blocks);
    await page.reload(); await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(after.blocks);
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

test('@11-01-insert inserts, edits and reopens an atomic editable Dashboard through Mockups', async ({ browser, baseURL }) => {
  const service = await acceptanceService(baseURL!);
  const identities = await createIdentityContexts(browser, service.origin);
  let failure: unknown;
  try {
    const ownerContext = identities.contexts.owner, peerContext = identities.contexts.editor;
    const account = (await (await ownerContext.request.get('/api/session')).json()).accountId;
    const peerAccount = (await (await peerContext.request.get('/api/session')).json()).accountId;
    const created = await ownerContext.request.post('/api/boards', { headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) }, data: { operationId: randomUUID(), title: 'Synthetic mockup proof' } });
    expect(created.status()).toBe(201);
    const board = (await created.json()).summary.id as string;
    service.database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board);
    service.database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board, peerAccount, 'editor');
    const page = ownerContext.pages()[0]!, peer = peerContext.pages()[0]!;
    for (const participant of [page, peer]) { await participant.goto(`/?board=${board}`); await expect(participant.locator('affine-edgeless-root')).toBeVisible(); }
    const before = await templateGraph(page);
    await observeTemplateGraph(page); await observeTemplateGraph(peer);
    const mockups = page.getByRole('button', { name: 'Mockups', exact: true });
    await expect(mockups).toBeVisible(); await mockups.click();
    const dialog = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await expect(dialog.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
    await expect(dialog.getByRole('img', { name: 'Dashboard preview', exact: true })).toBeVisible();
    expect(await templateGraph(page), 'preview leaves native content and history untouched').toEqual(before);
    const insertion = page.waitForResponse(response => response.url().endsWith('/api/templates/insertions') && response.request().method() === 'POST');
    await dialog.getByRole('button', { name: 'Insert screen', exact: true }).click();
    const receipt = await insertion;
    expect(receipt.status(), await receipt.text()).toBe(201);
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    const inserted = await templateGraph(page);
    await expect(page.locator('affine-frame')).toBeVisible();
    expect(await mockupBackgroundPixels(page), 'native screen padding paints an opaque white surface above the canvas grid').toBe(1);
    const frames = Object.values(inserted.blocks).filter((block: any) => block['sys:flavour'] === 'affine:frame') as Record<string, any>[];
    expect(frames).toHaveLength(1); expect(frames[0]!['prop:daliMockupScreen']).toBe(1);
    const children = Object.keys(frames[0]!['prop:childElementIds']); expect(children.length).toBeGreaterThan(10);
    expect(JSON.stringify(inserted.blocks)).toContain('Project overview');
    expect(inserted.undo).toBe(before.undo + 1);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(inserted.blocks);
    expect(await templateEmissions(page), 'complete local graph is atomic').toEqual([inserted.blocks]);
    expect(await templateEmissions(peer), 'complete peer graph is atomic').toEqual([inserted.blocks]);
    const durable = new Y.Doc();
    try {
      const row = service.database.prepare('SELECT update_bytes FROM board_documents WHERE board_id=? AND doc_id=?').get(board, inserted.docId) as { update_bytes: Buffer };
      Y.applyUpdate(durable, row.update_bytes); expect(durable.getMap('blocks').toJSON()).toEqual(inserted.blocks);
    } finally { durable.destroy(); }
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(before.blocks);
    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(inserted.blocks);
    expect(await mockupBackgroundPixels(page), 'redo restores the painted screen surface').toBe(1);
    await page.getByRole('button', { name: 'Select', exact: true }).click();
    await page.keyboard.press('Escape');
    const point = await page.locator('affine-edgeless-root').evaluate(element => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const model = gfx.gfxElements.find(model => 'text' in model && String(model.text) === 'Project overview')!;
      const [x, y] = gfx.viewport.toViewCoord(model.x + model.w / 2, model.y + model.h / 2);
      const rect = element.getBoundingClientRect(); return { x: x + rect.x, y: y + rect.y };
    });
    await page.mouse.dblclick(point.x, point.y);
    const text = page.locator('edgeless-shape-text-editor [contenteditable="true"]');
    await expect(text).toBeFocused(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.insertText('Edited overview');
    await page.keyboard.press('Escape');
    await expect.poll(async () => JSON.stringify((await templateGraph(page)).blocks)).toContain('Edited overview');
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    const edited = await templateGraph(page);
    await page.screenshot({ path: '/tmp/dali-11-01-dashboard.png' });
    expect(await mockupBackgroundPixels(page), 'editing preserves the painted screen surface').toBe(1);
    await page.reload();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(edited.blocks);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(edited.blocks);
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

test('@11-01-insert activates an ordinary board and returns to the chosen Mockups action', async ({ browser, baseURL }) => {
  const service = await acceptanceService(baseURL!), identities = await createIdentityContexts(browser, service.origin);
  let failure: unknown;
  try {
    const context = identities.contexts.owner;
    const account = (await (await context.request.get('/api/session')).json()).accountId;
    const created = await context.request.post('/api/boards', { headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) }, data: { operationId: randomUUID(), title: 'Synthetic screen activation' } });
    expect(created.status()).toBe(201); const board = (await created.json()).summary.id as string;
    const page = context.pages()[0]!; await page.goto(`/?board=${board}`);
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await expect(dialog).toBeVisible(); await expect(page.getByRole('dialog', { name: 'Templates', exact: true })).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: 'Insert screen', exact: true })).toBeEnabled();
    await dialog.getByRole('button', { name: 'Insert screen', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect.poll(async () => JSON.stringify((await templateGraph(page)).blocks)).toContain('daliMockupScreen');
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

for (const route of ['duplicate', 'clipboard', 'templates'] as const) test(`@11-01-roundtrip ${route} preserves renamed screen identity and independent native children`, async ({ browser, baseURL }) => {
  const { service, identities, context, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown;
  try {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const mockups = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await expect(mockups.getByRole('img', { name: 'Dashboard preview', exact: true })).toBeVisible();
    await mockups.getByRole('button', { name: 'Insert screen', exact: true }).click();
    await expect(mockups).toHaveCount(0);
    await assertLifetimeAcknowledged(page);
    const original = (await mockupFrames(page))[0]!;
    const title = page.locator(`affine-frame-title[data-id="${original.id}"]`);
    await title.click();
    await page.getByRole('button', { name: 'Rename', exact: true }).click();
    const titleEditor = page.locator('edgeless-frame-title-editor [contenteditable="true"]');
    await expect(titleEditor).toBeFocused();
    await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.insertText('Renamed screen'); await page.keyboard.press('Enter');
    await expect.poll(async () => (await mockupFrames(page))[0]?.title).toBe('Renamed screen');
    await assertLifetimeAcknowledged(page);
    await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible();
    expect((await mockupFrames(page))[0]!.marker).toBe(1);
    await selectMockupFrame(page, original.id);
    if (route === 'duplicate') await page.keyboard.press('ControlOrMeta+d');
    else if (route === 'clipboard') {
      await page.evaluate(() => navigator.clipboard.writeText('Synthetic clipboard readiness'));
      await page.keyboard.press('ControlOrMeta+c');
      await expect.poll(() => page.evaluate(async () => {
        try {
          const items = await navigator.clipboard.read();
          const html = items.find(item => item.types.includes('text/html'));
          return html ? (await (await html.getType('text/html')).text()).includes('data-blocksuite') : false;
        } catch (error) {
          if ((error as Error).name === 'InvalidStateError') return false;
          throw error;
        }
      })).toBe(true);
      await page.keyboard.press('ControlOrMeta+v');
    } else {
      await page.getByRole('button', { name: 'Templates', exact: true }).click();
      await page.getByRole('button', { name: 'Save as template', exact: true }).click();
      const save = page.getByRole('dialog', { name: 'Save selection as template', exact: true });
      await save.getByLabel('Template name', { exact: true }).fill('Synthetic reusable screen');
      const savedResponse = page.waitForResponse(response => response.url().endsWith('/api/templates') && response.request().method() === 'POST');
      await save.getByRole('button', { name: 'Save template', exact: true }).click();
      const saved = await savedResponse;
      expect(saved.status(), 'authenticated capture save is acknowledged by the template API').toBe(201);
      await expect(save.getByText('Template saved', { exact: true })).toBeVisible();
      await save.getByRole('button', { name: 'Open My templates', exact: true }).click();
      await page.getByRole('dialog', { name: 'Templates', exact: true }).getByRole('button', { name: 'Preview Synthetic reusable screen', exact: true }).click();
      const detail = page.getByRole('dialog', { name: 'Synthetic reusable screen template', exact: true });
      await expect(detail.getByRole('img', { name: /^Template preview:/ })).toBeVisible();
      await detail.getByRole('button', { name: 'Insert template', exact: true }).click();
      await expect(detail).toHaveCount(0);
    }
    await expect.poll(async () => (await mockupFrames(page)).length).toBe(2);
    const copy = (await mockupFrames(page)).find(frame => frame.id !== original.id)!;
    expect(copy.marker, `${route} retains supported optional screen identity`).toBe(1);
    expect(copy.title).toBe('Renamed screen');
    expect(copy.children).toHaveLength(original.children.length);
    expect(copy.children.every(id => !original.children.includes(id))).toBe(true);
    expect(await mockupContent(page, copy.id), 'native geometry, rich text and styling survive independent remapping').toEqual(await mockupContent(page, original.id));
    await assertLifetimeAcknowledged(page);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual((await templateGraph(page)).blocks);
    await page.getByRole('button', { name: 'Select', exact: true }).click(); await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Fit to screen', exact: true }).click();
    const headingId = await mockupHeading(page, copy.id);
    const heading = await mockupPoint(page, headingId);
    await page.mouse.dblclick(heading.x, heading.y);
    await expect(page.locator('edgeless-shape-text-editor [contenteditable="true"]')).toBeFocused();
    await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.insertText('Independent copy'); await page.keyboard.press('Escape');
    await assertLifetimeAcknowledged(page);
    expect(await mockupHeading(page, original.id)).toBeTruthy();
    const edited = await templateGraph(page);
    expect(JSON.stringify(edited.blocks)).toContain('Independent copy');
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(edited.blocks);
    await page.reload(); await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(edited.blocks);
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

test('@11-01-roundtrip ordinary native frames remain unmarked after duplication and reload', async ({ browser, baseURL }) => {
  const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown;
  try {
    await page.getByRole('button', { name: 'Frame', exact: true }).click();
    await page.mouse.move(400, 240); await page.mouse.down(); await page.mouse.move(720, 480, { steps: 12 }); await page.mouse.up();
    await expect.poll(async () => (await mockupFrames(page)).length).toBe(1);
    const original = (await mockupFrames(page))[0]!; expect(original.marker).toBeUndefined();
    await page.getByRole('button', { name: 'Select', exact: true }).click();
    await selectMockupFrame(page, original.id);
    await page.keyboard.press('ControlOrMeta+d');
    await expect.poll(async () => (await mockupFrames(page)).length).toBe(2);
    expect((await mockupFrames(page)).map(frame => frame.marker)).toEqual([undefined, undefined]);
    await assertLifetimeAcknowledged(page);
    const graph = await templateGraph(page);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(graph.blocks);
    await page.reload(); await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(graph.blocks);
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});
