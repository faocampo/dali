import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';
import { nativeZoomContext } from './mockups-ui-matrix-support';
import { assertLifetimeAcknowledged, templateGraph } from './templates-fixtures';
import { writeFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';

const trigger = (page: Page) => page.getByRole('button', { name: 'Diagrams', exact: true });
const palette = (page: Page) => page.getByRole('dialog', { name: 'Diagrams', exact: true });

test('diagram families share one equal-width row that scrolls to the selected tab', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner']);
  const page = board.pages.owner;
  try {
    await page.setViewportSize({ width: 280, height: 820 });
    await trigger(page).click();
    const panel = palette(page);
    const strip = panel.getByRole('tablist', { name: 'Diagram families' });
    const tabs = strip.getByRole('tab');
    const first = tabs.first(), last = tabs.last();
    const geometry = await tabs.evaluateAll(elements => elements.map(el => {
      const { top, height, width } = el.getBoundingClientRect();
      return { top, height, width };
    }));
    expect(geometry.length).toBeGreaterThan(1);
    for (const tab of geometry) {
      expect(tab.top).toBe(geometry[0]!.top);
      expect(tab.height).toBe(geometry[0]!.height);
      expect(Math.abs(tab.width - geometry[0]!.width)).toBeLessThan(1);
    }
    expect(await strip.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
    expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await first.focus();
    await first.press('End');
    await expect(last).toBeFocused();
    // The scroll offset can round to a device pixel at a fractional grid edge.
    await expect(last).toBeInViewport({ ratio: 0.99 });
    await panel.getByRole('button', { name: 'Properties', exact: true }).click();
    await panel.getByRole('button', { name: 'Palette', exact: true }).click();
    await expect(last).toHaveAttribute('aria-selected', 'true');
    await expect(last).toBeInViewport({ ratio: 0.99 });
    await last.press('Home');
    await expect(first).toBeFocused();
    await expect(first).toBeInViewport({ ratio: 0.99 });
    await page.setViewportSize({ width: 600, height: 820 });
    await expect.poll(() => strip.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  } finally { await board.close(); }
});

test('diagram palette uses a bounded sheet and reachable controls at native Chromium 200% zoom', async ({ browser, browserName, playwright, baseURL }) => {
  test.skip(browserName !== 'chromium', 'The native tab zoom fixture uses Chromium.');
  const board = await setupFollowBoard(browser, baseURL!, ['owner', 'viewer']);
  let zoomed: Awaited<ReturnType<typeof nativeZoomContext>> | undefined;
  try {
    zoomed = await nativeZoomContext(playwright.chromium, board.contexts.viewer, board.pages.viewer.url());
    const page = zoomed.page;
    const ratio = await page.evaluate(() => devicePixelRatio);
    expect(await zoomed.zoom(2)).toBe(2);
    await expect.poll(() => page.evaluate(() => devicePixelRatio)).toBeCloseTo(ratio * 2, 2);
    await trigger(page).focus(); await page.keyboard.press('Enter');
    const panel = palette(page);
    await expect(panel).toBeVisible();
    const body = panel.getByRole('tabpanel');
    await expect.poll(() => body.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
    expect(await body.evaluate(el => el.clientHeight)).toBeGreaterThanOrEqual(120);
    const last = panel.getByRole('button', { name: 'Preview Request approval' });
    await last.focus(); await page.keyboard.press('Enter');
    await expect(last).toBeFocused();
    await expect.poll(() => panel.evaluate(element => {
      const bounds = element.getBoundingClientRect();
      return bounds.left >= 0 && bounds.top >= 0 && bounds.right <= innerWidth + 1 && bounds.bottom <= innerHeight + 1;
    })).toBe(true);
    await expect(panel.getByRole('button', { name: 'Insert example' })).toBeDisabled();
    const session = await page.context().newCDPSession(page);
    try {
      const capture = await session.send('Page.captureScreenshot', { format: 'png', fromSurface: false });
      await writeFile(test.info().outputPath('diagram-sheet-at-200-percent.png'), Buffer.from(capture.data, 'base64'));
    } finally { await session.detach(); }
    await page.keyboard.press('Escape'); await expect(trigger(page)).toBeFocused();
  } finally { try { await zoomed?.close(); } finally { await board.close(); } }
});

test('fullscreen keeps a focused diagram search, keyboard tabs and scoped Escape', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = board.pages.owner;
    await trigger(page).click();
    const panel = palette(page), search = panel.getByRole('searchbox');
    await search.fill('action');
    await page.evaluate(() => {
      window.addEventListener('click', event => {
        event.stopImmediatePropagation();
        void document.querySelector<HTMLElement>('[data-presentation-root]')!.requestFullscreen();
      }, { capture: true, once: true });
    });
    await search.click();
    await expect.poll(() => panel.evaluate(el => !!document.fullscreenElement?.contains(el))).toBe(true);
    await expect(search).toBeFocused(); await expect(search).toHaveValue('action');
    await search.fill('');
    await panel.getByRole('tab', { name: 'Product flow' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(panel.getByRole('tab', { name: 'Sequence' })).toBeFocused();
    await expect(panel.getByRole('button', { name: 'Preview Participant' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await expect(trigger(page)).toBeFocused();
    test.info().annotations.push({ type: 'fullscreen-after-palette-escape', description: await page.evaluate(() => document.fullscreenElement ? 'retained' : 'browser exited') });
  } finally { await board.close(); }
});

test('an uncertain diagram insertion accepts only its original receipt and keeps its object IDs', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
  const page = board.pages.owner;
  try {
    await trigger(page).click();
    const panel = palette(page);
    await panel.getByRole('button', { name: 'Preview Pentagon' }).click();
    let writes = 0, checks = 0;
    let expected: { ids: string[]; operationId: string } | undefined;
    await page.route('**/api/templates/insertions', async route => {
      writes++; expected = route.request().postDataJSON();
      expect((await route.fetch()).status()).toBe(201);
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{' });
    });
    await page.route('**/api/templates/insertions/status', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{' }));
    await page.route('**/api/templates/insertions/reconcile', async route => {
      checks++;
      const response = await route.fetch();
      if (checks === 1) {
        const other = { ...await response.json(), operationId: 'different-operation' };
        await route.fulfill({ response, json: other });
      } else await route.fulfill({ response });
    });
    await panel.getByRole('button', { name: 'Insert at view center' }).click();
    const check = panel.getByRole('button', { name: 'Check status' });
    await expect(check).toBeEnabled();
    await expect(panel.getByRole('button', { name: 'Insert at view center' })).toHaveCount(0);
    await expect(panel.getByRole('status')).toContainText('Awaiting confirmation');
    await expect(page.getByText('Template insertion was not confirmed.', { exact: false })).toHaveCount(0);
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 800 });
      const bounds = await check.boundingBox();
      expect(bounds).not.toBeNull();
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
      expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(800);
      await panel.locator('.diagram-recovery').screenshot({ path: test.info().outputPath(`insertion-recovery-${width}.png`) });
    }
    await expect.poll(async () => JSON.stringify((await templateGraph(board.pages.editor)).blocks).includes(expected!.ids[0]!)).toBe(true);
    await check.click();
    await expect(panel.getByRole('status')).toContainText('Check again');
    await expect(panel.getByRole('button', { name: 'Try again' })).toHaveCount(0);
    expect(writes).toBe(1);
    await check.click();
    await expect.poll(async () => JSON.stringify((await templateGraph(page)).blocks).includes(expected!.ids[0]!)).toBe(true);
    const awaitingCanvas = panel.getByText('The change was confirmed. Waiting for canvas content.', { exact: true });
    await expect.poll(async () => !await panel.isVisible() || await awaitingCanvas.isVisible()).toBe(true);
    if (await awaitingCanvas.isVisible()) await check.click();
    await expect(panel).toHaveCount(0);
    expect(writes).toBe(1); expect(checks).toBe(2);
    const row = board.service.database.prepare('SELECT count(*) AS n FROM document_receipts WHERE operation_id=?').get(expected!.operationId);
    expect(row).toEqual({ n: 1 });
    await assertLifetimeAcknowledged(page);
  } finally { await page.unrouteAll({ behavior: 'wait' }); await board.close(); }
});

test('arrow palette connects existing symbols through named keyboard controls', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner']);
  const page = board.pages.owner;
  try {
    await trigger(page).click();
    const panel = palette(page);
    await panel.getByRole('button', { name: 'Preview Request approval' }).click();
    await panel.getByRole('button', { name: 'Insert example' }).click();
    await expect(panel).toHaveCount(0);
    await assertLifetimeAcknowledged(page);
    const before = await templateGraph(page);
    const graphElements = (graph: typeof before) => Object.values<Record<string, unknown>>(Object.values(graph.blocks).find(b => b['sys:flavour'] === 'affine:surface')?.['prop:elements'].value ?? {});
    const shapes = graphElements(before).filter(item => item.type === 'shape');
    await trigger(page).focus(); await page.keyboard.press('Enter');
    await panel.getByRole('button', { name: 'Preview Labeled arrow' }).focus(); await page.keyboard.press('Enter');
    const choose = panel.getByRole('button', { name: 'Choose symbol' }); await expect(choose).toBeEnabled();
    await choose.focus(); await page.keyboard.press('Enter');
    const source = panel.getByLabel('Source', { exact: true }), target = panel.getByLabel('Target', { exact: true });
    // Native select type-ahead works with the closed macOS picker as well as an inline picker.
    await source.focus(); await page.keyboard.press('s');
    await expect(source).not.toHaveValue('');
    const selectedSource = await source.inputValue();
    await target.focus(); await page.keyboard.press('r');
    await expect(target).not.toHaveValue('');
    const selectedTarget = await target.inputValue();
    expect(selectedSource).toBeTruthy(); expect(selectedTarget).toBeTruthy(); expect(selectedSource).not.toBe(selectedTarget);
    await panel.getByLabel('Arrow label').fill('Keyboard path');
    const connect = panel.getByRole('button', { name: 'Connect objects' }); await connect.focus(); await page.keyboard.press('Enter');
    await expect.poll(async () => graphElements(await templateGraph(page)).filter(item => item.type === 'connector').length).toBe(graphElements(before).filter(item => item.type === 'connector').length + 1);
    const after = graphElements(await templateGraph(page));
    expect(after.filter(item => item.type === 'shape')).toHaveLength(shapes.length);
    expect(after.some(item => item.type === 'connector' && (item.source as {id:string}).id === selectedSource && (item.target as {id:string}).id === selectedTarget)).toBe(true);
    await assertLifetimeAcknowledged(page);
  } finally { await board.close(); }
});

test('a changed lane membership requires a new removal choice', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
  const page = board.pages.owner, peer = board.pages.editor;
  const openLaneProperties = async (p: Page, name: string) => {
    await trigger(p).click();
    const dlg = palette(p);
    await dlg.getByRole('button', { name: 'Properties', exact: true }).click();
    await dlg.getByLabel('Diagram object').selectOption({ label: name });
    return dlg;
  };
  try {
    await trigger(page).click();
    await palette(page).getByRole('tab', { name: 'Swimlanes' }).click();
    await palette(page).getByRole('button', { name: 'Preview Design handoff' }).click();
    await palette(page).getByRole('button', { name: 'Insert example' }).click();
    await expect(palette(page)).toHaveCount(0);
    await assertLifetimeAcknowledged(page);
    const dlg = await openLaneProperties(page, 'Design');
    await dlg.getByRole('button', { name: 'Remove lane', exact: true }).click();
    const confirm = page.getByRole('dialog', { name: 'Remove Design?' });
    await confirm.getByRole('radio', { name: 'Keep activities on canvas' }).check();
    const remove = confirm.getByRole('button', { name: 'Remove lane' });
    await expect(remove).toBeEnabled();
    const peerDialog = await openLaneProperties(peer, 'Implement');
    await peerDialog.getByLabel('Lane', { exact: true }).selectOption({ label: 'Design' });
    await expect(confirm.getByRole('alert')).toHaveText('This lane or its destination changed. Review the activities and choose again.');
    await expect(confirm.getByRole('radio', { name: 'Keep activities on canvas' })).not.toBeChecked();
    await expect(remove).toBeDisabled();
    await expect(confirm.getByText('This lane contains 2 activities.', { exact: false })).toBeVisible();
    await confirm.getByRole('button', { name: 'Keep lane', exact: true }).click();
    await expect(confirm).toHaveCount(0);
  } finally { await board.close(); }
});
