import { randomUUID } from 'node:crypto';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { createIdentityContexts } from './access-fixtures';
import { createDurabilityService } from './durability-fixtures';
import { openDatabase } from '../server/storage/database';
import { readRecoveryEpoch } from '../server/storage/recovery-state';

test('@quick-transparent-preview persisted alpha and reopen refresh reach the library card', async ({ browser, baseURL }) => {
  const service = await createDurabilityService(baseURL!);
  const database = openDatabase(service.databasePath);
  const identities = await createIdentityContexts(browser, service.origin);
  try {
    const context = identities.contexts.owner;
    const accountId = (await (await context.request.get('/api/session')).json()).accountId;
    const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': accountId, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(database) };
    const board = await (await context.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic transparent preview' } })).json();
    const page = context.pages()[0]!;
    const publications: number[] = [];
    page.on('response', response => { if (response.url().endsWith('/thumbnail') && response.request().method() === 'PUT') publications.push(response.status()); });
    await page.goto(`/?board=${board.summary.id}`);
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
    await page.locator('affine-edgeless-root').evaluate(element => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      gfx.surface!.addElement({ type: 'brush', points: [[0, 0], [100, 40], [200, 0]], color: '#6840e8', lineWidth: 8 });
      gfx.surface!.addElement({ type: 'shape', xywh: '[0,100,200,120]', shapeType: 'rect', shapeStyle: 'General', filled: false, strokeColor: '#000000', strokeWidth: 4 });
      const filled = gfx.surface!.addElement({ type: 'shape', xywh: '[300,100,100,120]', shapeType: 'rect', shapeStyle: 'General', filled: true, fillColor: '#ff0000', strokeWidth: 0 });
      for (const fillColor of ['#0000ff', '#00ff00', '#ff0000']) gfx.surface!.updateElement(filled, { fillColor });
      gfx.doc.captureSync();
    });
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await expect.poll(() => publications.some(status => status === 204 || status === 200)).toBe(true);
    const content = await page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.doc.spaceDoc.toJSON());
    const inspect = async () => {
      const response = await context.request.get(`/api/boards/${board.summary.id}/thumbnail`, { headers });
      expect(response.ok()).toBe(true);
      return page.evaluate(async data => {
        const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
        const ctx = canvas.getContext('2d')!; ctx.drawImage(image, 0, 0);
        const pixel = (x: number, y: number) => [...ctx.getImageData(Math.floor(x * canvas.width), Math.floor(y * canvas.height), 1, 1).data];
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let purple = 0; let red = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          if (pixels[i + 3]! > 200 && pixels[i]! > 70 && pixels[i]! < 150 && pixels[i + 2]! > 180) purple++;
          if (pixels[i + 3]! > 200 && pixels[i]! > 220 && pixels[i + 1]! < 30 && pixels[i + 2]! < 30) red++;
        }
        return { gap: pixel(.6, .3), interior: pixel(.25, .7), fill: pixel(.85, .7), purple, red, width: image.width, height: image.height };
      }, (await response.body()).toString('base64'));
    };
    const pixels = await inspect();
    expect(pixels.gap[3]).toBe(0); expect(pixels.interior[3]).toBe(0);
    expect(pixels.fill).toEqual([255, 0, 0, 255]); expect(pixels.purple).toBeGreaterThan(30); expect(pixels.red).toBeGreaterThan(1000);
    await page.goto('/');
    const preview = page.locator(`[data-board-id="${board.summary.id}"] .board-card__preview img`);
    await expect(preview).toBeVisible();
    expect(await preview.evaluate(element => { const image = element as HTMLImageElement; return { width: image.naturalWidth, height: image.naturalHeight, fit: getComputedStyle(image).objectFit }; })).toEqual({ width: pixels.width, height: pixels.height, fit: 'contain' });
    // Replace only the derived thumbnail with an old opaque image.
    const opaque = await page.evaluate(() => { const canvas = document.createElement('canvas'); canvas.width = 4; canvas.height = 4; const ctx = canvas.getContext('2d')!; ctx.fillStyle = 'white'; ctx.fillRect(0, 0, 4, 4); return canvas.toDataURL().split(',')[1]!; });
    expect((await context.request.put(`/api/boards/${board.summary.id}/thumbnail`, { headers: { ...headers, 'Content-Type': 'image/png' }, data: Buffer.from(opaque, 'base64') })).ok()).toBe(true);
    publications.length = 0;
    await page.goto(`/?board=${board.summary.id}`);
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
    await expect.poll(() => publications.length).toBe(1);
    expect((await inspect()).gap[3]).toBe(0);
    expect(await page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.doc.spaceDoc.toJSON())).toEqual(content);
    await page.waitForTimeout(1800); // More than two debounce windows detects a publication loop.
    expect(publications).toHaveLength(1);
    await page.goto('/'); await expect(preview).toBeVisible();
    const viewer = identities.contexts.viewer;
    const viewerId = (await (await viewer.request.get('/api/session')).json()).accountId;
    database.prepare("INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,'viewer')").run(board.summary.id, viewerId);
    const viewerPage = viewer.pages()[0]!; let viewerWrites = 0;
    viewerPage.on('request', request => { if (request.method() === 'PUT' && request.url().endsWith('/thumbnail')) viewerWrites++; });
    await viewerPage.goto(`/?board=${board.summary.id}`);
    await expect(viewerPage.locator('affine-edgeless-root')).toBeVisible();
    await viewerPage.waitForTimeout(1800);
    expect(viewerWrites).toBe(0);
    // Retirement before the initial debounce may never publish a stale preview.
    publications.length = 0;
    await page.goto(`/?board=${board.summary.id}`);
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')));
    await page.waitForTimeout(1800); expect(publications).toHaveLength(0);
    expect(identities.runtimeErrors).toEqual([]);
  } finally { await identities.close(); database.close(); await service.close(); }
});
