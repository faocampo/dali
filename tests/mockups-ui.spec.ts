import { test, expect } from './fixtures';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { setupMockupBoard } from './mockups-fixtures';
import { templateGraph } from './templates-fixtures';
import { writeFile } from 'node:fs/promises';
import { mockupRow } from './mockups-ui-matrix-support';

test('@11-08-tracer E2-populated binds a real named gallery preview to terminal evidence', async ({ browser, baseURL }) => {
  const h = await setupMockupBoard(browser, baseURL!);
  try {
    await h.page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = h.page.getByRole('dialog', { name: 'Mockups', exact: true });
    await gallery.getByRole('searchbox').fill('dashboard');
    await mockupRow('E2-populated', 'Active Screens tab exposes the named Dashboard preview and preserves search', async () => {
      await expect(gallery.getByRole('tab', { name: 'Screens', exact: true })).toHaveAttribute('aria-selected', 'true');
      await expect(gallery.getByRole('button', { name: 'Preview Dashboard', exact: true })).toBeVisible();
      await expect(gallery.getByRole('img', { name: 'Dashboard preview', exact: true })).toBeVisible();
      await expect(gallery.getByRole('searchbox')).toHaveValue('dashboard');
    });
  } finally { await h.identities.close(); await h.service.close(); }
});

test('@11-05-states unreadable preview blocks insertion and deliberate retry retains search', async ({ browser, baseURL }) => {
  const h = await setupMockupBoard(browser, baseURL!);
  try {
    const { page } = h;
    await page.evaluate(() => {
      const original = URL.createObjectURL;
      (window as Window & { restorePreview?: () => void }).restorePreview = () => { URL.createObjectURL = original; };
      URL.createObjectURL = blob => blob instanceof Blob && blob.type.startsWith('image/') ? 'data:image/png;base64,AA==' : original(blob);
    });
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await gallery.getByRole('searchbox').fill('dashboard');
    await expect(gallery.getByRole('alert')).toHaveText('Preview unavailable. Choose another item or retry.');
    await expect(gallery.getByRole('button', { name: 'Insert screen', exact: true })).toBeDisabled();
    await page.evaluate(() => (window as Window & { restorePreview?: () => void }).restorePreview!());
    await gallery.getByRole('button', { name: 'Retry preview', exact: true }).click();
    await expect(gallery.getByRole('img', { name: 'Dashboard preview' })).toBeVisible();
    await expect(gallery.getByRole('button', { name: 'Insert screen', exact: true })).toBeEnabled();
    await expect(gallery.getByRole('searchbox')).toHaveValue('dashboard');
  } finally { await h.identities.close(); await h.service.close(); }
});

test('@11-05-states pending close preserves recovery context and prevents duplicate submission', async ({ browser, baseURL }) => {
  const h = await setupMockupBoard(browser, baseURL!);
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  try {
    const { page } = h;
    let sent = 0;
    await page.route('**/api/templates/insertions', async route => { sent++; await held; await route.fetch(); await route.abort('failed'); });
    await page.route('**/api/templates/insertions/status', route => route.fulfill({ status: 503, json: { code: 'UNAVAILABLE' } }));
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await gallery.getByRole('searchbox').fill('dashboard');
    const action = gallery.getByRole('button', { name: 'Insert screen', exact: true });
    await expect(action).toBeEnabled(); await action.click();
    await expect.poll(() => sent).toBe(1);
    await expect(action).toBeDisabled();
    await expect(page.locator('.mockups-tool')).toHaveAttribute('aria-busy', 'true');
    await expect(gallery.getByRole('button', { name: 'Close mockups' })).toBeEnabled();
    await page.keyboard.press('Escape'); await expect(gallery).toHaveCount(0);
    release();
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    await expect(gallery.getByRole('searchbox')).toHaveValue('dashboard');
    await expect(gallery.getByRole('button', { name: 'Check status', exact: true })).toBeEnabled();
    await expect(gallery.getByRole('alert')).toHaveText('Checking whether the mockup was added…');
    await gallery.getByRole('button', { name: 'Check status', exact: true }).click();
    await expect(gallery).toHaveCount(0); expect(sent).toBe(1);
    await expect(page.locator('editor-host')).toBeFocused();
    expect(await page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.selection.selectedIds.length)).toBeGreaterThan(0);
  } catch (error) {
    const path = test.info().outputPath('pending-gallery-before-cleanup.json');
    await writeFile(path, JSON.stringify({ gallery: await h.page.locator('.mockups-gallery').innerText().catch(() => null), graph: await templateGraph(h.page).catch(() => null), nativeIds: await h.page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.gfxElements.map(model => model.id)).catch(() => null) }, null, 2));
    await test.info().attach('pending-gallery-before-cleanup', {
      path,
      contentType: 'application/json',
    });
    throw error;
  } finally {
    release(); await h.page.unrouteAll({ behavior: 'wait' });
    const expected = ['owner: Failed to load resource: net::ERR_FAILED', 'owner: Failed to load resource: the server responded with a status of 503 (Service Unavailable)'];
    for (let index = h.identities.runtimeErrors.length - 1; index >= 0; index--) if (expected.includes(h.identities.runtimeErrors[index]!)) h.identities.runtimeErrors.splice(index, 1);
    await h.identities.close(); await h.service.close();
  }
});

