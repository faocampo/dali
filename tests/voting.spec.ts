import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';
import * as Y from 'yjs';

test('@09-01 selected native card starts a durable invitation without joining', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor', 'viewer']);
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
      const [x, y] = gfx.viewport.toViewCoord(b.x + b.w / 2, b.y + b.h / 2);
      return { x: rect.left + x, y: rect.top + y };
    }, h.shapeIds[0]!);
    await page.mouse.click(point.x, point.y);
    await expect(page.getByRole('button', { name: 'Voting', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByText('Synthetic voting card', { exact: true })).toBeVisible();
    const invite = page.getByRole('checkbox', { name: 'Invite Synthetic Owner', exact: true });
    await expect(invite).not.toBeChecked();
    await invite.check();
    await expect(page.getByRole('spinbutton', { name: 'Votes for Synthetic Owner', exact: true })).toHaveValue('5');
    await page.getByRole('button', { name: 'Start voting', exact: true }).click();
    await expect(page.getByText('Join to use your 5 votes. You can change your votes until voting ends.', { exact: true })).toBeVisible();
    const before = h.service.database.prepare('SELECT id FROM voting_sessions WHERE board_id=?').get(h.boardId);
    expect(h.service.database.prepare('SELECT allowance,joined FROM voting_participants WHERE board_id=?').all(h.boardId)).toEqual([{ allowance: 5, joined: 0 }]);
    await page.reload();
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByText('Join to use your 5 votes. You can change your votes until voting ends.', { exact: true })).toBeVisible();
    expect(h.service.database.prepare('SELECT id FROM voting_sessions WHERE board_id=?').get(h.boardId)).toEqual(before);
    await h.pages.viewer.reload();
    await h.pages.viewer.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(h.pages.viewer.getByText('You are observing this vote', { exact: true })).toBeVisible();
    await expect(h.pages.viewer.getByRole('button', { name: 'Start voting', exact: true })).toHaveCount(0);
  } finally { await h.close(); }
});
