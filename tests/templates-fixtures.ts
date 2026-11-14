import type { Browser, Page } from '@playwright/test';
import type { EditorHost } from '@blocksuite/affine/std';
import * as Y from 'yjs';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { setupFollowBoard } from './follow-me-fixtures';
import { randomUUID } from 'node:crypto';
import { expect } from './fixtures';
import type { TemplateEnvelope } from "../src/templates/types";
import type { Text } from '@blocksuite/affine/store';
import { proofSource } from '../src/templates/proof-source';
import { nativeReservationTargets } from '../server/boards/change-footprint';
import { votingCards } from '../server/boards/voting-eligibility';

export const PROOF_TEMPLATE_NAME = 'Synthetic native composition';

/** Seed the stable native kinds; measured text/strokes are created on the live host. */
export function lifetimeTemplate(): TemplateEnvelope {
  const envelope = proofSource();
  const byId = (id: string) => envelope.objects.find(object => object.id === id)!;
  byId('first').props.text = [{ insert: 'Explore ', attributes: { bold: true } }, { insert: 'carefully', attributes: { italic: true, color: '#663399' } }];
  envelope.objects.splice(envelope.objects.indexOf(byId('map')), 0,
    { id: 'grandchild', kind: 'shape', props: { ...byId('child').props, xywh: '[500,240,160,60]', text: [{ insert: 'Deep finding' }] } });
  byId('map').props.children = { root: { index: 'a0', collapsed: true }, child: { index: 'a1', parent: 'root', collapsed: true }, grandchild: { index: 'a2', parent: 'child' } };
  envelope.objects.push(
    { id: 'outer-group', kind: 'group', props: { children: { group: true }, title: 'Nested exercise' } },
    { id: 'note', kind: 'affine:note', props: { xywh: '[700,240,180,140]', background: '#fff4cc' } },
    { id: 'paragraph', kind: 'affine:paragraph', parentId: 'note', props: { type: 'text', text: [{ insert: 'Synthetic ', attributes: { bold: true } }, { insert: 'finding', attributes: { italic: true } }] } },
    { id: 'inner-frame', kind: 'affine:frame', props: { xywh: '[60,60,420,120]', title: [{ insert: 'Nested frame' }], childElementIds: { 'outer-group': true } } },
    { id: 'overlap-frame', kind: 'affine:frame', props: { xywh: '[250,60,650,160]', title: [{ insert: 'Overlapping frame' }], childElementIds: {} } },
  );
  byId('frame').props.childElementIds = { map: true, connector: true, image: true, 'inner-frame': true };
  return envelope;
}

export async function completeLifetimeSource(page: Page) {
  await page.getByRole('button', { name: 'Freehand', exact: true }).click();
  await page.getByRole('button', { name: 'Pen', exact: true }).click();
  await page.mouse.move(1000, 600);
  await Promise.all([page.waitForResponse(response => response.url().endsWith('/live/reserve') && response.ok(), { timeout: 10000 }), page.mouse.down()]);
  await page.mouse.move(1020, 620);
  await page.locator('affine-edgeless-root').evaluate(element => {
    const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
    const host = document.querySelector('editor-host') as EditorHost;
    const title = (host.store.root!.props as { title: Text }).title;
    const TextClass = title.constructor as new (delta: { insert: string; attributes?: Record<string, unknown> }[]) => Text;
    gfx.surface!.addElement({ type: 'text', xywh: '[600,80,240,80]', text: new TextClass([{ insert: 'Evidence ', attributes: { underline: true } }, { insert: 'link', attributes: { link: 'https://example.org/research' } }]).yText, fontSize: 24 });
  });
  await page.mouse.move(1040, 600);
  await Promise.all([page.waitForResponse(response => response.url().endsWith('/live/release') && response.ok(), { timeout: 10000 }), page.mouse.up()]);
  await expect.poll(async () => JSON.stringify((await templateGraph(page)).blocks)).toContain('Evidence');
  await assertLifetimeAcknowledged(page);
  await page.getByRole('button', { name: 'Select', exact: true }).click();
  await page.locator('affine-edgeless-root').evaluate(element => {
    const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
    gfx.selection.set({ elements: [gfx.doc.getBlocksByFlavour('affine:image')[0]!.model.id], editing: false });
  });
  await page.locator('.selection-inspector').getByRole('button', { name: 'Crop', exact: true }).click();
  await page.getByRole('button', { name: 'Crop left', exact: true }).press('Shift+ArrowRight');
  await page.getByRole('button', { name: 'Apply crop', exact: true }).click();
  await expect(page.getByTestId('image-crop-controls')).toHaveCount(0);
  await assertLifetimeAcknowledged(page);
  await beginLifetimeEdit(page);
  await page.locator('editor-host').evaluate(element => {
    const host = element as EditorHost;
    host.store.transact(() => {
      for (const { model } of host.store.getBlocksByFlavour('affine:note')) {
        const measured = (model.props as { xywh: string }).xywh;
        host.store.doc.yBlocks.get(model.id)!.set('prop:xywh', measured);
      }
    });
  });
  await Promise.all([page.waitForResponse(response => response.url().endsWith('/live/release') && response.ok(), { timeout: 10000 }), page.mouse.up()]);
  await assertLifetimeAcknowledged(page);
}

