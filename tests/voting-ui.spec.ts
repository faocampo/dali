import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import * as Y from 'yjs';
import type { MindmapElementModel } from '@blocksuite/affine/model';
import { follow, readNativeCamera } from './follow-me-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';
import { moveNativeShape, shapeBounds } from './collaboration-fixtures';

test('@09-10 locate refuses implicit follow exit', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
  try {
    const page = h.pages.owner;
    page.setDefaultTimeout(10000);
    await selectCards(h, ['Synthetic followed card']);
    await follow(page, 'Synthetic Editor');
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    const before = await readNativeCamera(page);
    await test.step('Request locate while following', () => page.getByRole('button', { name: 'Locate card: Synthetic followed card', exact: true }).click());
    await expect(page.getByText('Stop following to locate this card.', { exact: true })).toBeVisible();
    expect(await readNativeCamera(page)).toEqual(before);
    await test.step('Explicitly stop following before locate', () => page.getByRole('region', { name: 'Voting controls' }).getByRole('button', { name: 'Stop following', exact: true }).click());
    await expect(page.getByText('Stop following to locate this card.', { exact: true })).toHaveCount(0);
  } finally { await h.close(); }
});

test('@09-10 locate reveals a collapsed native topic without shared writes and cleans up on close', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
  try {
    const page = h.pages.owner;
    await page.goto('/'); await h.pages.editor.goto('/');
    h.service.database.prepare('UPDATE boards SET live_enabled=0 WHERE id=?').run(h.boardId);
    await h.open(page);
    await page.getByRole('button', { name: 'Add mind map', exact: true }).click(); await page.keyboard.press('Escape');
    const ids = await page.locator('affine-edgeless-root').evaluate(element => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const map = gfx.surface!.elementModels.find(model => model.type === 'mindmap') as MindmapElementModel;
      const branch = map.addNode(map.tree.id, undefined, 'after', { text: 'Synthetic ancestor' });
      const leaf = map.addNode(branch, undefined, 'after', { text: 'Synthetic hidden vote' }); map.layout();
      gfx.selection.set({ elements: [leaf], editing: false });
      return { map: map.id, branch, leaf };
    });
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await page.goto('/');
    h.service.database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(h.boardId);
    await h.open(page); await h.open(h.pages.editor);
    await page.locator('affine-edgeless-root').evaluate((element, id) => { (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: [id], editing: false }); }, ids.leaf);
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Invite Synthetic Owner' }).check();
    await page.getByRole('button', { name: 'Start voting', exact: true }).click();
    await page.getByRole('button', { name: 'Join voting', exact: true }).click();
    await page.locator('affine-edgeless-root').evaluate((element, ids) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const map = gfx.getElementById(ids.map) as MindmapElementModel;
      map.toggleCollapse(map.getNode(ids.branch)!, { layout: false });
    }, ids);
    await expect(page.locator(`[data-voting-badge="${ids.leaf}"]`)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    const binding = h.service.database.prepare('SELECT content_doc_id FROM boards WHERE id=?').get(h.boardId) as { content_doc_id: string };
    const stored = () => (h.service.database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(binding.content_doc_id) as { update_bytes: Buffer }).update_bytes;
    const before = Buffer.from(stored());
    const documentBefore = await page.locator('affine-edgeless-root').evaluate(element => JSON.stringify((element as HTMLElement & { gfx: GfxController }).gfx.doc.spaceDoc.toJSON()));
    await page.getByRole('button', { name: 'Locate card: Synthetic hidden vote', exact: true }).click();
    await expect(page.locator(`[data-voting-badge="${ids.leaf}"]`)).toBeVisible();
    expect(await page.locator('affine-edgeless-root').evaluate((element, id) => (element as HTMLElement & { gfx: GfxController }).gfx.surface!.getElementById(id)!.hidden, ids.leaf)).toBe(false);
    expect(await page.locator('affine-edgeless-root').evaluate(element => JSON.stringify((element as HTMLElement & { gfx: GfxController }).gfx.doc.spaceDoc.toJSON()))).toBe(documentBefore);
    expect(stored()).toEqual(before);
    const peer = h.pages.editor;
    const toggle = () => peer.locator('affine-edgeless-root').evaluate((element, ids) => { const map = (element as HTMLElement & { gfx: GfxController }).gfx.getElementById(ids.map) as MindmapElementModel; map.toggleCollapse(map.getNode(ids.branch)!, { layout: false }); }, ids);
    await expect.poll(() => peer.locator('affine-edgeless-root').evaluate((element, ids) => ((element as HTMLElement & { gfx: GfxController }).gfx.getElementById(ids.map) as MindmapElementModel).children.get(ids.branch)?.collapsed, ids)).toBe(true);
    await toggle();
    await expect.poll(() => page.locator('affine-edgeless-root').evaluate((element, id) => Object.hasOwn((element as HTMLElement & { gfx: GfxController }).gfx.surface!.getElementById(id)!, 'hidden'), ids.leaf)).toBe(false);
    await expect.poll(() => peer.locator('affine-edgeless-root').evaluate((element, ids) => ((element as HTMLElement & { gfx: GfxController }).gfx.getElementById(ids.map) as MindmapElementModel).children.get(ids.branch)?.collapsed, ids)).toBe(false);
    await toggle();
    await expect.poll(() => page.locator('affine-edgeless-root').evaluate((element, ids) => ((element as HTMLElement & { gfx: GfxController }).gfx.getElementById(ids.map) as MindmapElementModel).children.get(ids.branch)?.collapsed, ids)).toBe(true);
    await page.getByRole('button', { name: 'Locate card: Synthetic hidden vote', exact: true }).click();
    await expect(page.locator(`[data-voting-badge="${ids.leaf}"]`)).toBeVisible();
    await page.getByRole('button', { name: 'Close voting controls', exact: true }).click();
    expect(await page.locator('affine-edgeless-root').evaluate((element, id) => (element as HTMLElement & { gfx: GfxController }).gfx.surface!.getElementById(id)!.hidden, ids.leaf)).toBe(true);
    expect(await page.locator('affine-edgeless-root').evaluate((element, id) => Object.hasOwn((element as HTMLElement & { gfx: GfxController }).gfx.surface!.getElementById(id)!, 'hidden'), ids.leaf)).toBe(false);
  } finally { await h.close(); }
});

