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
    await enter.focus(); await enter.press('Enter');
    await expect.poll(() => page.evaluate(() => document.fullscreenElement?.classList.contains('djai-app'))).toBe(true);
    await openView();
    await page.getByRole('menuitem', { name: 'Exit full screen', exact: true }).click();
    await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
    await openView(); await enter.click();
    await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
    await page.evaluate(() => document.exitFullscreen());
    await openView(); await expect(enter).toBeVisible();
  } finally { await h.close(); }
});
