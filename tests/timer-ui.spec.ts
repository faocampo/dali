import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';

test('@08-04 custom minutes, bounds, narrow layout and fullscreen retain one timer', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor', 'viewer']);
  try {
    const page = h.pages.owner;
    await page.getByRole('button', { name: 'Timer', exact: true }).click();
    await expect(page.getByRole('spinbutton', { name: 'Minutes', exact: true })).toHaveValue('5');
    await expect(page.getByRole('spinbutton')).toHaveCount(1);
    await page.getByRole('spinbutton', { name: 'Minutes', exact: true }).fill('1441');
    await expect(page.getByRole('button', { name: 'Start timer', exact: true })).toBeDisabled();
    await page.getByRole('spinbutton', { name: 'Minutes', exact: true }).fill('1');
    for (const width of [320, 390, 707, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.keyboard.press('Escape');
      const triggerBounds = await page.getByRole('button', { name: 'Timer', exact: true }).boundingBox();
      expect(triggerBounds!.x).toBeGreaterThanOrEqual(0);
      expect(triggerBounds!.x + triggerBounds!.width).toBeLessThanOrEqual(width);
      await page.getByRole('button', { name: 'Timer', exact: true }).click();
      await expect.poll(async () => {
        const bounds = await page.getByRole('region', { name: 'Timer controls', exact: true }).boundingBox();
        return Boolean(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width);
      }).toBe(true);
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

test('@08-05 completion is confirmed once, sound is personal and late joins do not replay it', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'viewer']);
  try {
    const page = h.pages.owner;
    await page.evaluate(() => {
      const global = window as unknown as { AudioContext: unknown; timerBeeps: number }; global.timerBeeps = 0;
      global.AudioContext = class {
        state = 'running'; currentTime = 0; destination = {};
        async resume() {} async close() { this.state = 'closed'; }
        createOscillator() { return { frequency: { value: 0 }, connect() {}, start() { global.timerBeeps++; }, stop() {}, disconnect() {} }; }
        createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, disconnect() {} }; }
      };
    });
    await page.getByRole('button', { name: 'Timer', exact: true }).click();
    const sound = page.getByRole('checkbox', { name: 'Completion sound', exact: true });
    await expect(sound).not.toBeChecked(); await sound.check();
    await page.getByRole('spinbutton', { name: 'Minutes', exact: true }).fill('0.05');
    await page.getByRole('button', { name: 'Start timer', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Timer finished', exact: true })).toBeVisible();
    await expect.poll(() => page.evaluate(() => (window as unknown as { timerBeeps: number }).timerBeeps)).toBe(1);
    await expect(h.pages.viewer.getByRole('region', { name: 'Timer finished', exact: true })).toBeVisible();
    await h.pages.viewer.getByRole('button', { name: 'Dismiss timer completion', exact: true }).click();
    await h.pages.viewer.getByRole('button', { name: 'Timer', exact: true }).click();
    await expect(h.pages.viewer.getByRole('checkbox', { name: 'Completion sound', exact: true })).not.toBeChecked();
    await expect(h.pages.viewer.getByRole('button', { name: 'Restart previous timer', exact: true })).toHaveCount(0);
    await h.pages.viewer.reload();
    await expect(h.pages.viewer.getByRole('button', { name: 'Timer', exact: true })).toBeVisible();
    await expect(h.pages.viewer.getByRole('region', { name: 'Timer finished', exact: true })).toHaveCount(0);
    await expect(h.pages.viewer.locator('.shared-timer--completed')).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { timerBeeps: number }).timerBeeps)).toBe(1);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.getByRole('button', { name: 'Got it', exact: true }).click();
    await page.getByRole('button', { name: 'Timer', exact: true }).click();
    await page.getByRole('button', { name: 'Restart previous timer', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Timer finished', exact: true })).toBeVisible();
    await expect.poll(() => page.evaluate(() => (window as unknown as { timerBeeps: number }).timerBeeps)).toBe(2);
    expect(await page.locator('.shared-timer__trigger').evaluate(element => getComputedStyle(element).animationName)).toBe('none');
    expect(await page.getByRole('region', { name: 'Timer finished' }).evaluate(element => getComputedStyle(element).animationName)).toBe('none');
  } finally { await h.close(); }
});

test('@08-05 refused completion sound remains off with an actionable explanation', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner;
    await page.evaluate(() => { window.AudioContext = class { constructor() { throw new Error('Synthetic audio refusal'); } } as unknown as typeof AudioContext; });
    await page.getByRole('button', { name: 'Timer', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Completion sound', exact: true }).click();
    await expect(page.getByRole('checkbox', { name: 'Completion sound', exact: true })).not.toBeChecked();
    await expect(page.getByText('Sound is unavailable. Allow audio in your browser, then try again.', { exact: true })).toBeVisible();
  } finally { await h.close(); }
});
