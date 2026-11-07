import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import * as Y from 'yjs';
import { moveNativeShape, shapeBounds } from './collaboration-fixtures';

test('native voting uses explicit join, confirmed canvas counts and editable shapes', async ({ browser, baseURL }, info) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor', 'viewer']);
  let release = () => {};
  try {
    const page = h.pages.owner;
    for (const actor of Object.values(h.pages)) actor.setDefaultTimeout(10000);
    for (const actor of Object.values(h.pages)) await actor.goto('/');
    const binding = h.service.database.prepare('SELECT content_doc_id FROM boards WHERE id=?').get(h.boardId) as { content_doc_id: string };
    const stored = h.service.database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(binding.content_doc_id) as { update_bytes: Buffer };
    const doc = new Y.Doc();
    try {
      Y.applyUpdate(doc, stored.update_bytes);
      const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(b => b.get('sys:flavour') === 'affine:surface')!;
      const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>;
      elements.get(h.shapeIds[0]!)!.set('text', new Y.Text('Synthetic native vote'));
      h.service.database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)), binding.content_doc_id);
    } finally { doc.destroy(); }
    for (const actor of Object.values(h.pages)) await h.open(actor);
    await page.locator('affine-edgeless-root').evaluate((el, id) => (el as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: [id], editing: false }), h.shapeIds[0]!);
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    for (const name of ['Synthetic Owner', 'Synthetic Editor']) await page.getByRole('checkbox', { name: `Invite ${name}` }).check();
    await page.getByRole('button', { name: 'Start voting', exact: true }).click();
    const invitation = h.pages.editor.getByRole('complementary', { name: 'Voting invitation' });
    await expect(invitation).toBeVisible();
    await h.pages.editor.setViewportSize({ width: 889, height: 800 });
    await expect(invitation).toBeVisible();
    await expect.poll(() => h.pages.editor.locator('affine-edgeless-root').evaluate((el, id) => {
      const gfx = (el as HTMLElement & { gfx: GfxController }).gfx, model = gfx.getElementById(id);
      const badge = document.querySelector('.voting-badge-group')?.getBoundingClientRect();
      if (!model || !('elementBound' in model) || !badge) return Infinity;
      const b = model.elementBound, [x,y] = gfx.viewport.toViewCoord(b.x+b.w,b.y+b.h), root = el.getBoundingClientRect();
      return Math.abs(badge.x-root.left-Math.max(0,Math.min(gfx.viewport.width-40,x+8))) + Math.abs(badge.y-root.top-Math.max(0,Math.min(gfx.viewport.height-40,y+32)));
    }, h.shapeIds[0]!)).toBeLessThan(2);
    await h.pages.editor.screenshot({ path: info.outputPath('voting-invitation-889.png') });
    expect(h.service.database.prepare('SELECT joined FROM voting_participants WHERE board_id=? AND account_id=?').get(h.boardId, h.accounts.editor)).toEqual({ joined: 0 });
    await invitation.getByRole('button', { name: 'Dismiss voting invitation' }).click();
    await expect(invitation).toHaveCount(0);
    await expect(h.pages.viewer.getByRole('button', { name: 'Join voting', exact: true })).toHaveCount(0);
    await expect(h.pages.viewer.locator('.voting-mode, .voting-badge-remove')).toHaveCount(0);
    await h.pages.viewer.locator('[data-voting-badge]').click();
    await expect(h.pages.viewer.getByRole('heading', { name: 'You are observing this vote' })).toBeVisible();
    await expect(h.pages.viewer.getByRole('button', { name: /^Add vote:/ })).toHaveCount(0);
    await page.getByRole('button', { name: 'Join voting', exact: true }).click();
    await page.screenshot({ path: info.outputPath('voting-compact-ballot.png') });
    await page.getByRole('button', { name: 'Locate card: Synthetic native vote' }).click();
    await page.getByRole('button', { name: 'Close voting controls' }).click();
    const badge = page.locator('[data-voting-badge]');
    await expect(badge).toHaveAttribute('aria-label', 'Synthetic native vote, Your votes: 0');
    const point = () => page.locator('affine-edgeless-root').evaluate((el, id) => {
      const gfx = (el as HTMLElement & { gfx: GfxController }).gfx, model = gfx.getElementById(id)!;
      if (!('elementBound' in model)) throw new Error('Missing shape');
      const b = model.elementBound, [x,y] = gfx.viewport.toViewCoord(b.x+b.w/2,b.y+b.h/2), rect = el.getBoundingClientRect();
      return { x: x+rect.left, y: y+rect.top };
    }, h.shapeIds[0]!);
    const gate = new Promise<void>(resolve => { release = resolve; });
    await page.route(`**/api/boards/${h.boardId}/voting/actions`, async route => {
      if (route.request().method() === 'POST' && route.request().postDataJSON().action === 'add') await gate;
      await route.continue();
    });
    const p = await point(); await page.mouse.click(p.x,p.y);
    await expect(page.locator('.voting-mode')).toContainText('Saving vote…');
    await expect(badge).toHaveAttribute('aria-label', 'Synthetic native vote, Your votes: 0');
    await expect(badge).toBeDisabled(); release();
    await expect(badge).toHaveAttribute('aria-label', 'Synthetic native vote, Your votes: 1');
    await badge.click(); await expect(badge).toHaveAttribute('aria-label', 'Synthetic native vote, Your votes: 2');
    await page.locator('.voting-badge-remove').click(); await expect(badge).toHaveAttribute('aria-label', 'Synthetic native vote, Your votes: 1');
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await page.mouse.click(p.x,p.y);
    await expect(badge).toHaveAttribute('aria-label', 'Synthetic native vote, Your votes: 1');
    await moveNativeShape(page, h.shapeIds[0]!, 60, 40);
    await expect(badge).toHaveAttribute('aria-label', 'Synthetic native vote, Your votes: 1');
    let moved = await point(); expect(Math.hypot(moved.x-p.x,moved.y-p.y)).toBeGreaterThan(20);
    await page.getByRole('button', { name: 'Vote', exact: true }).click();
    await moveNativeShape(page, h.shapeIds[0]!, 30, 20);
    const handle = page.locator('.handle[aria-label="bottom-right"] .resize');
    await expect(handle).toBeVisible();
    const grip = (await handle.boundingBox())!, beforeResize = await shapeBounds(page, h.shapeIds[0]!);
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
    await Promise.all([page.waitForResponse(response => response.url().endsWith('/live/reserve') && response.ok()), page.mouse.down()]);
    await page.mouse.move(grip.x + 40, grip.y + 30, { steps: 8 }); await page.mouse.up();
    await expect.poll(() => shapeBounds(page, h.shapeIds[0]!)).not.toBe(beforeResize);
    moved = await point();
    await expect(badge).toHaveAttribute('aria-label', 'Synthetic native vote, Your votes: 1');
    await page.mouse.dblclick(moved.x,moved.y);
    await page.keyboard.type(' edited'); await page.keyboard.press('Escape');
    await expect.poll(() => page.locator('affine-edgeless-root').evaluate((el, id) => {
      const model = (el as HTMLElement & { gfx: GfxController }).gfx.getElementById(id);
      return model && 'text' in model ? String(model.text) : '';
    }, h.shapeIds[0]!)).toContain('edited');
    await expect(badge).toHaveAttribute('aria-label', 'Synthetic native vote, Your votes: 1');
    await expect(page.locator('.voting-badges')).toHaveCSS('z-index', '12');
    const overlapBadge = async (target: import('@playwright/test').Locator) => {
      const box = (await target.boundingBox())!;
      return badge.evaluate((el, box) => {
        const group = el.parentElement as HTMLElement, overlay = group.parentElement!.getBoundingClientRect();
        const prior = group.style.cssText;
        group.style.left = `${box.x - overlay.x}px`; group.style.top = `${box.y - overlay.y}px`;
        return prior;
      }, box);
    };
    await page.getByRole('button', { name: 'Color', exact: true }).click();
    const slider = page.getByRole('slider', { name: 'Fill transparency' });
    await expect(slider).toBeVisible();
    const prior = await overlapBadge(slider);
    await slider.click({ trial: true });
    await badge.evaluate((el, style) => { (el.parentElement as HTMLElement).style.cssText = style; }, prior);
    await page.mouse.click(1000, 650);
    await expect(slider).toBeHidden();
    await page.screenshot({ path: info.outputPath('voting-canvas-badge.png') });
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    const heading = page.getByRole('heading', { name: 'Voting', exact: true });
    const panelPrior = await overlapBadge(heading);
    await heading.click({ trial: true });
    await badge.evaluate((el, style) => { (el.parentElement as HTMLElement).style.cssText = style; }, panelPrior);
    await page.getByRole('button', { name: 'Close voting controls' }).click();
    await page.setViewportSize({ width: 390, height: 800 });
    await page.getByRole('button', { name: 'More board actions', exact: true }).click();
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await page.screenshot({ path: info.outputPath('voting-compact-ballot-390.png') });
  } finally { release(); if (!h.pages.owner.isClosed()) await h.pages.owner.unrouteAll({ behavior: 'wait' }); await h.close(); }
});
