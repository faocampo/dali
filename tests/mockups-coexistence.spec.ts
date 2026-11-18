import type { Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { addStickyNote } from './sticky-tool';
import { mockupFrames, mockupHeading, mockupPoint, mockupContent, setupMockupBoard, selectMockupFrame } from './mockups-fixtures';
import { assertLifetimeAcknowledged, templateGraph } from './templates-fixtures';

async function bounds(page: Page, id: string) {
  return page.locator('affine-edgeless-root').evaluate((element, id) => {
    const model = (element as HTMLElement & { gfx: GfxController }).gfx.getElementById(id)!;
    if (!('xywh' in model)) throw new Error('Missing native geometry');
    return model.xywh;
  }, id);
}

async function expectNoteCaret(page: Page) {
  const note = page.locator('affine-edgeless-note');
  await expect(note.locator('.edgeless-note-page-content')).toBeFocused();
  await expect.poll(() => note.locator('.inline-editor').evaluate(element => {
    const selection = document.getSelection();
    return !!selection?.anchorNode && !!selection.focusNode && element.contains(selection.anchorNode) && element.contains(selection.focusNode);
  })).toBe(true);
  await expect(page.getByRole('status').filter({ hasText: 'Waiting for editing access' })).toBeHidden();
}

async function leaveNoteEditing(page: Page) {
  await page.getByRole('button', { name: 'Select', exact: true }).click();
  await page.locator('editor-host').focus();
  await page.keyboard.press('Escape');
  await expect.poll(() => page.locator('affine-edgeless-root').evaluate(element =>
    (element as HTMLElement & { gfx: GfxController }).gfx.selection.editing)).toBe(false);
}

test('@11-09-note replacement stays in the native paragraph and reaches peers', async ({ browser, baseURL }, info) => {
  const h = await setupMockupBoard(browser, baseURL!);
  const { peer, page } = h;
  let failure: unknown;
  try {
    await Promise.all([
      peer.waitForResponse(response => response.url().endsWith('/live/release') && response.ok()),
      addStickyNote(peer),
    ]);
    const note = peer.locator('affine-edgeless-note');
    const noteId = await note.getAttribute('data-block-id');
    const paragraphId = await note.locator('affine-paragraph').getAttribute('data-block-id');
    await Promise.all([
      peer.waitForResponse(response => response.url().endsWith('/live/reserve') && response.ok() &&
        [noteId, paragraphId].every(id => (response.request().postDataJSON() as { objectIds?: string[] }).objectIds?.includes(id!))),
      note.dblclick(),
    ]);
    await note.locator('.inline-editor[contenteditable="true"]').click();
    await expectNoteCaret(peer);
    await peer.keyboard.type('Original note');
    await expect.poll(async () => JSON.stringify((await templateGraph(peer)).blocks)).toContain('Original note');
    await assertLifetimeAcknowledged(peer);
    await peer.keyboard.press('ControlOrMeta+a');
    const selected = await note.locator('.inline-editor').evaluate(element => {
      const selection = document.getSelection();
      const host = element.closest('editor-host') as HTMLElement & { std: { selection: { value: { toJSON(): unknown }[] } } };
      return { text: selection?.toString(), native: host.std.selection.value.map(value => value.toJSON()), startInside: element.contains(selection?.anchorNode ?? null), endInside: element.contains(selection?.focusNode ?? null), anchor: selection?.anchorNode?.parentElement?.outerHTML, focus: selection?.focusNode?.parentElement?.outerHTML };
    });
    const selectionPath = info.outputPath('note-selection-before-replacement.json');
    writeFileSync(selectionPath, JSON.stringify(selected, null, 2));
    await info.attach('note-selection-before-replacement', { path: selectionPath, contentType: 'application/json' });
    await peer.keyboard.type('Replacement note');
    await expect.poll(async () => JSON.stringify((await templateGraph(peer)).blocks)).toContain('Replacement note');
    expect(JSON.stringify((await templateGraph(peer)).blocks)).not.toContain('Original note');
    await peer.keyboard.press('Escape');
    await assertLifetimeAcknowledged(peer);
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual((await templateGraph(peer)).blocks);
    expect(selected).toMatchObject({ text: 'Original note', startInside: true, endInside: true });
    expect(selected.native).toEqual(expect.arrayContaining([expect.objectContaining({ type: 'text', from: { blockId: paragraphId, index: 0, length: 13 } })]));
    const saved = (await templateGraph(peer)).blocks;
    await peer.reload();
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(saved);
  } catch (error) { failure = error; throw error; }
  finally { try { await h.identities.close(); } catch (error) { if (!failure) throw error; } finally { await h.service.close(); } }
});

async function move(page: Page, id: string, dx: number, dy: number, frame = false, acknowledge = true) {
  await page.getByRole('button', { name: 'Select', exact: true }).click(); await page.keyboard.press('Escape');
  const point = frame ? await page.locator(`affine-frame-title[data-id="${id}"]`).evaluate(element => {
    const rect = element.getBoundingClientRect(); return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  }) : await mockupPoint(page, id, { x: 0.8, y: 0.8 });
  const before = await page.evaluate(({ x, y }) => document.elementsFromPoint(x, y).slice(0, 5).map(element => ({ tag: element.tagName, cls: element.className, id: element.getAttribute('data-block-id') })), point);
  const hit = await page.locator('affine-edgeless-root').evaluate((element, point) => {
    const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
    const modelPoint = gfx.viewport.toModelCoordFromClientCoord([point.x, point.y]);
    const requested = gfx.getElementById(point.id);
    return { modelPoint, picked: gfx.getElementByPoint(...modelPoint)?.id, requested: requested && 'xywh' in requested ? requested.xywh : null, lastMouse: gfx.tool.currentTool$.peek()?.controller.lastMousePos$.peek() };
  }, { ...point, id });
  console.log('Native movement before click', JSON.stringify({ id, point, before, hit }));
  await page.mouse.move(point.x, point.y);
  await page.mouse.click(point.x, point.y);
  await expect.poll(() => page.locator('affine-edgeless-root').evaluate(element =>
    (element as HTMLElement & { gfx: GfxController }).gfx.selection.selectedIds)).toEqual([id]);
  await page.mouse.move(point.x, point.y);
  const [reservation] = await Promise.all([page.waitForResponse(response => response.url().endsWith('/live/reserve') && response.ok() &&
    (response.request().postDataJSON() as { objectIds?: string[] }).objectIds?.includes(id) === true, { timeout: 10000 }), page.mouse.down()]);
  await expect(page.getByRole('status').filter({ hasText: 'Waiting for editing access' })).toBeHidden();
  const selection = await page.locator('affine-edgeless-root').evaluate(element => { const gfx = (element as HTMLElement & { gfx: GfxController }).gfx; return { ids: gfx.selection.selectedIds, editing: gfx.selection.editing }; });
  await page.mouse.move(point.x + dx, point.y + dy, { steps: 8 }); await page.mouse.up();
  if (acknowledge) await assertLifetimeAcknowledged(page);
  console.log('Native movement diagnostic', JSON.stringify({ id, point, before, selection, reservation: reservation.request().postDataJSON(), after: await bounds(page, id) }));
}

test('@11-06-coexistence references, native comments and peer history stay independent beside editable screens', async ({ browser, baseURL }, info) => {
  const h = await setupMockupBoard(browser, baseURL!); const { page, peer } = h; let failure: unknown;
  const leases: unknown[] = [];
  for (const [participant, participantPage] of [['owner', page], ['peer', peer]] as const) participantPage.on('response', response => {
    if (/\/live\/(reserve|release)$/.test(response.url())) leases.push({ participant, at: Date.now(), action: response.url().split('/').at(-1), status: response.status(), request: response.request().postDataJSON() });
  });
  await page.evaluate(() => {
    const events: unknown[] = [];
    (window as Window & { nativeInputTrace?: unknown[] }).nativeInputTrace = events;
    const record = (phase: string, event: Event) => {
      const gfx = (document.querySelector('affine-edgeless-root') as HTMLElement & { gfx: GfxController }).gfx;
      const pointer = event as MouseEvent;
      const point = gfx.viewport.toModelCoordFromClientCoord([pointer.clientX, pointer.clientY]);
      const target = event.composedPath()[0] as Element;
      events.push({ phase, at: Date.now(), type: event.type, trusted: event.isTrusted, x: pointer.clientX, y: pointer.clientY,
        target: target.tagName, cls: target.className, block: target.closest('[data-block-id]')?.getAttribute('data-block-id'),
        picked: gfx.getElementByPoint(...point)?.id, selected: gfx.selection.selectedIds, prevented: event.defaultPrevented });
      if (events.length > 250) events.shift();
    };
    for (const type of ['pointerdown', 'pointerup', 'click']) {
      document.addEventListener(type, event => record('document-capture', event), true);
      document.querySelector('editor-host')!.addEventListener(type, event => record('host-bubble', event));
    }
  });
  try {
    await Promise.all([
      peer.waitForResponse(response => response.url().endsWith('/live/release') && response.ok(), { timeout: 10000 }),
      addStickyNote(peer),
    ]);
    await peer.locator('affine-edgeless-note').dblclick();
    await peer.locator('affine-edgeless-note .inline-editor[contenteditable="true"]').click();
    await expectNoteCaret(peer);
    await peer.keyboard.insertText('Independent reference note');
    await expect.poll(async () => JSON.stringify((await templateGraph(peer)).blocks)).toContain('Independent reference note');
    await peer.keyboard.press('Escape'); await assertLifetimeAcknowledged(peer);
    await leaveNoteEditing(peer);
    await expect(page.locator('affine-edgeless-note')).toHaveCount(1);
    await expect.poll(async () => JSON.stringify((await templateGraph(page)).blocks)).toContain('Independent reference note');
    const note = await page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.doc.getBlocksByFlavour('affine:note')[0]!.model.id);
    const png = await page.evaluate(() => { const canvas = document.createElement('canvas'); canvas.width = 80; canvas.height = 80; const ctx = canvas.getContext('2d')!; ctx.fillStyle = '#00ff00'; ctx.fillRect(0, 0, 80, 80); return canvas.toDataURL('image/png').split(',')[1]!; });
    await page.locator('input[type=file][accept="image/*"]').setInputFiles({ name: 'synthetic-reference.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
    await expect(page.locator('affine-edgeless-image')).toHaveCount(1); await assertLifetimeAcknowledged(page);
    const image = await page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.doc.getBlocksByFlavour('affine:image')[0]!.model.id);
    await move(page, image, 200, -100);
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await gallery.getByRole('button', { name: 'Preview Dashboard', exact: true }).click();
    await gallery.getByRole('button', { name: 'Insert screen', exact: true }).click(); await expect(gallery).toHaveCount(0);
    const frame = (await mockupFrames(page))[0]!;
    await expect.poll(async () => (await mockupFrames(peer)).length).toBe(1);
    await peer.locator('affine-edgeless-note').dblclick();
    await peer.locator('affine-edgeless-note .inline-editor[contenteditable="true"]').click();
    await expectNoteCaret(peer);
    await peer.keyboard.type('Peer work survives insertion undo');
    await expect.poll(async () => JSON.stringify((await templateGraph(peer)).blocks)).toContain('Peer work survives insertion undo');
    await peer.keyboard.press('Escape'); await assertLifetimeAcknowledged(peer); await leaveNoteEditing(peer);
    await expect.poll(async () => JSON.stringify((await templateGraph(page)).blocks)).toContain('Peer work survives insertion undo');
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(async () => (await mockupFrames(page)).length).toBe(0);
    expect(JSON.stringify((await templateGraph(page)).blocks)).toContain('Peer work survives insertion undo');
    await expect(page.locator('affine-edgeless-image')).toHaveCount(1);
    await page.getByRole('button', { name: 'Redo', exact: true }).click(); await expect.poll(async () => (await mockupFrames(page)).length).toBe(1);
    await page.getByRole('button', { name: 'Fit to screen', exact: true }).click();
    const imageBefore = await bounds(page, image), noteBefore = await bounds(page, note), content = await mockupContent(page, frame.id);
    await move(page, frame.id, 35, 25, true);
    expect(await bounds(page, image)).toBe(imageBefore); expect(await bounds(page, note)).toBe(noteBefore); expect(await mockupContent(page, frame.id)).toEqual(content);
    const screenBefore = await bounds(page, frame.id);
    await move(page, image, -30, 25); expect(await bounds(page, image)).not.toBe(imageBefore); expect(await bounds(page, frame.id)).toBe(screenBefore);
    await move(page, note, -30, -25); expect(await bounds(page, note)).not.toBe(noteBefore); expect(await bounds(page, frame.id)).toBe(screenBefore);
    const referenceBounds = [await bounds(page, image), await bounds(page, note)];
    for (const dx of [-250, 250]) {
      await selectMockupFrame(page, frame.id);
      const handle = page.locator('.handle[aria-label="left"] .resize').first(); const rect = (await handle.boundingBox())!;
      const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
      await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y, { steps: 8 });
      await Promise.all([page.waitForResponse(response => response.url().endsWith('/live/reserve') && response.ok()), page.mouse.up()]);
      await assertLifetimeAcknowledged(page);
      expect((await mockupFrames(page))[0]!.children).toEqual(frame.children);
      expect([await bounds(page, image), await bounds(page, note)]).toEqual(referenceBounds);
      expect(await mockupContent(page, frame.id)).toEqual(content);
    }
    await page.getByRole('button', { name: 'Fit to screen', exact: true }).click();
    const heading = await mockupHeading(page, frame.id), point = await mockupPoint(page, heading);
    await page.mouse.click(point.x, point.y);
    await page.locator('editor-toolbar').getByRole('button', { name: 'Add comment', exact: true }).click();
    await page.getByRole('textbox', { name: 'Write a comment', exact: true }).fill('Discuss this editable heading');
    await page.getByRole('button', { name: 'Send comment', exact: true }).click();
    await expect(page.getByTestId('comment-message')).toHaveText('Discuss this editable heading');
    expect(h.service.database.prepare('SELECT entity_id FROM comment_threads').all()).toEqual([{ entity_id: heading }]);
    await page.getByRole('button', { name: 'Close comments', exact: true }).click();
    const peerNoteBefore = await bounds(peer, note);
    await Promise.all([move(page, frame.id, 20, -15, true, false), move(peer, note, -15, 10, false, false)]);
    await expect.poll(async () => {
      const [ownerGraph, peerGraph] = await Promise.all([templateGraph(page), templateGraph(peer)]);
      return isDeepStrictEqual(ownerGraph.blocks, peerGraph.blocks);
    }).toBe(true);
    await Promise.all([assertLifetimeAcknowledged(page), assertLifetimeAcknowledged(peer)]);
    expect(await bounds(peer, note)).not.toBe(peerNoteBefore);
    await expect.poll(() => bounds(page, note)).toBe(await bounds(peer, note));
    await page.locator(`[data-comment-marker="${heading}"]`).click();
    await expect(page.getByTestId('comment-message')).toHaveText('Discuss this editable heading');
    await page.getByRole('button', { name: 'Close comments', exact: true }).click();
    for (const tool of ['Timer', 'Voting'] as const) {
      await page.getByRole('button', { name: tool, exact: true }).click();
      await expect(page.getByRole('region', { name: `${tool} controls`, exact: true })).toBeVisible(); await page.keyboard.press('Escape');
    }
    await page.getByRole('button', { name: 'Templates', exact: true }).click(); await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Templates', exact: true })).toBeVisible(); await page.getByRole('button', { name: 'Close templates', exact: true }).click();
    await assertLifetimeAcknowledged(page); const saved = (await templateGraph(page)).blocks;
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(saved);
    await page.reload(); await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(saved);
    await page.getByRole('button', { name: 'Fit to screen', exact: true }).click();
    await info.attach('mockup-with-independent-references', { body: await page.screenshot({ path: info.outputPath('mockup-with-independent-references.png') }), contentType: 'image/png' });
    await page.locator(`[data-comment-marker="${heading}"]`).click(); await expect(page.getByTestId('comment-message')).toHaveText('Discuss this editable heading');
    const viewerContext = h.identities.contexts.viewer;
    const viewerAccount = (await (await viewerContext.request.get('/api/session')).json()).accountId;
    h.service.database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(h.board, viewerAccount, 'viewer');
    const viewer = viewerContext.pages()[0]!; await viewer.goto(`/?board=${h.board}`);
    await expect(viewer.locator('affine-edgeless-root')).toBeVisible();
    await viewer.getByRole('button', { name: 'Fit to screen', exact: true }).click();
    await viewer.locator(`[data-comment-marker="${heading}"]`).click();
    await expect(viewer.getByTestId('comment-message')).toHaveText('Discuss this editable heading');
    await expect(viewer.getByRole('textbox', { name: /^Write a/ })).toHaveCount(0);
  } catch (error) {
    failure = error;
    const leasePath = info.outputPath('native-note-leases-before-cleanup.json');
    writeFileSync(leasePath, JSON.stringify({ leases, local: (await templateGraph(peer)).blocks, statuses: await peer.getByRole('status').allTextContents(),
      ownerStatuses: await page.getByRole('status').allTextContents(), ownerEvents: await page.evaluate(() => (window as Window & { nativeInputTrace?: unknown[] }).nativeInputTrace) }, null, 2));
    await info.attach('native-note-leases-before-cleanup', { contentType: 'application/json', path: leasePath });
    const diagnostic = await peer.evaluate(() => {
      const gfx = (document.querySelector('affine-edgeless-root') as HTMLElement & { gfx?: GfxController } | null)?.gfx;
      const selection = document.getSelection();
      return { focused: document.hasFocus(), active: document.activeElement?.outerHTML.slice(0, 3000), anchor: selection?.anchorNode?.parentElement?.outerHTML.slice(0, 3000),
        selected: gfx?.selection.selectedIds, editing: gfx?.selection.editing, readonly: gfx?.doc.readonly,
        editable: [...document.querySelectorAll('affine-edgeless-note [contenteditable]')].map(node => ({ html: node.outerHTML.slice(0, 1000), focused: node === document.activeElement, containsFocus: node.contains(document.activeElement) })) };
    }).catch(cause => ({ diagnosticError: String(cause) }));
    const path = info.outputPath('native-note-focus-before-cleanup.json'); writeFileSync(path, JSON.stringify(diagnostic, null, 2));
    console.log('Native note focus before cleanup', JSON.stringify(diagnostic));
    await info.attach('native-note-focus-before-cleanup', { contentType: 'application/json', path });
    await peer.screenshot({ path: info.outputPath('native-note-focus-before-cleanup.png') }).catch(() => {});
    throw error;
  }
  finally { try { await h.identities.close(); } catch (error) { if (!failure) throw error; } finally { await h.service.close(); } }
});
