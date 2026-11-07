import { votingActionName } from './voting-accessible-names';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';
import * as Y from 'yjs';
import { acceptanceService, accessIdentityLabels } from './access-fixtures';
import { seedCollaborationShapes } from './collaboration-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';
import { randomUUID } from 'node:crypto';
import type { BrowserContext, Page } from '@playwright/test';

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
    await page.getByRole('button', { name: votingActionName('Add vote: Synthetic voting card') }).click();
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
    await expect(page.getByRole('button', { name: votingActionName('Add vote: Synthetic voting card') })).toBeDisabled();
    releaseDelete(); await deleted;
    await expect.poll(() => h.service.database.prepare('SELECT available FROM voting_cards').get()).toEqual({ available: 0 });
    await expect(page.getByText('5 of 5 votes remaining', { exact: true })).toBeVisible();
    await expect(page.getByText('A card was deleted. 1 of your votes was returned.', { exact: true })).toBeVisible();
    await expect(page.getByText('All eligible cards were deleted. An Owner or Editor can end or cancel voting.', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: votingActionName('Add vote: Synthetic voting card') })).toHaveCount(0);
    expect(h.service.database.prepare('SELECT count FROM voting_ballots').all()).toEqual([]);
    await page.getByRole('button', { name: 'Close voting controls' }).click();
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(() => h.service.database.prepare('SELECT available,generation FROM voting_cards').get()).toEqual({ available: 1, generation: 3 });
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByText('This card is eligible again. Previous votes were removed; cast your votes again if you choose.', { exact: true })).toBeVisible();
    await expect(page.getByText('Your votes: 0', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: votingActionName('Add vote: Synthetic voting card') }).click();
    await expect(page.getByText('4 of 5 votes remaining', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Close voting controls' }).click();
    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect.poll(() => h.service.database.prepare('SELECT available,generation FROM voting_cards').get()).toEqual({ available: 0, generation: 4 });
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByText('5 of 5 votes remaining', { exact: true })).toBeVisible();
    expect(h.service.database.prepare('SELECT state FROM voting_sessions').get()).toEqual({ state: 'active' });
  } finally { releaseDelete(); await h.close(); }
});

