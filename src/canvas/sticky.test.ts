import { afterEach, expect, it, vi } from 'vitest';
import type { EditorHost } from '@blocksuite/affine/std';

const state = vi.hoisted(() => ({ covered: true, root: null as HTMLElement | null, insert: vi.fn(), caret: vi.fn(), selection: { from: { blockId: 'paragraph' }, to: undefined as { blockId: string } | undefined } }));
vi.mock('./insertion-placement', () => ({}));
vi.mock('@blocksuite/affine/model', () => ({ DefaultTheme: {} }));
vi.mock('@blocksuite/affine/std/gfx', () => ({ GfxControllerIdentifier: {} }));
vi.mock('@blocksuite/affine/std', () => ({ TextSelection: {} }));
vi.mock('@blocksuite/affine-rich-text', () => ({ getInlineEditorByModel: () => ({ rootElement: state.root, toInlineRange: () => ({ index: 0, length: 4 }), getInlineRange: () => ({ index: 4, length: 2 }), insertLineBreak: state.insert, setInlineRange: state.caret }) }));
vi.mock('./account/reservations', () => ({ canvasReservationCovers: (_host: unknown, ids: string[]) => state.covered && ids.join() === 'note,paragraph' }));
import { installStickyNoteLineBreak } from './sticky';

afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); state.covered = true; state.root = null; state.selection.to = undefined; });

for (const scenario of ['admitted', 'denied', 'readonly', 'disconnected', 'composing', 'cross-block', 'outside', 'toolbar'] as const) it(`sticky Enter respects ${scenario} text boundary`, () => {
  let handler: (event: KeyboardEvent) => void = () => {};
  const remove = vi.fn();
  vi.stubGlobal('document', { addEventListener: (name: string, listener: typeof handler) => { if (name === 'keydown') handler = listener; }, removeEventListener: remove });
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

for (const scenario of ['malformed', 'valid', 'composition', 'paste', 'outside-host', 'outside-caret', 'cross-block', 'readonly', 'denied', 'disconnected'] as const) it(`sticky replacement target normalization respects ${scenario}`, () => {
  let handler: (event: InputEvent) => void = () => {};
  const text = {} as Node, style = {} as Node;
  const caret = { startContainer: scenario === 'outside-caret' ? style : text, startOffset: 0, endContainer: text, endOffset: 4 };
  const target = { startContainer: scenario === 'valid' ? text : style, startOffset: 99, endContainer: text, endOffset: 4 };
  state.root = { contains: (node: Node) => node === text } as HTMLElement;
  vi.stubGlobal('StaticRange', class { constructor(range: object) { Object.assign(this, range); } });
  vi.stubGlobal('document', { getSelection: () => ({ rangeCount: 1, getRangeAt: () => caret }), addEventListener: (name: string, listener: typeof handler) => { if (name === 'beforeinput') handler = listener; }, removeEventListener: vi.fn() });
  const host = { isConnected: scenario !== 'disconnected', store: { readonly: scenario === 'readonly', getBlock: () => ({ model: { id: 'paragraph', flavour: 'affine:paragraph' } }), getParent: () => ({ id: 'note', flavour: 'affine:note' }) }, std: { selection: { find: () => state.selection } } } as unknown as EditorHost;
  state.covered = scenario !== 'denied';
  if (scenario === 'cross-block') state.selection.to = { blockId: 'other' };
  const originalTargets = () => [target];
  const event = { inputType: scenario === 'paste' ? 'insertFromPaste' : 'insertText', isComposing: scenario === 'composition', composedPath: () => scenario === 'outside-host' ? [] : [host], getTargetRanges: originalTargets, preventDefault: vi.fn(), stopImmediatePropagation: vi.fn() } as unknown as InputEvent;
  const dispose = installStickyNoteLineBreak(host);
  handler(event);
  if (scenario === 'malformed') expect(event.getTargetRanges()).toEqual([caret]);
  else expect(event.getTargetRanges).toBe(originalTargets);
  expect(event.preventDefault).toHaveBeenCalledTimes(['readonly', 'denied', 'disconnected'].includes(scenario) ? 1 : 0);
  expect(state.insert).not.toHaveBeenCalled();
  dispose();
});
