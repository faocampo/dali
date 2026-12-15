import type { Browser, Page } from '@playwright/test';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import type { FrameBlockModel } from '@blocksuite/affine/model';
import { randomUUID } from 'node:crypto';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';
import { expect } from './fixtures';
import { templateGraph } from './templates-fixtures';

export async function setupMockupBoard(browser: Browser, baseURL: string) {
  const service = await acceptanceService(baseURL), identities = await createIdentityContexts(browser, service.origin);
  const context = identities.contexts.owner, page = context.pages()[0]!, peer = identities.contexts.editor.pages()[0]!;
  const account = (await (await context.request.get('/api/session')).json()).accountId;
  const peerAccount = (await (await identities.contexts.editor.request.get('/api/session')).json()).accountId;
  const created = await context.request.post('/api/boards', {
    headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) },
    data: { operationId: randomUUID(), title: 'Synthetic screen roundtrip' },
  });
  expect(created.status()).toBe(201);
  const board = (await created.json()).summary.id as string;
  service.database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board);
  service.database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board, peerAccount, 'editor');
  for (const participant of [page, peer]) { await participant.goto(`/?board=${board}`); await expect(participant.locator('affine-edgeless-root')).toBeVisible(); }
  return { service, identities, context, page, peer, board };
}

export async function mockupFrames(page: Page) {
  const graph = await templateGraph(page);
  return Object.entries(graph.blocks).filter(([, block]) => block['sys:flavour'] === 'affine:frame').map(([id, block]) => ({
    id, marker: block['prop:daliMockupScreen'], title: block['prop:title'], children: Object.keys(block['prop:childElementIds'] ?? {}),
  }));
}

export async function selectMockupFrame(page: Page, id: string) {
  await page.locator(`affine-frame-title[data-id="${id}"]`).click();
  await expect.poll(() => page.locator('affine-edgeless-root').evaluate(element =>
    (element as HTMLElement & { gfx: GfxController }).gfx.selection.selectedIds)).toEqual([id]);
  await page.locator('editor-host').focus();
}

export async function mockupHeading(page: Page, frameId: string) {
  return page.locator('affine-edgeless-root').evaluate((element, frameId) => {
    const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
    const frame = gfx.getElementById(frameId) as FrameBlockModel;
    return frame.childElements.find(model => 'text' in model && String(model.text) === 'Project overview')!.id;
  }, frameId);
}

export async function mockupContent(page: Page, frameId: string) {
  const graph = await templateGraph(page);
  const frame = graph.blocks[frameId]!;
  const [x, y] = JSON.parse(frame['prop:xywh']) as number[];
  const surface = Object.values(graph.blocks).find(block => block['sys:flavour'] === 'affine:surface')!;
  const elements = surface['prop:elements'].value;
  return Object.keys(frame['prop:childElementIds']).map(id => {
    const { index: _index, id: _id, ...props } = elements[id];
    const [cx, cy, width, height] = JSON.parse(props.xywh) as number[];
    // Rough renderer seeds do not affect the General shapes used by this
    // composition. Templates legitimately regenerate this unused metadata.
    if (props.shapeStyle === 'General') delete props.seed;
    // The native clipboard makes implicit model defaults explicit and can
    // translate through fractional viewport coordinates. Compare effective
    // content at sub-pixel precision, independently of storage normalization.
    return { ...props, fontFamily: props.fontFamily ?? 'blocksuite:surface:Inter', fontStyle: props.fontStyle ?? 'normal', lockedBySelf: props.lockedBySelf ?? false,
      xywh: [cx! - x!, cy! - y!, width!, height!].map(value => Math.round(value * 1e6) / 1e6) };
  }).sort((a, b) => a.xywh[1]! - b.xywh[1]! || a.xywh[0]! - b.xywh[0]!);
}

/** Coordinates and graph observation only; mutations use the visible canvas UI. */
export async function mockupPoint(page: Page, id: string, offset = { x: 0.5, y: 0.5 }) {
  return page.locator('affine-edgeless-root').evaluate((element, { id, offset }) => {
    const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
    const model = gfx.getElementById(id)!;
    if (!('elementBound' in model)) throw new Error('Canvas object unavailable');
    const [x, y] = gfx.viewport.toViewCoord(model.x + model.w * offset.x, model.y + model.h * offset.y);
    const rect = element.getBoundingClientRect();
    return { x: rect.x + x, y: rect.y + y };
  }, { id, offset });
}

/** Preserve native hover initialization and ordered pointer events for editing. */
export async function doubleClickMockup(page: Page, id: string) {
  // Restoring a saved viewport can move the shape after its model first appears.
  // Reacquire its center during hover readiness, before the single edit gesture.
  let point!: { x: number; y: number };
  await expect.poll(async () => {
    point = await mockupPoint(page, id);
    await page.mouse.move(point.x, point.y);
    return page.locator('affine-edgeless-root').evaluate((element, point) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const coords = gfx.viewport.toModelCoordFromClientCoord([point.x, point.y]);
      const pointer = gfx.tool.lastMouseViewPos$.peek();
      const rect = element.getBoundingClientRect();
      return { target: gfx.getElementByPoint(...coords)?.id,
        pointerReady: Math.abs(pointer.x - (point.x - rect.left)) < 1 && Math.abs(pointer.y - (point.y - rect.top)) < 1 };
    }, point);
  }).toEqual({ target: id, pointerReady: true });
  // Playwright's zero-delay path sends move/down/up concurrently. A positive
  // event cadence awaits each native event; it does not retry the gesture.
  await page.mouse.dblclick(point.x, point.y, { delay: 50 });
}

/** Read actual compositor pixels in unused screen padding, including overlapping layers. */
export async function mockupBackgroundPixels(page: Page) {
  const bounds = await page.locator('affine-frame').first().boundingBox();
  if (!bounds) throw new Error('Native screen is not rendered');
  const bytes = await page.screenshot({ clip: { x: bounds.x + bounds.width - 28, y: bounds.y + bounds.height - 28, width: 12, height: 12 } });
  return page.evaluate(async base64 => {
    const image = new Image(); image.src = 'data:image/png;base64,' + base64; await image.decode();
    const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
    const context = canvas.getContext('2d')!; context.drawImage(image, 0, 0);
    const rgba = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let white = 0;
    for (let index = 0; index < rgba.length; index += 4) if (rgba[index]! >= 250 && rgba[index + 1]! >= 250 && rgba[index + 2]! >= 250) white++;
    return white / (rgba.length / 4);
  }, bytes.toString('base64'));
}