test('@09-04 rejected native deletion retains acknowledged votes on authoritative readback', async ({ browser, baseURL }, info) => {
  const service = await acceptanceService(baseURL!);
  const contexts: BrowserContext[] = [], errors: { text: string; url?: string }[] = [];
  let rejectedPath = '', rejectedResponses = 0;
  let inspectedPage: Page | undefined, inspectedCard = '';
  const signIn = async () => {
    const context = await browser.newContext({ baseURL: service.origin }); contexts.push(context);
    const page = await context.newPage();
    page.on('pageerror',error => errors.push({ text: error.message }));
    page.on('console',message => { if (message.type() === 'error') errors.push({ text: message.text(), url: message.location().url }); });
    page.on('response',response => { if (response.url() === rejectedPath && response.status() === 500) rejectedResponses++; });
    await page.goto('/auth/start'); await page.getByRole('link',{ name: accessIdentityLabels.owner, exact: true }).click();
    await page.waitForURL(url => url.origin === service.origin && !url.pathname.startsWith('/auth/'));
    return { context, page };
  };
  try {
    const { context, page } = await signIn();
    const accountId = (await (await context.request.get('/api/session')).json()).accountId as string;
    const created = await context.request.post('/api/boards',{ headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': accountId, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) }, data: { operationId: randomUUID(), title: 'Synthetic rollback vote' } });
    expect(created.status()).toBe(201); const boardId = (await created.json()).summary.id as string;
    const [cardId] = await seedCollaborationShapes(page,service.database,boardId);
    const binding = service.database.prepare('SELECT content_doc_id FROM boards WHERE id=?').get(boardId) as { content_doc_id: string };
    const bytes = () => (service.database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(binding.content_doc_id) as { update_bytes: Buffer }).update_bytes;
    const doc = new Y.Doc(); Y.applyUpdate(doc,bytes());
    const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
    const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>;
    elements.get(cardId!)!.set('text',new Y.Text('Synthetic rollback card'));
    service.database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)),binding.content_doc_id); doc.destroy();
    await page.goto(`/?board=${boardId}`); await expect(page.locator('affine-edgeless-root')).toBeVisible();
    const select = async (target: Page) => {
      const point = await target.locator('affine-edgeless-root').evaluate((element,id) => {
        const gfx = (element as HTMLElement & { gfx: GfxController }).gfx, model = gfx.getElementById(id)!;
        if (!('elementBound' in model)) throw new Error('Missing card');
        const b = model.elementBound, rect = element.getBoundingClientRect();
        const [x,y] = gfx.viewport.toViewCoord(b.x+12,b.y+12), [cx,cy] = gfx.viewport.toViewCoord(b.x-40,b.y+b.h+40);
        return { x: x+rect.left,y: y+rect.top,cx: cx+rect.left,cy: cy+rect.top };
      },cardId!);
      await target.mouse.click(point.cx,point.cy); await target.mouse.click(point.x,point.y);
      await expect.poll(() => target.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.selection.selectedElements.map(model => model.id))).toEqual([cardId]);
      await expect.poll(() => target.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.selection.editing)).toBe(false);
    };
    await select(page); await page.getByRole('button',{ name: 'Voting',exact: true }).click();
    await page.getByRole('checkbox',{ name: 'Invite Synthetic Owner',exact: true }).check();
    await page.getByRole('button',{ name: 'Start voting',exact: true }).click();
    await page.getByRole('button',{ name: 'Join voting',exact: true }).click();
    await page.getByRole('button',{ name: votingActionName('Add vote: Synthetic rollback card') }).click();
    await expect(page.getByText('4 of 5 votes remaining',{ exact: true })).toBeVisible();
    await page.getByRole('button',{ name: 'Close voting controls' }).click(); await select(page);
    const before = bytes();
    service.database.exec("CREATE TRIGGER synthetic_rollback BEFORE UPDATE ON board_documents BEGIN SELECT RAISE(ABORT, 'synthetic rollback'); END;");
    rejectedPath = `${service.origin}/api/boards/${boardId}/docs/${binding.content_doc_id}/push`;
    const rejected = page.waitForResponse(response => response.url() === rejectedPath && response.status() === 500);
    await page.locator('editor-host').focus(); await page.keyboard.press('Delete');
    expect(await (await rejected).json()).toEqual({ code: 'REQUEST_FAILED' });
    expect(bytes()).toEqual(before);
    expect(service.database.prepare('SELECT available,generation FROM voting_cards').get()).toEqual({ available: 1,generation: 1 });
    expect(service.database.prepare('SELECT count FROM voting_ballots').all()).toEqual([{ count: 1 }]);
    await page.getByRole('button',{ name: 'Voting',exact: true }).click();
    await expect(page.getByText('4 of 5 votes remaining',{ exact: true })).toBeVisible();
    await expect(page.getByText(/of your votes .* returned/)).toHaveCount(0);
    const fresh = await signIn(); inspectedPage = fresh.page; inspectedCard = cardId!;
    await fresh.page.goto(`/?board=${boardId}`);
    await fresh.page.getByRole('button',{ name: 'Voting',exact: true }).click();
    await expect(fresh.page.getByText('4 of 5 votes remaining',{ exact: true })).toBeVisible();
    await expect.poll(() => fresh.page.locator('affine-edgeless-root').evaluate((element,id) => !!(element as HTMLElement & { gfx: GfxController }).gfx.getElementById(id), cardId!)).toBe(true);
    await expect(fresh.page.getByRole('button',{ name: votingActionName('Add vote: Synthetic rollback card') })).toBeEnabled();
    await expect(fresh.page.getByText('Checking card availability…',{ exact: true })).toHaveCount(0);
    expect(bytes()).toEqual(before);
  } catch (error) {
    await info.attach('primary-failure', { body: String(error), contentType: 'text/plain' });
    if (inspectedPage && !inspectedPage.isClosed()) {
      await info.attach('fresh-page', { body: await inspectedPage.screenshot(), contentType: 'image/png' });
      await info.attach('fresh-native-state', { body: JSON.stringify(await inspectedPage.evaluate(id => {
        const root = document.querySelector('affine-edgeless-root') as (HTMLElement & { gfx?: GfxController }) | null;
        return { root: !!root, model: !!root?.gfx?.getElementById(id), editing: root?.gfx?.selection.editing, selected: root?.gfx?.selection.selectedElements.map(model => model.id), text: document.body.innerText };
      }, inspectedCard)), contentType: 'application/json' });
    }
    throw error;
  } finally {
    await Promise.all(contexts.map(context => context.close())); await service.close();
    const expected = errors.filter(error => error.url === rejectedPath && /Failed to load resource.*500/.test(error.text));
    expect(errors.filter(error => !expected.includes(error)),'unexpected console or page errors').toEqual([]);
    expect(expected.length).toBeLessThanOrEqual(rejectedResponses);
  }
});

