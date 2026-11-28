import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { mockupFrames, doubleClickMockup, setupMockupBoard, selectMockupFrame } from './mockups-fixtures';
import { assertLifetimeAcknowledged, templateGraph } from './templates-fixtures';
import { setupFollowBoard } from './follow-me-fixtures';

for (const name of ['Blank Desktop', 'Blank Tablet', 'Blank Phone', 'Dashboard', 'Sign-in', 'Product list',
  'Browser window', 'Mobile phone', 'Tablet frame', 'Workshop registration', 'Notification settings', 'Field checklist']) {
  test(`@11-03-screens ${name} inserts from its canonical preview and remains editable`, async ({ browser, baseURL }) => {
    const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
    try {
      const before = await templateGraph(page);
      await page.getByRole('button', { name: 'Mockups', exact: true }).click();
      const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
      await gallery.getByRole('button', { name: `Preview ${name}`, exact: true }).click();
      await expect(gallery.getByRole('img', { name: `${name} preview`, exact: true })).toBeVisible();
      expect(await gallery.getByRole('img', { name: `${name} preview`, exact: true }).evaluate((element: HTMLImageElement) => {
        const canvas = document.createElement('canvas'); canvas.width = element.naturalWidth; canvas.height = element.naturalHeight;
        const context = canvas.getContext('2d')!; context.drawImage(element, 0, 0);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        for (let index = 3; index < pixels.length; index += 4) if (pixels[index] !== 255) return false;
        return true;
      }), 'the canonical screen background fills the complete rendered preview').toBe(true);
      expect(await templateGraph(page)).toEqual(before);
      const response = page.waitForResponse(response => response.url().endsWith('/api/templates/insertions') && response.request().method() === 'POST');
      await gallery.getByRole('button', { name: 'Insert screen', exact: true }).click();
      expect((await response).status()).toBe(201);
      await expect(gallery).toHaveCount(0);
      await expect(page.locator('.canvas-feedback[role="status"]')).toHaveCount(0);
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
          const headings = ['Project overview', 'Welcome back', 'Product collection', 'Reserve your seat', 'Notifications', 'Morning survey'];
          const target = (values: string[]) => gfx.gfxElements.find(model => 'text' in model && values.includes(String(model.text)));
          return (target(headings) ?? target(['Workspace', '9:41']))!.id;
        });
        await doubleClickMockup(page, heading);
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

for (const [name, text] of [['Screen shell', 'Screen title'], ['Navigation', 'Studio'], ['Panel', 'Panel title'], ['Button', 'Continue'], ['Text input', 'Enter text'], ['Label', 'Text label'], ['Image placeholder', 'Image placeholder'], ['Toggle switch', 'Push notifications'], ['Date picker', 'Friday, June 12']]) {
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
      await expect(page.locator('.canvas-feedback[role="status"]')).toHaveCount(0);
      await assertLifetimeAcknowledged(page);
      expect(await mockupFrames(page)).toEqual([]);
      await page.getByRole('button', { name: 'Select', exact: true }).click(); await page.keyboard.press('Escape');
      const target = await page.locator('affine-edgeless-root').evaluate((element, text) => {
        const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
        return gfx.gfxElements.find(model => 'text' in model && String(model.text).startsWith(text!))!.id;
      }, text);
      await doubleClickMockup(page, target);
      await expect(page.locator('edgeless-shape-text-editor [contenteditable="true"]')).toBeFocused();
      await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.insertText(`Edited ${name}`); await page.keyboard.press('Escape');
      await expect.poll(async () => JSON.stringify((await templateGraph(page)).blocks)).toContain(`Edited ${name}`);
      await assertLifetimeAcknowledged(page);
      await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual((await templateGraph(page)).blocks);
    } finally { await identities.close(); await service.close(); }
  });
}

