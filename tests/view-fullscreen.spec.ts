import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';

for (const role of ['owner', 'viewer'] as const) test(`View menu toggles fullscreen for ${role} and follows external exit`, async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'viewer']);
  try {
    const page = h.pages[role];
    const openView = async () => {
      if (!await page.getByRole('menu', { name: 'Main Menu', exact: true }).isVisible()) await page.getByRole('button', { name: 'Main Menu', exact: true }).click();
      await page.getByRole('menuitem', { name: 'View', exact: true }).click();
    };
    await openView();
    const enter = page.getByRole('menuitem', { name: 'Full screen', exact: true });
    await expect(enter.locator('svg[aria-hidden="true"]')).toHaveCount(1);
    expect(await enter.locator('path').getAttribute('d')).not.toBe(await page.getByRole('menuitem', { name: 'Fit to screen', exact: true }).locator('path').getAttribute('d'));
    await enter.focus(); await enter.press('Enter');
    await expect.poll(() => page.evaluate(() => document.fullscreenElement?.hasAttribute('data-presentation-root'))).toBe(true);
    await expect(page.locator('.dali-menu-popup')).toHaveCount(0);
    expect(await page.evaluate(() => document.fullscreenElement?.contains(document.querySelector('.djai-header')))).toBe(false);
    const tools = page.locator('.board-tools--fullscreen');
    await expect(tools).toBeVisible();
    await expect(page.getByText('Press Esc to exit full screen', { exact: true })).toBeVisible();
    const bounds = await tools.boundingBox();
    const viewport = await page.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight }));
    expect(bounds!.x).toBeGreaterThan(viewport.width / 2);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(viewport.width);
    expect(bounds!.y).toBeLessThan(32);
    await page.evaluate(() => document.exitFullscreen());
    await openView(); await expect(enter).toBeVisible();
  } finally { await h.close(); }
});
