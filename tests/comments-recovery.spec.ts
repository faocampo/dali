import { randomUUID } from 'node:crypto';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { createIdentityContexts } from './access-fixtures';
import { createDurabilityService } from './durability-fixtures';
import { seedCollaborationShapes, moveLocalShape, moveNativeShape } from './collaboration-fixtures';
import { journalRows } from './recovery-fixtures';
import { openDatabase } from '../server/storage/database';
import { readRecoveryEpoch } from '../server/storage/recovery-state';
import { unzipSync } from 'fflate';

async function selectShape(page: Page, id: string) {
  const point = await page.locator('affine-edgeless-root').evaluate((element, id) => {
    const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
    const model = gfx.getElementById(id)!;
    if (!('elementBound' in model)) throw new Error('Missing native canvas bounds');
    const bound = model.elementBound;
    const [x, y] = gfx.viewport.toViewCoord(bound.x + bound.w / 2, bound.y + bound.h / 2);
    const rect = element.getBoundingClientRect();
    return { x: x + rect.left, y: y + rect.top };
  }, id);
  await page.mouse.click(point.x, point.y);
  await expect(page.locator('.comment-entry')).toBeVisible();
  if (!await page.getByRole('dialog', { name: 'Comments', exact: true }).isVisible()) await page.locator('.comment-entry').click();
}

async function selectRecoveryEntity(page: Page, id: string) {
 await test.step('Select native recovery anchor and open visible entry', async () => {
  await page.locator('affine-edgeless-root').evaluate((element, id) => { const gfx = (element as HTMLElement & { gfx: GfxController }).gfx; const model = gfx.getElementById(id)!; if (!('elementBound' in model)) throw new Error('Missing recovery anchor'); const b = model.elementBound; gfx.viewport.setCenter(b.x + b.w / 2, b.y + b.h / 2); gfx.selection.set({ elements: [id], editing: false }); }, id);
  const entry = page.locator('editor-toolbar').getByRole('button', { name: /^(Add comment|Open comments)$/, exact: true }); await expect(entry).toBeVisible(); await entry.click(); await expect(page.getByRole('dialog', { name: 'Comments', exact: true })).toBeVisible();
 });
}

