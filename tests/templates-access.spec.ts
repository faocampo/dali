import { test, expect, waitForAuthenticatedLibrary } from './fixtures';
import { publishProofTemplate, setupTemplateRecovery, insertPersonalTemplate, templateGraph } from './templates-fixtures';
import { setupFollowBoard } from './follow-me-fixtures';

test('@10-09 write downgrade preserves the authorized unsent capture and name read-only', async ({ browser, baseURL }) => {
  const h = await setupTemplateRecovery(browser, baseURL!);
  try {
    const page = h.pages.editor;
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button', { name: 'Save as template', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Save board as template' });
    await expect(dialog.getByRole('button', { name: 'Save template', exact: true })).toBeEnabled();
    await dialog.getByLabel('Template name', { exact: true }).fill('Authorized memory draft');
    const preview = dialog.getByRole('img', { name: /Captured template preview/ });
    await expect(preview).toBeVisible();
    const url = await preview.getAttribute('src');
    h.service.database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(h.boardId, h.accounts.editor);
    await expect(page.getByRole('button', { name: 'Save as template', exact: true })).toHaveCount(0);
    await expect(dialog, 'read authority retains the open authorized capture').toBeVisible();
    await expect(dialog.getByLabel('Template name', { exact: true })).toHaveValue('Authorized memory draft');
    await expect(preview).toHaveAttribute('src', url!);
    await expect(dialog.getByRole('button', { name: 'Save template', exact: true })).toBeDisabled();
  } finally { await h.close(); }
});

test('@10-09 source read loss revokes draft URLs while standalone template remains authorized', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner','viewer']);
  try {
    const page = h.pages.viewer;
    h.service.database.prepare("UPDATE board_grants SET role='editor' WHERE board_id=? AND member_id=?").run(h.boardId,h.accounts.viewer);
    await page.reload();
    const saved = await publishProofTemplate(page,h.boardId,'Independent private template');
    await page.evaluate(() => {
      const original = URL.revokeObjectURL;
      (window as unknown as { revokedTemplateUrls:string[] }).revokedTemplateUrls=[];
      URL.revokeObjectURL = value => { (window as unknown as { revokedTemplateUrls:string[] }).revokedTemplateUrls.push(value); original(value); };
    });
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button',{name:'Save as template',exact:true}).click();
    const dialog=page.getByRole('dialog',{name:'Save board as template'});
    await expect(dialog.getByRole('button',{name:'Save template',exact:true})).toBeEnabled();
    await dialog.getByLabel('Template name',{exact:true}).fill('Protected unsent draft');
    const url=await dialog.getByRole('img',{name:/Captured template preview/}).getAttribute('src');
    const releasePoll = await h.expectBoardReadRevocation(page, true);
    h.service.database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(h.boardId,h.accounts.viewer);
    await releasePoll();
    await expect(dialog).toHaveCount(0);
    await expect.poll(() => page.evaluate(value => (window as unknown as {revokedTemplateUrls:string[]}).revokedTemplateUrls.includes(value!),url)).toBe(true);
    await expect(page.locator('input[value="Protected unsent draft"]')).toHaveCount(0);
    const detail=await h.contexts.viewer.request.get('/api/templates/'+saved.templateId,{headers:{'X-Dali-Account':h.accounts.viewer}});
    expect(detail.status()).toBe(200);
    const content=await detail.json();
    for(const asset of content.envelope.assets){const response=await h.contexts.viewer.request.get('/api/templates/'+saved.templateId+'/media/'+asset.key,{headers:{'X-Dali-Account':h.accounts.viewer}});expect(response.status()).toBe(200);expect((await response.body()).length).toBe(asset.size);}
    await page.goto('/');
    await page.getByRole('button',{name:'Create from template',exact:true}).click();
    await page.getByRole('tab',{name:'My templates',exact:true}).click();
    await page.getByRole('button',{name:'Preview Independent private template',exact:true}).click();
    await expect(page.getByRole('img',{name:/Template preview:/})).toBeVisible();
  } finally {await h.close();}
});

