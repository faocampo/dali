import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';
import { assertLifetimeAcknowledged, templateGraph } from './templates-fixtures';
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
