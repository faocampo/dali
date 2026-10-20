import { chromium } from '@playwright/test';
import { nativeReviewContextOptions } from './native-review-context.mjs';

// Open an existing synthetic board; its fixture service must remain running.
const url = process.env.DALI_REVIEW_URL;
if (!url) throw new Error('Set DALI_REVIEW_URL to an existing synthetic review board');
const origin = new URL(url).origin;
if (!['127.0.0.1', 'localhost'].includes(new URL(url).hostname)) throw new Error('Use a local synthetic review service');
const browser = await chromium.launch({ headless: false });
const close = async () => { await browser.close(); process.exit(0); };
process.once('SIGINT', close);
process.once('SIGTERM', close);
try {
  for (const role of ['Owner', 'Editor', 'Viewer']) {
    const context = await browser.newContext(nativeReviewContextOptions(origin));
    const page = await context.newPage();
    await page.goto('/auth/start');
    await page.getByRole('link', { name: `Synthetic ${role}`, exact: true }).click();
    await page.waitForURL(value => value.origin === origin && !value.pathname.startsWith('/auth/'));
    await page.goto(url);
    await page.locator('affine-edgeless-root').waitFor();
    console.log(`Native ${role} window ready`);
  }
  await new Promise(resolve => browser.once('disconnected', resolve));
} finally { await browser.close(); }
