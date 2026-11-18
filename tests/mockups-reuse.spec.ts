import type { Page } from '@playwright/test';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { fileAction } from './app-menu';
import { mockupRow } from './mockups-ui-matrix-support';
import { mockupFrames, mockupHeading, mockupPoint, mockupContent, setupMockupBoard, selectMockupFrame } from './mockups-fixtures';
import { assertLifetimeAcknowledged, previewPersonalTemplate, saveSelectedTemplate, templateGraph } from './templates-fixtures';

async function insert(page: Page, name = 'Dashboard', component = false) {
  await page.getByRole('button', { name: 'Mockups', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Mockups', exact: true });
  if (component) await dialog.getByRole('tab', { name: 'Components', exact: true }).click();
  await dialog.getByRole('button', { name: `Preview ${name}`, exact: true }).click();
  await dialog.getByRole('button', { name: component ? 'Add component' : 'Insert screen', exact: true }).click();
  await expect(dialog).toHaveCount(0); await assertLifetimeAcknowledged(page);
}

async function editHeading(page: Page, id: string, value: string) {
  await page.evaluate(() => {
    const state = window as unknown as { mockupLastNativePointer?: number };
    if (state.mockupLastNativePointer !== undefined) return;
    state.mockupLastNativePointer = 0;
    document.addEventListener('pointerdown', event => {
      if (event.composedPath().some(node => node instanceof Element && node.matches('affine-edgeless-root'))) state.mockupLastNativePointer = event.timeStamp;
    }, true);
  });
  await page.getByRole('button', { name: 'Select', exact: true }).click(); await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Fit to screen', exact: true }).click();
  const point = await page.locator('affine-edgeless-root').evaluate((element, id) => {
    const gfx = (element as HTMLElement & { gfx: GfxController }).gfx, model = gfx.getElementById(id)!;
    if (!('elementBound' in model)) throw new Error('Native text geometry unavailable');
    const bounds = model.elementBound;
    const [x, y] = gfx.viewport.toViewCoord(bounds.x + bounds.w / 2, bounds.y + bounds.h / 2);
    const viewport = element.closest('.affine-edgeless-viewport')!.getBoundingClientRect();
    return { x: x + viewport.left, y: y + viewport.top };
  }, id);
  // Native ClickController groups same-point clicks within 500 ms. A new
  // editing gesture must start after that group, including instant paste edits.
  await expect.poll(() => page.evaluate(() => performance.now() - (window as unknown as { mockupLastNativePointer: number }).mockupLastNativePointer)).toBeGreaterThanOrEqual(500);
  await page.mouse.move(point.x, point.y);
  await page.mouse.dblclick(point.x, point.y);
  await expect(page.locator('edgeless-shape-text-editor [contenteditable="true"]')).toBeFocused();
  await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.insertText(value); await page.keyboard.press('Escape');
  await assertLifetimeAcknowledged(page);
}

test('@11-08-matrix E7 long capture name remains actionable across capture, gallery and detail', async ({ browser, baseURL }, info) => {
  const h = await setupMockupBoard(browser, baseURL!); const { page } = h; let failure: unknown;
  try {
    await insert(page); await selectMockupFrame(page, (await mockupFrames(page))[0]!.id);
    const name = 'Synthetic reusable screen with detailed collaborative design decisions and accessible product navigation '.padEnd(120, 'x');
    await mockupRow('E7-long-text', 'Full length capture name remains editable, readable and actionable in gallery and detail', async () => {
      await page.getByRole('button', { name: 'Templates', exact: true }).click();
      await page.getByRole('button', { name: 'Save as template', exact: true }).click();
      const capture = page.getByRole('dialog', { name: 'Save selection as template', exact: true });
      await capture.getByLabel('Template name', { exact: true }).fill(name);
      await expect(capture.getByLabel('Template name', { exact: true })).toHaveValue(name);
      await expect(capture.getByRole('button', { name: 'Save template', exact: true })).toBeEnabled();
      await capture.getByRole('button', { name: 'Save template', exact: true }).click();
      await capture.getByRole('button', { name: 'Open My templates', exact: true }).click();
      const card = page.getByRole('button', { name: `Preview ${name}`, exact: true });
      await expect(card).toBeVisible();
      expect(await card.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
      await card.click();
      const detail = page.getByRole('dialog');
      await expect(detail.getByRole('heading', { name, exact: true })).toBeVisible();
      await expect(detail.getByRole('button', { name: 'Insert template', exact: true })).toBeEnabled();
      await page.screenshot({ path: info.outputPath('template-detail-long-name.png') });
    });
  } catch (error) { failure = error; throw error; }
  finally { try { await h.identities.close(); } catch (error) { if (!failure) throw error; } finally { await h.service.close(); } }
});

test('@11-08-matrix E6 loading and unavailable board retain native content through recovery', async ({ browser, baseURL }) => {
  const h = await setupMockupBoard(browser, baseURL!); const { page } = h; let failure: unknown; let release = () => {};
  try {
    await insert(page); const before = (await templateGraph(page)).blocks;
    await expect.poll(async () => (await templateGraph(h.peer)).blocks).toEqual(before);
    let writes = 0; page.on('request', request => { if (request.method() === 'POST' && request.url().includes('/docs/')) writes++; });
    const gate = new Promise<void>(resolve => { release = resolve; });
    let held = false;
    await page.route(`**/api/boards/${h.board}`, async route => { held = true; await gate; await route.continue(); });
    await page.reload();
    await expect.poll(() => held).toBe(true);
    const initialWrites = writes;
    await mockupRow('E6-loading', 'Held board initialization hides native editing and insertion until authority is ready', async () => {
      await expect(page.getByRole('status').filter({ hasText: /Opening board|Checking access|Recovering changes/ })).toBeVisible();
      await expect(page.locator('affine-edgeless-root')).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Mockups', exact: true })).toHaveCount(0);
      await page.keyboard.press('ControlOrMeta+v');
      expect(writes).toBe(initialWrites);
    });
    release(); await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(before);
    await page.unroute(`**/api/boards/${h.board}`);
    await page.route(`**/api/boards/${h.board}`, route => route.fulfill({ status: 503, json: { error: 'temporarily_unavailable' } }));
    const unavailableUrl = new URL(`/api/boards/${h.board}`, page.url()).href;
    const unavailableMessages: string[] = [];
    page.on('console', message => {
      if (message.type() === 'error' && message.location().url === unavailableUrl && /503/.test(message.text())) unavailableMessages.push(message.text());
    });
    const unavailableResponse = page.waitForResponse(response => response.url() === unavailableUrl && response.status() === 503);
    await page.reload();
    await unavailableResponse;
    await mockupRow('E6-partial', 'Unavailable board exposes recovery and restores exact native content without an empty replacement', async () => {
      await expect(page.getByRole('heading', { name: "We couldn't open this board.", exact: true })).toBeVisible();
      await expect(page.locator('affine-edgeless-root')).toHaveCount(0);
      expect((await templateGraph(h.peer)).blocks).toEqual(before);
      await page.unroute(`**/api/boards/${h.board}`);
      await page.getByRole('button', { name: 'Try again', exact: true }).click();
      await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(before);
    });
    // Engines differ in whether HTTP failures emit console errors. Match only
    // observed 503 messages from this exact injected descriptor response.
    for (const message of unavailableMessages) {
      const expectedErrorIndex = h.identities.runtimeErrors.indexOf(`owner: ${message}`);
      expect(expectedErrorIndex).toBeGreaterThanOrEqual(0);
      h.identities.runtimeErrors.splice(expectedErrorIndex, 1);
    }
  } catch (error) { failure = error; throw error; }
  finally { release(); try { await h.identities.close(); } catch (error) { if (!failure) throw error; } finally { await h.service.close(); } }
});

test('@11-08-matrix E6 blank screen accepts native components and long text remains editable', async ({ browser, baseURL }, info) => {
  const h = await setupMockupBoard(browser, baseURL!); const { page } = h; let failure: unknown;
  try {
    await insert(page, 'Blank Desktop'); const frame = (await mockupFrames(page))[0]!;
    await mockupRow('E6-empty', 'Blank native screen is selectable and accepts a real component with explicit membership', async () => {
      expect(frame.children).toEqual([]);
      await selectMockupFrame(page, frame.id);
      await insert(page, 'Button', true);
      const updated = (await mockupFrames(page))[0]!;
      expect(updated.id).toBe(frame.id); expect(updated.children).toHaveLength(1);
    });
    const child = (await mockupFrames(page))[0]!.children[0]!;
    const longText = 'Explore detailed collaborative decisions with clear next actions — Café 東京. '.repeat(8).trimEnd();
    await mockupRow('E6-long-text', 'Long native component text remains editable and selectable after wrapping or expansion', async () => {
      await editHeading(page, child, longText);
      await expect.poll(() => page.locator('affine-edgeless-root').evaluate((element, id) => {
        const model = (element as HTMLElement & { gfx: GfxController }).gfx.getElementById(id)!;
        return 'text' in model ? String(model.text) : '';
      }, child)).toBe(longText);
      await editHeading(page, child, longText + ' Revised');
      await expect.poll(() => page.locator('affine-edgeless-root').evaluate((element, id) => {
        const model = (element as HTMLElement & { gfx: GfxController }).gfx.getElementById(id)!;
        return 'text' in model ? String(model.text) : '';
      }, child)).toBe(longText + ' Revised');
      const point = await mockupPoint(page, child);
      expect(point.x).toBeGreaterThan(0); expect(point.x).toBeLessThan(page.viewportSize()!.width);
      expect(point.y).toBeGreaterThan(0); expect(point.y).toBeLessThan(page.viewportSize()!.height);
      expect((await mockupFrames(page))[0]!.children).toContain(child);
    });
    await mockupRow('E6-overflow', 'Native zoom and pan reach children while screen resize preserves child geometry and membership', async () => {
      await page.getByRole('button', { name: 'Select', exact: true }).click();
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: 'Fit to screen', exact: true }).click();
      await selectMockupFrame(page, frame.id);
      const content = await mockupContent(page, frame.id); const before = (await templateGraph(page)).blocks[frame.id]!['prop:xywh'];
      const handle = page.locator('.handle[aria-label="bottom-right"] .resize').first();
      await expect(handle).toBeVisible();
      await page.screenshot({ path: info.outputPath('selected-screen-resize-handles.png') });
      const box = (await handle.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down();
      await expect(page.locator('.live-creation-preview rect')).toBeVisible();
      const delta = await page.locator('affine-edgeless-root').evaluate((element, { frameId, childId }) => {
        const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
        const frame = gfx.getElementById(frameId)!, child = gfx.getElementById(childId)!;
        if (!('elementBound' in frame) || !('elementBound' in child)) throw new Error('Native geometry missing');
        return [(child.x + child.w / 2 - frame.x - frame.w) * gfx.viewport.zoom, 0];
      }, { frameId: frame.id, childId: child });
      await page.mouse.move(box.x + box.width / 2 + delta[0]!, box.y + box.height / 2 + delta[1]!, { steps: 8 });
      await Promise.all([page.waitForResponse(response => response.url().endsWith('/live/reserve') && response.ok()), page.mouse.up()]);
      await assertLifetimeAcknowledged(page);
      expect((await templateGraph(page)).blocks[frame.id]!['prop:xywh']).not.toEqual(before);
      expect(await mockupContent(page, frame.id)).toEqual(content);
      expect((await mockupFrames(page))[0]!.children).toEqual([child]);
      expect(await page.locator('affine-edgeless-root').evaluate((element, { frameId, childId }) => {
        const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
        const frame = gfx.getElementById(frameId)!, child = gfx.getElementById(childId)!;
        if (!('elementBound' in frame) || !('elementBound' in child)) throw new Error('Native geometry missing');
        return child.x + child.w > frame.x + frame.w;
      }, { frameId: frame.id, childId: child })).toBe(true);
      const point = await mockupPoint(page, child); await page.mouse.move(point.x, point.y);
      const viewport = () => page.locator('affine-edgeless-root').evaluate(element => {
        const viewport = (element as HTMLElement & { gfx: GfxController }).gfx.viewport;
        return { zoom: viewport.zoom, center: viewport.center };
      });
      const originalViewport = await viewport();
      await page.keyboard.down('Control'); await page.mouse.wheel(0, 200); await page.keyboard.up('Control');
      await expect.poll(async () => (await viewport()).zoom).not.toBe(originalViewport.zoom);
      await page.mouse.wheel(120, 80);
      await expect.poll(async () => (await viewport()).center).not.toEqual(originalViewport.center);
      await page.getByRole('button', { name: 'Fit to screen', exact: true }).click();
      const reachable = await mockupPoint(page, child);
      expect(reachable.x).toBeGreaterThan(0); expect(reachable.x).toBeLessThan(page.viewportSize()!.width);
      expect(reachable.y).toBeGreaterThan(0); expect(reachable.y).toBeLessThan(page.viewportSize()!.height);
      expect(await mockupContent(page, frame.id)).toEqual(content);
    });
  } catch (error) { failure = error; throw error; }
  finally { try { await h.identities.close(); } catch (error) { if (!failure) throw error; } finally { await h.service.close(); } }
});

test('@11-06-reuse screens retain exact independent content through two Templates copies, editing, reload and duplicate', async ({ browser, baseURL }) => {
  const h = await setupMockupBoard(browser, baseURL!); const { page } = h;
  let failure: unknown;
  try {
    await insert(page); const original = (await mockupFrames(page))[0]!;
    const content = await mockupContent(page, original.id);
    await selectMockupFrame(page, original.id);
    const name = 'Synthetic reusable product overview';
    let detail = await saveSelectedTemplate(page, name);
    await detail.getByRole('button', { name: 'Close templates', exact: true }).click();
    await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible();
    for (let i = 0; i < 2; i++) {
      detail = await previewPersonalTemplate(page, name);
      await detail.getByRole('button', { name: 'Insert template', exact: true }).click();
      await expect(detail).toHaveCount(0); await assertLifetimeAcknowledged(page);
    }
    const frames = await mockupFrames(page); expect(frames).toHaveLength(3);
    const ids = frames.flatMap(frame => [frame.id, ...frame.children]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const frame of frames) { expect(frame.marker).toBe(1); expect(await mockupContent(page, frame.id)).toEqual(content); }
    const copy = frames.find(frame => frame.id !== original.id)!;
    await editHeading(page, await mockupHeading(page, copy.id), 'Independent reused screen');
    for (const frame of frames.filter(frame => frame.id !== copy.id)) expect(await mockupContent(page, frame.id)).toEqual(content);
    const edited = (await templateGraph(page)).blocks;
    await expect.poll(async () => (await templateGraph(h.peer)).blocks).toEqual(edited);
    await page.reload(); await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(edited);
    await selectMockupFrame(page, copy.id); await page.keyboard.press('ControlOrMeta+d');
    await expect.poll(async () => (await mockupFrames(page)).length).toBe(4);
    const duplicate = (await mockupFrames(page)).find(frame => !frames.some(old => old.id === frame.id))!;
    expect(await mockupContent(page, duplicate.id)).toEqual(await mockupContent(page, copy.id));
    expect(duplicate.children.every(id => !ids.includes(id))).toBe(true);
  } catch (error) { failure = error; throw error; }
  finally { try { await h.identities.close(); } catch (error) { if (!failure) throw error; } finally { await h.service.close(); } }
});

test('@11-06-reuse selected component survives source deletion and reload with editable text', async ({ browser, baseURL }) => {
  const h = await setupMockupBoard(browser, baseURL!); const { page } = h; let failure: unknown;
  try {
    await insert(page, 'Button', true);
    const selected = await page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.selection.selectedIds);
    const detail = await saveSelectedTemplate(page, 'Synthetic reusable action');
    await detail.getByRole('button', { name: 'Close templates', exact: true }).click();
    await page.locator('editor-host').focus(); await page.keyboard.press('Backspace'); await assertLifetimeAcknowledged(page);
    await expect.poll(() => page.locator('affine-edgeless-root').evaluate((element, ids) => ids.some(id => !!(element as HTMLElement & { gfx: GfxController }).gfx.getElementById(id)), selected)).toBe(false);
    await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible();
    for (let i = 0; i < 2; i++) {
      const saved = await previewPersonalTemplate(page, 'Synthetic reusable action');
      await saved.getByRole('button', { name: 'Insert template', exact: true }).click(); await expect(saved).toHaveCount(0); await assertLifetimeAcknowledged(page);
    }
    const buttons = await page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.gfxElements.filter(model => 'text' in model && String(model.text) === 'Continue').map(model => model.id));
    expect(buttons).toHaveLength(2); expect(buttons.every(id => !selected.includes(id))).toBe(true);
    await editHeading(page, buttons[0]!, 'Independent action');
    expect(await page.locator('affine-edgeless-root').evaluate((element, id) => String(((element as HTMLElement & { gfx: GfxController }).gfx.getElementById(id) as unknown as { text: unknown }).text), buttons[1]!)).toBe('Continue');
    expect(await mockupFrames(page)).toHaveLength(0);
  } catch (error) { failure = error; throw error; }
  finally { try { await h.identities.close(); } catch (error) { if (!failure) throw error; } finally { await h.service.close(); } }
});

