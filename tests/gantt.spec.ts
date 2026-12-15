import type { GfxController } from '@blocksuite/affine/std/gfx';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';
import { fileAction } from './app-menu';
import { assertLifetimeAcknowledged, saveSelectedTemplate, templateGraph } from './templates-fixtures';
import type { GanttChart } from '../src/gantt/model';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const trigger = (page: Page) => button(page, 'Gantt chart');
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Gantt chart' });
const nameField = (page: Page) => dialog(page).getByLabel('Task name');
const review = 'Review, 2026-06-03 to 2026-06-05, rose';

async function charts(page: Page) {
  const graph = await templateGraph(page);
  const surface = Object.values(graph.blocks).find(block => block['sys:flavour'] === 'affine:surface');
  return Object.values<{id: string; daliGantt: GanttChart}>(surface?.['prop:elements']?.value ?? {})
    .filter(item => item.daliGantt).map(({id, daliGantt}) => ({id, ...daliGantt}));
}

async function createSchedule(page: Page) {
  await trigger(page).click();
  await button(page, 'Add task').click();
  await nameField(page).fill('Review');
  await dialog(page).getByLabel('Start', {exact:true}).fill('2026-06-03');
  await dialog(page).getByLabel('End', {exact:true}).fill('2026-06-05');
  await dialog(page).getByLabel('Color').selectOption('rose');
  await button(page, 'Save task').click();
  await expect(button(page, review)).toBeVisible();
  await assertLifetimeAcknowledged(page);
  const saved = await charts(page);
  expect(saved).toMatchObject([{version:1, tasks:[{name:'Review',start:'2026-06-03',end:'2026-06-05',color:'rose'}]}]);
  return saved;
}

test('one native chart saves, reopens and allows a viewer to navigate only', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner','viewer']);
  try {
    const {owner, viewer} = board.pages;
    const saved = await createSchedule(owner);
    await button(owner,'Close Gantt chart').click();
    await expect(trigger(owner)).toBeFocused();
    await owner.reload();
    await expect.poll(() => charts(owner)).toEqual(saved);
    await trigger(owner).press('Enter');
    await expect(button(owner, review)).toBeVisible();
    await expect.poll(() => charts(viewer)).toEqual(saved);
    await trigger(viewer).click();
    await expect(dialog(viewer).getByText('Read only')).toBeVisible();
    await expect(button(viewer,'Add task')).toHaveCount(0);
    await button(viewer, review).click();
    await expect(nameField(viewer)).toHaveCount(0);
    await button(viewer,'Today').click();
    await viewer.keyboard.press('Escape');
    await expect(dialog(viewer)).toBeHidden();
    expect(await charts(viewer)).toEqual(saved);
  } finally { await board.close(); }
});

test('the chart header and invalid date stay usable on a narrow board', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = board.pages.owner;
    const saved = await createSchedule(page);
    await button(page, review).click();
    const end = dialog(page).getByLabel('End', { exact: true });
    await end.fill('2026-06-01');
    await button(page, 'Save task').click();
    await expect(end).toBeFocused();
    for (const width of [420, 320]) {
      await page.setViewportSize({ width, height: 480 });
      const header = dialog(page).locator('.gantt-heading');
      await expect.poll(() => header.locator('button').evaluateAll(buttons =>
        new Set(buttons.map(button => button.getBoundingClientRect().top)).size)).toBe(2);
      for (const control of ['Today', 'New chart', 'Add task', 'Close Gantt chart']) {
        await expect(button(page, control)).toBeInViewport({ ratio: 1 });
      }
      await expect(end).toBeInViewport({ ratio: 1 });
      await expect(dialog(page).getByRole('alert')).toBeInViewport({ ratio: 1 });
    }
    await dialog(page).getByLabel('Start', { exact: true }).fill('2026-06-01');
    await expect(dialog(page).getByRole('alert')).toHaveCount(0);
    await button(page, 'Cancel').click();
    expect(await charts(page)).toEqual(saved);
  } finally { await board.close(); }
});

