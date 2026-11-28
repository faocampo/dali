import { randomUUID } from 'node:crypto';
import type { Browser, Locator, Page, Route, TestInfo } from '@playwright/test';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';
import { BUILTIN_TEMPLATES, builtinEnvelope, templateWireContent } from '../src/templates/catalog';
import { templateGraph, publishProofTemplate } from './templates-fixtures';
import { TEMPLATE_UI_MATRIX, TEMPLATE_UI_VIEWPORTS } from './templates-ui-matrix';

const LONG_NAME = 'Équipe東京'.repeat(15);
const UNKNOWN = 'This action is unconfirmed. Check its status before trying again or closing this dialog.';

async function setup(browser: Browser, baseURL: string, canvas: boolean, name = 'Synthetic exercise') {
  const service = await acceptanceService(baseURL);
  const identities = await createIdentityContexts(browser, service.origin);
  const context = identities.contexts.owner, page = context.pages()[0]!;
  const account = (await (await context.request.get('/api/session')).json()).accountId;
  const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) };
  const response = await context.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic destination' } });
  expect(response.status()).toBe(201); const board = await response.json();
  const publish = async (title: string) => {
    const result = await context.request.post('/api/templates', { headers, data: { operationId: randomUUID(), kind: 'create', name: title,
      sourceBoardId: board.summary.id, sourceRevision: board.revision, epoch: board.recoveryEpoch, envelope: templateWireContent(builtinEnvelope('roadmap')!) } });
    expect(result.status()).toBe(201); return (await result.json()).templateId as string;
  };
  const templateId = await publish(name);
  service.database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board.summary.id);
  await page.goto(canvas ? '/?board=' + board.summary.id : '/');
  if (canvas) await expect(page.locator('affine-edgeless-root')).toBeVisible();
  const open = async () => { await page.getByRole('button', { name: canvas ? 'Templates' : 'Create from template', exact: true }).click(); if (canvas) await page.getByRole('button', { name: 'Browse templates', exact: true }).click(); };
  const mine = async () => { await open(); await page.getByRole('tab', { name: 'My templates', exact: true }).click(); };
  const detail = async () => { await mine(); await page.getByRole('button', { name: 'Preview ' + name, exact: true }).click(); };
  const manage = async (kind = 'Rename template') => { await mine(); await page.getByRole('button', { name: 'Actions for ' + name, exact: true }).click(); await page.getByRole('button', { name: kind, exact: true }).click(); };
  const cleanups: (() => void)[] = [];
  const hold = async (pattern: string, method = 'GET') => {
    let release!: () => void, entered!: () => void;
    const waiting = new Promise<void>(resolve => { release = resolve; });
    const seen = new Promise<void>(resolve => { entered = resolve; });
    const handler = async (route: Route) => { if (route.request().method() !== method) return route.continue(); entered(); await waiting; await route.continue(); };
    await page.route(pattern, handler); cleanups.push(release); return { release, seen };
  };
  const capture = async (empty = false) => {
    if (!empty) {
      await open(); await page.getByRole('button', { name: 'Preview Roadmap', exact: true }).click();
      await page.getByRole('button', { name: 'Insert template', exact: true }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
      await page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: [], editing: false }));
    }
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button', { name: 'Save as template', exact: true }).click();
    return page.getByRole('dialog').last();
  };
  return { service, identities, page, context, headers, account, board, templateId, publish, open, mine, detail, manage, hold, capture,
    async close() { for (const release of cleanups) release(); await page.unrouteAll({ behavior: 'wait' }); try { await identities.close(); } finally { await service.close(); } } };
}

