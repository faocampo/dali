import { test, expect } from './fixtures';
import { setupTemplateRecovery, templateGraph, publishProofTemplate, insertPersonalTemplate } from './templates-fixtures';
import { moveNativeShape, shapeBounds } from './collaboration-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';

test('@10-09 deletion recovery remains reachable after its card disappears on refresh', async ({browser,baseURL}) => {
  const h = await setupTemplateRecovery(browser,baseURL!);
  try {
    const page = h.pages.owner;
    const saved = await publishProofTemplate(page,h.boardId,'Synthetic recoverable deletion');
    await page.getByRole('button',{name:'Templates',exact:true}).click();
    await page.getByRole('tab',{name:'My templates',exact:true}).click();
    await page.getByRole('button',{name:'Actions for Synthetic recoverable deletion',exact:true}).click();
    await page.getByRole('button',{name:'Delete template',exact:true}).click();
    let posts = 0;
    await page.route('**/api/templates',async route => {
      if(route.request().method() !== 'POST') return route.continue();
      posts++;
      expect((await route.fetch()).status()).toBe(200);
      await route.fulfill({status:200,contentType:'application/json',body:'{'});
    });
    await page.getByRole('dialog',{name:'Delete template?',exact:true}).getByRole('button',{name:'Delete template',exact:true}).click();
    await expect(page.getByRole('button',{name:'Check status',exact:true})).toBeVisible();
    expect(h.service.database.prepare('SELECT id FROM templates WHERE id=?').get(saved.templateId)).toBeUndefined();
    await page.reload();
    await page.getByRole('button',{name:'Templates',exact:true}).click();
    await page.getByRole('tab',{name:'My templates',exact:true}).click();
    await expect(page.getByRole('button',{name:'Check pending template deletion',exact:true}), 'the original submitted deletion remains recoverable without its removed card').toBeVisible();
    await page.getByRole('button',{name:'Check pending template deletion',exact:true}).click();
    await expect(page.getByRole('button',{name:'Check pending template deletion',exact:true})).toHaveCount(0);
    await expect(page.getByText('Template deleted',{exact:true})).toBeVisible();
    expect(posts).toBe(1);
  } finally {await h.close();}
});