test('@09-10 recipient and observer overlays reveal only final aggregate totals and clear on read loss', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor', 'viewer']);
  try {
    await h.expectBoardReadRevocation(h.pages.viewer);
    await selectCards(h, ['Synthetic private card']);
    for (const role of ['editor', 'viewer'] as const) await h.open(h.pages[role]);
    const owner = h.pages.owner;
    await owner.getByRole('button', { name: 'Voting', exact: true }).click();
    for (const name of ['Synthetic Owner', 'Synthetic Editor']) await owner.getByRole('checkbox', { name: `Invite ${name}`, exact: true }).check();
    await owner.getByRole('button', { name: 'Start voting', exact: true }).click();
    await owner.getByRole('button', { name: 'Join voting', exact: true }).click();
    await owner.getByRole('button', { name: 'Add vote: Synthetic private card', exact: true }).click();
    for (const role of ['editor', 'viewer'] as const) await h.pages[role].getByRole('button', { name: 'Voting', exact: true }).click();
    await h.pages.editor.getByRole('button', { name: 'Join voting', exact: true }).click();
    for (let i = 0; i < 2; i++) {
      await h.pages.editor.getByRole('button', { name: 'Add vote: Synthetic private card', exact: true }).click();
      await expect(h.pages.editor.getByText(`Your votes: ${i + 1}`, { exact: true })).toBeVisible();
    }
    for (const role of ['owner', 'editor', 'viewer'] as const) {
      const page = h.pages[role];
      await page.getByRole('button', { name: 'Locate card: Synthetic private card', exact: true }).click();
      const label = role === 'viewer' ? 'Eligible card' : `Your votes: ${role === 'owner' ? 1 : 2}`;
      await expect(page.getByRole('button', { name: `Synthetic private card, ${label}`, exact: true })).toBeVisible();
      await expect(page.locator('[data-voting-badge]')).toHaveCount(1);
      expect(await page.locator('.voting-badges').textContent()).not.toContain('Total');
      const response = await h.contexts[role].request.get(`/api/boards/${h.boardId}/voting`, { headers: { 'X-Dali-Account': h.accounts[role], 'X-Dali-Recovery-Epoch': readRecoveryEpoch(h.service.database) } });
      expect(response.status()).toBe(200);
      const snapshot = await response.json();
      expect(snapshot.session).not.toHaveProperty('results');
      if (role === 'viewer') expect(snapshot.invitation).toBeNull();
      else expect(snapshot.invitation.counts).toEqual([{ cardId: h.shapeIds[0], count: role === 'owner' ? 1 : 2 }]);
    }
    await owner.getByText('Manage voting', { exact: true }).click();
    await owner.getByRole('button', { name: 'End voting', exact: true }).click();
    await owner.getByRole('button', { name: 'End and show results', exact: true }).click();
    for (const role of ['owner', 'editor', 'viewer'] as const) {
      await expect(h.pages[role].getByRole('button', { name: 'Synthetic private card, Total votes: 3', exact: true })).toBeVisible();
      await expect(h.pages[role].getByRole('listitem', { name: 'Rank 1, Synthetic private card, 3 votes', exact: true })).toBeVisible();
      await expect(h.pages[role].getByRole('button', { name: /Synthetic private card, Your votes:/ })).toHaveCount(0);
    }
    h.service.database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(h.boardId, h.accounts.viewer);
    await expect(h.pages.viewer.locator('[data-voting-badge]')).toHaveCount(0);
  } finally { await h.close(); }
});

