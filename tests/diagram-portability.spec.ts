import type { Page } from '@playwright/test';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { setupMockupBoard } from './mockups-fixtures';
import { assertLifetimeAcknowledged } from './templates-fixtures';
import { prepareClipboard, pasteClipboard } from './clipboard-route';
import { diagramFamilies, diagramItems } from '../src/diagrams/catalog';

async function graph(page: Page) {
  return page.locator('affine-edgeless-root').evaluate(el => {
    const gfx = (el as HTMLElement & { gfx: GfxController }).gfx;
    return gfx.surface!.elementModels.filter(row => row.yMap.has('daliDiagramRole')).map(row => ({
      id: row.id, role: String(row.yMap.get('daliDiagramRole')), owner: row.yMap.get('daliDiagramOwner') as string | undefined,
      source: (row.yMap.get('source') as { id?: string } | undefined)?.id,
      target: (row.yMap.get('target') as { id?: string } | undefined)?.id,
      text: String(row.yMap.get('text') ?? ''), stroke: row.yMap.get('strokeStyle') as string | undefined,
    }));
  });
}
type Graph = Awaited<ReturnType<typeof graph>>;
function signature(rows: Graph) {
  const describe = (id?: string) => {
    if (!id) return '';
    const row = rows.find(other => other.id === id);
    expect(row, 'diagram references must stay within the newly copied graph').toBeDefined();
    return row!.role + '/' + row!.text;
  };
  return rows.map(row => [row.role, row.text, row.stroke, describe(row.owner), describe(row.source), describe(row.target)].join('|')).sort();
}
async function select(page: Page, ids: string[]) {
  await page.locator('affine-edgeless-root').evaluate((element, ids) => {
    const root = element as HTMLElement & { gfx: GfxController };
    root.gfx.selection.set({ elements: ids, editing: false });
    (root.closest('editor-host') ?? root).focus();
  }, ids);
}

for (const family of diagramFamilies) {
  test(family.name + ' Duplicate and clipboard paste make an independent native graph', async ({ browser, baseURL, browserName, expectErrors }, info) => {
    const { page, peer, identities, service } = await setupMockupBoard(browser, baseURL!);
    let failure: unknown;
    try {
      await prepareClipboard(page, page.context(), browserName, info, expectErrors);
      if (browserName !== 'chromium') await page.reload();
      await page.getByRole('button', { name: 'Diagrams', exact: true }).click();
      const dialog = page.getByRole('dialog', { name: 'Diagrams', exact: true });
      await dialog.getByRole('tab', { name: family.name, exact: true }).click();
      const item = diagramItems.find(item => item.family === family.id && item.kind === 'example')!;
      await dialog.getByRole('button', { name: 'Preview ' + item.name, exact: true }).click();
      await dialog.getByRole('button', { name: 'Insert example', exact: true }).click();
      await expect(dialog).toBeHidden();
      await assertLifetimeAcknowledged(page);
      const original = await graph(page);
      expect(original.length).toBeGreaterThan(1);
      // Select just compound roots. Native Duplicate and Copy must both include
      // owned children and the connectors between the selected components.
      const roots = original.filter(row => !row.owner && !row.source && !row.target).map(row => row.id);
      const originalSignature = signature(original);
      const existing = new Set(original.map(row => row.id));
      for (const operation of ['Duplicate', 'Paste']) {
        await select(page, roots);
        if (operation === 'Duplicate') await page.keyboard.press('ControlOrMeta+d');
        else {
          await page.keyboard.press('ControlOrMeta+c');
          await expect.poll(() => page.evaluate(async () => (await navigator.clipboard.read()).length)).toBeGreaterThan(0);
          await pasteClipboard(page, browserName);
        }
        const copies = () => graph(page).then(rows => rows.filter(row => !existing.has(row.id)));
        await expect.poll(async () => (await copies()).length, { message: operation + ' includes the entire selected diagram' }).toBe(original.length);
        const added = await copies();
        expect(signature(added)).toEqual(originalSignature);
        await test.step('Wait for ' + operation + ' to reach the other editor', async () => {
          await assertLifetimeAcknowledged(page);
          await expect.poll(async () => (await graph(peer)).map(row => row.id).sort()).toEqual((await graph(page)).map(row => row.id).sort());
        });
        added.forEach(row => existing.add(row.id));
      }
      await test.step('Reopen the saved board with all copies', async () => {
        await page.reload();
        await expect.poll(async () => (await graph(page)).map(row => row.id).sort()).toEqual([...existing].sort());
      });
      if (browserName === 'firefox') {
        // The pinned native clipboard probes HTML-only payloads for SVG by parsing empty text.
        const expected = identities.runtimeErrors.filter(message => message.startsWith('owner: [JavaScript Error: "XML Parsing Error: no root element found\n') &&
          message.includes('Location: ' + page.url() + '\nLine Number 1, Column 1:'));
        expect(expected).toHaveLength(1);
        identities.runtimeErrors.splice(identities.runtimeErrors.indexOf(expected[0]!), 1);
      }
    } catch (error) { failure = error; throw error; }
    finally {
      try { await identities.close(); }
      catch (error) { if (failure) throw new AggregateError([failure, error], 'Diagram verification and runtime checks failed'); throw error; }
      finally { await service.close(); }
    }
  });
}
