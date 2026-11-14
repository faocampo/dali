import { randomUUID } from 'node:crypto';
import type { Browser } from '@playwright/test';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';
import { builtinEnvelope, templateWireContent } from '../src/templates/catalog';
import { templateGraph } from './templates-fixtures';

async function setup(browser: Browser, baseURL: string, library = true) {
  const service = await acceptanceService(baseURL);
  const identities = await createIdentityContexts(browser, service.origin);
  const context = identities.contexts.owner, page = context.pages()[0]!;
  const account = (await (await context.request.get('/api/session')).json()).accountId;
  const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) };
  const response = await context.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic management source' } });
  expect(response.status()).toBe(201); const board = await response.json();
  const saved = await context.request.post('/api/templates', { headers, data: { operationId: randomUUID(), kind: 'create', name: 'Synthetic exercise', sourceBoardId: board.summary.id, sourceRevision: board.revision, epoch: board.recoveryEpoch, envelope: templateWireContent(builtinEnvelope('roadmap')!) } });
  expect(saved.status()).toBe(201); const templateId = (await saved.json()).templateId as string;
  service.database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board.summary.id);
  await page.goto(library ? '/' : '/?board=' + board.summary.id);
  await page.getByRole('button', { name: library ? 'Create from template' : 'Templates', exact: true }).click();
  if (!library) await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
  await page.getByRole('tab', { name: 'My templates', exact: true }).click();
  const action = async (name: string, template = 'Synthetic exercise') => {
    await expect(page.getByRole('button', { name: 'Actions for ' + template, exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Actions for ' + template, exact: true }).click();
    await page.getByRole('button', { name, exact: true }).click();
  };
  return { service, identities, context, page, templateId, board, headers, action,
    close: async () => { try { await identities.close(); } finally { await service.close(); } } };
}

test('@10-12 page restoration cannot resume an earlier rename preparation', async ({ browser, baseURL }) => {
  const fixture = await setup(browser, baseURL!); const { page, service, templateId, action } = fixture;
  try {
    await action('Rename template');
    const rename = page.getByRole('dialog', { name: 'Rename template', exact: true });
    await expect(rename.getByRole('textbox')).toBeEnabled();
    await rename.getByRole('textbox').fill('Retained draft');
    let release!: () => void, entered!: () => void, delivered!: () => void;
    const held = new Promise<void>(resolve => { release = resolve; });
    const started = new Promise<void>(resolve => { entered = resolve; });
    const delivery = new Promise<void>(resolve => { delivered = resolve; });
    await page.route('**/api/templates/' + templateId, async route => {
      const response = await route.fetch(); entered(); await held; await route.fulfill({ response }); delivered();
    });
    let writes = 0;
    page.on('request', request => { if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/templates') writes++; });
    await rename.getByRole('button', { name: 'Save name', exact: true }).click(); await started;
    await page.evaluate(() => {
      window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    });
    release(); await delivery;
    await expect(rename).toHaveCount(0);
    await page.getByRole('button', { name: 'Create from template', exact: true }).click();
    await page.getByRole('tab', { name: 'My templates', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Preview Synthetic exercise', exact: true })).toBeVisible();
    expect(writes).toBe(0);
    expect((service.database.prepare('SELECT name FROM templates WHERE id=?').get(templateId) as { name: string }).name).toBe('Synthetic exercise');
  } finally { await fixture.close(); }
});

test('@10-08 rename cancel validation Unicode and deliberate delete keep stable focus', async ({ browser, baseURL }) => {
  const fixture = await setup(browser, baseURL!); const { page, service, templateId, action } = fixture;
  try {
    await action('Rename template');
    const rename = page.getByRole('dialog', { name: 'Rename template', exact: true });
    await expect(rename.getByRole('textbox', { name: 'Template name' })).toBeFocused();
    await rename.getByRole('textbox').fill('Unsaved name'); await rename.getByRole('button', { name: 'Keep name' }).click();
    expect((service.database.prepare('SELECT name FROM templates WHERE id=?').get(templateId) as { name: string }).name).toBe('Synthetic exercise');
    await expect(page.getByRole('button', { name: 'Actions for Synthetic exercise' })).toBeFocused();
    await action('Rename template'); await rename.getByRole('textbox').fill('🎨'.repeat(121));
    await rename.getByRole('button', { name: 'Save name' }).click();
    await expect(rename.getByText('Enter a template name from 1 to 120 characters.')).toBeVisible();
    await expect(rename.getByRole('textbox')).toHaveValue('🎨'.repeat(121));
    await rename.getByRole('textbox').fill('  Équipe 東京  '); await rename.getByRole('button', { name: 'Save name' }).click();
    await expect(page.getByRole('button', { name: 'Preview Équipe 東京', exact: true })).toBeVisible();
    await action('Delete template', 'Équipe 東京');
    const remove = page.getByRole('dialog', { name: 'Delete template?', exact: true });
    await expect(remove.getByRole('button', { name: 'Keep template' })).toBeFocused();
    await page.screenshot({ path: '/tmp/dali-10-08-delete-desktop.png' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: '/tmp/dali-10-08-delete-narrow.png' });
    expect(await remove.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    await remove.getByRole('button', { name: 'Keep template' }).click();
    expect(service.database.prepare('SELECT id FROM templates WHERE id=?').get(templateId)).toBeTruthy();
    await action('Delete template', 'Équipe 東京'); await remove.getByRole('button', { name: 'Delete template', exact: true }).click();
    await expect(page.getByText('No saved templates yet', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'My templates', exact: true }), 'approved E6 empty-gallery focus destination').toBeFocused();
    expect(service.database.prepare('SELECT id FROM templates WHERE id=?').get(templateId)).toBeUndefined();
  } finally { await fixture.close(); }
});

test('@10-08 library replacement explains editable board requirement', async ({ browser, baseURL }) => {
  const fixture = await setup(browser, baseURL!);
  try {
    await fixture.page.getByRole('button', { name: 'Actions for Synthetic exercise' }).click();
    await expect(fixture.page.getByRole('button', { name: 'Replace content', exact: true })).toBeDisabled();
    await expect(fixture.page.getByText('Open an editable board to replace this template’s content.', { exact: true })).toBeVisible();
  } finally { await fixture.close(); }
});

test('@10-08 replacement previews frozen whole board and cancel preserves template', async ({ browser, baseURL }) => {
  const fixture = await setup(browser, baseURL!, false); const { page, service, templateId } = fixture;
  try {
    await page.getByRole('button', { name: 'Preview Synthetic exercise' }).click();
    await page.getByRole('button', { name: 'Insert template', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: /Template (inserted|placed)/ })).toBeVisible();
    const before = await templateGraph(page);
    await page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: [], editing: false }));
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
    await page.getByRole('tab', { name: 'My templates' }).click(); await fixture.action('Replace content');
    const replace = page.getByRole('dialog', { name: 'Replace template content', exact: true });
    await expect(replace.getByRole('img', { name: /^Captured template preview:/ })).toBeVisible();
    await expect(replace.getByText('Future insertions will use this content. Existing copies stay as they are.', { exact: true })).toBeVisible();
    await replace.getByRole('button', { name: 'Keep current content' }).click();
    expect((service.database.prepare('SELECT revision FROM templates WHERE id=?').get(templateId) as { revision: number }).revision).toBe(1);
    await page.getByRole('button', { name: 'Close templates', exact: true }).click();
    const captured = await page.locator('affine-edgeless-root').evaluate(element => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const connector = gfx.gfxElements.find(model => 'type' in model && model.type === 'connector')!;
      const source = (connector as unknown as { source: { id: string } }).source.id;
      gfx.selection.set({ elements: [source, connector.id], editing: false }); return source;
    });
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
    await page.getByRole('tab', { name: 'My templates' }).click();
    await fixture.action('Replace content');
    await expect(replace.getByRole('button', { name: 'Replace template content', exact: true })).toBeDisabled();
    await expect(replace.getByText('Review content that will be left out', { exact: true })).toBeVisible();
    await replace.getByRole('checkbox', { name: 'Save supported content only' }).check();
    await page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: [], editing: false }));
    await expect(replace.getByRole('button', { name: 'Replace template content', exact: true })).toBeEnabled();
    await replace.getByRole('button', { name: 'Replace template content', exact: true }).click();
    await expect.poll(() => (service.database.prepare('SELECT revision FROM templates WHERE id=?').get(templateId) as { revision: number }).revision).toBe(2);
    expect(await templateGraph(page)).toEqual(before);
    const stored = JSON.parse((service.database.prepare('SELECT content_json FROM templates WHERE id=?').get(templateId) as { content_json: string }).content_json);
    expect(stored.objects.map((object: { id: string }) => object.id)).toEqual([captured]);
  } finally { await fixture.close(); }
});