test('@10-09 navigation clears capture memory and revokes its preview', async ({browser,baseURL}) => {
  const h=await setupTemplateRecovery(browser,baseURL!);
  try {
    const page=h.pages.owner;
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button',{name:'Save as template',exact:true}).click();
    const dialog=page.getByRole('dialog',{name:'Save board as template'});
    await expect(dialog.getByRole('button',{name:'Save template',exact:true})).toBeEnabled();
    await dialog.getByLabel('Template name',{exact:true}).fill('Discard on navigation');
    await page.goto('/');await waitForAuthenticatedLibrary(page);await h.open(page);
    await expect(dialog).toHaveCount(0);
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button',{name:'Save as template',exact:true}).click();
    await expect(dialog.getByLabel('Template name',{exact:true})).not.toHaveValue('Discard on navigation');
  }finally{await h.close();}
});

test('@10-09 retained owner may capture and insert while global Viewer cannot create boards', async ({browser,baseURL}) => {
  const h=await setupTemplateRecovery(browser,baseURL!);
  try {
    const page=h.pages.owner;await publishProofTemplate(page,h.boardId);
    h.service.database.prepare("UPDATE members SET system_role='viewer' WHERE id=?").run(h.accounts.owner);
    await page.reload();
    const before=await templateGraph(page);
    await insertPersonalTemplate(page);
    await expect.poll(async()=>Object.keys((await templateGraph(page)).blocks).length).toBeGreaterThan(Object.keys(before.blocks).length);
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button',{name:'Save as template',exact:true}).click();
    await expect(page.getByRole('button',{name:'Save template',exact:true})).toBeEnabled();
    await page.goto('/');
    await expect(page.getByRole('heading',{name:'Your boards',exact:true})).toBeVisible();
    await expect(page.getByRole('button',{name:'Create from template',exact:true})).toHaveCount(0);
  }finally{await h.close();}
});

test('@10-09 held private list after sign-out cannot repopulate names or previews', async ({browser,baseURL}) => {
  const h=await setupTemplateRecovery(browser,baseURL!);let release=()=>{};
  try {
    const page=h.pages.owner;await publishProofTemplate(page,h.boardId,'Old account secret preview');
    let arrived!:()=>void;const entered=new Promise<void>(resolve=>{arrived=resolve;});const gate=new Promise<void>(resolve=>{release=resolve;});
    await page.route('**/api/templates',async route=>{if(route.request().method()!=='GET'){await route.continue();return;}const response=await route.fetch();expect(response.status()).toBe(200);arrived();await gate;await route.fulfill({response});});
    await page.getByRole('button',{name:'Templates',exact:true}).click();
    await page.getByRole('button', { name: 'Browse templates', exact: true }).click();await entered;
    const releasePoll = await h.expectSessionRevocation(page);
    const result=await h.contexts.owner.request.post('/api/logout',{headers:{Origin:h.service.origin,'X-Dali-Request':'1','X-Dali-Account':h.accounts.owner},data:{}});expect(result.status()).toBe(204);
    await releasePoll();
    await page.evaluate(()=>{const channel=new BroadcastChannel('dali-session-signal');channel.postMessage({kind:'signed-out',id:crypto.randomUUID()});channel.close();});
    await expect(page.getByRole('dialog',{name:'Templates',exact:true})).toHaveCount(0);
    release();await page.unrouteAll({behavior:'wait'});
    await expect(page.getByRole('button',{name:'Preview Old account secret preview'})).toHaveCount(0);
    await expect(page.locator('.template-capture img')).toHaveCount(0);
  }finally{release();await h.pages.owner.unrouteAll({behavior:'wait'});await h.close();}
});

test('@10-09 exact denial accounting still rejects unrelated console errors',async({browser,baseURL})=>{
  const h=await setupTemplateRecovery(browser,baseURL!);
  await h.expectSessionRevocation(h.pages.owner);
  await h.pages.owner.evaluate(()=>console.error('Synthetic unrelated runtime failure'));
  await expect(h.close()).rejects.toThrow('unexpected console/page errors');
});
