import { chromium, expect } from '@playwright/test';
import { nativeReviewContextOptions } from './native-review-context.mjs';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Open an existing synthetic board; its fixture service must remain running.
const url = process.env.DALI_REVIEW_URL;
if (!url) throw new Error('Set DALI_REVIEW_URL to an existing synthetic review board');
const origin = new URL(url).origin;
if (!['127.0.0.1', 'localhost'].includes(new URL(url).hostname)) throw new Error('Use a local synthetic review service');
const browser = await chromium.launch({ headless: false });
async function revealBoardAction(page, target) {
  if (await target.isVisible()) return;
  const overflow = page.getByRole('button', { name: 'More board actions', exact: true });
  if (await overflow.isVisible() && await overflow.getAttribute('aria-expanded') !== 'true') await overflow.click();
}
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
    await revealBoardAction(page, page.getByRole('group', { name: 'Board participants: 3', exact: true }));
    await expect(page.getByRole('group', { name: 'Board participants: 3', exact: true })).toBeVisible({ timeout: 20000 });
    for (const other of pages.filter(value => value.role !== role))
      await expect(page.getByRole('button', { name: `Follow Synthetic ${other.role}`, exact: true }).filter({ visible: true }).last()).toBeEnabled();
    await page.keyboard.press('Escape');
    console.log(`Native ${role} window ready: three participants and both follow actions available`);
  }
  if (process.env.DALI_REVIEW_VOTING === '1') {
    const readiness = [];
    for (const { role, page } of pages) {
      await revealBoardAction(page, page.getByRole('button', { name: 'Voting', exact: true }));
      await page.getByRole('button', { name: 'Voting', exact: true }).click();
      if (role === 'Owner') await expect(page.getByText('4 of 5 votes remaining', { exact: true })).toBeVisible();
      if (role === 'Editor') await expect(page.getByRole('button', { name: 'Join voting', exact: true })).toBeVisible();
      if (role === 'Viewer') await expect(page.getByRole('heading', { name: 'You are observing this vote', exact: true })).toBeVisible();
      readiness.push({ role, url: page.url(), participants: 3, votingVisible: true });
      if (process.env.DALI_REVIEW_OUTPUT_DIR) await page.screenshot({ path: join(process.env.DALI_REVIEW_OUTPUT_DIR, `native-${role.toLowerCase()}.png`) });
    }
    if (process.env.DALI_REVIEW_OUTPUT_DIR) writeFileSync(join(process.env.DALI_REVIEW_OUTPUT_DIR, 'native-ready.json'), JSON.stringify(readiness, null, 2));
    console.log('NATIVE_VOTING_REVIEW_READY: Owner ballot, Editor invitation and Viewer observation are visible');
    if (process.env.DALI_REVIEW_RECOVERY_BOARD) {
      const owner = pages.find(value => value.role === 'Owner').page;
      const recovery = await owner.context().newPage();
      const board = process.env.DALI_REVIEW_RECOVERY_BOARD;
      let releaseLive, retryReady = false;
      const liveGate = new Promise(resolve => { releaseLive = resolve; });
      // Disclosed local fixture: hold live refresh while rendering one read failure.
      // The next read (Retry loading) restores both real HTTP and live delivery.
      await recovery.route(`${origin}/api/boards/${board}/live/poll`, async route => { await liveGate; await route.continue(); });
      await recovery.route(`${origin}/api/boards/${board}/voting`, async route => {
        if (retryReady) { releaseLive(); await route.continue(); }
        else await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
      });
      await recovery.goto(`${origin}/?board=${board}`);
      await recovery.locator('affine-edgeless-root').waitFor();
      await revealBoardAction(recovery, recovery.getByRole('button', { name: 'Voting', exact: true }));
      await recovery.getByRole('button', { name: 'Voting', exact: true }).click();
      await expect(recovery.getByRole('button', { name: 'Retry loading', exact: true })).toBeVisible();
      retryReady = true;
      if (process.env.DALI_REVIEW_OUTPUT_DIR) await recovery.screenshot({ path: join(process.env.DALI_REVIEW_OUTPUT_DIR, 'native-recovery.png') });
      console.log(`NATIVE_RECOVERY_READY: Owner recovery tab ${recovery.url()}; Retry loading restores real reads and live delivery`);
      await owner.bringToFront();
    }
  }
  if (process.argv.includes('--verify-follow')) {
    for (let index = 0; index < pages.length; index++) {
      const follower = pages[index], target = pages[(index + 1) % pages.length];
      await revealBoardAction(follower.page, follower.page.getByRole('button', { name: `Follow Synthetic ${target.role}`, exact: true }).filter({ visible: true }).last());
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
