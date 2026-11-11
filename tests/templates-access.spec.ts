import { test, expect } from './fixtures';
import { setupTemplateRecovery } from './templates-fixtures';

test('@10-09 write downgrade preserves the authorized unsent capture and name read-only', async ({ browser, baseURL }) => {
  const h = await setupTemplateRecovery(browser, baseURL!);
  try {
    const page = h.pages.editor;
    await page.getByRole('button', { name: 'Save as template', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Save board as template' });
    await expect(dialog.getByRole('button', { name: 'Save template', exact: true })).toBeEnabled();
    await dialog.getByLabel('Template name', { exact: true }).fill('Authorized memory draft');
    const preview = dialog.getByRole('img', { name: /Captured template preview/ });
    await expect(preview).toBeVisible();
    const url = await preview.getAttribute('src');
    h.service.database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(h.boardId, h.accounts.editor);
    await expect(page.getByRole('button', { name: 'Save as template', exact: true })).toHaveCount(0);
    await expect(dialog, 'read authority retains the open authorized capture').toBeVisible();
    await expect(dialog.getByLabel('Template name', { exact: true })).toHaveValue('Authorized memory draft');
    await expect(preview).toHaveAttribute('src', url!);
    await expect(dialog.getByRole('button', { name: 'Save template', exact: true })).toBeDisabled();
  } finally { await h.close(); }
});