/** Compare the authorized durable Yjs graph with the current native document. */
export async function assertLifetimeAcknowledged(page: Page) {
  const member = await (await page.request.get('/api/session')).json();
  const board = new URL(page.url()).searchParams.get('board')!;
  const headers = { 'X-Dali-Account': member.accountId, 'X-Dali-Request': '1', Origin: new URL(page.url()).origin };
  const descriptor = await (await page.request.get('/api/boards/' + board, { headers })).json();
  await expect.poll(async () => {
    const response = await page.request.post(`/api/boards/${board}/docs/${descriptor.contentDocId}/pull`, { headers: { ...headers, 'Content-Type': 'application/octet-stream', 'X-Dali-Recovery-Epoch': descriptor.recoveryEpoch }, data: Buffer.from([0]) });
    expect(response.status()).toBe(200);
    const doc = new Y.Doc();
    try { Y.applyUpdate(doc, await response.body()); return doc.getMap('blocks').toJSON(); }
    finally { doc.destroy(); }
  }, { message: 'Every native mutation must reach authorized durable storage', timeout: 15000 }).toEqual((await templateGraph(page)).blocks);
  await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
}

export async function templatePixels(page: Page) {
  return page.locator('editor-host').evaluate(async element => {
    const host = element as EditorHost;
    const blocks = [...host.store.doc.yBlocks.values()];
    const keys = [...new Set(blocks.flatMap(block => ['prop:sourceId','prop:processedSourceId'].map(field => block.get(field)).filter((key): key is string => typeof key === 'string')))];
    return Promise.all(keys.sort().map(async key => {
      const blob = await host.store.blobSync.get(key);
      if (!blob) throw new Error('Missing owned template image');
      return { key, bytes: Array.from(new Uint8Array(await blob.arrayBuffer())) };
    }));
  });
}

async function beginLifetimeEdit(page: Page) {
  await page.getByRole('button', { name: 'Select', exact: true }).click();
  const point = await page.locator('affine-edgeless-root').evaluate(element => {
    const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
    const models = gfx.gfxElements;
    gfx.selection.set({ elements: models.map(model => model.id), editing: false });
    const model = models.find(model => 'type' in model && model.type === 'shape')!;
    const bounds = model.elementBound;
    gfx.viewport.setCenter(bounds.x + bounds.w / 2, bounds.y + bounds.h / 2);
    const [x, y] = gfx.viewport.toViewCoord(bounds.x + bounds.w / 2, bounds.y + bounds.h / 2);
    const rect = element.closest('.affine-edgeless-viewport')!.getBoundingClientRect();
    return { x: rect.left + x, y: rect.top + y };
  });
  await page.mouse.move(point.x, point.y);
  await Promise.all([page.waitForResponse(response => response.url().endsWith('/live/reserve') && response.ok(), { timeout: 10000 }), page.mouse.down()]);
  // Wait for the replayed native down event to finish before touching protected models.
  await page.locator('editor-host').evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
}

