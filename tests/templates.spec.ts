import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { setupTemplateRecovery, templateGraph } from './templates-fixtures';

test('@10-05 saves reviewed whole-board content with a frozen preview and private identity', async ({browser,baseURL}) => {
  const h = await setupTemplateRecovery(browser,baseURL!);
  try {
    const page=h.pages.owner; const before=await templateGraph(page);
    await expect(page.getByRole('button',{name:'Save as template',exact:true})).toBeVisible();
    await page.getByRole('button',{name:'Save as template',exact:true}).click();
    const dialog=page.getByRole('dialog',{name:'Save board as template'});
    await expect(dialog.getByText(/^Whole board: \d+ objects/)).toBeVisible();
    await expect(dialog.getByRole('button',{name:'Save template',exact:true})).toBeEnabled();
    await expect(dialog.getByRole('img',{name:/Captured template preview/})).toBeVisible();
    await dialog.getByLabel('Template name',{exact:true}).fill('Synthetic saved exercise');
    await dialog.getByRole('button',{name:'Save template',exact:true}).click();
    await expect(dialog.getByText('Template saved',{exact:true})).toBeVisible();
    await expect(dialog.getByRole('button',{name:'Open My templates'})).toBeVisible();
    expect((await templateGraph(page)).blocks).toEqual(before.blocks);
    const rows=h.service.database.prepare('SELECT id,name,content_json FROM templates WHERE member_id=?').all(h.accounts.owner) as {id:string;name:string;content_json:string}[];
    expect(rows).toHaveLength(1);expect(rows[0]!.name).toBe('Synthetic saved exercise');
    const denied=await h.contexts.editor.request.get('/api/templates/'+rows[0]!.id);expect(denied.status()).toBe(404);
  } finally {await h.close();}
});

test('@10-05 requires omission review and keeps invalid and composing names editable', async ({browser,baseURL}) => {
  const h=await setupTemplateRecovery(browser,baseURL!);
  try {
    const page=h.pages.owner;
    await page.locator('affine-edgeless-root').evaluate((element,ids) => {
      const gfx=(element as HTMLElement & {gfx:GfxController}).gfx;
      const connector=gfx.surface!.addElement({type:'connector',source:{id:ids[0]},target:{id:ids[1]},stroke:'#171126',strokeWidth:2});
      gfx.selection.set({elements:[ids[0]!,connector],editing:false});
    },h.shapeIds);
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
    await name.press('Escape');await expect(dialog).toHaveCount(0);await expect(page.getByRole('button',{name:'Save as template',exact:true})).toBeFocused();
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
    await page.getByRole('button',{name:'Save as template',exact:true}).click();
    let dialog=page.getByRole('dialog',{name:'Save board as template'});
    await dialog.getByLabel('Template name',{exact:true}).fill('Original frozen intent');await dialog.getByRole('button',{name:'Save template',exact:true}).click();
    await expect(dialog.getByRole('button',{name:'Check status',exact:true})).toBeVisible();
    await expect(dialog.getByLabel('Template name',{exact:true})).toBeDisabled();await expect(dialog.getByRole('button',{name:'Discard template draft',exact:true})).toBeDisabled();
    await dialog.press('Escape');await expect(dialog).toBeVisible();
    await page.reload();await expect(page.locator('affine-edgeless-root')).toBeVisible();
    await page.getByRole('button',{name:'Save as template',exact:true}).click();dialog=page.getByRole('dialog',{name:'Save board as template'});
    await expect(dialog.getByRole('button',{name:'Check status',exact:true})).toBeVisible();
    await dialog.getByRole('button',{name:'Check status',exact:true}).click();await expect(dialog.getByText('Template saved',{exact:true})).toBeVisible();
    expect(posts).toBe(1);
  } finally {await h.close();}
});
