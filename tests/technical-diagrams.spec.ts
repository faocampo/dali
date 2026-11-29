import type { Page } from '@playwright/test';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { fileAction } from './app-menu';
import { setupFollowBoard } from './follow-me-fixtures';
import { assertLifetimeAcknowledged, templateGraph } from './templates-fixtures';
import { diagramFamilies, diagramItems } from '../src/diagrams/catalog';

type NativeDiagramElement = {
  id: string; type: string; xywh: string; text?: string;
  daliDiagramRole: string; daliDiagramOwner?: string;
  source?: { id?: string }; target?: { id?: string }; strokeStyle?: string;
  frontEndpointStyle?: string; rearEndpointStyle?: string;
};

async function elements(page: Page) {
  const graph = await templateGraph(page);
  const surface = Object.values(graph.blocks).find(block => block['sys:flavour'] === 'affine:surface');
  return Object.values<NativeDiagramElement>(surface?.['prop:elements']?.value ?? {})
    .filter(element => element.daliDiagramRole)
    .sort((a, b) => a.id.localeCompare(b.id));
}

const trigger = (page: Page) => page.getByRole('button', { name: 'Diagrams', exact: true });
const palette = (page: Page) => page.getByRole('dialog', { name: 'Diagrams', exact: true });
async function openPalette(page: Page) {
  await trigger(page).click();
  await expect(palette(page)).toBeVisible();
  return palette(page);
}
async function insertExample(page: Page, familyId: string) {
  const family = diagramFamilies.find(entry => entry.id === familyId)!;
  const entry = diagramItems.find(item => item.family === familyId && item.kind === 'example')!;
  const dialog = await openPalette(page);
  await dialog.getByRole('tab', { name: family.name, exact: true }).click();
  await dialog.getByRole('button', { name: 'Preview ' + entry.name, exact: true }).click();
  await dialog.getByRole('button', { name: 'Insert example', exact: true }).click();
  await expect(dialog).toBeHidden();
  await assertLifetimeAcknowledged(page);
}

const examples = [
  { family: 'flow', roles: ['start-end', 'action', 'decision', 'flow-arrow'], labels: ['Yes', 'No'] },
  { family: 'sequence', roles: ['participant', 'lifeline', 'condition', 'section', 'call', 'return'], labels: ['Submit request', 'Result', 'if', 'else'] },
  { family: 'swimlanes', roles: ['lane', 'activity', 'crossing-arrow'], labels: ['Design', 'Engineering', 'Draft', 'Implement'] },
  { family: 'c4', roles: ['person', 'software-system', 'container', 'component', 'boundary', 'relationship'], labels: ['Uses', 'Requests', 'Handles'] },
  { family: 'uml', roles: ['uml-class', 'uml-attributes', 'uml-operations', 'uml-interface', 'uml-dependency', 'uml-composition'], labels: ['Loan', 'renew()', 'Catalog', 'contains'] },
];
for (const { family, roles, labels } of examples) {
  test(family + ' example persists native objects, labels and attachments for both editors', async ({ browser, baseURL }) => {
    const board = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
    try {
      const page = board.pages.owner;
      await insertExample(page, family);
      const native = await elements(page);
      for (const role of roles) expect(native.some(element => element.daliDiagramRole === role), role).toBe(true);
      for (const label of labels) expect(native.some(element => JSON.stringify(element.text)?.includes(label)), label).toBe(true);
      const arrows = native.filter(element => element.type === 'connector');
      expect(arrows.length).toBeGreaterThan(0);
      const ids = native.map(element => element.id);
      for (const arrow of arrows) {
        expect(ids).toContain(arrow.source?.id);
        expect(ids).toContain(arrow.target?.id);
      }
      if (family === 'sequence') {
        expect(native.find(item => item.daliDiagramRole === 'call')!.strokeStyle)
          .not.toEqual(native.find(item => item.daliDiagramRole === 'return')!.strokeStyle);
      }
      await expect.poll(() => elements(board.pages.editor)).toEqual(native);
      await page.reload();
      await expect.poll(() => elements(page)).toEqual(native);
    } finally { await board.close(); }
  });
}