/** Exercise editable native properties after persistence, one mutation for every kind. */
export async function editLifetimeKinds(page: Page, marker: string) {
  await beginLifetimeEdit(page);
  const edited = await page.locator('editor-host').evaluate((element, marker) => {
    const host = element as EditorHost;
    const gfx = (document.querySelector('affine-edgeless-root') as HTMLElement & { gfx: GfxController }).gfx;
    const changed: string[] = [];
    const color = '#' + [...marker].reduce((value, character) => (value * 31 + character.charCodeAt(0)) & 0xffffff, 7).toString(16).padStart(6, '0');
    host.store.transact(() => {
      for (const model of gfx.gfxElements) {
        if (!('type' in model)) continue;
        const kind = String(model.type);
        const props: Record<string, unknown> | undefined = kind === 'group' ? { title: marker } : kind === 'mindmap' ? { style: Number((model as typeof model & { style: number }).style) === 2 ? 1 : 2 } :
          kind === 'shape' ? { fillColor: color } : kind === 'connector' ? { stroke: color } :
          ['text','brush'].includes(kind) ? { color } : undefined;
        if (props) { gfx.surface!.updateElement(model.id, props); changed.push(kind); }
      }
      for (const kind of ['affine:frame','affine:note','affine:paragraph','affine:image','djai:image-visual-edit']) {
        for (const { model } of host.store.getBlocksByFlavour(kind)) {
          if (kind === 'affine:paragraph') {
            const text = (model.props as { text: { insert(value: string, index: number): void } }).text;
            text.insert(marker, 0);
          } else host.store.updateBlock(model, kind === 'affine:image' ? { caption: marker } : kind === 'djai:image-visual-edit' ? { contrast: Number((model.props as { contrast: number }).contrast) === 17 ? 18 : 17 } : { background: color });
          changed.push(kind);
        }
      }
    });
    return [...new Set(changed)].sort();
  }, marker);
  await Promise.all([page.waitForResponse(response => response.url().endsWith('/live/release') && response.ok(), { timeout: 10000 }), page.mouse.up()]);
  expect(edited).toEqual(['shape','text','brush','group','mindmap','connector','affine:frame','affine:note','affine:paragraph','affine:image','djai:image-visual-edit'].sort());
  await expect.poll(async () => JSON.stringify((await templateGraph(page)).blocks)).toContain(marker);
  await assertLifetimeAcknowledged(page);
  return templateGraph(page);
}