test('@11-05-focus keeps the focused search and its value across fullscreen changes', async ({ browser, baseURL }) => {
  const h = await setupMockupBoard(browser, baseURL!);
  try {
    const { page } = h;
    const trigger = page.getByRole('button', { name: 'Mockups', exact: true });
    await trigger.focus(); await page.keyboard.press('Enter');
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    const search = gallery.getByRole('searchbox');
    await search.fill('button');
    await page.evaluate(() => document.querySelector<HTMLElement>('[data-presentation-root]')!.requestFullscreen());
    await expect(search).toBeFocused();
    await expect(search).toHaveValue('button');
    expect(await gallery.evaluate(element => document.fullscreenElement?.contains(element))).toBe(true);
    await page.evaluate(() => document.exitFullscreen());
    await expect(search).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(gallery).toHaveCount(0); await expect(trigger).toBeFocused();
    await page.evaluate(() => document.querySelector<HTMLElement>('[data-presentation-root]')!.requestFullscreen());
    await trigger.focus(); await page.keyboard.press('Enter');
    await expect(gallery.getByRole('tab', { name: 'Screens', exact: true })).toBeEnabled();
    await gallery.getByRole('tab', { name: 'Screens', exact: true }).focus(); await page.keyboard.press('ArrowRight');
    await gallery.getByRole('searchbox').fill('button');
    const action = gallery.getByRole('button', { name: 'Add component', exact: true });
    await expect(action).toBeEnabled(); await action.focus(); await page.keyboard.press('Enter');
    await expect(gallery).toHaveCount(0); await expect(page.locator('editor-host')).toBeFocused();
    expect(await page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.selection.selectedIds.length)).toBeGreaterThan(0);
  } finally { await h.identities.close(); await h.service.close(); }
});

test('@11-05-focus keyboard insertion contains narrow focus and returns selected canvas focus', async ({ browser, baseURL }) => {
  const h = await setupMockupBoard(browser, baseURL!);
  try {
    const { page } = h;
    await page.setViewportSize({ width: 320, height: 640 });
    const before = await templateGraph(page);
    await page.getByRole('button', { name: 'Mockups', exact: true }).focus(); await page.keyboard.press('Enter');
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await expect(gallery.getByRole('tab', { name: 'Screens', exact: true })).toBeEnabled();
    await gallery.getByRole('tab', { name: 'Screens', exact: true }).focus(); await page.keyboard.press('ArrowRight');
    await expect(gallery.getByRole('tab', { name: 'Components', exact: true })).toBeFocused();
    expect(await gallery.getByRole('tab', { name: 'Components', exact: true }).evaluate(element => getComputedStyle(element).outlineWidth)).toBe('2px');
    await page.keyboard.press('Tab'); await page.keyboard.type('button');
    await expect(gallery.getByRole('searchbox')).toHaveValue('button');
    await expect(gallery.getByText('Destination: Canvas', { exact: true })).toBeVisible();
    await expect(gallery.getByRole('button', { name: 'Add component', exact: true })).toBeEnabled();
    await gallery.getByRole('button', { name: 'Add component', exact: true }).focus();
    await page.keyboard.press('Tab'); await expect(gallery.getByRole('button', { name: 'Close mockups' })).toBeFocused();
    expect(await templateGraph(page)).toEqual(before);
    await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Enter');
    await expect(gallery).toHaveCount(0); await expect(page.locator('editor-host')).toBeFocused();
  } finally { await h.identities.close(); await h.service.close(); }
});

