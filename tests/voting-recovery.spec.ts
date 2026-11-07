import { votingActionName } from './voting-accessible-names';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';
import * as Y from 'yjs';

import type { Browser } from '@playwright/test';
async function setupVoting(browser: Browser, baseURL: string) {
  const h = await setupFollowBoard(browser,baseURL,['owner']);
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
    await expect(page.getByRole('region', { name: 'Voting controls' })).not.toContainText('unconfirmed');
    await expect(page.getByRole('button', { name: 'Join voting', exact: true })).toBeEnabled();
    await page.getByRole('button', { name: 'Join voting', exact: true }).click();
    await expect(page.getByRole('button', { name: votingActionName('Add vote: Synthetic voting card') })).toBeEnabled();

    return h;
  } catch (error) { await h.close(); throw error; }
}

for (const committed of [false, true]) test(`@09-05 refresh resolves ${committed ? "committed" : "unapplied"} immutable intent without recasting`, async ({ browser, baseURL }) => {
  const h = await setupVoting(browser, baseURL!);
  try {
    const page = h.pages.owner;
    let posts = 0;
    page.on('request', request => { if (request.url().endsWith('/voting/actions')) posts++; });
    await page.route('**/voting/actions', async route => {
      if (committed) expect((await route.fetch()).status()).toBe(200);
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{' });
    }, { times: 1 });
    await page.getByRole('button', { name: votingActionName('Add vote: Synthetic voting card') }).click();
    await expect(page.getByText('This action is unconfirmed. Check its status before trying again.', { exact: true })).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Check status', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Check status', exact: true }).click();
    await expect(page.getByRole('button', { name: votingActionName('Add vote: Synthetic voting card') })).toBeEnabled();
    await expect(page.getByText(`${committed ? 4 : 5} of 5 votes remaining`, { exact: true })).toBeVisible();
    expect(posts).toBe(1);
    expect(h.service.database.prepare('SELECT count FROM voting_ballots').all()).toEqual(committed ? [{ count: 1 }] : []);
  } finally { await h.close(); }
});

test('@09-05 storage quota prevents transport and preserves confirmed readable votes', async ({ browser, baseURL }) => {
  const h = await setupVoting(browser,baseURL!);
  try {
    const page = h.pages.owner; let posts = 0;
    page.on('request',request => { if (request.url().endsWith('/voting/actions')) posts++; });
    await page.evaluate(() => {
      const original = IDBObjectStore.prototype.add;
      IDBObjectStore.prototype.add = function(...args) {
        if (this.transaction.db.name === 'dali-voting') throw new DOMException('Synthetic quota','QuotaExceededError');
        return original.apply(this,args);
      };
    });
    await page.getByRole('button',{ name: votingActionName('Add vote: Synthetic voting card') }).click();
    await expect(page.getByText('Your action could not be saved on this device. Try again before voting.',{ exact: true })).toBeVisible();
    await expect(page.getByText('5 of 5 votes remaining',{ exact: true })).toBeVisible();
    await expect(page.getByRole('button',{ name: 'Locate card: Synthetic voting card',exact: true })).toBeEnabled();
    expect(posts).toBe(0); expect(h.service.database.prepare('SELECT count FROM voting_ballots').all()).toEqual([]);
  } finally { await h.close(); }
});

test('@09-05 another tab fences a held original and refresh retains ownership without recasting', async ({ browser, baseURL }, info) => {
  const h = await setupVoting(browser,baseURL!); let release = () => {}, drained = Promise.resolve();
  let routeFailure: unknown, primaryFailure = false;
  try {
    const page = h.pages.owner, second = await page.context().newPage(); await h.open(second);
    await second.getByRole('button',{ name: 'Voting',exact: true }).click();
    await expect(second.getByRole('button',{ name: votingActionName('Add vote: Synthetic voting card') })).toBeEnabled();
    let arrived!: () => void; const entered = new Promise<void>(resolve => { arrived = resolve; });
    const held = new Promise<void>(resolve => { release = resolve; });
    let posts = 0; page.context().on('request',request => { if (request.url().endsWith('/voting/actions')) posts++; });
    await page.route('**/voting/actions',async route => {
      let finished!: () => void;
      drained = new Promise<void>(resolve => { finished = resolve; });
      arrived();
      try { await held; const response = await route.fetch(); expect((await response.json()).acknowledged).toBe(false); await route.fulfill({ response }); }
      catch (error) { routeFailure = error; }
      finally { finished(); }
    },{ times: 1 });
    await page.getByRole('button',{ name: votingActionName('Add vote: Synthetic voting card') }).click(); await entered;
    await expect(page.getByRole('button', { name: /^Add vote:/ })).toHaveAccessibleName('Add vote: Synthetic voting card, Your votes: 0');
    await expect(page.getByRole('button', { name: /^Remove vote:/ })).toHaveAccessibleName('Remove vote: Synthetic voting card, Your votes: 0');
    await expect(second.getByRole('button',{ name: votingActionName('Add vote: Synthetic voting card') })).toBeDisabled();
    await second.reload(); await second.getByRole('button',{ name: 'Voting',exact: true }).click();
    await expect(second.getByRole('button',{ name: 'Check status',exact: true })).toBeVisible();
    await second.getByRole('button',{ name: 'Check status',exact: true }).click();
    await expect(second.getByRole('button',{ name: votingActionName('Add vote: Synthetic voting card') })).toBeEnabled();
    release();
    await expect(page.getByRole('button',{ name: 'Check status',exact: true })).toBeVisible();
    await page.getByRole('button',{ name: 'Check status',exact: true }).click();
    await expect(page.getByRole('button',{ name: votingActionName('Add vote: Synthetic voting card') })).toBeEnabled();
    expect(posts).toBe(1); expect(h.service.database.prepare('SELECT count FROM voting_ballots').all()).toEqual([]);
  } catch (error) {
    primaryFailure = true;
    await info.attach('primary-failure', { body: String(error), contentType: 'text/plain' });
    for (const [index, page] of h.pages.owner.context().pages().entries()) {
      if (!page.isClosed()) {
        await info.attach(`tab-${index}-failure`, { body: await page.screenshot(), contentType: 'image/png' });
        await info.attach(`tab-${index}-state`, { body: JSON.stringify(await page.evaluate(() => ({ visibility: document.visibilityState, voting: document.querySelector('.voting-panel')?.textContent }))), contentType: 'application/json' });
      }
    }
    throw error;
  } finally {
    release(); await drained;
    if (routeFailure) await info.attach('held-route-failure', { body: String(routeFailure), contentType: 'text/plain' });
    await h.close();
    if (!primaryFailure && routeFailure) throw routeFailure;
  }
});