export async function captureLifetimeTemplate(page: Page, name: string) {
  const included = await page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.gfxElements.map(model => model.id));
  await page.getByRole('button', { name: 'Freehand', exact: true }).click();
  await page.getByRole('button', { name: 'Pen', exact: true }).click();
  await page.mouse.move(1050, 650);
  await Promise.all([page.waitForResponse(response => response.url().endsWith('/live/reserve') && response.ok(), { timeout: 10000 }), page.mouse.down()]);
  await page.mouse.move(1055, 655);
  const added = await page.locator('affine-edgeless-root').evaluate(element => {
    const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
    const first = gfx.surface!.addElement({ type: 'shape', xywh: '[1200,400,80,80]', shapeType: 'rect' });
    const outside = gfx.surface!.addElement({ type: 'shape', xywh: '[4000,4000,80,80]', shapeType: 'rect' });
    const external = gfx.surface!.addElement({ type: 'connector', source: { id: first, position: [1,0.5] }, target: { id: outside, position: [0,0.5] }, mode: 0 });
    return [first, external];
  });
  await Promise.all([page.waitForResponse(response => response.url().endsWith('/live/release') && response.ok(), { timeout: 10000 }), page.mouse.up()]);
  await assertLifetimeAcknowledged(page);
  const excluded = await seedLifetimeCollaboration(page, added[0]!);
  await page.getByRole('button', { name: 'Select', exact: true }).click();
  await page.locator('affine-edgeless-root').evaluate((element, ids) => (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: ids, editing: false }), [...included, ...added]);
  await page.getByRole('button', { name: 'Templates', exact: true }).click();
  await page.getByRole('button', { name: 'Save as template', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Save selection as template', exact: true });
  await expect(dialog.getByRole('checkbox', { name: 'Save supported content only' })).toBeVisible();
  // The capture boundary finishes active native editing before freezing content.
  const sourceNative = await lifetimeNativeValues(page);
  await expect(dialog.getByRole('button', { name: 'Save template', exact: true })).toBeDisabled();
  await dialog.getByRole('checkbox', { name: 'Save supported content only' }).check();
  await dialog.getByLabel('Template name', { exact: true }).fill(name);
  await dialog.getByRole('button', { name: 'Save template', exact: true }).click();
  await expect(dialog.getByText('Template saved', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Open My templates', exact: true }).click();
  const gallery = page.getByRole('dialog', { name: 'Templates', exact: true });
  await gallery.getByRole('button', { name: `Preview ${name}`, exact: true }).click();
  const detail = page.getByRole('dialog', { name: `${name} template`, exact: true });
  const thumbnail = detail.getByRole('img', { name: /^Template preview:/ });
  await expect(thumbnail).toBeVisible();
  const thumbnailAlt = await thumbnail.getAttribute('alt');
  await detail.getByRole('button', { name: 'Close templates', exact: true }).click();
  const member = await (await page.request.get('/api/session')).json();
  const headers = { 'X-Dali-Account': member.accountId };
  const listing = await (await page.request.get('/api/templates', { headers })).json();
  const saved = (listing as { id: string; name: string; revision: number }[]).find(item => item.name === name)!;
  expect(saved).toBeTruthy();
  const response = await page.request.get('/api/templates/' + saved.id, { headers });
  expect(response.status()).toBe(200);
  const content = await response.json();
  for (const canary of excluded) {
    expect(JSON.stringify(content), 'saved content excludes real collaboration and scoped draft state').not.toContain(canary);
    expect(thumbnailAlt).not.toContain(canary);
  }
  expect(content.envelope.objects.filter((item: { kind: string }) => item.kind === 'connector')).toHaveLength(1);
  for (const object of content.envelope.objects as TemplateEnvelope['objects']) {
    const source = sourceNative[object.id]!;
    expect(source.kind, 'capture preserves the actual native kind').toBe(object.kind);
    for (const [key, value] of Object.entries(object.props)) expect(value, `${object.kind}.${key} preserves the captured source`).toEqual(source.props[key]);
  }
  expect([...new Set((content.envelope.objects as TemplateEnvelope['objects']).map(object => object.kind))].sort()).toEqual(['shape','text','brush','group','mindmap','connector','affine:frame','affine:note','affine:paragraph','affine:image','djai:image-visual-edit'].sort());
  return { templateId: saved.id, revision: saved.revision, content };
}

async function lifetimeNativeValues(page: Page) {
  return page.locator('editor-host').evaluate(element => {
    const host = element as EditorHost;
    const plain = (value: unknown): unknown => {
      if (!value || typeof value !== 'object') return value;
      if ('toDelta' in value && typeof value.toDelta === 'function') return value.toDelta();
      if (Array.isArray(value)) return value.map(plain);
      if ('entries' in value && typeof value.entries === 'function') return Object.fromEntries([...value.entries()].map(([key, item]: [string, unknown]) => [key, plain(item)]));
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, plain(item)]));
    };
    const result: Record<string, { kind: string; props: Record<string, unknown> }> = {};
    for (const block of host.store.doc.yBlocks.values()) {
      const kind = String(block.get('sys:flavour'));
      if (kind === 'affine:surface') {
        const elements = (block.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>;
        for (const [id, object] of elements) result[id] = { kind: String(object.get('type')), props: plain(object) as Record<string, unknown> };
      } else result[String(block.get('sys:id'))] = { kind, props: Object.fromEntries([...block.entries()].filter(([key]) => key.startsWith('prop:')).map(([key, value]) => [key.slice(5), plain(value)])) };
    }
    return result;
  });
}

export async function insertLifetimeTemplate(page: Page, saved: { content: { name: string; envelope: { objects: TemplateEnvelope['objects'] } } }) {
  const receipt = page.waitForResponse(response => response.url().endsWith('/api/templates/insertions') && response.request().method() === 'POST');
  await insertPersonalTemplate(page, saved.content.name);
  const response = await receipt; expect(response.status(), await response.text()).toBe(201);
  const { ids } = await response.json() as { ids: string[] };
  await waitForLifetimeInsertion(page);
  const native = await lifetimeNativeValues(page), objects = saved.content.envelope.objects;
  expect(ids).toHaveLength(objects.length);
  const remap = new Map(objects.map((object, index) => [object.id, ids[index]!]));
  let offset: number[] | undefined;
  for (const [index, object] of objects.entries()) {
    const actual = native[ids[index]!]!; expect(actual.kind).toBe(object.kind);
    for (const [key, raw] of Object.entries(object.props)) {
      let expected = raw;
      if (key === 'xywh') {
        const source = JSON.parse(String(raw)) as number[], target = JSON.parse(String(actual.props[key])) as number[];
        offset ??= [target[0]! - source[0]!, target[1]! - source[1]!];
        expect(target.slice(2), `${object.kind} exact dimensions`).toEqual(source.slice(2));
        expect(target[0]! - source[0]!, `${object.kind} x translation`).toBeCloseTo(offset[0]!, 8);
        expect(target[1]! - source[1]!, `${object.kind} y translation`).toBeCloseTo(offset[1]!, 8);
        continue;
      }
      if (key === 'children') expected = Object.fromEntries(Object.entries(raw as Record<string, unknown>).map(([id, detail]) => [remap.get(id), detail && typeof detail === 'object' && 'parent' in detail ? { ...detail, parent: remap.get(String(detail.parent)) } : detail]));
      if (key === 'childElementIds') expected = Object.fromEntries(Object.keys(raw as object).map(id => [remap.get(id), true]));
      if (['source','target'].includes(key) && object.kind === 'connector') expected = { ...raw as object, id: remap.get((raw as { id: string }).id) };
      if (key === 'imageId') expected = remap.get(String(raw));
      if (key === 'baseX') expected = Number(raw) + offset![0]!;
      if (key === 'baseY') expected = Number(raw) + offset![1]!;
      expect(actual.props[key], `${object.kind}.${key} exact copied native value`).toEqual(expected);
    }
  }
}

async function seedLifetimeCollaboration(page: Page, entityId: string) {
  const member = await (await page.request.get('/api/session')).json();
  const boardId = new URL(page.url()).searchParams.get('board')!;
  const descriptor = await (await page.request.get('/api/boards/' + boardId, { headers: { 'X-Dali-Account': member.accountId } })).json();
  const headers = { Origin: new URL(page.url()).origin, 'X-Dali-Request': '1', 'X-Dali-Account': member.accountId, 'X-Dali-Recovery-Epoch': descriptor.recoveryEpoch };
  const base = '/api/boards/' + boardId, tabId = 'synthetic-lifetime-metadata';
  const connection = await page.request.post(base + '/live/connect', { headers, data: { tabId, activate: true } });
  expect(connection.status()).toBe(200); const { connectionId } = await connection.json();
  const source = await page.request.post(`${base}/docs/${descriptor.contentDocId}/pull`, { headers: { ...headers, 'Content-Type': 'application/octet-stream' }, data: Buffer.from([0]) });
  expect(source.status()).toBe(200);
  const doc = new Y.Doc(); let objectIds: string[] | null, votingCardId: string | undefined;
  try {
    Y.applyUpdate(doc, await source.body()); objectIds = nativeReservationTargets(doc, [entityId]);
    // The external-connector fixture has an unlabeled endpoint; voting requires an eligible labeled card.
    votingCardId = [...votingCards(doc).keys()][0];
  }
  finally { doc.destroy(); }
  expect(objectIds).toBeTruthy();
  expect(votingCardId, 'real source must offer a committed voting-eligible card').toBeTruthy();
  const lease = await page.request.post(base + '/live/reserve', { headers, data: { connectionId, objectIds } });
  expect(lease.status()).toBe(200); const { token } = await lease.json();
  const body = 'Excluded private discussion canary';
  try {
    const sent = await page.request.post(`${base}/comments/${entityId}/operations`, { headers, data: { operationId: randomUUID(), tabId, epoch: descriptor.recoveryEpoch,
      docId: descriptor.contentDocId, action: 'send', body, expectedVersion: null, connectionId, reservationToken: token } });
    expect(sent.status(), await sent.text()).toBe(200); expect((await sent.json()).acknowledged).toBe(true);
  } finally {
    expect((await page.request.post(base + '/live/release', { headers, data: { connectionId, token } })).status()).toBe(200);
    expect((await page.request.post(base + '/live/disconnect', { headers, data: { connectionId } })).status()).toBe(200);
  }
  const timer = await page.request.post(base + '/timer/actions', { headers, data: { operationId: randomUUID(), tabId, epoch: descriptor.recoveryEpoch, expectedRevision: 0, action: 'start', durationMs: 300000 } });
  expect(timer.status()).toBe(200); const timerId = (await timer.json()).timer.id as string;
  const voting = await page.request.post(base + '/voting/actions', { headers, data: { operationId: randomUUID(), tabId, epoch: descriptor.recoveryEpoch, expectedRevision: 0, action: 'start',
    boardId, docId: descriptor.contentDocId, cardIds: [votingCardId], participants: [{ accountId: member.accountId, allowance: 3 }] } });
  expect(voting.status(), await voting.text()).toBe(200);
  const votingId = (await voting.json()).sessionId as string;
  const draftText = 'Excluded private local draft canary';
  await page.evaluate(async ({ accountId, boardId, docId, entityId, tabId, text }) => {
    // A scoped fixture row in the current production draft schema, outside the canvas document.
    const scopeKey = JSON.stringify([accountId, boardId, docId, entityId]);
    const id = JSON.stringify([accountId, boardId, docId, entityId, tabId]);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('dali-comments', 1);
      request.onupgradeneeded = () => { for (const name of ['drafts','submissions']) if (!request.result.objectStoreNames.contains(name)) request.result.createObjectStore(name, { keyPath: 'id' }); };
      request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
    });
    try {
      await new Promise<void>((resolve, reject) => { const tx = db.transaction('drafts','readwrite'); tx.objectStore('drafts').put({ id, scopeKey, draft: { text, version: 1, tabId } }); tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); });
      const row = await new Promise<{ draft: { text: string } }>((resolve, reject) => { const request = db.transaction('drafts').objectStore('drafts').get(id); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
      if (row.draft.text !== text) throw new Error('Scoped synthetic draft did not persist');
    } finally { db.close(); }
  }, { accountId: member.accountId, boardId, docId: descriptor.contentDocId, entityId, tabId, text: draftText });
  return [body, draftText, member.accountId as string, timerId, votingId];
}