test('peer changes preserve a local draft and block a stale save', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner','editor']);
  try {
    const {owner, editor} = board.pages;
    const saved = await createSchedule(owner);
    await expect.poll(() => charts(editor)).toEqual(saved);
    await trigger(editor).click();
    await button(editor,review).click();
    await nameField(editor).fill('Draft');
    await button(owner,review).click();
    await nameField(owner).fill('Confirmed');
    await button(owner,'Save task').click();
    await assertLifetimeAcknowledged(owner);
    await expect(dialog(editor).getByRole('alert')).toContainText('This task changed');
    await expect(nameField(editor)).toHaveValue('Draft');
    await expect(button(editor,'Save task')).toHaveCount(0);
    await editor.reload();
    await expect.poll(() => charts(editor)).toMatchObject([{tasks:[{ name:'Confirmed' }]}]);
  } finally { await board.close(); }
});

async function starter(page: Page) {
  await button(page, 'Templates').click();
  await button(page, 'Browse templates').click();
  await button(page, 'Preview Gantt chart').click();
  const preview = page.getByRole('dialog', { name: 'Gantt chart template', exact: true });
  await expect(preview.locator('img')).toBeVisible();
  await preview.getByRole('button', { name: 'Insert template', exact: true }).click();
  await expect(preview).toBeHidden();
  await assertLifetimeAcknowledged(page);
  const original = await charts(page);
  expect(original).toMatchObject([{tasks:[{name:'Customer interviews'}, {name:'Prototype'}, {name:'Pilot sessions'}, {name:'Launch'}]}]);
  return original[0]!;
}

test('gallery and private capture insert independent snapshots with fresh chart identities', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = board.pages.owner;
    const first = await starter(page);
    const preview = await saveSelectedTemplate(page, 'Synthetic schedule');
    await preview.getByRole('button', {name:'Insert template',exact:true}).click();
    await expect(preview).toBeHidden();
    await assertLifetimeAcknowledged(page);
    const copies = await charts(page);
    expect(copies).toHaveLength(2);
    const copy = copies.find(c => c.id !== first.id)!;
    expect(copy.tasks).toEqual(first.tasks);
    await trigger(page).click();
    await button(page, 'Launch, 2026-06-12 to 2026-06-12, rose').click();
    await nameField(page).fill('Publish');
    await button(page, 'Save task').click();
    await expect(button(page,'Publish, 2026-06-12 to 2026-06-12, rose')).toBeVisible();
    await assertLifetimeAcknowledged(page);
    await page.reload();
    await expect.poll(async () => (await charts(page)).find(c => c.id === first.id)).toEqual(first);
    expect((await charts(page)).find(c => c.id === copy.id)?.tasks.at(-1)?.name).toBe('Publish');
  } finally { await board.close(); }
});

test('new private board from a starter opens the original dates and activates editing', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = board.pages.owner;
    await page.goto('/?library=1');
    await button(page,'Create from template').click();
    await button(page,'Preview Gantt chart').click();
    const preview = page.getByRole('dialog',{name:'Gantt chart template',exact:true});
    await preview.getByLabel('Board name', {exact:true}).fill('Synthetic launch');
    await preview.getByRole('button',{name:'Create board',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Canvas: Synthetic launch',exact:true})).toBeVisible();
    const snapshot = await charts(page);
    expect(snapshot[0]?.tasks).toHaveLength(4);
    await trigger(page).click();
    await button(page, 'Launch, 2026-06-12 to 2026-06-12, rose').click();
    await dialog(page).getByLabel('End', {exact:true}).fill('2026-06-14');
    await button(page,'Save task').click();
    await expect(button(page, 'Launch, 2026-06-12 to 2026-06-14, rose')).toBeVisible();
    await assertLifetimeAcknowledged(page);
    await page.reload();
    await expect.poll(async () => (await charts(page))[0]?.tasks.at(-1)?.end).toBe('2026-06-14');
  } finally { await board.close(); }
});

