import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';
import { templateGraph } from './templates-fixtures';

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
    const insert = owner.getByRole('button', { name: 'Templates', exact: true });
    await expect(insert, 'writable canvas exposes the native template insertion action').toBeEnabled();
    await insert.click();
    await expect.poll(async () => (await templateGraph(owner)).blocks).not.toEqual(before.blocks);
    const inserted = await templateGraph(owner);
    expect(inserted.undo).toBe(before.undo + 1);
    const content = JSON.stringify(inserted.blocks);
    for (const kind of ['affine:frame', 'affine:image', 'djai:image-visual-edit', 'group', 'mindmap', 'connector']) {
      expect(content, `complete composition includes ${kind}`).toContain(kind);
    }
    await expect.poll(async () => (await templateGraph(peer)).blocks).toEqual(inserted.blocks);
    await expect(owner.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await owner.reload();
    await expect.poll(async () => (await templateGraph(owner)).blocks).toEqual(inserted.blocks);
  } catch (error) { failure = error; throw error; }
  finally {
    try { await identities.close(); } catch (error) { if (!failure) throw error; }
    finally { await service.close(); }
  }
});