for (const committed of [true,false]) test(`@10-04 refresh deliberately resolves the original ${committed ? 'committed' : 'unapplied'} insertion`, async ({browser,baseURL}) => {
  const h = await setupTemplateRecovery(browser,baseURL!);
  try {
    await publishProofTemplate(h.pages.owner,h.boardId);
    const page = h.pages.owner; const before = await templateGraph(page);
    let input: {operationId:string;ids:string[]} | undefined, posts = 0;
    page.on('request',request => {if (request.url().endsWith('/api/templates/insertions')) posts++;});
    await page.route('**/api/templates/insertions',async route => {
      input = route.request().postDataJSON();
      if (committed) expect((await route.fetch()).status()).toBe(201);
      await route.fulfill({status:200,contentType:'application/json',body:'{'});
    },{times:1});
    await page.route('**/api/templates/insertions/status',route => route.fulfill({status:200,contentType:'application/json',body:'{'}),{times:1});
    await insertPersonalTemplate(page);
    await expect(page.getByRole('alert')).toBeVisible();
    expect(input).toBeDefined();
    const pending = await page.evaluate(() => new Promise<Array<Record<string,unknown>>>((resolve,reject) => {
      const open = indexedDB.open('dali-templates',1); open.onerror = () => reject(open.error);
      open.onsuccess = () => { const db = open.result; const tx = db.transaction('pending'); const request = tx.objectStore('pending').getAll(); tx.oncomplete = () => {db.close();resolve(request.result.map(row => row.pending));}; tx.onabort = () => reject(tx.error); };
    }));
    expect(pending).toHaveLength(1); expect(pending[0]!.operationId).toBe(input!.operationId);
    expect(Object.keys(pending[0]!).sort()).toEqual(['accountId','digest','docId','epoch','kind','operationId','sourceBoardId','sourceRevision','targetId','version']);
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

test('@10-04 a held response and late echo preserve one history action and peer content', async ({browser,baseURL}) => {
  const h = await setupTemplateRecovery(browser,baseURL!);
  let release = () => {};
  try {
    await publishProofTemplate(h.pages.owner,h.boardId);
    const page = h.pages.owner, peer = h.pages.editor; const before = await templateGraph(page);
    let arrived!: () => void; const entered = new Promise<void>(resolve => {arrived=resolve;}); const gate = new Promise<void>(resolve => {release=resolve;});
    let input: {operationId:string;ids:string[]} | undefined, posts = 0;
    page.on('request',request => {if (request.url().endsWith('/api/templates/insertions')) posts++;});
    await page.route('**/api/templates/insertions',async route => {
      input = route.request().postDataJSON(); const response = await route.fetch(); expect(response.status()).toBe(201);
      arrived(); await gate; await route.fulfill({status:200,contentType:'application/json',body:'{'});
    },{times:1});
    await insertPersonalTemplate(page); await entered;
    await expect.poll(async () => Object.keys((await templateGraph(peer)).blocks).length).toBe(Object.keys(before.blocks).length+3);
    expect((await templateGraph(page)).blocks).toEqual(before.blocks);
    await moveNativeShape(peer,h.shapeIds[0]!,30); const position = await shapeBounds(peer,h.shapeIds[0]!);
    release();
    await expect.poll(async () => (await templateGraph(page)).undo).toBe(before.undo+1);
    await expect.poll(() => shapeBounds(page,h.shapeIds[0]!)).toBe(position);
    await expect(page.getByRole('button',{name:'Saved, Open save details',exact:true})).toBeVisible();
    expect(Object.keys((await templateGraph(page)).blocks).length).toBe(Object.keys(before.blocks).length+3);
    const receipt = h.service.database.prepare('SELECT result FROM operations WHERE operation_id=?').get(input!.operationId) as {result:string};
    expect(JSON.parse(receipt.result).ids).toEqual(input!.ids); expect(posts).toBe(1);
    expect((h.service.database.prepare('SELECT count(*) AS n FROM document_receipts WHERE operation_id=?').get(input!.operationId) as {n:number}).n).toBe(1);
  } finally {release(); await h.pages.owner.unrouteAll({behavior:'wait'}); await h.close();}
});

test('@10-04 a callback after navigation cannot populate the replacement scope', async ({browser,baseURL}) => {
  const h = await setupTemplateRecovery(browser,baseURL!);
  let release = () => {};
  try {
    await publishProofTemplate(h.pages.owner,h.boardId);
    const page = h.pages.owner; const before = await templateGraph(page);
    let arrived!: () => void; const entered = new Promise<void>(resolve => {arrived=resolve;}); const gate = new Promise<void>(resolve => {release=resolve;});
    await page.route('**/api/templates/insertions',async route => {
      const response = await route.fetch(); expect(response.status()).toBe(201); arrived(); await gate; await route.fulfill({response});
    },{times:1});
    await insertPersonalTemplate(page); await entered;
    await page.goto('/'); await expect(page.getByRole('heading',{name:'Your boards',exact:true})).toBeVisible();
    release(); await page.unrouteAll({behavior:'wait'});
    await expect(page.locator('editor-host')).toHaveCount(0);
    await expect(page.getByText('Template inserted.',{exact:true})).toHaveCount(0);
    await h.open(page);
    await expect(page.getByRole('button',{name:'Check template insertion',exact:true})).toBeVisible();
    await page.getByRole('button',{name:'Check template insertion',exact:true}).click();
    await expect(page.getByText('Template insertion confirmed.',{exact:true})).toBeVisible();
    expect(Object.keys((await templateGraph(page)).blocks).length).toBe(Object.keys(before.blocks).length+3);
    expect((await templateGraph(page)).undo).toBe(0);
  } finally {release(); await h.pages.owner.unrouteAll({behavior:'wait'}); await h.close();}
});
