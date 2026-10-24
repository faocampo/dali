import { randomUUID } from 'node:crypto';
import type { Browser, Page } from '@playwright/test';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { createIdentityContexts } from './access-fixtures';
import { createDurabilityService } from './durability-fixtures';
import { seedCollaborationShapes } from './collaboration-fixtures';
import { openDatabase } from '../server/storage/database';
import { readRecoveryEpoch } from '../server/storage/recovery-state';

async function fixture(browser: Browser, origin: string, width = 1440) {
 const service = await createDurabilityService(origin); const database = openDatabase(service.databasePath); const identities = await createIdentityContexts(browser, service.origin);
 const context = identities.contexts.owner; const page = context.pages()[0]!;
 page.setDefaultTimeout(10000);
 const accountId = (await (await context.request.get('/api/session')).json()).accountId;
 const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': accountId, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(database) };
 const board = await (await context.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic comment accessibility' } })).json();
 const [shape, other] = await seedCollaborationShapes(page, database, board.summary.id);
 await page.setViewportSize({ width, height: 800 }); await page.goto(`/?board=${board.summary.id}`); await expect(page.locator('affine-edgeless-root')).toBeVisible();
 const open = async () => {
  await page.locator('affine-edgeless-root').evaluate((element, id) => { (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: [id], editing: false }); }, shape!);
  await page.locator('.comment-entry').click();
 };
 return { page, context, database, identities, service, board, accountId, headers, shape: shape!, other: other!, open,
  async close() { await identities.close(); database.close(); await service.close(); } };
}
async function reachable(page: Page) {
 const panel = page.getByRole('dialog', { name: 'Comments', exact: true });
 await expect(panel).toBeVisible();
 const close = await panel.getByRole('button', { name: 'Close comments', exact: true }).boundingBox();
 const footer = await panel.locator('footer').boundingBox(); const viewport = page.viewportSize()!;
 expect(close!.x).toBeGreaterThanOrEqual(0); expect(close!.y).toBeGreaterThanOrEqual(0); expect(close!.x+close!.width).toBeLessThanOrEqual(viewport.width);
 expect(footer!.y+footer!.height).toBeLessThanOrEqual(viewport.height-15); expect(footer!.y).toBeGreaterThan(close!.y);
 expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
 return panel;
}
for (const width of [320, 390, 767, 768, 1440]) test(`@07-07-01 responsive ${width}px preserves header history composer and modal boundary`, async ({ browser, baseURL }) => {
 const f = await fixture(browser, baseURL!, width);
 try {
  await f.open(); const panel = await reachable(f.page); await expect(panel).toHaveAttribute('aria-modal', String(width < 768));
  expect(await panel.evaluate(element => element.matches(':modal'))).toBe(width < 768);
  const rect = (await panel.boundingBox())!; expect(Math.round(rect.width)).toBe(Math.min(360,width-32)); expect(Math.round(width-rect.x-rect.width)).toBe(16);
  await expect(panel.getByText('No comments yet', { exact:true })).toBeVisible();
  const composer = panel.getByRole('textbox', { name:'Write a comment', exact:true }); await composer.fill(' \n '); await expect(panel.getByRole('button', { name:'Send comment', exact:true })).toBeDisabled();
  await composer.fill(Array.from({length:20}, (_,index)=>`Synthetic line ${index}`).join('\n'));
  await expect.poll(async()=>Math.round((await composer.boundingBox())!.height)).toBe(160);
  expect(await composer.evaluate(element => element.scrollHeight > element.clientHeight)).toBe(true);
  expect(await composer.evaluate(element => getComputedStyle(element).fontSize)).toBe('16px'); expect(await panel.locator('h2').evaluate(element => getComputedStyle(element).fontSize)).toBe('20px');
  const long = 'Synthetic multiline\nhttps://example.org/'+'long'.repeat(130); await composer.fill(long); await panel.getByRole('button', { name:'Send comment', exact:true }).click(); await expect(panel.getByTestId('comment-message')).toHaveText(long);
  expect(await panel.getByRole('link').evaluate(element => getComputedStyle(element).textDecorationLine)).toContain('underline');
  const footer = await panel.locator('footer').boundingBox(); const history = await panel.locator('.comments-history').boundingBox(); expect(history!.y+history!.height).toBeLessThanOrEqual(footer!.y+1);
  await reachable(f.page); expect(await panel.locator('button').evaluateAll(elements => elements.every(element=>{const b=element.getBoundingClientRect();return b.width>=44&&b.height>=44;}))).toBe(true);
  if (width === 320 || width === 1440) await f.page.screenshot({ path: `.gsd/07-07-01-${width}.png` });
  await f.page.locator('editor-host').focus();
  expect(await panel.evaluate(element => element.contains(document.activeElement))).toBe(width < 768);
  if (width < 768) { await f.page.setViewportSize({ width, height:450 }); await reachable(f.page); }
 } finally { await f.close(); }
});

