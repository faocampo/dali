import type { Page } from '@playwright/test';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import type { GroupElementModel } from '@blocksuite/affine/model';
import { test, expect } from './fixtures';
import { setupMockupBoard, mockupPoint } from './mockups-fixtures';
import { assertLifetimeAcknowledged } from './templates-fixtures';

function componentGeometry(page: Page) {
  return page.locator('affine-edgeless-root').evaluate(element => {
    const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
    const group = gfx.gfxElements.find((model): model is GroupElementModel => 'type' in model && model.type === 'group');
    if (!group) throw new Error('Component group unavailable');
    return group.childElements.map(part => ({
      id: part.id, x: part.x, y: part.y, w: part.w, h: part.h, label: 'text' in part ? String(part.text) : '',
    })).sort((a, b) => a.id.localeCompare(b.id));
  });
}

const components = [
  { name: 'Toggle switch', label: 'Push notifications', detailWidth: 22, parts: 3 },
  { name: 'Date picker', label: 'Friday, June 12', detailWidth: 23, parts: 5 },
];

for (const component of components) test(`${component.name} moves as one component after insertion and after reselection`, async ({ browser, baseURL }) => {
  const { page, peer, service, identities } = await setupMockupBoard(browser, baseURL!);
  try {
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await dialog.getByRole('tab', { name: 'Components' }).click();
    await dialog.getByRole('searchbox', { name: 'Search mockups' }).fill(component.name);
    await dialog.getByRole('button', { name: `Preview ${component.name}` }).click();
    await dialog.getByRole('button', { name: 'Add component' }).click();
    await expect(dialog).toBeHidden();
    await assertLifetimeAcknowledged(page);

    for (const grip of ['label', 'detail'] as const) {
      const reselect = grip === 'detail';
      if (reselect) await page.keyboard.press('Escape');
      const before = await componentGeometry(page);
      expect(before).toHaveLength(component.parts);
      const start = before.find(part => reselect ? part.w === component.detailWidth : part.label === component.label)!;
      const distance = reselect ? -165 : 140;
      const point = await mockupPoint(page, start.id);
      await page.mouse.move(point.x, point.y);
      const reserved = page.waitForResponse(response => response.url().endsWith('/live/reserve') && response.ok());
      await page.mouse.down();
      expect((await reserved).request().postDataJSON().objectIds).toEqual(expect.arrayContaining(before.map(part => part.id)));
      await expect(page.getByRole('status').filter({ hasText: 'Waiting for editing access' })).toBeHidden();
      await page.mouse.move(point.x + 35, point.y + distance, { steps: 12 });
      await page.mouse.up();
      const after = await componentGeometry(page);
      const moved = after.find(part => part.id === start.id)!;
      const dx = moved.x - start.x, dy = moved.y - start.y;
      expect(dy * Math.sign(distance), `substantial drag by the ${grip}`).toBeGreaterThan(60);
      expect(after).toEqual(before.map(part => ({ ...part, x: part.x + dx, y: part.y + dy })));
      await assertLifetimeAcknowledged(page);
      await expect.poll(() => componentGeometry(peer)).toEqual(after);
      if (reselect) {
        await page.getByRole('button', { name: 'Undo', exact: true }).click();
        await expect.poll(() => componentGeometry(page)).toEqual(before);
        await assertLifetimeAcknowledged(page);
        await page.getByRole('button', { name: 'Redo', exact: true }).click();
        await expect.poll(() => componentGeometry(page)).toEqual(after);
        await assertLifetimeAcknowledged(page);
        await peer.reload();
        await expect.poll(() => componentGeometry(peer)).toEqual(after);
      }
    }
  } finally {
    try { await identities.close(); } finally { await service.close(); }
  }
});
