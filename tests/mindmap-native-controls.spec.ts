import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import type { MindmapElementModel, ShapeElementModel } from '@blocksuite/affine/model';
import type { Page } from '@playwright/test';

const read = (page: Page) => page.locator('affine-edgeless-root').evaluate(element => {
  const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
  const map = gfx.surface!.elementModels.find(model => model.type === 'mindmap') as MindmapElementModel | undefined;
  return map ? [...map.children].map(([id, detail]) => {
    const shape = gfx.getElementById(id) as ShapeElementModel;
    return { id, parent: detail.parent ?? null, text: shape.text?.toString(), size: shape.fontSize, weight: shape.fontWeight, width: shape.w, height: shape.h };
  }) : [];
});

test('live mind-map perimeter child/sibling controls and selected-node typography remain editable', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'viewer']);
  try {
    const { owner, viewer } = h.pages;
    await owner.getByRole('button', { name: 'Add mind map', exact: true }).click();
    await expect.poll(() => owner.evaluate(() => window.getSelection()?.toString())).toBe('Central topic');
    await owner.keyboard.type('Root'); await owner.keyboard.press('Enter');
    await expect.poll(() => read(owner)).toHaveLength(1);
    const root = (await read(owner))[0]!;
    const arrows = owner.locator('.edgeless-auto-complete-arrow-wrapper.mindmap .edgeless-auto-complete-arrow');
    await arrows.first().click();
    await expect.poll(async () => ({ selection: await owner.evaluate(() => window.getSelection()?.toString()), count: (await read(owner)).length, alerts: await owner.getByRole('alert').allTextContents() })).toMatchObject({ selection: 'New topic', count: 2 });
    await owner.keyboard.type('First child'); await owner.keyboard.press('Enter');
    await expect.poll(() => read(owner)).toHaveLength(2);
    const originalChild = (await read(owner)).find(node => node.text === 'First child')!;
    const toolbar = owner.locator('editor-toolbar');
    await expect(toolbar.getByRole('combobox', { name: 'Font', exact: true })).toBeVisible();
    await toolbar.getByRole('spinbutton', { name: 'Font size', exact: true }).fill('32');
    await toolbar.getByRole('spinbutton', { name: 'Font size', exact: true }).press('Tab');
    await expect.poll(async () => (await read(owner)).find(node => node.text === 'First child')?.size).toBe(32);
    await toolbar.getByRole('combobox', { name: 'Font style', exact: true }).selectOption('700:normal');
    await expect.poll(async () => (await read(owner)).find(node => node.text === 'First child')?.weight).toBe('700');
    await expect.poll(async () => (await read(owner)).find(node => node.text === 'First child')!.width).toBeGreaterThan(originalChild.width);
    await owner.screenshot({ path: '.gsd/mindmap-native-typography.png' });
    await expect(arrows).toHaveCount(2);
    await arrows.last().click();
    await expect.poll(async () => ({ selection: await owner.evaluate(() => window.getSelection()?.toString()), count: (await read(owner)).length, alerts: await owner.getByRole('alert').allTextContents() })).toMatchObject({ selection: 'New topic', count: 3 });
    await owner.keyboard.type('Sibling'); await owner.keyboard.press('Enter');
    await expect.poll(() => read(owner)).toHaveLength(3);
    const nodes = await read(owner);
    expect(nodes.find(node => node.text === 'First child')).toMatchObject({ parent: root.id, size: 32, weight: '700' });
    expect(nodes.find(node => node.text === 'Sibling')).toMatchObject({ parent: root.id, size: 32, weight: '700' });
    const content = nodes.map(({ width: _width, height: _height, ...node }) => node);
    const readContent = async (page: Page) => (await read(page)).map(({ width: _width, height: _height, ...node }) => node);
    await expect.poll(() => readContent(viewer)).toEqual(content);
    await h.open(owner);
    await expect.poll(() => readContent(owner)).toEqual(content);
    for (const restored of await read(owner)) {
      const before = nodes.find(node => node.id === restored.id)!;
      expect(Math.abs(restored.width - before.width)).toBeLessThanOrEqual(1);
      expect(Math.abs(restored.height - before.height)).toBeLessThanOrEqual(1);
    }
  } finally { await h.close(); }
});