test('@07-09-01 actual recovery download and Import preserve primitive block authorship through restart while duplication stays fresh', async ({ browser, baseURL }) => {
 const service = await createDurabilityService(baseURL!); const database = openDatabase(service.databasePath); const identities = await createIdentityContexts(browser, service.origin);
 try {
  const context = identities.contexts.owner; const page = context.pages()[0]!; const accountId = (await (await context.request.get('/api/session')).json()).accountId;
  const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': accountId, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(database) };
  const board = await (await context.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic comment archive' } })).json();
  await page.goto(`/?board=${board.summary.id}`); await expect(page.locator('affine-edgeless-root')).toBeVisible();
  const ids = await page.locator('affine-edgeless-root').evaluate(element => { const gfx = (element as HTMLElement & { gfx: GfxController }).gfx; const shape = gfx.surface!.addElement({ type: 'shape', shapeType: 'rect', xywh: '[0,0,160,120]' }); const frame = gfx.doc.addBlock('affine:frame', { xywh: '[400,0,200,160]' }, gfx.surface!.id); gfx.doc.captureSync(); return [shape, frame]; });
  await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible(); await page.goto('/'); database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board.summary.id);
  await page.goto(`/?board=${board.summary.id}`); await expect(page.locator('affine-edgeless-root')).toBeVisible();
  for (const [index, id] of ids.entries()) { await selectRecoveryEntity(page, id!); await page.getByRole('textbox', { name: /^Write a/ }).fill(`Original ${index} 日本語\n🧭`); await page.getByRole('button', { name: 'Send comment', exact: true }).click(); await expect(page.getByTestId('comment-message')).toHaveText(`Original ${index} 日本語\n🧭`); await page.getByRole('button', { name: 'Close comments', exact: true }).click(); }
  await page.getByRole('button', { name: 'Saved, Open save details', exact: true }).click(); const downloading = page.waitForEvent('download'); await page.getByRole('button', { name: 'Download recovery copy', exact: true }).click();
  const chunks: Buffer[] = []; for await (const chunk of (await (await downloading).createReadStream())!) chunks.push(Buffer.from(chunk)); const bytes = Buffer.concat(chunks); const companion = JSON.parse(Buffer.from(unzipSync(bytes)['comments.json']!).toString()); expect(companion.threads).toHaveLength(2); expect(companion.coverage).toBe('partial');
  const imported = await context.newPage(); await imported.goto(service.origin); await imported.getByRole('button', { name: 'Import', exact: true }).click(); const dialog = imported.getByRole('dialog', { name: 'Import board', exact: true }); await dialog.locator('input[type=file]').setInputFiles({ name: 'Synthetic recovery.bs.zip', mimeType: 'application/zip', buffer: bytes });
  let dropped = false; await imported.route('**/api/imports/*/commit', async route => { if (dropped) return route.continue(); dropped = true; await route.fetch(); await route.abort('failed'); });
  await dialog.getByRole('button', { name: 'Import board', exact: true }).click(); await expect(dialog.getByRole('link', { name: 'Open board', exact: true })).toBeVisible(); await dialog.getByRole('link', { name: 'Open board', exact: true }).click(); await expect(imported.locator('affine-edgeless-root')).toBeVisible();
  const destination = new URL(imported.url()).searchParams.get('board')!; expect(destination).not.toBe(board.summary.id); expect(database.prepare('SELECT count(*) AS n FROM boards').get()).toEqual({ n: 2 });
  const threads = database.prepare('SELECT entity_id FROM comment_threads WHERE board_id=? ORDER BY entity_id').all(destination) as { entity_id: string }[]; expect(threads).toHaveLength(2);
  for (const row of threads) { expect(ids).not.toContain(row.entity_id); await selectRecoveryEntity(imported, row.entity_id); await expect(imported.getByTestId('comment-message')).toContainText('Original'); await expect(imported.locator('.comment-author')).toContainText(companion.threads[0].messages[0].author.name); await imported.getByRole('button', { name: 'Close comments', exact: true }).click(); }
  await page.goto('/'); await imported.goto('/'); const restartStart = identities.runtimeErrors.length; await service.killAndRestart('SIGTERM'); const restartErrors = identities.runtimeErrors.splice(restartStart); expect(restartErrors.every(error => error === 'owner: Failed to load resource: net::ERR_CONNECTION_REFUSED'), restartErrors.join('\n')).toBe(true); await imported.goto(`/?board=${destination}`); await expect(imported.locator('affine-edgeless-root')).toBeVisible(); await selectRecoveryEntity(imported, threads[0]!.entity_id); await expect(imported.getByTestId('comment-message')).toContainText('Original'); await imported.getByRole('button', { name: 'Close comments', exact: true }).click();
  const originalShape = threads.find(row => row.entity_id.includes('-surface-'))!.entity_id; await selectRecoveryEntity(imported, originalShape); await imported.getByRole('button', { name: 'Close comments', exact: true }).click(); await imported.locator('editor-host').focus(); await imported.keyboard.press('Shift+F10'); await imported.getByRole('menu', { name: 'Object actions' }).getByRole('menuitem', { name: 'Duplicate', exact: true }).click();
  const duplicatedShape = await imported.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.selection.selectedElements[0]!.id); expect(duplicatedShape).not.toBe(originalShape); await selectRecoveryEntity(imported, duplicatedShape); await expect(imported.getByText('No comments yet', { exact: true })).toBeVisible(); await imported.getByRole('button', { name: 'Close comments', exact: true }).click();
  await imported.getByRole('button', { name: 'Saved, Open save details', exact: true }).waitFor(); await imported.getByRole('button', { name: 'Main Menu', exact: true }).click(); await imported.getByRole('menuitem', { name: 'File', exact: true }).click(); await imported.getByRole('menuitem', { name: 'Duplicate board', exact: true }).click(); await imported.getByRole('dialog', { name: 'Duplicate board', exact: true }).getByRole('button', { name: 'Duplicate board', exact: true }).click();
  await expect.poll(() => (database.prepare('SELECT count(*) AS n FROM boards').get() as { n: number }).n).toBe(3); const duplicate = database.prepare('SELECT id FROM boards WHERE id NOT IN (?,?)').get(board.summary.id, destination) as { id: string }; expect(database.prepare('SELECT count(*) AS n FROM comment_threads WHERE board_id=?').get(duplicate.id)).toEqual({ n: 0 });
  await imported.close();
 } catch (error) { console.error('PRIMARY_RECOVERY_FAILURE', error); throw error; } finally { await Promise.all(Object.values(identities.contexts).flatMap(context => context.pages().map(page => page.goto('about:blank').catch(() => undefined)))); expect(identities.runtimeErrors.every(error => error === 'owner: Failed to load resource: net::ERR_FAILED'), identities.runtimeErrors.join('\n')).toBe(true); identities.runtimeErrors.length = 0; await identities.close(); database.close(); await service.close(); }
});


