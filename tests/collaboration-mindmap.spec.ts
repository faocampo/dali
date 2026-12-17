import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import type { MindmapElementModel, ShapeElementModel } from '@blocksuite/affine/model';
import { test, expect } from './fixtures';
import { createDurabilityService } from './durability-fixtures';
import { openDatabase } from '../server/storage/database';
import { acceptanceService, createIdentityContexts, syntheticCanaries } from './access-fixtures';
import { prepareClipboard, pasteClipboard } from './clipboard-route';
import { openMindmapProperties } from './mindmap-properties';
import { readRecoveryEpoch } from '../server/storage/recovery-state';

async function topics(page: Page) {
  return page.locator('affine-edgeless-root').evaluate(element => {
    const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
    const map = gfx.surface!.elementModels.find(model => model.type === 'mindmap') as MindmapElementModel;
    return [...map.children].map(([id, detail]) => {
      const shape = gfx.getElementById(id) as ShapeElementModel;
      return { id, ...detail, text: shape.text?.toString(), xywh: shape.xywh, hidden: shape.hidden };
    }).sort((a, b) => a.id.localeCompare(b.id));
  });
}
/** Observe the derived layout's own lease, excluding successful busy responses. */
function layoutReleased(page: Page) {
  const acquired = page.waitForResponse(async response => response.url().endsWith('/live/reserve') && response.ok() &&
    response.request().postDataJSON().background === true && typeof (await response.json()).token === 'string', { timeout: 15000 });
  return page.waitForResponse(async response => response.url().endsWith('/live/release') && response.ok() &&
    response.request().postDataJSON().token === (await (await acquired).json()).token, { timeout: 15000 });
}
async function convergedTopics(owner: Page, editor: Page) {
  await expect.poll(async () => JSON.stringify(await topics(editor)) === JSON.stringify(await topics(owner))).toBe(true);
}
async function edit(page: Page, id: string, text = true) {
  const point = await page.locator('affine-edgeless-root').evaluate((element, id) => {
    const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
    const model = gfx.getElementById(id) as ShapeElementModel;
    const [x, y] = gfx.viewport.toViewCoord(model.x + model.w / 2, model.y + model.h / 2);
    const box = element.closest('.affine-edgeless-viewport')!.getBoundingClientRect();
    return { x: x + box.left, y: y + box.top };
  }, id);
  if (!text) {
    const release = page.waitForResponse(response => response.url().endsWith('/live/release') && response.ok());
    await page.mouse.click(point.x, point.y); await release; return;
  }
  await page.mouse.dblclick(point.x, point.y);
  await expect(page.locator('edgeless-shape-text-editor [contenteditable=true]')).toBeFocused();
  await page.keyboard.press('ControlOrMeta+a');
}

