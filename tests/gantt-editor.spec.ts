import { expect, test, type Locator, type Page } from '@playwright/test';
import { build } from 'vite';

// Run the actual editor with a controlled change sink, independent of board persistence.
let script: string, style: string;
test.beforeAll(async () => {
  const output = await build({
    configFile: false, logLevel: 'error', esbuild: { jsx: 'automatic' },
    build: { write: false, lib: { entry: 'tests/gantt-editor-harness.tsx', name: 'GanttFixture', formats: ['iife'] } },
    define: { 'process.env.NODE_ENV': '"production"' },
  });
  const bundle = Array.isArray(output) ? output[0] : output;
  if (!bundle || !('output' in bundle)) throw new Error('Missing editor fixture');
  for (const asset of bundle.output) {
    if (asset.type === 'chunk') script = asset.code;
    if (asset.type === 'asset' && asset.fileName.endsWith('.css')) style = String(asset.source);
  }
  expect(script && style).toBeTruthy();
});
async function mount(page: Page, empty = false) {
  await page.setContent('<body style="background:#f4f1f8" ' + (empty ? 'data-empty="true"' : '') + '><div id="fixture"></div></body>');
  await page.addStyleTag({ content: style });
  await page.addScriptTag({ content: script });
  await expect(page.getByRole('region', { name: 'Task timeline' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => true));
}
const action = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const inject = (page: Page, id: string) => page.locator('#' + id).evaluate((node: HTMLButtonElement) => node.click());
async function drag(page: Page, locator: Locator, days: number, release = true) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('Missing drag target');
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + days * 48, y, { steps: 8 });
  if (release) await page.mouse.up();
}

test('add, correct, edit and remove a single-day task with keyboard-accessible fields', async ({ page }) => {
  await mount(page, true);
  await expect(page.getByText('No tasks yet')).toBeVisible();
  await action(page, 'Add task').press('Enter');
  const name = page.getByLabel('Task name');
  await expect(name).toBeFocused();
  await action(page, 'Save task').click();
  await expect(page.getByRole('alert')).toHaveText('Enter a task name.');
  await name.fill('Review');
  await page.getByLabel('Start', { exact: true }).fill('2026-06-03');
  const end = page.getByLabel('End', { exact: true });
  await end.fill('2026-06-02');
  await page.getByLabel('Color').selectOption('rose');
  await action(page, 'Save task').click();
  await expect(end).toBeFocused();
  await expect(page.getByRole('alert')).toHaveText('End must be on or after Start.');
  await expect(page.locator('#count')).toHaveText('0');
  await end.fill('2026-06-03');
  await action(page, 'Save task').click();
  await expect(action(page, 'Add task')).toBeFocused();
  const task = action(page, 'Review, 2026-06-03 to 2026-06-03, rose');
  await expect(task).toBeVisible();
  await expect(page.locator('.gantt-bar')).toHaveCSS('width', '46px');
  await task.press('Enter');
  await end.fill('2026-06-05');
  await expect(page.locator('output')).toHaveText('3 days');
  await name.press('Enter');
  await expect(page.locator('.gantt-bar')).toHaveCSS('width', '142px');
  await page.locator('.gantt-name').click();
  await action(page, 'Remove task').click();
  await expect(page.getByText('No tasks yet')).toBeVisible();
  await expect(page.locator('#count')).toHaveText('3');
});

test('moving and resizing either endpoint applies one change per gesture across leap day', async ({ page }) => {
  await mount(page);
  const bar = page.locator('.gantt-bar').first();
  await drag(page, bar, 2);
  await expect(bar).toHaveAccessibleName(/2024-02-29 to 2024-03-03/);
  await expect(page.locator('form')).toHaveCount(0);
  await drag(page, bar.locator('[data-edge=start]'), -1);
  await expect(bar).toHaveAccessibleName(/2024-02-28 to 2024-03-03/);
  await drag(page, bar.locator('[data-edge=end]'), -4);
  await expect(bar).toHaveAccessibleName(/2024-02-28 to 2024-02-28/);
  await drag(page, bar, 1);
  await expect(bar).toHaveAccessibleName(/2024-02-29 to 2024-02-29/);
  await expect(page.locator('#count')).toHaveText('4');
  await bar.click();
  await expect(page.getByLabel('Start', { exact: true })).toHaveValue('2024-02-29');
});

