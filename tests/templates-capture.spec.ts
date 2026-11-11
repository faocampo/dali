import { randomUUID } from 'node:crypto';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import type { EditorHost } from '@blocksuite/affine/std';
import type { Text } from '@blocksuite/affine/store';
import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';
import { templateGraph } from './templates-fixtures';

test('@10-02 captures a real native selection with hidden map descendants, notes, freehand and formatting', async ({ browser, baseURL }) => {
  const service = await acceptanceService(baseURL!);
  const identities = await createIdentityContexts(browser, service.origin);
  try {
    const context = identities.contexts.owner;
    const account = (await (await context.request.get('/api/session')).json()).accountId;
    const response = await context.request.post('/api/boards', { headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) }, data: { operationId: randomUUID(), title: 'Synthetic capture exercise' } });
    expect(response.status()).toBe(201);
    const board = (await response.json()).summary.id as string;
    const page = context.pages()[0]!;
    await page.goto(`/?board=${board}`);
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
    const primitives = await page.locator('affine-edgeless-root').evaluate(element => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const host = document.querySelector('editor-host') as EditorHost;
      const title = (host.store.root!.props as { title: Text }).title;
      const TextClass = title.constructor as new (value: { insert: string; attributes?: Record<string, unknown> }[]) => Text;
      const note = host.store.addBlock('affine:note', { xywh: '[700,500,240,120]', displayMode: 'edgeless', background: '#ffff00' }, host.store.root!.id);
      host.store.addBlock('affine:paragraph', { text: new TextClass([{ insert: 'Nested note', attributes: { bold: true, italic: true } }]) }, note);
      const brush = gfx.surface!.addElement({ type: 'brush', xywh: '[1000,500,40,40]', points: [[0, 0, 0.5], [40, 40, 1]], color: '#123456', lineWidth: 5 });
      const text = gfx.surface!.addElement({ type: 'text', xywh: '[1100,500,180,60]', text: new TextClass([{ insert: 'Formatted text', attributes: { italic: true } }]).yText, fontSize: 24 });
      return [note, brush, text];
    });
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Your boards', exact: true })).toBeVisible();
    service.database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board);
    await page.goto(`/?board=${board}`);
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: /Template (inserted|placed)/ })).toBeVisible();
    const selected = await page.locator('affine-edgeless-root').evaluate((element, primitives) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const containers = gfx.gfxElements.filter(model => 'type' in model && ['group', 'mindmap'].includes(String(model.type))).map(model => model.id);
      const ids = [...containers, ...primitives];
      if (ids.some(id => !id || !gfx.getElementById(id))) throw new Error('Synthetic capture source was not admitted.');
      gfx.selection.set({ elements: ids, editing: false });
      return ids;
    }, primitives);
    const before = await templateGraph(page);
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await expect.poll(async () => {
      expect(await page.getByRole('alert').allTextContents()).toEqual([]);
      return Object.keys((await templateGraph(page)).blocks).length;
    }).toBeGreaterThan(Object.keys(before.blocks).length);
    const result = await page.locator('editor-host').evaluate(element => {
      const host = element as EditorHost;
      const transformer = host.store.getTransformer();
      try { return transformer.docToSnapshot(host.store); } finally { transformer[Symbol.dispose](); }
    });
    const encoded = JSON.stringify(result);
    for (const text of ['Hidden finding', 'Nested note', 'Formatted text']) expect(encoded.split(text).length - 1, `${text} survives actual capture and materialization`).toBe(2);
    expect(encoded).toContain('"italic":true');
    expect(encoded.split('"type":"brush"').length - 1).toBe(2);
    expect(encoded.split('"type":"mindmap"').length - 1).toBe(2);
    expect(encoded.split('"collapsed":true').length - 1).toBeGreaterThanOrEqual(2);
    const afterIds = await page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.selection.selectedElements.map(model => model.id));
    expect(afterIds.every(id => !selected.includes(id))).toBe(true);
  } finally { await identities.close(); await service.close(); }
});
