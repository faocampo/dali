import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import * as Y from 'yjs';

async function selectCards(h: Awaited<ReturnType<typeof setupFollowBoard>>, labels: string[]) {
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
    h.service.database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)), binding.content_doc_id);
  } finally { doc.destroy(); }
  await h.open(page);
  await page.locator('affine-edgeless-root').evaluate((element, ids) => {
    (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: ids, editing: false });
  }, h.shapeIds.slice(0, labels.length));
}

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
