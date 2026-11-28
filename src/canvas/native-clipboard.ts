import type { EditorHost } from '@blocksuite/affine/std';

export function nativeClipboardFallback<T extends Record<string, unknown>>(items: T): T {
  if (typeof items['blocksuite/surface'] !== 'string' || !items['blocksuite/surface'] || items['text/html']) return items;
  // WebKit removes an empty HTML snapshot wrapper during native clipboard transfer.
  // Visible fallback content preserves the wrapper and its original native snapshot.
  return { ...items, 'text/html': '<span>Canvas objects</span>' };
}

export function installNativeClipboardCompatibility(host: EditorHost) {
  const clipboard = host.std.clipboard;
  const nativeWrite = clipboard.writeToClipboard;
  clipboard.writeToClipboard = update => nativeWrite.call(clipboard, async items => {
    const result = nativeClipboardFallback(await update(items));
    const encoded = result['blocksuite/surface'];
    if (typeof encoded !== 'string' || !encoded.includes('daliDiagramRole')) return result;
    const data = JSON.parse(encoded);
    if (!Array.isArray(data.snapshot)) return result;
    const { diagramCopyClosure } = await import('../diagrams/clipboard');
    const snapshot = diagramCopyClosure(host, data.snapshot);
    return { ...result, 'blocksuite/surface': JSON.stringify({ ...data, snapshot }) };
  });
  return () => { clipboard.writeToClipboard = nativeWrite; };
}
