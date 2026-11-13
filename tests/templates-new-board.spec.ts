import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import { templateGraph } from './templates-fixtures';
import { publishProofTemplate, templateFidelity } from './templates-fixtures';
import { randomUUID } from 'node:crypto';
import { readRecoveryEpoch } from '../server/storage/recovery-state';

test('@10-07 creates a named private board from a reviewed built-in with baseline history', async ({ browser, baseURL }) => {
  const service = await acceptanceService(baseURL!);
  const identities = await createIdentityContexts(browser, service.origin);
  try {
    const page = identities.contexts.owner.pages()[0]!;
    await page.goto('/?library=1');
    await expect(page.getByRole('heading', { name: 'Your boards' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create from template', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Create from template', exact: true }).click();
    await page.getByRole('button', { name: 'Preview Roadmap', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Roadmap template', exact: true });
    await expect(dialog.getByLabel('Board name', { exact: true })).toHaveValue('Roadmap');
    await dialog.getByLabel('Board name', { exact: true }).fill('x'.repeat(201));
    await dialog.getByRole('button', { name: 'Create board', exact: true }).click();
    await expect(dialog.getByRole('alert')).toHaveText('Use a board name of 200 characters or fewer.');
    await expect(dialog.getByLabel('Board name', { exact: true })).toHaveValue('x'.repeat(201));
    await expect(dialog.getByLabel('Board name', { exact: true })).toBeFocused();
    await dialog.getByLabel('Board name', { exact: true }).fill('Synthetic independent roadmap');
    await dialog.getByRole('button', { name: 'Create board', exact: true }).click();
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Canvas: Synthetic independent roadmap', exact: true })).toBeFocused();
    const graph = await templateGraph(page);
    expect(JSON.stringify(graph.blocks)).toContain('Now');
    expect(graph.undo).toBe(0);
    const board = new URL(page.url()).searchParams.get('board')!;
    const row = service.database.prepare('SELECT title,owner_id FROM boards WHERE id=?').get(board) as { title: string; owner_id: string };
    expect(row.title).toBe('Synthetic independent roadmap');
    expect(service.database.prepare('SELECT count(*) AS n FROM board_grants WHERE board_id=?').get(board)).toEqual({ n: 0 });
    await page.reload();
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
    expect((await templateGraph(page)).blocks).toEqual(graph.blocks);
    expect((await templateGraph(page)).undo).toBe(0);
    await page.getByRole('button', { name: 'Add mind map', exact: true }).click();
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await templateGraph(page)).undo).toBe(1);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(graph.blocks);
  } finally { await identities.close(); await service.close(); }
});

test('@10-07 checks and fences an uncertain reservation before a fresh deliberate creation', async ({ browser, browserName, baseURL }) => {
  const service = await acceptanceService(baseURL!);
  const identities = await createIdentityContexts(browser, service.origin);
  try {
    const context = identities.contexts.owner, page = context.pages()[0]!;
    let original: Record<string, unknown> | undefined;
    await page.route('**/api/imports', async route => { original = route.request().postDataJSON(); await route.abort('failed'); });
    await page.goto('/?library=1');
    await page.getByRole('button', { name: 'Create from template', exact: true }).click();
    await page.getByRole('button', { name: 'Preview Roadmap', exact: true }).click();
    await page.getByRole('button', { name: 'Create board', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Check status', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Check status', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'This board was not created.' })).toBeVisible();
    const account = (await (await context.request.get('/api/session')).json()).accountId;
    const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) };
    const late = await context.request.post('/api/imports', { headers, data: original });
    expect(late.status()).toBe(200); expect((await late.json()).result.acknowledged).toBe(false);
    await page.unroute('**/api/imports');
    await page.getByRole('button', { name: 'Create board', exact: true }).click();
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
    expect(service.database.prepare('SELECT count(*) AS n FROM boards WHERE title=?').get('Roadmap')).toEqual({ n: 1 });
    const expected = 'owner: Failed to load resource: net::ERR_FAILED';
    expect(identities.runtimeErrors.filter(error => error === expected)).toHaveLength(browserName === 'chromium' ? 1 : 0);
    if (browserName === 'chromium') identities.runtimeErrors.splice(identities.runtimeErrors.indexOf(expected), 1);
  } finally { await identities.close(); await service.close(); }
});

test('@10-07 reconciles a lost personal-template creation response after refresh without another board', async ({ browser, browserName, baseURL }) => {
  const service = await acceptanceService(baseURL!);
  const identities = await createIdentityContexts(browser, service.origin);
  try {
    const context = identities.contexts.owner, page = context.pages()[0]!;
    const account = (await (await context.request.get('/api/session')).json()).accountId;
    const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) };
    const created = await context.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic capture source' } });
    expect(created.status()).toBe(201); const source = (await created.json()).summary.id;
    const template = await publishProofTemplate(page, source);
    await page.goto('/?library=1');
    await page.getByRole('button', { name: 'Create from template', exact: true }).click();
    await page.getByRole('tab', { name: 'My templates', exact: true }).click();
    await page.getByRole('button', { name: 'Preview Synthetic native composition', exact: true }).click();
    await page.getByRole('dialog').getByLabel('Board name', { exact: true }).fill('Synthetic recovered copy');
    let commits = 0;
    await page.route('**/api/imports/*/commit', async route => { commits++; await route.fetch(); await route.abort('failed'); });
    await page.getByRole('button', { name: 'Create board', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Check status', exact: true })).toBeVisible();
    expect(commits).toBe(1);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.reload();
    await page.getByRole('button', { name: 'Create from template', exact: true }).click();
    await page.getByRole('button', { name: 'Check status', exact: true }).click();
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
    const board = new URL(page.url()).searchParams.get('board')!;
    expect(service.database.prepare('SELECT count(*) AS n FROM boards WHERE title=?').get('Synthetic recovered copy')).toEqual({ n: 1 });
    expect(commits).toBe(1);
    const fidelity = await templateFidelity(page);
    expect(fidelity.brightness).toBe(20);
    const before = await templateGraph(page);
    service.database.prepare('DELETE FROM templates WHERE id=?').run(template.templateId);
    service.database.prepare('DELETE FROM boards WHERE id=?').run(source);
    for (const key of [fidelity.original, fidelity.processed]) expect((await context.request.get(`/api/boards/${board}/blobs/${encodeURIComponent(key)}`, { headers })).status()).toBe(200);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible();
    expect((await templateGraph(page)).blocks).toEqual(before.blocks);
    expect(await templateFidelity(page)).toEqual(fidelity);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const expected = 'owner: Failed to load resource: net::ERR_FAILED';
    expect(identities.runtimeErrors.filter(error => error === expected)).toHaveLength(browserName === 'chromium' ? 1 : 0);
    if (browserName === 'chromium') identities.runtimeErrors.splice(identities.runtimeErrors.indexOf(expected), 1);
  } finally { await identities.close(); await service.close(); }
});
