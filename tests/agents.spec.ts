import { createHash, randomUUID } from 'node:crypto';
import { expect, test } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';
import { doubleClickMockup } from './mockups-fixtures';
import { templateGraph } from './templates-fixtures';
import { accessIdentityLabels } from './access-fixtures';
import type { Page } from '@playwright/test';

const registration={id:'studio',name:'Sketch partner',redirect:'https://agent.example.org/return'};
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const verifier='v'.repeat(50);
const auth=(origin:string)=>'/auth/mcp/authorize?'+new URLSearchParams({
  response_type:'code',client_id:registration.id,redirect_uri:registration.redirect,resource:origin+'/api/mcp',
  state:'test-state',code_challenge_method:'S256',code_challenge:createHash('sha256').update(verifier).digest('base64url')
});
async function connect(page:Page,origin:string,boardId:string,signIn=false) {
  await page.route(registration.redirect+'*',route=>route.fulfill({contentType:'text/plain',body:'Registered client'}));
  await page.goto(origin+auth(origin));
  if (signIn) await page.getByRole('link',{name:accessIdentityLabels.owner,exact:true}).click();
  await expect(page.getByRole('heading',{name:'Connect Sketch partner'})).toBeVisible();
  await expect(button(page,'Allow access')).toBeDisabled();
  await page.getByLabel('Board to share').selectOption(boardId);
  expect(await page.locator('.agent-surface').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  await page.screenshot({path:test.info().outputPath('consent.png')});
  await button(page,'Allow access').click();
  await page.waitForURL(registration.redirect+'*');
  const params=new URL(page.url()).searchParams;
  expect(params.get('state')).toBe('test-state');
  const exchange=await page.request.post(origin+'/auth/mcp/token',{form:{
    grant_type:'authorization_code',client_id:registration.id,redirect_uri:registration.redirect,
    resource:origin+'/api/mcp',code:params.get('code')!,code_verifier:verifier
  }});
  expect(exchange.status()).toBe(200);
  return (await exchange.json()).access_token as string;
}
async function elements(page:Page) {
  const surface=Object.values((await templateGraph(page)).blocks).find(b=>b['sys:flavour']==='affine:surface');
  return surface?.['prop:elements']?.value??{};
}
test('consent delegates one board, native edits sync, review, undo and revoke',async({browser,baseURL},testInfo)=>{
  const board=await setupFollowBoard(browser,baseURL!,['owner','editor','viewer'],JSON.stringify([registration]));
  try {
    const {owner,editor,viewer}=board.pages;
    const {origin}=board.service;
    await owner.locator('.board-account summary').click();
    await button(owner,'Agent access').click({timeout:5000});
    await button(owner,'Enable agents').click();
    await expect(button(owner,'Disable agents')).toBeVisible();
    await owner.keyboard.press('Escape');
    await expect(owner.locator('.board-account summary')).toBeFocused();
    const consent=await board.contexts.editor.newPage();
    await consent.setViewportSize({width:390,height:750});
    const token=await connect(consent,origin,board.boardId);
    await consent.close();
    const rpc=async(name:string,args={})=>fetch(origin+'/api/mcp',{method:'POST',
      headers:{Authorization:'Bearer '+token,'content-type':'application/json',accept:'application/json, text/event-stream','mcp-protocol-version':'2025-11-25'},
      body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})});
    const call=async(name:string,args={})=>{
      const response=await rpc(name,args);
      expect(response.status).toBe(200);
      const result=(await response.json()).result;
      expect(result.isError,result.content[0].text).toBe(false);
      return JSON.parse(result.content[0].text);
    };
    const initial=await call('read_canvas');
    const {ids}=await call('edit_canvas',{revision:initial.revision,operationId:randomUUID(),changes:[
      {kind:'action',bounds:[120,350,170,70],text:'Check order'},
      {kind:'decision',bounds:[400,335,180,100],text:'Ready?'},
      {kind:'link',source:0,target:1,text:'Review'},
      {kind:'mindmap',bounds:[70,570,170,60],text:'Order',topics:['Collect','Deliver']}
    ]});
    await expect.poll(async()=> (await elements(viewer))[ids[0]]?.text).toBe('Check order');
    await expect.poll(async()=> (await elements(editor))[ids[3]]?.type).toBe('mindmap');
    await expect(viewer.getByRole('button',{name:/Sketch partner/})).toBeVisible();
    await viewer.getByRole('button',{name:/Sketch partner/}).click();
    await expect(button(viewer,'Disconnect')).toHaveCount(0);
    await viewer.keyboard.press('Escape');
    await owner.reload();
    await expect(owner.locator('affine-edgeless-root')).toBeVisible();
    await expect.poll(async()=> (await elements(owner))[ids[2]]?.source.id).toBe(ids[0]);
    await owner.screenshot({path:testInfo.outputPath('native.png')});
    await doubleClickMockup(owner,ids[1]);
    await expect(owner.locator('edgeless-shape-text-editor [contenteditable="true"]')).toBeFocused();
    await owner.keyboard.press('ControlOrMeta+a');
    await owner.keyboard.insertText('Approved?');
    await owner.keyboard.press('Escape');
    await expect.poll(async()=> (await elements(viewer))[ids[1]]?.text).toBe('Approved?');
    const revision=(await call('read_canvas')).revision;
    await call('request_deletion',{revision,operationId:randomUUID(),ids:[ids[0]]});
    await editor.setViewportSize({width:390,height:690});
    await button(editor,'Review deletion').click();
    const dialog=editor.getByRole('dialog',{name:'Agent access'});
    await expect(dialog.getByText('Check order',{exact:true})).toBeVisible();
    await expect(dialog.getByText('Review',{exact:true})).toBeVisible();
    await expect(dialog.getByText('Check order → Approved?',{exact:true})).toBeVisible();
    expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
    await editor.screenshot({path:testInfo.outputPath('review.png')});
    await button(editor,'Delete 2 objects').click();
    await expect.poll(async()=> (await elements(owner))[ids[0]]).toBeUndefined();
    await button(editor,'Undo change').click();
    await expect.poll(async()=> (await elements(owner))[ids[0]]?.text).toBe('Check order');
    await button(editor,'Disconnect').click();
    await expect(button(editor,'Disconnect')).toHaveCount(0);
    expect((await rpc('read_canvas')).status).toBe(401);
  } finally { await board.close(); }
});

test('browser sign-in returns to explicit consent and owner disable invalidates the token',async({browser,baseURL})=>{
  const board=await setupFollowBoard(browser,baseURL!,['owner'],JSON.stringify([registration]));
  const fresh=await browser.newContext();
  try {
    const page=board.pages.owner;
    await page.locator('.board-account summary').click();
    await button(page,'Agent access').click({timeout:5000});
    await button(page,'Enable agents').click();
    await expect(button(page,'Disable agents')).toBeVisible();
    const token=await connect(await fresh.newPage(),board.service.origin,board.boardId,true);
    await button(page,'Disable agents').click();
    await expect(button(page,'Enable agents')).toBeVisible();
    expect((await fetch(board.service.origin+'/api/mcp',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:'{}'})).status).toBe(401);
  } finally { await fresh.close(); await board.close(); }
});
