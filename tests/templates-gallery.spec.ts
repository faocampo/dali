import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';
import { templateGraph } from './templates-fixtures';
import { builtinEnvelope, templateWireContent } from '../src/templates/catalog';

test('@10-06 gallery opens without writes and retains search through detail review', async ({ browser, baseURL }) => {
  const service = await acceptanceService(baseURL!);
  const identities = await createIdentityContexts(browser, service.origin);
  try {
    const context = identities.contexts.owner;
    const account = (await (await context.request.get('/api/session')).json()).accountId;
    const response = await context.request.post('/api/boards', { headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) }, data: { operationId: randomUUID(), title: 'Synthetic gallery' } });
    expect(response.status()).toBe(201);
    const board = (await response.json()).summary.id as string;
    service.database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board);
    const page = context.pages()[0]!;
    await page.goto(`/?board=${board}`); await expect(page.locator('affine-edgeless-root')).toBeVisible();
    const before = await templateGraph(page);
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Templates', exact: true })).toBeVisible();
    expect(await templateGraph(page)).toEqual(before);
    await page.getByRole('searchbox', { name: 'Search templates', exact: true }).fill('ROAD');
    await expect(page.getByRole('button', { name: /^Preview / })).toHaveCount(1);
    await page.evaluate(() => {
      const original = HTMLCanvasElement.prototype.toBlob;
      (window as Window & { restoreGalleryPreview?: () => void }).restoreGalleryPreview = () => { HTMLCanvasElement.prototype.toBlob = original; };
      HTMLCanvasElement.prototype.toBlob = function(callback) { callback(null); };
    });
    await page.getByRole('button', { name: 'Preview Roadmap', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Roadmap', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Insert template', exact: true })).toBeEnabled();
    await expect(page.getByText('Preview unavailable', { exact: true })).toBeVisible();
    await page.evaluate(() => { (window as Window & { restoreGalleryPreview?: () => void }).restoreGalleryPreview!(); });
    expect(await templateGraph(page)).toEqual(before);
    await page.getByRole('button', { name: 'Back to templates', exact: true }).click();
    await expect(page.getByRole('searchbox', { name: 'Search templates', exact: true })).toHaveValue('ROAD');
    await page.getByRole('tab', { name: 'My templates', exact: true }).click();
    await expect(page.getByText('Private to you', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Clear search', exact: true }).click();
    await expect(page.getByText('No saved templates yet', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Close templates', exact: true }).click();
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'Built-in', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('searchbox', { name: 'Search templates', exact: true })).toHaveValue('');
    await expect(page.getByRole('img', { name: /^Template preview:/ })).toHaveCount(8);
    await page.screenshot({ path: '/tmp/dali-10-06-gallery-desktop.png' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: '/tmp/dali-10-06-gallery-narrow.png' });
    expect(await page.getByRole('dialog').evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  } finally { await identities.close(); await service.close(); }
});

test('@10-06 personal revision changes require fresh review and deletion preserves the board', async ({ browser, browserName, baseURL }) => {
  const service = await acceptanceService(baseURL!);
  const identities = await createIdentityContexts(browser, service.origin);
  try {
    const context = identities.contexts.owner;
    const account = (await (await context.request.get('/api/session')).json()).accountId;
    const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) };
    const created = await context.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic reviewed version' } });
    expect(created.status()).toBe(201); const descriptor = await created.json(); const board = descriptor.summary.id as string;
    const publication = await context.request.post('/api/templates', { headers, data: { operationId: randomUUID(), kind: 'create', name: 'Équipe 東京', sourceBoardId: board, sourceRevision: descriptor.revision, epoch: descriptor.recoveryEpoch, envelope: templateWireContent(builtinEnvelope('roadmap')!) } });
    expect(publication.status()).toBe(201); const id = (await publication.json()).templateId as string;
    service.database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board);
    const page = context.pages()[0]!; await page.goto(`/?board=${board}`); await expect(page.locator('affine-edgeless-root')).toBeVisible();
    const before = await templateGraph(page);
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
    await page.getByRole('tab', { name: 'My templates', exact: true }).click();
    await page.getByRole('searchbox', { name: 'Search templates', exact: true }).fill('éQUIPE');
    await expect(page.getByRole('button', { name: /^Preview / })).toHaveCount(1);
    await page.getByRole('button', { name: 'Preview Équipe 東京', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Insert template', exact: true })).toBeEnabled();
    service.database.prepare('UPDATE templates SET revision=revision+1 WHERE id=?').run(id);
    await page.getByRole('button', { name: 'Insert template', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'This template changed.' })).toBeVisible();
    expect(await templateGraph(page)).toEqual(before);
    await expect(page.getByRole('button', { name: 'Insert template', exact: true })).toBeEnabled();
    service.database.prepare('DELETE FROM templates WHERE id=?').run(id);
    const removedResponse = page.waitForResponse(response => new URL(response.url()).pathname === `/api/templates/${id}` && response.status() === 404);
    await page.getByRole('button', { name: 'Insert template', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Templates', exact: true })).toBeVisible();
    expect((await removedResponse).status()).toBe(404);
    await expect(page.getByRole('status').filter({ hasText: 'This template was removed.' })).toBeVisible();
    await expect(page.getByRole('searchbox', {name: 'Search templates'})).toBeFocused();
    const expectedConsole = 'owner: Failed to load resource: the server responded with a status of 404 (Not Found)';
    await expect.poll(() => identities.runtimeErrors.filter(message => message === expectedConsole)).toEqual(browserName === 'firefox' ? [] : [expectedConsole]);
    if (browserName !== 'firefox') identities.runtimeErrors.splice(identities.runtimeErrors.indexOf(expectedConsole), 1);
    expect(await templateGraph(page)).toEqual(before);
  } finally { await identities.close(); await service.close(); }
});