test('lost insertion acknowledgement reconciles the original chart exactly once', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = board.pages.owner;
    let attempts = 0;
    await page.route('**/api/templates/insertions', async route => {
      attempts++;
      expect((await route.fetch()).status()).toBe(201);
      await route.fulfill({status:200,contentType:'application/json',body:'{'});
    });
    await page.route('**/api/templates/insertions/status', route => route.fulfill({status:200,contentType:'application/json',body:'{'}));
    await trigger(page).click();
    await button(page,'Check status').click();
    await expect.poll(async () => (await charts(page)).length).toBe(1);
    await page.reload();
    await trigger(page).click();
    await expect(button(page,'Add task')).toBeVisible();
    expect(await charts(page)).toHaveLength(1);
    expect(attempts).toBe(1);
  } finally { await board.close(); }
});

test('selection export draws labels and all four scheduled bars in PNG', async ({ browser, baseURL }, info) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = board.pages.owner;
    await starter(page);
    await fileAction(page, 'Export board');
    await page.getByRole('radio',{name:'PNG image'}).check();
    await page.locator('input[name="export-scope"][value="selection"]').check();
    await page.getByRole('radio',{name:'1×',exact:true}).check();
    const download = page.waitForEvent('download');
    await button(page,'Download').click();
    const file = await download;
    const chunks: Buffer[] = [];
    for await (const part of (await file.createReadStream())!) chunks.push(Buffer.from(part));
    const bytes = Buffer.concat(chunks);
    await file.saveAs(info.outputPath('schedule.png'));
    await info.attach('schedule', {path:info.outputPath('schedule.png'),contentType:'image/png'});
    const pixels = await page.evaluate(async encoded => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + encoded;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0,0,canvas.width,canvas.height).data;
      return [[17,115,105],[96,64,196],[40,93,159],[175,53,92],[33,28,53]].map(color => {
        let count = 0;
        for (let i=0; i<data.length; i+=4) if (color.every((v,j) => Math.abs(v-data[i+j]!) <= 3)) count++;
        return count;
      });
    }, bytes.toString('base64'));
    for (const count of pixels) expect(count).toBeGreaterThan(100);
  } finally { await board.close(); }
});


test('drag is one history step and Undo preserves a subsequent peer edit', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner','editor']);
  try {
    const {owner, editor} = board.pages;
    const initial = await createSchedule(owner);
    const rect = await dialog(owner).locator('.gantt-bar').boundingBox();
    if (!rect) throw new Error('Missing saved bar');
    const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
    await owner.mouse.move(x,y);
    await owner.mouse.down();
    await owner.mouse.move(x+96,y,{steps:8});
    await owner.mouse.up();
    const moved = 'Review, 2026-06-05 to 2026-06-07, rose';
    await expect(button(owner,moved)).toBeVisible();
    await button(owner,'Close Gantt chart').click();
    await assertLifetimeAcknowledged(owner);
    const shifted = await charts(owner);
    await button(owner,'Undo').click();
    await expect.poll(() => charts(owner)).toEqual(initial);
    await assertLifetimeAcknowledged(owner);
    await button(owner,'Redo').click();
    await expect.poll(() => charts(owner)).toEqual(shifted);
    await assertLifetimeAcknowledged(owner);
    await expect.poll(() => charts(editor)).toEqual(shifted);
    await trigger(editor).click();
    await button(editor,moved).click();
    await nameField(editor).fill('Peer revision');
    await button(editor,'Save task').click();
    await expect(button(editor,'Peer revision, 2026-06-05 to 2026-06-07, rose')).toBeVisible();
    await assertLifetimeAcknowledged(editor);
    const latest = await charts(editor);
    await expect.poll(() => charts(owner)).toEqual(latest);
    const undo = button(owner,'Undo');
    await expect(undo).toBeEnabled();
    await undo.click();
    await expect(owner.getByRole('status').filter({hasText:"Skipped an undo step to preserve someone else's changes."})).toBeVisible();
    await assertLifetimeAcknowledged(owner);
    await owner.reload();
    await expect.poll(() => charts(owner)).toEqual(latest);
  } finally { await board.close(); }
});

