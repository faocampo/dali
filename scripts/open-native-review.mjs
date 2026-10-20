import { chromium, expect } from '@playwright/test';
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
  const pages = [];
  for (const role of ['Owner', 'Editor', 'Viewer']) {
    const context = await browser.newContext(nativeReviewContextOptions(origin));
    const page = await context.newPage();
    await page.goto('/auth/start');
    await page.getByRole('link', { name: `Synthetic ${role}`, exact: true }).click();
    await page.waitForURL(value => value.origin === origin && !value.pathname.startsWith('/auth/'));
    const session = await (await context.request.get('/api/session')).json();
    const boardId = new URL(url).searchParams.get('board');
    const descriptorResponse = await context.request.get(`/api/boards/${boardId}`, { headers: { 'X-Dali-Account': session.accountId } });
    if (!descriptorResponse.ok()) throw new Error(`Cannot read synthetic review board: ${descriptorResponse.status()}`);
    const descriptor = await descriptorResponse.json();
    if (!descriptor.liveEnabled) throw new Error('Review board has live collaboration disabled. Enable it in the synthetic fixture before opening review windows.');
    await page.goto(url);
    await page.locator('affine-edgeless-root').waitFor();
    pages.push({ role, page });
  }
  for (const { role, page } of pages) {
    const people = page.getByRole('button', { name: 'People on this board: 3', exact: true });
    await expect(people).toBeVisible({ timeout: 20000 });
    await people.click();
    for (const other of pages.filter(value => value.role !== role))
      await expect(page.getByRole('button', { name: `Follow Synthetic ${other.role}`, exact: true }).filter({ visible: true }).last()).toBeEnabled();
    await page.keyboard.press('Escape');
    console.log(`Native ${role} window ready: three participants and both follow actions available`);
  }
  if (process.argv.includes('--verify-follow')) {
    for (let index = 0; index < pages.length; index++) {
      const follower = pages[index], target = pages[(index + 1) % pages.length];
      await follower.page.getByRole('button', { name: 'People on this board: 3', exact: true }).click();
      await follower.page.getByRole('button', { name: `Follow Synthetic ${target.role}`, exact: true }).filter({ visible: true }).last().click();
      await expect(follower.page.getByRole('button', { name: 'Stop following', exact: true })).toBeVisible();
      const center = 500 + index * 100;
      await target.page.locator('affine-edgeless-root').evaluate((element, x) => element.gfx.viewport.setViewport(1, [x, 200], false), center);
      await expect.poll(() => follower.page.locator('affine-edgeless-root').evaluate(element => Math.round(element.gfx.viewport.center.x)), { timeout: 20000 }).toBe(center);
      await follower.page.getByRole('button', { name: 'Stop following', exact: true }).click();
      console.log(`Verified ${follower.role} follows ${target.role}, receives camera changes, and stops`);
    }
  }
  await new Promise(resolve => browser.once('disconnected', resolve));
} finally { await browser.close(); }
