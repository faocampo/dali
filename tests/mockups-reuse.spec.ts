import type { Page } from '@playwright/test';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { fileAction } from './app-menu';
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
  await page.getByRole('button', { name: 'Select', exact: true }).click(); await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Fit to screen', exact: true }).click();
  const point = await mockupPoint(page, id);
  await page.mouse.dblclick(point.x, point.y);
  await expect(page.locator('edgeless-shape-text-editor [contenteditable="true"]')).toBeFocused();
  await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.insertText(value); await page.keyboard.press('Escape');
  await assertLifetimeAcknowledged(page);
}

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
