import { randomUUID } from 'node:crypto';
import * as Y from 'yjs';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';
import { templateGraph, observeTemplateGraph, templateEmissions } from './templates-fixtures';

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
    console.log('Native frame rendering', await page.locator('affine-frame').evaluateAll(nodes => nodes.map(node => ({ html: node.outerHTML.slice(0, 1200), rect: node.getBoundingClientRect().toJSON(), display: getComputedStyle(node).display }))));
    await expect(page.locator('affine-frame')).toBeVisible();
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
