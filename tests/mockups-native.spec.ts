import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import * as Y from 'yjs';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts, syntheticCanaries } from './access-fixtures';
import { addStickyNote } from './sticky-tool';
import { readRecoveryEpoch } from '../server/storage/recovery-state';
import { templateGraph, observeTemplateGraph, templateEmissions, assertLifetimeAcknowledged } from './templates-fixtures';
import { mockupBackgroundPixels, mockupFrames, mockupHeading, mockupPoint, mockupContent, setupMockupBoard, selectMockupFrame } from './mockups-fixtures';

async function insertGestureScreen(page: Page) {
  await page.getByRole('button', { name: 'Mockups', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Mockups', exact: true });
  // Supports both the tracer detail and the completed catalog's initial gallery.
  const card = dialog.getByRole('button', { name: 'Preview Dashboard', exact: true });
  if (await card.count()) await card.click();
  await expect(dialog.getByRole('img', { name: 'Dashboard preview', exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Insert screen', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await assertLifetimeAcknowledged(page);
  return (await mockupFrames(page))[0]!;
}

async function mouseDownForCancellation(page: Page, gesture: 'resize' | 'drag') {
  const capture = await page.evaluateHandle(() => ({
    pointer: new Promise<{ pointerId: number; pointerType: string; isPrimary: boolean }>(resolve => {
      const down = (event: PointerEvent) => {
        if (!event.isTrusted) return;
        window.removeEventListener('pointerdown', down, true);
        resolve({ pointerId: event.pointerId, pointerType: event.pointerType, isPrimary: event.isPrimary });
      };
      window.addEventListener('pointerdown', down, true);
    }),
  }));
  try {
    await page.mouse.down();
    const pointer = await capture.evaluate(value => value.pointer);
    const path = test.info().outputPath(`cancelled-${gesture}-pointer.json`);
    await writeFile(path, JSON.stringify(pointer));
    await test.info().attach(`cancelled-${gesture}-pointer`, { path, contentType: 'application/json' });
    return pointer;
  } finally {
    await capture.dispose();
  }
}

async function resizeScreen(page: Page, id: string, handle: string, dx: number, dy: number, cancel: boolean | 'pointer' = false) {
  await selectGestureObjects(page, [id]);
  const target = page.locator(`.handle[aria-label="${handle}"] .resize`).first();
  await expect(target).toBeVisible();
  const rect = (await target.boundingBox())!;
  const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
  const original = await gestureModel(page, id);
  await page.mouse.move(x, y);
  const pointer = cancel === 'pointer' ? await mouseDownForCancellation(page, 'resize') : undefined;
  if (!pointer) await page.mouse.down();
  const preview = page.locator('.live-creation-preview rect');
  await expect(preview).toBeVisible();
  const start = await preview.evaluate(element => element.outerHTML);
  await page.mouse.move(x + dx, y + dy, { steps: 8 });
  await expect.poll(() => preview.evaluate(element => element.outerHTML)).not.toBe(start);
  expect((await gestureModel(page, id)).xywh, 'frame preview is private until complete targets are reserved on release').toBe(original.xywh);
  if (cancel) {
    if (cancel === 'pointer') await page.locator('editor-host').dispatchEvent('pointercancel', { ...pointer!, clientX: x + dx, clientY: y + dy });
    else await page.keyboard.press('Escape');
    await expect(preview, 'cancellation removes the private preview before mouse release').toHaveCount(0);
    expect((await gestureModel(page, id)).xywh).toBe(original.xywh);
    await page.mouse.up();
  } else {
    await Promise.all([page.waitForResponse(response => response.url().endsWith('/live/reserve') && response.ok(), { timeout: 10000 }), page.mouse.up()]);
  }
  await expect(preview).toHaveCount(0);
  await assertLifetimeAcknowledged(page);
}

async function gestureModel(page: Page, id: string) {
  return page.locator('affine-edgeless-root').evaluate((element, id) => {
    const model = (element as HTMLElement & { gfx: GfxController }).gfx.getElementById(id)!;
    if (!('elementBound' in model)) throw new Error('Missing graphic model');
    return { xywh: model.xywh, locked: model.isLocked(), text: 'text' in model ? String(model.text) : '' };
  }, id);
}

async function selectGestureObjects(page: Page, ids: string[]) {
  await page.getByRole('button', { name: 'Select', exact: true }).click();
  await page.keyboard.press('Escape');
  await page.locator('affine-edgeless-root').evaluate((element, ids) => {
    (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: ids, editing: false });
  }, ids);
  await page.locator('editor-host').focus();
}

async function dragScreen(page: Page, id: string, cancel: boolean | 'pointer' = false) {
  await selectGestureObjects(page, [id]);
  const title = (await page.locator(`affine-frame-title[data-id="${id}"]`).boundingBox())!;
  const x = title.x + title.width / 2, y = title.y + title.height / 2;
  const original = await gestureModel(page, id);
  await page.mouse.move(x, y);
  const [, pointer] = await Promise.all([
    page.waitForResponse(response => response.url().endsWith('/live/reserve') && response.ok(), { timeout: 10000 }),
    cancel === 'pointer' ? mouseDownForCancellation(page, 'drag') : page.mouse.down(),
  ]);
  await page.mouse.move(x + 55, y + 35, { steps: 8 });
  if (cancel) {
    await expect.poll(async () => (await gestureModel(page, id)).xywh).not.toBe(original.xywh);
    if (cancel === 'pointer') await page.locator('editor-host').dispatchEvent('pointercancel', { ...pointer!, clientX: x + 55, clientY: y + 35 });
    else await page.keyboard.press('Escape');
  }
  await page.mouse.up(); await assertLifetimeAcknowledged(page);
}

test('@11-02-handles all eight boundaries preserve children through shrink and subsequent screen movement', async ({ browser, baseURL }) => {
  const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown;
  try {
    const frame = await insertGestureScreen(page), content = await mockupContent(page, frame.id);
    await observeTemplateGraph(page); await observeTemplateGraph(peer);
    for (const handle of ['top-left', 'top', 'top-right', 'right', 'bottom-right', 'bottom', 'bottom-left', 'left']) {
      const before = await templateGraph(page);
      await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(before.blocks);
      for (const participant of [page, peer]) await participant.locator('editor-host').evaluate(element => {
        (element as HTMLElement & { templateEmissions: unknown[] }).templateEmissions = [];
      });
      await resizeScreen(page, frame.id, handle, handle.includes('left') ? -20 : handle.includes('right') ? 20 : 0,
        handle.includes('top') ? -15 : handle.includes('bottom') ? 15 : 0);
      const after = await templateGraph(page);
      expect(after.blocks[frame.id]!['prop:xywh'], handle).not.toEqual(before.blocks[frame.id]!['prop:xywh']);
      expect(await mockupContent(page, frame.id), handle).toEqual(content);
      expect((await mockupFrames(page))[0]!.children, handle).toEqual(frame.children);
      expect(after.undo, handle).toBe(before.undo + 1);
      await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(after.blocks);
      expect(await templateEmissions(page), `${handle} commits one complete local graph`).toEqual([after.blocks]);
      expect(await templateEmissions(peer), `${handle} exposes one complete peer graph`).toEqual([after.blocks]);
      await page.getByRole('button', { name: 'Undo', exact: true }).click();
      await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(before.blocks);
    }
    const box = (await page.locator('affine-frame').boundingBox())!;
    await resizeScreen(page, frame.id, 'bottom-right', -box.width * 0.8, -box.height * 0.8);
    expect(await mockupContent(page, frame.id)).toEqual(content);
    const shrunken = await templateGraph(page);
    await dragScreen(page, frame.id);
    const moved = await templateGraph(page);
    expect(moved.blocks[frame.id]!['prop:xywh']).not.toEqual(shrunken.blocks[frame.id]!['prop:xywh']);
    expect(await mockupContent(page, frame.id), 'outlying children move with the shrunken screen').toEqual(content);
    expect((await mockupFrames(page))[0]!.children).toEqual(frame.children);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(moved.blocks);
    await dragScreen(page, frame.id, true);
    expect((await templateGraph(page)).blocks, 'Escape discards the complete active screen movement').toEqual(moved.blocks);
    expect((await templateGraph(page)).undo).toBe(moved.undo);
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

test('@11-02-handles nested native groups keep their leaf sizes and offsets', async ({ browser, baseURL }) => {
  const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown;
  try {
    const frame = await insertGestureScreen(page);
    const group = async (ids: string[]) => {
      await selectGestureObjects(page, ids);
      await page.getByRole('button', { name: 'More', exact: true }).click();
      await page.getByRole('button', { name: 'Group section', exact: true }).click();
      await expect.poll(() => page.locator('affine-edgeless-root').evaluate((element, ids) => {
        const selected = (element as HTMLElement & { gfx: GfxController }).gfx.selection.selectedIds;
        return selected.length === 1 && !ids.includes(selected[0]!);
      }, ids)).toBe(true);
      await assertLifetimeAcknowledged(page);
      return page.locator('affine-edgeless-root').evaluate(element =>
        (element as HTMLElement & { gfx: GfxController }).gfx.selection.selectedIds[0]!);
    };
    const inner = await group(frame.children.slice(1, 3));
    const outer = await group([inner, frame.children[3]!]);
    const closure = () => page.locator('affine-edgeless-root').evaluate((element, id) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const frame = gfx.getElementById(id) as import('@blocksuite/affine/model').FrameBlockModel;
      return frame.descendantElements.map(model => ({ id: model.id,
        xywh: [model.x - frame.x, model.y - frame.y, model.w, model.h].map(value => Math.round(value * 1e6) / 1e6),
        children: 'childIds' in model ? model.childIds : [] })).sort((a, b) => a.id.localeCompare(b.id));
    }, frame.id);
    const original = await closure(), before = await templateGraph(page);
    expect(original.filter(node => [inner, outer].includes(node.id))).toHaveLength(2);
    await resizeScreen(page, frame.id, 'top-left', 30, 25);
    expect(await closure()).toEqual(original);
    const after = await templateGraph(page);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(after.blocks);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(before.blocks);
    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(after.blocks);
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

test('@11-02-handles peer reservations and locked descendants deny whole-screen transformations', async ({ browser, browserName, baseURL }) => {
  const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown;
  try {
    const frame = await insertGestureScreen(page), heading = await mockupHeading(page, frame.id);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual((await templateGraph(page)).blocks);
    await peer.getByRole('button', { name: 'Fit to screen', exact: true }).click();
    const point = await mockupPoint(peer, heading);
    await peer.mouse.dblclick(point.x, point.y);
    await expect(peer.locator('edgeless-shape-text-editor [contenteditable="true"]')).toBeFocused();
    await selectGestureObjects(page, [frame.id]);
    const before = await templateGraph(page);
    const rect = (await page.locator('.handle[aria-label="top-left"] .resize').first().boundingBox())!;
    const expectedConsole = 'Failed to load resource: the server responded with a status of 409 (Conflict)';
    const deniedConsole = browserName === 'firefox' ? undefined : page.waitForEvent('console', message =>
      message.type() === 'error' && message.text() === expectedConsole && message.location().url.endsWith('/live/reserve'));
    const denied = page.waitForResponse(response => response.url().endsWith('/live/reserve') &&
      response.request().method() === 'POST' && response.status() === 409);
    await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2); await page.mouse.down();
    await page.mouse.move(rect.x + 60, rect.y + 40, { steps: 8 }); await page.mouse.up(); await denied;
    if (deniedConsole) {
      await deniedConsole;
      const recorded = `owner: ${expectedConsole}`;
      expect(identities.runtimeErrors.filter(error => error === recorded)).toEqual([recorded]);
      identities.runtimeErrors.splice(identities.runtimeErrors.indexOf(recorded), 1);
    }
    expect((await templateGraph(page)).blocks).toEqual(before.blocks);
    expect((await templateGraph(page)).undo).toBe(before.undo);
    await expect(page.getByRole('status').filter({ hasText: /editing this object/ })).toBeVisible();
    const released = peer.waitForResponse(response => response.url().endsWith('/live/release') && response.ok());
    await peer.keyboard.press('Escape'); await released;
    await selectGestureObjects(page, [heading]);
    await page.getByRole('button', { name: 'Lock', exact: true }).click();
    await expect.poll(async () => (await gestureModel(page, heading)).locked).toBe(true);
    await assertLifetimeAcknowledged(page);
    const locked = await templateGraph(page);
    await resizeScreen(page, frame.id, 'top-left', 40, 30);
    expect((await templateGraph(page)).blocks).toEqual(locked.blocks);
    await dragScreen(page, frame.id);
    expect((await templateGraph(page)).blocks, 'one locked descendant denies the entire screen move').toEqual(locked.blocks);
    expect((await templateGraph(page)).undo).toBe(locked.undo);
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

test('@11-02-handles native long text styling and independent component resize remain editable', async ({ browser, baseURL }) => {
  const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown;
  try {
    const frame = await insertGestureScreen(page), heading = await mockupHeading(page, frame.id);
    await page.getByRole('button', { name: 'Select', exact: true }).click(); await page.keyboard.press('Escape');
    const point = await mockupPoint(page, heading);
    await page.mouse.dblclick(point.x, point.y);
    await expect(page.locator('edgeless-shape-text-editor [contenteditable="true"]')).toBeFocused();
    await page.keyboard.press('ControlOrMeta+a');
    const longText = 'Explore a detailed project overview with editable decisions and clear next actions — Café 東京';
    await page.keyboard.insertText(longText); await page.keyboard.press('Escape');
    await assertLifetimeAcknowledged(page);
    expect((await gestureModel(page, heading)).text).toBe(longText);
    await selectGestureObjects(page, [heading]);
    await page.getByRole('combobox', { name: 'Font style', exact: true }).selectOption({ label: 'Bold' });
    await assertLifetimeAcknowledged(page);
    const screenBefore = (await templateGraph(page)).blocks[frame.id];
    const original = await gestureModel(page, heading);
    const rect = (await page.locator('.handle[aria-label="right"] .resize').first().boundingBox())!;
    const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
    await page.mouse.move(x, y);
    await Promise.all([page.waitForResponse(response => response.url().endsWith('/live/reserve') && response.ok()), page.mouse.down()]);
    await page.mouse.move(x + 60, y, { steps: 8 }); await page.mouse.up();
    await assertLifetimeAcknowledged(page);
    expect((await gestureModel(page, heading)).xywh).not.toBe(original.xywh);
    expect((await gestureModel(page, heading)).text).toBe(longText);
    const after = await templateGraph(page);
    expect(after.blocks[frame.id]).toEqual(screenBefore);
    const surface = Object.values(after.blocks).find(block => block['sys:flavour'] === 'affine:surface')!;
    expect(surface['prop:elements'].value[heading].fontWeight).toBe('700');
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(after.blocks);
    await page.reload(); await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(after.blocks);
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

test('@11-02-handles cancellation discards an active screen resize without history or peer mutation', async ({ browser, baseURL }) => {
  const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown;
  try {
    const frame = await insertGestureScreen(page), before = await templateGraph(page);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(before.blocks);
    await observeTemplateGraph(page); await observeTemplateGraph(peer);
    for (const cancel of [true, 'pointer'] as const) {
      await resizeScreen(page, frame.id, 'top-left', 60, 40, cancel);
      expect((await templateGraph(page)).blocks, `${cancel} abandons the complete temporary resize`).toEqual(before.blocks);
      expect((await templateGraph(peer)).blocks).toEqual(before.blocks);
      expect((await templateGraph(page)).undo).toBe(before.undo);
      await dragScreen(page, frame.id, cancel);
      expect((await templateGraph(page)).blocks, `${cancel} abandons the complete temporary movement`).toEqual(before.blocks);
      expect((await templateGraph(peer)).blocks).toEqual(before.blocks);
      expect((await templateGraph(page)).undo).toBe(before.undo);
    }
    expect(await templateEmissions(page)).toEqual([]);
    expect(await templateEmissions(peer)).toEqual([]);
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

test('@11-02-handles expansion over imported reference images and notes preserves independent membership', async ({ browser, baseURL }) => {
  const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown;
  try {
    await page.locator('input[type=file][accept="image/*"]').setInputFiles({ name: 'Synthetic reference.png', mimeType: 'image/png', buffer: syntheticCanaries().imageBytes });
    await expect(page.locator('affine-edgeless-image')).toHaveCount(1);
    await addStickyNote(page); await page.keyboard.press('Escape');
    await assertLifetimeAcknowledged(page);
    const initial = await templateGraph(page);
    const references = Object.entries(initial.blocks).filter(([, block]) => ['affine:image', 'affine:note'].includes(block['sys:flavour']));
    expect(references.map(([, block]) => block['sys:flavour']).sort()).toEqual(['affine:image', 'affine:note']);
    const frame = await insertGestureScreen(page), content = await mockupContent(page, frame.id);
    for (const handle of ['top-left', 'bottom-right']) {
      await page.getByRole('button', { name: 'Fit to screen', exact: true }).click();
      const delta = await page.locator('affine-edgeless-root').evaluate((element, { id, refs, handle }) => {
        const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
        const frame = gfx.getElementById(id) as import('@blocksuite/affine/model').FrameBlockModel;
        const models = [frame, ...refs.map(id => gfx.getElementById(id)!)].filter(model => 'elementBound' in model);
        const left = Math.min(...models.map(model => model.x)) - 20, top = Math.min(...models.map(model => model.y)) - 20;
        const right = Math.max(...models.map(model => model.x + model.w)) + 20, bottom = Math.max(...models.map(model => model.y + model.h)) + 20;
        return handle === 'top-left' ? [(left - frame.x) * gfx.viewport.zoom, (top - frame.y) * gfx.viewport.zoom]
          : [(right - frame.x - frame.w) * gfx.viewport.zoom, (bottom - frame.y - frame.h) * gfx.viewport.zoom];
      }, { id: frame.id, refs: references.map(([id]) => id), handle });
      await resizeScreen(page, frame.id, handle, delta[0]!, delta[1]!);
    }
    const after = await templateGraph(page);
    for (const [id, original] of references) expect(after.blocks[id], 'reference content and position stay independent').toEqual(original);
    expect((await mockupFrames(page))[0]!.children).toEqual(frame.children);
    expect(await mockupContent(page, frame.id)).toEqual(content);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(after.blocks);
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

test('@11-02-handles ordinary frames retain native world coordinates and boundary-derived membership', async ({ browser, baseURL }) => {
  const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown;
  try {
    await page.getByRole('button', { name: 'Shapes', exact: true }).click();
    await page.getByRole('button', { name: 'Square / rectangle', exact: true }).click();
    await page.mouse.move(430, 290); await page.mouse.down(); await page.mouse.move(550, 370, { steps: 8 }); await page.mouse.up();
    await assertLifetimeAcknowledged(page);
    const heading = await page.locator('affine-edgeless-root').evaluate(element =>
      (element as HTMLElement & { gfx: GfxController }).gfx.gfxElements.find(model => 'type' in model && model.type === 'shape')!.id);
    await page.getByRole('button', { name: 'Frame', exact: true }).click();
    await page.mouse.move(350, 230); await page.mouse.down(); await page.mouse.move(650, 450, { steps: 8 }); await page.mouse.up();
    await expect.poll(async () => (await mockupFrames(page)).length).toBe(1);
    await assertLifetimeAcknowledged(page);
    const ordinary = (await mockupFrames(page))[0]!;
    expect(ordinary.marker).toBeUndefined(); expect(ordinary.children).toContain(heading);
    const before = await templateGraph(page), child = await gestureModel(page, heading);
    const box = (await page.locator(`affine-frame[data-block-id="${ordinary.id}"]`).boundingBox()) ?? await page.locator('affine-edgeless-root').evaluate((element, id) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const frame = gfx.getElementById(id) as import('@blocksuite/affine/model').FrameBlockModel;
      return { width: frame.w * gfx.viewport.zoom, height: frame.h * gfx.viewport.zoom };
    }, ordinary.id);
    await resizeScreen(page, ordinary.id, 'top-left', box.width * 0.95, box.height * 0.95);
    expect(await gestureModel(page, heading)).toEqual(child);
    expect((await mockupFrames(page)).find(frame => frame.id === ordinary.id)!.children).not.toContain(heading);
    const after = await templateGraph(page);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(after.blocks);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(before.blocks);
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

test('@11-02-origin northwest resize retains child offsets and one complete personal history operation', async ({ browser, baseURL }) => {
  const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown;
  try {
    const frame = await insertGestureScreen(page);
    const content = await mockupContent(page, frame.id), before = await templateGraph(page);
    await resizeScreen(page, frame.id, 'top-left', 70, 45);
    const after = await templateGraph(page);
    expect(after.blocks[frame.id]!['prop:xywh']).not.toEqual(before.blocks[frame.id]!['prop:xywh']);
    expect(await mockupContent(page, frame.id), 'northwest resize preserves all child sizes, formatting and offsets from the screen origin').toEqual(content);
    expect((await mockupFrames(page))[0]!.children).toEqual(frame.children);
    expect(after.undo).toBe(before.undo + 1);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(after.blocks);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(before.blocks);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(before.blocks);
    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(after.blocks);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(after.blocks);
    await page.reload(); await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(after.blocks);
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

test('@11-01-insert inserts, edits and reopens an atomic editable Dashboard through Mockups', async ({ browser, baseURL }) => {
  const service = await acceptanceService(baseURL!);
  const identities = await createIdentityContexts(browser, service.origin);
  let failure: unknown;
  try {
    const ownerContext = identities.contexts.owner, peerContext = identities.contexts.editor;
    const account = (await (await ownerContext.request.get('/api/session')).json()).accountId;
    const peerAccount = (await (await peerContext.request.get('/api/session')).json()).accountId;
    const created = await ownerContext.request.post('/api/boards', { headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) }, data: { operationId: randomUUID(), title: 'Synthetic mockup proof' } });
    expect(created.status()).toBe(201);
    const board = (await created.json()).summary.id as string;
    service.database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board);
    service.database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board, peerAccount, 'editor');
    const page = ownerContext.pages()[0]!, peer = peerContext.pages()[0]!;
    for (const participant of [page, peer]) { await participant.goto(`/?board=${board}`); await expect(participant.locator('affine-edgeless-root')).toBeVisible(); }
    const before = await templateGraph(page);
    await observeTemplateGraph(page); await observeTemplateGraph(peer);
    const mockups = page.getByRole('button', { name: 'Mockups', exact: true });
    await expect(mockups).toBeVisible(); await mockups.click();
    const dialog = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await expect(dialog.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
    await expect(dialog.getByRole('img', { name: 'Dashboard preview', exact: true })).toBeVisible();
    expect(await templateGraph(page), 'preview leaves native content and history untouched').toEqual(before);
    const insertion = page.waitForResponse(response => response.url().endsWith('/api/templates/insertions') && response.request().method() === 'POST');
    await dialog.getByRole('button', { name: 'Insert screen', exact: true }).click();
    const receipt = await insertion;
    expect(receipt.status(), await receipt.text()).toBe(201);
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    const inserted = await templateGraph(page);
    await expect(page.locator('affine-frame')).toBeVisible();
    expect(await mockupBackgroundPixels(page), 'native screen padding paints an opaque white surface above the canvas grid').toBe(1);
    const frames = Object.values(inserted.blocks).filter((block: any) => block['sys:flavour'] === 'affine:frame') as Record<string, any>[];
    expect(frames).toHaveLength(1); expect(frames[0]!['prop:daliMockupScreen']).toBe(1);
    const children = Object.keys(frames[0]!['prop:childElementIds']); expect(children.length).toBeGreaterThan(10);
    expect(JSON.stringify(inserted.blocks)).toContain('Project overview');
    expect(inserted.undo).toBe(before.undo + 1);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(inserted.blocks);
    expect(await templateEmissions(page), 'complete local graph is atomic').toEqual([inserted.blocks]);
    expect(await templateEmissions(peer), 'complete peer graph is atomic').toEqual([inserted.blocks]);
    const durable = new Y.Doc();
    try {
      const row = service.database.prepare('SELECT update_bytes FROM board_documents WHERE board_id=? AND doc_id=?').get(board, inserted.docId) as { update_bytes: Buffer };
      Y.applyUpdate(durable, row.update_bytes); expect(durable.getMap('blocks').toJSON()).toEqual(inserted.blocks);
    } finally { durable.destroy(); }
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(before.blocks);
    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(inserted.blocks);
    expect(await mockupBackgroundPixels(page), 'redo restores the painted screen surface').toBe(1);
    await page.getByRole('button', { name: 'Select', exact: true }).click();
    await page.keyboard.press('Escape');
    const point = await page.locator('affine-edgeless-root').evaluate(element => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const model = gfx.gfxElements.find(model => 'text' in model && String(model.text) === 'Project overview')!;
      const [x, y] = gfx.viewport.toViewCoord(model.x + model.w / 2, model.y + model.h / 2);
      const rect = element.getBoundingClientRect(); return { x: x + rect.x, y: y + rect.y };
    });
    await page.mouse.dblclick(point.x, point.y);
    const text = page.locator('edgeless-shape-text-editor [contenteditable="true"]');
    await expect(text).toBeFocused(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.insertText('Edited overview');
    await page.keyboard.press('Escape');
    await expect.poll(async () => JSON.stringify((await templateGraph(page)).blocks)).toContain('Edited overview');
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    const edited = await templateGraph(page);
    await page.screenshot({ path: '/tmp/dali-11-01-dashboard.png' });
    expect(await mockupBackgroundPixels(page), 'editing preserves the painted screen surface').toBe(1);
    await page.reload();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(edited.blocks);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(edited.blocks);
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

test('@11-01-insert activates an ordinary board and returns to the chosen Mockups action', async ({ browser, baseURL }) => {
  const service = await acceptanceService(baseURL!), identities = await createIdentityContexts(browser, service.origin);
  let failure: unknown;
  try {
    const context = identities.contexts.owner;
    const account = (await (await context.request.get('/api/session')).json()).accountId;
    const created = await context.request.post('/api/boards', { headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) }, data: { operationId: randomUUID(), title: 'Synthetic screen activation' } });
    expect(created.status()).toBe(201); const board = (await created.json()).summary.id as string;
    const page = context.pages()[0]!; await page.goto(`/?board=${board}`);
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await expect(dialog).toBeVisible(); await expect(page.getByRole('dialog', { name: 'Templates', exact: true })).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: 'Insert screen', exact: true })).toBeEnabled();
    await dialog.getByRole('button', { name: 'Insert screen', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect.poll(async () => JSON.stringify((await templateGraph(page)).blocks)).toContain('daliMockupScreen');
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

for (const route of ['duplicate', 'clipboard', 'templates'] as const) test(`@11-01-roundtrip ${route} preserves renamed screen identity and independent native children`, async ({ browser, browserName, baseURL }, info) => {
  const { service, identities, context, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown;
  try {
    if (route === 'clipboard' && browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    if (route === 'clipboard' && browserName === 'webkit') await context.grantPermissions(['clipboard-read']);
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const mockups = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await expect(mockups.getByRole('img', { name: 'Dashboard preview', exact: true })).toBeVisible();
    await mockups.getByRole('button', { name: 'Insert screen', exact: true }).click();
    await expect(mockups).toHaveCount(0);
    await assertLifetimeAcknowledged(page);
    const original = (await mockupFrames(page))[0]!;
    const title = page.locator(`affine-frame-title[data-id="${original.id}"]`);
    await title.click();
    await page.getByRole('button', { name: 'Rename', exact: true }).click();
    const titleEditor = page.locator('edgeless-frame-title-editor [contenteditable="true"]');
    await expect(titleEditor).toBeFocused();
    await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.insertText('Renamed screen'); await page.keyboard.press('Enter');
    await expect.poll(async () => (await mockupFrames(page))[0]?.title).toBe('Renamed screen');
    await assertLifetimeAcknowledged(page);
    await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible();
    expect((await mockupFrames(page))[0]!.marker).toBe(1);
    await selectMockupFrame(page, original.id);
    if (route === 'duplicate') await page.keyboard.press('ControlOrMeta+d');
    else if (route === 'clipboard') {
      await page.evaluate(() => {
        const events: { type: string; trusted: boolean; types: string[]; nativePayload: boolean; htmlLength: number }[] = [];
        const writes: { completed: boolean; types: string[] }[] = [];
        Object.assign(window, { mockupClipboardEvents: events, mockupClipboardWrites: writes });
        const write = navigator.clipboard.write.bind(navigator.clipboard);
        navigator.clipboard.write = async items => {
          const observation = { completed: false, types: items.flatMap(item => [...item.types]) };
          writes.push(observation);
          await write(items);
          observation.completed = true;
        };
        for (const type of ['copy', 'paste']) document.addEventListener(type, event => {
          const clipboard = (event as ClipboardEvent).clipboardData;
          const html = clipboard?.getData('text/html') ?? '';
          events.push({ type, trusted: event.isTrusted, types: [...(clipboard?.types ?? [])], nativePayload: html.includes('data-blocksuite'), htmlLength: html.length });
        }, true);
      });
      if (browserName === 'chromium') await page.evaluate(() => navigator.clipboard.writeText('Synthetic clipboard readiness'));
      await page.keyboard.press('ControlOrMeta+c');
      await expect.poll(() => page.evaluate(() => (window as unknown as { mockupClipboardWrites: { completed: boolean; types: string[] }[] }).mockupClipboardWrites
        .some(write => write.completed && write.types.includes('text/html')))).toBe(true);
      if (browserName === 'chromium') await expect.poll(() => page.evaluate(async () => {
        try {
          const items = await navigator.clipboard.read();
          const html = items.find(item => item.types.includes('text/html'));
          return html ? (await (await html.getType('text/html')).text()).includes('data-blocksuite') : false;
        } catch (error) {
          if ((error as Error).name === 'InvalidStateError') return false;
          throw error;
        }
      })).toBe(true);
      await page.keyboard.press('ControlOrMeta+v');
      const clipboardEvidence = info.outputPath('native-clipboard-events.json');
      await writeFile(clipboardEvidence, JSON.stringify(await page.evaluate(() => (window as unknown as { mockupClipboardEvents: unknown }).mockupClipboardEvents)));
      await info.attach('native-clipboard-events', { path: clipboardEvidence, contentType: 'application/json' });
    } else {
      await page.getByRole('button', { name: 'Templates', exact: true }).click();
      await page.getByRole('button', { name: 'Save as template', exact: true }).click();
      const save = page.getByRole('dialog', { name: 'Save selection as template', exact: true });
      await save.getByLabel('Template name', { exact: true }).fill('Synthetic reusable screen');
      const savedResponse = page.waitForResponse(response => response.url().endsWith('/api/templates') && response.request().method() === 'POST');
      await save.getByRole('button', { name: 'Save template', exact: true }).click();
      const saved = await savedResponse;
      expect(saved.status(), 'authenticated capture save is acknowledged by the template API').toBe(201);
      await expect(save.getByText('Template saved', { exact: true })).toBeVisible();
      await save.getByRole('button', { name: 'Open My templates', exact: true }).click();
      await page.getByRole('dialog', { name: 'Templates', exact: true }).getByRole('button', { name: 'Preview Synthetic reusable screen', exact: true }).click();
      const detail = page.getByRole('dialog', { name: 'Synthetic reusable screen template', exact: true });
      await expect(detail.getByRole('img', { name: /^Template preview:/ })).toBeVisible();
      await detail.getByRole('button', { name: 'Insert template', exact: true }).click();
      await expect(detail).toHaveCount(0);
    }
    await expect.poll(async () => (await mockupFrames(page)).length).toBe(2);
    const copy = (await mockupFrames(page)).find(frame => frame.id !== original.id)!;
    expect(copy.marker, `${route} retains supported optional screen identity`).toBe(1);
    expect(copy.title).toBe('Renamed screen');
    expect(copy.children).toHaveLength(original.children.length);
    expect(copy.children.every(id => !original.children.includes(id))).toBe(true);
    expect(await mockupContent(page, copy.id), 'native geometry, rich text and styling survive independent remapping').toEqual(await mockupContent(page, original.id));
    await assertLifetimeAcknowledged(page);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual((await templateGraph(page)).blocks);
    await page.getByRole('button', { name: 'Select', exact: true }).click(); await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Fit to screen', exact: true }).click();
    const headingId = await mockupHeading(page, copy.id);
    const heading = await mockupPoint(page, headingId);
    await page.mouse.dblclick(heading.x, heading.y);
    await expect(page.locator('edgeless-shape-text-editor [contenteditable="true"]')).toBeFocused();
    await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.insertText('Independent copy'); await page.keyboard.press('Escape');
    await assertLifetimeAcknowledged(page);
    expect(await mockupHeading(page, original.id)).toBeTruthy();
    const edited = await templateGraph(page);
    expect(JSON.stringify(edited.blocks)).toContain('Independent copy');
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(edited.blocks);
    await page.reload(); await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(edited.blocks);
    if (route === 'clipboard' && browserName === 'firefox') {
      // Pinned native SVG detection parses the empty plain-text side of an HTML-only clipboard.
      const expected = identities.runtimeErrors.filter(message => message.startsWith('owner: [JavaScript Error: "XML Parsing Error: no root element found\n')
        && message.includes(`Location: ${page.url()}\nLine Number 1, Column 1:`));
      expect(expected, 'only the known native empty-SVG probe warning accompanies a successful HTML clipboard roundtrip').toHaveLength(1);
      identities.runtimeErrors.splice(identities.runtimeErrors.indexOf(expected[0]!), 1);
    }
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

test('@11-01-roundtrip ordinary native frames remain unmarked after duplication and reload', async ({ browser, baseURL }) => {
  const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown;
  try {
    await page.getByRole('button', { name: 'Frame', exact: true }).click();
    await page.mouse.move(400, 240); await page.mouse.down(); await page.mouse.move(720, 480, { steps: 12 }); await page.mouse.up();
    await expect.poll(async () => (await mockupFrames(page)).length).toBe(1);
    const original = (await mockupFrames(page))[0]!; expect(original.marker).toBeUndefined();
    await page.getByRole('button', { name: 'Select', exact: true }).click();
    await selectMockupFrame(page, original.id);
    await page.keyboard.press('ControlOrMeta+d');
    await expect.poll(async () => (await mockupFrames(page)).length).toBe(2);
    expect((await mockupFrames(page)).map(frame => frame.marker)).toEqual([undefined, undefined]);
    await assertLifetimeAcknowledged(page);
    const graph = await templateGraph(page);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(graph.blocks);
    await page.reload(); await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(graph.blocks);
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});
