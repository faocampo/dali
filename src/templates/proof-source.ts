import type { TemplateEnvelope } from './types.js';
export const PROOF_SOURCE_ID = "builtin-native-proof-v1";
export function proofSource(): TemplateEnvelope {
  const original = { key: "2GzilKY35JQv8WsB_PXoE7KlT4WtJFyUlaFQVeY8wLI=", mime: "image/png" as const, bytes: Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAAAKklEQVR4nGMocH9NU8QwasGoBaMWjFowasGoBaMWjFowasGoBaMWDBULAPIIiFskl46WAAAAAElFTkSuQmCC"), c => c.charCodeAt(0)) };
  const processed = { key: "rXkzzu33j2TsKxHxDdTRgKeFaS0sPzXlscNzI8HXAfc=", mime: "image/png" as const, bytes: Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAAAKUlEQVR4nO3NQQkAAAgEsMttHYNqCh/CYP+la05FIBAIBAKBQCAQfAkWm3hwec3x1C4AAAAASUVORK5CYII="), c => c.charCodeAt(0)) };
  const shape = (id: string, x: number, y: number, text: string) => ({ id, kind: 'shape' as const, props: { xywh: `[${x},${y},160,60]`, shapeType: 'rect', shapeStyle: 'General', filled: true, fillColor: '#eee8ff', strokeColor: '#211830', text: [{ insert: text, attributes: { bold: true } }] } });
  return { version: 1, serializer: 'blocksuite-0.22.4', assets: [original, processed], objects: [
    shape('first', 80, 80, 'Explore'), shape('second', 300, 80, 'Learn'),
    { id: 'group', kind: 'group', props: { children: { first: true, second: true }, title: 'Product exercise', xywh: '[80,80,380,60]' } },
    shape('root', 80, 240, 'Opportunity'), shape('child', 300, 240, 'Hidden finding'),
    { id: 'map', kind: 'mindmap', props: { xywh: '[80,240,380,60]', layoutType: 0, style: 1, children: { root: { index: 'a0', collapsed: true }, child: { index: 'a1', parent: 'root' } } } },
    { id: 'connector', kind: 'connector', props: { xywh: '[240,110,60,0]', source: { id: 'first', position: [1, 0.5] }, target: { id: 'second', position: [0, 0.5] }, mode: 0, stroke: '#211830', strokeWidth: 2 } },
    { id: 'frame', kind: 'affine:frame', props: { xywh: '[40,40,480,400]', title: [{ insert: 'Discovery', attributes: { bold: true } }], index: 'a0', childElementIds: { group: true, map: true, connector: true, image: true } } },
    { id: 'image', kind: 'affine:image', props: { xywh: '[80,340,64,64]', sourceId: processed.key, width: 32, height: 32, size: processed.bytes.length, index: 'a1' } },
    { id: 'edit', kind: 'djai:image-visual-edit', props: { imageId: 'image', sourceId: original.key, processedSourceId: processed.key, brightness: 20, contrast: 0, cropLeft: 0, cropTop: 0, cropRight: 0, cropBottom: 0, baseX: 80, baseY: 340, baseWidth: 64, baseHeight: 64, basePixelWidth: 32, basePixelHeight: 32, baseSize: original.bytes.length } },
  ] };
}