test('keyboard and pointer placement, cancellation and one-step undo', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner']);
  const page = board.pages.owner;
  const choose = async () => {
    const dialog = await openPalette(page);
    await dialog.getByRole('button', { name: 'Preview Pentagon', exact: true }).click();
    await dialog.getByRole('button', { name: 'Choose symbol', exact: true }).click();
  };
  try {
    await choose();
    await page.keyboard.press('Escape');
    await expect(trigger(page)).toBeFocused();
    expect(await elements(page)).toEqual([]);
    await choose();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await elements(page)).length).toBe(1);
    await assertLifetimeAcknowledged(page);
    await choose();
    const point = { x: 410, y: 320 };
    const expected = await page.locator('affine-edgeless-root').evaluate((element, { x, y }) =>
      (element as HTMLElement & { gfx: GfxController }).gfx.viewport.toModelCoordFromClientCoord([x, y]), point);
    await page.mouse.click(point.x, point.y);
    await expect.poll(async () => (await elements(page)).length).toBe(2);
    const inserted = (await elements(page)).some(element => {
      const [x, y, w, h] = JSON.parse(element.xywh) as [number, number, number, number];
      return Math.abs(x + w / 2 - expected[0]) < 1 && Math.abs(y + h / 2 - expected[1]) < 1;
    });
    expect(inserted, 'pointer placement uses the requested canvas coordinate').toBe(true);
    await assertLifetimeAcknowledged(page);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(async () => (await elements(page)).length).toBe(1);
    await assertLifetimeAcknowledged(page);
  } finally { await board.close(); }
});

for (const width of [390, 768, 1456]) test('viewer browses the palette at ' + width + 'px', async ({ browser, baseURL }, info) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner', 'viewer']);
  const viewer = board.pages.viewer;
  try {
    await viewer.setViewportSize({ width, height: 820 });
    const initial = await templateGraph(viewer);
    const dialog = await openPalette(viewer);
    await expect(dialog.getByRole('tab')).toHaveCount(diagramFamilies.length);
    const bounds = await dialog.boundingBox();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width + 1);
    const search = dialog.getByRole('searchbox', { name: 'Search diagrams' });
    await search.fill('unmatched diagram sample');
    await expect(dialog.getByText('No matching diagrams', { exact: true })).toBeVisible();
    await search.fill('');
    await dialog.getByRole('button', { name: 'Preview Pentagon', exact: true }).click();
    await expect(dialog.getByRole('button', { name: 'Choose symbol', exact: true })).toBeDisabled();
    await expect(dialog.getByRole('button', { name: 'Preview Pentagon', exact: true }).locator('img')).toBeVisible();
    const screenshot = info.outputPath('diagram-palette-' + width + '.png');
    await viewer.screenshot({ path: screenshot });
    await info.attach('diagram-palette', { path: screenshot, contentType: 'image/png' });
    await viewer.keyboard.press('Escape');
    await expect(trigger(viewer)).toBeFocused();
    expect((await templateGraph(viewer)).blocks).toEqual(initial.blocks);
  } finally { await board.close(); }
});

async function chooseObject(page: Page, id: string) {
  const dialog = palette(page);
  if (!await dialog.isVisible()) await openPalette(page);
  const select = dialog.getByLabel('Diagram object', { exact: true });
  if (!await select.isVisible()) await dialog.getByRole('button', { name: 'Properties', exact: true }).click();
  await select.selectOption(id);
  return dialog;
}

