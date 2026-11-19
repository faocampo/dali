import { test, expect } from './fixtures';
import { setupMockupBoard, mockupFrames, selectMockupFrame, mockupPoint } from './mockups-fixtures';
import { assertLifetimeAcknowledged, templateGraph, observeTemplateGraph, templateEmissions } from './templates-fixtures';
import type { Page } from '@playwright/test';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import * as Y from 'yjs';
import { randomUUID } from 'node:crypto';
import { nativeReservationTargets } from '../server/boards/change-footprint';
import { builtinEnvelope } from '../src/templates/catalog';

function peerShape(id: string, xywh: string) {
  const model = new Y.Map<unknown>();
  const { text: _text, ...props } = builtinEnvelope('mockup-button')!.objects[0]!.props;
  for (const [key, value] of Object.entries({ ...props, id, type: 'shape', xywh, index: 'z1', rotate: 0, seed: 1 })) model.set(key, value);
  return model;
}

async function screen(page: Page) {
  await page.getByRole('button', { name: 'Mockups', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Mockups', exact: true });
  await dialog.getByRole('button', { name: 'Preview Blank Desktop', exact: true }).click();
  await dialog.getByRole('button', { name: 'Insert screen', exact: true }).click();
  await expect(dialog).toHaveCount(0); await assertLifetimeAcknowledged(page);
  return (await mockupFrames(page))[0]!;
}
async function component(page: Page, id: string, name = 'Button') {
  await page.locator('affine-edgeless-root').evaluate((element, id) => {
    (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: [id], editing: false });
  }, id);
  await page.getByRole('button', { name: 'Mockups', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Mockups', exact: true });
  await dialog.getByRole('tab', { name: 'Components', exact: true }).click();
  await dialog.getByRole('button', { name: `Preview ${name}`, exact: true }).click();
  await expect(dialog.getByRole('img', { name: `${name} preview`, exact: true })).toBeVisible();
  return dialog;
}

/** A separate authenticated collaborator commits through ordinary reservation admission. */
async function peerChange(page: Page, target: string, change: (doc: Y.Doc) => void) {
  const account = (await (await page.request.get('/api/session')).json()).accountId;
  const board = new URL(page.url()).searchParams.get('board')!;
  const headers = { Origin: new URL(page.url()).origin, 'X-Dali-Account': account, 'X-Dali-Request': '1' };
  const descriptor = await (await page.request.get(`/api/boards/${board}`, { headers })).json();
  const scoped = { ...headers, 'X-Dali-Recovery-Epoch': descriptor.recoveryEpoch };
  const connection = await page.request.post(`/api/boards/${board}/live/connect`, { headers: scoped, data: { tabId: randomUUID(), activate: true } });
  expect(connection.ok()).toBe(true); const { connectionId } = await connection.json();
  const pulled = await page.request.post(`/api/boards/${board}/docs/${descriptor.contentDocId}/pull`, { headers: { ...scoped, 'Content-Type': 'application/octet-stream' }, data: Buffer.from([0]) });
  const doc = new Y.Doc(); Y.applyUpdate(doc, await pulled.body());
  const reserved = await page.request.post(`/api/boards/${board}/live/reserve`, { headers: scoped, data: { connectionId, objectIds: [...nativeReservationTargets(doc, [target], true)!, `$dali:create:${connectionId}`] } });
  expect(reserved.ok()).toBe(true); const { token } = await reserved.json();
  try {
    const vector = Y.encodeStateVector(doc); change(doc);
    const pushed = await page.request.post(`/api/boards/${board}/docs/${descriptor.contentDocId}/push`, { headers: { ...scoped, 'Content-Type': 'application/octet-stream', 'X-Dali-Connection': connectionId, 'X-Dali-Reservation': token, 'X-Dali-Operation': randomUUID() }, data: Buffer.from(Y.encodeStateAsUpdate(doc, vector)) });
    expect(pushed.status(), await pushed.text()).toBe(200);
    const identity = doc.getMap<Y.Map<unknown>>('blocks').get(target)?._item?.id;
    const participants = page.context().browser()!.contexts().flatMap(context => context.pages()).filter(participant => participant.url() === page.url());
    for (const participant of participants) {
      await expect.poll(async () => (await templateGraph(participant)).blocks).toEqual(doc.getMap('blocks').toJSON());
      await expect.poll(() => participant.locator('editor-host').evaluate((element, id) => {
        const host = element as import('@blocksuite/affine/std').EditorHost;
        const identity = host.store.doc.yBlocks.get(id)?._item?.id;
        return identity ? { client: identity.client, clock: identity.clock } : null;
      }, target)).toEqual(identity ? { client: identity.client, clock: identity.clock } : null);
    }
  } finally {
    doc.destroy();
    await page.request.post(`/api/boards/${board}/live/release`, { headers: scoped, data: { connectionId, token } });
    await page.request.post(`/api/boards/${board}/live/disconnect`, { headers: scoped, data: { connectionId } });
  }
}

test('@11-04-races places repeated components in free screen space without changing existing content', async ({ browser, baseURL }) => {
  const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown;
  try {
    const frame = await screen(page);
    for (const name of ['Button', 'Button', 'Screen shell', 'Navigation', 'Panel', 'Text input', 'Label', 'Image placeholder']) {
      const before = await templateGraph(page), old = (await mockupFrames(page))[0]!.children;
      const dialog = await component(page, frame.id, name);
      await dialog.getByRole('button', { name: 'Add component', exact: true }).click();
      await expect(dialog).toHaveCount(0); await assertLifetimeAcknowledged(page);
      const after = await templateGraph(page), next = (await mockupFrames(page))[0]!.children;
      expect(next.filter(id => !old.includes(id))).toHaveLength(1);
      expect(next.filter(id => old.includes(id))).toEqual(old);
      expect(after.blocks[frame.id]!['prop:xywh']).toBe(before.blocks[frame.id]!['prop:xywh']);
      const rectangles = await page.locator('affine-edgeless-root').evaluate((element, id) => {
        const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
        const frame = gfx.getElementById(id) as import('@blocksuite/affine/model').FrameBlockModel;
        return frame.childElements.map(model => ({ id: model.id, x: model.x, y: model.y, w: model.w, h: model.h }));
      }, frame.id);
      const added = rectangles.find(rect => !old.includes(rect.id))!;
      expect(rectangles.filter(rect => old.includes(rect.id)).every(rect => added.x >= rect.x + rect.w || added.x + added.w <= rect.x || added.y >= rect.y + rect.h || added.y + added.h <= rect.y), `${name} occupies clear space`).toBe(true);
      await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(after.blocks);
    }
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

test('@11-04-races peer reservation denies insertion without partial content or history', async ({ browser, browserName, baseURL }) => {
  const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown;
  try {
    const frame = await screen(page);
    let dialog = await component(page, frame.id);
    await dialog.getByRole('button', { name: 'Add component', exact: true }).click();
    await expect(dialog).toHaveCount(0); await assertLifetimeAcknowledged(page);
    const child = (await mockupFrames(page))[0]!.children[0]!;
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual((await templateGraph(page)).blocks);
    await peer.getByRole('button', { name: 'Fit to screen', exact: true }).click();
    const point = await mockupPoint(peer, child); await peer.mouse.dblclick(point.x, point.y);
    await expect(peer.locator('edgeless-shape-text-editor [contenteditable="true"]')).toBeFocused();
    dialog = await component(page, frame.id); const before = await templateGraph(page);
    const expectedConsole = 'Failed to load resource: the server responded with a status of 409 (Conflict)';
    const consoleEvent = browserName === 'firefox' ? undefined : page.waitForEvent('console', message => message.type() === 'error' && message.text() === expectedConsole && message.location().url.endsWith('/live/reserve'));
    const denied = page.waitForResponse(response => response.url().endsWith('/live/reserve') && response.status() === 409);
    await dialog.getByRole('button', { name: 'Add component', exact: true }).click(); await denied;
    if (consoleEvent) { await consoleEvent; const error = `owner: ${expectedConsole}`; expect(identities.runtimeErrors.filter(value => value === error)).toEqual([error]); identities.runtimeErrors.splice(identities.runtimeErrors.indexOf(error), 1); }
    await expect(dialog.getByRole('alert')).toContainText('The mockup could not be added.');
    expect(await templateGraph(page)).toEqual(before);
    const released = peer.waitForResponse(response => response.url().endsWith('/live/release') && response.ok());
    await peer.keyboard.press('Escape'); await released;
    await dialog.getByRole('button', { name: 'Add component', exact: true }).click();
    await expect(dialog).toHaveCount(0); await assertLifetimeAcknowledged(page);
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

test('@11-04-races crowded screen retains destination and requires explicit overlap confirmation', async ({ browser, baseURL }) => {
  const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown;
  try {
    const frame = await screen(page);
    await peerChange(peer, frame.id, doc => doc.getMap<Y.Map<unknown>>('blocks').get(frame.id)!.set('prop:xywh', '[0,0,100,100]'));
    await expect.poll(async () => (await templateGraph(page)).blocks[frame.id]!['prop:xywh']).toBe('[0,0,100,100]');
    const before = await templateGraph(page), dialog = await component(page, frame.id);
    await dialog.getByRole('button', { name: 'Add component', exact: true }).click();
    await expect(dialog.getByRole('button', { name: 'Place in this screen', exact: true })).toBeVisible();
    expect((await templateGraph(page)).blocks).toEqual(before.blocks);
    await expect(dialog.getByText(/overlap/)).toBeVisible();
    await dialog.getByRole('button', { name: 'Place in this screen', exact: true }).click();
    await expect(dialog).toHaveCount(0); await assertLifetimeAcknowledged(page);
    expect((await mockupFrames(page))[0]!.children).toHaveLength(1);
    expect((await templateGraph(page)).blocks[frame.id]!['prop:xywh']).toBe('[0,0,100,100]');
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

for (const kind of ['moved', 'locked', 'removed', 'replaced', 'membership'] as const) test(`@11-04-races ${kind} destination preserves item and search until explicit Canvas choice`, async ({ browser, baseURL }) => {
  const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown;
  try {
    const frame = await screen(page), dialog = await component(page, frame.id);
    await dialog.getByRole('searchbox', { name: 'Search mockups' }).fill('Button');
    await peerChange(peer, frame.id, doc => {
      const blocks = doc.getMap<Y.Map<unknown>>('blocks'), target = blocks.get(frame.id)!;
      if (kind === 'moved') target.set('prop:xywh', '[100,100,1280,800]');
      if (kind === 'locked') target.set('prop:lockedBySelf', true);
      if (kind === 'removed') {
        blocks.delete(frame.id);
        const surface = [...blocks.values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
        const children = surface.get('sys:children') as Y.Array<string>;
        children.delete(children.toArray().indexOf(frame.id), 1);
      }
      if (kind === 'replaced') { const replacement = target.clone(); blocks.delete(frame.id); blocks.set(frame.id, replacement); }
      if (kind === 'membership') {
        const surface = [...blocks.values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
        const child = peerShape('peer-child', '[0,0,10,10]');
        ((surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<unknown>).set('peer-child', child);
        (target.get('prop:childElementIds') as Y.Map<boolean>).set('peer-child', true);
      }
    });
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual((await templateGraph(peer)).blocks);
    // Authoritative pull also verifies the peer mutation arrived before the attempt.
    await assertLifetimeAcknowledged(page);
    const before = await templateGraph(page);
    await dialog.getByRole('button', { name: 'Add component', exact: true }).click();
    await expect(dialog.getByText('The selected screen changed. Select a screen again or choose Canvas.', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('searchbox', { name: 'Search mockups' })).toHaveValue('Button');
    expect((await templateGraph(page)).blocks).toEqual(before.blocks);
    await dialog.getByRole('button', { name: 'Use Canvas', exact: true }).click();
    await dialog.getByRole('button', { name: 'Add component', exact: true }).click();
    await expect(dialog).toHaveCount(0); await assertLifetimeAcknowledged(page);
    expect((await templateGraph(page)).blocks[frame.id]).toEqual(before.blocks[frame.id]);
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

test('@11-04-races renamed destination refreshes its label and personal Undo preserves unrelated peer content', async ({ browser, baseURL }) => {
  const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown;
  try {
    const frame = await screen(page), dialog = await component(page, frame.id);
    await peerChange(peer, frame.id, doc => {
      const target = doc.getMap<Y.Map<unknown>>('blocks').get(frame.id)!;
      const title = target.get('prop:title') as Y.Text; title.delete(0, title.length); title.insert(0, 'Renamed screen');
    });
    await expect(dialog.getByText('Destination: Renamed screen', { exact: true })).toBeVisible();
    const before = await templateGraph(page);
    await dialog.getByRole('button', { name: 'Add component', exact: true }).click();
    await expect(dialog).toHaveCount(0); await assertLifetimeAcknowledged(page);
    await peerChange(peer, frame.id, doc => {
      const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
      const child = peerShape('peer-outside', '[2000,2000,10,10]');
      ((surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<unknown>).set('peer-outside', child);
    });
    const surface = Object.keys(before.blocks).find(id => before.blocks[id]?.['sys:flavour'] === 'affine:surface')!;
    // The authenticated peer push can finish before the owner's next live update.
    // Snapshot the graph for the durability comparison after that update arrives.
    await expect.poll(async () => (await templateGraph(page)).blocks[surface]?.['prop:elements'].value['peer-outside'])
      .toMatchObject({ id: 'peer-outside', xywh: '[2000,2000,10,10]' });
    await assertLifetimeAcknowledged(page);
    const withPeer = await templateGraph(page);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(async () => (await mockupFrames(page))[0]!.children).toEqual([]);
    const undone = await templateGraph(page);
    expect(undone.blocks[frame.id]).toEqual(before.blocks[frame.id]);
    expect(undone.blocks[surface]!['prop:elements'].value['peer-outside']).toEqual(withPeer.blocks[surface]!['prop:elements'].value['peer-outside']);
    await assertLifetimeAcknowledged(page);
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

for (const kind of ['selection', 'baseline', 'target'] as const) test(`@11-04-races ${kind} change while acquiring reservation cancels prepared insertion`, async ({ browser, baseURL }) => {
  const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown, release!: () => void;
  try {
    const frame = await screen(page), dialog = await component(page, frame.id);
    let entered!: () => void;
    const arrived = new Promise<void>(resolve => { entered = resolve; }), gate = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/live/reserve', async route => { entered(); await gate; await route.continue(); });
    await dialog.getByRole('button', { name: 'Add component', exact: true }).click(); await arrived;
    if (kind === 'selection') await page.locator('affine-edgeless-root').evaluate(element => {
      (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: [], editing: false });
    });
    else await peerChange(peer, frame.id, doc => {
      const blocks = doc.getMap<Y.Map<unknown>>('blocks');
      if (kind === 'target') blocks.get(frame.id)!.set('prop:xywh', '[50,50,1280,800]');
      else {
        const surface = [...blocks.values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
        const shape = peerShape('during-prepare', '[3000,3000,20,20]');
        ((surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<unknown>).set('during-prepare', shape);
      }
    });
    if (kind !== 'selection') await expect.poll(async () => JSON.stringify((await templateGraph(page)).blocks)).toContain(kind === 'target' ? '[50,50,1280,800]' : 'during-prepare');
    const before = await templateGraph(page); release();
    await expect(dialog.getByRole('alert')).toContainText(kind === 'baseline' ? 'The mockup could not be added.' : 'The selected screen changed.');
    expect((await templateGraph(page)).blocks).toEqual(before.blocks);
    expect((await templateGraph(page)).undo).toBe(before.undo);
    await expect(dialog.getByRole('button', { name: 'Add component', exact: true })).toBeEnabled();
  } catch (error) { failure = error; throw error; }
  finally { release?.(); try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

test('@11-04-target Button insertion appends screen roots atomically and has one Undo and Redo', async ({ browser, baseURL }) => {
  const { service, identities, page, peer } = await setupMockupBoard(browser, baseURL!);
  let failure: unknown;
  try {
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Mockups', exact: true });
    await dialog.getByRole('button', { name: 'Preview Blank Desktop', exact: true }).click();
    await dialog.getByRole('button', { name: 'Insert screen', exact: true }).click();
    await expect(dialog).toHaveCount(0); await assertLifetimeAcknowledged(page);
    const frame = (await mockupFrames(page))[0]!;
    await selectMockupFrame(page, frame.id);
    const before = await templateGraph(page);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(before.blocks);
    await observeTemplateGraph(page); await observeTemplateGraph(peer);
    await page.getByRole('button', { name: 'Mockups', exact: true }).click();
    await dialog.getByRole('tab', { name: 'Components', exact: true }).click();
    await dialog.getByRole('button', { name: 'Preview Button', exact: true }).click();
    await expect(dialog.getByText('Destination: Blank Desktop', { exact: true })).toBeVisible();
    const add = dialog.getByRole('button', { name: 'Add component', exact: true });
    await expect(dialog.getByRole('img', { name: 'Button preview', exact: true })).toBeVisible();
    await expect(add).toBeEnabled();
    const response = page.waitForResponse(value => value.url().endsWith('/api/templates/insertions') && value.request().method() === 'POST');
    await add.click();
    const inserted = await response;
    expect(inserted.status(), await inserted.text()).toBe(201);
    await expect.poll(async () => await dialog.count() ? await dialog.innerText() : 'closed', { message: 'Target insertion completes without gallery error' }).toBe('closed');
    await assertLifetimeAcknowledged(page);
    const after = await templateGraph(page);
    expect((await mockupFrames(page))[0]!.children).toHaveLength(1);
    expect(after.undo).toBe(before.undo + 1);
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(after.blocks);
    expect(await templateEmissions(page)).toEqual([after.blocks]);
    expect(await templateEmissions(peer)).toEqual([after.blocks]);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(before.blocks);
    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(after.blocks);
    await page.reload(); await expect(page.locator('affine-edgeless-root')).toBeVisible();
    await expect.poll(async () => (await templateGraph(page)).blocks).toEqual(after.blocks);
  } catch (error) { failure = error; throw error; }
  finally { try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});
