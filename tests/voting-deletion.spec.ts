import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';
import * as Y from 'yjs';

test('@09-04 native deletion refunds confirmed votes', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  let releaseDelete = () => {};
  try {
    const page = h.pages.owner;
    for (const actor of Object.values(h.pages)) await actor.goto('/');
    const binding = h.service.database.prepare('SELECT content_doc_id FROM boards WHERE id=?').get(h.boardId) as { content_doc_id: string };
    const stored = h.service.database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(binding.content_doc_id) as { update_bytes: Buffer };
    const doc = new Y.Doc();
    try {
      Y.applyUpdate(doc,stored.update_bytes);
      const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
      const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>;
      elements.get(h.shapeIds[0]!)!.set('text',new Y.Text('Synthetic voting card'));
      h.service.database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)),binding.content_doc_id);
    } finally { doc.destroy(); }
    for (const actor of Object.values(h.pages)) await h.open(actor);
    const point = await page.locator('affine-edgeless-root').evaluate((element, id) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const model = gfx.getElementById(id)!;
      if (!('elementBound' in model)) throw new Error('Missing native card bounds');
      const b = model.elementBound, rect = element.getBoundingClientRect();
      const [x, y] = gfx.viewport.toViewCoord(b.x + 12, b.y + 12);
      const [clearX, clearY] = gfx.viewport.toViewCoord(b.x - 40, b.y + b.h + 40);
      return { x: rect.left + x, y: rect.top + y, clearX: rect.left + clearX, clearY: rect.top + clearY };
    }, h.shapeIds[0]!);
    await page.mouse.click(point.x, point.y);
    await expect(page.getByRole('button', { name: 'Voting', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Voting controls' }).locator('summary').filter({ hasText: 'Synthetic voting card' })).toBeVisible();
    await page.getByRole('checkbox', { name: 'Invite Synthetic Owner', exact: true }).check();
    await page.getByRole('button', { name: 'Start voting', exact: true }).click();
    await page.getByRole('button', { name: 'Join voting', exact: true }).click();
    await page.getByRole('button', { name: 'Add vote: Synthetic voting card', exact: true }).click();
    await expect(page.getByText('4 of 5 votes remaining', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Close voting controls' }).click();
    await page.mouse.click(point.clearX, point.clearY);
    await page.mouse.click(point.x, point.y);
    await expect.poll(() => page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.selection.editing)).toBe(false);
    await expect.poll(() => page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.selection.selectedElements.map(model => model.id))).toContain(h.shapeIds[0]);
    await page.locator('editor-host').focus();
    let entered!: () => void;
    const arrived = new Promise<void>(resolve => { entered = resolve; });
    const gate = new Promise<void>(resolve => { releaseDelete = resolve; });
    await page.route(`**/docs/${binding.content_doc_id}/push`, async route => { entered(); await gate; await route.continue(); }, { times: 1 });
    const deleted = page.waitForResponse(response => response.url().endsWith('/live/release') && response.ok());
    await page.keyboard.press('Delete'); await arrived;
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByText('Checking card availability…', { exact: true })).toBeVisible();
    await expect(page.getByText('4 of 5 votes remaining', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Add vote: Synthetic voting card', exact: true })).toBeDisabled();
    releaseDelete(); await deleted;
    await expect.poll(() => h.service.database.prepare('SELECT available FROM voting_cards').get()).toEqual({ available: 0 });
    await expect(page.getByText('5 of 5 votes remaining', { exact: true })).toBeVisible();
    await expect(page.getByText('A card was deleted. 1 of your votes was returned.', { exact: true })).toBeVisible();
    await expect(page.getByText('All eligible cards were deleted. An Owner or Editor can end or cancel voting.', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Add vote: Synthetic voting card', exact: true })).toHaveCount(0);
    expect(h.service.database.prepare('SELECT count FROM voting_ballots').all()).toEqual([]);
    await page.getByRole('button', { name: 'Close voting controls' }).click();
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(() => h.service.database.prepare('SELECT available,generation FROM voting_cards').get()).toEqual({ available: 1, generation: 3 });
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByText('This card is eligible again. Previous votes were removed; cast your votes again if you choose.', { exact: true })).toBeVisible();
    await expect(page.getByText('Your votes: 0', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Add vote: Synthetic voting card', exact: true }).click();
    await expect(page.getByText('4 of 5 votes remaining', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Close voting controls' }).click();
    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect.poll(() => h.service.database.prepare('SELECT available,generation FROM voting_cards').get()).toEqual({ available: 0, generation: 4 });
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByText('5 of 5 votes remaining', { exact: true })).toBeVisible();
    expect(h.service.database.prepare('SELECT state FROM voting_sessions').get()).toEqual({ state: 'active' });
  } finally { releaseDelete(); await h.close(); }
});
