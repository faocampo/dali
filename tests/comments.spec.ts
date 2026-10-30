import { randomUUID } from 'node:crypto';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { createIdentityContexts, syntheticCanaries } from './access-fixtures';
import type { MindmapElementModel } from '@blocksuite/affine/model';
import { createDurabilityService } from './durability-fixtures';
import { seedCollaborationShapes, shapeBounds, moveNativeShape } from './collaboration-fixtures';
import { openDatabase } from '../server/storage/database';
import { readRecoveryEpoch } from '../server/storage/recovery-state';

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
  const panel = page.getByRole('dialog', { name: 'Comments', exact: true });
  if (!await panel.isVisible()) await page.locator('.comment-entry').click({ timeout: 10000 });
  await expect(panel).toBeVisible();
  if (!await page.locator('editor-host').evaluate(element => (element as HTMLElement & { store: { readonly: boolean } }).store.readonly)) {
    await expect.poll(() => page.locator('affine-edgeless-root').evaluate((element) => (element as HTMLElement & { gfx: GfxController }).gfx.selection.selectedElements.map(model => model.id))).toEqual([id]);
  }
}
test('@07-06-03 markers track native geometry, one thread, resolution and account-local visibility', async ({ browser, baseURL }) => {
 const service = await createDurabilityService(baseURL!); const database = openDatabase(service.databasePath); const identities = await createIdentityContexts(browser, service.origin);
 try {
  const context = identities.contexts.owner; const accountId = (await (await context.request.get('/api/session')).json()).accountId;
  const viewerId = (await (await identities.contexts.viewer.request.get('/api/session')).json()).accountId;
  const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': accountId, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(database) };
  const board = await (await context.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic markers' } })).json();
  database.prepare("INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,'viewer')").run(board.summary.id, viewerId);
  const page = context.pages()[0]!; const [shape, other] = await seedCollaborationShapes(page, database, board.summary.id);
  const connection = await (await context.request.post(`/api/boards/${board.summary.id}/live/connect`, { headers, data: { tabId: 'synthetic-markers', activate: true } })).json();
  const mutate = async (entityId: string, action: string, expectedVersion: number | null = null) => {
   const lease = await (await context.request.post(`/api/boards/${board.summary.id}/live/reserve`, { headers, data: { connectionId: connection.connectionId, objectIds: [entityId] } })).json();
   const response = await context.request.post(`/api/boards/${board.summary.id}/comments/${entityId}/operations`, { headers, data: { operationId: randomUUID(), tabId: 'synthetic-markers', epoch: headers['X-Dali-Recovery-Epoch'], docId: board.contentDocId, action, body: action === 'send' ? 'Synthetic marker reply' : '', expectedVersion, connectionId: connection.connectionId, reservationToken: lease.token } });
   expect(response.ok()).toBe(true); const result = await response.json(); await context.request.post(`/api/boards/${board.summary.id}/live/release`, { headers, data: { connectionId: connection.connectionId, token: lease.token } }); return result;
  };
  await mutate(shape!, 'send'); await mutate(shape!, 'send'); await mutate(other!, 'send');
  await page.goto(`/?board=${board.summary.id}`); const marker = page.locator(`[data-comment-marker="${shape}"]`);
  await expect(marker).toHaveAccessibleName('Open comments on Shape, 1 open thread'); await expect(marker).toHaveCount(1); await expect(marker).toContainText('1');
  expect((await marker.boundingBox())!.width).toBe(44); expect((await marker.boundingBox())!.height).toBe(44);
  const before = (await marker.boundingBox())!; await moveNativeShape(page, shape!, 70, 30);
  await expect.poll(async () => Math.round((await marker.boundingBox())!.x - before.x)).toBe(70);
  await page.locator('affine-edgeless-root').evaluate(element => { const gfx = (element as HTMLElement & { gfx: GfxController }).gfx; gfx.viewport.setViewport(.75, [100,100]); });
  await expect.poll(async () => {
   const expected = await page.locator('affine-edgeless-root').evaluate((element, id) => { const gfx = (element as HTMLElement & { gfx: GfxController }).gfx; const m = gfx.getElementById(id)!; if (!('elementBound' in m)) throw new Error('Missing native marker bounds'); const b = m.elementBound; const [x,y] = gfx.viewport.toViewCoord(b.x+b.w,b.y); const r = element.getBoundingClientRect(); return { x:x+r.left+8,y:y+r.top+8 }; }, shape!);
   const actual = (await marker.boundingBox())!; return Math.max(Math.abs(actual.x-expected.x),Math.abs(actual.y-expected.y));
  }).toBeLessThan(3);
  await page.locator('affine-edgeless-root').evaluate(element => { (element as HTMLElement & { gfx: GfxController }).gfx.viewport.setCenter(100000,100000); }); await expect(marker).toHaveCount(0);
  await page.locator('affine-edgeless-root').evaluate(element => { (element as HTMLElement & { gfx: GfxController }).gfx.viewport.setViewport(1,[100,100]); }); await expect(marker).toBeVisible();
  await marker.click(); await expect(page.getByTestId('comment-message')).toHaveCount(2); await page.getByRole('button', { name: 'Close comments', exact: true }).click();
  const thread = database.prepare('SELECT version FROM comment_threads WHERE entity_id=?').get(shape) as { version: number }; const resolved = await mutate(shape!, 'resolve', thread.version); await expect(marker).toHaveCount(0);
  await mutate(shape!, 'reopen', resolved.thread.version); await expect(marker).toBeVisible();
  const toggle = async () => { await page.getByRole('button', { name: 'Main Menu', exact: true }).click(); await page.getByRole('menuitem', { name: 'View', exact: true }).click(); return page.getByRole('menuitemcheckbox', { name: 'Comment markers', exact: true }); };
  const checkbox = await toggle(); await expect(checkbox).toBeChecked(); await checkbox.click(); await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await expect(marker).toHaveCount(0);
  await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible(); await expect(await toggle()).not.toBeChecked(); await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
  await selectShape(page, shape!); await expect(page.getByTestId('comment-message')).toHaveCount(2); await page.getByRole('button', { name: 'Close comments', exact: true }).click();
  const viewer = identities.contexts.viewer.pages()[0]!; await viewer.evaluate(accountId => localStorage.setItem(`dali:comment-markers:${accountId}`, 'false'), accountId); await viewer.goto(`/?board=${board.summary.id}`); await expect(viewer.locator(`[data-comment-marker="${shape}"]`)).toBeVisible();
  await (await toggle()).click(); await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await expect(marker).toBeVisible();
 } finally { await identities.close(); database.close(); await service.close(); }
});
test('@07-06-03 native group and mind-map markers retain identities through overlap, ungroup, undo and collapse', async ({ browser, baseURL }) => {
 const service = await createDurabilityService(baseURL!); const database = openDatabase(service.databasePath); const identities = await createIdentityContexts(browser, service.origin);
 try {
  const context = identities.contexts.owner; const accountId = (await (await context.request.get('/api/session')).json()).accountId;
  const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': accountId, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(database) };
  const board = await (await context.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic marker lifecycle' } })).json();
  const page = context.pages()[0]!; await page.goto(`/?board=${board.summary.id}`); await page.getByRole('button', { name: 'Add mind map', exact: true }).click(); await page.keyboard.press('Escape');
  const ids = await page.locator('affine-edgeless-root').evaluate(element => {
   const gfx = (element as HTMLElement & { gfx: GfxController }).gfx; const surface = gfx.surface!; const map = surface.elementModels.find(model => model.type === 'mindmap') as MindmapElementModel;
   const branch = map.addNode(map.tree.id, undefined, 'after', { text: 'Synthetic branch' }); const leaf = map.addNode(branch, undefined, 'after', { text: 'Synthetic nested topic' }); map.layout();
   const child = surface.addElement({ type: 'shape', xywh: '[1000,0,160,120]', shapeType: 'rect' }); const group = surface.addElement({ type: 'group', children: { [child]: true }, title: 'Synthetic marker group' }); gfx.doc.captureSync();
   return { group, child, branch, leaf, map: map.id };
  });
  await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible(); await page.goto('/');
  // Authoritative synthetic metadata isolates marker lifecycle from message mutation, covered above.
  for (const entityId of Object.values(ids)) database.prepare('INSERT INTO comment_threads(id,board_id,doc_id,entity_id,created_at) VALUES(?,?,?,?,?)').run(randomUUID(), board.summary.id, board.contentDocId, entityId, 1000);
  database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board.summary.id); await page.goto(`/?board=${board.summary.id}`);
  const select = async (id: string) => page.locator('affine-edgeless-root').evaluate((element, id) => { const gfx = (element as HTMLElement & { gfx: GfxController }).gfx; const m = gfx.getElementById(id)!; if (!('elementBound' in m)) throw new Error('Missing lifecycle anchor'); const b = m.elementBound; gfx.viewport.setViewport(1,[b.x+b.w/2,b.y+b.h/2]); gfx.selection.set({ elements:[id], editing:false }); }, id);
  const marker = (id: string) => page.locator(`[data-comment-marker="${id}"]`);
  await select(ids.child); await expect(marker(ids.child)).toBeVisible(); await expect(marker(ids.group)).toBeVisible();
  const overlap = (await marker(ids.child).boundingBox())!;
  expect(await page.evaluate(({x,y}) => document.elementFromPoint(x+22,y+22)?.closest('[data-comment-marker]')?.getAttribute('data-comment-marker'), overlap)).toBe(ids.child);
  await marker(ids.child).click(); await expect(page.getByText('No comments yet', { exact: true })).toBeVisible(); await page.getByRole('button', { name:'Close comments', exact:true }).click();
  await select(ids.group); await page.locator('editor-host').focus(); await page.keyboard.press('Shift+F10'); await page.getByRole('menuitem', { name:'Ungroup', exact:true }).click();
  await expect(marker(ids.group)).toHaveCount(0); await expect(marker(ids.child)).toBeVisible();
  await page.getByRole('button', { name:'Undo', exact:true }).click(); await expect(marker(ids.group)).toBeVisible();
  await select(ids.branch); await page.locator('editor-host').focus(); await page.keyboard.press('Shift+F10'); await page.getByRole('menuitem', { name:'Properties', exact:true }).click();
  await expect(marker(ids.leaf)).toBeVisible(); await page.getByRole('button', { name:'Collapse branch', exact:true }).click(); await expect(marker(ids.leaf)).toHaveCount(0); await expect(marker(ids.branch)).toBeVisible();
  await page.getByRole('button', { name:'Expand branch: 1 direct branch hidden', exact:true }).click(); await expect(marker(ids.leaf)).toBeVisible();
  expect(database.prepare('SELECT COUNT(*) AS count FROM comment_threads WHERE board_id=?').get(board.summary.id)).toEqual({ count:5 });
 } finally { await identities.close(); database.close(); await service.close(); }
});
test('@07-06-02 contextual comment entry is exact and Viewer menus contain only readable actions', async ({ browser, baseURL }) => {
 const service = await createDurabilityService(baseURL!); const database = openDatabase(service.databasePath); const identities = await createIdentityContexts(browser, service.origin);
 try {
  const accounts: Record<string, string> = {}; for (const role of ['owner', 'viewer'] as const) accounts[role] = (await (await identities.contexts[role].request.get('/api/session')).json()).accountId;
  const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': accounts.owner!, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(database) };
  const board = await (await identities.contexts.owner.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic contextual comments' } })).json();
  database.prepare("INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,'viewer')").run(board.summary.id, accounts.viewer!);
  const owner = identities.contexts.owner.pages()[0]!; const [shape] = await seedCollaborationShapes(owner, database, board.summary.id);
  for (const role of ['owner', 'viewer'] as const) {
   const page = identities.contexts[role].pages()[0]!; await page.goto(`/?board=${board.summary.id}`); await expect(page.locator('affine-edgeless-root')).toBeVisible();
   const point = await page.locator('affine-edgeless-root').evaluate((element, id) => { const gfx = (element as HTMLElement & { gfx: GfxController }).gfx; const m = gfx.getElementById(id)!; if (!('elementBound' in m)) throw new Error('Missing native bounds'); const b = m.elementBound; const [x,y] = gfx.viewport.toViewCoord(b.x+b.w/2,b.y+b.h/2); const r = element.getBoundingClientRect(); return { x:x+r.left,y:y+r.top }; }, shape!);
   await page.mouse.click(point.x, point.y, { button: 'right' }); const menu = page.getByRole('menu', { name: 'Object actions', exact: true });
   await expect(menu.getByRole('menuitem', { name: role === 'owner' ? 'Add comment' : 'Open comments', exact: true })).toBeVisible();
   if (role === 'viewer') { await expect(menu.getByRole('menuitem')).toHaveCount(1); await expect(menu.getByText('Duplicate', { exact: true })).toHaveCount(0); }
   await menu.getByRole('menuitem', { name: /^(Add comment|Open comments)$/ }).click(); await expect(page.getByText('No comments yet', { exact: true })).toBeVisible();
   if (role === 'viewer') await expect(page.getByRole('textbox', { name: /^Write a/ })).toHaveCount(0);
   await page.getByRole('button', { name: 'Close comments', exact: true }).click();
   await page.locator('editor-host').focus(); await page.keyboard.press('Shift+F10'); await expect(menu).toBeVisible(); await menu.getByRole('menuitem', { name: /^(Add comment|Open comments)$/ }).click(); await expect(page.getByText('No comments yet', { exact: true })).toBeVisible();
  }
 } finally { await identities.close(); database.close(); await service.close(); }
});

test('@07-06-02 native kind matrix opens exact toolbar and keyboard targets and invalidates stale selection', async ({ browser, baseURL }) => {
 const service = await createDurabilityService(baseURL!); const database = openDatabase(service.databasePath); const identities = await createIdentityContexts(browser, service.origin);
 try {
  const context = identities.contexts.owner; const accountId = (await (await context.request.get('/api/session')).json()).accountId;
  const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': accountId, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(database) };
  const board = await (await context.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic native kind matrix' } })).json();
  const page = context.pages()[0]!; let leaseRequests = 0; page.on('request', request => { if (request.url().endsWith('/live/reserve')) leaseRequests++; }); await page.goto(`/?board=${board.summary.id}`); await expect(page.locator('affine-edgeless-root')).toBeVisible();
  await page.locator('input[type=file][accept="image/*"]').setInputFiles({ name: 'synthetic.png', mimeType: 'image/png', buffer: syntheticCanaries().imageBytes }); await expect(page.locator('affine-edgeless-image')).toHaveCount(1);
  await page.getByRole('button', { name: 'Add mind map', exact: true }).click(); await page.keyboard.press('Escape');
  const ids = await page.locator('affine-edgeless-root').evaluate(element => {
   const gfx = (element as HTMLElement & { gfx: GfxController }).gfx; const surface = gfx.surface!; const store = gfx.doc;
   const map = surface.elementModels.find(m => m.type === 'mindmap') as MindmapElementModel;
   const topic = map.addNode(map.tree.id, undefined, 'after', { text: 'Synthetic topic with a readable title' });
   const shape = surface.addElement({ type: 'shape', xywh: '[1200,0,160,100]', shapeType: 'rect' });
   const child = surface.addElement({ type: 'shape', xywh: '[1800,0,160,100]', shapeType: 'rect' });
   const group = surface.addElement({ type: 'group', children: { [child]: true }, title: 'Synthetic group' });
   const connector = surface.addElement({ type: 'connector', source: { position: [2400,0] }, target: { position: [2550,100] }, mode: 0 });
   const drawing = surface.addElement({ type: 'brush', points: [[3000,0],[3050,20],[3100,0]], color: '#6840e8', lineWidth: 4 });
   const frame = store.addBlock('affine:frame', { xywh: '[3600,0,200,160]' }, surface.id);
   const sticky = store.addBlock('affine:note', { xywh: '[4200,0,200,160]' }, store.root!.id); store.addBlock('affine:paragraph', {}, sticky);
   const text = store.addBlock('affine:edgeless-text', { xywh: '[4800,0,200,160]' }, surface.id); store.addBlock('affine:paragraph', {}, text);
   const linked = store.addBlock('affine:embed-linked-doc', { xywh: '[5400,0,200,160]', pageId: store.id }, surface.id);
   store.captureSync(); return [shape, child, group, connector, drawing, frame, sticky, text, linked, map.id, topic, store.getBlocksByFlavour('affine:image')[0]!.model.id];
  });
  await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
  await page.goto('/'); database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board.summary.id);
  await page.goto(`/?board=${board.summary.id}`); await expect(page.locator('affine-edgeless-root')).toBeVisible();
  await test.step('All native fixtures hydrate without runtime errors', async () => {
   expect(identities.runtimeErrors).toEqual([]);
   expect(await page.locator('affine-edgeless-root').evaluate((element, ids) => ids.map(id => !!(element as HTMLElement & { gfx: GfxController }).gfx.getElementById(id)), ids)).toEqual(ids.map(() => true));
  });
  for (const id of ids) { await test.step(`Open native entity ${ids.indexOf(id) + 1}`, async () => {
   await page.locator('affine-edgeless-root').evaluate((element, id) => { const gfx = (element as HTMLElement & { gfx: GfxController }).gfx; const m = gfx.getElementById(id)!; if (!('elementBound' in m)) throw new Error('Missing native anchor'); const b = m.elementBound; gfx.viewport.setCenter(b.x+b.w/2,b.y+b.h/2); gfx.selection.set({ elements: [id], editing: false }); }, id);
   const entry = page.locator('editor-toolbar').getByRole('button', { name: 'Add comment', exact: true });
   await expect(entry).toBeVisible();
   const leasesBeforeReading = leaseRequests;
   const [loaded] = await Promise.all([page.waitForResponse(r => r.url().includes(`/comments/${id}?`), { timeout: 15000 }), entry.click()]); expect(loaded.ok()).toBe(true);
   expect(leaseRequests, 'Opening a conversation is lease-free navigation').toBe(leasesBeforeReading);
   await expect(page.getByText('No comments yet', { exact: true })).toBeVisible(); await page.getByRole('button', { name: 'Close comments', exact: true }).click();
   await page.locator('editor-host').focus(); await page.keyboard.press('Shift+F10');
   await page.getByRole('menu', { name: 'Object actions' }).getByRole('menuitem', { name: 'Add comment', exact: true }).click(); await expect(page.getByText('No comments yet', { exact: true })).toBeVisible();
   await page.getByRole('button', { name: 'Close comments', exact: true }).click();
  }); }
  await page.locator('editor-host').focus(); await page.keyboard.press('Shift+F10');
  await page.locator('affine-edgeless-root').evaluate((element, ids) => { (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: ids.slice(0,2), editing: false }); }, ids);
  await expect(page.getByRole('menu', { name: 'Object actions' })).toHaveCount(0);
  await page.locator('editor-host').focus(); await page.keyboard.press('Shift+F10'); await expect(page.getByRole('menuitem', { name: 'Select one object to view comments.', exact: true })).toBeDisabled();
 } finally { await identities.close(); database.close(); await service.close(); }
});

test('@07-05-02 live batches preserve reading anchors, typing and focus through edits and deletion', async ({ browser, baseURL }) => {
 const service = await createDurabilityService(baseURL!); const database = openDatabase(service.databasePath); const identities = await createIdentityContexts(browser, service.origin);
 try {
  const accounts: Record<string, string> = {}; for (const role of ['owner', 'editor'] as const) accounts[role] = (await (await identities.contexts[role].request.get('/api/session')).json()).accountId;
  const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': accounts.owner!, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(database) };
  const board = await (await identities.contexts.owner.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic reading anchors' } })).json();
  database.prepare("INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,'editor')").run(board.summary.id, accounts.editor!);
  const owner = identities.contexts.owner.pages()[0]!; const [shape, other] = await seedCollaborationShapes(owner, database, board.summary.id);
  const remote = identities.contexts.editor; const remoteHeaders = { ...headers, 'X-Dali-Account': accounts.editor! };
  const connection = await (await remote.request.post(`/api/boards/${board.summary.id}/live/connect`, { headers: remoteHeaders, data: { tabId: 'synthetic-reading-remote', activate: true } })).json();
  const mutate = async (action: string, body = '', extra: Record<string, unknown> = {}) => {
   const lease = await (await remote.request.post(`/api/boards/${board.summary.id}/live/reserve`, { headers: remoteHeaders, data: { connectionId: connection.connectionId, objectIds: [shape] } })).json();
   const response = await remote.request.post(`/api/boards/${board.summary.id}/comments/${shape}/operations`, { headers: remoteHeaders, data: { operationId: randomUUID(), tabId: 'synthetic-reading-remote', epoch: headers['X-Dali-Recovery-Epoch'], docId: board.contentDocId, action, body, expectedVersion: null, connectionId: connection.connectionId, reservationToken: lease.token, ...extra } });
   expect(response.ok()).toBe(true); const result = await response.json();
   await remote.request.post(`/api/boards/${board.summary.id}/live/release`, { headers: remoteHeaders, data: { connectionId: connection.connectionId, token: lease.token } });
   return result;
  };
  const seeded = []; for (let i = 0; i < 24; i++) seeded.push(await mutate('send', `Synthetic reading row ${i}\nSecond line`));
  await owner.goto(`/?board=${board.summary.id}`); await expect(owner.locator('affine-edgeless-root')).toBeVisible(); await selectShape(owner, shape!);
  await expect(owner.getByTestId('comment-message')).toHaveCount(24);
  const history = owner.locator('.comments-history');
  await history.evaluate(element => { element.scrollTop = 800; element.dispatchEvent(new Event('scroll')); });
  const anchor = await history.evaluate(element => { const top = element.getBoundingClientRect().top; const row = [...element.querySelectorAll<HTMLElement>('[data-comment-id]')].find(row => row.getBoundingClientRect().bottom > top)!; return { id: row.dataset.commentId!, offset: row.getBoundingClientRect().top - top }; });
  const offset = () => owner.locator(`[data-comment-id="${anchor.id}"]`).evaluate(row => row.getBoundingClientRect().top - row.closest('.comments-history')!.getBoundingClientRect().top);
  const composer = owner.getByRole('textbox', { name: 'Write a reply', exact: true }); await composer.fill('Private evolving draft');
  const first = await mutate('send', 'First unseen reply'); await mutate('send', 'Second unseen reply');
  await expect(owner.getByTestId('comment-message')).toHaveCount(26); await expect(owner.getByRole('button', { name: 'New replies', exact: true })).toBeVisible();
  expect(Math.abs(await offset() - anchor.offset)).toBeLessThan(3); await expect(composer).toBeFocused(); await expect(composer).toHaveValue('Private evolving draft');
  await mutate('edit', 'A taller remote edit\nLine two\nLine three\nLine four', { messageId: seeded[0].message.id, expectedVersion: 1 });
  await expect(owner.getByTestId('comment-message').first()).toContainText('A taller remote edit'); expect(Math.abs(await offset() - anchor.offset)).toBeLessThan(3);
  await mutate('delete', '', { messageId: seeded[0].message.id, expectedVersion: 2 });
  await expect(owner.getByTestId('comment-message').first()).toHaveText('Comment deleted'); expect(Math.abs(await offset() - anchor.offset)).toBeLessThan(3); await expect(composer).toBeFocused();
  await composer.fill('Continued private typing');
  await owner.getByRole('button', { name: 'New replies', exact: true }).click();
  await expect(owner.getByRole('button', { name: 'New replies', exact: true })).toHaveCount(0);
  const unseen = await owner.locator(`[data-comment-id="${first.message.id}"]`).evaluate(row => {
   const history = row.closest('.comments-history')!; const bounds = history.getBoundingClientRect(); const message = row.getBoundingClientRect();
   const offset = message.top - bounds.top;
   return { offset, bottom: message.bottom - bounds.top, height: history.clientHeight, actual: history.scrollTop, expected: Math.min(history.scrollTop + offset, history.scrollHeight - history.clientHeight) };
  });
  // The compact final rows may not provide enough scroll range for top alignment.
  expect(Math.abs(unseen.actual - unseen.expected)).toBeLessThan(3); expect(unseen.offset).toBeGreaterThanOrEqual(-1); expect(unseen.bottom).toBeLessThanOrEqual(unseen.height + 1); await expect(composer).toHaveValue('Continued private typing');
  await history.evaluate(element => { element.scrollTop = element.scrollHeight; element.dispatchEvent(new Event('scroll')); }); await composer.focus();
  await mutate('send', 'Pinned bottom reply'); await expect(owner.getByTestId('comment-message')).toHaveCount(27);
  expect(await history.evaluate(element => element.scrollHeight - element.scrollTop - element.clientHeight)).toBeLessThan(4); await expect(composer).toBeFocused();
  await history.evaluate(element => { element.scrollTop = 500; element.dispatchEvent(new Event('scroll')); });
  const beforeSwitch = await history.evaluate(element => element.scrollTop);
  await selectShape(owner, other!); await expect(owner.getByText('No comments yet', { exact: true })).toBeVisible(); await selectShape(owner, shape!);
  await expect(owner.getByTestId('comment-message')).toHaveCount(27); expect(Math.abs(await history.evaluate(element => element.scrollTop) - beforeSwitch)).toBeLessThan(3);
  await expect(composer).toHaveValue('Continued private typing');
  const resolved = await mutate('resolve', '', { expectedVersion: (database.prepare('SELECT version FROM comment_threads WHERE id=?').get(seeded[0].thread.id) as { version: number }).version });
  await expect(owner.getByText('This conversation is resolved. Reopen it to reply.', { exact: true })).toBeVisible(); await expect(composer).toHaveCount(0);
  await mutate('reopen', '', { expectedVersion: resolved.thread.version }); await expect(owner.getByTestId('comment-message')).toHaveCount(27);
  await expect(composer).toHaveValue('Continued private typing');
  expect(Math.abs(await history.evaluate(element => element.scrollTop) - beforeSwitch)).toBeLessThan(3);
 } finally { await identities.close(); database.close(); await service.close(); }
});

test('@07-01-02 native comment survives movement, reopen and restart with authorized reads and exact receipts', async ({ browser, baseURL }, testInfo) => {
  const service = await createDurabilityService(baseURL!);
  const database = openDatabase(service.databasePath);
  let identities = await createIdentityContexts(browser, service.origin);
  try {
    const accounts: Record<string, string> = {};
    for (const [name, context] of Object.entries(identities.contexts)) accounts[name] = (await (await context.request.get('/api/session')).json()).accountId;
    const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': accounts.owner!, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(database) };
    const response = await identities.contexts.owner.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic entity conversation' } });
    expect(response.status()).toBe(201);
    const board = await response.json();
    database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board.summary.id, accounts.viewer!, 'viewer');
    const owner = identities.contexts.owner.pages()[0]!;
    const [shape, secondShape] = await seedCollaborationShapes(owner, database, board.summary.id);
    await owner.goto(`/?board=${board.summary.id}`);
    await expect(owner.locator('affine-edgeless-root')).toBeVisible();
    await selectShape(owner, shape!);
    const body = 'Synthetic café 🧭\nSecond line https://example.org/design';
    await owner.getByRole('textbox', { name: 'Write a comment', exact: true }).fill(body);
    const sent = owner.waitForResponse(r => r.url().endsWith(`/comments/${shape}/operations`) && r.request().method() === 'POST');
    await owner.getByRole('button', { name: 'Send comment', exact: true }).click();
    const ack = await sent;
    expect(ack.ok()).toBe(true);
    const receipt = await ack.json();
    const original = ack.request().postDataJSON();
    await expect(owner.getByTestId('comment-message').filter({ hasText: 'Synthetic café' })).toHaveText(body);
    await expect(owner.getByRole('link', { name: 'https://example.org/design (opens in a new tab)' })).toHaveAttribute('rel', 'noopener noreferrer');
    await owner.screenshot({ path: testInfo.outputPath('native-comments.png') });
    const url = `/api/boards/${board.summary.id}/comments/${shape}`;
    const repeated = await identities.contexts.owner.request.post(url + '/operations', { headers, data: original });
    expect(repeated.status()).toBe(200); expect(await repeated.json()).toEqual(receipt);
    const changed = await identities.contexts.owner.request.post(url + '/operations', { headers, data: { ...original, body: 'Changed body' } });
    expect(changed.status()).toBe(409);
    for (const [body, status] of [[' \n\t', 400], ['🧭'.repeat(4097), 413]] as const) {
      const invalid = await identities.contexts.owner.request.post(url + '/operations', { headers, data: { ...original, operationId: randomUUID(), body } });
      expect(invalid.status()).toBe(status);
    }
    for (const [role, status] of [['viewer', 403], ['editor', 404]] as const) {
      const denied = await identities.contexts[role].request.post(url + '/operations', { headers: { ...headers, 'X-Dali-Account': accounts[role]! }, data: { ...original, operationId: randomUUID() } });
      expect(denied.status()).toBe(status);
    }
    const history = async () => (await (await identities.contexts.owner.request.get(url + `?docId=${board.contentDocId}`, { headers })).json());
    const saved = await history();
    expect(saved.messages).toHaveLength(1); expect(saved.messages[0].body).toBe(body);
    await owner.getByRole('button', { name: 'Close comments', exact: true }).click();
    const before = await shapeBounds(owner, shape!);
    await moveNativeShape(owner, shape!, 60);
    await expect.poll(() => shapeBounds(owner, shape!)).not.toBe(before);
    await expect(owner.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await owner.reload(); await expect(owner.locator('affine-edgeless-root')).toBeVisible(); await selectShape(owner, shape!);
    await expect(owner.getByTestId('comment-message')).toHaveText(body);
    expect((await history()).messages).toEqual(saved.messages);
    expect(database.prepare('SELECT count(*) AS n FROM comment_threads WHERE board_id=?').get(board.summary.id)).toEqual({ n: 1 });
    await identities.close();
    await service.killAndRestart();
    identities = await createIdentityContexts(browser, service.origin);
    for (const role of ['owner', 'viewer'] as const) {
      const page = identities.contexts[role].pages()[0]!;
      await page.goto(`/?board=${board.summary.id}`); await expect(page.locator('affine-edgeless-root')).toBeVisible();
      await selectShape(page, shape!);
      await expect(page.getByTestId('comment-message')).toHaveText(body);
      if (role === 'viewer') await expect(page.getByRole('textbox', { name: /^Write a/ })).toHaveCount(0);
    }
    const rows = database.prepare('SELECT id,body FROM comment_messages').all();
    expect(rows).toEqual([{ id: saved.messages[0].id, body }]);
    // Two simultaneous first requests sharing a valid lease still converge in SQLite.
    const connect = await identities.contexts.owner.request.post(`/api/boards/${board.summary.id}/live/connect`, { headers, data: { tabId: 'synthetic-concurrent-comments', activate: true } });
    expect(connect.ok()).toBe(true); const transport = await connect.json();
    const reserved = await identities.contexts.owner.request.post(`/api/boards/${board.summary.id}/live/reserve`, { headers, data: { connectionId: transport.connectionId, objectIds: [secondShape] } });
    expect(reserved.ok()).toBe(true); const { token } = await reserved.json();
    const secondUrl = `/api/boards/${board.summary.id}/comments/${secondShape}`;
    const replies = await Promise.all(['First simultaneous reply', 'Second simultaneous reply'].map(body => identities.contexts.owner.request.post(secondUrl + '/operations', { headers,
      data: { ...original, body, operationId: randomUUID(), tabId: 'synthetic-concurrent-comments', connectionId: transport.connectionId, reservationToken: token } })));
    for (const reply of replies) expect(reply.ok()).toBe(true);
    const concurrent = await (await identities.contexts.owner.request.get(secondUrl + `?docId=${board.contentDocId}`, { headers })).json();
    expect(concurrent.messages.map((row: { sequence: number }) => row.sequence)).toEqual([1, 2]);
    expect(new Set(concurrent.messages.map((row: { threadId: string }) => row.threadId)).size).toBe(1);
    for (let index = 3; index <= 101; index++) {
      const reply = await identities.contexts.owner.request.post(secondUrl + '/operations', { headers,
        data: { ...original, body: `Synthetic page message ${index}`, operationId: randomUUID(), tabId: 'synthetic-concurrent-comments', connectionId: transport.connectionId, reservationToken: token } });
      expect(reply.ok()).toBe(true);
    }
    const firstPage = await (await identities.contexts.owner.request.get(secondUrl + `?docId=${board.contentDocId}`, { headers })).json();
    expect(firstPage.messages).toHaveLength(100); expect(firstPage.nextCursor).toBe(`100:${firstPage.messages[99].id}`);
    const lastPage = await (await identities.contexts.owner.request.get(secondUrl + `?docId=${board.contentDocId}&cursor=${firstPage.nextCursor}`, { headers })).json();
    expect(lastPage.messages).toHaveLength(1); expect(lastPage.messages[0].sequence).toBe(101); expect(lastPage.nextCursor).toBeNull();
  } finally { await identities.close(); database.close(); await service.close(); }
});


test('@07-04-01 native author edit cancel and confirmed deletion preserve canvas and reply order', async ({ browser, baseURL }) => {
 const service = await createDurabilityService(baseURL!); const database = openDatabase(service.databasePath); const identities = await createIdentityContexts(browser, service.origin);
 try {
  const context = identities.contexts.owner; const accountId = (await (await context.request.get('/api/session')).json()).accountId;
  const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': accountId, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(database) };
  const board = await (await context.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic author actions' } })).json();
  const page = context.pages()[0]!; const [shape] = await seedCollaborationShapes(page, database, board.summary.id);
  await page.goto(`/?board=${board.summary.id}`); await expect(page.locator('affine-edgeless-root')).toBeVisible(); await selectShape(page, shape!);
  const bounds = await shapeBounds(page, shape!);
  await page.getByRole('textbox', { name: 'Write a comment', exact: true }).fill('Original message'); await page.getByRole('button', { name: 'Send comment', exact: true }).click();
  await expect(page.getByTestId('comment-message')).toHaveText('Original message');
  await page.getByRole('button', { name: 'More actions', exact: true }).click(); await page.getByRole('menuitem', { name: 'Edit comment', exact: true }).click();
  await page.getByRole('textbox', { name: 'Edit comment', exact: true }).fill('Cancelled change'); await page.getByRole('button', { name: 'Cancel edit', exact: true }).click();
  await expect(page.getByTestId('comment-message')).toHaveText('Original message');
  await page.getByRole('button', { name: 'More actions', exact: true }).click(); await page.getByRole('menuitem', { name: 'Edit comment', exact: true }).click();
  await page.getByRole('textbox', { name: 'Edit comment', exact: true }).fill('Edited multiline\nSynthetic 🧭'); await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page.getByTestId('comment-message')).toHaveText('Edited multiline\nSynthetic 🧭'); await expect(page.getByText('Edited', { exact: true })).toBeVisible();
  await page.getByRole('textbox', { name: 'Write a reply', exact: true }).fill('Second reply'); await page.getByRole('button', { name: 'Send reply', exact: true }).click(); await expect(page.getByTestId('comment-message')).toHaveCount(2);
  await page.getByRole('button', { name: 'More actions', exact: true }).first().click(); await page.getByRole('menuitem', { name: 'Delete comment', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Keep comment', exact: true })).toBeFocused(); await page.getByRole('dialog', { name: 'Delete comment' }).getByRole('button', { name: 'Delete comment', exact: true }).click();
  await expect(page.getByTestId('comment-message')).toHaveText(['Comment deleted', 'Second reply']); expect(await shapeBounds(page, shape!)).toBe(bounds);
  expect(database.prepare('SELECT sequence,version,tombstone FROM comment_messages ORDER BY sequence').all()).toEqual([{ sequence: 1, version: 3, tombstone: 1 }, { sequence: 2, version: 1, tombstone: 0 }]);
 } finally { await identities.close(); database.close(); await service.close(); }
});


test('@07-04-02 native resolve filter reopen and partial paged history preserve exact safe text', async ({ browser, baseURL }) => {
 const service = await createDurabilityService(baseURL!); const database = openDatabase(service.databasePath); const identities = await createIdentityContexts(browser, service.origin);
 try {
  const context = identities.contexts.owner; const accountId = (await (await context.request.get('/api/session')).json()).accountId;
  const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': accountId, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(database) };
  const board = await (await context.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic thread lifecycle' } })).json();
  const page = context.pages()[0]!; const [shape] = await seedCollaborationShapes(page, database, board.summary.id); await page.goto(`/?board=${board.summary.id}`); await expect(page.locator('affine-edgeless-root')).toBeVisible(); await selectShape(page, shape!);
  await expect(page.getByText('No comments yet', { exact: true })).toBeVisible(); await page.getByRole('textbox', { name: 'Write a comment', exact: true }).fill(' \n '); await expect(page.getByRole('button', { name: 'Send comment', exact: true })).toBeDisabled();
  const body = '  Café 🧭\nhttps://example.org/' + 'long'.repeat(80) + '\njavascript:alert(1) <script>unsafe</script>  ';
  await page.getByRole('textbox', { name: 'Write a comment', exact: true }).fill(body); await page.getByRole('button', { name: 'Send comment', exact: true }).click(); await expect(page.getByTestId('comment-message')).toHaveText(body);
  await expect(page.getByRole('link', { name: /opens in a new tab/ })).toHaveCount(1); await expect(page.locator('.comments-history script')).toHaveCount(0);
  const saved = database.prepare('SELECT * FROM comment_messages').get() as { id: string; thread_id: string; origin_author_json: string; created_at: number };
  await page.getByRole('button', { name: 'Resolve thread', exact: true }).click(); await expect(page.getByText('Thread resolved', { exact: true })).toBeVisible(); await expect(page.getByTestId('comment-message')).toHaveText(body);
  await page.getByRole('button', { name: 'Close comments', exact: true }).click(); await page.locator('.comment-entry').click(); await expect(page.getByTestId('comment-message')).toHaveText(body); await expect(page.getByText('Resolved', { exact: true })).toBeVisible(); await expect(page.locator('.comment-thread-state')).toHaveAttribute('data-resolved', 'true'); await expect(page.locator('.comment-thread-state')).toHaveCSS('color', 'rgb(52, 112, 76)');
  await expect(page.getByRole('checkbox', { name: 'Show resolved', exact: true })).toHaveCount(0); await expect(page.getByTestId('comment-message')).toHaveText(body); await expect(page.getByText('This conversation is resolved. Reopen it to reply.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Reopen thread', exact: true }).click(); await expect(page.getByText('Thread reopened', { exact: true })).toBeVisible();
  database.transaction(() => { for (let sequence = 2; sequence <= 201; sequence++) database.prepare('INSERT INTO comment_messages(id,thread_id,sequence,body,origin_author_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').run(randomUUID(), saved.thread_id, sequence, `Synthetic message ${sequence}`, saved.origin_author_json, saved.created_at + sequence, saved.created_at + sequence); })();
  await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible(); await selectShape(page, shape!); await expect(page.getByTestId('comment-message')).toHaveCount(100);
  let failed = false; await page.route('**/comments/*?**cursor=*', async route => { if (!failed) { failed = true; await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ messages: null }) }); } else await route.continue(); });
  await page.getByRole('button', { name: 'Load more comments', exact: true }).click(); await expect(page.getByText('Some comments could not be loaded. Try again to load the rest.', { exact: true })).toBeVisible(); await expect(page.getByTestId('comment-message')).toHaveCount(100);
  await page.getByRole('button', { name: 'Load more comments', exact: true }).click(); await expect(page.getByTestId('comment-message')).toHaveCount(200); await page.getByRole('button', { name: 'Load more comments', exact: true }).click(); await expect(page.getByTestId('comment-message')).toHaveCount(201);
  expect(database.prepare('SELECT count(*) AS n FROM comment_threads').get()).toEqual({ n: 1 }); await expect(page.getByTestId('comment-message').first()).toHaveText(body);
 } finally { await identities.close(); database.close(); await service.close(); }
});


test('@07-05-01 two accounts receive comment-only changes and revoke fences delayed history', async ({ browser, baseURL }) => {
 const service = await createDurabilityService(baseURL!); const database = openDatabase(service.databasePath); const identities = await createIdentityContexts(browser, service.origin); let release = () => {};
 try {
  const accounts: Record<string, string> = {}; for (const role of ['owner','editor'] as const) accounts[role] = (await (await identities.contexts[role].request.get('/api/session')).json()).accountId;
  const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': accounts.owner!, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(database) };
  const board = await (await identities.contexts.owner.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic live comments' } })).json();
  database.prepare("INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,'editor')").run(board.summary.id, accounts.editor!);
  const owner = identities.contexts.owner.pages()[0]!; const editor = identities.contexts.editor.pages()[0]!; const [shape] = await seedCollaborationShapes(owner, database, board.summary.id);
  for (const page of [owner,editor]) { await page.goto(`/?board=${board.summary.id}`); await expect(page.locator('affine-edgeless-root')).toBeVisible(); await selectShape(page, shape!); }
  const revision = database.prepare('SELECT revision FROM boards WHERE id=?').get(board.summary.id);
  await owner.getByRole('textbox', { name: 'Write a comment', exact: true }).fill('Live owner message'); await owner.getByRole('button', { name: 'Send comment', exact: true }).click(); await expect(editor.getByTestId('comment-message')).toHaveText('Live owner message');
  await editor.getByRole('textbox', { name: 'Write a reply', exact: true }).fill('Live editor reply'); await editor.getByRole('button', { name: 'Send reply', exact: true }).click(); await expect(owner.getByTestId('comment-message')).toHaveText(['Live owner message','Live editor reply']); expect(database.prepare('SELECT revision FROM boards WHERE id=?').get(board.summary.id)).toEqual(revision);
  database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(board.summary.id, accounts.editor!);
  await expect(editor.getByRole('textbox', { name: /^Write a/ })).toHaveCount(0); await selectShape(editor, shape!); await expect(editor.getByTestId('comment-message')).toHaveText(['Live owner message','Live editor reply']);
  let held = false; const barrier = new Promise<void>(resolve => { release = resolve; });
  await editor.route(`**/comments/${shape}?**`, async route => { const response = await route.fetch(); held = true; await barrier; await route.fulfill({ response }); });
  await owner.getByRole('textbox', { name: 'Write a reply', exact: true }).fill('Protected delayed reply'); await owner.getByRole('button', { name: 'Send reply', exact: true }).click(); await expect.poll(() => held).toBe(true);
  database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(board.summary.id, accounts.editor!);
  await expect(editor.getByRole('complementary', { name: 'Comments', exact: true })).toHaveCount(0); release(); await expect(editor.getByText('Protected delayed reply', { exact: true })).toHaveCount(0); await expect(editor.getByRole('textbox', { name: /^Write a/ })).toHaveCount(0);
 } finally {
  release();
  // Revocation deliberately rejects the editor's protected poll with HTTP 404.
  const expectedDenial = 'editor: Failed to load resource: the server responded with a status of 404 (Not Found)';
  for (let index = identities.runtimeErrors.length - 1; index >= 0; index--) {
   if (identities.runtimeErrors[index] === expectedDenial) identities.runtimeErrors.splice(index, 1);
  }
  await identities.close(); database.close(); await service.close();
 }
});
