import type { Page } from '@playwright/test';
import type { EditorHost } from '@blocksuite/affine/std';

/** Inspect persisted native content, including descendants hidden by collapse. */
export async function templateGraph(page: Page) {
  return page.locator('editor-host').evaluate(element => {
    const host = element as EditorHost;
    return {
      blocks: host.store.spaceDoc.getMap('blocks').toJSON(),
      undo: host.store.history.undoManager.undoStack.length,
      redo: host.store.history.undoManager.redoStack.length,
    };
  });
}
