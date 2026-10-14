import { TextUtils } from '@blocksuite/affine/blocks/surface';
import { EdgelessShapeTextEditor } from '@blocksuite/affine/gfx/shape';
import { MindmapElementModel } from '@blocksuite/affine/model';
import { Bound } from '@blocksuite/global/gfx';
import { hasMindmapLayoutGate } from './account/mindmap-layout';

let installed = false;

/** Keep the DOM editor consistent with BlockSuite's canvas text renderer. */
export function installShapeTextTypography(): void {
  if (installed) return;
  installed = true;
  // A Lit controller runs after each native render, before updateComplete and
  // text measurement. It also covers editors mounted by native double-click.
  EdgelessShapeTextEditor.addInitializer(host => {
    const editor = host as EdgelessShapeTextEditor;
    // The native resize observer grows shapes while typing; only mind-map
    // topics retain automatic layout. Ordinary shape geometry belongs to resize.
    const resize = editor as unknown as { _updateElementWH(): void; _stashMindMapTree(): void };
    const nativeStash = resize._stashMindMapTree.bind(editor);
    let liveGeometry = false;
    resize._stashMindMapTree = () => {
      liveGeometry = hasMindmapLayoutGate(editor.std.host);
      // Native stashing shadows every topic's shared geometry until unmount.
      // Live edits reserve only this topic; its measurements must persist while
      // the layout gate defers movement of the rest of the tree.
      if (!liveGeometry) nativeStash();
    };
    const nativeResize = resize._updateElementWH.bind(editor);
    resize._updateElementWH = () => {
      // Deferred native measurements may settle after recovery pauses editing
      // or removes the editor. Recheck before geometry and selection writes.
      if (!editor.isConnected || !editor.std.host.isConnected || editor.std.store.readonly ||
          !editor.richText?.isConnected || !editor.element ||
          editor.gfx.surface?.getElementById(editor.element.id) !== editor.element) return;
      if (editor.isMindMapNode) {
        if (!hasMindmapLayoutGate(editor.std.host)) { nativeResize(); return; }
        // Native DOM measurement also derives an origin from rounded CSS
        // coordinates. Keep the topic anchored until the reserved map layout.
        const { x, y } = editor.element;
        editor.std.store.transact(() => {
          nativeResize();
          if (editor.element.x !== x || editor.element.y !== y)
            editor.element.xywh = new Bound(x, y, editor.element.w, editor.element.h).serialize();
        });
      }
    };
    let preparedInput = false;
    let restoreInput = () => {};
    editor.addController({
      hostUpdated() {
        if (!editor.richText || !editor.element) return;
        editor.richText.style.fontFamily = `${TextUtils.wrapFontFamily(editor.element.fontFamily)}, sans-serif`;
        editor.richText.style.fontStyle = editor.element.fontStyle;
        editor.richText.style.caretColor = 'currentColor';
        editor.richText.style.userSelect = 'text';
        editor.richText.style.setProperty('-webkit-user-select', 'text');
        editor.richText.style.cursor = 'text';
        if (!editor.isMindMapNode) Object.assign(editor.richText.style, {
          width: `${editor.element.w}px`, height: `${editor.element.h}px`,
          minHeight: '0', maxHeight: `${editor.element.h}px`, overflow: 'hidden',
        });
        if (!preparedInput && editor.isMindMapNode) {
          preparedInput = true;
          void editor.richText.updateComplete.then(() => {
            if (!editor.isConnected || !editor.inlineEditor) return;
            const inline = editor.inlineEditor;
            const original = inline.hooks.beforeinput;
            const beforeinput: NonNullable<typeof original> = context => {
              // Firefox can report a collapsed input target range while a
              // topic's placeholder is visibly selected. Ordinary typing
              // replaces the actual selection; IME and replacement input
              // retain their native target-range handling.
              const range = inline.getNativeRange();
              const selection = range && inline.toInlineRange(range);
              if (context.raw.inputType === 'insertText' && !context.raw.isComposing && selection?.length) {
                context.inlineRange = selection;
              }
              original?.(context);
            };
            inline.hooks.beforeinput = beforeinput;
            restoreInput = () => { if (inline.hooks.beforeinput === beforeinput) inline.hooks.beforeinput = original; };
          });
        }
      },
      hostDisconnected() {
        restoreInput();
        if (liveGeometry && editor.element?.group instanceof MindmapElementModel) editor.element.group.layout();
      },
    });
  });
}