test('@09-10 recipient badges match the ballot, focus its row and hide on close', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner;
    await selectCards(h, ['Synthetic badge card']);
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Invite Synthetic Owner' }).check();
    await page.getByRole('button', { name: 'Start voting', exact: true }).click();
    await page.getByRole('button', { name: 'Join voting', exact: true }).click();
    await page.getByRole('button', { name: 'Locate card: Synthetic badge card', exact: true }).click();
    const badge = page.getByRole('button', { name: 'Synthetic badge card, Your votes: 0', exact: true });
    await expect(badge).toBeVisible();
    await badge.click();
    await expect(page.locator('[data-voting-row]').filter({ hasText: 'Synthetic badge card' })).toBeFocused();
    await page.getByRole('button', { name: 'Add vote: Synthetic badge card', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Synthetic badge card, Your votes: 1', exact: true })).toBeVisible();
    const geometry = async () => page.locator('affine-edgeless-root').evaluate((element, id) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx, b = gfx.surface!.getElementById(id)!.elementBound;
      const [x, y] = gfx.viewport.toViewCoord(b.x + b.w, b.y + b.h);
      return { x: Math.max(0, Math.min(gfx.viewport.width - 40, x + 8)), y: Math.max(0, Math.min(gfx.viewport.height - 40, y + 8)) };
    }, h.shapeIds[0]!);
    await expect.poll(async () => {
      const expected = await geometry(), actual = await page.locator('[data-voting-badge]').evaluate(el => ({ x: parseFloat((el as HTMLElement).style.left), y: parseFloat((el as HTMLElement).style.top) }));
      return Math.abs(expected.x - actual.x) + Math.abs(expected.y - actual.y);
    }).toBeLessThan(2);
    await page.locator('affine-edgeless-root').evaluate(element => { const gfx = (element as HTMLElement & { gfx: GfxController }).gfx; gfx.viewport.setViewport(.7, [200, 150], false); });
    await expect.poll(async () => {
      const expected = await geometry(), actual = await page.locator('[data-voting-badge]').evaluate(el => ({ x: parseFloat((el as HTMLElement).style.left), y: parseFloat((el as HTMLElement).style.top) }));
      return Math.abs(expected.x - actual.x) + Math.abs(expected.y - actual.y);
    }).toBeLessThan(2);
    await page.locator('affine-edgeless-root').evaluate(element => { (element as HTMLElement & { gfx: GfxController }).gfx.viewport.setCenter(100000, 100000); });
    await expect(page.locator('[data-voting-badge]')).toHaveCount(0);
    await page.getByRole('button', { name: 'Locate card: Synthetic badge card', exact: true }).click();
    await expect(page.locator('[data-voting-badge]')).toBeVisible();
    const beforeMove = await shapeBounds(page, h.shapeIds[0]!);
    await moveNativeShape(page, h.shapeIds[0]!, 70, 45);
    await expect.poll(() => shapeBounds(page, h.shapeIds[0]!)).not.toBe(beforeMove);
    await expect(page.locator('[data-voting-badge]')).toBeVisible();
    const handle = page.locator('.handle[aria-label="bottom-right"] .resize');
    await expect(handle).toBeVisible();
    const grip = (await handle.boundingBox())!, beforeResize = await shapeBounds(page, h.shapeIds[0]!);
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2); await page.mouse.down();
    await page.mouse.move(grip.x + 50, grip.y + 35, { steps: 10 }); await page.mouse.up();
    await expect.poll(() => shapeBounds(page, h.shapeIds[0]!)).not.toBe(beforeResize);
    await expect(page.locator('[data-voting-badge]')).toBeVisible();
    await page.getByRole('button', { name: 'Close voting controls', exact: true }).click();
    await expect(page.locator('[data-voting-badge]')).toHaveCount(0);
  } finally { await h.close(); }
});