test('UML actors and use cases can be placed, renamed and associated', async ({ browser, baseURL }, info) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
  try {
    const page = board.pages.owner;
    for (const [name, x] of [['Actor', 560], ['Use case', 840]] as const) {
      const dialog = await openPalette(page);
      await dialog.getByRole('tab', { name: 'UML', exact: true }).click();
      await dialog.getByRole('button', { name: 'Preview ' + name, exact: true }).click();
      await dialog.getByRole('button', { name: 'Choose symbol', exact: true }).click();
      await page.mouse.click(x, 360);
      await expect.poll(async () => (await elements(page)).some(item => item.text === name)).toBe(true);
      await assertLifetimeAcknowledged(page);
    }
    const current = await elements(page);
    const actor = current.find(item => item.daliDiagramRole === 'uml-actor')!;
    const useCase = current.find(item => item.daliDiagramRole === 'uml-use-case')!;
    const dialog = await chooseObject(page, actor.id);
    await dialog.getByLabel('Name', { exact: true }).fill('Library member');
    await dialog.getByRole('button', { name: 'Save name', exact: true }).click();
    await expect.poll(async () => (await elements(page)).find(item => item.id === actor.id)?.text).toBe('Library member');
    await assertLifetimeAcknowledged(page);
    await dialog.getByLabel('Target', { exact: true }).selectOption(useCase.id);
    await dialog.getByLabel('Arrow label', { exact: true }).fill('Borrows');
    await dialog.getByRole('button', { name: 'Connect objects', exact: true }).click();
    const association = () => elements(page).then(items => items.find(item => item.daliDiagramRole === 'uml-association'));
    await expect.poll(association).toMatchObject({
      text: 'Borrows', source: { id: actor.id }, target: { id: useCase.id }, strokeStyle: 'solid', rearEndpointStyle: 'None',
    });
    await assertLifetimeAcknowledged(page);
    await expect.poll(() => elements(board.pages.editor)).toEqual(await elements(page));
    await page.keyboard.press('Escape');
    await page.screenshot({ path: info.outputPath('uml-use-case.png') });
    await page.reload();
    await expect.poll(association).toMatchObject({ source: { id: actor.id }, target: { id: useCase.id } });
  } finally { await board.close(); }
});

test('retarget a labeled flow branch, delete its target, and restore the attachments with one undo', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
  const page = board.pages.owner;
  try {
    await insertExample(page, 'flow');
    const before = await elements(page);
    const branch = before.find(element => element.type === 'connector' && element.text === 'Yes')!;
    const destination = before.find(element => element.text === 'Revise')!;
    const dialog = await chooseObject(page, branch.id);
    await dialog.getByLabel('Target', { exact: true }).selectOption(destination.id);
    await dialog.getByRole('button', { name: 'Apply connection', exact: true }).click();
    await expect.poll(async () => (await elements(page)).find(item => item.id === branch.id)?.target?.id).toBe(destination.id);
    await assertLifetimeAcknowledged(page);
    const attached = (await elements(page)).filter(item => item.target?.id === destination.id || item.source?.id === destination.id);
    expect(attached.map(item => item.text).sort()).toEqual(['No', 'Yes']);
    await chooseObject(page, destination.id);
    await dialog.getByRole('button', { name: 'Delete symbol', exact: true }).click();
    const removed = new Set([destination.id, ...attached.map(item => item.id)]);
    await expect.poll(async () => (await elements(page)).filter(item => removed.has(item.id))).toEqual([]);
    await assertLifetimeAcknowledged(page);
    if (await dialog.isVisible()) await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(async () => (await elements(page)).filter(item => item.target?.id === destination.id).map(item => item.text).sort()).toEqual(['No', 'Yes']);
    await assertLifetimeAcknowledged(page);
    await expect.poll(() => elements(board.pages.editor)).toEqual(await elements(page));
  } finally { await board.close(); }
});