/** Publish through the same private API used by reviewed captures. */
export async function publishProofTemplate(page: Page, boardId: string, name = PROOF_TEMPLATE_NAME, envelope: TemplateEnvelope = proofSource()) {
  const request = page.context().request;
  const sessionResponse = await request.get('/api/session');
  expect(sessionResponse.status()).toBe(200);
  const session = await sessionResponse.json();
  const descriptorResponse = await request.get(`/api/boards/${boardId}`, { headers: { 'X-Dali-Account': session.accountId } });
  expect(descriptorResponse.status()).toBe(200);
  const descriptor = await descriptorResponse.json();
  const response = await request.post('/api/templates', {
    headers: { Origin: new URL(page.url()).origin, 'X-Dali-Request': '1', 'X-Dali-Account': session.accountId, 'X-Dali-Recovery-Epoch': descriptor.recoveryEpoch },
    data: { operationId: randomUUID(), kind: 'create', sourceBoardId: boardId, sourceRevision: descriptor.revision, epoch: descriptor.recoveryEpoch, name,
      envelope: { ...envelope, assets: envelope.assets.map(asset => ({ ...asset, bytes: Buffer.from(asset.bytes).toString('base64') })) } },
  });
  expect(response.status(), await response.text()).toBe(201);
  return await response.json() as { templateId: string; revision: number };
}

