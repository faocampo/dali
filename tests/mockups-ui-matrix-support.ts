import { test } from './fixtures';
import { MOCKUPS_UI_MATRIX, MOCKUP_STEP_PREFIX, type MockupUiId } from './mockups-ui-matrix';
import { mkdir, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { BrowserContext, BrowserType } from '@playwright/test';

/** An annotation is emitted only after its distinct rendered assertion completes. */
export async function mockupRow(id: MockupUiId, assertion: string, verify: () => Promise<void>) {
  if (!MOCKUPS_UI_MATRIX.some(row => row.id === id) || assertion.length < 12) throw new Error('Invalid mockup row');
  await test.step(`${MOCKUP_STEP_PREFIX}${JSON.stringify({ id, assertion })}`, verify);
  test.info().annotations.push({ type: 'mockup-row', description: JSON.stringify({ id, assertion }) });
}

/** Isolated synthetic Chromium profile; uses native tab zoom, never CSS/pinch scaling. */
export async function nativeZoomContext(chromium: BrowserType, authorized: BrowserContext, url: string) {
  const root = await mkdtemp(join(tmpdir(), 'dali-mockup-zoom-'));
  const extension = join(root, 'extension'); await mkdir(extension);
  await writeFile(join(extension, 'manifest.json'), JSON.stringify({ manifest_version: 3, name: 'Synthetic zoom verification', version: '1.0', permissions: ['tabs'], background: { service_worker: 'background.js' } }));
  await writeFile(join(extension, 'background.js'), 'chrome.runtime.onInstalled.addListener(() => {});');
  const context = await chromium.launchPersistentContext(join(root, 'profile'), { channel: 'chromium', headless: true, viewport: null, deviceScaleFactor: undefined, isMobile: undefined, args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`, '--window-size=1280,900'] }).catch(async error => { await rm(root, { recursive: true, force: true }); throw error; });
  try {
    await context.addCookies(await authorized.cookies());
    const page = await context.newPage(); const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto(url); await page.locator('affine-edgeless-root').waitFor();
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
    return { page, async zoom(factor: number) {
      return worker.evaluate(async ({ url, factor }) => {
        const api = (globalThis as unknown as { chrome: { tabs: { query(query: object): Promise<{ id: number; url: string }[]>; setZoomSettings(id: number, settings: object): Promise<void>; setZoom(id: number, factor: number): Promise<void>; getZoom(id: number): Promise<number> } } }).chrome.tabs;
        const tab = (await api.query({})).find(tab => tab.url === url); if (!tab) throw new Error('Synthetic tab unavailable');
        await api.setZoomSettings(tab.id, { mode: 'automatic', scope: 'per-tab' }); await api.setZoom(tab.id, factor); return api.getZoom(tab.id);
      }, { url, factor });
    }, async close() { await context.close(); await rm(root, { recursive: true, force: true }); if (errors.length) throw new Error(`Native zoom runtime errors: ${errors.join('; ')}`); } };
  } catch (error) { await context.close(); await rm(root, { recursive: true, force: true }); throw error; }
}
