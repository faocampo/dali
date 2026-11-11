import { randomUUID } from 'node:crypto';
import type { Browser } from '@playwright/test';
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
  await page.getByRole('tab', { name: 'My templates', exact: true }).click();
  const action = async (name: string, template = 'Synthetic exercise') => {
    await expect(page.getByRole('button', { name: 'Actions for ' + template, exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Actions for ' + template, exact: true }).click();
    await page.getByRole('button', { name, exact: true }).click();
  };
  return { service, identities, context, page, templateId, board, headers, action,
    close: async () => { try { await identities.close(); } finally { await service.close(); } } };
}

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
    await expect(page.getByRole('tab', { name: 'My templates', exact: true })).toBeFocused();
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
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('tab', { name: 'My templates' }).click(); await fixture.action('Replace content');
    const replace = page.getByRole('dialog', { name: 'Replace template content', exact: true });
    await expect(replace.getByRole('img', { name: /^Captured template preview:/ })).toBeVisible();
    await expect(replace.getByText('Future insertions will use this content. Existing copies stay as they are.', { exact: true })).toBeVisible();
    await replace.getByRole('button', { name: 'Keep current content' }).click();
    expect((service.database.prepare('SELECT revision FROM templates WHERE id=?').get(templateId) as { revision: number }).revision).toBe(1);
    await fixture.action('Replace content');
    await expect(replace.getByRole('button', { name: 'Replace template content', exact: true })).toBeEnabled();
    await replace.getByRole('button', { name: 'Replace template content', exact: true }).click();
    await expect.poll(() => (service.database.prepare('SELECT revision FROM templates WHERE id=?').get(templateId) as { revision: number }).revision).toBe(2);
    expect(await templateGraph(page)).toEqual(before);
  } finally { await fixture.close(); }
});
