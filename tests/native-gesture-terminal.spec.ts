import { randomUUID } from 'node:crypto';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import { seedCollaborationShapes, shapeBounds } from './collaboration-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';

for (const terminal of ['pointerup', 'pointercancel'] as const) test(`@11-06-terminal admitted gesture ending outside the host with ${terminal} leaves the next object selectable`, async ({ browser, baseURL }) => {
  const service = await acceptanceService(baseURL!);
  const identities = await createIdentityContexts(browser, service.origin); let failure: unknown;
  try {
    const context = identities.contexts.owner, page = context.pages()[0]!;
    const account = (await (await context.request.get('/api/session')).json()).accountId;
    const created = await context.request.post('/api/boards', {
      headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) },
      data: { operationId: randomUUID(), title: 'Synthetic native gesture terminal' },
    });
    expect(created.status()).toBe(201); const board = (await created.json()).summary.id as string;
    const [first, second] = await seedCollaborationShapes(page, service.database, board);
    await page.goto(`/?board=${board}`); await expect(page.locator('affine-edgeless-root')).toBeVisible();
    await page.getByRole('button', { name: 'Select', exact: true }).click();
    const point = (id: string) => page.locator('affine-edgeless-root').evaluate((element, id) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx, model = gfx.getElementById(id)!;
      if (!('elementBound' in model)) throw new Error('Missing native geometry');
      const bound = model.elementBound;
      const [x, y] = gfx.viewport.toViewCoord(bound.x + bound.w / 2, bound.y + bound.h / 2);
      return { x: x + gfx.viewport.left, y: y + gfx.viewport.top };
    }, id);
    await expect.poll(async () => {
      const at = await point(first!);
      return page.locator('affine-edgeless-root').evaluate((element, at) => {
        const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
        return gfx.getElementByPoint(...gfx.viewport.toModelCoordFromClientCoord([at.x, at.y]))?.id;
      }, at);
    }).toBe(first);
    const at = await point(first!); const before = await shapeBounds(page, first!);
    console.log('Terminal fixture admission', await page.locator('affine-edgeless-root').evaluate((element, at) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      return { at, tool: gfx.tool.currentToolName$.peek(), readonly: gfx.doc.readonly,
        root: element.getBoundingClientRect().toJSON(), viewport: { top: gfx.viewport.top, left: gfx.viewport.left },
        target: document.elementFromPoint(at.x, at.y)?.outerHTML.slice(0, 500), picked: gfx.getElementByPoint(...gfx.viewport.toModelCoordFromClientCoord([at.x, at.y]))?.id };
    }, at));
    await page.mouse.move(at.x, at.y);
    await Promise.all([
      page.waitForResponse(response => response.url().endsWith('/live/reserve') && response.ok() && response.request().postDataJSON().objectIds.includes(first), { timeout: 10000 }),
      page.mouse.down(),
    ]);
    await expect(page.getByRole('status').filter({ hasText: 'Waiting for editing access' })).toBeHidden();
    await page.mouse.move(at.x + 60, at.y + 30, { steps: 8 });
    await expect.poll(() => shapeBounds(page, first!)).not.toBe(before);
    await page.evaluate(({ x, y }) => {
      const overlay = document.createElement('div'); overlay.dataset.testid = 'outside-native-host';
      Object.assign(overlay.style, { position: 'fixed', left: `${x - 20}px`, top: `${y - 20}px`, width: '40px', height: '40px', zIndex: '99999' });
      document.body.append(overlay);
    }, { x: at.x + 60, y: at.y + 30 });
    let releases = 0; page.on('response', response => { if (response.url().endsWith('/live/release') && response.ok()) releases++; });
    const released = page.waitForResponse(response => response.url().endsWith('/live/release') && response.ok());
    if (terminal === 'pointerup') await page.mouse.up();
    else {
      await page.getByTestId('outside-native-host').dispatchEvent('pointercancel', { pointerId: 1, pointerType: 'mouse', isPrimary: true, clientX: at.x + 60, clientY: at.y + 30, bubbles: true });
      await page.mouse.up();
    }
    await released;
    await expect.poll(() => page.locator('affine-edgeless-root').evaluate(element =>
      (element as HTMLElement & { gfx: GfxController }).gfx.tool.currentTool$.peek()!.controller.dragging$.peek())).toBe(false);
    const completed = await shapeBounds(page, first!);
    await page.getByTestId('outside-native-host').evaluate(element => element.remove());
    const next = await point(second!); await page.mouse.move(next.x, next.y);
    expect(await shapeBounds(page, first!)).toBe(completed);
    expect(releases).toBe(1);
    await page.mouse.click(next.x, next.y);
    await expect.poll(() => page.locator('affine-edgeless-root').evaluate(element =>
      (element as HTMLElement & { gfx: GfxController }).gfx.selection.selectedIds)).toEqual([second]);
    expect(await shapeBounds(page, first!)).toBe(completed);
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});
