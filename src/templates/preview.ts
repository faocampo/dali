import type { TemplateEnvelope } from './types';

const labels: Record<string, string> = { shape: 'shape', text: 'text object', brush: 'drawing', group: 'group', mindmap: 'mind map', connector: 'connection', 'affine:frame': 'frame', 'affine:note': 'note', 'affine:paragraph': 'paragraph', 'affine:image': 'image' };
export const TEMPLATE_EXCLUSIONS = 'Comments, drafts, participants, access permissions, timer and voting state are excluded.';

const previewSheets = new Map<Document, (sheet: CSSStyleSheet) => CSSStyleSheet>();
const sheetAdoptionDescriptors = new Map<object, PropertyDescriptor>();
/** Adopted native elements retain their original JS realm. Only preview-owned
 * roots receive copies constructed by their destination document. */
function registerPreviewStyles(document: Document) {
  const realm = document.defaultView as unknown as { CSSStyleSheet: typeof CSSStyleSheet; ShadowRoot: typeof ShadowRoot };
  const WindowSheet = realm.CSSStyleSheet;
  const cache = new WeakMap<CSSStyleSheet, CSSStyleSheet>();
  previewSheets.set(document, sheet => {
    let copy = cache.get(sheet);
    if (!copy) { copy = new WindowSheet(); copy.replaceSync([...sheet.cssRules].map(rule => rule.cssText).join('\n')); cache.set(sheet, copy); }
    return copy;
  });
  // Chromium retains the original ShadowRoot realm; Firefox/WebKit use the
  // destination realm. The node document is the authority in both cases.
  for (const prototype of [ShadowRoot.prototype, realm.ShadowRoot.prototype]) {
    if (sheetAdoptionDescriptors.has(prototype)) continue;
    const native = Object.getOwnPropertyDescriptor(prototype, 'adoptedStyleSheets');
    if (!native?.set) throw new Error('Native preview styling is unavailable.');
    sheetAdoptionDescriptors.set(prototype, native);
    Object.defineProperty(prototype, 'adoptedStyleSheets', { ...native, set(this: ShadowRoot, sheets: CSSStyleSheet[]) {
      const copy = previewSheets.get(this.ownerDocument);
      native.set!.call(this, copy ? sheets.map(copy) : sheets);
    } });
  }
  return () => {
    previewSheets.delete(document);
    if (!previewSheets.size) {
      for (const [prototype, descriptor] of sheetAdoptionDescriptors) Object.defineProperty(prototype, 'adoptedStyleSheets', descriptor);
      sheetAdoptionDescriptors.clear();
    }
  };
}

/** Rendering receives only the frozen admitted envelope, never the source host. */
export async function templatePreview(envelope: TemplateEnvelope, render: (envelope: TemplateEnvelope) => Promise<Blob> = renderNativeTemplateThumbnail) {
  if (envelope.version !== 1 || envelope.serializer !== 'blocksuite-0.22.4' || !envelope.objects.length) throw new Error('Template content is unavailable.');
  for (const object of envelope.objects) if (['affine:image', 'djai:image-visual-edit'].includes(object.kind)) {
    for (const field of object.kind === 'affine:image' ? ['sourceId'] : ['sourceId', 'processedSourceId']) if (!envelope.assets.some(asset => asset.key === object.props[field] && asset.bytes.length)) throw new Error('A required template image is missing.');
  }
  const { captureTemplateAssets } = await import('./assets');
  await captureTemplateAssets(envelope, async key => {
    const asset = envelope.assets.find(asset => asset.key === key);
    return asset ? new Blob([new Uint8Array(asset.bytes)], { type: asset.mime }) : null;
  });
  const counts = new Map<string, number>();
  for (const object of envelope.objects) if (labels[object.kind]) counts.set(object.kind, (counts.get(object.kind) ?? 0) + 1);
  const summary = [...counts].map(([kind, count]) => `${count} ${labels[kind]}${count === 1 ? '' : 's'}`).join(', ');
  try {
    const thumbnail = await render(envelope);
    if (!thumbnail.size || !['image/png', 'image/jpeg', 'image/svg+xml'].includes(thumbnail.type)) throw new Error('Thumbnail unavailable.');
    return { envelope, thumbnail, status: 'ready' as const, summary, exclusions: TEMPLATE_EXCLUSIONS };
  } catch {
    return { envelope, thumbnail: null, status: 'unavailable' as const, summary, exclusions: TEMPLATE_EXCLUSIONS };
  }
}

