import { test, expect } from './fixtures';
import { fileAction } from './app-menu';
import type { Page, Download } from '@playwright/test';
import { PDFDocument, PDFArray, PDFRawStream, decodePDFRawStream } from 'pdf-lib';

async function seed(page: Page) {
  await page.goto('/');
  await page.locator('affine-edgeless-root').evaluate((el: any) => {
    const gfx = el.gfx;
    gfx.surface.addElement({ type: 'shape', xywh: '[0,0,200,100]', shapeType: 'rect', shapeStyle: 'General', filled: true, fillColor: '#ff0000', strokeWidth: 0 });
  });
  await page.getByRole('button', { name: 'Saved, Open save details', exact: true }).waitFor();
}
async function openPng(page: Page) {
  await fileAction(page, 'Export board');
  await page.getByRole('radio', { name: 'PNG image' }).check();
  await expect(page.getByTestId('export-dimensions')).toHaveText('200 × 100 pixels');
}
async function bytes(download: Download) {
  expect(await download.failure()).toBeNull();
  const chunks: Buffer[] = [];
  for await (const chunk of (await download.createReadStream())!) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
}
async function download(page: Page) {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download', exact: true }).click();
  return bytes(await pending);
}
async function assertRedPng(page: Page, png: Buffer, width: number) {
  expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([width, 100]);
  expect(await page.evaluate(async base64 => {
    const image = new Image(); image.src = `data:image/png;base64,${base64}`; await image.decode();
    const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
    const ctx = canvas.getContext('2d')!; ctx.drawImage(image, 0, 0);
    return [...ctx.getImageData(image.width - 20, 50, 1, 1).data];
  }, png.toString('base64'))).toEqual([255, 0, 0, 255]);
}

for (const barrier of ['encoding', 'authorization'] as const) {
  test(`export refresh rejects document change during ${barrier} and retries refreshed pixels`, async ({ page }) => {
    await seed(page); await openPng(page);
    let entered = false;
    let release = () => {};
    const gate = new Promise<void>(resolve => { release = resolve; });
    if (barrier === 'authorization') {
      let requests = 0;
      await page.route(/\/api\/boards\/[^/?]+$/, async route => {
        if (route.request().method() !== 'GET' || ++requests !== 2) return route.continue();
        const response = await route.fetch(); entered = true; await gate; await route.fulfill({ response });
      });
    } else {
      await page.evaluate(() => {
        const w = window as any; const original = HTMLCanvasElement.prototype.toBlob;
        w.exportEncodingEntered = false;
        HTMLCanvasElement.prototype.toBlob = function(callback, ...args) {
          original.call(this, blob => {
            HTMLCanvasElement.prototype.toBlob = original;
            w.exportEncodingEntered = true; w.releaseExportEncoding = () => callback(blob);
          }, ...args);
        };
      });
    }
    const downloads: Download[] = []; page.on('download', value => downloads.push(value));
    await page.getByRole('button', { name: 'Download', exact: true }).click();
    if (barrier === 'authorization') await expect.poll(() => entered).toBe(true);
    else await expect.poll(() => page.evaluate(() => (window as any).exportEncodingEntered)).toBe(true);
    await page.locator('affine-edgeless-root').evaluate((el: any) => {
      const shape = el.gfx.surface.getElementsByType('shape')[0];
      el.gfx.surface.updateElement(shape.id, { xywh: '[0,0,300,100]' });
    });
    if (barrier === 'authorization') release();
    else await page.evaluate(() => (window as any).releaseExportEncoding());
    await expect(page.getByRole('alert')).toContainText('board or selection changed');
    await expect(page.getByTestId('export-dimensions')).toHaveText('300 × 100 pixels');
    await expect(page.getByRole('button', { name: 'Download', exact: true })).toBeEnabled();
    expect(downloads).toHaveLength(0);
    await assertRedPng(page, await download(page), 300);
    expect(downloads).toHaveLength(1);
  });
}

for (const dismissal of ['close', 'unmount'] as const) {
  test(`export refresh ${dismissal} cancels pending authorization without late download`, async ({ page }) => {
    await seed(page); await openPng(page);
    let entered = false; let released = false; let release = () => {};
    const gate = new Promise<void>(resolve => { release = resolve; });
    let requests = 0;
    await page.route(/\/api\/boards\/[^/?]+$/, async route => {
      if (route.request().method() !== 'GET' || ++requests !== 1) return route.continue();
      const response = await route.fetch(); entered = true; await gate;
      await route.fulfill({ response }); released = true;
    });
    const downloads: Download[] = []; page.on('download', value => downloads.push(value));
    await page.getByRole('button', { name: 'Download', exact: true }).click();
    await expect.poll(() => entered).toBe(true);
    if (dismissal === 'close') await page.getByRole('button', { name: 'Close', exact: true }).click();
    else await page.locator('.djai-brand').evaluate((el: HTMLElement) => el.click());
    await expect(page.getByRole('dialog')).toHaveCount(0);
    release(); await expect.poll(() => released).toBe(true);
    // Allow the released response and its downstream microtasks to settle.
    await page.waitForTimeout(300);
    expect(downloads).toHaveLength(0);
    if (dismissal === 'unmount') await page.goto('/');
    await openPng(page); await assertRedPng(page, await download(page), 200);
    expect(downloads).toHaveLength(1);
  });
}

for (const dpr of [1, 2]) {
  test.describe(`export refresh PDF DPR ${dpr}`, () => {
    test.use({ deviceScaleFactor: dpr });
    test('serializes stable A4 geometry after PNG 4x format switch', async ({ page }) => {
      await seed(page); await openPng(page);
      await page.getByRole('radio', { name: '4×', exact: true }).check();
      await page.locator('input[name="export-format"][value="pdf"]').check();
      const pdfBytes = await download(page);
      expect(pdfBytes.subarray(0, 5).toString()).toBe('%PDF-');
      const pdf = await PDFDocument.load(pdfBytes); expect(pdf.getPageCount()).toBe(1);
      const sheet = pdf.getPage(0); expect(sheet.getSize()).toEqual({ width: 841.89, height: 595.28 });
      const contents = sheet.node.Contents() as PDFArray;
      const operators = Array.from({ length: contents.size() }, (_, index) => {
        const stream = pdf.context.lookup(contents.get(index)) as PDFRawStream;
        return Buffer.from(decodePDFRawStream(stream).decode()).toString();
      }).join('\n');
      expect(operators).toContain('150 0 0 75 0 0 cm');
      expect(operators).toMatch(/\/Image[^\s]+ Do/);
    });
  });
}