async function selectCards(h: Awaited<ReturnType<typeof setupFollowBoard>>, labels: string[], overlap = false) {
  const page = h.pages.owner;
  await page.goto('/');
  const binding = h.service.database.prepare('SELECT content_doc_id FROM boards WHERE id=?').get(h.boardId) as { content_doc_id: string };
  const stored = h.service.database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(binding.content_doc_id) as { update_bytes: Buffer };
  const doc = new Y.Doc();
  try {
    Y.applyUpdate(doc, stored.update_bytes);
    const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(b => b.get('sys:flavour') === 'affine:surface')!;
    const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>;
    labels.forEach((label, index) => elements.get(h.shapeIds[index]!)!.set('text', new Y.Text(label)));
    if (overlap) elements.get(h.shapeIds[1]!)!.set('xywh', elements.get(h.shapeIds[0]!)!.get('xywh'));
    h.service.database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)), binding.content_doc_id);
  } finally { doc.destroy(); }
  await h.open(page);
  await page.locator('affine-edgeless-root').evaluate((element, ids) => {
    (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: ids, editing: false });
  }, h.shapeIds.slice(0, labels.length));
}

test('@09-10 overlapping badges prioritize native selection and leave comments reachable', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner; page.setDefaultTimeout(10000);
    await selectCards(h, ['Synthetic overlap first', 'Synthetic overlap second'], true);
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Invite Synthetic Owner', exact: true }).check();
    await page.getByRole('button', { name: 'Start voting', exact: true }).click();
    await page.getByRole('button', { name: 'Join voting', exact: true }).click();
    await page.getByRole('button', { name: 'Locate card: Synthetic overlap first', exact: true }).click();
    for (const id of h.shapeIds) {
      await page.locator('affine-edgeless-root').evaluate((element, id) => { (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: [id], editing: false }); }, id);
      await expect.poll(async () => {
        const b = (await page.locator(`[data-voting-badge="${id}"]`).boundingBox())!;
        return page.evaluate(({ x, y }) => document.elementFromPoint(x + 20, y + 20)?.closest('[data-voting-badge]')?.getAttribute('data-voting-badge'), b);
      }).toBe(id);
      await page.locator(`[data-voting-badge="${id}"]`).click();
      await expect(page.locator(`[data-voting-row="${id}"]`)).toBeFocused();
    }
    await page.locator('.comment-entry').focus(); await page.keyboard.press('Enter');
    await page.getByRole('textbox', { name: 'Write a comment', exact: true }).fill('Synthetic concurrent discussion');
    await page.getByRole('button', { name: 'Send comment', exact: true }).click();
    await expect(page.getByText('Synthetic concurrent discussion', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    const comment = page.locator(`[data-comment-marker="${h.shapeIds[1]}"]`);
    await expect(comment).toBeVisible();
    const a = (await comment.boundingBox())!, b = (await page.locator(`[data-voting-badge="${h.shapeIds[1]}"]`).boundingBox())!;
    expect(a.y + a.height <= b.y || b.y + b.height <= a.y || a.x + a.width <= b.x || b.x + b.width <= a.x).toBe(true);
    await comment.click(); await expect(page.getByRole('dialog', { name: 'Comments', exact: true })).toBeVisible();
  } finally { await h.close(); }
});

