import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import { templateGraph } from './templates-fixtures';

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
    await dialog.getByLabel('Board name', { exact: true }).fill('Synthetic independent roadmap');
    await dialog.getByRole('button', { name: 'Create board', exact: true }).click();
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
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
  } finally { await identities.close(); await service.close(); }
});
