import { test, expect } from './fixtures';
import { setupTemplateRecovery, templateGraph } from './templates-fixtures';
import { moveNativeShape, shapeBounds } from './collaboration-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';

for (const committed of [true,false]) test(`@10-04 refresh deliberately resolves the original ${committed ? 'committed' : 'unapplied'} insertion`, async ({browser,baseURL}) => {
  const h = await setupTemplateRecovery(browser,baseURL!);
  try {
    const page = h.pages.owner; const before = await templateGraph(page);
    let input: {operationId:string;ids:string[]} | undefined, posts = 0;
    page.on('request',request => {if (request.url().endsWith('/api/templates/insertions')) posts++;});
    await page.route('**/api/templates/insertions',async route => {
      input = route.request().postDataJSON();
      if (committed) expect((await route.fetch()).status()).toBe(201);
      await route.fulfill({status:200,contentType:'application/json',body:'{'});
    },{times:1});
    await page.route('**/api/templates/insertions/status',route => route.fulfill({status:200,contentType:'application/json',body:'{'}),{times:1});
    await page.getByRole('button',{name:'Templates',exact:true}).click();
    await expect(page.getByRole('alert')).toBeVisible();
    expect(input).toBeDefined();
    const pending = await page.evaluate(() => Object.entries(sessionStorage).filter(([key]) => key.startsWith('dali-template-insertion:')).map(([,value]) => JSON.parse(value)));
    expect(pending).toHaveLength(1); expect(pending[0].operationId).toBe(input!.operationId);
    expect(Object.keys(pending[0]).sort()).toEqual(['identity','operationId']);
    await page.reload();
    await expect(page.locator('affine-edgeless-root')).toBeVisible();
    await moveNativeShape(h.pages.editor,h.shapeIds[0]!,25);
    const peerPosition = await shapeBounds(h.pages.editor,h.shapeIds[0]!);
    await expect(page.getByRole('button',{name:'Check template insertion',exact:true})).toBeVisible();
    const response = page.waitForResponse(value => value.url().endsWith('/api/templates/insertions/reconcile'));
    await page.getByRole('button',{name:'Check template insertion',exact:true}).click();
    const outcome = await (await response).json();
    expect(outcome.operationId).toBe(input!.operationId);
    if (committed) expect(outcome.ids).toEqual(input!.ids); else expect(outcome.code).toBe('TEMPLATE_NOT_APPLIED');
    await expect(page.getByRole('button',{name:'Templates',exact:true})).toBeVisible();
    await expect.poll(() => shapeBounds(page,h.shapeIds[0]!)).toBe(peerPosition);
    const after = await templateGraph(page); expect(after.undo).toBe(0);
    expect(Object.keys(after.blocks).length).toBe(Object.keys(before.blocks).length + (committed ? 3 : 0));
    expect(posts).toBe(1);
    const replay = await h.contexts.owner.request.post('/api/templates/insertions',{headers:{Origin:h.service.origin,'X-Dali-Request':'1','X-Dali-Account':h.accounts.owner,'X-Dali-Recovery-Epoch':readRecoveryEpoch(h.service.database)},data:input});
    expect(replay.status()).toBe(200); expect(await replay.json()).toEqual(outcome);
    expect((h.service.database.prepare('SELECT count(*) AS n FROM document_receipts WHERE operation_id=?').get(input!.operationId) as {n:number}).n).toBe(committed ? 1 : 0);
    expect((h.service.database.prepare('SELECT count(*) AS n FROM board_blobs WHERE board_id=?').get(h.boardId) as {n:number}).n).toBe(committed ? 2 : 0);
  } finally { await h.close(); }
});