test('@09-05 simultaneous tabs without notifications share one durable pending owner', async ({ browser, baseURL }) => {
  const h = await setupVoting(browser,baseURL!); let release = () => {};
  try {
    const page = h.pages.owner;
    await page.evaluate(() => { Object.defineProperty(window,'BroadcastChannel',{ value: undefined,configurable: true }); });
    const second = await page.context().newPage();
    await second.addInitScript(() => { Object.defineProperty(window,'BroadcastChannel',{ value: undefined,configurable: true }); });
    await h.open(second); await second.getByRole('button',{ name: 'Voting',exact: true }).click();
    const add = (target: typeof page) => target.getByRole('button',{ name: votingActionName('Add vote: Synthetic voting card') });
    await expect(add(second)).toBeEnabled();
    const held = new Promise<void>(resolve => { release = resolve; }); let posts = 0;
    await page.context().route('**/voting/actions',async route => { posts++; await held; await route.fulfill({ status: 200,contentType: 'application/json',body: '{' }); });
    await Promise.all([add(page).click(),add(second).click()]);
    await expect.poll(() => posts).toBe(1);
    await expect(add(page)).toBeDisabled(); await expect(add(second)).toBeDisabled();
    const rows = await second.evaluate(() => new Promise<unknown[]>((resolve,reject) => {
      const opened = indexedDB.open('dali-voting',1); opened.onerror = () => reject(opened.error);
      opened.onsuccess = () => { const db = opened.result, tx = db.transaction('pending'); const request = tx.objectStore('pending').getAll(); request.onsuccess = () => resolve(request.result); tx.oncomplete = () => db.close(); };
    }));
    expect(rows).toHaveLength(1); release();
    await expect(page.getByRole('button',{ name: 'Check status',exact: true })).toBeVisible();
    await expect(second.getByRole('button',{ name: 'Check status',exact: true })).toBeVisible();
    expect(posts).toBe(1);
  } finally { release(); await h.close(); }
});

test('@09-05 reconnect honors a canceled session and never recasts the original vote', async ({ browser, baseURL }) => {
  const h = await setupVoting(browser,baseURL!);
  try {
    const page = h.pages.owner; let posts = 0;
    page.on('request',request => { if (request.url().endsWith('/voting/actions')) posts++; });
    await page.route('**/voting/actions',async route => { expect((await route.fetch()).status()).toBe(200); await route.fulfill({ status: 200,contentType: 'application/json',body: '{' }); },{ times: 1 });
    await page.getByRole('button',{ name: votingActionName('Add vote: Synthetic voting card') }).click();
    await expect(page.getByRole('button',{ name: 'Check status',exact: true })).toBeVisible();
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    h.service.database.transaction(() => {
      h.service.database.prepare('DELETE FROM voting_ballots WHERE board_id=?').run(h.boardId);
      h.service.database.prepare("UPDATE voting_sessions SET state='canceled',ended_at=?,public_revision=public_revision+1 WHERE board_id=?").run(Date.now(),h.boardId);
      h.service.database.prepare('UPDATE voting_board_state SET public_revision=public_revision+1 WHERE board_id=?').run(h.boardId);
    })();
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(page.getByText('Your action was confirmed.',{ exact: true })).toBeVisible();
    await expect(page.getByRole('heading',{ name: 'Voting canceled',exact: true })).toBeVisible();
    await expect(page.getByText('Your votes:',{ exact: false })).toHaveCount(0);
    await expect(page.getByRole('button',{ name: votingActionName('Add vote: Synthetic voting card') })).toHaveCount(0);
    expect(posts).toBe(1); expect(h.service.database.prepare('SELECT count FROM voting_ballots').all()).toEqual([]);
  } finally { await h.close(); }
});
