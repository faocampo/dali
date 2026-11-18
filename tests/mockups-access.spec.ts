import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';
import { templateGraph, assertLifetimeAcknowledged } from './templates-fixtures';
import type { EditorHost } from '@blocksuite/affine/std';
import { mockupFrames, selectMockupFrame } from './mockups-fixtures';

test('@11-07-access joined presentation inhibits native mutation and hides mockup insertion', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
  try {
    const page = h.pages.editor;
    const before = await templateGraph(page), revision = h.revision();
    await h.pages.owner.getByRole('button', { name: 'Start presenting', exact: true }).click();
    await page.getByRole('button', { name: 'Join', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Leave presentation', exact: true })).toBeVisible();
    await expect.poll(() => page.locator('editor-host').evaluate(element => (element as EditorHost).store.readonly)).toBe(true);
    await page.locator('editor-host').evaluate(element => { const host = element as EditorHost; const blocks = host.store.spaceDoc.getMap('blocks'); blocks.delete([...blocks.keys()][0]!); });
    expect(await templateGraph(page)).toEqual(before); expect(h.revision()).toBe(revision);
    await expect(page.getByRole('button', { name: 'Mockups', exact: true })).toHaveCount(0);
    await expect(h.pages.owner.getByRole('button', { name: 'Mockups', exact: true })).toHaveCount(0);
    expect(await h.pages.owner.locator('editor-host').evaluate(element => (element as EditorHost).store.readonly)).toBe(false);
    await page.getByRole('button', { name: 'Leave presentation', exact: true }).click();
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await expect(gallery.getByRole('button', { name: 'Insert screen', exact: true })).toBeEnabled();
  } finally { await h.close(); }
});

for (const boundary of ['reservation', 'acknowledgement'] as const) test(`@11-07-access selected-screen downgrade before ${boundary} fences local application`, async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
  let release = () => {};
  try {
    const page = h.pages.editor;
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await gallery.getByRole('button', { name: 'Preview Blank Desktop', exact: true }).click();
    await gallery.getByRole('button', { name: 'Insert screen', exact: true }).click();
    await expect(gallery).toHaveCount(0); await assertLifetimeAcknowledged(page);
    const frame = (await mockupFrames(page))[0]!;
    await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible();
    await selectMockupFrame(page, frame.id);
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    await gallery.getByRole('tab', { name: 'Components', exact: true }).click();
    await gallery.getByRole('searchbox').fill('button');
    const before = await templateGraph(page);
    let arrived!: () => void, writes = 0;
    const entered = new Promise<void>(resolve => { arrived = resolve; }), gate = new Promise<void>(resolve => { release = resolve; });
    page.on('request', request => { if (request.url().endsWith('/api/templates/insertions')) writes++; });
    await page.route(boundary === 'reservation' ? '**/live/reserve' : '**/api/templates/insertions', async route => {
      const response = await route.fetch(); expect(response.ok()).toBe(true);
      arrived(); await gate; await route.fulfill({ response });
    });
    await gallery.getByRole('button', { name: 'Add component', exact: true }).click(); await entered;
    h.service.database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(h.boardId, h.accounts.editor);
    await expect.poll(() => page.locator('editor-host').evaluate(element => (element as EditorHost).store.readonly)).toBe(true);
    release();
    await expect(gallery.getByRole('button', { name: boundary === 'reservation' ? 'Add component' : 'Check status', exact: true })).toBeDisabled();
    await expect(gallery.getByRole('searchbox')).toHaveValue('button');
    expect(writes).toBe(boundary === 'reservation' ? 0 : 1);
    if (boundary === 'reservation') expect(await templateGraph(page)).toEqual(before);
    else expect((await templateGraph(page)).undo).toBe(before.undo);
    const count = h.service.database.prepare("SELECT count(*) AS n FROM operations WHERE board_id=? AND kind LIKE '[%template-insert%'").get(h.boardId);
    expect(count).toEqual({ n: boundary === 'reservation' ? 1 : 2 });
  } finally { release(); await h.pages.editor.unrouteAll({ behavior: 'wait' }); await h.close(); }
});