test('a 320px toggle fits inside a selected mobile phone bezel on the first insertion', async ({ browser, baseURL }) => {
  const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
  try {
    const tool = page.getByRole('button', { name: 'Mockups', exact: true });
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await tool.click();
    await gallery.getByRole('button', { name: 'Preview Mobile phone', exact: true }).click();
    await gallery.getByRole('button', { name: 'Insert screen', exact: true }).click();
    await expect(gallery).toHaveCount(0); await assertLifetimeAcknowledged(page);
    const phone = (await mockupFrames(page))[0]!;
    await selectMockupFrame(page, phone.id);
    await tool.click(); await gallery.getByRole('tab', { name: 'Components', exact: true }).click();
    await gallery.getByRole('button', { name: 'Preview Toggle switch', exact: true }).click();
    await expect(gallery.getByText('Destination: Mobile phone', { exact: true })).toBeVisible();
    await gallery.getByRole('button', { name: 'Add component', exact: true }).click();
    await expect(gallery).toHaveCount(0); await assertLifetimeAcknowledged(page);
    await expect.poll(async () => (await mockupFrames(page))[0]!.children.length).toBe(phone.children.length + 1);
    const children = (await mockupFrames(page))[0]!.children;
    await expect.poll(async () => (await mockupFrames(peer))[0]?.children).toEqual(children);
  } finally { await identities.close(); await service.close(); }
});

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
    await expect(gallery.getByRole('button', { name: 'Add component', exact: true })).toBeEnabled();
    await gallery.getByRole('button', { name: 'Use Canvas', exact: true }).click();
    await expect(gallery.getByText('Destination: Canvas', { exact: true })).toBeVisible();
    await gallery.getByRole('button', { name: 'Add component', exact: true }).click();
    await expect(gallery).toHaveCount(0); await assertLifetimeAcknowledged(page);
    expect((await mockupFrames(page))[0]!.children).toEqual(frame.children);
  } finally { await identities.close(); await service.close(); }
});