export async function previewPersonalTemplate(page: Page, name = PROOF_TEMPLATE_NAME) {
  await page.getByRole('button', { name: 'Templates', exact: true }).click();
  await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Templates', exact: true });
  await dialog.getByRole('tab', { name: 'My templates', exact: true }).click();
  await dialog.getByRole('button', { name: `Preview ${name}`, exact: true }).click();
  return page.getByRole('dialog', { name: `${name} template`, exact: true });
}

export async function insertPersonalTemplate(page: Page, name = PROOF_TEMPLATE_NAME) {
  const dialog = await previewPersonalTemplate(page, name);
  await dialog.getByRole('button', { name: 'Insert template', exact: true }).click();
}

export async function waitForLifetimeInsertion(page: Page) {
  await expect.poll(async () => {
    expect(await page.getByRole('alert').allTextContents(), 'native insertion feedback').toEqual([]);
    return JSON.stringify((await templateGraph(page)).blocks);
  }).toContain('Deep finding');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Select', exact: true })).toBeVisible();
  await assertLifetimeAcknowledged(page);
}

export async function saveSelectedTemplate(page: Page, name: string) {
  await page.getByRole('button', { name: 'Templates', exact: true }).click();
  await page.getByRole('button', { name: 'Save as template', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Save selection as template', exact: true });
  await dialog.getByLabel('Template name', { exact: true }).fill(name);
  await dialog.getByRole('button', { name: 'Save template', exact: true }).click();
  await expect(dialog.getByText('Template saved', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Open My templates', exact: true }).click();
  const gallery = page.getByRole('dialog', { name: 'Templates', exact: true });
  const savedPreview = gallery.getByRole('button', { name: `Preview ${name}`, exact: true });
  await expect(savedPreview).toBeFocused();
  await savedPreview.click();
  return page.getByRole('dialog', { name: `${name} template`, exact: true });
}

export async function setupTemplateRecovery(browser: Browser, baseURL: string) {
  const fixture = await setupFollowBoard(browser,baseURL,['owner','editor']);
  await fixture.pages.owner.locator('affine-edgeless-root').evaluate(element => {
    (element as HTMLElement & {gfx:GfxController}).gfx.selection.set({elements:[],editing:false});
  });
  return fixture;
}

/** Inspect persisted native content, including descendants hidden by collapse. */
export async function templateGraph(page: Page) {
  return page.locator('editor-host').evaluate(element => {
    const host = element as EditorHost;
    return {
      docId: host.store.spaceDoc.guid,
      blocks: host.store.spaceDoc.getMap('blocks').toJSON(),
      undo: host.store.history.undoManager.undoStack.length,
      redo: host.store.history.undoManager.redoStack.length,
    };
  });
}

export async function observeTemplateGraph(page: Page) {
  await page.locator('editor-host').evaluate(element => {
    const host = element as EditorHost & { templateEmissions?: unknown[]; templateEmissionDetails?: unknown[] };
    host.templateEmissions = [];
    host.templateEmissionDetails = [];
    host.store.spaceDoc.on('update', (bytes, origin, _document, transaction) => {
      host.templateEmissions!.push(structuredClone(host.store.spaceDoc.getMap('blocks').toJSON()));
      host.templateEmissionDetails!.push({ bytes: bytes.length, origin: String(origin), tracked: origin === host.store.spaceDoc.clientID, local: transaction.local, history: host.store.history.undoManager.undoStack.length,
        changes: bytes.length < 500 ? [...transaction.changed].map(([type, keys]) => ({ parentKey: type._item?.parentSub, keys: [...keys], value: 'toDelta' in type && typeof type.toDelta === 'function' ? type.toDelta() : type.toJSON() })) : [] });
    });
  });
}

export async function templateEmissionDetails(page: Page) {
  return page.locator('editor-host').evaluate(element => (element as EditorHost & { templateEmissionDetails: unknown[] }).templateEmissionDetails);
}

export async function templateFidelity(page: Page) {
  return page.locator('editor-host').evaluate(element => {
    const host = element as EditorHost;
    const blocks = [...host.store.doc.yBlocks.values()];
    const surface = blocks.find(block => block.get('sys:flavour') === 'affine:surface')!;
    const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>;
    const shapes = [...elements.values()].filter(value => value.get('type') === 'shape' && value.get('text')).map(value => ({ id: value.get('id'), delta: (value.get('text') as Y.Text).toDelta() }));
    const map = [...elements.values()].find(value => value.get('type') === 'mindmap')!;
    const connector = [...elements.values()].find(value => value.get('type') === 'connector')!;
    const frame = blocks.find(block => block.get('sys:flavour') === 'affine:frame')!;
    const image = blocks.find(block => block.get('sys:flavour') === 'affine:image')!;
    const edit = blocks.find(block => block.get('sys:flavour') === 'djai:image-visual-edit')!;
    return { shapes, children: (map.get('children') as Y.Map<unknown>).toJSON(),
      source: connector.get('source') as { id: string }, target: connector.get('target') as { id: string },
      title: (frame.get('prop:title') as Y.Text).toDelta(), original: edit.get('prop:sourceId') as string,
      processed: image.get('prop:sourceId') as string, brightness: edit.get('prop:brightness'),
      image: image.get('sys:id'), editImage: edit.get('prop:imageId') };
  });
}

export async function templateEmissions(page: Page) {
  return page.locator('editor-host').evaluate(async element => {
    // Observe two cycles of the existing 350 ms deferred layout scheduler.
    await new Promise<void>(resolve => setTimeout(resolve, 800));
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    return (element as EditorHost & { templateEmissions: unknown[] }).templateEmissions;
  });
}
