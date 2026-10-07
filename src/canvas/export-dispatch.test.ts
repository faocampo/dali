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

describe('authorization lifetime', () => {
  it.each([[1, 'headers'], [1, 'body'], [2, 'headers'], [2, 'body']] as const)('bounds authorization %s pending %s and allows retry', async (requestNumber, stage) => {
    vi.useFakeTimers();
    let release: (() => void) | undefined;
    if (requestNumber === 2) vi.mocked(fetch).mockResolvedValueOnce(access() as Response);
    if (stage === 'headers') vi.mocked(fetch).mockImplementationOnce(() => new Promise(resolve => { release = () => resolve(access() as Response); }));
    else vi.mocked(fetch).mockResolvedValueOnce({ ok: true, json: () => new Promise(resolve => { release = () => resolve({ summary: { id: 'board', accountId: 'account', title: 'Synthetic board' } }); }) } as Response);
    const result = exportBoardFile('png');
    const rejected = expect(result).rejects.toThrow('confirmation took too long');
    if (requestNumber === 2) {
      await vi.advanceTimersByTimeAsync(0);
      encode!(new Blob(['synthetic']));
    }
    await vi.advanceTimersByTimeAsync(10_001); await rejected;
    expect(click).not.toHaveBeenCalled();
    expect((vi.mocked(fetch).mock.calls[requestNumber - 1]?.[1]?.signal as AbortSignal).aborted).toBe(true);
    release!(); await vi.advanceTimersByTimeAsync(0);
    expect(mocks.render).toHaveBeenCalledTimes(requestNumber - 1);
    vi.useRealTimers();
    encode = undefined;
    const retry = exportBoardFile('png'); await finishEncoding(); await retry;
    expect(click).toHaveBeenCalledTimes(1);
  });
  it.each([1, 2])('aborts pending authorization %s without late downloads', async requestNumber => {
    let release: (() => void) | undefined;
    const controller = new AbortController();
    if (requestNumber === 2) vi.mocked(fetch).mockResolvedValueOnce(access() as Response);
    vi.mocked(fetch).mockImplementationOnce(() => new Promise(resolve => { release = () => resolve(access() as Response); }));
    const result = exportBoardFile('png', { scope: 'board', signal: controller.signal });
    const rejected = expect(result).rejects.toMatchObject({ name: 'AbortError' });
    if (requestNumber === 2) await finishEncoding();
    await vi.waitFor(() => expect(release).toBeDefined());
    controller.abort(); await rejected;
    release!(); await Promise.resolve(); await Promise.resolve();
    expect(click).not.toHaveBeenCalled();
  });
  it('checks cancellation after encoding even if authorization already completed', async () => {
    const controller = new AbortController();
    const result = exportBoardFile('png', { scope: 'board', signal: controller.signal });
    const rejected = expect(result).rejects.toMatchObject({ name: 'AbortError' });
    await vi.waitFor(() => expect(encode).toBeDefined());
    controller.abort(); await finishEncoding(); await rejected;
    expect(click).not.toHaveBeenCalled();
  });
});