test('remove a populated swimlane, choose a destination and undo the transfer', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
  const page = board.pages.owner;
  try {
    await insertExample(page, 'swimlanes');
    const native = await elements(page);
    const design = native.find(item => item.text === 'Design')!;
    const engineering = native.find(item => item.text === 'Engineering')!;
    const draft = native.find(item => item.text === 'Draft')!;
    const dialog = await chooseObject(page, design.id);
    await dialog.getByRole('button', { name: 'Remove lane', exact: true }).click();
    const confirm = page.getByRole('dialog', { name: 'Remove Design?', exact: true });
    await expect(confirm.getByRole('button', { name: 'Keep lane' })).toBeFocused();
    await expect(confirm.getByRole('button', { name: 'Remove lane' })).toBeDisabled();
    await confirm.getByLabel('Move activities to another lane').check();
    await confirm.getByLabel('Destination lane').selectOption(engineering.id);
    await confirm.getByRole('button', { name: 'Remove lane' }).click();
    await expect(confirm).toBeHidden();
    await expect.poll(async () => (await elements(page)).find(item => item.id === draft.id)?.daliDiagramOwner).toBe(engineering.id);
    await assertLifetimeAcknowledged(page);
    if (await dialog.isVisible()) await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(async () => (await elements(page)).find(item => item.id === draft.id)?.daliDiagramOwner).toBe(design.id);
    const restored = await elements(page);
    expect(restored.find(item => item.id === draft.id)?.xywh).toBe(draft.xywh);
    expect(restored.find(item => item.type === 'connector')?.source).toEqual(native.find(item => item.type === 'connector')?.source);
    await assertLifetimeAcknowledged(page);
    await expect.poll(() => elements(board.pages.editor)).toEqual(restored);
  } finally { await board.close(); }
});

test('conditional sections accept edited names and survive refresh', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner']);
  const page = board.pages.owner;
  try {
    await insertExample(page, 'sequence');
    const condition = (await elements(page)).find(item => item.daliDiagramRole === 'condition')!;
    const dialog = await chooseObject(page, condition.id);
    await dialog.getByRole('button', { name: 'Add section', exact: true }).click();
    await expect.poll(async () => (await elements(page)).filter(item => item.daliDiagramOwner === condition.id).length).toBe(3);
    const field = dialog.getByLabel('Section name', { exact: true }).last();
    await field.fill('');
    await expect(dialog.getByText('Enter a name before saving.', { exact: true })).toBeVisible();
    await field.fill('otherwise');
    await dialog.getByRole('button', { name: 'Save section name', exact: true }).last().click();
    await expect.poll(async () => (await elements(page)).some(item => item.daliDiagramOwner === condition.id && item.text === 'otherwise')).toBe(true);
    await assertLifetimeAcknowledged(page);
    await page.reload();
    await expect.poll(async () => (await elements(page)).some(item => item.daliDiagramOwner === condition.id && item.text === 'otherwise')).toBe(true);
  } finally { await board.close(); }
});