test('@07-09-02 explicit private fork preserves verified writers unknown source intent and one destination after lost commit', async ({ browser, baseURL }) => {
 const service = await createDurabilityService(baseURL!); const database = openDatabase(service.databasePath); const identities = await createIdentityContexts(browser, service.origin); let interrupt = () => {};
 try {
  const ownerContext = identities.contexts.owner; const editorContext = identities.contexts.editor; const owner = ownerContext.pages()[0]!; const local = editorContext.pages()[0]!;
  const ownerId = (await (await ownerContext.request.get('/api/session')).json()).accountId; const editorId = (await (await editorContext.request.get('/api/session')).json()).accountId;
  const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': ownerId, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(database) };
  const board = await (await ownerContext.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic attributed fork' } })).json(); database.prepare("INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,'editor')").run(board.summary.id, editorId);
  const [first, second] = await seedCollaborationShapes(owner, database, board.summary.id); await owner.goto(`/?board=${board.summary.id}`); await selectRecoveryEntity(owner, first!); await owner.getByRole('textbox', { name: /^Write a/ }).fill('Original owner authorship'); await owner.getByRole('button', { name: /^Send (comment|reply)$/, exact: true }).click(); await expect(owner.getByTestId('comment-message')).toHaveText('Original owner authorship'); await owner.getByRole('button', { name: 'Close comments', exact: true }).click();
  const held = new Promise<void>(resolve => { interrupt = resolve; }); await local.route('**/live/poll', async route => { await held; await route.fulfill({ status: 200, contentType: 'application/json', body: '{' }); });
  await local.goto(`/?board=${board.summary.id}`); await selectRecoveryEntity(local, first!); await expect(local.getByTestId('comment-message')).toHaveText('Original owner authorship');
  await local.route(`**/comments/${first}/operations`, route => route.abort('failed')); await local.getByRole('textbox', { name: /^Write a/ }).fill('Unresolved original source send'); await expect(local.getByRole('button', { name: /^Send (comment|reply)$/, exact: true })).toBeEnabled(); await local.getByRole('button', { name: /^Send (comment|reply)$/, exact: true }).click(); await expect(local.getByRole('button', { name: 'Check again', exact: true })).toBeVisible(); await local.getByRole('textbox', { name: /^Write a/ }).fill('Newer private draft'); await expect(local.getByText('Saved on this device', { exact: true })).toBeVisible(); await local.getByRole('button', { name: 'Close comments', exact: true }).click();
  const submissions = () => local.evaluate(async () => { const db = await new Promise<IDBDatabase>((resolve, reject) => { const r = indexedDB.open('dali-comments', 1); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); }); try { return await new Promise<unknown[]>((resolve, reject) => { const r = db.transaction('submissions').objectStore('submissions').getAll(); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); }); } finally { db.close(); } }); const originalPending = await submissions(); expect(originalPending).toHaveLength(1);
  interrupt(); await expect(local.getByRole('button', { name: 'Reconnect', exact: true })).toBeVisible(); await moveLocalShape(local, first!, 70); await expect.poll(async () => (await journalRows(local)).length).toBeGreaterThan(0); await moveNativeShape(owner, second!, 45);
  await local.unroute('**/live/poll'); await local.getByRole('button', { name: 'Reconnect', exact: true }).click(); const choice = local.getByRole('dialog', { name: 'This board changed while you were away', exact: true }); await expect(choice).toBeVisible();
  let lost = false; await local.route('**/api/imports/*/commit', async route => { const response = await route.fetch(); expect(response.status()).toBe(200); if (!lost) { lost = true; await route.fulfill({ response, body: '{' }); } else await route.fulfill({ response }); });
  const uploads: unknown[] = []; local.on('request', request => { if (request.url().includes('/api/imports/') && request.url().endsWith('/document')) uploads.push(request.postDataJSON()); });
  await choice.getByRole('button', { name: 'Create private copy', exact: true }).click(); await expect(local.getByRole('status').filter({ hasText: 'Private copy created' })).toBeVisible();
  const destination = new URL(local.url()).searchParams.get('board')!; expect(destination).not.toBe(board.summary.id); expect(database.prepare('SELECT count(*) AS n FROM boards').get()).toEqual({ n: 2 }); expect(await submissions()).toEqual(originalPending); expect(JSON.stringify(uploads)).not.toContain('Newer private draft'); expect(JSON.stringify(uploads)).not.toContain('Unresolved original source send');
  const copied = database.prepare('SELECT t.entity_id,m.trusted_author_id FROM comment_threads t JOIN comment_messages m ON t.id=m.thread_id WHERE t.board_id=?').get(destination) as { entity_id: string; trusted_author_id: string }; expect(copied.trusted_author_id).toBe(ownerId); await selectRecoveryEntity(local, copied.entity_id); await expect(local.getByTestId('comment-message')).toHaveText('Original owner authorship'); await local.getByRole('button', { name: 'More actions', exact: true }).click(); await expect(local.getByRole('menuitem', { name: 'Edit comment', exact: true })).toHaveCount(0); await local.keyboard.press('Escape'); await local.getByRole('button', { name: 'Close comments', exact: true }).click();
  await owner.goto('/'); await local.goto('/'); const restartStart = identities.runtimeErrors.length; await service.killAndRestart('SIGTERM'); const restartErrors = identities.runtimeErrors.splice(restartStart); expect(restartErrors.every(error => /^(owner|editor): Failed to load resource: net::ERR_CONNECTION_REFUSED$/.test(error))).toBe(true); await local.goto(`/?board=${destination}`); await selectRecoveryEntity(local, copied.entity_id); await expect(local.getByTestId('comment-message')).toHaveText('Original owner authorship'); expect(await submissions()).toEqual(originalPending);
 } catch (error) { console.error('PRIMARY_FORK_FAILURE', error); throw error; } finally { interrupt(); await Promise.all(Object.values(identities.contexts).flatMap(context => context.pages().map(page => page.goto('about:blank').catch(() => undefined)))); expect(identities.runtimeErrors.every(error => error === 'editor: Failed to load resource: net::ERR_FAILED'), identities.runtimeErrors.join('\n')).toBe(true); identities.runtimeErrors.length = 0; await identities.close(); database.close(); await service.close(); }
});

