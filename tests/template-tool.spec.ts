import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';

for (const width of [390, 768, 1456]) test(`Unified template tool stays reachable at ${width}px`, async ({ browser, baseURL }, info) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner;
    await page.setViewportSize({ width, height: 900 });
    const trigger = page.getByRole('button', { name: 'Templates', exact: true });
    await expect(trigger).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Save as template', exact: true })).toHaveCount(0);
    await trigger.focus();
    await page.keyboard.press('Enter');
    const menu = page.getByRole('dialog', { name: 'Template tools', exact: true });
    await expect(menu).toBeVisible();
    await expect(page.getByRole('button', { name: 'Save as template', exact: true })).toBeFocused();
    const bounds = await menu.boundingBox();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
    expect(bounds!.y).toBeGreaterThanOrEqual(0);
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(900);
    await info.attach('unified-template-tool', { body: await page.screenshot({ path: `/tmp/dali-template-tool-${width}.png` }), contentType: 'image/png' });
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Browse templates', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
    await expect(trigger).toBeFocused();
  } finally { await h.close(); }
});
