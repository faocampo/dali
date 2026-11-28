import type { Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';
import { templateGraph } from './templates-fixtures';
import type { GfxController } from '@blocksuite/affine/std/gfx';

const workshopSets = [
  { group: 'creative', names: ['Brainstorm', 'Mood Board', 'Storyboard', 'Customer roles'] },
  { group: 'product', names: ['PMF: pains and gains', 'Assumptions and findings', 'Design sprint', 'Roadmap'] },
  { group: 'framework', names: ['Opportunity solution tree', 'Business Model Canvas', 'Double Diamond', 'Sprint planning', '4Ls retrospective'] },
];
for (const { group, names } of workshopSets) test(`@10-06 each ${group} workshop inserts an independent editable composition`, async ({ browser, baseURL }) => {
  const service = await acceptanceService(baseURL!);
  const identities = await createIdentityContexts(browser, service.origin);
  let failure: unknown;
  try {
    const context = identities.contexts.owner;
    const account = (await (await context.request.get('/api/session')).json()).accountId;
    const response = await context.request.post('/api/boards', { headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) }, data: { operationId: randomUUID(), title: 'Synthetic catalog' } });
    expect(response.status()).toBe(201);
    const board = (await response.json()).summary.id as string;
    service.database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board);
    const page = context.pages()[0]!;
    await page.goto(`/?board=${board}`);
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
    for (const name of names) {
      const before = await templateGraph(page);
      await page.getByRole('button', { name: 'Templates', exact: true }).click();
      await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
      await page.getByRole('button', { name: `Preview ${name}`, exact: true }).click();
      expect(await templateGraph(page)).toEqual(before);
      const responsePromise = page.waitForResponse(response => response.url().endsWith('/api/templates/insertions') && response.request().method() === 'POST');
      await page.getByRole('button', { name: 'Insert template', exact: true }).click();
      const insertion = await responsePromise;
      expect(insertion.status(), `${name}: ${await insertion.text()}`).toBe(201);
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect.poll(async () => (await templateGraph(page)).undo).toBe(before.undo + 1);
      await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
      if (name === 'Roadmap') await editRoadmap(page, (await insertion.json()).ids);
    }
    const final = await templateGraph(page);
    await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(final.blocks);
  } catch (error) { failure = error; throw error; } finally { try { await identities.close(); } catch (error) { if (!failure) throw error; console.error('Catalog cleanup also failed', error); } finally { await service.close(); } }
});

async function editRoadmap(page: Page, ids: string[]) {
  const select = async (kind: 'goal' | 'icon' | 'arrow') => page.locator('affine-edgeless-root').evaluate((element, { kind, ids }) => {
    const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
    const model = gfx.gfxElements.filter(item => ids.includes(item.id)).find(item => kind === 'arrow' ? 'type' in item && item.type === 'connector' : kind === 'icon' ? 'shapeType' in item && item.shapeType === 'ellipse' && item.elementBound.w === 24 : 'text' in item && String(item.text).includes('Goal: easier setup'))!;
    const bounds = model.elementBound;
    gfx.selection.set({ elements: [model.id], editing: false });
    gfx.viewport.setViewport(1, [bounds.x + bounds.w / 2, bounds.y + bounds.h / 2]);
    const [x, y] = gfx.viewport.toViewCoord(bounds.x + bounds.w / 2, bounds.y + bounds.h / 2);
    const rect = element.getBoundingClientRect();
    return { id: model.id, x: x + rect.x, y: y + rect.y };
  }, { kind, ids });
  const state = (id: string) => page.locator('affine-edgeless-root').evaluate((element, id) => {
    const model = (element as HTMLElement & { gfx: GfxController }).gfx.getElementById(id) as unknown as { text?: { toString(): string }; fillColor?: unknown; xywh: string; strokeWidth?: number };
    return { text: model.text?.toString(), color: JSON.stringify(model.fillColor), xywh: model.xywh, strokeWidth: model.strokeWidth };
  }, id);
  // Finish each native gesture before the helper selects another object.
  // Close menus through their trigger so a background click cannot start a new edit.
  const released = () => page.waitForResponse(response => response.url().endsWith('/live/release') && response.ok());
  const goal = await select('goal'); const goalBefore = await state(goal.id);
  await page.getByRole('button', { name: 'Color', exact: true }).click();
  const colorReleased = released();
  await page.getByRole('listbox', { name: 'Fill color', exact: true }).locator('edgeless-color-button').nth(3).click();
  await expect.poll(async () => (await state(goal.id)).color).not.toBe(goalBefore.color);
  await colorReleased;
  await page.getByRole('button', { name: 'Color', exact: true }).click();
  await expect(page.getByRole('listbox', { name: 'Fill color', exact: true })).toBeHidden();
  const goalPoint = await select('goal');
  await page.mouse.dblclick(goalPoint.x, goalPoint.y);
  await expect(page.locator('edgeless-shape-text-editor')).toHaveCount(1);
  await expect(page.locator('edgeless-shape-text-editor [contenteditable="true"]')).toBeFocused();
  expect(await page.locator('edgeless-shape-text-editor').evaluate(element => (element as HTMLElement & { element: { id: string } }).element.id)).toBe(goal.id);
  await page.keyboard.press('ControlOrMeta+a');
  await expect.poll(() => page.locator('edgeless-shape-text-editor').evaluate(element => (element as HTMLElement & { inlineEditor: { getInlineRange(): { index: number; length: number } | null } }).inlineEditor.getInlineRange())).toEqual({ index: 0, length: goalBefore.text!.length });
  await page.keyboard.insertText('Goal: easier setup — Café 東京');
  await expect.poll(async () => (await state(goal.id)).text).toBe('Goal: easier setup — Café 東京');
  const textReleased = released();
  await page.keyboard.press('Escape'); await textReleased;
  const moving = await select('goal'); const beforeMove = await state(goal.id);
  const moveReleased = released();
  await page.mouse.move(moving.x, moving.y); await page.mouse.down(); await page.mouse.move(moving.x + 40, moving.y + 30, { steps: 8 }); await page.mouse.up();
  await expect.poll(async () => (await state(goal.id)).xywh).not.toBe(beforeMove.xywh);
  await moveReleased;
  const icon = await select('icon'); const iconBefore = await state(icon.id);
  await page.getByRole('button', { name: 'Color', exact: true }).click();
  const iconReleased = released();
  await page.getByRole('listbox', { name: 'Fill color', exact: true }).locator('edgeless-color-button').nth(3).click();
  await expect.poll(async () => (await state(icon.id)).color).not.toBe(iconBefore.color);
  await iconReleased;
  await page.getByRole('button', { name: 'Color', exact: true }).click();
  await expect(page.getByRole('listbox', { name: 'Fill color', exact: true })).toBeHidden();
  const arrow = await select('arrow');
  await page.getByRole('button', { name: 'Stroke style', exact: true }).click();
  const arrowReleased = released();
  await page.getByRole('spinbutton', { name: 'Thickness', exact: true }).fill('4');
  await expect.poll(async () => (await state(arrow.id)).strokeWidth).toBe(4);
  await arrowReleased;
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
}
