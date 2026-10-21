import { test, expect } from './fixtures';
import { setupFollowBoard, setNativeCamera, fullscreen, follow, readNativeCamera, expectCameraCenter } from './follow-me-fixtures';
import { shapeBounds, moveNativeShape } from './collaboration-fixtures';
import type { ShapeElementModel } from '@blocksuite/affine/model';
import type { GfxController } from '@blocksuite/affine/std/gfx';

test('review: dragging past nearby shapes stays attached to the pointer at each zoom', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!);
  try {
    const { owner } = h.pages;
    for (const zoom of [1, .2, 2]) {
      await setNativeCamera(owner, 280, 160, zoom);
      const start = await owner.locator('affine-edgeless-root').evaluate((element, id) => {
        const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
        const model = gfx.getElementById(id) as ShapeElementModel;
        const bound = model.elementBound, rect = element.getBoundingClientRect();
        const [x, y] = gfx.viewport.toViewCoord(bound.center[0], bound.center[1]);
        return { x: x + rect.left, y: y + rect.top };
      }, h.shapeIds[0]!);
      await owner.mouse.move(start.x, start.y);
      await Promise.all([owner.waitForResponse(r => r.url().endsWith('/live/reserve') && r.ok()), owner.mouse.down()]);
      // Cross the adjacent object's edges and center, then pull away again.
      for (const [dx, dy] of [[30, 5], [75, 12], [155, 5], [220, 31], [40, 46], [30, 3], [0, 0]]) {
        const bypass = dy === 3;
        if (bypass) await owner.keyboard.down('Alt');
        const x = start.x + dx!, y = start.y + dy!;
        await owner.mouse.move(x, y, { steps: 5 });
        await expect.poll(async () => owner.locator('affine-edgeless-root').evaluate((element, { id, x, y }) => {
          const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
          const bound = (gfx.getElementById(id) as ShapeElementModel).elementBound, rect = element.getBoundingClientRect();
          const [cx, cy] = gfx.viewport.toViewCoord(bound.center[0], bound.center[1]);
          return Math.max(Math.abs(cx + rect.left - x), Math.abs(cy + rect.top - y));
        }, { id: h.shapeIds[0]!, x, y })).toBeLessThanOrEqual(bypass ? .5 : 4.5);
        if (bypass) await owner.keyboard.up('Alt');
      }
      await owner.mouse.up();
      await expect(owner.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    }
  } finally { await h.close(); }
});

test('review: presenter shape edits are acknowledged and visible to joined viewers', async ({ browser, baseURL }, testInfo) => {
  const h = await setupFollowBoard(browser, baseURL!);
  try {
    const { owner, viewer } = h.pages;
    const id = h.shapeIds[0]!, before = await shapeBounds(owner, id);
    await owner.getByRole('button', { name: 'Start presenting', exact: true }).click();
    await expect.poll(() => fullscreen(owner)).toBe(true);
    await viewer.getByRole('button', { name: 'Join', exact: true }).click();
    await expect(viewer.getByRole('button', { name: 'Leave presentation', exact: true })).toBeVisible();
    await expect(owner.locator('.presentation-fullscreen .participant-followers')).toHaveText('1');
    await owner.screenshot({ path: testInfo.outputPath('presenter.png') });
    await viewer.screenshot({ path: testInfo.outputPath('joined-viewer.png') });
    await moveNativeShape(owner, id, 100, 65);
    const moved = await shapeBounds(owner, id);
    expect(moved).not.toBe(before);
    await expect.poll(() => shapeBounds(viewer, id)).toBe(moved);
    await owner.mouse.move(700, 600); await owner.mouse.wheel(120, 80);
    const camera = await readNativeCamera(owner);
    await expectCameraCenter(viewer, Math.round(camera.centerX), Math.round(camera.centerY));
    await owner.getByRole('button', { name: 'Stop presenting', exact: true }).click();
    await expect(owner.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await viewer.reload();
    await expect.poll(() => shapeBounds(viewer, id)).toBe(moved);
  } finally { await h.close(); }
});

test('review: editing beside other shapes while following keeps the drag attached', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor', 'viewer']);
  try {
    const { owner, editor, viewer } = h.pages;
    await setNativeCamera(owner, 280, 160, .2);
    await follow(editor, 'Synthetic Owner'); await expectCameraCenter(editor, 280, 160);
    const before = JSON.parse(await shapeBounds(editor, h.shapeIds[0]!)) as number[];
    const camera = await readNativeCamera(editor);
    await moveNativeShape(editor, h.shapeIds[0]!, 83, 3);
    const after = await shapeBounds(editor, h.shapeIds[0]!);
    const xy = JSON.parse(after) as number[];
    expect(Math.abs((xy[0]! - before[0]!) * camera.zoom - 83)).toBeLessThanOrEqual(4.5);
    expect(Math.abs((xy[1]! - before[1]!) * camera.zoom - 3)).toBeLessThanOrEqual(4.5);
    await expect.poll(() => shapeBounds(viewer, h.shapeIds[0]!)).toBe(after);
    await expect(editor.getByRole('button', { name: 'Stop following', exact: true })).toBeVisible();
  } finally { await h.close(); }
});

