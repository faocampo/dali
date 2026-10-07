import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ render: vi.fn(), runtime: vi.fn(), draw: vi.fn() }));
vi.mock('@blocksuite/affine/widgets/linked-doc', () => ({ createAssetsArchive: vi.fn() }));
vi.mock('./runtime', () => ({ getCanvasRuntime: mocks.runtime }));
vi.mock('./account/mutation-guard', () => ({ accessScopeCurrent: () => true, canExportRecoveryScope: () => true }));
vi.mock('./presentation-export', () => ({ renderBoardPresentation: mocks.render }));
vi.mock('pdf-lib', () => ({ PDFDocument: { create: async () => {
  let pages = 0;
  return { embedPng: vi.fn(), addPage: () => { pages++; return { drawImage: mocks.draw }; }, save: async () => new Uint8Array([1]), getPageCount: () => pages };
} } }));
import { canvasPdf, exportBoardFile } from './export-board';

const access = () => ({ ok: true, json: async () => ({ summary: { id: 'board', accountId: 'account', title: 'Synthetic board' } }) });
const click = vi.fn();
let revision = 1;
let encode: ((blob: Blob) => void) | undefined;
function raster() {
  const captured = revision;
  return { canvas: { width: 200, height: 100, toBlob: (callback: (blob: Blob) => void) => { encode = callback; } }, assertCurrent: () => {
    if (revision !== captured) throw new Error('The board or selection changed. Refresh the preview and retry.');
  }, scale: 1, durationMs: 1, estimatedBytes: 80000 };
}
beforeEach(() => {
  vi.clearAllMocks(); revision = 1; encode = undefined;
  mocks.runtime.mockResolvedValue({ store: {}, scope: { boardId: 'board', accountId: 'account' } });
  mocks.render.mockImplementation(async () => raster());
  vi.stubGlobal('fetch', vi.fn(async () => access()));
  vi.stubGlobal('document', { body: { append: vi.fn() }, createElement: () => ({ style: {}, click, remove: vi.fn() }) });
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:synthetic');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
});

describe('PDF physical geometry', () => {
  function pdfEnvironment(dpr: number) {
    vi.stubGlobal('window', { devicePixelRatio: dpr, document: { createElement: () => ({
      width: 0, height: 0, getContext: () => ({ fillRect: vi.fn(), drawImage: vi.fn() }),
      toBlob: (callback: (blob: Blob) => void) => callback(new Blob(['synthetic'])),
    }) } });
  }
  it.each([1, 2])('keeps dimensions and page count at DPR %s for 1x and 4x rasters', async dpr => {
    pdfEnvironment(dpr);
    for (const scale of [1, 4] as const) {
      mocks.draw.mockClear();
      const small = await canvasPdf({ width: 200 * scale, height: 100 * scale } as HTMLCanvasElement, scale);
      expect(small.pages).toBe(1);
      expect(mocks.draw.mock.calls[0]?.[1]).toMatchObject({ width: 150, height: 75 });
      mocks.draw.mockClear();
      const large = await canvasPdf({ width: 2200 * scale, height: 1600 * scale } as HTMLCanvasElement, scale);
      expect(large.pages).toBe(9);
      expect(mocks.draw.mock.calls[0]?.[1]).toMatchObject({ width: 793.5, height: 546.75 });
    }
  });
  it('selects PDF raster scale independently of prior PNG options', async () => {
    pdfEnvironment(2);
    await exportBoardFile('pdf', { scope: 'board', scale: 4 });
    expect(mocks.render).toHaveBeenCalledWith({ scope: 'board', transparent: false, scale: 1, plan: undefined });
    expect(mocks.draw.mock.calls[0]?.[1]).toMatchObject({ width: 150, height: 75 });
    expect(click).toHaveBeenCalledTimes(1);
  });
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });
async function finishEncoding() {
  await vi.waitFor(() => expect(encode).toBeDefined());
  encode!(new Blob(['synthetic']));
}
describe('final export snapshot checks', () => {
  it('rejects document changes during encoding and permits a fresh retry', async () => {
    const result = exportBoardFile('png');
    const rejected = expect(result).rejects.toThrow('board or selection changed');
    await vi.waitFor(() => expect(encode).toBeDefined());
    revision++;
    await finishEncoding(); await rejected;
    expect(click).not.toHaveBeenCalled();
    encode = undefined;
    const retry = exportBoardFile('png'); await finishEncoding(); await retry;
    expect(click).toHaveBeenCalledTimes(1);
  });
  it('rejects selection changes while final authorization is pending', async () => {
    let release: (() => void) | undefined;
    vi.mocked(fetch).mockResolvedValueOnce(access() as Response).mockImplementationOnce(() => new Promise(resolve => { release = () => resolve(access() as Response); }));
    const result = exportBoardFile('png');
    const rejected = expect(result).rejects.toThrow('board or selection changed');
    await finishEncoding();
    await vi.waitFor(() => expect(release).toBeDefined());
    revision++; release!(); await rejected;
    expect(click).not.toHaveBeenCalled();
  });
});