for (const width of [1440, 707, 390, 320]) {
  test(`@09-09 setup geometry and keyboard focus at ${width}px`, async ({ browser, baseURL }, info) => {
    const h = await setupFollowBoard(browser, baseURL!, ['owner']);
    try {
      const page = h.pages.owner;
      await page.setViewportSize({ width, height: 800 });
      const trigger = page.getByRole('button', { name: 'Voting', exact: true });
      await trigger.focus(); await page.keyboard.press('Enter');
      const panel = page.getByRole(width < 600 ? 'dialog' : 'region', { name: 'Voting controls', exact: true });
      await expect(panel).toBeVisible();
      await expect(panel.getByRole('heading', { name: 'Voting', exact: true })).toBeFocused();
      const bounds = await panel.boundingBox();
      expect(bounds!.width).toBe(width < 600 ? width - 32 : 360);
      expect(bounds!.x).toBeGreaterThanOrEqual(16);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width - 16);
      expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      expect(await trigger.locator('svg').evaluate(el => el.getBoundingClientRect().width)).toBe(18);
      await panel.getByRole('checkbox', { name: 'Invite Synthetic Owner' }).check();
      const input = panel.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' });
      expect((await input.boundingBox())!.height).toBe(44);
      const contrast = await input.evaluate(el => {
        const luminance = (color: string) => {
          const rgb = color.match(/[\d.]+/g)!.slice(0, 3).map(Number).map(n => { const c = n / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
          return .2126 * rgb[0]! + .7152 * rgb[1]! + .0722 * rgb[2]!;
        };
        const style = getComputedStyle(el), bg = luminance(style.backgroundColor);
        const ratio = (color: string) => { const fg = luminance(color); return (Math.max(fg, bg) + .05) / (Math.min(fg, bg) + .05); };
        return { text: ratio(style.color), boundary: ratio(style.borderTopColor) };
      });
      expect(contrast.text).toBeGreaterThanOrEqual(4.5); expect(contrast.boundary).toBeGreaterThanOrEqual(3);
      await input.fill('100');
      await panel.getByRole('button', { name: 'Review allowances' }).click();
      await expect(input).toBeFocused(); await expect(input).toHaveValue('100');
      if (width < 600) {
        expect(await panel.evaluate(el => el.matches(':modal'))).toBe(true);
        for (let i = 0; i < 15; i++) { await page.keyboard.press('Tab'); expect(await panel.evaluate(el => el.contains(document.activeElement))).toBe(true); }
      }
      await page.screenshot({ path: info.outputPath(`voting-${width}.png`) });
      await page.keyboard.press('Escape');
      await expect(panel).toHaveCount(0); await expect(trigger).toBeFocused();
      await trigger.click(); await expect(page.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' })).toHaveValue('100');
    } finally { await h.close(); }
  });
}

test('@09-09 long labels, singular allowance, private ballot and nested confirmation focus', async ({ browser, baseURL }, info) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner, label = 'SyntheticUnbrokenCardLabel'.repeat(12);
    await selectCards(h, [label]);
    await page.setViewportSize({ width: 390, height: 800 });
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    const panel = page.getByRole('dialog', { name: 'Voting controls', exact: true });
    await expect(panel.getByText('1 card selected', { exact: true })).toBeVisible();
    const disclosure = panel.locator('summary').filter({ hasText: label });
    const reservations: string[] = [];
    page.on('request', request => { if (request.url().endsWith('/live/reserve')) reservations.push(request.url()); });
    await disclosure.focus(); await expect(disclosure).toBeFocused(); await page.keyboard.press('Enter');
    await expect(panel.getByText(label, { exact: true }).last()).toBeVisible();
    expect(reservations).toEqual([]);
    expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await panel.getByRole('checkbox', { name: 'Invite Synthetic Owner' }).check();
    await panel.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' }).fill('1');
    await panel.getByRole('button', { name: 'Start voting', exact: true }).click();
    await expect(panel.getByText('Join to use your 1 vote. You can change your votes until voting ends.', { exact: true })).toBeVisible();
    await panel.getByRole('button', { name: 'Join voting', exact: true }).click();
    await expect(panel.getByText('1 of 1 vote remaining', { exact: true })).toBeVisible();
    await panel.getByRole('button', { name: `Add vote: ${label}`, exact: true }).click();
    await expect(panel.getByText('0 of 1 vote remaining', { exact: true })).toBeVisible();
    await panel.getByText('Manage voting', { exact: true }).click();
    const end = panel.getByRole('button', { name: 'End voting', exact: true });
    await end.click();
    const confirmation = page.getByRole('dialog', { name: 'End voting and reveal results?', exact: true });
    await expect(confirmation.getByRole('button', { name: 'Keep voting' })).toBeFocused();
    expect((await confirmation.boundingBox())!.width).toBeLessThanOrEqual(358);
    await page.keyboard.press('Escape');
    await expect(confirmation).toHaveCount(0); await expect(panel).toBeVisible(); await expect(end).toBeFocused();
    await end.click(); await confirmation.getByRole('button', { name: 'End and show results' }).click();
    await expect(panel.getByRole('listitem', { name: `Rank 1, ${label}, 1 vote` })).toBeVisible();
    await page.screenshot({ path: info.outputPath('voting-results-narrow.png') });
  } finally { await h.close(); }
});

