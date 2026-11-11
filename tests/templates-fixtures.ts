import type { Browser, Page } from '@playwright/test';
import type { EditorHost } from '@blocksuite/affine/std';
import type * as Y from 'yjs';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { setupFollowBoard } from './follow-me-fixtures';

export async function setupTemplateRecovery(browser: Browser, baseURL: string) {
  const fixture = await setupFollowBoard(browser,baseURL,['owner','editor']);
  await fixture.pages.owner.locator('affine-edgeless-root').evaluate(element => {
    (element as HTMLElement & {gfx:GfxController}).gfx.selection.set({elements:[],editing:false});
  });
  return fixture;
}

/** Inspect persisted native content, including descendants hidden by collapse. */
export async function templateGraph(page: Page) {
  return page.locator('editor-host').evaluate(element => {
    const host = element as EditorHost;
    return {
      docId: host.store.spaceDoc.guid,
      blocks: host.store.spaceDoc.getMap('blocks').toJSON(),
      undo: host.store.history.undoManager.undoStack.length,
      redo: host.store.history.undoManager.redoStack.length,
    };
  });
}

export async function observeTemplateGraph(page: Page) {
  await page.locator('editor-host').evaluate(element => {
    const host = element as EditorHost & { templateEmissions?: unknown[]; templateEmissionDetails?: unknown[] };
    host.templateEmissions = [];
    host.templateEmissionDetails = [];
    host.store.spaceDoc.on('update', (bytes, origin, _document, transaction) => {
      host.templateEmissions!.push(structuredClone(host.store.spaceDoc.getMap('blocks').toJSON()));
      host.templateEmissionDetails!.push({ bytes: bytes.length, origin: String(origin), tracked: origin === host.store.spaceDoc.clientID, local: transaction.local, history: host.store.history.undoManager.undoStack.length,
        changes: bytes.length < 500 ? [...transaction.changed].map(([type, keys]) => ({ parentKey: type._item?.parentSub, keys: [...keys], value: 'toDelta' in type && typeof type.toDelta === 'function' ? type.toDelta() : type.toJSON() })) : [] });
    });
  });
}

export async function templateEmissionDetails(page: Page) {
  return page.locator('editor-host').evaluate(element => (element as EditorHost & { templateEmissionDetails: unknown[] }).templateEmissionDetails);
}

export async function templateFidelity(page: Page) {
  return page.locator('editor-host').evaluate(element => {
    const host = element as EditorHost;
    const blocks = [...host.store.doc.yBlocks.values()];
    const surface = blocks.find(block => block.get('sys:flavour') === 'affine:surface')!;
    const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>;
    const shapes = [...elements.values()].filter(value => value.get('type') === 'shape' && value.get('text')).map(value => ({ id: value.get('id'), delta: (value.get('text') as Y.Text).toDelta() }));
    const map = [...elements.values()].find(value => value.get('type') === 'mindmap')!;
    const connector = [...elements.values()].find(value => value.get('type') === 'connector')!;
    const frame = blocks.find(block => block.get('sys:flavour') === 'affine:frame')!;
    const image = blocks.find(block => block.get('sys:flavour') === 'affine:image')!;
    const edit = blocks.find(block => block.get('sys:flavour') === 'djai:image-visual-edit')!;
    return { shapes, children: (map.get('children') as Y.Map<unknown>).toJSON(),
      source: connector.get('source') as { id: string }, target: connector.get('target') as { id: string },
      title: (frame.get('prop:title') as Y.Text).toDelta(), original: edit.get('prop:sourceId') as string,
      processed: image.get('prop:sourceId') as string, brightness: edit.get('prop:brightness'),
      image: image.get('sys:id'), editImage: edit.get('prop:imageId') };
  });
}

export async function templateEmissions(page: Page) {
  return page.locator('editor-host').evaluate(async element => {
    // Observe two cycles of the existing 350 ms deferred layout scheduler.
    await new Promise<void>(resolve => setTimeout(resolve, 800));
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    return (element as EditorHost & { templateEmissions: unknown[] }).templateEmissions;
  });
}