test('@09-07 deleted completed result keeps rank and total and authoritative Undo restores locate', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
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
    await page.getByRole('button', { name: votingActionName('Add vote: Synthetic voting card') }).click();
    await expect(page.getByText('4 of 5 votes remaining', { exact: true })).toBeVisible();

    await page.getByText('Manage voting',{ exact: true }).click();
    await page.getByRole('button',{ name: 'End voting', exact: true }).click();
    await page.getByRole('dialog',{ name: 'End voting and reveal results?' }).getByRole('button',{ name: 'End and show results' }).click();
    await expect(page.getByRole('listitem',{ name: 'Rank 1, Synthetic voting card, 1 vote', exact: true })).toBeVisible();
    await page.getByRole('button',{ name: 'Close voting controls' }).click();
    await page.mouse.click(point.clearX,point.clearY); await page.mouse.click(point.x,point.y);
    await expect.poll(() => page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.selection.editing)).toBe(false);
    await expect.poll(() => page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.selection.selectedElements.map(model => model.id))).toContain(h.shapeIds[0]);
    await page.locator('editor-host').focus(); await page.keyboard.press('Delete');
    await expect.poll(() => h.service.database.prepare('SELECT available FROM voting_cards').get()).toEqual({ available: 0 });
    await page.getByRole('button',{ name: 'Voting', exact: true }).click();
    const panel = page.getByRole('region',{ name: 'Voting controls' });
    await expect(panel.getByRole('listitem',{ name: 'Rank 1, Deleted card, 1 vote', exact: true })).toBeVisible();
    await expect(panel.getByText('Synthetic voting card',{ exact: true })).toHaveCount(0);
    await expect(panel.getByRole('button',{ name: /^Locate card:/ })).toHaveCount(0);
    expect(h.service.database.prepare('SELECT total FROM voting_results').all()).toEqual([{ total: 1 }]);
    await page.getByRole('button',{ name: 'Close voting controls' }).click();
    await page.getByRole('button',{ name: 'Undo', exact: true }).click();
    await expect.poll(() => h.service.database.prepare('SELECT available FROM voting_cards').get()).toEqual({ available: 1 });
    await page.getByRole('button',{ name: 'Voting', exact: true }).click();
    await expect(panel.getByRole('listitem',{ name: 'Rank 1, Synthetic voting card, 1 vote', exact: true })).toBeVisible();
    await expect(panel.getByRole('button',{ name: 'Locate card: Synthetic voting card', exact: true })).toBeEnabled();
    await panel.getByRole('button',{ name: 'Locate card: Synthetic voting card', exact: true }).click();
    await expect(panel.getByText('This card cannot be located yet. Check again after the canvas updates.',{ exact: true })).toHaveCount(0);
    expect(h.service.database.prepare('SELECT total FROM voting_results').all()).toEqual([{ total: 1 }]);
    expect(h.service.database.prepare('SELECT * FROM voting_ballots').all()).toEqual([]);
  } finally { await h.close(); }
});
