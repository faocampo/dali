import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import type { MindmapElementModel, ShapeElementModel } from '@blocksuite/affine/model';
import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';

async function topics(page: Page) {
  return page.locator('affine-edgeless-root').evaluate(element => {
    const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
    const map = gfx.surface!.elementModels.find(model => model.type === 'mindmap') as MindmapElementModel;
    return [...map.children].map(([id, detail]) => {
      const shape = gfx.getElementById(id) as ShapeElementModel;
      return { id, ...detail, text: shape.text?.toString(), xywh: shape.xywh };
    }).sort((a, b) => a.id.localeCompare(b.id));
  });
}
async function edit(page: Page, id: string) {
  const point = await page.locator('affine-edgeless-root').evaluate((element, id) => {
    const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
    const model = gfx.getElementById(id) as ShapeElementModel;
    const [x, y] = gfx.viewport.toViewCoord(model.x + model.w / 2, model.y + model.h / 2);
    const box = element.closest('.affine-edgeless-viewport')!.getBoundingClientRect();
    return { x: x + box.left, y: y + box.top };
  }, id);
  await page.mouse.dblclick(point.x, point.y);
  await expect(page.locator('edgeless-shape-text-editor [contenteditable=true]')).toBeFocused();
  await page.keyboard.press('ControlOrMeta+a');
}

for (const scenario of ['text', 'reparent'] as const) test(`@05-08-01 native mind-map ${scenario} preserves concurrent editing`, async ({ browser, baseURL }) => {
  const service = await acceptanceService(baseURL!);
  const actors = await createIdentityContexts(browser, service.origin);
  let failure: unknown;
  try {
    const owner = actors.contexts.owner.pages()[0]!;
    const editor = actors.contexts.editor.pages()[0]!;
    const account = (await (await owner.request.get('/api/session')).json()).accountId;
    const editorAccount = (await (await editor.request.get('/api/session')).json()).accountId;
    const created = await owner.request.post('/api/boards', {
      headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) },
      data: { operationId: randomUUID(), title: 'Synthetic concurrent mind map' },
    });
    expect(created.status()).toBe(201);
    const board = (await created.json()).summary.id;
    service.database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board, editorAccount, 'editor');
    await owner.goto(`/?board=${board}`);
    await expect(owner.locator('affine-edgeless-root')).toBeVisible();
    const ids = await owner.locator('affine-edgeless-root').evaluate(element => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const id = gfx.surface!.addElement({ type: 'mindmap', layoutType: 0, style: 1 });
      const map = gfx.surface!.getElementById(id) as MindmapElementModel;
      const root = map.addNode(null, undefined, 'after', { text: 'Central topic', xywh: '[0,0,160,50]' });
      const left = map.addNode(root, undefined, 'after', { text: 'First branch' });
      const right = map.addNode(root, left, 'after', { text: 'Second branch' });
      map.buildTree(); map.layout();
      return { root, left, right };
    });
    await expect(owner.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await owner.goto('/');
    service.database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board);
    for (const page of [owner, editor]) {
      await page.goto(`/?board=${board}`);
      await expect(page.locator('affine-edgeless-root')).toBeVisible();
    }
    const before = await topics(owner);
    if (scenario === 'reparent') {
      const network: unknown[] = [];
      owner.on('response', async response => {
        if (/\/live\/(reserve|release)$|\/push$/.test(response.url())) network.push({ route: response.url().split('/').at(-1), status: response.status(), request: response.url().endsWith('/reserve') ? response.request().postDataJSON() : undefined });
      });
      await edit(editor, ids.right);
      const drag = async () => {
        const points = await owner.locator('affine-edgeless-root').evaluate((element, ids) => {
          const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
          const box = element.closest('.affine-edgeless-viewport')!.getBoundingClientRect();
          return [ids.left, ids.right].map(id => {
            const model = gfx.getElementById(id) as ShapeElementModel;
            const [x, y] = gfx.viewport.toViewCoord(model.x + model.w * .8, model.y + model.h / 2);
            return { x: x + box.left, y: y + box.top };
          });
        }, ids);
        await owner.mouse.move(points[0]!.x, points[0]!.y); await owner.mouse.down();
        await owner.mouse.move(points[1]!.x, points[1]!.y, { steps: 8 }); await owner.mouse.up();
      };
      await drag();
      await expect(owner.getByRole('status').filter({ hasText: 'is editing this object' })).toBeVisible();
      expect((await topics(owner)).map(({ id, parent }) => ({ id, parent }))).toEqual(before.map(({ id, parent }) => ({ id, parent })));
      const release = editor.waitForResponse(response => response.url().endsWith('/live/release') && response.ok());
      const arranged = editor.waitForResponse(response => response.url().endsWith('/live/reserve') && response.ok());
      await editor.keyboard.press('Enter'); await release;
      const layout = await arranged; const layoutToken = (await layout.json()).token;
      await editor.waitForResponse(response => response.url().endsWith('/live/release') && response.ok() && response.request().postDataJSON().token === layoutToken);
      await drag();
      try {
        for (const page of [owner, editor]) await expect.poll(async () => (await topics(page)).find(topic => topic.id === ids.left)?.parent).toBe(ids.right);
      } catch (error) {
        console.log(JSON.stringify({ ids, network, topics: await topics(owner), status: await owner.getByRole('status').allTextContents(), errors: actors.runtimeErrors }));
        throw error;
      }
      const final = await topics(owner);
      await owner.reload(); await expect.poll(() => topics(owner)).toEqual(final);
      expect(actors.runtimeErrors).toEqual(['owner: Failed to load resource: the server responded with a status of 409 (Conflict)']);
      actors.runtimeErrors.length = 0;
      return;
    }
    await edit(owner, ids.left);
    await edit(editor, ids.right);
    await owner.keyboard.type('A much longer first branch title');
    await owner.keyboard.press('Shift+Enter');
    await owner.keyboard.type('A second line');
    await editor.keyboard.type('Independent second branch');
    await expect.poll(async () => (await topics(editor)).find(topic => topic.id === ids.left)?.text).toBe('A much longer first branch title\nA second line');
    await expect.poll(async () => (await topics(owner)).find(topic => topic.id === ids.right)?.text).toBe('Independent second branch');
    const position = (xywh: string) => JSON.parse(xywh).slice(0, 2);
    for (const page of [owner, editor]) for (const topic of await topics(page)) {
      expect(position(topic.xywh)).toEqual(position(before.find(value => value.id === topic.id)!.xywh));
    }
    await owner.keyboard.press('Enter');
    await editor.keyboard.press('Enter');
    for (const page of [owner, editor]) await expect(page.locator('edgeless-shape-text-editor')).toHaveCount(0);
    await expect.poll(async () => position((await topics(owner)).find(topic => topic.id === ids.right)!.xywh)).not.toEqual(position(before.find(topic => topic.id === ids.right)!.xywh));
    await expect.poll(() => topics(editor)).toEqual(await topics(owner));
    const final = await topics(owner);
    for (const page of [owner, editor]) {
      await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
      await page.reload(); await expect.poll(() => topics(page)).toEqual(final);
    }
    expect(actors.runtimeErrors).toEqual([]);
  } catch (error) { failure = error; throw error; }
  finally { try { await actors.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});