test('@10-08 stale rename retains attempted name and requires the latest preview', async ({ browser, baseURL }) => {
  const fixture = await setup(browser, baseURL!); const { page, service, templateId } = fixture;
  try {
    await fixture.action('Rename template');
    const dialog = page.getByRole('dialog', { name: 'Rename template', exact: true });
    await dialog.getByRole('textbox').fill('My attempted name');
    service.database.prepare('UPDATE templates SET name=?,revision=2 WHERE id=?').run('Other tab name', templateId);
    await dialog.getByRole('button', { name: 'Save name' }).click();
    await expect(dialog.getByRole('alert')).toHaveText('This template changed. Review the latest preview before continuing.');
    await expect(dialog.getByRole('textbox')).toHaveValue('My attempted name');
    await expect(dialog.getByRole('img', { name: /^Template preview:/ })).toBeVisible();
    expect((service.database.prepare('SELECT name FROM templates WHERE id=?').get(templateId) as { name: string }).name).toBe('Other tab name');
    await dialog.getByRole('button', { name: 'Save name' }).click();
    await expect(page.getByRole('button', { name: 'Preview My attempted name', exact: true })).toBeVisible();
  } finally { await fixture.close(); }
});

test('@10-08 lost rename response locks close and reconciles the original request once', async ({ browser, browserName, baseURL }) => {
  const fixture = await setup(browser, baseURL!); const { page, service, templateId, identities } = fixture;
  try {
    let sent = 0;
    await page.route('**/api/templates', async route => {
      if (route.request().method() !== 'POST') { await route.continue(); return; }
      sent++; await route.fetch(); await route.abort('failed');
    });
    await fixture.action('Rename template');
    const dialog = page.getByRole('dialog', { name: 'Rename template', exact: true });
    await dialog.getByRole('textbox').fill('Confirmed original');
    await dialog.getByRole('button', { name: 'Save name' }).click();
    await expect(dialog.getByRole('button', { name: 'Check status' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Keep name' })).toBeDisabled();
    await expect(dialog.getByRole('textbox')).toBeDisabled();
    await page.keyboard.press('Escape'); await expect(dialog).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: 'Create from template', exact: true }).click();
    await page.getByRole('tab', { name: 'My templates', exact: true }).click();
    await fixture.action('Delete template', 'Confirmed original');
    await expect(dialog.getByRole('button', { name: 'Check status' })).toBeVisible();
    await expect(dialog.getByRole('textbox')).toBeDisabled();
    await dialog.getByRole('button', { name: 'Check status' }).click();
    await expect(page.getByRole('button', { name: 'Preview Confirmed original', exact: true })).toBeVisible();
    expect(sent).toBe(1);
    expect((service.database.prepare('SELECT revision FROM templates WHERE id=?').get(templateId) as { revision: number }).revision).toBe(2);
    const expected = 'owner: Failed to load resource: net::ERR_FAILED';
    expect(identities.runtimeErrors.filter(error => error === expected)).toHaveLength(browserName === 'chromium' ? 1 : 0);
    if (browserName === 'chromium') identities.runtimeErrors.splice(identities.runtimeErrors.indexOf(expected), 1);
  } finally { await fixture.close(); }
});

test('@10-08 remote template changes preserve unrelated search focus', async ({ browser, baseURL }) => {
  const fixture = await setup(browser, baseURL!); const { page, service, templateId } = fixture;
  try {
    const search = page.getByRole('searchbox', { name: 'Search templates' });
    await search.fill('Synthetic');
    service.database.prepare('DELETE FROM templates WHERE id=?').run(templateId);
    await page.evaluate(() => { const channel = new BroadcastChannel('dali-templates-invalidation'); channel.postMessage({ type: 'changed' }); channel.close(); });
    await expect(page.getByRole('button', { name: 'Preview Synthetic exercise', exact: true })).toHaveCount(0);
    await expect(search).toBeFocused(); await expect(search).toHaveValue('Synthetic');
  } finally { await fixture.close(); }
});
