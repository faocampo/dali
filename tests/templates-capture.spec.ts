import { randomUUID } from 'node:crypto';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import type { EditorHost } from '@blocksuite/affine/std';
import type { Text } from '@blocksuite/affine/store';
import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';
import { templateGraph, publishProofTemplate, previewPersonalTemplate, insertPersonalTemplate, saveSelectedTemplate } from './templates-fixtures';

test('@10-02 captures a real native selection with hidden map descendants, notes, freehand and formatting', async ({ browser, baseURL }) => {
  const service = await acceptanceService(baseURL!);
  const identities = await createIdentityContexts(browser, service.origin);
  let failure: unknown;
  try {
    const context = identities.contexts.owner;
    const account = (await (await context.request.get('/api/session')).json()).accountId;
    const response = await context.request.post('/api/boards', { headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) }, data: { operationId: randomUUID(), title: 'Synthetic capture exercise' } });
    expect(response.status()).toBe(201);
    const board = (await response.json()).summary.id as string;
    const page = context.pages()[0]!;
    page.on('response', async response => {
      if (!response.ok() && new URL(response.url()).pathname.startsWith('/api/templates')) {
        console.log('Synthetic capture rejection', JSON.stringify({ path: new URL(response.url()).pathname, status: response.status(),
          response: await response.text().catch(() => 'Response unavailable') }));
      }
    });
    await page.goto(`/?board=${board}`);
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
    const primitives = await page.locator('affine-edgeless-root').evaluate(element => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const host = document.querySelector('editor-host') as EditorHost;
      const title = (host.store.root!.props as { title: Text }).title;
      const TextClass = title.constructor as new (value: { insert: string; attributes?: Record<string, unknown> }[]) => Text;
      const note = host.store.addBlock('affine:note', { xywh: '[700,500,240,120]', displayMode: 'edgeless', background: '#ffff00' }, host.store.root!.id);
      host.store.addBlock('affine:paragraph', { text: new TextClass([{ insert: 'Nested note', attributes: { bold: true, italic: true } }]) }, note);
      const brush = gfx.surface!.addElement({ type: 'brush', xywh: '[1000,500,40,40]', points: [[0, 0, 0.5], [40, 40, 1]], color: '#123456', lineWidth: 5 });
      const text = gfx.surface!.addElement({ type: 'text', xywh: '[1100,500,180,60]', text: new TextClass([{ insert: 'Formatted text', attributes: { italic: true } }]).yText, fontSize: 24 });
      return [note, brush, text];
    });
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Your boards', exact: true })).toBeVisible();
    service.database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board);
    await page.goto(`/?board=${board}`);
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
    await publishProofTemplate(page, board);
    const proofDetail = await previewPersonalTemplate(page);
    await expect(proofDetail.getByRole('img', { name: /^Template preview:/ })).toBeVisible();
    await proofDetail.getByRole('button', { name: 'Insert template', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: /Template (inserted|placed)/ })).toBeVisible();
    const selected = await page.locator('affine-edgeless-root').evaluate((element, primitives) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const containers = gfx.gfxElements.filter(model => 'type' in model && ['group', 'mindmap'].includes(String(model.type))).map(model => model.id);
      const ids = [...containers, ...primitives];
      if (ids.some(id => !id || !gfx.getElementById(id))) throw new Error('Synthetic capture source was not admitted.');
      gfx.selection.set({ elements: ids, editing: false });
      return ids;
    }, primitives);
    const before = await templateGraph(page);
    const captureDetail = await saveSelectedTemplate(page, 'Synthetic selected native content');
    await expect(captureDetail.getByRole('img', { name: /Template preview:.*note/ })).toBeVisible();
    await captureDetail.getByRole('button', { name: 'Insert template', exact: true }).click();
    await expect.poll(async () => {
      expect(await page.getByRole('alert').allTextContents()).toEqual([]);
      return Object.keys((await templateGraph(page)).blocks).length;
    }).toBeGreaterThan(Object.keys(before.blocks).length);
    await expect(captureDetail).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    const result = await page.locator('editor-host').evaluate(element => {
      const host = element as EditorHost;
      const transformer = host.store.getTransformer();
      try { return transformer.docToSnapshot(host.store); } finally { transformer[Symbol.dispose](); }
    });
    const encoded = JSON.stringify(result);
    for (const text of ['Hidden finding', 'Nested note', 'Formatted text']) expect(encoded.split(text).length - 1, `${text} survives actual capture and materialization`).toBe(2);
    expect(encoded).toContain('"italic":true');
    expect(encoded.split('"type":"brush"').length - 1).toBe(2);
    const brushPoints: unknown[] = [];
    const collectBrushPoints = (value: unknown): void => {
      if (!value || typeof value !== 'object') return;
      const record = value as Record<string, unknown>;
      if (record.type === 'brush') brushPoints.push(record.points);
      for (const child of Object.values(record)) collectBrushPoints(child);
    };
    collectBrushPoints(result);
    expect(brushPoints, 'original and copied serialized strokes preserve relative coordinates and pressure').toEqual([
      [[2.5, 2.5, 0.5], [42.5, 42.5, 1]],
      [[2.5, 2.5, 0.5], [42.5, 42.5, 1]],
    ]);
    expect(encoded.split('"type":"mindmap"').length - 1).toBe(2);
    expect(encoded.split('"collapsed":true').length - 1).toBeGreaterThanOrEqual(2);
    expect(encoded.split('"flavour":"affine:image"').length - 1, 'unselected image is outside capture').toBe(1);
    expect(encoded.split('"flavour":"affine:frame"').length - 1, 'unselected frame is outside capture').toBe(1);
    const afterIds = await page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & { gfx: GfxController }).gfx.selection.selectedElements.map(model => model.id));
    expect(afterIds.length).toBeGreaterThan(0);
    expect(afterIds.every(id => !selected.includes(id))).toBe(true);
  } catch (error) { failure = error; throw error; }
  finally {
    try { await identities.close(); }
    catch (error) { if (!failure) throw error; console.error('Capture cleanup also failed', error); }
    finally { await service.close(); }
  }
});

