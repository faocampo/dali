import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { nativeReviewContextOptions } from '../scripts/native-review-context.mjs';

// Run against an existing synthetic review board. Owns only its test windows.
const url = process.env.DALI_REVIEW_URL;
if (!url) throw new Error('Set DALI_REVIEW_URL to a synthetic review board');
const origin = new URL(url).origin;
const browser = await chromium.launch({ headless: false });
try {
  for (const native of [false, true]) {
    const context = await browser.newContext(native ? nativeReviewContextOptions(origin) : { baseURL: origin });
    try {
      const page = await context.newPage();
      await page.goto('/auth/start');
      await page.getByRole('link', { name: 'Synthetic Owner', exact: true }).click();
      await page.waitForURL(value => value.origin === origin && !value.pathname.startsWith('/auth/'));
      await page.goto(url);
      await page.locator('affine-edgeless-root').waitFor();
      const cdp = await context.newCDPSession(page);
      const { windowId } = await cdp.send('Browser.getWindowForTarget');
      const sizes = [];
      for (const [width, height] of [[800, 600], [1200, 900], [800, 600]]) {
        await cdp.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'normal', width, height } });
        await page.waitForFunction(({ width, height }) => outerWidth === width && outerHeight === height, { width, height });
        await page.waitForFunction(() => {
          const root = document.querySelector('affine-edgeless-root');
          const shell = document.querySelector('.affine-edgeless-viewport');
          if (!root?.gfx || !shell) return false;
          const rect = shell.getBoundingClientRect(), viewport = root.gfx.viewport;
          return Math.abs(rect.width - viewport.width) < 1 && Math.abs(rect.height - viewport.height) < 1;
        });
        sizes.push(await page.locator('affine-edgeless-root').evaluate(element => {
          const rect = document.querySelector('.affine-edgeless-viewport').getBoundingClientRect();
          return { window: [outerWidth, outerHeight], page: [innerWidth, innerHeight], canvas: [rect.width, rect.height], renderer: [element.gfx.viewport.width, element.gfx.viewport.height] };
        }));
      }
      if (native) {
        assert(sizes[1].canvas[0] > sizes[0].canvas[0] + 300);
        assert(sizes[1].canvas[1] > sizes[0].canvas[1] + 200);
        assert.deepEqual(sizes[2].canvas, sizes[0].canvas);
      } else {
        assert.deepEqual(sizes[1].canvas, sizes[0].canvas, 'reproduce fixed review viewport');
      }
      console.log(JSON.stringify({ native, sizes }));
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
