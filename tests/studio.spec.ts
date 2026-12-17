import { expect, test } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import { fileAction } from './app-menu';
import { setupFollowBoard } from './follow-me-fixtures';
import type { GfxController } from '@blocksuite/affine/std/gfx';

test('studio library, template creation and canvas share one theme and keep compact controls reachable', async ({ browser, baseURL }, info) => {
  const service = await acceptanceService(baseURL!);
  const users = await createIdentityContexts(browser, service.origin);
  try {
    const page = users.contexts.owner.pages()[0]!;
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const resize = async (width: number, height: number) => {
      await page.setViewportSize({ width, height });
      await page.evaluate(async () => { await document.fonts.ready; });
    };
    const snapshot = async (name: string) => {
      await page.mouse.move(0, 0);
      await page.screenshot({ path: info.outputPath(name + '.png'), animations: 'disabled' });
    };
    await page.goto('/?library=1');
    await expect(page.locator('html')).toHaveAttribute('data-astryx-theme', 'dali-studio');
    await expect(page.getByRole('heading', { name: 'Your boards' })).toHaveCSS('font-family', /Poppins/);
    await resize(390, 844);
    await expect(button('Create from template')).toHaveAccessibleName('Create from template');
    await button('Create from template').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Templates', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(button('Create from template')).toBeFocused();

    await resize(1366, 900);
    for (const [template, title] of [
      ['Roadmap', 'Summer launch'],
      ['Double Diamond', 'Workshop agenda'],
      ['Opportunity solution tree', 'Pickup experience'],
    ] as const) {
      await button('Create from template').click();
      await button('Preview ' + template).click();
      const dialog = page.getByRole('dialog', { name: template + ' template', exact: true });
      await dialog.getByLabel('Board name', { exact: true }).fill(title);
      const thumbnail = page.waitForResponse(response =>
        response.url().endsWith('/thumbnail') && response.request().method() === 'PUT');
      await button('Create board').click();
      await expect(page.getByRole('heading', {name: 'Canvas: ' + title})).toBeFocused();
      expect((await thumbnail).ok()).toBe(true);
      await expect(button('Share board')).toBeVisible();
      if (template === 'Opportunity solution tree') {
        await snapshot('editor');
        await resize(1280, 800);
        const tools = page.getByRole('toolbar', { name: 'Drawing and board tools' });
        await expect.poll(() => tools.evaluate(element => element.scrollHeight - element.clientHeight)).toBeLessThanOrEqual(1);
        await resize(390, 844);
        await expect(page.locator('.djai-header')).toHaveCSS('height', '64px');
        await button('Fit to screen').click();
        const leftmost = await page.locator('affine-edgeless-root').evaluate(element => {
          const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
          const x = Math.min(...gfx.gfxElements.map(model => model.elementBound.x));
          return element.getBoundingClientRect().left + gfx.viewport.toViewCoord(x, 0)[0];
        });
        const rail = (await tools.boundingBox())!;
        expect(leftmost).toBeGreaterThan(rail.x + rail.width);
        await snapshot('narrow-editor');
        await resize(1366, 900);
      }
      await fileAction(page, 'All boards');
      await expect(button('Create from template')).toBeVisible();
    }
    await expect(page.locator('.board-card__preview img')).toHaveCount(3);
    await page.locator('.board-card__preview img').evaluateAll(images =>
      Promise.all(images.map(image => (image as HTMLImageElement).decode())));
    await snapshot('library');
    await resize(390, 844);
    await snapshot('narrow-library');
    const fresh = await page.context().newPage();
    await fresh.setViewportSize({ width: 390, height: 844 });
    await fresh.goto('/?library=1');
    await fresh.getByRole('link', { name: 'Open Pickup experience' }).click();
    const rail = fresh.getByRole('toolbar', { name: 'Drawing and board tools' });
    await expect(rail).toBeVisible();
    await expect.poll(() => fresh.locator('affine-edgeless-root').evaluate(element => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const x = Math.min(...gfx.gfxElements.map(model => model.elementBound.x));
      return gfx.gfxElements.length && element.getBoundingClientRect().left + gfx.viewport.toViewCoord(x, 0)[0];
    })).toBeGreaterThan(await rail.evaluate(el => el.getBoundingClientRect().right));
    await fresh.screenshot({ path: info.outputPath('first-open.png') });
    await fresh.locator('.djai-save').click();
    const details = fresh.getByRole('dialog', { name: 'Save details' });
    await expect(details.getByText('Comments in the recovery copy')).toBeVisible();
    await expect(details.locator('details')).not.toHaveAttribute('open', '');
    await fresh.screenshot({ path: info.outputPath('save.png') });
    await fresh.keyboard.press('Escape');
    await fresh.getByRole('button', { name: 'More board actions' }).click();
    await fresh.getByRole('button', { name: 'Share board' }).click();
    const sharing = fresh.getByRole('dialog', {name: 'Share board'});
    await expect(sharing).toHaveAccessibleDescription('Pickup experience');
    await expect(sharing.getByText('Pickup experience')).toBeVisible();
    await fresh.screenshot({ path: info.outputPath('sharing.png') });
    await fresh.close();
    await expect(page.locator('.board-library__header')).toHaveCSS('height', '64px');
  } finally {
    await users.close();
    await service.close();
  }
});

test('studio editor keeps compact actions and the last tool accessible at 320px', async ({ browser, baseURL }, info) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = board.pages.owner;
    await page.setViewportSize({ width: 320, height: 568 });
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const overflow = button('More board actions');
    const viewport = page.getByRole('toolbar', { name: 'Viewport and history' });
    await expect(page.locator('.djai-header')).toHaveCSS('height', '64px');
    await expect(overflow).toBeInViewport({ ratio: 1 });
    await expect(viewport).toBeInViewport({ ratio: 1 });
    await overflow.press('ArrowDown');
    const actions = page.getByRole('dialog', { name: 'Board actions' });
    await expect(actions).toBeInViewport({ ratio: 1 });
    await expect(button('Timer')).toBeFocused();
    await page.keyboard.press('End');
    await expect(button('Share board')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(overflow).toBeFocused();

    // The rail scrolls on short screens. Keyboard focus should reveal its
    // final button above the floating zoom strip without moving the page.
    const layers = button('Layers');
    await expect(button('More tools')).toBeInViewport();
    await page.screenshot({ path: info.outputPath('more.png') });
    await button('More tools').click();
    await expect(layers).toBeInViewport({ ratio: 1 });
    await button('Add mind map').press('ArrowDown');
    await expect(layers).toBeFocused();
    await expect(layers).toBeInViewport({ ratio: 1 });
    const bounds = (await layers.boundingBox())!;
    expect(bounds.y + bounds.height).toBeLessThanOrEqual((await viewport.boundingBox())!.y);
    await page.screenshot({ path: info.outputPath('compact-editor.png'), animations: 'disabled' });
    await page.keyboard.press('Enter');
    await expect(button('Close layers')).toBeInViewport({ ratio: 1 });
  } finally {
    await board.close();
  }
});