for (const scenario of ['text', 'reparent', 'reparent-overlay', 'child', 'collapse', 'insert-conflict', 'delete-conflict', 'undo-child', 'duplicate', 'paste', 'new-map', 'new-map-layout', 'new-child-independent'] as const) test(`@05-08-${['text', 'reparent', 'reparent-overlay'].includes(scenario) ? '01' : '02'} native mind-map ${scenario} preserves concurrent editing`, async ({ browser, baseURL, browserName }, testInfo) => {
  const service = await acceptanceService(baseURL!);
  const actors = await createIdentityContexts(browser, service.origin);
  let failure: unknown;
  try {
    const owner = actors.contexts.owner.pages()[0]!;
    const editor = actors.contexts.editor.pages()[0]!;
    const clipboardErrors: string[] = [];
    if (scenario === 'paste') await prepareClipboard(owner, actors.contexts.owner, browserName, testInfo, clipboardErrors);
    const account = (await (await owner.request.get('/api/session')).json()).accountId;
    const editorAccount = (await (await editor.request.get('/api/session')).json()).accountId;
    const created = await owner.request.post('/api/boards', {
      headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) },
      data: { operationId: randomUUID(), title: 'Synthetic concurrent mind map' },
    });
    expect(created.status()).toBe(201);
    const board = (await created.json()).summary.id;
    service.database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board, editorAccount, 'editor');
    await owner.goto(`/?board=${board}`);
    await expect(owner.locator('affine-edgeless-root')).toBeVisible();
    const ids = await owner.locator('affine-edgeless-root').evaluate((element, scenario) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const id = gfx.surface!.addElement({ type: 'mindmap', layoutType: 0, style: 1 });
      const map = gfx.surface!.getElementById(id) as MindmapElementModel;
      const root = map.addNode(null, undefined, 'after', { text: 'Central topic', xywh: '[0,0,160,50]' });
      const left = map.addNode(root, undefined, 'after', { text: 'First branch' });
      const right = map.addNode(root, left, 'after', { text: 'Second branch' });
      const leaf = ['collapse', 'delete-conflict', 'duplicate', 'paste'].includes(scenario) ? map.addNode(left, undefined, 'after', { text: 'Nested topic' }) : undefined;
      map.buildTree(); map.layout();
      return { root, left, right, leaf };
    }, scenario);
    await expect(owner.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await owner.goto('/');
    service.database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board);
    for (const page of [owner, editor]) {
      await page.goto(`/?board=${board}`);
      await expect(page.locator('affine-edgeless-root')).toBeVisible();
    }
    const before = await topics(owner);
    if (scenario === 'insert-conflict' || scenario === 'delete-conflict') {
      await edit(owner, ids.left, false);
      if (scenario === 'insert-conflict') {
        await owner.keyboard.press('Tab');
        await expect(owner.locator('edgeless-shape-text-editor [contenteditable=true]')).toBeFocused();
        await owner.keyboard.type('First inserted child');
        // Select the same parent without mutation; the competing command must
        // acquire its complete footprint before creating anything.
        await editor.locator('affine-edgeless-root').evaluate((element, id) => {
          (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: [id], editing: false });
        }, ids.left);
        await editor.locator('editor-host').focus();
        await editor.keyboard.press('Tab');
      } else {
        await edit(editor, ids.leaf!);
        await owner.locator('editor-host').focus();
        await owner.keyboard.press('Delete');
      }
      const denied = scenario === 'insert-conflict' ? editor : owner;
      await expect(denied.getByRole('status').filter({ hasText: 'is editing this object' })).toBeVisible();
      for (const page of [owner, editor]) {
        await expect.poll(async () => (await topics(page)).length).toBe(before.length + (scenario === 'insert-conflict' ? 1 : 0));
        expect((await topics(page)).filter(topic => before.some(value => value.id === topic.id)).map(({ id, parent }) => ({ id, parent })))
          .toEqual(before.map(({ id, parent }) => ({ id, parent })));
      }
      expect(actors.runtimeErrors).toEqual(browserName === 'firefox' ? [] : [`${scenario === 'insert-conflict' ? 'editor' : 'owner'}: Failed to load resource: the server responded with a status of 409 (Conflict)`]);
      actors.runtimeErrors.length = 0; return;
    }
    if (scenario === 'undo-child') {
      await edit(owner, ids.left, false); await owner.keyboard.press('Tab');
      await expect(owner.locator('edgeless-shape-text-editor [contenteditable=true]')).toBeFocused();
      await owner.keyboard.type('Added child');
      const arrangedCreation = layoutReleased(owner);
      await owner.keyboard.press('Enter'); await arrangedCreation;
      await convergedTopics(owner, editor);
      const child = (await topics(owner)).find(topic => topic.text === 'Added child')!;
      await expect.poll(async () => (await topics(editor)).some(topic => topic.id === child.id)).toBe(true);
      await edit(editor, child.id); await editor.keyboard.type('Protected remote child');
      // Finish the visible edit only after native measurement reaches shared
      // geometry. Typing and Enter in one render frame can otherwise precede
      // the resize/layout callback this completed-edit scenario observes.
      await expect.poll(async () => JSON.parse((await topics(editor)).find(topic => topic.id === child.id)!.xywh)[2] as number)
        .toBeGreaterThan(JSON.parse(child.xywh)[2] as number);
      const arranged = layoutReleased(editor);
      await editor.keyboard.press('Enter'); await arranged;
      await expect.poll(async () => (await topics(owner)).find(topic => topic.id === child.id)?.text).toBe('Protected remote child');
      await owner.getByRole('button', { name: 'Undo', exact: true }).click();
      await expect(owner.getByRole('status').filter({ hasText: "Skipped an undo step to preserve someone else's changes." })).toBeVisible();
      for (const page of [owner, editor]) expect((await topics(page)).find(topic => topic.id === child.id)?.text).toBe('Protected remote child');
      expect(actors.runtimeErrors).toEqual([]); return;
    }
    if (scenario === 'new-child-independent') {
      const trace: unknown[] = [];
      for (const [who, page] of [['owner', owner], ['editor', editor]] as const) page.on('response', async response => {
        if (/\/live\/(reserve|release|narrow)$|\/push$/.test(response.url())) trace.push({ who, route: response.url().split('/').at(-1), status: response.status(), request: /\/live\//.test(response.url()) ? response.request().postDataJSON() : undefined });
      });

      await edit(owner, ids.left, false);
      const narrowed = owner.waitForResponse(response => response.url().endsWith('/live/narrow') && response.ok());
      await owner.keyboard.press('Tab');
      await expect(owner.locator('edgeless-shape-text-editor [contenteditable=true]')).toBeFocused();
      await owner.keyboard.type('New topic being edited');
      await narrowed;
      await expect.poll(() => topics(editor)).toEqual(await topics(owner));
      const positions = (values: Awaited<ReturnType<typeof topics>>) => values.map(({ id, xywh }) => ({ id, position: JSON.parse(xywh).slice(0, 2) }));
      const stationary = positions(await topics(owner));
      try { await edit(editor, ids.right); } catch (error) { console.log(JSON.stringify({ trace, ownerStatus: await owner.getByRole('status').allTextContents(), editorStatus: await editor.getByRole('status').allTextContents() })); throw error; } await editor.keyboard.type('Independent existing topic');
      await owner.keyboard.press('Shift+Enter'); await owner.keyboard.type('Second line');
      expect(positions(await topics(owner))).toEqual(stationary);
      // Ending one text session must leave layout pending while the other remains active.
      await owner.keyboard.press('Enter');
      await owner.waitForTimeout(1100);
      expect(positions(await topics(owner))).toEqual(stationary);
      const arranged = layoutReleased(editor);
      await editor.keyboard.press('Enter'); await arranged;
      await convergedTopics(owner, editor);
      expect(actors.runtimeErrors).toEqual([]); return;
    }
    if (scenario === 'new-map' || scenario === 'new-map-layout') {
      let releaseLayout = () => {};
      let layoutStarted = () => {};
      const started = new Promise<void>(resolve => { layoutStarted = resolve; });
      const held = new Promise<void>(resolve => { releaseLayout = resolve; });
      if (scenario === 'new-map-layout') await owner.route('**/live/reserve', async route => {
        if (route.request().postDataJSON().background === true) {
          layoutStarted(); await held;
        }
        await route.continue();
      });
      await owner.getByRole('button', { name: 'Add mind map', exact: true }).click();
      await expect(owner.locator('edgeless-shape-text-editor [contenteditable=true]')).toBeFocused();
      await owner.keyboard.type('New shared map');
      const released = owner.waitForResponse(response => response.url().endsWith('/live/release') && response.ok());
      await owner.keyboard.press('Enter'); await released;
      const maps = (page: Page) => page.locator('affine-edgeless-root').evaluate(element =>
        (element as HTMLElement & { gfx: GfxController }).gfx.surface!.elementModels.filter(model => model.type === 'mindmap').length);
      for (const page of [owner, editor]) await expect.poll(() => maps(page)).toBe(2);
      if (scenario === 'new-map-layout') await started;
      await owner.getByRole('button', { name: 'Undo', exact: true }).click();
      releaseLayout();
      try {
        for (const page of [owner, editor]) await expect.poll(() => maps(page)).toBe(1);
      } catch (error) {
        console.log(JSON.stringify({ scenario, status: await owner.getByRole('status').allTextContents(),
          history: await owner.locator('editor-host').evaluate(element => {
            const host = element as HTMLElement & { store: { history: { undoManager: { undoStack: { meta: Map<unknown, unknown> }[] } } } };
            return host.store.history.undoManager.undoStack.map(item => [...item.meta].map(([key, value]) => [String(key), value]));
          }) }));
        throw error;
      }
      expect(actors.runtimeErrors).toEqual([]); return;
    }
    if (scenario === 'duplicate' || scenario === 'paste') {
      await edit(owner, ids.left, false); await owner.locator('editor-host').focus();
      const release = owner.waitForResponse(response => response.url().endsWith('/live/release') && response.ok());
      if (scenario === 'paste') {
        await owner.keyboard.press('ControlOrMeta+c');
        await expect.poll(() => owner.evaluate(async () => (await navigator.clipboard.read()).some(item => item.types.includes('text/html')))).toBe(true);
        await pasteClipboard(owner, browserName);
      } else await owner.keyboard.press('ControlOrMeta+d');
      await release;
      for (const page of [owner, editor]) await expect.poll(async () => (await topics(page)).length).toBe(before.length + 2);
      const final = await topics(owner);
      const copies = final.filter(topic => !before.some(source => source.id === topic.id));
      expect(copies.find(topic => topic.text === 'Nested topic')?.parent).toBe(copies.find(topic => topic.text === 'First branch')?.id);
      await owner.reload(); await expect.poll(() => topics(owner)).toEqual(final);
      if (scenario === 'paste' && browserName === 'firefox') {
        expect(actors.runtimeErrors).toHaveLength(clipboardErrors.length);
        for (const [index, error] of clipboardErrors.entries()) expect(actors.runtimeErrors[index]).toContain(error);
        actors.runtimeErrors.length = 0;
      }
      expect(actors.runtimeErrors).toEqual([]); return;
    }
    if (scenario === 'child') {
      await edit(owner, ids.left, false);
      await owner.keyboard.press('Tab');
      await expect(owner.locator('edgeless-shape-text-editor [contenteditable=true]')).toBeFocused();
      await owner.keyboard.type('Added child'); await owner.keyboard.press('Enter');
      for (const page of [owner, editor]) await expect.poll(async () => (await topics(page)).find(topic => topic.text === 'Added child')?.parent).toBe(ids.left);
      const final = await topics(owner);
      await owner.reload(); await expect.poll(() => topics(owner)).toEqual(final);
      expect(actors.runtimeErrors).toEqual([]); return;
    }
    if (scenario === 'collapse') {
      await edit(owner, ids.left, false); await openMindmapProperties(owner);
      await owner.getByRole('button', { name: 'Collapse branch', exact: true }).click();
      for (const page of [owner, editor]) await expect.poll(async () => (await topics(page)).find(topic => topic.id === ids.leaf)?.hidden).toBe(true);
      await owner.getByRole('button', { name: /^Expand branch/ }).click();
      for (const page of [owner, editor]) await expect.poll(async () => (await topics(page)).find(topic => topic.id === ids.leaf)?.hidden).toBe(false);
      expect(actors.runtimeErrors).toEqual([]); return;
    }
    if (scenario === 'reparent' || scenario === 'reparent-overlay') {
      const network: unknown[] = [];
      await owner.evaluate(() => {
        const events: unknown[] = []; (window as unknown as { mindmapInputs: unknown[] }).mindmapInputs = events;
        for (const name of ['pointerdown', 'pointermove', 'pointerup']) document.addEventListener(name, event => {
          const input = event as PointerEvent;
          if (!input.isTrusted) events.push({ type: name, x: input.clientX, y: input.clientY, primary: input.isPrimary, buttons: input.buttons, target: (input.target as Element).tagName });
        });
      });
      owner.on('response', async response => {
        if (/\/live\/(reserve|release)$|\/push$/.test(response.url())) network.push({ route: response.url().split('/').at(-1), status: response.status(), request: response.url().endsWith('/reserve') ? response.request().postDataJSON() : undefined });
      });
      await edit(editor, ids.right);
      const drag = async () => {
        const points = await owner.locator('affine-edgeless-root').evaluate((element, ids) => {
          const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
          const box = element.closest('.affine-edgeless-viewport')!.getBoundingClientRect();
          return [ids.left, ids.right].map(id => {
            const model = gfx.getElementById(id) as ShapeElementModel;
            const [x, y] = gfx.viewport.toViewCoord(model.x + model.w * .8, model.y + model.h / 2);
            return { x: x + box.left, y: y + box.top };
          });
        }, ids);
        if (scenario === 'reparent-overlay') await owner.evaluate(point => {
          document.getElementById('synthetic-drag-overlay')?.remove();
          const overlay = document.createElement('div'); overlay.id = 'synthetic-drag-overlay';
          overlay.style.cssText = `position:fixed;left:${point.x - 12}px;top:${point.y - 12}px;width:24px;height:24px;z-index:1000;`;
          document.body.append(overlay);
        }, points[1]!);
        await owner.mouse.move(points[0]!.x, points[0]!.y); await owner.mouse.down();
        await owner.mouse.move(points[1]!.x, points[1]!.y, { steps: 8 }); await owner.mouse.up();
      };
      await drag();
      await expect(owner.getByRole('status').filter({ hasText: 'is editing this object' })).toBeVisible();
      expect((await topics(owner)).map(({ id, parent }) => ({ id, parent }))).toEqual(before.map(({ id, parent }) => ({ id, parent })));
      const release = editor.waitForResponse(response => response.url().endsWith('/live/release') && response.ok());
      const arranged = editor.waitForResponse(response => response.url().endsWith('/live/reserve') && response.ok());
      await editor.keyboard.press('Enter'); await release;
      const layout = await arranged; const layoutToken = (await layout.json()).token;
      await editor.waitForResponse(response => response.url().endsWith('/live/release') && response.ok() && response.request().postDataJSON().token === layoutToken);
      await expect.poll(() => topics(owner)).toEqual(await topics(editor));
      await drag();
      try {
        for (const page of [owner, editor]) await expect.poll(async () => (await topics(page)).find(topic => topic.id === ids.left)?.parent).toBe(ids.right);
      } catch (error) {
        console.log(JSON.stringify({ ids, network, inputs: await owner.evaluate(() => (window as unknown as { mindmapInputs: unknown[] }).mindmapInputs), topics: await topics(owner), status: await owner.getByRole('status').allTextContents(), errors: actors.runtimeErrors }));
        throw error;
      }
      const final = await topics(owner);
      await owner.reload(); await expect.poll(() => topics(owner)).toEqual(final);
      expect(actors.runtimeErrors).toEqual(browserName === 'firefox' ? [] : ['owner: Failed to load resource: the server responded with a status of 409 (Conflict)']);
      actors.runtimeErrors.length = 0;
      return;
    }
    await edit(owner, ids.left);
    await edit(editor, ids.right);
    await owner.keyboard.type('A much longer first branch title');
    await owner.keyboard.press('Shift+Enter');
    await owner.keyboard.type('A second line');
    await editor.keyboard.type('Independent second branch');
    await expect.poll(async () => (await topics(editor)).find(topic => topic.id === ids.left)?.text).toBe('A much longer first branch title\nA second line');
    await expect.poll(async () => (await topics(owner)).find(topic => topic.id === ids.right)?.text).toBe('Independent second branch');
    const position = (xywh: string) => JSON.parse(xywh).slice(0, 2);
    for (const page of [owner, editor]) for (const topic of await topics(page)) {
      expect(position(topic.xywh)).toEqual(position(before.find(value => value.id === topic.id)!.xywh));
    }
    await owner.keyboard.press('Enter');
    await editor.keyboard.press('Enter');
    for (const page of [owner, editor]) await expect(page.locator('edgeless-shape-text-editor')).toHaveCount(0);
    await expect.poll(async () => position((await topics(owner)).find(topic => topic.id === ids.right)!.xywh)).not.toEqual(position(before.find(topic => topic.id === ids.right)!.xywh));
    await expect.poll(() => topics(editor)).toEqual(await topics(owner));
    const final = await topics(owner);
    for (const page of [owner, editor]) {
      await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
      await page.reload(); await expect.poll(() => topics(page)).toEqual(final);
    }
    expect(actors.runtimeErrors).toEqual([]);
  } catch (error) { failure = error; throw error; }
  finally { try { await actors.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});


test('@05-08-02 native hierarchy and PNG survive service restart and fresh identities', async ({ browser, baseURL }) => {
  const service = await createDurabilityService(baseURL!);
  let actors = await createIdentityContexts(browser, service.origin);
  let failure: unknown;
  try {
    const owner = actors.contexts.owner.pages()[0]!;
    const account = (await (await owner.request.get('/api/session')).json()).accountId;
    const database = openDatabase(service.databasePath);
    let board: string;
    try {
      const created = await owner.request.post('/api/boards', {
        headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(database) },
        data: { operationId: randomUUID(), title: 'Synthetic cold mind map' },
      });
      expect(created.status()).toBe(201); board = (await created.json()).summary.id;
      database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board);
    } finally { database.close(); }
    await owner.goto(`/?board=${board}`);
    await owner.getByRole('button', { name: 'Add mind map', exact: true }).click();
    await expect(owner.locator('edgeless-shape-text-editor [contenteditable=true]')).toBeFocused();
    await owner.keyboard.type('Durable central topic');
    const release = owner.waitForResponse(response => response.url().endsWith('/live/release') && response.ok());
    await owner.keyboard.press('Enter'); await release;
    await owner.locator('editor-host').focus(); await owner.keyboard.press('Tab');
    await expect(owner.locator('edgeless-shape-text-editor [contenteditable=true]')).toBeFocused();
    await owner.keyboard.type('Durable child');
    // The typing lease is released before the map's derived layout. Wait for
    // the matching background lease so the restart compares committed bounds.
    const childLayout = layoutReleased(owner);
    await owner.keyboard.press('Enter'); await childLayout;
    const png = syntheticCanaries().imageBytes;
    const uploaded = owner.waitForResponse(response => response.url().includes('/blobs/') && response.request().method() === 'PUT' && response.ok());
    await owner.locator('input[type=file][accept="image/*"]').setInputFiles({ name: 'synthetic.png', mimeType: 'image/png', buffer: png });
    await expect(owner.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await uploaded; await expect(owner.locator('affine-edgeless-image img')).toBeVisible();
    await expect(owner.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    const snapshot = async (page: Page) => ({ topics: await topics(page), images: await page.locator('affine-edgeless-root').evaluate(async element => {
      const doc = (element as HTMLElement & { gfx: GfxController }).gfx.doc;
      return Promise.all(doc.getBlocksByFlavour('affine:image').map(async ({ model }) => {
        const image = model as typeof model & { props: { sourceId: string }; xywh: string };
        const blob = await doc.blobSync.get(image.props.sourceId);
        return { id: image.id, xywh: image.xywh, bytes: blob ? [...new Uint8Array(await blob.arrayBuffer())] : null };
      }));
    }) });
    const before = await snapshot(owner);
    expect(before.topics.map(topic => topic.text).sort()).toEqual(['Durable central topic', 'Durable child']);
    expect(before.images).toHaveLength(1); expect(before.images[0]!.bytes).toEqual([...png]);
    await actors.close(); await service.killAndRestart();
    actors = await createIdentityContexts(browser, service.origin);
    const cold = actors.contexts.owner.pages()[0]!;
    await cold.goto(`/?board=${board}`);
    await expect(cold.locator('affine-edgeless-image img')).toBeVisible();
    await expect.poll(() => snapshot(cold)).toEqual(before);
    expect(actors.runtimeErrors).toEqual([]);
  } catch (error) { failure = error; throw error; }
  finally { try { await actors.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});