test('Escape, pointer cancellation and lost capture restore the original dates', async ({ page }) => {
  await mount(page);
  const bar = page.locator('.gantt-bar').first();
  for (const method of ['Escape', 'pointercancel', 'lostpointercapture']) {
    await drag(page, bar, 3, false);
    await expect(bar).toHaveAccessibleName(/2024-03-01 to 2024-03-04/);
    if (method === 'Escape') await page.keyboard.press('Escape');
    else await bar.dispatchEvent(method);
    await page.mouse.up();
    await expect(bar).toHaveAccessibleName(/2024-02-27 to 2024-03-01/);
    await expect(page.locator('#count')).toHaveText('0');
    await expect(page.locator('form')).toHaveCount(0);
  }
});

test('scroll rebases without a date jump, keeps labels pinned, and Today uses local time', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-06-03T01:30:00Z'));
  await mount(page);
  const grid = page.getByRole('region', { name: 'Task timeline' });
  const pinned = page.locator('.gantt-name').first();
  const x = (await pinned.boundingBox())!.x;
  const firstDay = page.locator('.gantt-days time').first();
  await expect(firstDay).toHaveAttribute('datetime', '2024-02-25');
  await grid.press('ArrowRight');
  await expect(firstDay).toHaveAttribute('datetime', '2024-02-26');
  await grid.evaluate(el => { el.scrollLeft += 65 * 48; });
  await expect(firstDay).toHaveAttribute('datetime', '2024-05-01');
  await expect.poll(() => grid.evaluate(el => el.scrollLeft)).toBe(90 * 48);
  expect((await pinned.boundingBox())!.x).toBeCloseTo(x);
  await action(page, 'Today').click();
  const expected = await page.evaluate(() => new Intl.DateTimeFormat('sv-SE').format(new Date()));
  await expect(page.locator('[aria-current=date]')).toHaveAttribute('datetime', expected);
  await expect(page.locator('#count')).toHaveText('0');
});

test('peer changes and access loss preserve drafts and prevent stale writes', async ({ page }) => {
  await mount(page);
  await page.locator('.gantt-name').first().click();
  await page.getByLabel('Task name').fill('Local draft');
  await inject(page, 'peer');
  await expect(page.getByLabel('Task name')).toHaveValue('Local draft');
  await expect(page.getByRole('alert')).toContainText('This task changed');
  await action(page, 'Reload task').click();
  await expect(page.getByLabel('Task name')).toHaveValue('Peer edit');
  await inject(page, 'role');
  await expect(action(page, 'Save task')).toBeDisabled();
  await action(page, 'Cancel').click();
  await expect(page.locator('.gantt-bar').first()).toBeDisabled();
  await action(page, 'Today').click();
  await expect(page.locator('[aria-current=date]')).toBeVisible();
  await page.locator('.gantt-name').first().press('Enter');
  await expect(page.locator('.gantt-days time').first()).toHaveAttribute('datetime', '2024-02-25');
  await expect(page.locator('form')).toHaveCount(0);
  await expect(page.locator('#count')).toHaveText('0');
});

test('resizing keeps the focused date and its correction visible together', async ({ page }) => {
  await mount(page);
  await page.locator('.gantt-name').first().click();
  const end = page.getByLabel('End', { exact: true });
  await end.fill('2024-02-01');
  await action(page, 'Save task').click();
  const message = page.getByRole('alert');
  await expect(end).toHaveAccessibleDescription('End must be on or after Start.');
  for (const [width, height] of [[640, 400], [375, 667], [320, 480]] as const) {
    await page.setViewportSize({ width, height });
    await expect(end).toBeFocused();
    await expect(end).toHaveValue('2024-02-01');
    await expect(end).toBeInViewport({ ratio: 1 });
    await expect(message).toBeInViewport({ ratio: 1 });
    await expect.poll(() => end.evaluate(el => el.getBoundingClientRect().top >=
      document.querySelector('.gantt-heading')!.getBoundingClientRect().bottom)).toBe(true);
    await expect(action(page, 'Close Gantt chart')).toBeInViewport({ ratio: 1 });
  }
  await end.fill('2024-03-02');
  await expect(message).toHaveCount(0);
  await action(page, 'Save task').click();
  await expect(page.locator('#count')).toHaveText('1');
});

