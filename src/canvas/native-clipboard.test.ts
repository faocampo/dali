import { describe, expect, it } from 'vitest';
import { nativeClipboardFallback } from './native-clipboard';

describe('native surface clipboard compatibility', () => {
  it('retains the exact native snapshot while supplying a nonempty HTML fallback', () => {
    const snapshot = JSON.stringify({ snapshot: [{ id: 'synthetic-frame', type: 'frame', children: ['synthetic-child'] }], blobs: {} });
    const input = { 'blocksuite/surface': snapshot, 'text/html': '', 'text/plain': '' };
    const output = nativeClipboardFallback(input);
    expect(output['blocksuite/surface']).toBe(snapshot);
    expect(output['text/html']).toBe('<span>Canvas objects</span>');
    expect(input['text/html']).toBe('');
  });

  it('preserves existing rich text instead of replacing its content', () => {
    const input = { 'blocksuite/surface': 'synthetic-snapshot', 'text/html': '<strong>Existing text</strong>', 'text/plain': 'Existing text' };
    expect(nativeClipboardFallback(input)).toBe(input);
  });

  it('leaves image and ordinary text clipboard writes untouched', () => {
    for (const input of [{ 'image/png': new Blob(['synthetic']) }, { 'text/plain': 'Synthetic text' }, { 'blocksuite/surface': '', 'text/html': '' }]) {
      expect(nativeClipboardFallback(input)).toBe(input);
    }
  });
});
