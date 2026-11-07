import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';
import * as Y from 'yjs';
import { fileAction } from './app-menu';
import { unzipSync, zipSync } from 'fflate';
import type { Page } from '@playwright/test';
import type { AccountDatabase } from '../server/storage/database';
import { syntheticCanaries } from './access-fixtures';
import { moveLocalShape, moveNativeShape } from './collaboration-fixtures';
import { journalRows } from './recovery-fixtures';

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
    await expect(page.getByRole('button', { name: 'Add vote: Synthetic voting card', exact: true })).toBeEnabled();

    return h;
  } catch (error) { await h.close(); throw error; }
}

const tables = ['voting_board_state', 'voting_sessions', 'voting_cards', 'voting_participants', 'voting_ballots', 'voting_results', 'voting_receipts'];
const rows = (db: AccountDatabase, id: string) => tables.map(table => db.prepare(`SELECT * FROM ${table} WHERE board_id=?`).all(id));
async function nativeCards(page: Page) {
  return page.locator('affine-edgeless-root').evaluate(el => {
    const gfx = (el as HTMLElement & { gfx: GfxController }).gfx;
    return gfx.surface!.elementModels.filter(m => m.type === 'shape').map(m => ({ id: m.id, xywh: m.xywh, text: (m as unknown as { text?: { toString(): string } }).text?.toString() ?? '' }));
  });
}
async function idleEditable(page: Page, database: AccountDatabase, source: string, original: Awaited<ReturnType<typeof nativeCards>>) {
  await expect(page.locator('affine-edgeless-root')).toBeVisible();
  const destination = new URL(page.url()).searchParams.get('board')!;
  expect(destination).not.toBe(source);
  expect(rows(database, destination)).toEqual(tables.map(() => []));
  const cards = await nativeCards(page);
  expect(cards.map(({ xywh, text }) => ({ xywh, text }))).toEqual(original.map(({ xywh, text }) => ({ xywh, text })));
  expect(cards.every(card => original.every(old => old.id !== card.id))).toBe(true);
  await page.getByRole('button', { name: 'Voting', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Start voting', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Join voting', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Close voting controls', exact: true }).click();
  await page.getByRole('button', { name: 'Add sticky note', exact: true }).click();
  await page.getByRole('dialog', { name: 'Note colors', exact: true }).getByRole('button', { name: 'Yellow note', exact: true }).click();
  await expect(page.locator('affine-edgeless-note')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
  return destination;
}

for (const state of ['active', 'completed'] as const) test(`@09-08 ${state} voting stays private through actual duplicate and editable archive import`, async ({ browser, baseURL }) => {
  const h = await setupVoting(browser, baseURL!);
  try {
    const page = h.pages.owner, database = h.service.database;
    await page.getByRole('button', { name: 'Add vote: Synthetic voting card', exact: true }).click();
    await expect(page.getByText('4 of 5 votes remaining', { exact: true })).toBeVisible();
    if (state === 'completed') {
      await page.getByText('Manage voting', { exact: true }).click();
      await page.getByRole('button', { name: 'End voting', exact: true }).click();
      await page.getByRole('dialog', { name: 'End voting and reveal results?' }).getByRole('button', { name: 'End and show results' }).click();
      await expect(page.getByRole('listitem', { name: 'Rank 1, Synthetic voting card, 1 vote', exact: true })).toBeVisible();
    }
    await page.getByRole('button', { name: 'Close voting controls', exact: true }).click();
    await page.locator('input[type=file][accept="image/*"]').setInputFiles({ name: 'synthetic.png', mimeType: 'image/png', buffer: syntheticCanaries().imageBytes });
    await expect(page.locator('affine-edgeless-image')).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    const original = await nativeCards(page), before = rows(database, h.boardId);
    await fileAction(page, 'Export board');
    const downloading = page.waitForEvent('download');
    await page.getByRole('dialog', { name: 'Export board', exact: true }).getByRole('button', { name: 'Download', exact: true }).click();
    const download = await downloading, chunks: Buffer[] = [];
    for await (const chunk of (await download.createReadStream())!) chunks.push(Buffer.from(chunk));
    const files = unzipSync(Buffer.concat(chunks));
    expect(Object.keys(files).filter(name => /vot|receipt|journal|pending/i.test(name))).toEqual([]);
    const serialized = Object.entries(files).filter(([name]) => name.endsWith('.json')).map(([, bytes]) => Buffer.from(bytes).toString()).join('');
    for (const canary of ['voting_sessions', 'voting_ballots', 'voting_results', 'privateRevision', 'voting_receipts', ...database.prepare('SELECT id FROM voting_sessions WHERE board_id=?').all(h.boardId).map(row => (row as { id: string }).id)]) expect(serialized).not.toContain(canary);
    expect(Object.keys(files).filter(name => name.startsWith('assets/'))).toHaveLength(1);
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await page.getByRole('button', { name: 'Main Menu', exact: true }).click();
    await page.getByRole('menuitem', { name: 'File', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Duplicate board', exact: true }).click();
    await page.getByRole('dialog', { name: 'Duplicate board', exact: true }).getByRole('button', { name: 'Duplicate board', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Your boards', exact: true })).toBeVisible();
    const duplicate = database.prepare('SELECT id FROM boards WHERE id<>?').get(h.boardId) as { id: string };
    await page.locator(`[data-board-id="${duplicate.id}"]`).getByRole('link', { name: /^Open / }).click();
    await idleEditable(page, database, h.boardId, original);
    await expect(page.locator('affine-edgeless-image')).toHaveCount(1);
    expect(rows(database, h.boardId)).toEqual(before);
    files['voting.json'] = Buffer.from(JSON.stringify({ session: 'synthetic-forged-session', ballots: [{ count: 99 }], pending: 'synthetic-private-intent' }));
    const imported = await h.contexts.owner.newPage(); await imported.goto('/');
    await imported.getByRole('button', { name: 'Import', exact: true }).click();
    const dialog = imported.getByRole('dialog', { name: 'Import board', exact: true });
    await dialog.locator('input[type=file]').setInputFiles({ name: 'Synthetic voting transfer.bs.zip', mimeType: 'application/zip', buffer: Buffer.from(zipSync(files)) });
    await dialog.getByRole('button', { name: 'Import board', exact: true }).click();
    await dialog.getByRole('link', { name: 'Open board', exact: true }).click();
    await idleEditable(imported, database, h.boardId, original);
    await expect(imported.locator('affine-edgeless-image')).toHaveCount(1);
    expect(rows(database, h.boardId)).toEqual(before);
  } finally { await h.close(); }
});

for (const reason of ['divergent', 'unknown'] as const) test(`@09-08 ${reason} local recovery forks omit active voting and preserve the chosen canvas`, async ({ browser, baseURL }) => {
  const h = await setupVoting(browser, baseURL!);
  let interrupt = () => {};
  try {
    const page = h.pages.owner, database = h.service.database;
    await page.getByRole('button', { name: 'Add vote: Synthetic voting card', exact: true }).click();
    await expect(page.getByText('4 of 5 votes remaining', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Close voting controls', exact: true }).click();
    const peer = await h.contexts.owner.newPage(); await h.open(peer);
    const held = new Promise<void>(resolve => { interrupt = resolve; });
    await page.route('**/live/poll', async route => { await held; await route.fulfill({ status: 200, contentType: 'application/json', body: '{' }); });
    await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible(); interrupt();
    await expect(page.getByRole('button', { name: 'Reconnect', exact: true })).toBeVisible();
    await moveLocalShape(page, h.shapeIds[0]!, 70);
    await expect.poll(async () => (await journalRows(page)).length).toBeGreaterThan(0);
    const chosen = await nativeCards(page);
    if (reason === 'divergent') {
      const saved = peer.waitForResponse(response => response.url().endsWith('/live/release') && response.ok());
      await moveNativeShape(peer, h.shapeIds[1]!, 45); await saved;
    } else {
      await page.evaluate(() => new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('dali-account-recovery-v1', 2); request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result, tx = db.transaction('checkpoints', 'readwrite'), store = tx.objectStore('checkpoints'), all = store.getAll();
          all.onsuccess = () => { for (const row of all.result) { delete row.shared; store.put(row); } };
          tx.oncomplete = () => { db.close(); resolve(); }; tx.onabort = () => reject(tx.error);
        };
      }));
    }
    const before = rows(database, h.boardId);
    const source = database.prepare('SELECT * FROM board_documents WHERE board_id=?').all(h.boardId);
    await page.unroute('**/live/poll');
    await page.getByRole('button', { name: 'Reconnect', exact: true }).click();
    const choice = page.getByRole('dialog', { name: reason === 'divergent' ? 'This board changed while you were away' : 'Choose a version to recover', exact: true });
    await expect(choice).toBeVisible();
    await choice.getByRole('button', { name: 'Create private copy', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Private copy created' })).toBeVisible();
    await idleEditable(page, database, h.boardId, chosen);
    expect(rows(database, h.boardId)).toEqual(before);
    expect(database.prepare('SELECT * FROM board_documents WHERE board_id=?').all(h.boardId)).toEqual(source);
    await page.reload(); await expect(page.locator('affine-edgeless-note')).toHaveCount(1);
    expect(rows(database, h.boardId)).toEqual(before);
  } finally { interrupt(); await h.close(); }
});
