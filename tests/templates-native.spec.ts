import { randomUUID } from 'node:crypto';
import * as Y from 'yjs';
import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';
import { templateGraph, observeTemplateGraph, templateEmissions, templateEmissionDetails, templateFidelity } from './templates-fixtures';

test('@10-01 inserts a complete native composition through the authenticated Templates action', async ({ browser, baseURL }) => {
  const service = await acceptanceService(baseURL!);
  const identities = await createIdentityContexts(browser, service.origin);
  let failure: unknown;
  try {
    const ownerContext = identities.contexts.owner;
    const editorContext = identities.contexts.editor;
    const ownerAccount = (await (await ownerContext.request.get('/api/session')).json()).accountId;
    const editorAccount = (await (await editorContext.request.get('/api/session')).json()).accountId;
    const created = await ownerContext.request.post('/api/boards', {
      headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': ownerAccount, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) },
      data: { operationId: randomUUID(), title: 'Synthetic native template proof' },
    });
    expect(created.status()).toBe(201);
    const board = (await created.json()).summary.id as string;
    service.database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board, editorAccount, 'editor');
    service.database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(board);
    const owner = ownerContext.pages()[0]!;
    const peer = editorContext.pages()[0]!;
    for (const page of [owner, peer]) {
      await page.goto(`/?board=${board}`);
      await expect(page.locator('affine-edgeless-root')).toBeVisible();
    }
    const before = await templateGraph(owner);
    await observeTemplateGraph(owner); await observeTemplateGraph(peer);
    const admitted = new Y.Doc();
    const row = service.database.prepare('SELECT update_bytes FROM board_documents WHERE board_id=? AND doc_id=?').get(board, before.docId) as { update_bytes: Buffer };
    Y.applyUpdate(admitted, row.update_bytes);
    const admittedGraphs: unknown[] = [];
    owner.on('response', response => {
      if (response.ok() && response.url().endsWith(`/docs/${before.docId}/push`)) {
        const bytes = response.request().postDataBuffer();
        if (bytes) { Y.applyUpdate(admitted, bytes); admittedGraphs.push(admitted.getMap('blocks').toJSON()); }
      }
    });
    const insert = owner.getByRole('button', { name: 'Templates', exact: true });
    await expect(insert, 'writable canvas exposes the native template insertion action').toBeEnabled();
    await owner.evaluate(() => {
      const original = HTMLCanvasElement.prototype.toBlob;
      (window as Window & { restoreTemplateRaster?: () => void }).restoreTemplateRaster = () => { HTMLCanvasElement.prototype.toBlob = original; };
      HTMLCanvasElement.prototype.toBlob = function(callback, ...args) {
        if (this.width === 32 && this.height === 32) callback(new Blob([new Uint8Array([0, 1, 2])], { type: 'image/png' }));
        else original.call(this, callback, ...args);
      };
    });
    await insert.click();
    await expect(owner.getByRole('alert').filter({ hasText: 'Choose a valid PNG or JPEG image' })).toBeVisible();
    expect(await templateGraph(owner), 'failed preparation preserves document and personal history').toEqual(before);
    expect(service.database.prepare('SELECT count(*) AS count FROM board_blobs WHERE board_id=?').get(board)).toEqual({ count: 0 });
    expect(await templateEmissions(owner), 'failed preparation emits no document update').toEqual([]);
    await owner.evaluate(() => {
      const state = window as Window & { restoreTemplateRaster?: () => void };
      state.restoreTemplateRaster!(); delete state.restoreTemplateRaster;
    });
    await owner.getByRole('button', { name: 'Dismiss error', exact: true }).click();
    await insert.click();
    await expect.poll(async () => {
      const alerts = await owner.getByRole('alert').allTextContents();
      expect(alerts, 'native preparation and commit feedback').toEqual([]);
      return (await templateGraph(owner)).blocks;
    }).not.toEqual(before.blocks);
    const inserted = await templateGraph(owner);
    expect(inserted.undo).toBe(before.undo + 1);
    const content = JSON.stringify(inserted.blocks);
    for (const kind of ['affine:frame', 'affine:image', 'djai:image-visual-edit', 'group', 'mindmap', 'connector']) {
      expect(content, `complete composition includes ${kind}`).toContain(kind);
    }
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(inserted.blocks);
    await expect(owner.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    const emissions = await templateEmissions(owner);
    console.log('Native emission diagnosis', JSON.stringify({ details: await templateEmissionDetails(owner), equalToFinal: emissions.map(value => JSON.stringify(value) === JSON.stringify(inserted.blocks)), acceptedPushes: admittedGraphs.length }));
    expect(emissions, 'one complete local document emission, including next-frame native work').toEqual([inserted.blocks]);
    expect(await templateEmissions(peer), 'peer never observes an intermediate graph').toEqual([inserted.blocks]);
    expect(admittedGraphs, 'every server-accepted document push is a complete graph').toEqual([inserted.blocks]);
    const fidelity = await templateFidelity(owner);
    expect(fidelity.title).toEqual([{ insert: 'Discovery', attributes: { bold: true } }]);
    expect(fidelity.shapes.map(shape => shape.delta)).toEqual(expect.arrayContaining(['Explore', 'Learn', 'Opportunity', 'Hidden finding'].map(insert => [{ insert, attributes: { bold: true } }])));
    const ids = new Set(fidelity.shapes.map(shape => shape.id));
    expect(ids.has(fidelity.source.id)).toBe(true); expect(ids.has(fidelity.target.id)).toBe(true);
    const root = fidelity.shapes.find(shape => shape.delta[0]?.insert === 'Opportunity')!.id as string;
    const child = fidelity.shapes.find(shape => shape.delta[0]?.insert === 'Hidden finding')!.id as string;
    expect(fidelity.children[root]).toMatchObject({ collapsed: true });
    expect(fidelity.children[child]).toMatchObject({ parent: root });
    expect(fidelity.editImage).toBe(fidelity.image); expect(fidelity.brightness).toBe(20);
    expect(fidelity.original).not.toBe(fidelity.processed);
    for (const key of [fidelity.original, fidelity.processed]) {
      const asset = service.database.prepare('SELECT bytes FROM board_blobs WHERE board_id=? AND blob_key=?').get(board, key) as { bytes: Buffer };
      expect(asset.bytes.subarray(0, 8)).toEqual(Buffer.from([137,80,78,71,13,10,26,10]));
    }
    admitted.destroy();
    await owner.reload();
    await expect.poll(async () => (await templateGraph(owner)).blocks).toEqual(inserted.blocks);
    expect(await templateFidelity(owner)).toEqual(fidelity);
  } catch (error) { failure = error; throw error; }
  finally {
    try { await identities.close(); } catch (error) { if (!failure) throw error; }
    finally { await service.close(); }
  }
});