for (const { family } of examples) test(family + ' exports as a PNG and round-trips through a personal template', async ({ browser, baseURL }, info) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner']);
  const page = board.pages.owner;
  try {
    await insertExample(page, family);
    const originals = await elements(page);
    await fileAction(page, 'Export board');
    await page.getByRole('radio', { name: 'PNG image' }).check();
    await page.locator('input[name="export-scope"][value="selection"]').check();
    await page.getByRole('radio', { name: '1×', exact: true }).check();
    const download = page.waitForEvent('download');
    await page.getByRole('dialog').getByRole('button', { name: 'Download', exact: true }).click();
    const file = await download;
    const chunks: Buffer[] = [];
    for await (const chunk of (await file.createReadStream())!) chunks.push(Buffer.from(chunk));
    const image = Buffer.concat(chunks);
    expect(image.subarray(1, 4).toString()).toBe('PNG');
    const colors = await page.evaluate(async encoded => {
      const img = new Image(); img.src = 'data:image/png;base64,' + encoded; await img.decode();
      const canvas = document.createElement('canvas'); canvas.width = 180; canvas.height = 100;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, 180, 100);
      const pixels = ctx.getImageData(0, 0, 180, 100).data;
      let dark = 0, color = 0;
      for (let p = 0; p < pixels.length; p += 4) {
        if (pixels[p + 3]! < 200) continue;
        if (pixels[p]! < 115 && pixels[p + 1]! < 115 && pixels[p + 2]! < 140) dark++;
        if (Math.max(pixels[p]!, pixels[p + 1]!, pixels[p + 2]!) - Math.min(pixels[p]!, pixels[p + 1]!, pixels[p + 2]!) > 12) color++;
      }
      return { dark, color };
    }, image.toString('base64'));
    expect(colors.dark).toBeGreaterThan(20);
    expect(colors.color).toBeGreaterThan(50);
    const exportPath = info.outputPath(family + '-export.png');
    await file.saveAs(exportPath);
    await info.attach('diagram-export', { path: exportPath, contentType: 'image/png' });
    await page.getByRole('dialog').getByRole('button', { name: 'Done', exact: true }).click();
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button', { name: 'Save as template', exact: true }).click();
    const capture = page.getByRole('dialog', { name: 'Save selection as template', exact: true });
    const title = 'Synthetic ' + family + ' exercise';
    await capture.getByLabel('Template name', { exact: true }).fill(title);
    await capture.getByRole('button', { name: 'Save template', exact: true }).click();
    await capture.getByRole('button', { name: 'Open My templates', exact: true }).click();
    await page.getByRole('button', { name: 'Preview ' + title, exact: true }).click();
    const detail = page.getByRole('dialog', { name: title + ' template', exact: true });
    await detail.getByRole('button', { name: 'Insert template', exact: true }).click();
    await expect(detail).toBeHidden();
    await expect.poll(async () => (await elements(page)).length).toBe(originals.length * 2);
    const originalIds = new Set(originals.map(item => item.id));
    const copied = (await elements(page)).filter(item => !originalIds.has(item.id));
    const copyIds = copied.map(item => item.id);
    expect(copied.map(item => item.text ?? '').sort()).toEqual(originals.map(item => item.text ?? '').sort());
    for (const item of copied) {
      if (item.source) expect(copyIds).toContain(item.source.id);
      if (item.target) expect(copyIds).toContain(item.target.id);
      if (item.daliDiagramOwner) expect(copyIds).toContain(item.daliDiagramOwner);
    }
    expect(copied.filter(item => item.daliDiagramOwner)).toHaveLength(originals.filter(item => item.daliDiagramOwner).length);
    await assertLifetimeAcknowledged(page);
  } finally { await board.close(); }
});

