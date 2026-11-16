import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { mockupFrames, mockupPoint, setupMockupBoard, selectMockupFrame } from './mockups-fixtures';
import { assertLifetimeAcknowledged, templateGraph } from './templates-fixtures';

for (const name of ['Blank Desktop', 'Blank Tablet', 'Blank Phone', 'Dashboard', 'Sign-in', 'Product list']) {
  test(`@11-03-screens ${name} inserts from its canonical preview and remains editable`, async ({ browser, baseURL }) => {
    const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
    try {
      const before = await templateGraph(page);
      await page.getByRole('button', { name: 'Mockups', exact: true }).click();
      const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
      await gallery.getByRole('button', { name: `Preview ${name}`, exact: true }).click();
      await expect(gallery.getByRole('img', { name: `${name} preview`, exact: true })).toBeVisible();
      expect(await templateGraph(page)).toEqual(before);
      const response = page.waitForResponse(response => response.url().endsWith('/api/templates/insertions') && response.request().method() === 'POST');
      await gallery.getByRole('button', { name: 'Insert screen', exact: true }).click();
      expect((await response).status()).toBe(201);
      await expect(gallery).toHaveCount(0);
      await assertLifetimeAcknowledged(page);
      const screen = (await mockupFrames(page))[0]!;
      expect(screen.title).toBe(name); expect(screen.marker).toBe(1);
      await selectMockupFrame(page, screen.id);
      await page.getByRole('button', { name: 'Rename', exact: true }).click();
      await expect(page.locator('edgeless-frame-title-editor [contenteditable="true"]')).toBeFocused();
      await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.insertText(`Edited ${name}`); await page.keyboard.press('Enter');
      await expect.poll(async () => (await mockupFrames(page))[0]!.title).toBe(`Edited ${name}`);
      if (!name.startsWith('Blank')) {
        await page.getByRole('button', { name: 'Select', exact: true }).click(); await page.keyboard.press('Escape');
        const heading = await page.locator('affine-edgeless-root').evaluate(element => {
          const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
          return gfx.gfxElements.find(model => 'text' in model && ['Project overview', 'Welcome back', 'Product collection'].includes(String(model.text)))!.id;
        });
        const point = await mockupPoint(page, heading);
        await page.mouse.dblclick(point.x, point.y);
        await expect(page.locator('edgeless-shape-text-editor [contenteditable="true"]')).toBeFocused();
        await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.insertText('Edited starter heading'); await page.keyboard.press('Escape');
        await expect.poll(async () => JSON.stringify((await templateGraph(page)).blocks)).toContain('Edited starter heading');
      }
      await assertLifetimeAcknowledged(page);
      const edited = await templateGraph(page);
      await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(edited.blocks);
      await page.reload();
      await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(edited.blocks);
    } finally { await identities.close(); await service.close(); }
  });
}

for (const [name, text] of [['Screen shell', 'Screen title'], ['Navigation', 'Studio'], ['Panel', 'Panel title'], ['Button', 'Continue'], ['Text input', 'Enter text'], ['Label', 'Text label'], ['Image placeholder', 'Image placeholder']]) {
  test(`@11-03-components ${name} inserts on Canvas and supports native text editing`, async ({ browser, baseURL }) => {
    const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
    try {
      await page.getByRole('button', { name: 'Mockups', exact: true }).click();
      const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
      await gallery.getByRole('tab', { name: 'Components', exact: true }).click();
      await gallery.getByRole('button', { name: `Preview ${name}`, exact: true }).click();
      await expect(gallery.getByText('Destination: Canvas', { exact: true })).toBeVisible();
      await expect(gallery.getByRole('img', { name: `${name} preview`, exact: true })).toBeVisible();
      const response = page.waitForResponse(response => response.url().endsWith('/api/templates/insertions') && response.request().method() === 'POST');
      await gallery.getByRole('button', { name: 'Add component', exact: true }).click();
      expect((await response).status()).toBe(201);
      await expect(gallery).toHaveCount(0);
      await assertLifetimeAcknowledged(page);
      expect(await mockupFrames(page)).toEqual([]);
      await page.getByRole('button', { name: 'Select', exact: true }).click(); await page.keyboard.press('Escape');
      const target = await page.locator('affine-edgeless-root').evaluate((element, text) => {
        const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
        return gfx.gfxElements.find(model => 'text' in model && String(model.text).startsWith(text!))!.id;
      }, text);
      const point = await mockupPoint(page, target);
      await page.mouse.dblclick(point.x, point.y);
      await expect(page.locator('edgeless-shape-text-editor [contenteditable="true"]')).toBeFocused();
      await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.insertText(`Edited ${name}`); await page.keyboard.press('Escape');
      await expect.poll(async () => JSON.stringify((await templateGraph(page)).blocks)).toContain(`Edited ${name}`);
      await assertLifetimeAcknowledged(page);
      await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual((await templateGraph(page)).blocks);
    } finally { await identities.close(); await service.close(); }
  });
}

test('@11-03-components preserves a selected screen destination until Canvas is chosen explicitly', async ({ browser, baseURL }) => {
  const { service, identities, page } = await setupMockupBoard(browser, baseURL!);
  try {
    const button = page.getByRole('button', { name: 'Mockups', exact: true });
    await button.click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await expect(gallery.getByRole('button', { name: 'Insert screen', exact: true })).toBeEnabled();
    await gallery.getByRole('button', { name: 'Insert screen', exact: true }).click();
    await expect(gallery).toHaveCount(0); await assertLifetimeAcknowledged(page);
    const frame = (await mockupFrames(page))[0]!;
    await selectMockupFrame(page, frame.id);
    await button.click(); await gallery.getByRole('tab', { name: 'Components', exact: true }).click();
    await gallery.getByRole('button', { name: 'Preview Button', exact: true }).click();
    await expect(gallery.getByText('Destination: Dashboard', { exact: true })).toBeVisible();
    await expect(gallery.getByRole('button', { name: 'Add component', exact: true })).toBeDisabled();
    await gallery.getByRole('button', { name: 'Use Canvas', exact: true }).click();
    await expect(gallery.getByText('Destination: Canvas', { exact: true })).toBeVisible();
    await gallery.getByRole('button', { name: 'Add component', exact: true }).click();
    await expect(gallery).toHaveCount(0); await assertLifetimeAcknowledged(page);
    expect((await mockupFrames(page))[0]!.children).toEqual(frame.children);
  } finally { await identities.close(); await service.close(); }
});
