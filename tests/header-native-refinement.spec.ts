import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';

test.use({ actionTimeout: 15_000 });

test('header keeps one row across resize and board actions stay reachable', async ({ browser, baseURL }, testInfo) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner;
    await h.open(page);
    for (const width of [1440, 889, 707, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      const header = page.locator('.djai-header');
      await expect.poll(async () => (await header.boundingBox())?.height).toBe(64);
      expect(await header.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      await expect(page.getByRole('button', { name: /Open save details/ })).toBeVisible();
      if (width === 889 || width === 320) await page.screenshot({ path: testInfo.outputPath(`header-${width}.png`) });
      if (width < 1100) {
        expect(await page.evaluate(() => document.elementFromPoint(innerWidth - 24, 80)?.closest('.header-board-actions') === null), 'closed overflow leaves the canvas and invitations clickable').toBe(true);
        const more = page.getByRole('button', { name: 'More board actions', exact: true });
        await more.click();
        await expect(page.getByRole('button', { name: 'Timer', exact: true })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Voting', exact: true })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Share board', exact: true })).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(more).toBeFocused();
        await more.press('ArrowDown');
        await expect(page.getByRole('button', { name: 'Timer', exact: true })).toBeFocused();
        await page.keyboard.press('End');
        await expect(page.getByRole('button', { name: 'Share board', exact: true })).toBeFocused();
        await page.keyboard.press('Escape');
      }
    }
    const more = page.getByRole('button', { name: 'More board actions' });
    await more.click();
    await page.getByRole('button', { name: 'Share board', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Share board', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(more).toBeFocused();
    await more.click();
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Voting controls' }).or(page.getByRole('dialog', { name: 'Voting controls' }))).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(more).toBeFocused();
    await more.click();
    await page.locator('.board-title-label').click();
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 889, height: 900 });
    await page.getByRole('button', { name: 'More board actions' }).click();
    await page.getByRole('button', { name: 'Timer', exact: true }).click();
    const timer = page.getByRole('region', { name: 'Timer controls' });
    await timer.getByRole('spinbutton', { name: 'Minutes', exact: true }).fill('17');
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(timer.getByRole('spinbutton', { name: 'Minutes', exact: true })).toHaveValue('17');
    await page.setViewportSize({ width: 320, height: 900 });
    await expect(timer.getByRole('spinbutton', { name: 'Minutes', exact: true })).toHaveValue('17');
    await timer.getByRole('button', { name: 'Close timer controls' }).click();
    await expect(page.getByRole('button', { name: 'More board actions' })).toBeFocused();
    await page.getByRole('button', { name: 'More board actions' }).click();
    await page.getByRole('button', { name: 'Timer', exact: true }).click();
    await timer.getByRole('button', { name: 'Start timer', exact: true }).click();
    await expect(page.getByRole('button', { name: /^Timer: / })).toBeVisible();
    await timer.getByRole('button', { name: 'Close timer controls' }).click();
    await expect(page.getByRole('button', { name: /^Timer: / })).toBeVisible();
    expect(await page.locator('.djai-header').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.getByRole('button', { name: /^Timer: / }).click();
    await timer.getByRole('button', { name: 'Pause', exact: true }).click();
    await timer.getByRole('button', { name: 'Close timer controls' }).click();
    await expect(page.getByRole('button', { name: /^Timer: / })).toBeVisible();
  } catch (error) { console.error(error); throw error; }
  finally { await h.close(); }
});