/** Native thumbnail from a fresh memory-only document containing admitted content. */
async function renderNativeTemplateThumbnail(envelope: TemplateEnvelope): Promise<Blob> {
  const [{ TestWorkspace }, { StoreExtensionManager, ViewExtensionManager }, { BlockStdScope }, { DocModeExtension }, { Subscription }, { storeExtensions, viewExtensions }, { materializeTemplateObjects }, { renderBoardPresentation }, { ensureCanvasFonts }] = await Promise.all([
    import('@blocksuite/affine/store/test'), import('@blocksuite/affine/ext-loader'), import('@blocksuite/affine/std'), import('@blocksuite/affine/shared/services'), import('rxjs'), import('../canvas/extensions'), import('./native'), import('../canvas/presentation-export'), import('../canvas/canvas-fonts'),
  ]);
  await ensureCanvasFonts();
  const workspace = new TestWorkspace({ id: crypto.randomUUID() });
  workspace.storeExtensions = new StoreExtensionManager(storeExtensions).get('store');
  workspace.meta.initialize();
  const doc = workspace.createDoc(); const store = doc.getStore(); store.load();
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true'); frame.tabIndex = -1;
  frame.style.cssText = 'position:fixed;left:-100000px;top:0;width:1200px;height:900px;border:0;pointer-events:none;';
  document.body.append(frame);
  const previewDocument = frame.contentDocument!;
  const viewport = previewDocument.createElement('div');
  viewport.className = 'affine-edgeless-viewport'; viewport.dataset.theme = 'light';
  viewport.setAttribute('aria-hidden', 'true');
  viewport.style.cssText = 'position:relative;width:1200px;height:900px;pointer-events:none;overflow:hidden;';
  let canvas: HTMLCanvasElement | undefined;
  let releaseStyles: (() => void) | undefined;
  try {
    releaseStyles = registerPreviewStyles(previewDocument);
    const styles = previewDocument.createElement('style');
    styles.textContent = [...document.styleSheets].map(sheet => [...sheet.cssRules].map(rule => rule.cssText).join('\n')).join('\n');
    previewDocument.head.append(styles);
    const root = store.addBlock('affine:page', {});
    store.addBlock('affine:surface', {}, root);
    for (const asset of envelope.assets) await workspace.blobSync.set(asset.key, new Blob([new Uint8Array(asset.bytes)], { type: asset.mime }));
    materializeTemplateObjects(store, structuredClone(envelope));
    store.readonly = true;
    const std = new BlockStdScope({ store, extensions: [
      ...new ViewExtensionManager(viewExtensions).get('edgeless'),
      DocModeExtension({ getEditorMode: () => 'edgeless', getPrimaryMode: () => 'edgeless', setEditorMode: () => {}, setPrimaryMode: () => {}, togglePrimaryMode: () => 'edgeless', onPrimaryModeChange: () => new Subscription() }),
    ] });
    const host = std.render(); viewport.append(host); previewDocument.body.append(viewport);
    await host.updateComplete;
    await previewDocument.fonts.ready;
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    const rendered = await renderBoardPresentation({ scope: 'board', transparent: true, scale: 1 }, host);
    canvas = rendered.canvas;
    const thumbnail = document.createElement('canvas');
    const scale = Math.min(1, 640 / canvas.width, 360 / canvas.height);
    thumbnail.width = Math.max(1, Math.round(canvas.width * scale)); thumbnail.height = Math.max(1, Math.round(canvas.height * scale));
    thumbnail.getContext('2d')!.drawImage(canvas, 0, 0, thumbnail.width, thumbnail.height);
    try {
      return await new Promise<Blob>((resolve, reject) => thumbnail.toBlob(blob => blob ? resolve(blob) : reject(new Error('Thumbnail unavailable.')), 'image/png'));
    } finally { thumbnail.width = 0; thumbnail.height = 0; }
  } finally {
    viewport.remove();
    frame.remove();
    releaseStyles?.();
    if (canvas) { canvas.width = 0; canvas.height = 0; }
    doc.dispose(); workspace.forceStop(); workspace.dispose(); workspace.doc.destroy();
  }
}