test('narrow editor retains a long name and retries a failed change', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 });
  await mount(page);
  await page.locator('.gantt-name').first().click();
  const long = 'Release planning '.repeat(12).trim();
  await page.getByLabel('Task name').fill(long);
  await inject(page, 'failure');
  await action(page, 'Save task').click();
  await expect(page.getByLabel('Task name')).toHaveValue(long);
  await expect(page.getByRole('alert')).toContainText('Reconnect');
  expect(await page.locator('.gantt-editor').evaluate(el => el.clientWidth === el.scrollWidth)).toBe(true);
  await inject(page, 'failure');
  await action(page, 'Save task').click();
  await expect(page.locator('.gantt-name').first()).toHaveAccessibleName(new RegExp(long));
  await expect(page.locator('#count')).toHaveText('1');
});

test('losing permission or a peer change during a drag cancels the pending gesture', async ({ page }) => {
  await mount(page);
  const bar = page.locator('.gantt-bar').first();
  for (const reason of ['peer', 'role']) {
    await drag(page, bar, 1, false);
    await expect(bar).toHaveAccessibleName(/2024-02-28 to 2024-03-02/);
    await inject(page, reason);
    await expect(bar).toHaveAccessibleName(/Peer edit, 2024-02-27 to 2024-03-01/);
    await page.mouse.up();
    await expect(page.locator('#count')).toHaveText('0');
  }
});

test('calendar stays navigable at both year limits without extra columns', async ({ page }) => {
  await mount(page, true);
  for (const date of ['9999-12-31', '0001-01-01']) {
    await action(page, 'Add task').click();
    await page.getByLabel('Task name').fill('Milestone ' + date);
    await page.getByLabel('Start', { exact: true }).fill(date);
    await page.getByLabel('End', { exact: true }).fill(date);
    await action(page, 'Save task').click();
    await expect(page.locator('time[datetime="' + date + '"]')).toBeInViewport();
    await expect(page.getByRole('button', { name: 'Schedule Milestone ' + date })).toBeInViewport();
    await action(page, 'Today').click();
    await expect(page.locator('[aria-current=date]')).toBeInViewport();
  }
});

test('pending submission takes one request and preserves focus after confirmation', async ({ page }) => {
  await mount(page, true);
  await inject(page, 'hold');
  await action(page, 'Add task').click();
  await page.getByLabel('Task name').fill('Publish');
  await page.getByLabel('Task name').press('Enter');
  await expect(action(page, 'Saving…')).toBeDisabled();
  await expect(action(page, 'Add task')).toBeDisabled();
  await expect(action(page, 'Cancel')).toBeDisabled();
  await page.locator('form').evaluate((form: HTMLFormElement) => form.requestSubmit());
  await expect(page.locator('#count')).toHaveText('1');
  await expect(page.locator('.gantt-row')).toHaveCount(0);
  await inject(page, 'release');
  await expect(page.locator('.gantt-row')).toHaveCount(1);
  await expect(action(page, 'Add task')).toBeFocused();
});

test('tasks with identical names and dates remain independent when editing the second row', async ({ page }) => {
  await mount(page, true);
  for (let row = 0; row < 2; row++) {
    await action(page, 'Add task').click();
    await page.getByLabel('Task name').fill('Review');
    await page.getByLabel('Start', {exact:true}).fill('2026-06-03');
    await page.getByLabel('End', {exact:true}).fill('2026-06-03');
    await action(page, 'Save task').click();
  }
  const tasks = page.locator('.gantt-name');
  await expect(tasks).toHaveCount(2);
  await tasks.nth(1).click();
  await page.getByLabel('Task name').fill('Revised');
  await action(page, 'Save task').click();
  await expect(tasks.first()).toHaveAccessibleName('Review, 2026-06-03 to 2026-06-03, violet');
  await expect(tasks.last()).toHaveAccessibleName('Revised, 2026-06-03 to 2026-06-03, violet');
  await expect(page.locator('#count')).toHaveText('3');
});
