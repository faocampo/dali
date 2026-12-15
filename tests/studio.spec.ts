import { expect, test } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import { fileAction } from './app-menu';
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
    await expect(page.locator('.board-library__header')).toHaveCSS('height', '64px');
  } finally {
    await users.close();
    await service.close();
  }
});
