import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { setupTemplateRecovery, templateGraph, publishProofTemplate, insertPersonalTemplate } from './templates-fixtures';

test('@10-05 saves reviewed whole-board content with a frozen preview and private identity', async ({browser,baseURL}) => {
  const h = await setupTemplateRecovery(browser,baseURL!);
  try {
    const page=h.pages.owner;await page.setViewportSize({width:1440,height:1000});const before=await templateGraph(page);
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await expect(page.getByRole('button',{name:'Save as template',exact:true})).toBeVisible();
    await page.getByRole('button',{name:'Save as template',exact:true}).click();
    const dialog=page.getByRole('dialog',{name:'Save board as template'});
    await expect(dialog.getByText(/^Whole board: \d+ objects/)).toBeVisible();
    await expect(dialog.getByRole('button',{name:'Save template',exact:true})).toBeEnabled();
    await expect(dialog.getByLabel('Template name',{exact:true})).toBeFocused();
    await expect(dialog.getByRole('img',{name:/Captured template preview/})).toBeVisible();
    await dialog.screenshot({path:'/tmp/dali-template-capture-desktop.png'});
    await page.setViewportSize({width:390,height:844});
    expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    await dialog.screenshot({path:'/tmp/dali-template-capture-mobile.png'});
    await page.setViewportSize({width:1440,height:1000});
    await dialog.getByLabel('Template name',{exact:true}).fill('Synthetic saved exercise');
    await dialog.getByRole('button',{name:'Save template',exact:true}).click();
    await expect(dialog.getByText('Template saved',{exact:true})).toBeVisible();
    await expect(dialog.getByRole('button',{name:'Open My templates'})).toBeVisible();
    expect((await templateGraph(page)).blocks).toEqual(before.blocks);
    const rows=h.service.database.prepare('SELECT id,name,content_json FROM templates WHERE member_id=?').all(h.accounts.owner) as {id:string;name:string;content_json:string}[];
    expect(rows).toHaveLength(1);expect(rows[0]!.name).toBe('Synthetic saved exercise');
    const denied=await h.contexts.editor.request.get('/api/templates/'+rows[0]!.id,{headers:{'X-Dali-Account':h.accounts.editor}});expect(denied.status()).toBe(404);
  } finally {await h.close();}
});

test('@10-05 requires omission review and keeps invalid and composing names editable', async ({browser,baseURL}) => {
  const h=await setupTemplateRecovery(browser,baseURL!);
  try {
    const page=h.pages.owner;
    await publishProofTemplate(page,h.boardId);await insertPersonalTemplate(page);
    await expect(page.getByRole('status').filter({hasText:/Template (inserted|placed)/})).toBeVisible();
    await page.locator('affine-edgeless-root').evaluate(element => {
      const gfx=(element as HTMLElement & {gfx:GfxController}).gfx;
      const connector=gfx.gfxElements.find(model => 'type' in model && model.type==='connector') as {id:string;source:{id:string}} | undefined;
      if(!connector)throw new Error('Missing admitted connection');gfx.selection.set({elements:[connector.source.id,connector.id],editing:false});
    });
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button',{name:'Save as template',exact:true}).click();
    const dialog=page.getByRole('dialog',{name:'Save selection as template'});const save=dialog.getByRole('button',{name:'Save template',exact:true});
    await expect(dialog.getByText('Review content that will be left out')).toBeVisible();await expect(save).toBeDisabled();
    await dialog.getByRole('checkbox',{name:'Save supported content only'}).check();await expect(save).toBeEnabled();
    const name=dialog.getByLabel('Template name',{exact:true});await name.fill(' '.repeat(5));await expect(save).toBeDisabled();
    await expect(dialog.getByText('Enter a template name from 1 to 120 characters.')).toBeVisible();
    await name.fill('界'.repeat(121));await expect(save).toBeDisabled();await expect(name).toHaveValue('界'.repeat(121));
    await name.fill('Reviewed selection');await name.dispatchEvent('compositionstart');await expect(save).toBeDisabled();
    await name.dispatchEvent('compositionend');await expect(save).toBeEnabled();
    await dialog.getByRole('button',{name:'Refresh capture',exact:true}).click();await expect(name).toHaveValue('Reviewed selection');
    await expect(dialog.getByRole('checkbox',{name:'Save supported content only'})).not.toBeChecked();
    await expect(dialog.getByRole('button',{name:'Refresh capture',exact:true})).toBeEnabled();
    await name.press('Escape');await expect(dialog).toHaveCount(0);await expect(page.getByRole('button',{name:'Templates',exact:true})).toBeFocused();
  } finally {await h.close();}
});

test('@10-05 unknown save freezes original intent through reconnect and refresh until explicit status', async ({browser,baseURL}) => {
  const h=await setupTemplateRecovery(browser,baseURL!);
  try {
    const page=h.pages.owner;let posts=0;
    page.on('request',request => {if(request.url().endsWith('/api/templates') && request.method()==='POST') posts++;});
    await page.route('**/api/templates',async route => {
      if(route.request().method()!=='POST') return route.continue();
      expect((await route.fetch()).status()).toBe(201);await route.fulfill({status:200,contentType:'application/json',body:'{'});
    },{times:1});
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button',{name:'Save as template',exact:true}).click();
    let dialog=page.getByRole('dialog',{name:'Save board as template'});
    await dialog.getByLabel('Template name',{exact:true}).fill('Original frozen intent');await dialog.getByRole('button',{name:'Save template',exact:true}).click();
    await expect(dialog.getByRole('button',{name:'Check status',exact:true})).toBeVisible();
    await expect(dialog.getByLabel('Template name',{exact:true})).toBeDisabled();await expect(dialog.getByRole('button',{name:'Discard template draft',exact:true})).toBeDisabled();
    await dialog.press('Escape');await expect(dialog).toBeVisible();
    await page.reload();await expect(page.locator('affine-edgeless-root')).toBeVisible();
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button',{name:'Save as template',exact:true}).click();dialog=page.getByRole('dialog',{name:'Save board as template'});
    await expect(dialog.getByRole('button',{name:'Check status',exact:true})).toBeVisible();
    await dialog.getByRole('button',{name:'Check status',exact:true}).click();await expect(dialog.getByText('Template saved',{exact:true})).toBeVisible();
    expect(posts).toBe(1);
  } finally {await h.close();}
});

