import type { Page } from '@playwright/test';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';
import { moveNativeShape } from './collaboration-fixtures';
import { assertLifetimeAcknowledged, templateGraph } from './templates-fixtures';

async function insert(page: Page, tool: string, choice: string, action: string, family?: string) {
  await page.getByRole('button', { name: tool, exact: true }).click();
  if (tool === 'Templates') await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
  const dialog = page.getByRole('dialog');
  if (family) await dialog.getByRole('tab', { name: family, exact: true }).click();
  await dialog.getByRole('button', { name: 'Preview ' + choice, exact: true }).click();
  const [result] = await Promise.all([
    page.waitForResponse(response => response.url().endsWith('/api/templates/insertions') && response.request().method() === 'POST'),
    dialog.getByRole('button', { name: action, exact: true }).click(),
  ]);
  expect(result.status(), choice + ' ' + await result.text()).toBe(201);
  await expect(dialog).toBeHidden();
  await assertLifetimeAcknowledged(page);
}

test('insert a swimlane handoff beside a discovery template and a workshop screen', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
  const page = board.pages.owner;
  try {
    await insert(page, 'Templates', 'Opportunity solution tree', 'Insert template');
    await insert(page, 'Mockups', 'Workshop registration', 'Insert screen');
    await page.reload();
    await page.locator('affine-edgeless-root').evaluate(element => {
      const viewport = (element as HTMLElement & { gfx: GfxController }).gfx.viewport;
      viewport.setViewport(0.5, [viewport.center.x, viewport.center.y]);
    });
    await insert(page, 'Diagrams', 'Design handoff', 'Insert example', 'Swimlanes');
    const names = ['More first-time pickups', 'Reserve your seat', 'Implement', 'Hand off'];
    const graph = async (viewer: Page) => JSON.stringify((await templateGraph(viewer)).blocks);
    for (const name of names) await expect.poll(() => graph(board.pages.editor)).toContain(name);
    await page.reload();
    for (const name of names) await expect.poll(() => graph(page)).toContain(name);
  } finally { await board.close(); }
});

test.describe('a peer changes the board during insertion', () => {
  test.use({ expectErrors: ['409 (Conflict)', '409 (conflict)'] });
  test('the original handoff is fenced and one deliberate retry adds it', async ({ browser, baseURL, page, pageErrors }, info) => {
    const board = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
    let resumeUpdates!: () => void;
    const incomingUpdates = new Promise<void>(resolve => { resumeUpdates = resolve; });
    try {
      // Keep this tab's live stream behind the editor's acknowledged move until
      // the retry reaches the server. The retry must fetch its own current baseline.
      await page.route('**/live/poll', async route => { await incomingUpdates; await route.continue(); });
      await page.context().addCookies(await board.contexts.owner.cookies());
      await page.goto(board.pages.owner.url());
      await page.getByRole('button', { name: 'Diagrams', exact: true }).click();
      const dialog = page.getByRole('dialog', { name: 'Diagrams', exact: true });
      await dialog.getByRole('tab', { name: 'Swimlanes', exact: true }).click();
      await dialog.getByRole('button', { name: 'Preview Design handoff', exact: true }).click();
      let writes = 0;
      let original: { operationId: string; ids: string[] } | undefined;
      const responses: number[] = [];
      await page.route('**/api/templates/insertions', async route => {
        writes++;
        if (writes === 1) {
          original = route.request().postDataJSON();
          await moveNativeShape(board.pages.editor, board.shapeIds[0]!, 48);
          await assertLifetimeAcknowledged(board.pages.editor);
        }
        const response = await route.fetch();
        responses.push(response.status());
        if (writes === 2) resumeUpdates();
        if (writes === 1) expect(await response.json()).toEqual({ code: 'TEMPLATE_BASELINE_CHANGED' });
        await route.fulfill({ response });
      });
      await dialog.getByRole('button', { name: 'Insert example', exact: true }).click();
      const retry = dialog.getByRole('button', { name: 'Try again', exact: true });
      await expect(retry).toBeEnabled();
      await expect(dialog.getByRole('status')).toContainText('The board changed before the item could be added.');
      await expect(dialog.getByRole('button', { name: 'Check status' })).toHaveCount(0);
      await dialog.locator('.diagram-recovery').screenshot({ path: info.outputPath('handoff-retry.png') });
      expect(writes).toBe(1);
      await expect(page.getByText('Template insertion was not confirmed.', { exact: false })).toHaveCount(0);
      const originalOutcome = board.service.database.prepare('SELECT result FROM operations WHERE operation_id=?').get(original!.operationId) as { result: string };
      expect(JSON.parse(originalOutcome.result)).toMatchObject({ acknowledged: false, code: 'TEMPLATE_NOT_APPLIED' });
      await retry.click();
      await expect(dialog).toBeHidden();
      expect(responses).toEqual([409, 201]);
      await expect.poll(async () => JSON.stringify((await templateGraph(board.pages.editor)).blocks)).toContain('Hand off');
      await assertLifetimeAcknowledged(board.pages.editor);
      await expect.poll(async () => (await templateGraph(page)).blocks).toEqual((await templateGraph(board.pages.editor)).blocks);
      const graph = JSON.stringify((await templateGraph(page)).blocks);
      for (const id of original!.ids) expect(graph).not.toContain(id);
      expect(graph).toContain('Hand off');
      expect(pageErrors.filter(message => message.toLowerCase().includes('409 (conflict)')).length).toBeLessThanOrEqual(1);
    } finally {
      resumeUpdates();
      await page.unrouteAll({ behavior: 'wait' });
      await page.close();
      await board.close();
    }
  });
});