test('@10-02 captures a native frame and cropped image companions with independent bytes after source deletion and reload', async ({ browser, baseURL }) => {
  const service = await acceptanceService(baseURL!);
  const identities = await createIdentityContexts(browser, service.origin);
  let failure: unknown;
  try {
    const context = identities.contexts.owner;
    const account = (await (await context.request.get('/api/session')).json()).accountId;
    const response = await context.request.post('/api/boards', { headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) }, data: { operationId: randomUUID(), title: 'Synthetic image capture' } });
    expect(response.status()).toBe(201);
    const board = (await response.json()).summary.id as string;
    service.database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board);
    const page = context.pages()[0]!;
    page.on('response', async response => {
      if (!response.ok() && new URL(response.url()).pathname.startsWith('/api/templates')) {
        console.log('Synthetic capture rejection', JSON.stringify({ path: new URL(response.url()).pathname, status: response.status(),
          response: await response.text().catch(() => 'Response unavailable') }));
      }
    });
    await page.goto(`/?board=${board}`);
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
    await publishProofTemplate(page, board);
    await insertPersonalTemplate(page);
    await expect(page.getByRole('dialog', { name: 'Synthetic native composition template', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await expect(page.locator('affine-edgeless-image')).toHaveCount(1);
    await page.locator('affine-edgeless-root').evaluate(element => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const image = gfx.doc.getBlocksByFlavour('affine:image')[0]!.model;
      gfx.selection.set({ elements: [image.id], editing: false });
    });
    await expect(page.locator('.selection-inspector').getByRole('button', { name: 'Crop', exact: true })).toBeVisible();
    await page.locator('.selection-inspector').getByRole('button', { name: 'Crop', exact: true }).click();
    await page.getByRole('button', { name: 'Crop left', exact: true }).press('Shift+ArrowRight');
    await page.getByRole('button', { name: 'Apply crop', exact: true }).click();
    await expect(page.getByTestId('image-crop-controls')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    const read = () => page.locator('editor-host').evaluate(async element => {
      const host = element as EditorHost;
      const images = host.store.getBlocksByFlavour('affine:image').map(({ model }) => ({ id: model.id, props: JSON.parse(JSON.stringify(model.props)) as Record<string, unknown> }));
      const edits = host.store.getBlocksByFlavour('djai:image-visual-edit').map(({ model }) => ({ id: model.id, props: JSON.parse(JSON.stringify(model.props)) as Record<string, unknown> }));
      const keys = [...new Set([...images, ...edits].map(item => String(item.props.sourceId)))];
      const assets: Record<string, number[]> = {};
      for (const key of keys) { const blob = await host.store.blobSync.get(key); if (!blob) throw new Error('Required pixels missing'); assets[key] = [...new Uint8Array(await blob.arrayBuffer())]; }
      return { images, edits, assets, frames: host.store.getBlocksByFlavour('affine:frame').length };
    });
    const source = await read();
    expect(source.edits[0]!.props.cropLeft).toBeGreaterThan(0);
    await page.locator('affine-edgeless-root').evaluate(element => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      gfx.selection.set({ elements: [gfx.doc.getBlocksByFlavour('affine:frame')[0]!.model.id], editing: false });
    });
    const captureDetail = await saveSelectedTemplate(page, 'Synthetic cropped frame');
    const thumbnail = captureDetail.getByRole('img', { name: /^Template preview:/ });
    await expect(thumbnail).toBeVisible();
    expect(await thumbnail.evaluate(async element => {
      const image = element as HTMLImageElement; await image.decode();
      const canvas = document.createElement('canvas'); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
      const ctx = canvas.getContext('2d')!; ctx.drawImage(image, 0, 0);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      return { nonempty: pixels.some((value, index) => index % 4 === 3 && value > 0), transparent: pixels.some((value, index) => index % 4 === 3 && value === 0) };
    })).toEqual({ nonempty: true, transparent: true });
    await captureDetail.getByRole('button', { name: 'Insert template', exact: true }).click();
    await expect(captureDetail).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await expect.poll(async () => { expect(await page.getByRole('alert').allTextContents()).toEqual([]); return (await read()).images.length; }).toBe(2);
    const copied = await read();
    expect(copied.frames).toBe(2);
    const image = copied.images.find(image => image.id !== source.images[0]!.id)!;
    const edit = copied.edits.find(edit => edit.props.imageId === image.id)!;
    for (const field of ['sourceId', 'processedSourceId', 'brightness', 'contrast', 'cropLeft', 'cropRight', 'cropTop', 'cropBottom', 'baseWidth', 'baseHeight', 'basePixelWidth', 'basePixelHeight', 'baseSize']) expect(edit.props[field], field).toEqual(source.edits[0]!.props[field]);
    expect(copied.assets).toEqual(source.assets);
    const sourceBounds = JSON.parse(String(source.images[0]!.props.xywh)) as number[];
    const copyBounds = JSON.parse(String(image.props.xywh)) as number[];
    expect(Number(edit.props.baseX) - Number(source.edits[0]!.props.baseX)).toBeCloseTo(copyBounds[0]! - sourceBounds[0]!, 6);
    expect(Number(edit.props.baseY) - Number(source.edits[0]!.props.baseY)).toBeCloseTo(copyBounds[1]! - sourceBounds[1]!, 6);
    await page.locator('affine-edgeless-root').evaluate((element, id) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      gfx.selection.set({ elements: [id], editing: false });
      (document.querySelector('editor-host') as HTMLElement).focus();
    }, source.images[0]!.id);
    await page.keyboard.press('Backspace');
    await expect.poll(async () => (await read()).images.map(image => image.id)).toEqual([image.id]);
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await page.reload();
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
    const reopened = await read();
    expect(reopened.images).toEqual([image]);
    expect(reopened.edits.find(item => item.props.imageId === image.id)).toEqual(edit);
    expect(reopened.assets).toEqual(source.assets);
    await page.locator('affine-edgeless-root').evaluate((element, id) => (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: [id], editing: false }), image.id);
    await page.getByRole('button', { name: 'Reset edits', exact: true }).click();
    await expect.poll(async () => (await read()).images[0]!.props.sourceId).toBe(source.edits[0]!.props.sourceId);
    await page.getByRole('button', { name: 'Restore original size', exact: true }).click();
    await expect.poll(async () => JSON.parse(String((await read()).images[0]!.props.xywh))[2]).toBe(32);
  } catch (error) { failure = error; throw error; }
  finally {
    try { await identities.close(); }
    catch (error) { if (!failure) throw error; console.error('Capture cleanup also failed', error); }
    finally { await service.close(); }
  }
});