async function download(page: Page, scope: 'frame' | 'selection', transparent: boolean, scale: 1 | 2 = 1) {
  await fileAction(page, 'Export board');
  await page.getByRole('radio', { name: 'PNG image' }).check();
  await page.locator(`input[name="export-scope"][value="${scope}"]`).check();
  if (scope === 'selection') await page.getByLabel('Selection padding').fill('16');
  await page.getByRole('radio', { name: `${scale}×`, exact: true }).check();
  await page.getByRole('checkbox', { name: 'Transparent background' }).setChecked(transparent);
  const pending = page.waitForEvent('download');
  await page.getByRole('dialog').getByRole('button', { name: 'Download', exact: true }).click();
  const result = await pending; expect(await result.failure()).toBeNull();
  const parts: Buffer[] = []; for await (const part of (await result.createReadStream())!) parts.push(Buffer.from(part));
  const png = Buffer.concat(parts);
  await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click();
  return page.evaluate(async ({ base64, scope, scale }) => {
    const image = new Image(); image.src = `data:image/png;base64,${base64}`; await image.decode();
    const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
    const ctx = canvas.getContext('2d')!; ctx.drawImage(image, 0, 0);
    const padding = scope === 'selection' ? 16 : 0;
    const pixel = (x: number, y: number) => [...ctx.getImageData((x + padding) * scale, (y + padding) * scale, 1, 1).data];
    const text = ctx.getImageData((280 + padding) * scale, (50 + padding) * scale, 500 * scale, 70 * scale).data;
    return { width: image.width, height: image.height, corner: [...ctx.getImageData(0, 0, 1, 1).data], background: pixel(1250, 770), navigation: pixel(30, 700), text: Array.from(text), dark: Array.from(text).filter((value, index) => index % 4 === 0 && value < 100 && text[index + 3] === 255).length };
  }, { base64: png.toString('base64'), scope, scale });
}

