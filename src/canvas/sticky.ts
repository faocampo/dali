import { canvasInsertionRect, serializeInsertionRect } from './insertion-placement';
/**
 * Adding a sticky note to the board.
 *
 * BlockSuite's bottom toolbar already offers stickies through its note-senior
 * button, which drops you into a template picker. This is the plain version:
 * one native square in available viewport space using the chosen paper color.
 */
import { DefaultTheme, type Color } from '@blocksuite/affine/model';
import type { BlockStdScope } from '@blocksuite/affine/std';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { TextSelection, type EditorHost } from '@blocksuite/affine/std';
import { getInlineEditorByModel } from '@blocksuite/affine-rich-text';
import { canvasReservationCovers } from './account/reservations';

/** A sticky's Enter stays within its admitted text object, like a soft return. */
export function installStickyNoteLineBreak(host: EditorHost) {
  const beforeInput = (event: InputEvent) => {
    if (event.inputType !== 'insertText' || event.isComposing || !event.composedPath().includes(host)) return;
    const selection = host.std.selection.find(TextSelection);
    if (!selection || (selection.to && selection.to.blockId !== selection.from.blockId)) return;
    const paragraph = host.store.getBlock(selection.from.blockId)?.model;
    const note = paragraph && host.store.getParent(paragraph);
    if (paragraph?.flavour !== 'affine:paragraph' || note?.flavour !== 'affine:note') return;
    const editor = getInlineEditorByModel(host.std, paragraph.id);
    const root = editor?.rootElement;
    const domSelection = document.getSelection();
    if (!root || !domSelection?.rangeCount) return;
    const range = domSelection.getRangeAt(0);
    if (!root.contains(range.startContainer) || !root.contains(range.endContainer) || !editor.toInlineRange(range)) return;
    const targets = event.getTargetRanges();
    const browserTarget = targets[0];
    if (targets.length !== 1 || !browserTarget || (root.contains(browserTarget.startContainer) && root.contains(browserTarget.endContainer))) return;
    if (host.store.readonly || !host.isConnected || !canvasReservationCovers(host, [note.id, paragraph.id])) {
      event.preventDefault(); event.stopImmediatePropagation(); return;
    }
    // Firefox can expand a full-text replacement into a sibling STYLE node.
    // Preserve the actual caret range for this event; native input hooks and
    // the admitted model mutation still run through BlockSuite unchanged.
    const target = new StaticRange({ startContainer: range.startContainer, startOffset: range.startOffset,
      endContainer: range.endContainer, endOffset: range.endOffset });
    Object.defineProperty(event, 'getTargetRanges', { value: () => [target] });
  };
  const key = (event: KeyboardEvent) => {
    const path = event.composedPath();
    if (event.key !== 'Enter' || event.ctrlKey || event.metaKey || event.altKey || event.isComposing || !path.includes(host) || !path.some(node => node instanceof HTMLElement && node.isContentEditable)) return;
    const selection = host.std.selection.find(TextSelection);
    if (!selection || (selection.to && selection.to.blockId !== selection.from.blockId)) return;
    const paragraph = host.store.getBlock(selection.from.blockId)?.model;
    const note = paragraph && host.store.getParent(paragraph);
    if (paragraph?.flavour !== 'affine:paragraph' || note?.flavour !== 'affine:note') return;
    const editor = getInlineEditorByModel(host.std, paragraph.id);
    const range = editor?.getInlineRange();
    if (!editor || !range) return;
    event.preventDefault(); event.stopImmediatePropagation();
    if (host.store.readonly || !host.isConnected || !canvasReservationCovers(host, [note.id, paragraph.id])) return;
    editor.insertLineBreak(range);
    editor.setInlineRange({ index: range.index + 1, length: 0 });
  };
  document.addEventListener('keydown', key, true);
  document.addEventListener('beforeinput', beforeInput, true);
  return () => {
    document.removeEventListener('keydown', key, true);
    document.removeEventListener('beforeinput', beforeInput, true);
  };
}

/**
 * Square-ish and hand-sized. BlockSuite's own default note is 498x92, which is
 * a document paragraph strip rather than something that reads as a sticky.
 */
const STICKY_SIZE = 260;

export function insertSticky(std: BlockStdScope, background: Color = DefaultTheme.NoteBackgroundColorMap.Yellow!): string {
  const store = std.store;
  if (store.readonly) throw new Error('This board is read-only.');
  const rootId = store.root?.id;
  if (!rootId) throw new Error('The board has no page block to add a sticky to.');

  const gfx = std.get(GfxControllerIdentifier);
  const xywh = serializeInsertionRect(canvasInsertionRect(std, STICKY_SIZE, STICKY_SIZE));
  store.captureSync();

  const noteId = store.addBlock(
    'affine:note',
    {
      xywh,
      index: gfx.layer.generateIndex(),
      // edgeless-only: a canvas object, not part of any page flow.
      displayMode: 'edgeless',
      background,
      edgeless: {
        // Without collapse the note auto-sizes to its content, so the height in
        // `xywh` is ignored and a "sticky" opens as a wide 92px strip. Pinning
        // it is what makes the square hold until the user resizes it.
        collapse: true,
        collapsedHeight: STICKY_SIZE,
        style: {
          borderRadius: 8,
          borderSize: 4,
          borderStyle: 'none',
          // Reads as paper on the board rather than a document panel.
          shadowType: '--affine-note-shadow-sticker',
        },
      },
    },
    rootId
  );

  // Without a paragraph there is nothing to put a caret in, and the sticky
  // cannot be typed into until the user finds the right double-click.
  store.addBlock('affine:paragraph', {}, noteId);

  std.host.focus();
  gfx.selection.set({ elements: [noteId], editing: false });
  store.captureSync();
  return noteId;
}