async function fitted(page: Page, dialog: Locator, info: TestInfo) {
  const samples = [];
  for (const width of TEMPLATE_UI_VIEWPORTS) {
    await page.setViewportSize({ width, height: 900 });
    const geometry = await dialog.evaluate(element => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, right: rect.right, width: rect.width, viewport: innerWidth, scrollWidth: element.scrollWidth, clientWidth: element.clientWidth,
        documentOverflow: document.documentElement.scrollWidth > innerWidth,
        columns: getComputedStyle(element.querySelector('.template-gallery__grid') ?? element).gridTemplateColumns };
    });
    expect(geometry.left).toBeGreaterThanOrEqual(15);
    expect(geometry.right).toBeLessThanOrEqual(width - 15);
    expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.clientWidth + 1);
    expect(geometry.documentOverflow).toBe(false);
    for (const control of await dialog.locator('button:visible,input:visible').all()) {
      await control.scrollIntoViewIfNeeded();
      const rect = await control.evaluate(element => { const target = element instanceof HTMLInputElement && element.type === 'checkbox' ? element.closest('label')! : element; const r = target.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }); expect(rect).toBeTruthy();
      expect(rect!.x).toBeGreaterThanOrEqual(0); expect(rect!.x + rect!.width).toBeLessThanOrEqual(width + 1);
      expect(rect!.height).toBeGreaterThanOrEqual(43);
      expect(rect.y + rect.height).toBeGreaterThan(0); expect(rect.y).toBeLessThan(900);
    }
    samples.push({ requestedWidth: width, ...geometry });
    await info.attach(`rendered-${width}`, { body: await page.screenshot(), contentType: 'image/png' });
  }
  // CSS zoom checks rendered scaling; native browser zoom remains a separate review scenario.
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
  const zoom = await dialog.evaluate(element => ({ width: element.getBoundingClientRect().width, overflow: element.scrollWidth > element.clientWidth, viewport: innerWidth }));
  expect(zoom.overflow).toBe(false); expect(zoom.width).toBeLessThanOrEqual(1440);
  await info.attach('rendered-css-zoom-200', { body: await page.screenshot(), contentType: 'image/png' });
  await info.attach('responsive-measurements', { body: JSON.stringify({ samples, zoom, zoomMode: 'CSS 200%; native browser zoom review pending' }), contentType: 'application/json' });
  await page.evaluate(() => { document.documentElement.style.zoom = ''; });
}

async function contrastAndFocus(dialog: Locator, page: Page, info: TestInfo) {
  const contrasts = await dialog.evaluate(element => {
    const rgb = (color: string) => (color.match(/[\d.]+/g) ?? []).map(Number);
    const luminance = (values: number[]) => values.slice(0, 3).map(value => { const c = value / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }).reduce((total, value, index) => total + value * [.2126,.7152,.0722][index]!, 0);
    return [...element.querySelectorAll<HTMLElement>('h2,p,label,button:not(:disabled)')].filter(node => node.checkVisibility() && node.textContent?.trim() && !node.closest('.template-gallery__preview')).map(node => {
      let ancestor: Element | null = node, background = [255,255,255];
      while (ancestor) { const color = rgb(getComputedStyle(ancestor).backgroundColor); if (color.length === 3 || color[3] === 1) { background = color; break; } ancestor = ancestor.parentElement; }
      const style = getComputedStyle(node), foreground = rgb(style.color), a = luminance(foreground), b = luminance(background);
      return { text: node.textContent!.trim().slice(0, 60), color: style.color, background, ratio: (Math.max(a,b) + .05) / (Math.min(a,b) + .05) };
    });
  });
  for (const sample of contrasts) expect(sample.ratio, `rendered text contrast: ${sample.text}`).toBeGreaterThanOrEqual(4.5);
  await page.keyboard.press('Tab');
  const focused = dialog.locator(':focus'); await expect(focused).toHaveCount(1);
  const outline = await focused.evaluate(element => { const style = getComputedStyle(element); return { width: style.outlineWidth, offset: style.outlineOffset, style: style.outlineStyle }; });
  expect(outline).toEqual({ width: '2px', offset: '2px', style: 'solid' });
  const card = dialog.getByRole('button', { name: /^Preview / }).first(); await card.focus();
  const focusRing = await card.evaluate(element => {
    const rect = element.getBoundingClientRect(), style = getComputedStyle(element), extent = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
    const clippedBy: string[] = [];
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      const parentStyle = getComputedStyle(parent), bounds = parent.getBoundingClientRect();
      if (/hidden|clip/.test(parentStyle.overflowX) && (rect.left - extent < bounds.left || rect.right + extent > bounds.right)) clippedBy.push(parent.className);
      if (/hidden|clip/.test(parentStyle.overflowY) && (rect.top - extent < bounds.top || rect.bottom + extent > bounds.bottom)) clippedBy.push(parent.className);
    }
    return { width: style.outlineWidth, offset: style.outlineOffset, clippedBy };
  });
  expect(focusRing).toEqual({ width: '2px', offset: '2px', clippedBy: [] });
  await info.attach('rendered-contrast-focus', { body: JSON.stringify({ contrasts, outline, focusRing }), contentType: 'application/json' });
}