for (const scenario of ['lost response and newer draft', 'storage failure and explicit reconnect']) test(`@07-03-03 ${scenario}`, async ({ browser, baseURL }) => {
  const service = await createDurabilityService(baseURL!); const database = openDatabase(service.databasePath); const identities = await createIdentityContexts(browser, service.origin);
  let release = () => {};
  try {
    const context = identities.contexts.owner; const page = context.pages()[0]!;
    const accountId = (await (await context.request.get('/api/session')).json()).accountId;
    const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': accountId, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(database) };
    const created = await context.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic draft recovery' } }); expect(created.status()).toBe(201); const board = await created.json();
    const [shape] = await seedCollaborationShapes(page, database, board.summary.id);
    await page.goto(`/?board=${board.summary.id}`); await expect(page.locator('affine-edgeless-root')).toBeVisible(); await selectShape(page, shape!);
    const composer = page.getByRole('textbox', { name: /^Write a/ });
    let mutations = 0; page.on('request', request => { if (request.method() === 'POST' && request.url().endsWith(`/comments/${shape}/operations`)) mutations++; });
    if (scenario === 'lost response and newer draft') {
      let committed = false; const held = new Promise<void>(resolve => { release = resolve; });
      await page.route(`**/comments/${shape}/operations`, async route => { if (mutations > 1) return route.continue(); await route.fetch(); committed = true; await held; await route.abort('failed'); });
      await composer.fill('Synthetic submitted text'); await expect(page.getByText('Saved on this device', { exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Send comment', exact: true }).click(); await expect.poll(() => committed).toBe(true);
      await composer.fill('Synthetic newer private text'); await expect(page.getByText('Saved on this device', { exact: true })).toBeVisible(); release();
      await expect(page.getByRole('button', { name: 'Check again', exact: true })).toBeVisible();
      await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible(); await selectShape(page, shape!);
      await expect(composer).toHaveValue('Synthetic newer private text'); await page.getByRole('button', { name: 'Check again', exact: true }).click();
      await expect(page.getByText('Comment sent', { exact: true })).toBeVisible(); await expect(composer).toHaveValue('Synthetic newer private text'); expect(mutations).toBe(1);
      await expect(page.getByTestId('comment-message')).toHaveText('Synthetic submitted text');
      expect(database.prepare('SELECT count(*) AS n FROM comment_messages').get()).toEqual({ n: 1 });
    } else {
      await page.evaluate(() => { const open = indexedDB.open.bind(indexedDB); indexedDB.open = ((name: string, version?: number) => { if (name === 'dali-comments') throw new DOMException('Synthetic quota failure', 'QuotaExceededError'); return open(name, version); }) as typeof indexedDB.open; });
      await composer.fill('Synthetic memory text'); await expect(page.getByText('Your draft could not be saved on this device. Keep this page open and try again.', { exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Send comment', exact: true }).click(); await expect(composer).toHaveValue('Synthetic memory text'); expect(mutations).toBe(0);
      await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible(); await selectShape(page, shape!); await composer.fill('Synthetic offline private draft');
      await expect(page.getByText('Saved on this device', { exact: true })).toBeVisible();
      await context.setOffline(true); await expect(page.getByRole('button', { name: 'Send comment', exact: true })).toBeDisabled();
      // The established server poll may remain held for 20 seconds; wait for its actual disconnection before reconnecting.
      await expect(page.getByRole('button', { name: 'Reconnect', exact: true })).toBeVisible({ timeout: 30_000 });
      await context.setOffline(false); await page.getByRole('button', { name: 'Reconnect', exact: true }).click(); await expect(page.getByRole('button', { name: 'Send comment', exact: true })).toBeEnabled(); expect(mutations).toBe(0);
      await expect(composer).toHaveValue('Synthetic offline private draft'); await page.getByRole('button', { name: 'Close comments', exact: true }).click();
      await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible(); await selectShape(page, shape!); await expect(composer).toHaveValue('Synthetic offline private draft'); expect(mutations).toBe(0);
      await page.getByRole('button', { name: 'Send comment', exact: true }).click(); await expect(page.getByTestId('comment-message')).toHaveText('Synthetic offline private draft'); expect(mutations).toBe(1);
    }
  } finally {
    release();
    // Fault injection deliberately produces these exact Chromium network diagnostics.
    const expected = scenario === 'lost response and newer draft' ? 'owner: Failed to load resource: net::ERR_FAILED' : 'owner: Failed to load resource: net::ERR_INTERNET_DISCONNECTED';
    expect(identities.runtimeErrors.every(error => error === expected), 'only injected network failures are allowed').toBe(true);
    identities.runtimeErrors.length = 0;
    await identities.close(); database.close(); await service.close();
  }
});
