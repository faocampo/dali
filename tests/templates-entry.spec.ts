import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';

for (const action of ['insert', 'capture'] as const) {
  test(`@10-12 ordinary new board supports template ${action} without a prior comment`, async ({ browser, baseURL }) => {
    const service = await acceptanceService(baseURL!);
    const identities = await createIdentityContexts(browser, service.origin);
    try {
      const page = identities.contexts.owner.pages()[0]!;
      await page.goto('/?library=1');
      await page.getByRole('button', { name: 'Create from template', exact: true }).click();
      await page.getByRole('button', { name: 'Preview Roadmap', exact: true }).click();
      const detail = page.getByRole('dialog', { name: 'Roadmap template', exact: true });
      await detail.getByLabel('Board name', { exact: true }).fill('Synthetic ordinary template board');
      await detail.getByRole('button', { name: 'Create board', exact: true }).click();
      await expect(page.locator('affine-edgeless-root')).toBeVisible();
      const boardId = new URL(page.url()).searchParams.get('board')!;
      expect(service.database.prepare('SELECT live_enabled FROM boards WHERE id=?').get(boardId)).toEqual({ live_enabled: 0 });
      if (action === 'insert') {
        await page.getByRole('button', { name: 'Templates', exact: true }).click();
        await page.getByRole('button', { name: 'Preview Roadmap', exact: true }).click();
        await expect(page.getByRole('button', { name: 'Insert template', exact: true })).toBeEnabled();
        await page.getByRole('button', { name: 'Insert template', exact: true }).click();
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
      } else {
        await page.getByRole('button', { name: 'Save as template', exact: true }).click();
        await page.getByRole('textbox', { name: 'Template name', exact: true }).fill('Synthetic ordinary capture');
        await expect(page.getByRole('button', { name: 'Save template', exact: true })).toBeEnabled();
        await page.getByRole('button', { name: 'Save template', exact: true }).click();
        await expect(page.getByRole('heading', { name: 'Template saved', exact: true })).toBeVisible();
        expect(service.database.prepare('SELECT count(*) AS n FROM templates WHERE name=?').get('Synthetic ordinary capture')).toEqual({ n: 1 });
      }
    } finally { await identities.close(); await service.close(); }
  });
}