test('@11-03-gallery preserves search across selection and category changes with zero one and many results', async ({ browser, baseURL }, info) => {
  const { service, identities, page } = await setupMockupBoard(browser, baseURL!);
  try {
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    const search = gallery.getByRole('searchbox', { name: 'Search mockups' });
    await expect(search).toBeVisible({ timeout: 3000 });
    await expect(gallery.getByRole('button', { name: /^Preview / })).toHaveCount(12);
    await search.fill('nothing matches');
    await expect(gallery.getByText('No matching mockups. Try another search.', { exact: true })).toBeVisible();
    await expect(gallery.getByRole('button', { name: /^Preview / })).toHaveCount(0);
    await search.fill('login');
    await expect(gallery.getByRole('button', { name: /^Preview / })).toHaveCount(1);
    await gallery.getByRole('button', { name: 'Preview Sign-in', exact: true }).click();
    await expect(search).toHaveValue('login');
    await expect(gallery.getByRole('img', { name: 'Sign-in preview', exact: true })).toBeVisible();
    await gallery.getByRole('tab', { name: 'Components', exact: true }).click();
    await expect(search).toHaveValue('login'); await expect(gallery.getByRole('button', { name: /^Preview / })).toHaveCount(0);
    await search.fill('');
    await expect(gallery.getByRole('button', { name: /^Preview / })).toHaveCount(25);
    await gallery.getByRole('button', { name: 'Preview Button', exact: true }).click();
    await expect(gallery.getByRole('img', { name: 'Button preview', exact: true })).toBeVisible();
    await expect(gallery.locator('.mockups-card-preview img')).toHaveCount(25);
    await page.screenshot({ path: info.outputPath('components-desktop.png') });
    await gallery.getByRole('tab', { name: 'Screens', exact: true }).click();
    await search.fill('blank'); await expect(gallery.getByRole('button', { name: /^Preview / })).toHaveCount(3);
    await search.fill('');
    for (const name of ['Dashboard', 'Sign-in', 'Product list', 'Workshop registration', 'Notification settings', 'Field checklist']) {
      await gallery.getByRole('button', { name: `Preview ${name}`, exact: true }).click();
      await expect(gallery.getByRole('img', { name: `${name} preview`, exact: true })).toBeVisible();
      await gallery.locator('.mockups-detail').scrollIntoViewIfNeeded();
      await page.screenshot({ path: info.outputPath(`${name.toLowerCase().replaceAll(' ', '-')}-desktop.png`) });
    }
    for (const width of [768, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await expect(gallery.getByRole('button', { name: 'Close mockups' })).toBeVisible();
      expect(await gallery.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
      const box = await gallery.boundingBox(); expect(box!.x).toBeGreaterThanOrEqual(0); expect(box!.x + box!.width).toBeLessThanOrEqual(width);
      await page.screenshot({ path: info.outputPath(`gallery-${width}.png`) });
    }
  } finally { await identities.close(); await service.close(); }
});

test('@11-03-gallery yields with timer comments voting and Templates while preserving their drafts', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner, open = () => page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const close = () => page.getByRole('button', { name: 'Close mockups', exact: true }).click();
    await page.evaluate(() => window.addEventListener('dali:board-tool-open', event => {
      const detail = (event as CustomEvent).detail;
      if (detail.tool === 'mockups') (window as Window & { mockupToolScope?: unknown }).mockupToolScope = detail;
    }));
    await page.locator('affine-edgeless-root').evaluate((element, ids) => (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: [ids[0]!], editing: false }), h.shapeIds);
    await page.getByRole('button', { name: 'Timer', exact: true }).click();
    await page.getByRole('spinbutton', { name: 'Minutes', exact: true }).fill('12');
    await open(); await expect(page.getByRole('region', { name: 'Timer controls' })).toHaveCount(0);
    await close(); await page.getByRole('button', { name: 'Timer', exact: true }).click();
    await expect(page.getByRole('spinbutton', { name: 'Minutes', exact: true })).toHaveValue('12'); await page.keyboard.press('Escape');
    await page.locator('editor-toolbar').getByRole('button', { name: /^(Add comment|Open comments)$/ }).click();
    const composer = page.getByRole('textbox', { name: 'Write a comment', exact: true });
    await composer.fill('Synthetic mockup discussion');
    await expect(page.locator('.comment-draft-state[aria-label="Saved on this device"]')).toBeVisible();
    await open(); await expect(page.getByRole('dialog', { name: 'Comments', exact: true })).toHaveCount(0);
    await close(); await page.locator('editor-toolbar').getByRole('button', { name: /^(Add comment|Open comments)$/ }).click();
    await expect(composer).toHaveValue('Synthetic mockup discussion');
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Invite Synthetic Owner' }).check();
    await page.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' }).fill('7');
    await open(); await expect(page.getByRole('region', { name: 'Voting controls' })).toHaveCount(0);
    await close(); await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' })).toHaveValue('7'); await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
    await page.getByRole('button', { name: 'Close templates', exact: true }).click();
    await open(); await expect(page.getByRole('dialog', { name: 'Templates', exact: true })).toHaveCount(0);
    const observed = await page.evaluate(() => (window as Window & { mockupToolScope?: { boardId: string; generation: number } }).mockupToolScope!);
    expect(observed).toBeDefined();
    await expect(page.getByRole('dialog', { name: 'Mockups', exact: true })).toBeVisible();
    await page.evaluate(scope => window.dispatchEvent(new CustomEvent('dali:board-tool-open', { detail: { ...scope, generation: scope.generation - 1, tool: 'timer' } })), observed);
    await expect(page.getByRole('dialog', { name: 'Mockups', exact: true })).toBeVisible();
    await page.evaluate(scope => window.dispatchEvent(new CustomEvent('dali:board-tool-open', { detail: { ...scope, tool: 'templates' } })), observed);
    await expect(page.getByRole('dialog', { name: 'Mockups', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
    await page.evaluate(scope => window.dispatchEvent(new CustomEvent('dali:board-tool-open', { detail: { ...scope, tool: 'mockups' } })), observed);
    await expect(page.getByRole('dialog', { name: 'Templates', exact: true })).toHaveCount(0);
  } finally { await h.close(); }
});
