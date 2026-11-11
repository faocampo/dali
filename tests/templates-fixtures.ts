import type { Browser, Page } from '@playwright/test';
import type { EditorHost } from '@blocksuite/affine/std';
import type * as Y from 'yjs';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { setupFollowBoard } from './follow-me-fixtures';
import { randomUUID } from 'node:crypto';
import { expect } from './fixtures';
import { proofSource } from '../src/templates/proof-source';

export const PROOF_TEMPLATE_NAME = 'Synthetic native composition';

/** Publish through the same private API used by reviewed captures. */
export async function publishProofTemplate(page: Page, boardId: string, name = PROOF_TEMPLATE_NAME) {
  const request = page.context().request;
  const sessionResponse = await request.get('/api/session');
  expect(sessionResponse.status()).toBe(200);
  const session = await sessionResponse.json();
  const descriptorResponse = await request.get(`/api/boards/${boardId}`, { headers: { 'X-Dali-Account': session.accountId } });
  expect(descriptorResponse.status()).toBe(200);
  const descriptor = await descriptorResponse.json();
  const envelope = proofSource();
  const response = await request.post('/api/templates', {
    headers: { Origin: new URL(page.url()).origin, 'X-Dali-Request': '1', 'X-Dali-Account': session.accountId, 'X-Dali-Recovery-Epoch': descriptor.recoveryEpoch },
    data: { operationId: randomUUID(), kind: 'create', sourceBoardId: boardId, sourceRevision: descriptor.revision, epoch: descriptor.recoveryEpoch, name,
      envelope: { ...envelope, assets: envelope.assets.map(asset => ({ ...asset, bytes: Buffer.from(asset.bytes).toString('base64') })) } },
  });
  expect(response.status(), await response.text()).toBe(201);
  return await response.json() as { templateId: string; revision: number };
}

export async function previewPersonalTemplate(page: Page, name = PROOF_TEMPLATE_NAME) {
  await page.getByRole('button', { name: 'Templates', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Templates', exact: true });
  await dialog.getByRole('tab', { name: 'My templates', exact: true }).click();
  await dialog.getByRole('button', { name: `Preview ${name}`, exact: true }).click();
  return page.getByRole('dialog', { name: `${name} template`, exact: true });
}

export async function insertPersonalTemplate(page: Page, name = PROOF_TEMPLATE_NAME) {
  const dialog = await previewPersonalTemplate(page, name);
  await dialog.getByRole('button', { name: 'Insert template', exact: true }).click();
}

export async function saveSelectedTemplate(page: Page, name: string) {
  await page.getByRole('button', { name: 'Save as template', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Save selection as template', exact: true });
  await dialog.getByLabel('Template name', { exact: true }).fill(name);
  await dialog.getByRole('button', { name: 'Save template', exact: true }).click();
  await expect(dialog.getByText('Template saved', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Open My templates', exact: true }).click();
  const gallery = page.getByRole('dialog', { name: 'Templates', exact: true });
  const savedPreview = gallery.getByRole('button', { name: `Preview ${name}`, exact: true });
  await expect(savedPreview).toBeFocused();
  await savedPreview.click();
  return page.getByRole('dialog', { name: `${name} template`, exact: true });
}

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
