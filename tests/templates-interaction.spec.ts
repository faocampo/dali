import type { Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { setupFollowBoard, readNativeCamera } from './follow-me-fixtures';
import { publishProofTemplate, templateGraph } from './templates-fixtures';

async function openGallery(page: Page) {
  await page.getByRole('button', { name: 'Templates', exact: true }).click();
  await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
  return page.getByRole('dialog', { name: 'Templates', exact: true });
}

test('@10-11-interaction gallery keyboard order topmost Escape and exact focus restoration', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner;
    await publishProofTemplate(page, h.boardId, 'Équipe 東京 🎨');
    const invoker = page.getByRole('button', { name: 'Templates', exact: true });
    const dialog = await openGallery(page);
    await expect(dialog.getByRole('heading', { name: 'Templates', exact: true })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('button', { name: 'Close templates' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('tab', { name: 'Built-in' })).toBeFocused();
    await page.keyboard.press('End');
    await expect(dialog.getByRole('tab', { name: 'My templates' })).toBeFocused();
    await expect(dialog.getByRole('tabpanel', { name: 'My templates' })).toBeVisible();
    await page.keyboard.press('Home'); await page.keyboard.press('ArrowRight');
    await expect(dialog.getByRole('tab', { name: 'My templates' })).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('searchbox', { name: 'Search templates' })).toBeFocused();
    await page.keyboard.press('Tab');
    const preview = dialog.getByRole('button', { name: 'Preview Équipe 東京 🎨', exact: true });
    await expect(preview).toBeFocused(); await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Back to templates' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible(); await expect(preview).toBeFocused();
    const actions = dialog.getByRole('button', { name: 'Actions for Équipe 東京 🎨' });
    await actions.focus(); await page.keyboard.press('Space');
    await expect(dialog.getByRole('button', { name: 'Rename template', exact: true })).toBeVisible();
    await page.keyboard.press('Escape'); await expect(dialog).toBeVisible();
    await expect(actions).toBeFocused(); await expect(actions).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Escape'); await expect(dialog).toHaveCount(0); await expect(invoker).toBeFocused();
    await page.getByRole('button', { name: 'Layers', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Close layers', exact: true })).toBeVisible();
    await openGallery(page);
    await expect(page.getByRole('button', { name: 'Close layers', exact: true })).toHaveCount(0);
    await page.keyboard.press('Escape'); await expect(dialog).toHaveCount(0); await expect(invoker).toBeFocused();
  } finally { await h.close(); }
});

test('@10-11-interaction capture IME Unicode keyboard containment and reduced viewport', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner;
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('affine-edgeless-root').evaluate((element, ids) => (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: [ids[0]!], editing: false }), h.shapeIds);
    const before = await templateGraph(page), camera = await readNativeCamera(page);
    const invoker = page.getByRole('button', { name: 'Templates', exact: true });
    await invoker.click();
    await page.getByRole('button', { name: 'Save as template', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Save selection as template', exact: true });
    const name = dialog.getByRole('textbox', { name: 'Template name', exact: true });
    await expect(name).toBeFocused(); await expect(dialog.getByRole('button', { name: 'Save template', exact: true })).toBeEnabled();
    const unicode = '東京 🎨 Équipe '.repeat(8);
    await name.fill(unicode);
    await name.dispatchEvent('compositionstart', { data: '東' });
    await name.dispatchEvent('keydown', { key: 'Enter', code: 'Enter', isComposing: true });
    await name.dispatchEvent('keydown', { key: 'Escape', code: 'Escape', isComposing: true });
    await expect(dialog).toBeVisible(); await expect(name).toHaveValue(unicode);
    expect(h.service.database.prepare('SELECT count(*) AS count FROM templates').get()).toEqual({ count: 0 });
    await name.dispatchEvent('compositionend', { data: '東京' });
    await dialog.getByRole('button', { name: 'Save template', exact: true }).focus();
    await page.keyboard.press('Tab'); await expect(name).toBeFocused();
    await page.keyboard.press('Shift+Tab'); await expect(dialog.getByRole('button', { name: 'Save template', exact: true })).toBeFocused();
    await name.focus();
    for (const key of ['ControlOrMeta+z', 'ControlOrMeta+y', 'ControlOrMeta+a', 'Delete']) await page.keyboard.press(key);
    expect(await templateGraph(page)).toEqual(before); expect(await readNativeCamera(page)).toEqual(camera);
    await page.setViewportSize({ width: 320, height: 400 });
    await name.fill(unicode); await name.scrollIntoViewIfNeeded();
    const bounds = await name.boundingBox(); expect(bounds!.x).toBeGreaterThanOrEqual(16); expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(304);
    expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    expect(await dialog.evaluate(element => getComputedStyle(element).animationName)).toBe('none');
    await dialog.getByRole('button', { name: 'Discard template draft' }).click();
    await expect(dialog).toHaveCount(0);
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(invoker).toBeFocused();
    expect(h.service.database.prepare('SELECT count(*) AS count FROM templates').get()).toEqual({ count: 0 });
  } finally { await h.close(); }
});

test('@10-11-interaction modal isolates canvas while preserving comment voting and timer drafts', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner;
    await page.locator('affine-edgeless-root').evaluate((element, ids) => (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: [ids[0]!], editing: false }), h.shapeIds);
    await page.getByRole('button', { name: 'Timer', exact: true }).click();
    await page.getByRole('spinbutton', { name: 'Minutes', exact: true }).fill('12');
    await openGallery(page); await expect(page.getByRole('region', { name: 'Timer controls' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Close templates' }).click();
    await page.getByRole('button', { name: 'Timer', exact: true }).click();
    await expect(page.getByRole('spinbutton', { name: 'Minutes', exact: true })).toHaveValue('12');
    await page.keyboard.press('Escape');
    await page.locator('editor-toolbar').getByRole('button', { name: /^(Add comment|Open comments)$/ }).click();
    const composer = page.getByRole('textbox', { name: 'Write a comment', exact: true });
    await composer.fill('Synthetic retained template discussion');
    await expect(page.locator('.comment-draft-state[aria-label="Saved on this device"]')).toBeVisible();
    await openGallery(page); await expect(page.getByRole('dialog', { name: 'Comments', exact: true })).toHaveCount(0);
    const before = await templateGraph(page), camera = await readNativeCamera(page);
    await page.getByRole('searchbox', { name: 'Search templates' }).fill('Roadmap');
    await page.keyboard.press('Delete'); await page.keyboard.press('ControlOrMeta+z');
    await page.mouse.move(4, 400); await page.mouse.down(); await page.mouse.move(40, 500); await page.mouse.up();
    await page.mouse.wheel(400, 300);
    expect(await templateGraph(page)).toEqual(before); expect(await readNativeCamera(page)).toEqual(camera);
    expect(h.service.database.prepare('SELECT count(*) AS count FROM voting_sessions').get()).toEqual({ count: 0 });
    await page.getByRole('button', { name: 'Close templates' }).click();
    await page.locator('editor-toolbar').getByRole('button', { name: /^(Add comment|Open comments)$/ }).click();
    await expect(composer).toHaveValue('Synthetic retained template discussion');
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Invite Synthetic Owner' }).check();
    await page.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' }).fill('7');
    await openGallery(page); await expect(page.getByRole('region', { name: 'Voting controls' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Close templates' }).click();
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByRole('checkbox', { name: 'Invite Synthetic Owner' })).toBeChecked();
    await expect(page.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' })).toHaveValue('7');
  } finally { await h.close(); }
});

test('@10-11-interaction actual fullscreen portals preserve presentation eligibility through close and insert', async ({ browser, baseURL }, info) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  const page = h.pages.owner;
  await page.evaluate(() => {
    const trace: unknown[] = [];
    (window as Window & { templateFullscreenTrace?: unknown[] }).templateFullscreenTrace = trace;
    for (const event of ['fullscreenchange', 'fullscreenerror', 'focusin']) document.addEventListener(event, () => {
      trace.push({ event, time: performance.now(), fullscreen: document.fullscreenElement?.tagName ?? null,
        active: document.activeElement?.tagName, label: document.activeElement?.getAttribute('aria-label') });
    });
    for (const event of ['pointerdown', 'click']) document.addEventListener(event, value => {
      const target = value.target as Element;
      trace.push({ event, time: performance.now(), tag: target.tagName, text: target.closest('button')?.getAttribute('aria-label') ?? target.closest('button')?.textContent, fullscreen: document.fullscreenElement?.tagName ?? null });
    }, true);
  });
  const mark = (stage: string) => page.evaluate(stage => {
    (window as Window & { templateFullscreenTrace?: unknown[] }).templateFullscreenTrace?.push({ stage, time: performance.now(), fullscreen: document.fullscreenElement?.tagName ?? null });
  }, stage);
  try {
    await mark('before presentation start');
    await page.getByRole('button', { name: 'Start presenting', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Stop presenting', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.fullscreenElement !== null)).toBe(true);
    await expect(page.getByRole('button', { name: 'Templates', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Save as template', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Stop presenting', exact: true }).click();
    await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true);
    await mark('presentation stopped');
    const select = page.getByRole('button', { name: 'Select', exact: true });
    await select.evaluate(element => element.addEventListener('click', () => {
      void document.querySelector<HTMLElement>('[data-presentation-root]')!.requestFullscreen();
    }, { once: true }));
    await select.click();
    await expect.poll(() => page.evaluate(() => document.fullscreenElement !== null)).toBe(true);
    await mark('native fullscreen entered');
    const gallery = await openGallery(page);
    await mark('gallery opened');
    expect(await gallery.evaluate(element => document.fullscreenElement?.contains(element))).toBe(true);
    await gallery.getByRole('button', { name: 'Preview Roadmap', exact: true }).click();
    const detail = page.getByRole('dialog', { name: 'Roadmap template', exact: true });
    await expect(detail.getByRole('button', { name: 'Insert template', exact: true })).toBeEnabled();
    await mark('detail ready');
    await detail.getByRole('button', { name: 'Close templates' }).click();
    await mark('detail closed');
    expect(await page.evaluate(() => document.fullscreenElement !== null)).toBe(true);
    await expect(page.getByRole('button', { name: 'Stop presenting', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button', { name: 'Save as template', exact: true }).click();
    const capture = page.getByRole('dialog', { name: /^Save .* as template$/ });
    expect(await capture.evaluate(element => document.fullscreenElement?.contains(element))).toBe(true);
    await capture.getByRole('button', { name: 'Discard template draft' }).click();
    await openGallery(page); await page.getByRole('button', { name: 'Preview Roadmap', exact: true }).click();
    await page.getByRole('button', { name: 'Insert template', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('status').filter({ hasText: /Template (inserted|placed)/ })).toBeVisible();
    expect(await page.evaluate(() => document.fullscreenElement !== null)).toBe(true);
    await expect(page.getByRole('button', { name: 'Stop presenting', exact: true })).toHaveCount(0);
    await info.attach('native-review-boundary', { body: 'Automated presentation disables template mutation entries. Separate actual fullscreen was activated by a trusted Select-button click and the native browser API; portal containment and insertion preserve inactive presentation. Physical Escape, native IME candidate selection and touch keyboard require separate human review in Plan 10-12.', contentType: 'text/plain' });
    await page.evaluate(() => document.exitFullscreen());
    await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true);
  } finally {
    await mkdir(info.outputDir, { recursive: true });
    const tracePath = info.outputPath('fullscreen-transitions.json');
    await writeFile(tracePath, JSON.stringify(await page.evaluate(() => (window as Window & { templateFullscreenTrace?: unknown[] }).templateFullscreenTrace), null, 2));
    await info.attach('fullscreen-transition-trace', { path: tracePath, contentType: 'application/json' });
    await h.close();
  }
});

test('@10-11-interaction rename IME and unresolved operation keep topmost modal until receipt', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner;
    const saved = await publishProofTemplate(page, h.boardId, 'Synthetic rename');
    await openGallery(page); await page.getByRole('tab', { name: 'My templates' }).click();
    await page.getByRole('button', { name: 'Actions for Synthetic rename' }).click();
    await page.getByRole('button', { name: 'Rename template', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Rename template', exact: true });
    const input = dialog.getByRole('textbox', { name: 'Template name' });
    await expect(input).toBeFocused(); await input.fill('東京 Équipe 🎨');
    await input.dispatchEvent('compositionstart', { data: '東' });
    const accepted = await input.evaluate(element => element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true, isComposing: true })));
    expect(accepted, 'IME Enter must cancel native form submission').toBe(false);
    await input.dispatchEvent('compositionend', { data: '東京' });
    let posts = 0;
    await page.route('**/api/templates', async route => {
      if (route.request().method() !== 'POST') { await route.continue(); return; }
      posts++; const response = await route.fetch(); expect(response.status()).toBe(200);
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });
    await dialog.getByRole('button', { name: 'Save name' }).click();
    await expect(dialog.getByRole('button', { name: 'Check status' })).toBeEnabled();
    await expect(dialog.getByRole('button', { name: 'Keep name' })).toBeDisabled();
    await expect(input).toBeDisabled(); await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible(); expect(posts).toBe(1);
    expect(h.service.database.prepare('SELECT name,revision FROM templates WHERE id=?').get(saved.templateId)).toEqual({ name: '東京 Équipe 🎨', revision: 2 });
    await dialog.getByRole('button', { name: 'Check status' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Actions for 東京 Équipe 🎨' })).toBeFocused();
    expect(posts).toBe(1);
  } finally { await h.close(); }
});

test('@10-11-interaction modal pointer and insertion preserve live ballot and running timer', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner;
    await openGallery(page); await page.getByRole('button', { name: 'Preview Roadmap', exact: true }).click();
    await page.getByRole('button', { name: 'Insert template', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await page.locator('affine-edgeless-root').evaluate(element => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const card = gfx.gfxElements.find(model => 'type' in model && model.type === 'shape' && 'text' in model && model.text != null && String(model.text).trim());
      if (!card) throw new Error('Roadmap must have a real labeled card');
      gfx.selection.set({ elements: [card.id], editing: false });
    });
    await page.getByRole('button', { name: 'Timer', exact: true }).click();
    await page.getByRole('spinbutton', { name: 'Minutes', exact: true }).fill('10');
    await page.getByRole('button', { name: 'Start timer', exact: true }).click();
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Invite Synthetic Owner' }).check();
    await page.getByRole('button', { name: 'Start voting', exact: true }).click();
    await page.getByRole('button', { name: 'Join voting', exact: true }).click();
    const badge = page.locator('[data-voting-badge]');
    await expect(badge).toHaveCount(1);
    await expect(badge).toHaveAttribute('aria-label', /Your votes: 0$/);
    const target = await badge.boundingBox(); expect(target).toBeTruthy();
    const timer = h.service.database.prepare('SELECT * FROM board_timers').all();
    const ballots = h.service.database.prepare('SELECT * FROM voting_ballots').all();
    const sessions = h.service.database.prepare('SELECT * FROM voting_sessions').all();
    const graph = await templateGraph(page);
    await openGallery(page);
    await page.mouse.click(target!.x + target!.width / 2, target!.y + target!.height / 2);
    expect(await templateGraph(page)).toEqual(graph);
    expect(h.service.database.prepare('SELECT * FROM voting_ballots').all()).toEqual(ballots);
    await page.getByRole('button', { name: 'Close templates' }).click();
    await expect(badge).toHaveAttribute('aria-label', /Your votes: 0$/);
    expect(h.service.database.prepare('SELECT * FROM board_timers').all()).toEqual(timer);
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByText(/of .* votes remaining/)).toBeVisible();
    await page.getByRole('button', { name: 'Close voting controls' }).click();
    const beforeInsertion = await page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.gfxElements.map(model => model.id));
    await openGallery(page);
    await page.getByRole('button', { name: 'Preview Roadmap', exact: true }).click();
    await page.getByRole('button', { name: 'Insert template', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    const afterInsertion = await page.locator('affine-edgeless-root').evaluate(element => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      return { ids: gfx.gfxElements.map(model => model.id), selected: gfx.selection.selectedElements.map(model => model.id) };
    });
    expect(afterInsertion.ids.length).toBeGreaterThan(beforeInsertion.length);
    expect(afterInsertion.ids).toEqual(expect.arrayContaining(beforeInsertion));
    expect(afterInsertion.selected.length).toBeGreaterThan(0);
    expect(afterInsertion.selected.every(id => !beforeInsertion.includes(id))).toBe(true);
    expect(h.service.database.prepare('SELECT * FROM voting_ballots').all()).toEqual(ballots);
    expect(h.service.database.prepare('SELECT * FROM voting_sessions').all()).toEqual(sessions);
    expect(h.service.database.prepare('SELECT * FROM board_timers').all()).toEqual(timer);
    await page.getByRole('button', { name: /^Timer: / }).click();
    await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeEnabled();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByText('5 of 5 votes remaining', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: /^Locate card:/ }).click();
    await page.getByRole('button', { name: 'Close voting controls' }).click();
    await expect(badge).toHaveCount(1); await expect(badge).toHaveAttribute('aria-label', /Your votes: 0$/);
    await badge.click(); await expect(badge).toHaveAttribute('aria-label', /Your votes: 1$/);
  } finally { await h.close(); }
});
