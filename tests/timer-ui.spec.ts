import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';

test('@08-04 duration presets, custom bounds, narrow layout and fullscreen retain one timer', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner;
    await page.getByRole('button', { name: 'Timer', exact: true }).click();
    await expect(page.getByRole('button', { name: '5 min', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: '1 min', exact: true }).click();
    await expect(page.getByRole('spinbutton', { name: 'Minutes', exact: true })).toHaveValue('1');
    await page.getByRole('spinbutton', { name: 'Hours', exact: true }).fill('24');
    await expect(page.getByRole('button', { name: 'Start timer', exact: true })).toBeDisabled();
    await page.getByRole('spinbutton', { name: 'Hours', exact: true }).fill('0');
    for (const width of [320, 390, 707, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      const bounds = await page.getByRole('region', { name: 'Timer controls', exact: true }).boundingBox();
      expect(bounds!.x).toBeGreaterThanOrEqual(0); expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
    }
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Timer', exact: true })).toBeFocused();
    await page.getByRole('button', { name: 'Timer', exact: true }).click();
    await page.getByRole('button', { name: 'Start timer', exact: true }).click();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Start presenting', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Stop presenting', exact: true })).toBeVisible();
    const trigger = page.getByRole('button', { name: /Timer: 0[01]:/ });
    await expect(trigger).toHaveCount(1); await expect(trigger).toBeVisible();
    expect(await trigger.evaluate(element => document.fullscreenElement?.contains(element))).toBe(true);
    await trigger.click(); await page.getByRole('button', { name: 'Pause', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeEnabled();
    await page.getByRole('button', { name: 'Stop presenting', exact: true }).click();
    await expect(trigger).toHaveCount(1); await expect(trigger).toBeVisible();
  } finally { await h.close(); }
});