test('@09-09 local tools yield their visible slot and preserve voting timer and comment drafts', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner;
    await selectCards(h, ['Synthetic tool coexistence']);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => {
      const events: unknown[] = [];
      (window as unknown as { toolEvents: unknown[] }).toolEvents = events;
      window.addEventListener('dali:board-tool-open', event => events.push((event as CustomEvent).detail));
    });
    await page.getByRole('button', { name: 'Timer', exact: true }).click();
    await page.getByRole('spinbutton', { name: 'Minutes', exact: true }).fill('12');
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Timer controls' })).toHaveCount(0);
    await page.getByRole('checkbox', { name: 'Invite Synthetic Owner' }).check();
    await page.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' }).fill('7');
    await page.getByRole('button', { name: 'Timer', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Voting controls' })).toHaveCount(0);
    await expect(page.getByRole('spinbutton', { name: 'Minutes', exact: true })).toHaveValue('12');
    await page.keyboard.press('Escape');
    const comment = page.locator('editor-toolbar').getByRole('button', { name: 'Add comment', exact: true });
    await comment.click({ timeout: 10_000 });
    const composer = page.getByRole('textbox', { name: 'Write a comment', exact: true });
    await composer.fill('Synthetic preserved discussion draft');
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Comments', exact: true })).toHaveCount(0);
    await expect(page.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' })).toHaveValue('7');
    await page.evaluate(() => {
      const last = (window as unknown as { toolEvents: { boardId: string; generation: number }[] }).toolEvents.at(-1)!;
      window.dispatchEvent(new CustomEvent('dali:board-tool-open', { detail: { ...last, generation: last.generation - 1, tool: 'timer' } }));
      window.dispatchEvent(new CustomEvent('dali:board-tool-open', { detail: { ...last, boardId: 'synthetic-other-board', tool: 'timer' } }));
    });
    await expect(page.getByRole('region', { name: 'Voting controls' })).toBeVisible();
    await page.locator('.comment-entry').focus(); await page.keyboard.press('Enter');
    await expect(page.getByRole('region', { name: 'Voting controls' })).toHaveCount(0);
    await expect(composer).toHaveValue('Synthetic preserved discussion draft');
    expect(await page.evaluate(() => (window as unknown as { toolEvents: object[] }).toolEvents.every(event => Object.keys(event).sort().join(',') === 'boardId,generation,tool'))).toBe(true);
  } finally { await h.close(); }
});