test('a held chart reservation excludes a second writer even on a different row', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner','editor']);
  let release = () => {};
  const held = new Promise<void>(resolve => { release = resolve; });
  try {
    const {owner, editor} = board.pages;
    const first = await starter(owner);
    await expect.poll(() => charts(editor)).toEqual([first]);
    await trigger(owner).click();
    await trigger(editor).click();
    await button(owner,'Launch, 2026-06-12 to 2026-06-12, rose').click();
    await nameField(owner).fill('Locked change');
    await button(editor,'Prototype, 2026-06-03 to 2026-06-08, violet').click();
    await nameField(editor).fill('Independent draft');
    let signal = () => {};
    const acquired = new Promise<void>(resolve => { signal = resolve; });
    await owner.route('**/live/reserve', async route => {
      const response = await route.fetch();
      expect(response.ok()).toBe(true);
      signal();
      await held;
      await route.fulfill({response});
    }, {times:1});
    await button(owner,'Save task').click();
    await acquired;
    await Promise.all([board.expectReservationConflict(first.id), button(editor,'Save task').click()]);
    await expect(dialog(editor).getByRole('alert')).toContainText('editing this object');
    await expect(nameField(editor)).toHaveValue('Independent draft');
    expect(await charts(editor)).toEqual([first]);
    release();
    await expect(button(owner,'Locked change, 2026-06-12 to 2026-06-12, rose')).toBeVisible();
    await assertLifetimeAcknowledged(owner);
    await expect.poll(() => charts(editor)).toEqual(await charts(owner));
    expect((await charts(editor))[0]!.tasks[1]?.name).toBe('Prototype');
  } finally { release(); await board.close(); }
});

test('losing write permission while editing leaves saved tasks intact', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner','editor']);
  try {
    const {owner, editor} = board.pages;
    const before = await createSchedule(owner);
    await expect.poll(() => charts(editor)).toEqual(before);
    await trigger(editor).click();
    await button(editor,review).click();
    await nameField(editor).fill('Revoked');
    board.service.database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?")
      .run(board.boardId, board.accounts.editor);
    await expect(editor.getByRole('button',{name:'Read only, Open save details'})).toBeVisible();
    await expect(button(editor,'Save task')).toHaveCount(0);
    await editor.reload();
    await trigger(editor).click();
    await expect(dialog(editor).getByText('Read only')).toBeVisible();
    expect(await charts(owner)).toEqual(before);
    expect(await charts(editor)).toEqual(before);
  } finally { await board.close(); }
});