test('@07-07-01 narrow offline saved draft remains reachable', async ({ browser, baseURL }) => {
 const f = await fixture(browser, baseURL!, 320);
 try {
  await f.open(); const composer = f.page.getByRole('textbox', { name: 'Write a comment', exact: true });
  await composer.fill('Synthetic offline draft'); await expect(f.page.getByText('Saved on this device', { exact: true })).toBeVisible();
  await f.context.setOffline(true);
  await expect(f.page.getByText('You’re offline. Your draft is saved on this device. Send it when you reconnect.', { exact: true })).toBeVisible();
  await expect(f.page.getByRole('button', { name: 'Send comment', exact: true })).toBeDisabled(); await reachable(f.page);
  await composer.fill('Synthetic offline draft continued'); await expect(f.page.getByText('Saved on this device', { exact: true })).toBeVisible();
  await expect(composer).toHaveValue('Synthetic offline draft continued');
 } finally {
  await f.context.setOffline(false);
  expect(f.identities.runtimeErrors.every(error => error === 'owner: Failed to load resource: net::ERR_INTERNET_DISCONNECTED'), 'only explicitly injected offline diagnostics').toBe(true);
  f.identities.runtimeErrors.length = 0; await f.close();
 }
});

test('@07-07-01 narrow loading error partial resolved and pending states stay reachable', async ({ browser, baseURL }) => {
 const f = await fixture(browser, baseURL!, 320); let release = () => {};
 try {
  let fail = true; const held = new Promise<void>(done => { release=done; });
  await f.page.route(`**/comments/${f.shape}?**`, async route => { if (fail) { await held; return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({messages:null})}); } return route.continue(); });
  await f.open(); await expect(f.page.getByText('Loading comments…', {exact:true})).toBeVisible(); await reachable(f.page); release();
  await expect(f.page.getByRole('alert')).toHaveText('Comments could not be loaded. Try again.'); fail=false; await f.page.getByRole('button', {name:'Try again',exact:true}).click();
  await expect(f.page.getByText('No comments yet',{exact:true})).toBeVisible(); await f.page.getByRole('textbox',{name:'Write a comment',exact:true}).fill('Synthetic acknowledged message'); await f.page.getByRole('button',{name:'Send comment',exact:true}).click(); await expect(f.page.getByTestId('comment-message')).toHaveCount(1);
  await f.page.getByRole('button',{name:'Resolve thread',exact:true}).click(); await expect(f.page.getByText('This conversation is resolved. Reopen it to reply.',{exact:true})).toBeVisible(); await reachable(f.page);
  await f.page.getByRole('button',{name:'Close comments',exact:true}).click(); await f.open(); await expect(f.page.getByText('This conversation is resolved. Choose Show resolved to read it.',{exact:true})).toBeVisible();
  await f.page.getByRole('button',{name:'Show resolved',exact:true}).click(); await f.page.getByRole('button',{name:'Reopen thread',exact:true}).click();
  await expect(f.page.getByText('Thread reopened', { exact: true })).toBeVisible();
  const row = f.database.prepare('SELECT thread_id,origin_author_json,created_at FROM comment_messages').get() as {thread_id:string;origin_author_json:string;created_at:number};
  for(let sequence=2;sequence<=101;sequence++) f.database.prepare('INSERT INTO comment_messages(id,thread_id,sequence,body,origin_author_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').run(randomUUID(),row.thread_id,sequence,'Synthetic long history '+sequence,row.origin_author_json,row.created_at+sequence,row.created_at+sequence);
  await f.page.reload(); await f.open(); await expect(f.page.getByTestId('comment-message')).toHaveCount(100);
  await f.page.route('**/comments/*?**cursor=*', route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({messages:null})}));
  await f.page.getByRole('button',{name:'Load more comments',exact:true}).click(); await expect(f.page.getByRole('alert')).toHaveText('Some comments could not be loaded. Try again to load the rest.'); await reachable(f.page);
  const pending = new Promise<void>(done=>{release=done;}); await f.page.route(`**/comments/${f.shape}/operations`, async route=>{ await pending; await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({})}); });
  await f.page.getByRole('textbox',{name:'Write a reply',exact:true}).fill('Synthetic uncertain text'); await f.page.getByRole('button',{name:'Send reply',exact:true}).click(); await expect(f.page.getByText('Sending…',{exact:true})).toBeVisible(); await reachable(f.page); release();
  await expect(f.page.getByText('Checking whether your comment was sent. Choose Check again before retrying.',{exact:true})).toBeVisible(); await expect(f.page.getByRole('button',{name:'Check again',exact:true})).toBeVisible(); await reachable(f.page);
 } catch (error) { console.error('Primary comment state-flow failure:', error); throw error; }
 finally { release(); await f.close(); }
});
