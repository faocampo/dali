import { test, expect } from './fixtures';
import { setupMockupBoard, mockupFrames, selectMockupFrame } from './mockups-fixtures';
import { assertLifetimeAcknowledged, templateGraph, observeTemplateGraph, templateEmissions } from './templates-fixtures';

test('@11-04-target Button insertion appends screen roots atomically and has one Undo and Redo', async ({ browser, baseURL }) => {
  const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown;
  try {
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await dialog.getByRole('button', { name: 'Preview Blank Desktop', exact: true }).click();
    await dialog.getByRole('button', { name: 'Insert screen', exact: true }).click();
    await expect(dialog).toHaveCount(0); await assertLifetimeAcknowledged(page);
    const frame = (await mockupFrames(page))[0]!;
    await selectMockupFrame(page, frame.id);
    const before = await templateGraph(page);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(before.blocks);
    await observeTemplateGraph(page); await observeTemplateGraph(peer);
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    await dialog.getByRole('tab', { name: 'Components', exact: true }).click();
    await dialog.getByRole('button', { name: 'Preview Button', exact: true }).click();
    await expect(dialog.getByText('Destination: Blank Desktop', { exact: true })).toBeVisible();
    const add = dialog.getByRole('button', { name: 'Add component', exact: true });
    await expect(dialog.getByRole('img', { name: 'Button preview', exact: true })).toBeVisible();
    await expect(add).toBeEnabled();
    const response = page.waitForResponse(value => value.url().endsWith('/api/templates/insertions') && value.request().method() === 'POST');
    await add.click();
    const inserted = await response;
    expect(inserted.status(), await inserted.text()).toBe(201);
    await expect.poll(async () => await dialog.count() ? await dialog.innerText() : 'closed', { message: 'Target insertion completes without gallery error' }).toBe('closed');
    await assertLifetimeAcknowledged(page);
    const after = await templateGraph(page);
    expect((await mockupFrames(page))[0]!.children).toHaveLength(1);
    expect(after.undo).toBe(before.undo + 1);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(after.blocks);
    expect(await templateEmissions(page)).toEqual([after.blocks]);
    expect(await templateEmissions(peer)).toEqual([after.blocks]);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(before.blocks);
    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(after.blocks);
    await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(after.blocks);
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});
