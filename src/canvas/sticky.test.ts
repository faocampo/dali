import { afterEach, expect, it, vi } from 'vitest';
import type { EditorHost } from '@blocksuite/affine/std';

const state = vi.hoisted(() => ({ covered: true, insert: vi.fn(), caret: vi.fn(), selection: { from: { blockId: 'paragraph' }, to: undefined as { blockId: string } | undefined } }));
vi.mock('./insertion-placement', () => ({}));
vi.mock('@blocksuite/affine/model', () => ({ DefaultTheme: {} }));
vi.mock('@blocksuite/affine/std/gfx', () => ({ GfxControllerIdentifier: {} }));
vi.mock('@blocksuite/affine/std', () => ({ TextSelection: {} }));
vi.mock('@blocksuite/affine-rich-text', () => ({ getInlineEditorByModel: () => ({ getInlineRange: () => ({ index: 4, length: 2 }), insertLineBreak: state.insert, setInlineRange: state.caret }) }));
vi.mock('./account/reservations', () => ({ canvasReservationCovers: (_host: unknown, ids: string[]) => state.covered && ids.join() === 'note,paragraph' }));
import { installStickyNoteLineBreak } from './sticky';

afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); state.covered = true; state.selection.to = undefined; });

for (const scenario of ['admitted', 'denied', 'readonly', 'disconnected', 'composing', 'cross-block', 'outside', 'toolbar'] as const) it(`sticky Enter respects ${scenario} text boundary`, () => {
  let handler: (event: KeyboardEvent) => void = () => {};
  const remove = vi.fn();
  vi.stubGlobal('document', { addEventListener: (_name: string, listener: typeof handler) => { handler = listener; }, removeEventListener: remove });
  class Editable { isContentEditable = true; }
  vi.stubGlobal('HTMLElement', Editable);
  const host = { isConnected: scenario !== 'disconnected', store: { readonly: scenario === 'readonly', getBlock: () => ({ model: { id: 'paragraph', flavour: 'affine:paragraph' } }), getParent: () => ({ id: 'note', flavour: 'affine:note' }) }, std: { selection: { find: () => state.selection } } } as unknown as EditorHost;
  state.covered = scenario !== 'denied';
  if (scenario === 'cross-block') state.selection.to = { blockId: 'other-paragraph' };
  const dispose = installStickyNoteLineBreak(host);
  const event = { key: 'Enter', isComposing: scenario === 'composing', composedPath: () => scenario === 'outside' ? [] : scenario === 'toolbar' ? [host] : [new Editable(), host], preventDefault: vi.fn(), stopImmediatePropagation: vi.fn() } as unknown as KeyboardEvent;
  handler(event);
  if (scenario === 'admitted') {
    expect(state.insert).toHaveBeenCalledExactlyOnceWith({ index: 4, length: 2 });
    expect(state.caret).toHaveBeenCalledExactlyOnceWith({ index: 5, length: 0 });
  } else expect(state.insert).not.toHaveBeenCalled();
  dispose(); expect(remove).toHaveBeenCalledWith('keydown', handler, true);
});
