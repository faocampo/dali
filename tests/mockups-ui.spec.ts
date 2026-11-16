import { test, expect } from './fixtures';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { setupMockupBoard } from './mockups-fixtures';
import { templateGraph } from './templates-fixtures';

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
    await gallery.getByRole('tab', { name: 'Screens', exact: true }).focus(); await page.keyboard.press('ArrowRight');
    await expect(gallery.getByRole('tab', { name: 'Components', exact: true })).toBeFocused();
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