test('@10-05 real tabs share durable ownership and quota failure preserves the editable draft', async ({browser,baseURL}) => {
  const h=await setupTemplateRecovery(browser,baseURL!);
  try {
    const page=h.pages.owner;let posts=0;
    const count=(request:import('@playwright/test').Request) => {if(request.url().endsWith('/api/templates') && request.method()==='POST')posts++;};page.on('request',count);
    await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button',{name:'Save as template',exact:true}).click();
    const dialog=page.getByRole('dialog',{name:'Save board as template'});
    await expect(dialog.getByRole('button',{name:'Save template',exact:true})).toBeEnabled();await dialog.getByLabel('Template name',{exact:true}).fill('Memory draft survives quota');
    await page.evaluate(() => {
      const original=IDBDatabase.prototype.transaction;
      IDBDatabase.prototype.transaction=function(stores,mode,options){if(this.name==='dali-templates' && mode==='readwrite')throw new DOMException('Synthetic quota','QuotaExceededError');return original.call(this,stores,mode,options);};
      window.addEventListener('restore-template-storage',() => {IDBDatabase.prototype.transaction=original;},{once:true});
    });
    await dialog.getByRole('button',{name:'Save template',exact:true}).click();await expect(dialog.getByRole('alert')).toBeVisible();
    expect(posts).toBe(0);await expect(dialog.getByLabel('Template name',{exact:true})).toHaveValue('Memory draft survives quota');await expect(dialog.getByLabel('Template name',{exact:true})).toBeEnabled();
    await page.evaluate(() => window.dispatchEvent(new Event('restore-template-storage')));
    const second=await h.contexts.owner.newPage();second.on('request',count);await h.open(second);
    await second.getByRole('button', { name: 'Templates', exact: true }).click();
    await second.getByRole('button',{name:'Save as template',exact:true}).click();const other=second.getByRole('dialog',{name:'Save board as template'});
    await expect(other.getByRole('button',{name:'Save template',exact:true})).toBeEnabled();
    await page.route('**/api/templates',async route => {expect((await route.fetch()).status()).toBe(201);await route.fulfill({status:200,contentType:'application/json',body:'{'});},{times:1});
    await dialog.getByRole('button',{name:'Save template',exact:true}).click();await expect(dialog.getByRole('button',{name:'Check status',exact:true})).toBeVisible();
    await expect(other.getByRole('button',{name:'Check status',exact:true})).toBeVisible();await expect(other.getByRole('button',{name:'Save template',exact:true})).toHaveCount(0);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(dialog.getByText('Template saved',{exact:true})).toBeVisible();expect(posts).toBe(1);
    expect((h.service.database.prepare('SELECT count(*) AS n FROM templates WHERE member_id=?').get(h.accounts.owner) as {n:number}).n).toBe(1);
    await second.close();
  } finally {await h.close();}
});

test('@10-05 saves independently owned required images through immutable staging', async ({browser,baseURL}) => {
  const h=await setupTemplateRecovery(browser,baseURL!);
  try {
    const page=h.pages.owner;
    await publishProofTemplate(page,h.boardId);await insertPersonalTemplate(page);await expect(page.getByRole('status').filter({hasText:/Template (inserted|placed)/})).toBeVisible();
    await page.locator('affine-edgeless-root').evaluate(element => (element as HTMLElement & {gfx:GfxController}).gfx.selection.set({elements:[],editing:false}));
    const before=await templateGraph(page);await page.getByRole('button', { name: 'Templates', exact: true }).click();
    await page.getByRole('button',{name:'Save as template',exact:true}).click();
    const dialog=page.getByRole('dialog',{name:'Save board as template'});await expect(dialog.getByRole('button',{name:'Save template',exact:true})).toBeEnabled();
    await dialog.getByLabel('Template name',{exact:true}).fill('Synthetic independently owned capture');
    const staged=page.waitForResponse(response => response.url().endsWith('/api/templates/stages') && response.request().method()==='POST');
    await dialog.getByRole('button',{name:'Save template',exact:true}).click();expect((await staged).status()).toBe(201);
    await expect(dialog.getByText('Template saved',{exact:true})).toBeVisible();
    expect((await templateGraph(page)).blocks).toEqual(before.blocks);
    const assets=h.service.database.prepare('SELECT blob_key,hash,length(bytes) AS size FROM template_blobs WHERE template_id=(SELECT id FROM templates WHERE name=?)').all('Synthetic independently owned capture') as {blob_key:string;hash:string;size:number}[];
    expect(assets).toHaveLength(2);expect(assets.every(asset => asset.size>0 && asset.blob_key===asset.hash)).toBe(true);
    expect((h.service.database.prepare('SELECT count(*) AS n FROM template_stages').get() as {n:number}).n).toBe(0);
  } finally {await h.close();}
});