test('@11-05-states definite failure retains selection and disconnected browsing prevents writes', async ({ browser, baseURL }) => {
  const h = await setupMockupBoard(browser, baseURL!);
  try {
    const { page } = h;
    const before = await templateGraph(page);
    await page.route('**/live/reserve', route => route.fulfill({ status: 409, json: { code: 'RESERVATION_CONFLICT' } }));
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await gallery.getByRole('tab', { name: 'Components', exact: true }).click();
    await gallery.getByRole('searchbox').fill('button');
    const action = gallery.getByRole('button', { name: 'Add component', exact: true });
    await expect(action).toBeEnabled(); await action.click();
    await expect.poll(() => h.identities.runtimeErrors.includes('owner: Failed to load resource: the server responded with a status of 409 (Conflict)')).toBe(true);
    h.identities.runtimeErrors.splice(h.identities.runtimeErrors.indexOf('owner: Failed to load resource: the server responded with a status of 409 (Conflict)'), 1);
    await expect(gallery.getByRole('alert')).toHaveText('The mockup could not be added. Your selection is still available. Choose Insert screen or Add component to try again.');
    await expect(action).toBeEnabled();
    await expect(gallery.getByRole('searchbox')).toHaveValue('button');
    await expect(gallery.getByRole('button', { name: 'Preview Button', exact: true })).toHaveAttribute('aria-pressed', 'true');
    expect(await templateGraph(page)).toEqual(before);
    await page.unroute('**/live/reserve');
    await action.click(); await expect(gallery).toHaveCount(0);
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    await gallery.getByRole('tab', { name: 'Components', exact: true }).click();
    await gallery.getByRole('searchbox').fill('button');
    await h.context.setOffline(true);
    await expect(gallery.getByText('Reconnect to add a mockup.', { exact: true })).toBeVisible();
    await expect(action).toBeDisabled();
    await expect(gallery.getByRole('searchbox')).toHaveValue('button');
  } finally {
    await h.context.setOffline(false);
    const expected = 'owner: Failed to load resource: net::ERR_INTERNET_DISCONNECTED';
    for (let index = h.identities.runtimeErrors.length - 1; index >= 0; index--) if (h.identities.runtimeErrors[index] === expected) h.identities.runtimeErrors.splice(index, 1);
    await h.identities.close(); await h.service.close();
  }
});