for (const width of [1440, 320]) test(`@09-09 actual fullscreen preserves one voting controller and draft at ${width}px`, async ({ browser, baseURL }, info) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner;
    await selectCards(h, ['Synthetic fullscreen card']);
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const trigger = page.getByRole('button', { name: 'Voting', exact: true });
    await trigger.click();
    await page.getByRole('checkbox', { name: 'Invite Synthetic Owner' }).check();
    await page.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' }).fill('7');
    if (width === 320) {
      await page.setViewportSize({ width, height: 480 });
      const sheet = page.getByRole('dialog', { name: 'Voting controls', exact: true });
      await expect.poll(async () => (await sheet.boundingBox())!.height).toBeLessThanOrEqual(448);
      await sheet.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' }).scrollIntoViewIfNeeded();
      expect(await sheet.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Start presenting', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Stop presenting', exact: true })).toBeVisible();
    await expect(trigger).toHaveCount(1); await expect(trigger).toBeVisible();
    expect(await trigger.evaluate(el => document.fullscreenElement?.contains(el))).toBe(true);
    const timer = page.getByRole('button', { name: 'Timer', exact: true });
    const controls = await Promise.all([trigger, timer, page.getByRole('button', { name: 'Stop presenting', exact: true })].map(el => el.boundingBox()));
    for (let a = 0; a < controls.length; a++) for (let b = a + 1; b < controls.length; b++) {
      const x = controls[a]!, y = controls[b]!;
      expect(x.x + x.width <= y.x || y.x + y.width <= x.x || x.y + x.height <= y.y || y.y + y.height <= x.y).toBe(true);
    }
    await trigger.click();
    const panel = page.getByRole(width < 600 ? 'dialog' : 'region', { name: 'Voting controls', exact: true });
    expect(await panel.evaluate(el => document.fullscreenElement?.contains(el))).toBe(true);
    await expect(panel.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' })).toHaveValue('7');
    expect(await panel.evaluate(el => getComputedStyle(el).animationName)).toBe('none');
    if (width === 320) {
      await expect.poll(async () => (await panel.boundingBox())!.height).toBeLessThanOrEqual(384);
      await panel.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' }).scrollIntoViewIfNeeded();
      expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    await panel.getByRole('button', { name: 'Start voting', exact: true }).click();
    await panel.getByRole('button', { name: 'Join voting', exact: true }).click();
    await expect(panel.getByText('7 of 7 votes remaining', { exact: true })).toBeVisible();
    const sessions = h.service.database.prepare('SELECT id FROM voting_sessions').all();
    await page.screenshot({ path: info.outputPath(`voting-fullscreen-${width}.png`) });
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Stop presenting', exact: true }).click();
    await expect(trigger).toHaveCount(1); await trigger.click();
    await expect(page.getByText('7 of 7 votes remaining', { exact: true })).toBeVisible();
    expect(h.service.database.prepare('SELECT id FROM voting_sessions').all()).toEqual(sessions);
    expect(h.service.database.prepare('SELECT COUNT(*) AS count FROM voting_participants').get()).toEqual({ count: 1 });
  } finally { await h.close(); }
});
