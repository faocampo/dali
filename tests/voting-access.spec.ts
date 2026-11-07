import { votingActionName } from './voting-accessible-names';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';
import * as Y from 'yjs';

import type { Browser } from '@playwright/test';
async function setupVoting(browser: Browser, baseURL: string, actor: 'owner' | 'editor' = 'owner') {
  const h = await setupFollowBoard(browser,baseURL,['owner','editor']);
  try {
    let page = h.pages.owner;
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
    await page.getByRole('checkbox', { name: actor === 'owner' ? 'Invite Synthetic Owner' : 'Invite Synthetic Editor', exact: true }).check();
    await page.getByRole('button', { name: 'Start voting', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Voting controls' })).not.toContainText('unconfirmed');
    if (actor === 'editor') { page = h.pages.editor; await page.getByRole('button',{ name: 'Voting', exact: true }).click(); }
    await expect(page.getByRole('button', { name: 'Join voting', exact: true })).toBeEnabled();
    await page.getByRole('button', { name: 'Join voting', exact: true }).click();
    await expect(page.getByRole('button', { name: votingActionName('Add vote: Synthetic voting card') })).toBeEnabled();

    return h;
  } catch (error) { await h.close(); throw error; }
}

test('@09-06 board replacement clears private ballot while an old poll response is held', async ({ browser,baseURL }) => {
  const h = await setupVoting(browser,baseURL!);
  let release!: () => void;
  try {
    const page = h.pages.owner;
    let entered!: () => void; const arrived = new Promise<void>(resolve => { entered = resolve; });
    const held = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/live/poll',async route => {
      const data = route.request().postDataJSON();
      const response = await route.fetch({ postData: JSON.stringify({ ...data, waitMs: 0 }) });
      expect((await response.json()).voting.invitation.joined).toBe(true);
      entered(); await held;
      await route.fulfill({ response });
    },{ times: 1 });
    await page.getByRole('button',{ name: votingActionName('Add vote: Synthetic voting card') }).click();
    await arrived;
    const epoch = (h.service.database.prepare('SELECT epoch FROM recovery_state').get() as { epoch: string }).epoch;
    const created = await page.request.post('/api/boards',{ headers: { Origin: h.service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': h.accounts.owner, 'X-Dali-Recovery-Epoch': epoch }, data: { title: 'Synthetic replacement board', operationId: crypto.randomUUID() } });
    expect(created.status()).toBe(201);
    await page.goto(`/?board=${(await created.json()).summary.id}`);
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
    release();
    await page.getByRole('button',{ name: 'Voting', exact: true }).click();
    await expect(page.getByText(/votes remaining|Your votes:/)).toHaveCount(0);
    await expect(page.getByRole('button',{ name: votingActionName('Add vote: Synthetic voting card') })).toHaveCount(0);
  } finally { release?.(); await h.close(); }
});

test('@09-06 write downgrade becomes observation and preserves the acknowledged ballot', async ({ browser,baseURL }) => {
  const h = await setupVoting(browser,baseURL!,'editor');
  let stopObservingThumbnail: (() => Promise<void>) | undefined;
  try {
    const page = h.pages.editor;
    await page.getByRole('button',{ name: votingActionName('Add vote: Synthetic voting card') }).click();
    await expect(page.getByText('4 of 5 votes remaining',{ exact: true })).toBeVisible();
    stopObservingThumbnail = await h.expectThumbnailRevocation(page);
    h.service.database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(h.boardId,h.accounts.editor);
    await expect(page.getByRole('button',{ name: votingActionName('Add vote: Synthetic voting card') })).toHaveCount(0);
    await expect(page.getByRole('region',{ name: 'Voting controls' })).toHaveCount(0);
    await page.getByRole('button',{ name: 'Voting', exact: true }).click();
    await expect(page.getByText('You are observing this vote',{ exact: true })).toBeVisible();
    await expect(page.getByText(/votes remaining|Your votes:/)).toHaveCount(0);
    expect(h.service.database.prepare('SELECT count FROM voting_ballots WHERE account_id=?').all(h.accounts.editor)).toEqual([{ count: 1 }]);
  } finally {
    try {
      if (stopObservingThumbnail) {
        await h.pages.editor.unrouteAll({ behavior: 'wait' });
        await stopObservingThumbnail();
      }
    } finally { await h.close(); }
  }
});

test('@09-06 account replacement ignores a held prior-account action response', async ({ browser,baseURL }) => {
  const h = await setupVoting(browser,baseURL!);
  let release!: () => void;
  try {
    const page = h.pages.owner;
    let entered!: () => void; const arrived = new Promise<void>(resolve => { entered = resolve; });
    const held = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/voting/actions',async route => {
      const response = await route.fetch();
      expect(response.status()).toBe(200);
      expect((await response.json()).invitation.remaining).toBe(4);
      entered(); await held;
      await route.fulfill({ response });
    },{ times: 1 });
    await page.getByRole('button',{ name: votingActionName('Add vote: Synthetic voting card') }).click();
    await arrived;
    await page.getByLabel('Account for Synthetic Owner',{ exact: true }).click();
    await page.getByRole('button',{ name: 'Sign out of Dalí', exact: true }).click();
    await expect(page.getByRole('heading',{ name: "You're signed out of Dalí", exact: true })).toBeVisible();
    await h.contexts.owner.clearCookies({ name: 'dali_fixture_identity' });
    await page.goto('/auth/start');
    await page.getByRole('link',{ name: 'Synthetic Viewer', exact: true }).click();
    await page.waitForURL(url => url.origin === h.service.origin && !url.pathname.startsWith('/auth/'));
    const session = await page.request.get('/api/session');
    expect((await session.json()).accountId).not.toBe(h.accounts.owner);
    release();
    await expect(page.getByRole('region',{ name: 'Voting controls' })).toHaveCount(0);
    await expect(page.getByText(/votes remaining|Your votes:|Synthetic voting card/)).toHaveCount(0);
    expect(h.service.database.prepare('SELECT count FROM voting_ballots WHERE account_id=?').all(h.accounts.owner)).toEqual([{ count: 1 }]);
  } finally { release?.(); await h.close(); }
});
