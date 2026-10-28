import { randomUUID } from 'node:crypto';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { createIdentityContexts } from './access-fixtures';
import { createDurabilityService } from './durability-fixtures';
import { openDatabase } from '../server/storage/database';
import { readRecoveryEpoch } from '../server/storage/recovery-state';

async function selectNative(page: Page, id: string) {
  const point = await page.locator('affine-edgeless-root').evaluate((element, id) => {
    const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
    const model = gfx.getElementById(id)!;
    if (!('elementBound' in model)) throw new Error('Missing synthetic geometry');
    const b = model.elementBound;
    gfx.viewport.setViewport(.49, [b.x + b.w / 2, b.y + b.h / 2]);
    const [x, y] = gfx.viewport.toViewCoord(b.x + b.w / 2, b.y + b.h / 2);
    const rect = element.getBoundingClientRect();
    return { x: x + rect.left, y: y + rect.top };
  }, id);
  await page.mouse.click(point.x, point.y);
  await expect.poll(() => page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.selection.selectedElements.map(model => model.id))).toEqual([id]);
}

const documentContent = (page: Page) => page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.doc.spaceDoc.toJSON());

for (const collaborative of [false, true]) test(`@quick-native-comment @quick-comment-lifetime ${collaborative ? 'live' : 'ordinary'} freehand native click at 49 percent zoom`, async ({ browser, baseURL }) => {
  const service = await createDurabilityService(baseURL!);
  const database = openDatabase(service.databasePath);
  const identities = await createIdentityContexts(browser, service.origin);
  try {
    const context = identities.contexts.owner;
    const accountId = (await (await context.request.get('/api/session')).json()).accountId;
    const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': accountId, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(database) };
    const board = await (await context.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic native comment click' } })).json();
    const page = context.pages()[0]!;
    await page.goto(`/?board=${board.summary.id}`);
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
    const ids = await page.locator('affine-edgeless-root').evaluate(element => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const drawing = gfx.surface!.addElement({ type: 'brush', points: [[0, 0], [100, 40], [200, 0]], color: '#6840e8', lineWidth: 8 });
      const shape = gfx.surface!.addElement({ type: 'shape', xywh: '[600,0,200,120]', shapeType: 'rect' });
      gfx.doc.captureSync();
      return { drawing, shape };
    });
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    if (collaborative) {
      await page.goto('/');
      database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board.summary.id);
      await page.goto(`/?board=${board.summary.id}`);
      await expect(page.locator('affine-edgeless-root')).toBeVisible();
    }
    const sideEffects: string[] = [];
    page.on('request', request => { if (request.method() === 'POST' && /\/(live\/(connect|reserve)|operations)$/.test(new URL(request.url()).pathname)) sideEffects.push(new URL(request.url()).pathname); });
    const entry = page.locator('editor-toolbar').getByRole('button', { name: 'Add comment', exact: true });
    const reads: { url: string; ok: boolean }[] = [];
    page.on('response', response => { if (response.url().includes('/comments/') && response.request().method() === 'GET') reads.push({ url: response.url(), ok: response.ok() }); });
    const panel = page.getByRole('dialog', { name: 'Comments', exact: true });
    const composer = page.getByRole('textbox', { name: 'Write a comment', exact: true });
    const continuousVisibility = async () => expect(await page.evaluate(async () => {
      for (let frame = 0; frame < 30; frame++) {
        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
        const dialog = document.querySelector<HTMLDialogElement>('dialog.comments-panel');
        if (!dialog?.open || !dialog.getBoundingClientRect().height) return false;
      }
      return true;
    })).toBe(true);
    const open = async (id: string) => {
      await selectNative(page, id);
      const before = await documentContent(page); const writesBefore = sideEffects.length;
      await expect(entry).toBeVisible(); await entry.click();
      await expect(panel).toBeVisible(); await expect(composer).toBeFocused();
      await expect.poll(() => reads.some(response => response.ok && new URL(response.url).pathname.endsWith(`/comments/${id}`) && new URL(response.url).searchParams.get('docId') === board.contentDocId)).toBe(true);
      await continuousVisibility();
      expect(await documentContent(page)).toEqual(before);
      expect(sideEffects.length).toBe(writesBefore);
      expect(database.prepare('SELECT live_enabled FROM boards WHERE id=?').get(board.summary.id)).toEqual({ live_enabled: collaborative ? 1 : 0 });
    };
    let releaseHistory!: () => void;
    const historyWait = new Promise<void>(resolve => { releaseHistory = resolve; });
    let historyHeld = false;
    await page.route(`**/comments/${ids.drawing}?*`, async route => {
      const response = await route.fetch(); historyHeld = true;
      await historyWait; await route.fulfill({ response });
    });
    await selectNative(page, ids.drawing);
    const writesBeforeOpen = sideEffects.length;
    await entry.click(); await expect(panel).toBeVisible();
    await expect.poll(() => historyHeld).toBe(true);
    await continuousVisibility();
    await expect(composer).toBeEnabled(); // Local restoration can finish before history.
    await composer.fill('Synthetic retained draft');
    await expect(panel.getByText('Saved on this device', { exact: true })).toBeVisible();
    const sampling = continuousVisibility(); releaseHistory(); await sampling;
    await expect(page.getByRole('button', { name: 'Send comment', exact: true })).toBeEnabled();
    await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    await continuousVisibility(); await expect(composer).toHaveValue('Synthetic retained draft');
    await expect(composer).toBeFocused();
    await page.unroute(`**/comments/${ids.drawing}?*`);
    expect(sideEffects.length).toBe(writesBeforeOpen);
    await page.getByRole('button', { name: 'Close comments', exact: true }).click(); await expect(panel).toHaveCount(0);
    await open(ids.drawing);
    await expect(composer).toHaveValue('Synthetic retained draft');
    await page.getByRole('button', { name: 'Close comments', exact: true }).click();
    // Dismissal while a new anchor's response is held must survive its arrival.
    let releaseClosed!: () => void;
    const closedWait = new Promise<void>(resolve => { releaseClosed = resolve; });
    let closedHeld = false;
    await page.route(`**/comments/${ids.shape}?*`, async route => {
      const response = await route.fetch(); closedHeld = true;
      await closedWait; await route.fulfill({ response });
    });
    await selectNative(page, ids.shape); await entry.click();
    await expect(panel).toBeVisible(); await expect.poll(() => closedHeld).toBe(true);
    await page.getByRole('button', { name: 'Close comments', exact: true }).click();
    const closedResponse = page.waitForResponse(response => response.url().includes(`/comments/${ids.shape}?`));
    releaseClosed(); await closedResponse;
    await expect(panel).toHaveCount(0);
    await page.unroute(`**/comments/${ids.shape}?*`);
    await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible();
    reads.length = 0;
    await open(ids.drawing);
    await page.getByRole('button', { name: 'Close comments', exact: true }).click();
    await open(ids.shape);
    await page.getByRole('button', { name: 'Close comments', exact: true }).click();
    // Retain a rendered action, then invalidate its selection before dispatch.
    const staleEntry = await entry.elementHandle();
    await page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: [], editing: false }));
    await staleEntry!.evaluate(element => (element as HTMLElement).click());
    await expect(panel).toHaveCount(0);
    await open(ids.drawing);
    // Current authority loss must remove the composer even while a thread is open.
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')));
    await expect(composer).toHaveCount(0);
    await expect(panel).toHaveCount(0);
    expect(database.prepare('SELECT COUNT(*) AS n FROM comment_threads WHERE board_id=?').get(board.summary.id)).toEqual({ n: 0 });
    expect(identities.runtimeErrors).toEqual([]);
  } finally { await identities.close(); database.close(); await service.close(); }
});