test('losing edit access cancels armed placement and keeps the shared board intact', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
  const page = board.pages.editor;
  try {
    const dialog = await openPalette(page);
    await dialog.getByRole('button', { name: 'Preview Pentagon', exact: true }).click();
    await dialog.getByRole('button', { name: 'Choose symbol', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Cancel placement' })).toBeVisible();
    let insertions = 0;
    page.on('request', request => {
      if (request.method() === 'POST' && request.url().endsWith('/api/templates/insertions')) insertions++;
    });
    board.service.database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?")
      .run(board.boardId, board.accounts.editor);
    await expect(page.getByRole('button', { name: 'Cancel placement' })).toBeHidden();
    await page.mouse.click(410, 320);
    await openPalette(page);
    await expect(dialog.getByRole('button', { name: 'Choose symbol', exact: true })).toBeDisabled();
    expect(await elements(page)).toEqual([]);
    expect(await elements(board.pages.owner)).toEqual([]);
    expect(insertions).toBe(0);
  } finally { await board.close(); }
});

test('a failed thumbnail can be retried with reduced motion, and multiline names survive reopening', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner']);
  const page = board.pages.owner;
  try {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const dialog = await openPalette(page);
    await expect(dialog.getByRole('button', { name: 'Preview Request approval' }).locator('img')).toBeVisible();
    expect(await dialog.evaluate(element => getComputedStyle(element).animationName)).toBe('none');
    await page.evaluate(() => {
      const create = URL.createObjectURL.bind(URL);
      URL.createObjectURL = value => {
        if (value instanceof Blob && value.type === 'image/png') {
          URL.createObjectURL = create;
          throw new Error('Synthetic thumbnail failure');
        }
        return create(value);
      };
    });
    await dialog.getByRole('tab', { name: 'Sequence', exact: true }).click();
    const failed = dialog.getByRole('button', { name: 'Preview Participant', exact: true });
    await expect(failed.getByText('Preview unavailable')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Choose symbol', exact: true })).toBeDisabled();
    await expect(dialog.getByRole('button', { name: 'Preview Lifeline', exact: true }).locator('img')).toBeVisible();
    await dialog.getByRole('button', { name: 'Retry preview', exact: true }).click();
    await expect(failed.locator('img')).toBeVisible();
    await dialog.getByRole('button', { name: 'Insert at view center', exact: true }).click();
    await expect(dialog).toBeHidden();
    await assertLifetimeAcknowledged(page);
    const participant = (await elements(page)).find(item => item.daliDiagramRole === 'participant')!;
    await chooseObject(page, participant.id);
    const label = 'Customer support and order fulfillment\n' + 'UnbrokenLabel'.repeat(12);
    await dialog.getByLabel('Name', { exact: true }).fill(label);
    await dialog.getByRole('button', { name: 'Save name', exact: true }).click();
    await expect.poll(async () => (await elements(page)).find(item => item.id === participant.id)?.text).toBe(label);
    await assertLifetimeAcknowledged(page);
    await page.reload();
    await expect.poll(async () => (await elements(page)).find(item => item.id === participant.id)?.text).toBe(label);
  } finally { await board.close(); }
});

test('removing a highlighted activity cannot redirect the held arrow to its underlying lane', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
  const page = board.pages.owner, peer = board.pages.editor;
  try {
    await insertExample(page, 'swimlanes');
    await page.getByRole('button', { name: 'Fit to screen', exact: true }).click();
    const before = await elements(page);
    const source = before.find(item => item.text === 'Draft')!;
    const target = before.find(item => item.text === 'Implement')!;
    await expect.poll(() => elements(peer)).toEqual(before);
    const peerProperties = await chooseObject(peer, target.id);
    const canvas = page.locator('affine-edgeless-root');
    const center = (xywh: string) => canvas.evaluate((element, rect) => {
      const viewport = (element as HTMLElement & { gfx: GfxController }).gfx.viewport;
      const [x, y, w, h] = JSON.parse(rect) as [number, number, number, number];
      const [vx, vy] = viewport.toViewCoord(x + w / 2, y + h / 2);
      const bounds = element.getBoundingClientRect();
      return { x: vx + bounds.left, y: vy + bounds.top };
    }, xywh);
    const from = await center(source.xywh), to = await center(target.xywh);
    await page.mouse.click(from.x, from.y);
    const handle = page.locator('edgeless-auto-complete .edgeless-auto-complete-arrow-wrapper:not(.mindmap) .edgeless-auto-complete-arrow').first();
    await handle.hover();
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 8 });
    await expect(page.locator('.diagram-gesture-status')).toHaveText('Implement');
    await peerProperties.getByRole('button', { name: 'Delete symbol', exact: true }).click();
    await expect.poll(async () => (await elements(page)).some(item => item.id === target.id)).toBe(false);
    await page.mouse.up();
    await expect(page.locator('.diagram-gesture-status')).toHaveText('This target changed. Choose a target again.');
    await assertLifetimeAcknowledged(peer);
    expect((await elements(page)).filter(item => item.type === 'connector')).toHaveLength(0);
  } finally { await board.close(); }
});