test('review: distinct avatars show followed person and deduplicated follower counts', async ({ browser, baseURL }, testInfo) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor', 'viewer']);
  try {
    const { owner, editor, viewer } = h.pages;
    await expect(owner.locator('.participants-avatars .participant-avatar')).toHaveCount(2);
    await expect(owner.locator('.board-account__avatar')).toHaveCount(1);
    await expect(owner.locator('.board-account__name')).toHaveCount(0);
    await expect(owner.getByRole('button', { name: /^People on this board/ })).toHaveCount(0);
    await expect(owner.getByRole('button', { name: /more participants$/ })).toHaveCount(0);
    await follow(viewer, 'Synthetic Owner'); await follow(editor, 'Synthetic Owner');
    await expect(owner.locator('.board-account .participant-followers')).toHaveText('2');
    await owner.screenshot({ path: testInfo.outputPath('followers.png') });
    await expect(viewer.locator('.participant-eye')).toHaveCount(1);
    await expect(viewer.locator('.follow-status')).toHaveCount(0);
    for (const width of [1280, 390]) {
      await viewer.setViewportSize({ width, height: 900 });
      const active = viewer.getByRole('button', { name: 'Stop following', exact: true });
      await expect(active).toBeVisible(); await active.focus(); await expect(active).toBeFocused();
      await expect(active).toHaveAccessibleDescription(/Following Synthetic Owner/); await active.hover();
      await expect(active.getByRole('tooltip')).toContainText('Following Synthetic Owner');
      const tip = (await active.getByRole('tooltip').boundingBox())!;
      expect(tip.x).toBeGreaterThanOrEqual(16); expect(tip.x + tip.width).toBeLessThanOrEqual(width - 16);
      expect(await viewer.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await viewer.screenshot({ path: testInfo.outputPath(`following-${width}.png`) });
    }
    await viewer.getByRole('button', { name: 'Stop following', exact: true }).click();
    await expect(owner.locator('.board-account .participant-followers')).toHaveText('1');
    await expect(viewer.getByRole('button', { name: 'Follow Synthetic Owner', exact: true })).toBeFocused();
    await editor.goto('/'); await expect(owner.locator('.board-account .participant-followers')).toHaveCount(0);
    await owner.screenshot({ path: testInfo.outputPath('header.png') });
    await follow(viewer, 'Synthetic Owner');
    await viewer.route('**/live/presence', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{' }));
    await viewer.mouse.move(200, 400);
    await expect(viewer.getByRole('button', { name: 'Retry presence', exact: true })).toBeVisible();
    await viewer.getByRole('button', { name: 'Stop following', exact: true }).click();
    await expect(viewer.getByRole('button', { name: 'Retry presence', exact: true })).toBeFocused();
  } finally { await h.close(); }
});