test('fullscreen keyboard entry keeps tools distinct and restores focus', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = board.pages.owner;
    await page.bringToFront();
    await page.emulateMedia({reducedMotion:'reduce'});
    await button(page,'Main Menu').click();
    await page.getByRole('menuitem',{name:'View',exact:true}).click();
    await page.getByRole('menuitem',{name:'Full screen',exact:true}).press('Enter');
    const tools = page.locator('.board-tools--fullscreen');
    await expect(tools).toBeVisible();
    await trigger(page).press('Enter');
    await expect(button(page,'Add task')).toBeVisible();
    expect(await dialog(page).evaluate(el => document.fullscreenElement?.contains(el))).toBe(true);
    await button(page,'Add task').press('Enter');
    await expect(nameField(page)).toBeFocused();
    await nameField(page).fill('Unsent draft');
    await page.evaluate(() => {
      document.addEventListener('keydown', event => {
        if (event.isTrusted && event.key === 'Escape') document.body.dataset.escapeDelivered = 'yes';
      }, true);
    });
    await nameField(page).press('Escape');
    if (!await page.evaluate(() => document.body.dataset.escapeDelivered)) {
      // WebKit can consume Escape to exit fullscreen before dispatching a key event.
      await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true);
      await expect(nameField(page)).toBeFocused();
      await expect(nameField(page)).toHaveValue('Unsent draft');
      await page.keyboard.press('Escape');
    }
    await expect(nameField(page)).toHaveCount(0);
    await expect(dialog(page)).toBeVisible();
    await button(page,'Close Gantt chart').press('Enter');
    await expect(trigger(page)).toBeFocused();
    if (await page.evaluate(() => !!document.fullscreenElement)) {
      await expect(tools).toBeVisible();
      await page.evaluate(() => document.exitFullscreen());
    }
    await expect(page.locator('.djai-header')).toBeVisible();
    expect(await charts(page)).toMatchObject([{ tasks: [] }]);
  } finally { await board.close(); }
});


test('double-clicking the chart opens its schedule without creating native shape text', async ({ browser, baseURL }, info) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = board.pages.owner;
    const first = await starter(page);
    const before = await templateGraph(page);
    const center = await page.locator('affine-edgeless-root').evaluate((element,id) => {
      const {gfx} = element as HTMLElement & { gfx: GfxController };
      const model = gfx.getElementById(id);
      if (!model || !('elementBound' in model)) throw new Error('Missing native Gantt chart');
      const [x,y] = gfx.viewport.toViewCoord(model.x + model.w / 2, model.y + model.h / 2);
      const bounds = element.getBoundingClientRect();
      return {x:x+bounds.left, y:y+bounds.top};
    }, first.id);
    await page.mouse.dblclick(center.x,center.y);
    await expect(button(page,'Launch, 2026-06-12 to 2026-06-12, rose')).toBeVisible();
    await page.screenshot({path:info.outputPath('editor.png')});
    await button(page,'Close Gantt chart').click();
    await assertLifetimeAcknowledged(page);
    expect(await templateGraph(page)).toEqual(before);
    await page.screenshot({path:info.outputPath('canvas.png')});
  } finally { await board.close(); }
});

test('Gantt gallery narrows to one result, rejects empty search and recovers a failed thumbnail', async ({ browser, baseURL }) => {
  const board = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = board.pages.owner;
    const before = await templateGraph(page);
    await page.setViewportSize({ width: 420, height: 680 });
    await button(page,'Templates').click();
    await button(page,'Browse templates').click();
    const search = page.getByRole('searchbox', { name:'Search templates' });
    await search.fill('no matching schedule here');
    await expect(page.getByText(/No templates match/)).toBeVisible();
    await button(page,'Clear search').click();
    await expect(search).toHaveValue('');
    await search.fill('gantt');
    await expect(page.getByRole('button',{name:/^Preview /})).toHaveCount(1);
    await page.evaluate(() => {
      const original = HTMLCanvasElement.prototype.toBlob;
      (window as Window & { restoreGanttPreview?: () => void }).restoreGanttPreview = () => {
        HTMLCanvasElement.prototype.toBlob = original;
      };
      HTMLCanvasElement.prototype.toBlob = callback => callback(null);
    });
    await button(page,'Preview Gantt chart').click();
    await expect(page.getByText('Preview unavailable',{exact:true})).toBeVisible();
    await page.evaluate(() => (window as Window & { restoreGanttPreview?: () => void }).restoreGanttPreview!());
    await button(page,'Retry preview').click();
    const detail = page.getByRole('dialog',{ name:'Gantt chart template', exact:true });
    await expect(detail.locator('img')).toBeVisible();
    const bounds = await detail.locator('img').boundingBox();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(420);
    await expect(button(page,'Insert template')).toBeEnabled();
    expect(await templateGraph(page)).toEqual(before);
  } finally { await board.close(); }
});
