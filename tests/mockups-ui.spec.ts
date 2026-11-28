import { test, expect } from './fixtures';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { setupMockupBoard, mockupFrames, selectMockupFrame } from './mockups-fixtures';
import { templateGraph } from './templates-fixtures';
import { writeFile } from 'node:fs/promises';
import { mockupRow, nativeZoomContext } from './mockups-ui-matrix-support';

test('@11-08-matrix actual browser zoom and narrow scrolling preserve all gallery surfaces', async ({ browser, browserName, playwright, baseURL }, info) => {
  const h = await setupMockupBoard(browser, baseURL!);
  let zoomed: Awaited<ReturnType<typeof nativeZoomContext>> | undefined;
  try {
    if (browserName === 'chromium') zoomed = await nativeZoomContext(playwright.chromium, h.context, h.page.url());
    const page = zoomed?.page ?? h.page;
    const baseline = await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio }));
    let nativeZoom = !!zoomed;
    if (zoomed) {
      expect(await zoomed.zoom(2)).toBe(2);
      await expect.poll(() => page.evaluate(() => devicePixelRatio)).toBeCloseTo(baseline.ratio * 2, 2);
      await expect.poll(() => page.evaluate(() => innerWidth)).toBeLessThanOrEqual(Math.ceil(baseline.width / 2));
    } else {
      for (let press = 0; press < 6; press++) await page.keyboard.press('ControlOrMeta+=');
      const observed = await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio }));
      nativeZoom = Math.abs(observed.ratio / baseline.ratio - 2) < 0.01 && observed.width <= Math.ceil(baseline.width / 2);
      if (!nativeZoom) {
        await info.attach('native-zoom-limitation', { body: `${browserName}: six native zoom shortcut attempts did not establish 200% page zoom; baseline=${JSON.stringify(baseline)}, observed=${JSON.stringify(observed)}. Narrow viewport assertions run; zoom rows remain uncheckable.`, contentType: 'text/plain' });
        await page.keyboard.press('ControlOrMeta+0');
      }
    }
    await info.attach('browser-zoom-mechanism', { body: JSON.stringify({ engine: browserName, mechanism: zoomed ? 'Chromium extension chrome.tabs.setZoom(2), automatic per-tab mode' : nativeZoom ? 'Native browser zoom shortcuts with DPR and layout viewport verification' : 'Native zoom uncheckable', baseline, observed: await page.evaluate(() => ({ width: innerWidth, ratio: devicePixelRatio, cssZoom: getComputedStyle(document.documentElement).zoom, visualScale: visualViewport?.scale })) }), contentType: 'application/json' });
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    const captureZoom = async (name: string) => {
      await page.screenshot({ path: info.outputPath(`${name}.png`) });
      if (zoomed) {
        const session = await page.context().newCDPSession(page);
        try {
          const capture = await session.send('Page.captureScreenshot', { format: 'png', fromSurface: false });
          await writeFile(info.outputPath(`${name}-visible-viewport.png`), Buffer.from(capture.data, 'base64'));
        } finally { await session.detach(); }
      }
    };
    const reachable = async (control: import('@playwright/test').Locator) => {
      await control.scrollIntoViewIfNeeded(); await expect(control).toBeInViewport();
      const rect = (await control.boundingBox())!, viewport = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
      expect(rect.x).toBeGreaterThanOrEqual(0); expect(rect.x + rect.width).toBeLessThanOrEqual(viewport.width);
      expect(rect.y).toBeGreaterThanOrEqual(0); expect(rect.y + rect.height).toBeLessThanOrEqual(viewport.height);
    };
    await mockupRow('E2-overflow', 'Native browser zoom and narrow internal scrolling preserve gallery search, tabs and close controls', async () => {
      for (const control of [gallery.getByRole('searchbox'), gallery.getByRole('tab', { name: 'Screens', exact: true }), gallery.getByRole('button', { name: 'Close mockups' })]) await reachable(control);
      expect(await gallery.locator('.mockups-body').evaluate(element => element.scrollHeight > element.clientHeight)).toBe(true);
    });
    await mockupRow('E3-overflow', 'All screen cards and Insert screen remain reachable at native browser zoom and narrow width', async () => {
      for (const control of await gallery.locator('.mockups-cards > button').all()) await reachable(control);
      await reachable(gallery.getByRole('button', { name: 'Insert screen', exact: true }));
    });
    await gallery.getByRole('tab', { name: 'Components', exact: true }).click();
    await mockupRow('E4-overflow', 'All component cards, explicit destination and Add component remain reachable under zoomed scrolling', async () => {
      for (const control of await gallery.locator('.mockups-cards > button').all()) await reachable(control);
      await reachable(gallery.locator('.mockups-destination')); await reachable(gallery.getByRole('button', { name: 'Add component', exact: true }));
    });
    await captureZoom('gallery-native-browser-zoom');
    await page.route('**/api/templates/insertions', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{' }));
    await page.route('**/api/templates/insertions/status', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{' }));
    await gallery.getByRole('button', { name: 'Add component', exact: true }).click();
    await expect(gallery.getByRole('button', { name: 'Check status', exact: true })).toBeEnabled();
    await expect(page.getByRole('status').filter({ hasText: 'The insertion response could not be read.' })).toHaveText('The insertion response could not be read. Choose Check status to confirm whether it was added.');
    await expect(page.getByRole('status').filter({ hasText: /SyntaxError|Unexpected token|property name|JSON at position/ })).toHaveCount(0);
    await mockupRow('E5-overflow', 'Uncertainty feedback and Check status remain reachable at browser zoom and narrow width', async () => {
      await reachable(gallery.getByRole('alert')); await reachable(gallery.getByRole('button', { name: 'Check status', exact: true }));
      await captureZoom('gallery-recovery-browser-zoom');
      if (zoomed) await zoomed.zoom(1); else if (nativeZoom) await page.keyboard.press('ControlOrMeta+0');
      await page.setViewportSize({ width: 320, height: 640 });
      await reachable(gallery.getByRole('alert')); await reachable(gallery.getByRole('button', { name: 'Check status', exact: true }));
    });
    if (zoomed) await zoomed.zoom(1);
    await page.setViewportSize({ width: 320, height: 640 });
    for (const control of [gallery.getByRole('searchbox'), gallery.getByRole('button', { name: 'Check status', exact: true }), gallery.getByRole('button', { name: 'Close mockups' })]) await reachable(control);
    await page.screenshot({ path: info.outputPath('gallery-narrow-components.png') });
  } finally { await zoomed?.close(); await h.identities.close(); await h.service.close(); }
});

test('@11-08-matrix long component and selected-screen names retain destination and action', async ({ browser, baseURL }) => {
  const h = await setupMockupBoard(browser, baseURL!); const { page } = h;
  try {
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await gallery.getByRole('button', { name: 'Insert screen', exact: true }).click(); await expect(gallery).toHaveCount(0);
    const frame = (await mockupFrames(page))[0]!;
    await page.locator(`affine-frame-title[data-id="${frame.id}"]`).click(); await page.getByRole('button', { name: 'Rename', exact: true }).click();
    const name = 'Synthetic selected screen with a long descriptive destination name '.repeat(3);
    await expect(page.locator('edgeless-frame-title-editor [contenteditable="true"]')).toBeFocused();
    await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.insertText(name); await page.keyboard.press('Enter');
    await selectMockupFrame(page, frame.id); await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    await gallery.getByRole('tab', { name: 'Components', exact: true }).click();
    await gallery.locator('.mockups-cards button > span:nth-child(2)').first().evaluate(element => { element.textContent = 'SyntheticLongComponentName'.repeat(8); });
    await page.setViewportSize({ width: 320, height: 640 });
    await mockupRow('E4-long-text', 'Long native screen destination and synthetic component label wrap without clipping the action', async () => {
      await expect(gallery.locator('.mockups-destination')).toContainText(name.trim());
      expect(await gallery.locator('.mockups-body').evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
      await gallery.locator('.mockups-destination').scrollIntoViewIfNeeded(); await expect(gallery.locator('.mockups-destination')).toBeInViewport();
      await expect(gallery.getByRole('button', { name: 'Add component', exact: true })).toBeInViewport();
    });
  } finally { await h.identities.close(); await h.service.close(); }
});

test('@11-08-matrix screen and component catalog cardinality and destination are rendered independently', async ({ browser, baseURL }) => {
  const h = await setupMockupBoard(browser, baseURL!); const { page } = h;
  try {
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    const search = gallery.getByRole('searchbox'), cards = gallery.locator('.mockups-cards > button');
    for (const category of ['Screens', 'Components'] as const) {
      await gallery.getByRole('tab', { name: category, exact: true }).click();
      await search.fill('synthetic-no-match');
      await mockupRow(category === 'Screens' ? 'E3-empty' : 'E4-empty', `${category} zero state retains active category, query and destination when applicable`, async () => {
        await expect(cards).toHaveCount(0); await expect(search).toHaveValue('synthetic-no-match');
        await expect(gallery.getByRole('tab', { name: category, exact: true })).toHaveAttribute('aria-selected', 'true');
        await expect(gallery.getByText('No matching mockups. Try another search.', { exact: true })).toBeVisible();
        if (category === 'Components') await expect(gallery.getByText('Destination: Blank Desktop', { exact: true })).toBeVisible();
      });
      if (category === 'Screens') await mockupRow('E2-empty', 'Gallery zero results preserve usable search, both tabs and dismissal', async () => {
        await expect(gallery.getByText('No matching mockups. Try another search.', { exact: true })).toBeVisible();
        await expect(search).toBeEnabled(); await expect(gallery.getByRole('tab')).toHaveCount(2);
        await expect(gallery.getByRole('button', { name: 'Close mockups', exact: true })).toBeEnabled();
        await page.screenshot({ path: test.info().outputPath('gallery-empty-search.png') });
      });
      const counts = [await cards.count()];
      await search.fill(category === 'Screens' ? 'dashboard' : 'button'); await expect(cards).toHaveCount(1); counts.push(await cards.count());
      await search.fill(''); const total = category === 'Screens' ? 12 : 25; await expect(cards).toHaveCount(total); counts.push(await cards.count());
      await mockupRow(category === 'Screens' ? 'E3-zero-one-many' : 'E4-zero-one-many', `${category} result counts follow zero, one and complete catalog with keyboard selection`, async () => {
        expect(counts).toEqual([0, 1, total]);
        await cards.first().focus(); await page.keyboard.press('Enter'); await expect(cards.first()).toHaveAttribute('aria-pressed', 'true');
        if (category === 'Components') await expect(gallery.locator('.mockups-destination')).toContainText('Destination: Blank Desktop');
      });
      if (category === 'Screens') await mockupRow('E2-zero-one-many', 'Catalog result count label, aligned grid and keyboard reachability follow exact cardinality', async () => {
        expect(counts).toEqual([0, 1, 12]); await expect(gallery.getByRole('status')).toHaveText('12 screens');
        const first = (await cards.nth(0).boundingBox())!, second = (await cards.nth(1).boundingBox())!;
        expect(first.y).toBe(second.y); expect(first.width).toBeCloseTo(second.width, 0); await expect(cards.first()).toBeFocused();
      });
      await mockupRow(category === 'Screens' ? 'E3-populated' : 'E4-populated', `${category} complete named catalog displays real thumbnails and dimensions or explicit destination`, async () => {
        const names = category === 'Screens' ? ['Blank Desktop', 'Blank Tablet', 'Blank Phone', 'Dashboard', 'Sign-in', 'Product list',
          'Browser window', 'Mobile phone', 'Tablet frame', 'Workshop registration', 'Notification settings', 'Field checklist']
          : ['Screen shell', 'Navigation', 'Panel', 'Button', 'Text input', 'Label', 'Image placeholder', 'Checkbox', 'Radio group',
            'Toggle switch', 'Select menu', 'Text area', 'Search field', 'Date picker', 'Slider', 'Number stepper', 'File upload',
            'Segmented control', 'Bottom navigation', 'List row', 'Bottom sheet', 'Alert banner', 'Progress bar', 'Filter chips', 'Breadcrumbs'];
        for (const name of names) {
          const card = gallery.getByRole('button', { name: `Preview ${name}`, exact: true }); await expect(card.locator('img')).toBeVisible();
        }
        if (category === 'Screens') await expect(gallery.getByRole('button', { name: 'Preview Blank Desktop', exact: true }).locator('.mockups-dimensions')).toHaveText('1280 × 800');
        else {
          await expect(gallery.getByText('Destination: Blank Desktop', { exact: true })).toBeVisible();
          await gallery.getByRole('button', { name: 'Use Canvas', exact: true }).click();
          await expect(gallery.getByText('Destination: Canvas', { exact: true })).toBeVisible();
        }
      });
      if (category === 'Screens') {
        await gallery.getByRole('button', { name: 'Preview Blank Desktop', exact: true }).click();
        await gallery.getByRole('button', { name: 'Insert screen', exact: true }).click(); await expect(gallery).toHaveCount(0);
        await selectMockupFrame(page, (await mockupFrames(page))[0]!.id);
        await page.getByRole('button', { name: 'Mockups', exact: true }).click();
      }
    }
  } finally { await h.identities.close(); await h.service.close(); }
});

test('@11-08-matrix component loading and unavailable content preserve target membership', async ({ browser, baseURL }, info) => {
  const h = await setupMockupBoard(browser, baseURL!); const { page } = h;
  try {
    const before = await templateGraph(page);
    await page.evaluate(() => {
      const decode = HTMLImageElement.prototype.decode, url = URL.createObjectURL;
      let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve; });
      HTMLImageElement.prototype.decode = async function() { await gate; return decode.call(this); };
      URL.createObjectURL = blob => blob instanceof Blob && blob.type.startsWith('image/') ? 'data:image/png;base64,AA==' : url(blob);
      (window as Window & { releaseComponentPreview?: () => void }).releaseComponentPreview = () => { release(); HTMLImageElement.prototype.decode = decode; };
    });
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await gallery.getByRole('tab', { name: 'Components', exact: true }).click(); await gallery.getByRole('searchbox').fill('button');
    await mockupRow('E4-loading', 'Pending component preview retains bounded placeholder and disables Add component', async () => {
      await expect(gallery.locator('.template-capture__preview')).toHaveText('Preparing preview…');
      expect((await gallery.locator('.template-capture__preview').boundingBox())!.height).toBe(180);
      await expect(gallery.getByRole('button', { name: 'Add component', exact: true })).toBeDisabled();
      await expect(gallery.getByText('Destination: Canvas', { exact: true })).toBeVisible();
    });
    await page.evaluate(() => (window as Window & { releaseComponentPreview?: () => void }).releaseComponentPreview!());
    await mockupRow('E4-partial', 'Unavailable component is explicit and creates no partial objects or membership', async () => {
      await expect(gallery.getByRole('alert')).toHaveText('Preview unavailable. Choose another item or retry.');
      await expect(gallery.getByRole('img', { name: 'Button preview', exact: true })).toHaveCount(0);
      await expect(gallery.getByRole('button', { name: 'Add component', exact: true })).toBeDisabled();
      expect(await templateGraph(page)).toEqual(before);
    });
    await page.screenshot({ path: info.outputPath('gallery-component-error-desktop.png') });
    await page.setViewportSize({ width: 320, height: 640 }); await page.screenshot({ path: info.outputPath('gallery-component-error-narrow.png') });
    const retry = gallery.getByRole('button', { name: 'Retry preview', exact: true });
    await retry.scrollIntoViewIfNeeded(); await expect(retry).toBeInViewport(); await expect(retry).toBeEnabled();
    const retryBounds = (await retry.boundingBox())!;
    expect(retryBounds.y).toBeGreaterThanOrEqual(0); expect(retryBounds.y + retryBounds.height).toBeLessThanOrEqual(640);
    await page.screenshot({ path: info.outputPath('gallery-component-error-narrow-retry.png') });
  } finally { await h.page.evaluate(() => (window as Window & { releaseComponentPreview?: () => void }).releaseComponentPreview?.()); await h.identities.close(); await h.service.close(); }
});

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
    const before = await templateGraph(page);
    await page.evaluate(() => {
      const original = URL.createObjectURL;
      (window as Window & { restorePreview?: () => void }).restorePreview = () => { URL.createObjectURL = original; };
      URL.createObjectURL = blob => blob instanceof Blob && blob.type.startsWith('image/') ? 'data:image/png;base64,AA==' : original(blob);
    });
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await gallery.getByRole('searchbox').fill('dashboard');
    await expect(gallery.getByRole('alert')).toHaveText('Preview unavailable. Choose another item or retry.');
    await mockupRow('E1-error', 'Named Mockups trigger retains expanded state while error preserves screen search', async () => {
      await expect(page.getByRole('button', { name: 'Mockups', exact: true })).toHaveAttribute('aria-expanded', 'true');
      await expect(page.locator('.mockups-tool')).toHaveAttribute('title', 'Mockups');
      await expect(gallery.getByRole('searchbox')).toHaveValue('dashboard');
    });
    await mockupRow('E3-error', 'Screen error exposes deliberate retry with Dashboard still selected', async () => {
      await expect(gallery.getByRole('button', { name: 'Retry preview', exact: true })).toBeEnabled();
      await expect(gallery.getByRole('button', { name: 'Preview Dashboard', exact: true })).toHaveAttribute('aria-pressed', 'true');
    });
    await mockupRow('E3-partial', 'Unavailable screen thumbnail never becomes a ready blank preview', async () => {
      await expect(gallery.getByRole('img', { name: 'Dashboard preview' })).toHaveCount(0);
      await expect(gallery.getByRole('button', { name: 'Insert screen', exact: true })).toBeDisabled();
    });
    await mockupRow('E2-partial', 'Gallery unavailable preview leaves the complete native graph unchanged', async () => {
      await expect(gallery.getByRole('alert')).toHaveText('Preview unavailable. Choose another item or retry.');
      expect(await templateGraph(page)).toEqual(before);
    });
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
    const triggerBounds = await page.locator('.mockups-tool').boundingBox();
    await expect(action).toBeEnabled(); await action.click();
    await expect.poll(() => sent).toBe(1);
    await expect(action).toBeDisabled();
    await expect(page.locator('.mockups-tool')).toHaveAttribute('aria-busy', 'true');
    await mockupRow('E1-loading', 'Pending trigger preserves geometry and expanded busy state without duplicate submission', async () => {
      expect(await page.locator('.mockups-tool').boundingBox()).toEqual(triggerBounds);
      await expect(page.locator('.mockups-tool')).toHaveAttribute('aria-expanded', 'true');
      await expect(page.locator('.mockups-tool')).toHaveAttribute('aria-busy', 'true');
      expect(sent).toBe(1);
    });
    await mockupRow('E5-loading', 'Submission feedback is accessible while Insert screen is disabled', async () => {
      await expect(gallery.getByRole('status').filter({ hasText: 'Adding to canvas…' })).toBeVisible();
      await expect(action).toBeDisabled();
    });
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
    const enterFullscreen = async (focusedControl: import('@playwright/test').Locator) => {
      await page.bringToFront();
      await page.evaluate(() => {
        const state = window as unknown as { mockupsFullscreenAttempt: { trusted: boolean; active: boolean; visible: string; error: string | null } };
        state.mockupsFullscreenAttempt = { trusted: false, active: false, visible: document.visibilityState, error: null };
        window.addEventListener('click', event => {
          if (!event.isTrusted) return;
          event.preventDefault(); event.stopImmediatePropagation();
          state.mockupsFullscreenAttempt = { trusted: event.isTrusted, active: navigator.userActivation.isActive, visible: document.visibilityState, error: null };
          void document.querySelector<HTMLElement>('[data-presentation-root]')!.requestFullscreen().catch(error => { state.mockupsFullscreenAttempt.error = String(error); });
        }, { capture: true, once: true });
      });
      await focusedControl.click();
      await expect.poll(() => page.evaluate(() => ({
        ...(window as unknown as { mockupsFullscreenAttempt: object }).mockupsFullscreenAttempt,
        fullscreen: document.fullscreenElement === document.querySelector('[data-presentation-root]'),
      }))).toEqual({ trusted: true, active: true, visible: 'visible', error: null, fullscreen: true });
    };
    const trigger = page.getByRole('button', { name: 'Mockups', exact: true });
    await trigger.focus(); await page.keyboard.press('Enter');
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    const search = gallery.getByRole('searchbox');
    await search.fill('button');
    await enterFullscreen(search);
    await expect(search).toBeFocused();
    await expect(search).toHaveValue('button');
    expect(await gallery.evaluate(element => document.fullscreenElement?.contains(element))).toBe(true);
    await page.evaluate(() => document.exitFullscreen());
    await expect(search).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(gallery).toHaveCount(0); await expect(trigger).toBeFocused();
    await enterFullscreen(trigger);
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
  let intentionallyOffline = false;
  const observed: { text: string; url: string }[] = []; const failedRequests: { url: string; error: string | null }[] = [];
  h.page.on('console', message => { if (message.type() === 'error') observed.push({ text: message.text(), url: message.location().url }); });
  h.page.on('requestfailed', request => { if (intentionallyOffline) failedRequests.push({ url: request.url(), error: request.failure()?.errorText ?? null }); });
  try {
    const { page } = h;
    const before = await templateGraph(page);
    await page.route('**/live/reserve', route => route.fulfill({ status: 409, json: { code: 'RESERVATION_CONFLICT' } }));
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await gallery.getByRole('tab', { name: 'Components', exact: true }).click();
    await gallery.getByRole('searchbox').fill('button');
    const action = gallery.getByRole('button', { name: 'Add component', exact: true });
    await expect(action).toBeEnabled();
    const rejection = page.waitForResponse(response => response.url().endsWith('/live/reserve') && response.status() === 409);
    await action.click(); const rejectionUrl = (await rejection).url();
    await expect(gallery.getByRole('alert')).toHaveText('The mockup could not be added. Your selection is still available. Choose Insert screen or Add component to try again.');
    await expect(action).toBeEnabled();
    await expect(gallery.getByRole('searchbox')).toHaveValue('button');
    await expect(gallery.getByRole('button', { name: 'Preview Button', exact: true })).toHaveAttribute('aria-pressed', 'true');
    expect(await templateGraph(page)).toEqual(before);
    for (const message of observed.filter(message => message.url === rejectionUrl && /409/.test(message.text))) {
      const index = h.identities.runtimeErrors.indexOf(`owner: ${message.text}`);
      expect(index).toBeGreaterThanOrEqual(0); h.identities.runtimeErrors.splice(index, 1);
    }
    await page.unroute('**/live/reserve');
    await mockupRow('E6-error', 'Rejected native insertion retains truthful error and exact graph and personal history', async () => {
      await expect(gallery.getByRole('alert')).toContainText('The mockup could not be added.');
      expect(await templateGraph(page)).toEqual(before);
      await expect(page.locator('affine-edgeless-root')).toBeVisible();
    });
    await action.click(); await expect(gallery).toHaveCount(0);
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    await gallery.getByRole('tab', { name: 'Components', exact: true }).click();
    await gallery.getByRole('searchbox').fill('button');
    await expect(gallery.locator('img')).toHaveCount(2);
    await expect.poll(() => gallery.locator('img').evaluateAll(images => images.every(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    intentionallyOffline = true; await h.context.setOffline(true);
    await expect(gallery.getByText('Reconnect to add a mockup.', { exact: true })).toBeVisible();
    await expect(action).toBeDisabled();
    await expect(gallery.getByRole('searchbox')).toHaveValue('button');
  } finally {
    await h.context.setOffline(false);
    intentionallyOffline = false;
    for (const message of observed) {
      const failed = failedRequests.find(request => request.url === message.url
        && ['net::ERR_INTERNET_DISCONNECTED', 'WebKit encountered an internal error'].includes(request.error ?? ''));
      if (!failed || message.text !== `Failed to load resource: ${failed.error}`) continue;
      const index = h.identities.runtimeErrors.indexOf(`owner: ${message.text}`);
      expect(index).toBeGreaterThanOrEqual(0); h.identities.runtimeErrors.splice(index, 1);
    }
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
    const toolbarWidth = (await page.locator('.mockups-tool').boundingBox())!.width;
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
      if (width === 320) {
        await mockupRow('E1-long-text', 'Long linked card content cannot widen the named toolbar icon', async () => {
          await expect(page.locator('.mockups-tool')).toHaveAttribute('aria-label', 'Mockups');
          await expect(page.locator('.mockups-tool')).toHaveAttribute('title', 'Mockups');
          expect((await page.locator('.mockups-tool').boundingBox())!.width).toBe(toolbarWidth);
        });
        await mockupRow('E2-long-text', 'Synthetic long gallery label wraps without horizontal panel or body overflow', async () => {
          expect(await gallery.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
          expect(await gallery.locator('.mockups-body').evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
          expect((await gallery.locator('.mockups-cards button > span:nth-child(2)').first().boundingBox())!.height).toBeGreaterThan(40);
        });
        await mockupRow('E3-long-text', 'Long screen card text preserves selected native preview, dimensions and insertion action', async () => {
          await expect(gallery.getByRole('img', { name: 'Dashboard preview', exact: true })).toBeVisible();
          await expect(gallery.getByRole('button', { name: 'Preview Dashboard', exact: true }).locator('.mockups-dimensions')).toHaveText('1280 × 800');
          await expect(gallery.getByRole('button', { name: 'Insert screen', exact: true })).toBeInViewport();
        });
      }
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
    await mockupRow('E2-loading', 'Pending gallery preview exposes busy text within bounded dialog geometry', async () => {
      await expect(gallery.locator('.template-capture__preview')).toHaveAttribute('aria-busy', 'true');
      expect(await gallery.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    });
    await mockupRow('E3-loading', 'Screen card and large preview reserve nonzero bounds before native encoding resolves', async () => {
      const large = await gallery.locator('.template-capture__preview').boundingBox();
      const card = await gallery.locator('.mockups-card-preview').first().boundingBox();
      expect(large!.height).toBe(180); expect(card!.height).toBe(80);
      await expect(gallery.getByRole('button', { name: 'Insert screen', exact: true })).toBeDisabled();
    });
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
  const observed: { text: string; url: string }[] = []; const failedRequests: { url: string; error: string | null }[] = [];
  const unavailableResponses = new Set<string>();
  h.page.on('console', message => { if (message.type() === 'error') observed.push({ text: message.text(), url: message.location().url }); });
  h.page.on('requestfailed', request => failedRequests.push({ url: request.url(), error: request.failure()?.errorText ?? null }));
  h.page.on('response', response => { if (response.url() === new URL('/api/templates/insertions/status', h.page.url()).href && response.status() === 503) unavailableResponses.add(response.url()); });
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
    const uncertainCopy = await gallery.getByRole('alert').innerText();
    await mockupRow('E4-error', 'Uncertain component retains Button source and Canvas target until reconciliation', async () => {
      await expect(gallery.getByRole('button', { name: 'Preview Button', exact: true })).toHaveAttribute('aria-pressed', 'true');
      await expect(gallery.getByText('Destination: Canvas', { exact: true })).toBeVisible();
      await expect(gallery.getByRole('searchbox')).toHaveValue('button');
      await expect(gallery.getByRole('button', { name: 'Check status', exact: true })).toBeEnabled();
    });
    await page.setViewportSize({ width: 320, height: 640 });
    await test.step('Narrow uncertainty feedback and Check status remain reachable after internal scrolling', async () => {
      for (const control of [gallery.getByRole('alert'), gallery.getByRole('button', { name: 'Check status', exact: true })]) {
        await control.scrollIntoViewIfNeeded(); const rect = (await control.boundingBox())!;
        expect(rect.x).toBeGreaterThanOrEqual(0); expect(rect.x + rect.width).toBeLessThanOrEqual(320);
        expect(rect.y).toBeGreaterThanOrEqual(0); expect(rect.y + rect.height).toBeLessThanOrEqual(640);
      }
    });
    await gallery.getByRole('button', { name: 'Check status', exact: true }).click();
    await expect(action).toBeEnabled(); expect(writes).toBe(1);
    await expect(gallery.getByRole('searchbox')).toHaveValue('button');
    await expect(gallery.getByRole('alert')).toHaveText('The mockup could not be added. Your selection is still available. Choose Insert screen or Add component to try again.');
    await mockupRow('E2-error', 'Gallery distinguishes uncertain and definite outcomes while keeping chosen source and search', async () => {
      expect(uncertainCopy).toBe('Checking whether the mockup was added…');
      await expect(gallery.getByRole('alert')).toContainText('The mockup could not be added.');
      await expect(gallery.getByRole('searchbox')).toHaveValue('button');
      await expect(gallery.getByRole('button', { name: 'Preview Button', exact: true })).toHaveAttribute('aria-pressed', 'true');
    });
    await mockupRow('E5-error', 'Only explicit confirmed nonapplication restores the insertion action without another write', async () => {
      await expect(gallery.getByRole('button', { name: 'Check status', exact: true })).toHaveCount(0);
      await expect(action).toBeEnabled(); expect(writes).toBe(1);
      await expect(gallery.getByRole('alert')).toContainText('Choose Insert screen or Add component to try again.');
    });
    await mockupRow('E5-long-text', 'Complete recovery message wraps within narrow feedback region with its action visible', async () => {
      const alert = gallery.getByRole('alert'); await alert.scrollIntoViewIfNeeded();
      expect(await alert.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
      expect((await alert.boundingBox())!.height).toBeGreaterThan(40);
      await action.scrollIntoViewIfNeeded(); await expect(action).toBeInViewport();
    });
    await page.unroute('**/api/templates/insertions');
    await action.click(); await expect(gallery).toHaveCount(0);
  } finally {
    await h.page.unrouteAll({ behavior: 'wait' });
    for (const message of observed) {
      const injectedFailure = message.url === new URL('/api/templates/insertions', h.page.url()).href
        && failedRequests.some(request => request.url === message.url && request.error === 'net::ERR_FAILED')
        && message.text === 'Failed to load resource: net::ERR_FAILED';
      const injectedUnavailable = unavailableResponses.has(message.url)
        && message.text === 'Failed to load resource: the server responded with a status of 503 (Service Unavailable)';
      if (!injectedFailure && !injectedUnavailable) continue;
      const index = h.identities.runtimeErrors.indexOf(`owner: ${message.text}`);
      expect(index).toBeGreaterThanOrEqual(0); h.identities.runtimeErrors.splice(index, 1);
    }
    await h.identities.close(); await h.service.close();
  }
});