test('@11-07-access late acknowledgement after board navigation cannot populate replacement scope', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  let release = () => {};
  try {
    const page = h.pages.owner;
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    let arrived!: () => void;
    const entered = new Promise<void>(resolve => { arrived = resolve; }), gate = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/api/templates/insertions', async route => {
      const response = await route.fetch(); expect(response.status()).toBe(201);
      arrived(); await gate; await route.fulfill({ response });
    });
    await gallery.getByRole('button', { name: 'Insert screen', exact: true }).click(); await entered;
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Your boards', exact: true })).toBeVisible();
    release(); await page.unrouteAll({ behavior: 'wait' });
    await expect(gallery).toHaveCount(0); await expect(page.locator('editor-host')).toHaveCount(0);
    await expect(page.getByText('Mockup added.', { exact: true })).toHaveCount(0);
    await h.open(page);
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    await gallery.getByRole('button', { name: 'Check status', exact: true }).click();
    await expect(gallery).toHaveCount(0); expect((await templateGraph(page)).undo).toBe(0);
    expect(h.service.database.prepare("SELECT count(*) AS n FROM operations WHERE board_id=? AND kind LIKE '[%template-insert%'").get(h.boardId)).toEqual({ n: 1 });
  } finally { release(); await h.pages.owner.unrouteAll({ behavior: 'wait' }); await h.close(); }
});

for (const mode of ['viewer', 'downgrade', 'offline'] as const) test(`@11-07-access ${mode} keeps authorized browsing without native or durable mutations`, async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor', 'viewer']);
  const page = mode === 'viewer' ? h.pages.viewer : h.pages.editor;
  try {
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await gallery.getByRole('tab', { name: 'Components', exact: true }).click();
    await gallery.getByRole('searchbox').fill('button');
    await expect(gallery.getByRole('img', { name: 'Button preview', exact: true })).toBeVisible();
    const before = await templateGraph(page), revision = h.revision();
    if (mode === 'downgrade') h.service.database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(h.boardId, h.accounts.editor);
    if (mode === 'offline') await page.evaluate(() => { Object.defineProperty(navigator, 'onLine', { configurable: true, value: false }); window.dispatchEvent(new Event('offline')); });
    await expect(gallery.getByRole('button', { name: 'Add component', exact: true })).toBeDisabled();
    await expect(gallery.getByText(mode === 'offline' ? 'Reconnect to add a mockup.' : 'Editing permission is required to add mockups.', { exact: true })).toBeVisible();
    await expect(gallery.getByRole('searchbox')).toHaveValue('button');
    expect(await templateGraph(page)).toEqual(before); expect(h.revision()).toBe(revision);
    expect(h.service.database.prepare("SELECT count(*) AS n FROM operations WHERE kind LIKE '[%template-insert%'").get()).toEqual({ n: 0 });
  } finally { await h.close(); }
});

test('@11-07-access revoked read authority clears the open gallery', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'viewer']);
  try {
    const page = h.pages.viewer;
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await gallery.getByRole('searchbox').fill('dashboard');
    const timerRequest = page.waitForRequest(request => request.url().endsWith(`/api/boards/${h.boardId}/timer`));
    const release = await h.expectBoardReadRevocation(page, true);
    await timerRequest;
    h.service.database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(h.boardId, h.accounts.viewer);
    await release();
    await expect(gallery).toHaveCount(0);
    await expect(page.locator('.mockups-gallery img')).toHaveCount(0);
    await expect(page.locator('editor-host')).toHaveCount(0);
    expect(h.service.database.prepare("SELECT count(*) AS n FROM operations WHERE kind LIKE '[%template-insert%'").get()).toEqual({ n: 0 });
  } finally { await h.close(); }
});

test('@11-07-access account sign-out clears preview and search memory', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  let releaseResponse = () => {};
  try {
    const page = h.pages.owner;
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await gallery.getByRole('searchbox').fill('dashboard');
    await expect(gallery.getByRole('img', { name: 'Dashboard preview', exact: true })).toBeVisible();
    let arrived!: () => void;
    const entered = new Promise<void>(resolve => { arrived = resolve; }), gate = new Promise<void>(resolve => { releaseResponse = resolve; });
    await page.route('**/api/templates/insertions', async route => { const response = await route.fetch(); expect(response.status()).toBe(201); arrived(); await gate; await route.fulfill({ response }); });
    await gallery.getByRole('button', { name: 'Insert screen', exact: true }).click(); await entered;
    const release = await h.expectSessionRevocation(page);
    const response = await page.request.post('/api/logout', { headers: { Origin: h.service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': h.accounts.owner }, data: {} });
    expect(response.status()).toBe(204); await release();
    await page.evaluate(() => { const channel = new BroadcastChannel('dali-session-signal'); channel.postMessage({ kind: 'signed-out', id: crypto.randomUUID() }); channel.close(); });
    await expect(gallery).toHaveCount(0); await expect(page.locator('.mockups-gallery img')).toHaveCount(0);
    await expect(page.locator('editor-host')).toHaveCount(0);
    releaseResponse(); await page.unrouteAll({ behavior: 'wait' });
    await expect(page.getByText('Mockup added.', { exact: true })).toHaveCount(0);
  } finally { releaseResponse(); await h.pages.owner.unrouteAll({ behavior: 'wait' }); await h.close(); }
});