async function thumbnailFailure(page: Page) {
  await page.evaluate(() => { HTMLCanvasElement.prototype.toBlob = function(callback) { callback(null); }; });
}

test.describe('Template UI obligations', () => {
  test.setTimeout(120000);
  for (const row of TEMPLATE_UI_MATRIX) test(`@10-11-matrix ${row.id} ${row.surface} ${row.category}`, async ({ browser, baseURL }, info) => {
    const n = Number(row.id.slice(3)), canvas = n >= 21 && n <= 32;
    const fixture = await setup(browser, baseURL!, canvas, [4,12,20,24,38,42].includes(n) ? LONG_NAME : undefined);
    const { page, service, templateId } = fixture;
    let dialog: Locator = page.getByRole('dialog').last();
    try {
      await test.step(row.truth, async () => {
        switch (n) {
          case 1: {
            const hold = await fixture.hold('**/api/templates/' + templateId);
            await fixture.detail(); await hold.seen;
            await expect(dialog.getByRole('button', { name: 'Create board', exact: true })).toBeDisabled();
            await expect(dialog.locator('.template-gallery__preview')).toHaveAttribute('aria-busy', 'true');
            await fitted(page, dialog, info); hold.release(); await expect(dialog.getByRole('button', { name: 'Create board', exact: true })).toBeEnabled(); break;
          }
          case 2: {
            await fixture.detail(); await expect(dialog.getByRole('button', { name: 'Create board', exact: true })).toBeEnabled();
            await page.evaluate(() => { Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false }); window.dispatchEvent(new Event('offline')); });
            await expect(dialog.getByRole('button', { name: 'Create board', exact: true })).toBeDisabled();
            await expect(dialog.getByRole('status').filter({ hasText: 'Reconnect with board creation access' })).toBeVisible();
            await page.evaluate(() => { Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => true }); window.dispatchEvent(new Event('online')); }); break;
          }
          case 3: await fixture.open(); await fitted(page, dialog, info); break;
          case 4: await fixture.detail(); await expect(dialog.getByRole('heading', { name: LONG_NAME, exact: true })).toBeVisible(); await expect(dialog.getByRole('textbox', { name: 'Board name' })).toHaveValue(LONG_NAME); await fitted(page, dialog, info); break;
          case 5: {
            service.database.prepare('DELETE FROM templates WHERE id=?').run(templateId); await fixture.mine();
            await expect(dialog.getByText('No saved templates yet', { exact: true })).toBeVisible();
            await expect(dialog.getByText('Open a board you can edit, select content, then choose Save as template.', { exact: true })).toBeVisible();
            await dialog.getByRole('searchbox').fill('absent');
            await expect(dialog.getByText('No templates match your search. Clear search to see this tab’s templates.', { exact: true })).toBeVisible(); break;
          }
          case 6: {
            const hold = await fixture.hold('**/api/templates'); await fixture.mine(); await hold.seen;
            await expect(dialog.getByText('Loading templates…', { exact: true })).toBeVisible();
            await expect(dialog.getByText('No saved templates yet', { exact: true })).toHaveCount(0);
            await expect(dialog.getByRole('searchbox')).toBeEnabled(); await expect(dialog.locator('.template-gallery__preview')).toHaveCount(2);
            await fitted(page, dialog, info); hold.release(); break;
          }
          case 7: {
            await page.route('**/api/templates', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{"invalid":"list"}' }));
            await fixture.mine(); await expect(dialog.getByText('Templates could not be loaded. Retry loading to get the latest list.', { exact: true })).toBeVisible();
            await page.unroute('**/api/templates'); await dialog.getByRole('button', { name: 'Retry loading' }).click();
            await expect(dialog.getByRole('button', { name: 'Preview Synthetic exercise', exact: true })).toBeVisible(); break;
          }
          case 8: await fixture.open(); await expect(dialog.getByRole('button', { name: /^Preview / })).toHaveCount(BUILTIN_TEMPLATES.filter(item => item.id !== 'blank').length); await expect(dialog.getByRole('button', { name: /^Actions for / })).toHaveCount(0); await expect(dialog.getByRole('img', { name: /^Template preview:/ })).toHaveCount(BUILTIN_TEMPLATES.filter(item => item.id !== 'blank').length); await contrastAndFocus(dialog, page, info); break;
          case 9: await thumbnailFailure(page); await fixture.mine(); await expect(dialog.getByText('Preview unavailable', { exact: true })).toBeVisible(); await expect(dialog.getByRole('button', { name: 'Preview Synthetic exercise' })).toBeEnabled(); break;
          case 10: {
            await fixture.open();
            for (const width of TEMPLATE_UI_VIEWPORTS) { await page.setViewportSize({ width, height: 900 });
              const grid = dialog.locator('.template-gallery__grid');
              const columns = await grid.evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length);
              expect(columns).toBe(width >= 720 ? 3 : width >= 512 ? 2 : 1);
            }
            await fitted(page, dialog, info); break;
          }
          case 11: {
            await fixture.mine(); await expect(dialog.getByRole('status')).toHaveText('1 template');
            const one = await dialog.locator('article').boundingBox();
            await dialog.getByRole('button', { name: 'Close templates' }).click();
            for (let i = 0; i < 8; i++) await fixture.publish('Exercise ' + i);
            await fixture.mine(); await expect(dialog.getByRole('status')).toHaveText('9 templates');
            expect((await dialog.locator('article').first().boundingBox())!.width).toBeCloseTo(one!.width, 0);
            await dialog.getByRole('searchbox').fill('absent'); await expect(dialog.getByRole('status')).toHaveText('0 templates'); break;
          }
          case 12: {
            await fixture.mine(); await expect(dialog.getByRole('button', { name: 'Preview ' + LONG_NAME, exact: true })).toBeVisible();
            const title = await dialog.locator('strong').evaluate(e => ({ height: e.getBoundingClientRect().height, lineHeight: getComputedStyle(e).lineHeight, size: getComputedStyle(e).fontSize, clamp: getComputedStyle(e).webkitLineClamp }));
            expect(title.lineHeight, 'approved card title line-height is 1.5 at 14px').toBe('21px'); expect(title.size).toBe('14px');
            expect(title.clamp).toBe('2'); expect(title.height).toBeLessThanOrEqual(43); await fitted(page, dialog, info); break;
          }
          case 13: await fixture.detail(); await expect(dialog.getByRole('button', { name: 'Create board', exact: true })).toBeEnabled(); await dialog.getByRole('textbox', { name: 'Board name' }).fill(''); await dialog.getByRole('button', { name: 'Create board', exact: true }).click(); await expect(dialog.getByRole('alert')).toContainText('Use a board name'); await expect(dialog.getByRole('textbox', { name: 'Board name' })).toHaveValue(''); break;
          case 14: { const hold = await fixture.hold('**/api/templates/' + templateId); await fixture.detail(); await hold.seen; await expect(dialog.getByText('Content is being checked before use.', { exact: true })).toBeVisible(); await expect(dialog.getByRole('button', { name: 'Create board', exact: true })).toBeDisabled(); await fitted(page, dialog, info); hold.release(); break; }
          case 15: { await page.route('**/api/templates/' + templateId, async route => { const response = await route.fetch(); const value = await response.json(); value.envelope.version = 999; await route.fulfill({ response, json: value }); }); await fixture.detail(); await expect(dialog.getByRole('alert')).toHaveText('This template uses unsupported content. Choose another template or check for an application update.'); await expect(dialog.getByRole('button', { name: 'Create board', exact: true })).toBeDisabled(); break; }
          case 16: await fixture.detail(); await expect(dialog.getByRole('img', { name: /^Template preview: Synthetic exercise:/ })).toBeVisible(); await expect(dialog.getByText(/^Included:/)).toContainText('shape'); await expect(dialog.getByText('Private to you', { exact: true })).toBeVisible(); await expect(dialog.getByRole('textbox', { name: 'Board name' })).toHaveValue('Synthetic exercise'); break;
          case 17: {
            await thumbnailFailure(page); await fixture.detail(); await expect(dialog.getByText('Preview unavailable', { exact: true })).toBeVisible();
            await expect(dialog.getByText(/^Included:/)).toContainText('shape'); await expect(dialog.getByRole('button', { name: 'Create board', exact: true })).toBeEnabled();
            await expect(dialog.getByRole('button', { name: 'Retry preview' })).toBeEnabled(); await dialog.getByRole('button', { name: 'Close templates' }).click();
            const proof = await publishProofTemplate(page, fixture.board.summary.id, 'Required image exercise');
            await page.route(`**/api/templates/${proof.templateId}/media/**`, route => route.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from('incomplete') }));
            await fixture.mine(); await dialog.getByRole('button', { name: 'Preview Required image exercise', exact: true }).click();
            await expect(dialog.getByRole('alert')).toHaveText('Required images could not be loaded. Retry loading before using this template.');
            await expect(dialog.getByRole('button', { name: 'Create board', exact: true })).toBeDisabled(); break;
          }
          case 18: await fixture.detail(); await expect(dialog.getByRole('img')).toBeVisible(); await fitted(page, dialog, info); break;
          case 19: {
            await page.route('**/api/templates/' + templateId, async route => { const response = await route.fetch(); const value = await response.json(); value.envelope.objects = []; await route.fulfill({ response, json: value }); });
            await fixture.detail(); await expect(dialog.getByRole('alert')).toHaveText('Template content is unavailable. Choose another template.'); await expect(dialog.getByRole('button', { name: 'Create board', exact: true })).toBeDisabled(); break;
          }
          case 20: await fixture.detail(); await expect(dialog.getByRole('textbox', { name: 'Board name' })).toHaveValue(LONG_NAME); await fitted(page, dialog, info); expect(await dialog.getByRole('heading').evaluate(e => getComputedStyle(e).overflowWrap)).toBe('anywhere'); break;
          case 21: { await fixture.detail(); await expect(dialog.getByRole('button', { name: 'Insert template', exact: true })).toBeEnabled(); const before = await templateGraph(page); const hold = await fixture.hold('**/api/templates/' + templateId); await dialog.getByRole('button', { name: 'Insert template', exact: true }).click(); await hold.seen; await expect(dialog.getByRole('button', { name: 'Inserting template…', exact: true })).toBeDisabled(); expect(await templateGraph(page)).toEqual(before); await fitted(page, dialog, info); hold.release(); break; }
          case 22: { await fixture.detail(); await expect(dialog.getByRole('button', { name: 'Insert template', exact: true })).toBeEnabled(); const before = await templateGraph(page); service.database.prepare('UPDATE templates SET revision=revision+1 WHERE id=?').run(templateId); await dialog.getByRole('button', { name: 'Insert template', exact: true }).click(); await expect(dialog.getByRole('status').filter({ hasText: 'This template changed.' })).toBeVisible(); expect(await templateGraph(page)).toEqual(before); break; }
          case 23: await fixture.detail(); await expect(dialog.getByRole('button', { name: 'Insert template', exact: true })).toBeEnabled(); await fitted(page, dialog, info); break;
          case 24: await fixture.detail(); await expect(dialog.getByRole('heading', { name: LONG_NAME, exact: true })).toBeVisible(); await expect(dialog.getByText('Destination: Synthetic destination', { exact: true })).toBeVisible(); await fitted(page, dialog, info); break;
          case 25: await fixture.capture(true); await expect(dialog.getByRole('heading', { name: 'Save board as template', exact: true })).toBeVisible(); await expect(dialog.getByRole('button', { name: 'Save template', exact: true })).toBeDisabled(); await expect(dialog.getByRole('alert')).toHaveText('There’s no canvas content to save. Add objects, then open Save as template again.'); break;
          case 26: { await fixture.capture(); await expect(dialog.getByRole('button', { name: 'Save template', exact: true })).toBeEnabled(); const hold = await fixture.hold('**/api/templates', 'POST'); await dialog.getByRole('button', { name: 'Save template', exact: true }).click(); await hold.seen; await expect(dialog.getByText('Saving template…', { exact: true })).toBeVisible(); await expect(dialog.getByRole('button', { name: 'Discard template draft' })).toBeDisabled(); await fitted(page, dialog, info); hold.release(); break; }
          case 27: { await fixture.capture(); await dialog.getByRole('textbox').fill('Retained capture'); await page.route('**/api/templates', route => route.request().method() === 'POST' ? route.fulfill({ status: 200, contentType: 'application/json', body: '{"acknowledged":false}' }) : route.continue()); await dialog.getByRole('button', { name: 'Save template', exact: true }).click(); await expect(dialog.getByText(UNKNOWN, { exact: true })).toBeVisible(); await expect(dialog.getByRole('textbox')).toHaveValue('Retained capture'); await expect(dialog.getByRole('button', { name: 'Check status' })).toBeEnabled(); break; }
          case 28: await fixture.capture(); await expect(dialog.getByRole('img', { name: /^Captured template preview:/ })).toBeVisible(); await expect(dialog.getByText(/^Included:/)).toContainText('shape'); await expect(dialog.getByText('Comments, drafts, participant and access details, timers, and voting state are excluded.', { exact: true })).toBeVisible(); break;
          case 29: {
            await fixture.capture(); await dialog.getByRole('button', { name: 'Discard template draft' }).click();
            await page.locator('affine-edgeless-root').evaluate(element => { const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
              const connector = gfx.gfxElements.find(model => 'type' in model && model.type === 'connector')!;
              const source = (connector as unknown as { source: { id: string } }).source.id;
              gfx.selection.set({ elements: [source, connector.id], editing: false }); });
            await page.getByRole('button', { name: 'Templates', exact: true }).click();
            await page.getByRole('button', { name: 'Save as template', exact: true }).click();
            await expect(dialog.getByRole('heading', { name: 'Review content that will be left out' })).toBeVisible();
            await expect(dialog.getByRole('button', { name: 'Save template', exact: true })).toBeDisabled();
            await dialog.getByRole('checkbox', { name: 'Save supported content only' }).check(); await expect(dialog.getByRole('button', { name: 'Save template', exact: true })).toBeEnabled(); break;
          }
          case 30: await fixture.capture(); await expect(dialog.getByRole('img')).toBeVisible(); await fitted(page, dialog, info); break;
          case 31: {
            await fixture.capture(); await dialog.getByRole('button', { name: 'Discard template draft' }).click();
            await page.locator('affine-edgeless-root').evaluate(element => { const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
              const shape = gfx.gfxElements.find(model => 'type' in model && model.type === 'shape')!; gfx.selection.set({ elements: [shape.id], editing: false }); });
            await page.getByRole('button', { name: 'Templates', exact: true }).click();
            await page.getByRole('button', { name: 'Save as template', exact: true }).click();
            await expect(dialog.getByText('Selected content: 1 object', { exact: true })).toBeVisible(); break;
          }
          case 32: await fixture.capture(); await dialog.getByRole('textbox').fill(LONG_NAME); await expect(dialog.getByRole('textbox')).toHaveValue(LONG_NAME); await expect(dialog.getByRole('button', { name: 'Save template', exact: true })).toBeEnabled(); await fitted(page, dialog, info); break;
          case 33: await fixture.manage(); await dialog.getByRole('textbox').fill(''); await dialog.getByRole('button', { name: 'Save name' }).click(); await expect(dialog.getByRole('alert')).toHaveText('Enter a template name from 1 to 120 characters.'); await expect(dialog.getByRole('textbox')).toBeFocused(); break;
          case 34: { await fixture.manage(); await dialog.getByRole('textbox').fill('Pending rename'); const hold = await fixture.hold('**/api/templates', 'POST'); await dialog.getByRole('button', { name: 'Save name' }).click(); await hold.seen; await expect(dialog.getByText('Saving name…', { exact: true })).toBeVisible(); await expect(dialog.getByRole('button', { name: 'Keep name' })).toBeDisabled(); await fitted(page, dialog, info); hold.release(); break; }
          case 35: await fixture.manage(); service.database.prepare('DELETE FROM templates WHERE id=?').run(templateId); await dialog.getByRole('button', { name: 'Save name' }).click(); await expect(dialog.getByRole('alert')).toHaveText('This template was already deleted. Choose another template.'); await expect(dialog.getByRole('button', { name: 'Save name' })).toBeDisabled(); fixture.identities.runtimeErrors.splice(0, fixture.identities.runtimeErrors.length, ...fixture.identities.runtimeErrors.filter(error => !error.includes('404 (Not Found)'))); break;
          case 36: {
            await fixture.manage(); await dialog.getByRole('textbox').fill('Attempted name'); service.database.prepare('UPDATE templates SET revision=revision+1 WHERE id=?').run(templateId);
            let reads = 0, release!: () => void; const wait = new Promise<void>(resolve => { release = resolve; });
            await page.route('**/api/templates/' + templateId, async route => { if (++reads > 1) await wait; await route.continue(); });
            try {
              await dialog.getByRole('button', { name: 'Save name' }).click(); await expect(dialog.getByRole('alert')).toHaveText('This template changed. Review the latest preview before continuing.');
              await expect(dialog.getByRole('textbox')).toHaveValue('Attempted name'); await expect(dialog.getByRole('button', { name: 'Save name' })).toBeDisabled();
            } finally { release(); }
            await expect(dialog.getByRole('button', { name: 'Save name' })).toBeEnabled(); break;
          }
          case 37: await fixture.manage('Delete template'); await expect(dialog.getByRole('button', { name: 'Keep template' })).toBeFocused(); await fitted(page, dialog, info); break;
          case 38: await fixture.manage('Delete template'); await expect(dialog.getByText(`Delete “${LONG_NAME}” from My templates? Existing board copies stay as they are. This cannot be undone.`, { exact: true })).toBeVisible(); await fitted(page, dialog, info); break;
          case 39: case 40: case 41: case 42: {
            await fixture.manage(); await dialog.getByRole('textbox').fill(n === 42 ? LONG_NAME : 'Unconfirmed rename');
            await page.route('**/api/templates', route => route.request().method() === 'POST' ? route.fulfill({ status: 200, contentType: 'application/json', body: '{"acknowledged":false}' }) : route.continue());
            await dialog.getByRole('button', { name: 'Save name' }).click(); await expect(dialog.getByText(UNKNOWN, { exact: true })).toBeVisible();
            if (n === 39) { const hold = await fixture.hold('**/api/templates/reconcile', 'POST'); await dialog.getByRole('button', { name: 'Check status' }).click(); await hold.seen; await expect(dialog.getByText('Checking action status…', { exact: true })).toBeVisible(); await expect(dialog.getByRole('button', { name: 'Check status' })).toBeDisabled(); await fitted(page, dialog, info); hold.release(); }
            if (n === 40) {
              await expect(dialog.getByRole('button', { name: 'Keep name' })).toBeDisabled(); await page.keyboard.press('Escape'); await expect(dialog).toBeVisible();
              expect((service.database.prepare('SELECT revision FROM templates WHERE id=?').get(templateId) as { revision: number }).revision).toBe(1);
              await dialog.getByRole('button', { name: 'Check status' }).click();
              await expect(dialog.getByRole('alert')).toHaveText('This action was not completed. Your open draft is kept. Review it and try again.');
              await expect(dialog.getByRole('textbox')).toHaveValue('Unconfirmed rename'); await expect(dialog.getByRole('textbox')).toBeEnabled();
            }
            if (n === 41 || n === 42) { await fitted(page, dialog, info); await expect(dialog.getByRole('textbox')).toHaveValue(n === 42 ? LONG_NAME : 'Unconfirmed rename'); }
            break;
          }
          default: throw new Error('Unimplemented UI obligation ' + row.id);
        }
        if (![1,3,4,6,10,12,14,18,20,21,23,24,26,30,32,34,37,38,39,41,42].includes(n)) await fitted(page, dialog, info);
      });
      await info.attach(row.id, { body: JSON.stringify({ ...row, browser: info.project.name, status: 'assertions-completed' }), contentType: 'application/json' });
    } finally { await fixture.close(); }
  });
});