test('@11-05-states long labels and viewport scaling keep controls reachable with reduced motion', async ({ browser, baseURL }, info) => {
  const h = await setupMockupBoard(browser, baseURL!);
  try {
    const { page } = h;
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await expect(gallery.getByRole('button', { name: 'Insert screen', exact: true })).toBeEnabled();
    await gallery.locator('.mockups-cards button > span:nth-child(2)').first().evaluate(element => { element.textContent = 'SyntheticLongScreenName'.repeat(12); });
    for (const width of [1280, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 640 });
      const rect = await gallery.boundingBox();
      expect(rect!.x).toBeGreaterThanOrEqual(0); expect(rect!.x + rect!.width).toBeLessThanOrEqual(width);
      expect(await gallery.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
      expect(await gallery.locator('.mockups-body').evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
      for (const control of await gallery.locator('button,input').all()) {
        if (!(await control.isVisible())) continue;
        await control.scrollIntoViewIfNeeded();
        const bounds = await control.boundingBox(); expect(bounds!.height).toBeGreaterThanOrEqual(40);
        expect(bounds!.x).toBeGreaterThanOrEqual(0); expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
        expect(bounds!.y).toBeGreaterThanOrEqual(0); expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(640);
      }
      await gallery.locator('.mockups-detail').scrollIntoViewIfNeeded();
      await page.screenshot({ path: info.outputPath(`gallery-${width}.png`) });
    }
    expect(await gallery.evaluate(element => getComputedStyle(element).animationName)).toBe('none');
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
    const bounds = await gallery.boundingBox();
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(1440);
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(1000);
    expect(await gallery.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    await info.attach('zoom-evidence', { body: 'CSS zoom 200%; native browser zoom remains a separate verification scenario.', contentType: 'text/plain' });
    await page.screenshot({ path: info.outputPath('gallery-css-zoom-200.png') });
  } finally { await h.identities.close(); await h.service.close(); }
});

test('@11-05-states delayed and missing thumbnails remain explicit until a deliberate retry', async ({ browser, baseURL }) => {
  const h = await setupMockupBoard(browser, baseURL!);
  try {
    const { page } = h;
    await page.evaluate(() => {
      const original = HTMLCanvasElement.prototype.toBlob;
      const pending: (() => void)[] = [];
      (window as Window & { previewWaiting?: () => boolean }).previewWaiting = () => pending.length > 0;
      HTMLCanvasElement.prototype.toBlob = function(callback, type, quality) {
        // The selected Dashboard thumbnail is larger than the board's 480px
        // background thumbnail. Intercept one gallery encoding only.
        if (this.width > 480 && this.width <= 640 && this.height <= 360) {
          HTMLCanvasElement.prototype.toBlob = original;
          pending.push(() => callback(null));
        } else original.call(this, callback, type, quality);
      };
      (window as Window & { releasePreview?: () => void }).releasePreview = () => {
        HTMLCanvasElement.prototype.toBlob = original; for (const release of pending) release();
      };
    });
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await expect(gallery.locator('.template-capture__preview')).toHaveAttribute('aria-busy', 'true');
    await expect(gallery.locator('.template-capture__preview')).toHaveText('Preparing preview…');
    await expect(gallery.getByRole('button', { name: 'Insert screen', exact: true })).toBeDisabled();
    await expect.poll(() => page.evaluate(() => (window as Window & { previewWaiting?: () => boolean }).previewWaiting!())).toBe(true);
    await page.evaluate(() => (window as Window & { releasePreview?: () => void }).releasePreview!());
    await expect(gallery.getByRole('alert')).toHaveText('Preview unavailable. Choose another item or retry.');
    await gallery.getByRole('button', { name: 'Retry preview', exact: true }).click();
    await expect(gallery.getByRole('button', { name: 'Insert screen', exact: true })).toBeEnabled();
    await gallery.getByRole('button', { name: 'Insert screen', exact: true }).click();
    await expect(gallery).toHaveCount(0);
    await expect(page.getByText('Added beside existing content.', { exact: true })).toBeVisible();
    expect(await page.getByText('Added beside existing content.', { exact: true }).evaluate(element => getComputedStyle(element).pointerEvents)).toBe('none');
    await expect(page.locator('editor-host')).toBeFocused();
    let navigationReservations = 0;
    page.on("request", request => { if (request.url().endsWith("/live/reserve")) navigationReservations++; });
    await page.getByRole('button', { name: 'Mockups', exact: true }).focus(); await page.keyboard.press('Enter');
    await expect(gallery.getByRole('tab', { name: 'Screens', exact: true })).toBeEnabled();
    await gallery.getByRole('tab', { name: 'Screens', exact: true }).focus(); await page.keyboard.press('ArrowRight');
    await expect(gallery.getByText('Destination: Dashboard', { exact: true })).toBeVisible();
    expect(navigationReservations).toBe(0);
  } finally {
    await h.page.evaluate(() => (window as Window & { releasePreview?: () => void }).releasePreview?.()).catch(() => {});
    await h.identities.close(); await h.service.close();
  }
});

test('@11-05-states read-only gallery explains authority and never offers an enabled mutation', async ({ browser, baseURL }, info) => {
  const h = await setupMockupBoard(browser, baseURL!);
  try {
    const context = h.identities.contexts.viewer;
    const account = (await (await context.request.get('/api/session')).json()).accountId;
    h.service.database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(h.board, account, 'viewer');
    const page = context.pages()[0]!;
    await page.goto(`/?board=${h.board}`); await expect(page.locator('affine-edgeless-root')).toBeVisible();
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await expect(gallery.getByText('Editing permission is required to add mockups.', { exact: true })).toBeVisible();
    await expect(gallery.getByRole('button', { name: 'Insert screen', exact: true })).toBeDisabled();
    await gallery.getByRole('searchbox').fill('phone');
    await expect(gallery.getByRole('button', { name: 'Preview Blank Phone', exact: true })).toBeVisible();
    await page.screenshot({ path: info.outputPath('gallery-read-only.png') });
  } finally { await h.identities.close(); await h.service.close(); }
});

test('@11-05-states confirmed nonapplication alone permits a fresh deliberate retry', async ({ browser, baseURL }) => {
  const h = await setupMockupBoard(browser, baseURL!);
  try {
    const { page } = h; let writes = 0;
    await page.route('**/api/templates/insertions', route => { writes++; return route.abort('failed'); });
    await page.route('**/api/templates/insertions/status', route => route.fulfill({ status: 503, json: { code: 'UNAVAILABLE' } }));
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await gallery.getByRole('tab', { name: 'Components', exact: true }).click();
    await gallery.getByRole('searchbox').fill('button');
    const action = gallery.getByRole('button', { name: 'Add component', exact: true });
    await expect(action).toBeEnabled(); await action.click();
    await expect(gallery.getByRole('button', { name: 'Check status', exact: true })).toBeEnabled();
    expect(writes).toBe(1); await expect(action).toHaveCount(0);
    await gallery.getByRole('button', { name: 'Check status', exact: true }).click();
    await expect(action).toBeEnabled(); expect(writes).toBe(1);
    await expect(gallery.getByRole('searchbox')).toHaveValue('button');
    await expect(gallery.getByRole('alert')).toHaveText('The mockup could not be added. Your selection is still available. Choose Insert screen or Add component to try again.');
    await page.unroute('**/api/templates/insertions');
    await action.click(); await expect(gallery).toHaveCount(0);
  } finally {
    await h.page.unrouteAll({ behavior: 'wait' });
    const expected = ['owner: Failed to load resource: net::ERR_FAILED', 'owner: Failed to load resource: the server responded with a status of 503 (Service Unavailable)'];
    for (let index = h.identities.runtimeErrors.length - 1; index >= 0; index--) if (expected.includes(h.identities.runtimeErrors[index]!)) h.identities.runtimeErrors.splice(index, 1);
    await h.identities.close(); await h.service.close();
  }
});