test('@11-06-reuse E7 empty, loading, definite error, partial content and long names retain Templates behavior', async ({ browser, baseURL }, info) => {
  const h = await setupMockupBoard(browser, baseURL!); const { page } = h; let failure: unknown;
  let release = () => {};
  try {
    await insert(page); const frame = (await mockupFrames(page))[0]!;
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
    await page.getByRole('tab', { name: 'My templates', exact: true }).click();
    await mockupRow('E7-empty', 'Personal gallery exposes its empty state for a real mockup capture', async () => {
    await expect(page.getByText('No saved templates yet', { exact: true })).toBeVisible();
    });
    await page.getByRole('button', { name: 'Close templates', exact: true }).click();
    await selectMockupFrame(page, frame.id);
    // Hold the real capture thumbnail encoder, leaving native source models intact.
    await page.evaluate(() => {
      const original = HTMLCanvasElement.prototype.toBlob;
      const state = window as unknown as { releaseCapture: () => void };
      HTMLCanvasElement.prototype.toBlob = function(callback, ...args) {
        if (this.width === 576 && this.height === 360) {
          HTMLCanvasElement.prototype.toBlob = original;
          state.releaseCapture = () => original.call(this, callback, ...args);
        } else original.call(this, callback, ...args);
      };
    });
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button', { name: 'Save as template', exact: true }).click();
    const capture = page.getByRole('dialog', { name: 'Save selection as template', exact: true });
    await expect(capture.getByText('Preparing template content…', { exact: true })).toBeVisible();
    await expect(capture.getByRole('button', { name: 'Save template', exact: true })).toBeDisabled();
    await expect.poll(() => page.evaluate(() => typeof (window as unknown as { releaseCapture?: unknown }).releaseCapture)).toBe('function');
    await page.evaluate(() => (window as unknown as { releaseCapture: () => void }).releaseCapture());
    const overlong = 'Synthetic screen with a deliberately long descriptive title for reusable product concepts and collaborative design reviews';
    await capture.getByLabel('Template name', { exact: true }).fill(overlong);
    await expect(capture.getByText('Enter a template name from 1 to 120 characters.', { exact: true })).toBeVisible();
    await expect(capture.getByRole('button', { name: 'Save template', exact: true })).toBeDisabled();
    const name = overlong.slice(0, 120);
    await capture.getByLabel('Template name', { exact: true }).fill(name);
    await page.route('**/api/templates', route => {
      if (route.request().method() !== 'POST') return route.continue();
      return route.fulfill({ status: 200, json: { status: 'rejected', result: { acknowledged: false, operationId: route.request().postDataJSON().operationId, code: 'TEMPLATE_NOT_APPLIED' } } });
    });
    await capture.getByRole('button', { name: 'Save template', exact: true }).click();
    await mockupRow('E7-error', 'Rejected save retains the exact capture name and creates no saved template', async () => {
    await expect(capture.getByRole('alert')).toHaveText('This template was not saved. Review your capture and save again.');
    await expect(capture.getByLabel('Template name', { exact: true })).toHaveValue(name);
    expect(h.service.database.prepare('SELECT count(*) AS n FROM templates').get()).toEqual({ n: 0 });
    });
    await page.unroute('**/api/templates');
    await capture.getByRole('button', { name: 'Save template', exact: true }).click();
    await expect(capture.getByText('Template saved', { exact: true })).toBeVisible();
    await capture.getByRole('button', { name: 'Open My templates', exact: true }).click();
    const card = page.getByRole('button', { name: `Preview ${name}`, exact: true });
    await expect(card).toBeVisible();
    await info.attach('long-name-gallery', { body: await page.screenshot({ path: info.outputPath('long-name-gallery.png') }), contentType: 'image/png' });
    const row = h.service.database.prepare('SELECT id FROM templates').get() as { id: string };
    const held = new Promise<void>(resolve => { release = resolve; });
    await page.route(`**/api/templates/${row.id}`, async route => { await held; await route.continue(); });
    await card.click();
    await mockupRow('E7-loading', 'Held native template content exposes loading and fences insertion', async () => {
    await expect(page.getByText('Content is being checked before use.', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Insert template', exact: true })).toBeDisabled();
    });
    release(); await expect(page.getByRole('button', { name: 'Insert template', exact: true })).toBeEnabled();
    await page.getByRole('button', { name: 'Close templates', exact: true }).click();
    await page.unroute(`**/api/templates/${row.id}`);
    await page.route(`**/api/templates/${row.id}`, async route => {
      const response = await route.fetch(); const body = await response.json();
      body.envelope.objects = body.envelope.objects.filter((object: { kind: string }) => object.kind === 'affine:frame');
      await route.fulfill({ response, json: body });
    });
    const before = (await templateGraph(page)).blocks;
    const detail = await previewPersonalTemplate(page, name);
    await mockupRow('E7-partial', 'Incomplete required native closure warns and preserves the board without insertion', async () => {
    await expect(detail.getByRole('alert')).toBeVisible();
    await expect(detail.getByRole('button', { name: 'Insert template', exact: true })).toBeDisabled();
    expect((await templateGraph(page)).blocks).toEqual(before);
    });
  } catch (error) { failure = error; throw error; }
  finally { release(); try { await h.identities.close(); } catch (error) { if (!failure) throw error; } finally { await h.service.close(); } }
});

for (const scope of ['frame', 'selection'] as const) test(`@11-06-export ${scope} PNG retains screen background, native text and padded transparency`, async ({ browser, baseURL }) => {
  const h = await setupMockupBoard(browser, baseURL!); const { page } = h; let failure: unknown;
  try {
    await insert(page); const frame = (await mockupFrames(page))[0]!;
    for (const transparent of [true, false]) for (const scale of [1, 2] as const) {
      await selectMockupFrame(page, frame.id); const png = await download(page, scope, transparent, scale);
      const padding = scope === 'selection' ? 32 : 0;
      expect([png.width, png.height]).toEqual([(1280 + padding) * scale, (800 + padding) * scale]);
      expect(png.background, 'designed screen background remains opaque').toEqual([255, 255, 255, 255]);
      expect(png.navigation).toEqual([51, 32, 93, 255]); expect(png.dark).toBeGreaterThan(100);
      if (scope === 'selection') expect(png.corner).toEqual(transparent ? [0, 0, 0, 0] : [255, 255, 255, 255]);
    }
    await selectMockupFrame(page, frame.id); const before = await download(page, scope, true);
    await editHeading(page, await mockupHeading(page, frame.id), 'Fresh exported label');
    await selectMockupFrame(page, frame.id); const after = await download(page, scope, true);
    expect(after.text).not.toEqual(before.text); expect(after.dark).toBeGreaterThan(100);
  } catch (error) { failure = error; throw error; }
  finally { try { await h.identities.close(); } catch (error) { if (!failure) throw error; } finally { await h.service.close(); } }
});

test('@11-06-export blank native screen preserves its designed background without constituent objects', async ({ browser, baseURL }) => {
  const h = await setupMockupBoard(browser, baseURL!); const { page } = h; let failure: unknown;
  try {
    await insert(page, 'Blank Desktop'); const frame = (await mockupFrames(page))[0]!;
    expect(frame.children).toEqual([]);
    for (const scope of ['frame', 'selection'] as const) {
      await selectMockupFrame(page, frame.id); const png = await download(page, scope, true);
      expect(png.background).toEqual([255, 255, 255, 255]); expect(png.navigation).toEqual([255, 255, 255, 255]);
      expect(png.dark).toBe(0);
      expect(png.corner).toEqual(scope === 'selection' ? [0, 0, 0, 0] : [255, 255, 255, 255]);
    }
  } catch (error) { failure = error; throw error; }
  finally { try { await h.identities.close(); } catch (error) { if (!failure) throw error; } finally { await h.service.close(); } }
});
