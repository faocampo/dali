import type { Page } from '@playwright/test';
import type { EditorHost } from '@blocksuite/affine/std';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import type { ConnectorElementModel, ShapeElementModel } from '@blocksuite/affine/model';
import { expect, test } from './fixtures';
import { pasteClipboard, prepareClipboard } from './clipboard-route';
import { assertLifetimeAcknowledged } from './templates-fixtures';

const graph = (page: Page, includePlain = false) => page.locator('affine-edgeless-root').evaluate((element, includePlain) => {
  const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
  const rect = element.getBoundingClientRect();
  return gfx.layer.canvasElements.flatMap(candidate => {
    const n = candidate as ShapeElementModel | ConnectorElementModel, role = n.yMap.get('daliDiagramRole');
    if (typeof role !== 'string' && (!includePlain || n.type !== 'shape')) return [];
    const [cx,cy] = gfx.viewport.toViewCoord(n.x+n.w/2,n.y+n.h/2);
    return [{id:n.id,role: typeof role === 'string' ? role : 'ordinary',label:n.text?.toString() ?? '',owner:n.yMap.get('daliDiagramOwner') as string|undefined,
      selected:gfx.selection.selectedIds.includes(n.id), x:n.x,y:n.y,w:n.w,h:n.h,zoom:gfx.viewport.zoom,cx:rect.x+cx,cy:rect.y+cy,
      source:'source' in n?n.source.id:undefined,target:'target' in n?n.target.id:undefined}];
  });
},includePlain);
async function example(page: Page, family: string, name: string) {
  await page.goto('/');
  await page.getByRole('button',{name:'Diagrams',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'Diagrams',exact:true});
  await dialog.getByRole('tab',{name:family,exact:true}).click();
  await dialog.getByRole('button',{name:'Preview '+name,exact:true}).click();
  await dialog.getByRole('button',{name:'Insert example',exact:true}).click();
  await expect(dialog).toBeHidden();
  await expect.poll(async () => (await graph(page)).length).toBeGreaterThan(2);
  await page.getByRole('button',{name:'Fit to screen',exact:true}).click();
  await page.mouse.click(103,145);
  await expect.poll(async () => (await graph(page)).filter(n => n.selected).length).toBe(0);
}
const side = (page:Page) => page.locator('edgeless-auto-complete .edgeless-auto-complete-arrow-wrapper:not(.mindmap) .edgeless-auto-complete-arrow').first();
test('drawing and dropping ordinary shapes into lanes preserves ownership and moves their contents', async ({page}) => {
  await example(page, 'Swimlanes', 'Design handoff');
  const lanes = (await graph(page)).filter(n => n.role === 'lane').sort((a,b) => a.y - b.y);
  const first = lanes[0]!, second = lanes[1]!;
  await page.getByRole('button', {name:'Shapes', exact:true}).click();
  await page.getByRole('dialog', {name:'Shapes palette'}).getByRole('button', {name:'Square / rectangle', exact:true}).click();
  await page.mouse.move(first.cx + 20, first.cy);
  await page.mouse.down(); await page.mouse.move(first.cx + 64, first.cy + 30, {steps:6});
  await expect(page.locator('.diagram-gesture-preview rect')).toBeVisible();
  await page.mouse.up();
  const square = async () => (await graph(page,true)).find(n => n.role === 'ordinary');
  await expect.poll(async () => (await square())?.owner).toBe(first.id);
  await page.getByRole('button',{name:'Select',exact:true}).click();
  const before = (await square())!;
  await select(page, first.id);
  await confirmedEdit(page,[first.id,before.id],() => page.keyboard.press('Shift+ArrowRight'));
  await expect.poll(async () => (await square())!.x).toBeCloseTo(before.x + 10, 2);
  await page.getByRole('button', {name:'Undo',exact:true}).click();
  await expect.poll(async () => (await square())!.x).toBeCloseTo(before.x, 2);
  const start = (await square())!;
  await page.mouse.move(start.cx,start.cy); await page.mouse.down();
  await page.mouse.move(second.cx,second.cy,{steps:8});
  await expect(page.locator('.diagram-gesture-preview rect')).toHaveCount(2);
  await page.mouse.up();
  await expect.poll(async () => (await square())!.owner).toBe(second.id);
  await assertLifetimeAcknowledged(page);
  await page.reload();
  await expect.poll(async () => (await square())?.owner).toBe(second.id);
});
test('placing a compound palette symbol highlights its lane and saves both levels of ownership', async ({page}) => {
  await example(page, 'Swimlanes', 'Design handoff');
  const lane = (await graph(page)).find(n => n.label === 'Design')!;
  await page.getByRole('button',{name:'Diagrams',exact:true}).click();
  const dialog = page.getByRole('dialog',{name:'Diagrams',exact:true});
  await dialog.getByRole('tab',{name:'Sequence',exact:true}).click();
  await dialog.getByRole('button',{name:'Preview Participant',exact:true}).click();
  await dialog.getByRole('button',{name:'Choose symbol',exact:true}).click();
  await page.mouse.move(lane.cx,lane.cy);
  await expect(page.locator('.diagram-placement .diagram-target')).toBeVisible();
  await page.mouse.click(lane.cx,lane.cy);
  await expect.poll(async () => (await graph(page)).find(n => n.role === 'participant')?.owner).toBe(lane.id);
  await assertLifetimeAcknowledged(page);
  const rows = await graph(page), root = rows.find(n => n.role === 'participant')!, line = rows.find(n => n.owner === root.id)!;
  expect(line.role).toBe('lifeline');
  await selectObjects(page,[lane.id]);
  await confirmedEdit(page,[lane.id,root.id,line.id],() => page.keyboard.press('Shift+ArrowRight'));
  await expect.poll(async () => (await graph(page)).find(n => n.id === line.id)?.x).toBeCloseTo(line.x+10,2);
  await page.reload();
  await expect.poll(async () => (await graph(page)).find(n => n.id === root.id)?.owner).toBe(lane.id);
});
test('duplicating and pasting a native square use their actual destination lanes', async ({page,context,browserName,expectErrors}, info) => {
  await prepareClipboard(page,context,browserName,info,expectErrors);
  await example(page, 'Swimlanes', 'Design handoff');
  const lanes = (await graph(page)).filter(n => n.role === 'lane').sort((a,b) => a.y-b.y);
  const first = lanes[0]!, second = lanes[1]!;
  await page.getByRole('button',{name:'Shapes',exact:true}).click();
  await page.getByRole('dialog',{name:'Shapes palette'}).getByRole('button',{name:'Square / rectangle',exact:true}).click();
  await page.mouse.move(first.cx,first.cy);
  await page.mouse.down(); await page.mouse.move(first.cx + 34, first.cy + 30, {steps:5}); await page.mouse.up();
  const squares = async () => (await graph(page,true)).filter(n => n.role === 'ordinary');
  await expect.poll(async () => (await squares()).map(n => n.owner)).toEqual([first.id]);
  const source = (await squares())[0]!;
  await selectObjects(page,[source.id]);
  await page.keyboard.press('ControlOrMeta+d');
  await expect.poll(async () => (await squares()).map(n => n.owner)).toEqual([first.id,first.id]);
  await assertLifetimeAcknowledged(page);
  await page.getByRole('button',{name:'Fit to screen',exact:true}).click();
  const target = (await graph(page)).find(n => n.id === second.id)!;
  const originals = (await squares()).map(n => n.id);
  let added = 0;
  for (const ids of [[source.id],originals]) {
    await selectObjects(page,ids);
    await page.keyboard.press('ControlOrMeta+c');
    await expect.poll(() => page.locator('editor-host').evaluate(async el => {
      const item = (await navigator.clipboard.read()).find(item => item.types.includes('text/html'));
      if (!item) return [];
      const transfer = new DataTransfer();
      try { transfer.setData('text/html',await (await item.getType('text/html')).text()); }
      catch (error) {
        // Chromium invalidates a previous item when the new native copy completes.
        if (error instanceof DOMException && error.name === 'InvalidStateError') return [];
        throw error;
      }
      const clipboard = (el as EditorHost).std.clipboard.readFromClipboard(transfer);
      const surface = clipboard['blocksuite/surface'];
      return surface ? JSON.parse(surface).snapshot.map((row:{id:string}) => row.id).sort() : [];
    })).toEqual([...ids].sort());
    await page.mouse.move(target.cx,target.cy,{steps:4});
    await pasteClipboard(page,browserName);
    added += ids.length;
    await expect.poll(async () => (await squares()).filter(n => n.owner === second.id).length).toBe(added);
    await assertLifetimeAcknowledged(page);
  }
  await page.reload();
  await expect.poll(async () => (await squares()).map(n => n.owner).sort()).toEqual([first.id,first.id,second.id,second.id,second.id].sort());
});
test('a native side-arrow copy joins its destination lane', async ({page}) => {
  await example(page, 'Swimlanes', 'Design handoff');
  const lanes = (await graph(page)).filter(n => n.role === 'lane').sort((a,b) => a.y - b.y);
  const first = lanes[0]!, second = lanes[1]!;
  await page.getByRole('button',{name:'Shapes',exact:true}).click();
  await page.getByRole('dialog',{name:'Shapes palette'}).getByRole('button',{name:'Square / rectangle',exact:true}).click();
  await page.mouse.move(first.cx,first.cy);
  await page.mouse.down(); await page.mouse.move(first.cx + 34, first.cy + 30, {steps:5}); await page.mouse.up();
  const squares = async () => (await graph(page,true)).filter(n => n.role === 'ordinary');
  await expect.poll(async () => (await squares()).map(n => n.owner)).toEqual([first.id]);
  const source = (await squares())[0]!;
  await selectObjects(page, [source.id]);
  await page.locator('edgeless-auto-complete .edgeless-auto-complete-arrow-wrapper:not(.mindmap) .edgeless-auto-complete-arrow').nth(1).click();
  await expect.poll(async () => (await squares()).find(n => n.id !== source.id)?.owner).toBe(second.id);
  await assertLifetimeAcknowledged(page);
});
test('lane titles have a distinct band and the canvas plus inserts a row below the selected lane', async ({ page }, info) => {
  await example(page, 'Swimlanes', 'Design handoff');
  const before = await graph(page);
  const design = before.find(item => item.label === 'Design')!;
  const engineering = before.find(item => item.label === 'Engineering')!;
  const implement = before.find(item => item.label === 'Implement')!;
  const screenshot = await page.screenshot({ path: info.outputPath('swimlane-title-bands.png'), scale: 'css' });
  const colors = await page.evaluate(async ({ image, x, headerY, bodyY }) => {
    const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + image)).blob());
    const surface = document.createElement('canvas');
    surface.width = bmp.width; surface.height = bmp.height;
    const ctx = surface.getContext('2d')!;
    ctx.drawImage(bmp, 0, 0);
    const red = (y: number) => ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data[0]!;
    bmp.close();
    return [red(headerY), red(bodyY)];
  }, { image: screenshot.toString('base64'), x: design.cx + design.w * .25 * design.zoom,
    headerY: design.cy + (12 - design.h / 2) * design.zoom, bodyY: design.cy });
  expect(colors[1]! - colors[0]!, 'title is visibly separated from the lane body').toBeGreaterThan(8);
  await select(page, design.id);
  const add = page.getByRole('button', { name: 'Add lane below' });
  await expect(add).toBeVisible();
  await add.focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await graph(page)).filter(item => item.role === 'lane').length).toBe(3);
  const rows = await graph(page);
  const added = rows.find(item => item.label === 'New lane')!;
  expect(added.selected).toBe(true);
  expect(added.x).toBe(design.x);
  expect(added.y).toBe(design.y + design.h + 4);
  const shifted = rows.find(item => item.id === engineering.id)!;
  expect(shifted.y).toBe(added.y + added.h + 4);
  expect(rows.find(item => item.id === implement.id)!.y - implement.y).toBe(shifted.y - engineering.y);
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect.poll(async () => (await graph(page)).filter(item => item.role === 'lane').length).toBe(2);
  expect((await graph(page)).find(item => item.id === implement.id)?.y).toBe(implement.y);
});
async function select(page:Page, id:string) {
  const n=(await graph(page)).find(item=>item.id===id)!;
  const x = n.role === 'lane' ? n.cx-(n.w/2-28)*n.zoom : n.cx, y = n.role === 'lane' ? n.cy-(n.h/2-10)*n.zoom : n.cy;
  await page.mouse.click(x,y);
  await expect.poll(async()=> (await graph(page)).filter(item=>item.selected).map(item=>item.id)).toEqual([id]);
}
test('diagram side handle highlights a target and commits an attached arrow, while a blank drop cancels',async ({page}) => {
  await example(page,'Product flow','Request approval');
  const initial=await graph(page), source=initial.find(n=>n.label==='Start')!, target=initial.find(n=>n.label==='Complete')!;
  await select(page,source.id);
  await side(page).hover(); await page.mouse.down(); await page.mouse.move(112,160,{steps:5}); await page.mouse.up();
  expect((await graph(page)).length).toBe(initial.length);
  await side(page).hover(); await page.mouse.down(); await page.mouse.move(target.cx,target.cy,{steps:12});
  await expect(page.locator('.diagram-gesture-preview rect')).toHaveCount(1);
  await page.mouse.up();
  await expect.poll(async()=> (await graph(page)).filter(n=>n.source===source.id && n.target===target.id).map(n=>n.label)).toEqual(['Flow']);
  const history = async (name: 'Undo' | 'Redo') => {
    const authorization = page.waitForResponse(response => response.url().endsWith('/live/history'));
    const committed = page.waitForResponse(async response =>
      response.url().endsWith('/push') && response.request().headers()['x-dali-reservation'] === (await authorization).request().postDataJSON().token);
    await page.getByRole('button',{name,exact:true}).click();
    expect((await authorization).ok()).toBe(true);
    expect((await committed).status()).toBe(200);
  };
  await history('Undo');
  await expect.poll(async()=> (await graph(page)).length).toBe(initial.length);
  await history('Redo');
  await expect.poll(async()=> (await graph(page)).filter(n=>n.source===source.id && n.target===target.id).map(n=>n.label)).toEqual(['Flow']);
});
test('dragging a sequence participant carries its lifeline and preserves both message levels',async ({page}) => {
  await example(page,'Sequence','Client and service');
  const initial=await graph(page), client=initial.find(n=>n.label==='Client')!, lifeline=initial.find(n=>n.owner===client.id)!;
  await page.mouse.move(client.cx,client.cy); await page.mouse.down(); await page.mouse.move(client.cx+45,client.cy,{steps:8}); await page.mouse.up();
  await expect.poll(async()=> (await graph(page)).find(n=>n.id===client.id)!.x).toBeGreaterThan(client.x+5);
  const after=await graph(page), delta=after.find(n=>n.id===client.id)!.x-client.x;
  expect(after.find(n=>n.id===lifeline.id)!.x-lifeline.x).toBeCloseTo(delta,3);
  for(const edge of initial.filter(n=>n.source)) {
    const updated=after.find(n=>n.id===edge.id)!;
    expect([updated.source,updated.target,updated.label]).toEqual([edge.source,edge.target,edge.label]);
    expect(updated.y).toBeCloseTo(edge.y,1);
  }
});
test('native activity drop reassigns its lane and Delete requests an explicit disposition before Undo',async ({page}) => {
  await example(page,'Swimlanes','Design handoff');
  const initial=await graph(page), activity=initial.find(n=>n.label==='Draft')!, dest=initial.find(n=>n.label==='Engineering')!;
  await page.mouse.move(activity.cx,activity.cy); await page.mouse.down(); await page.mouse.move(activity.cx,dest.cy,{steps:10}); await page.mouse.up();
  await expect.poll(async()=> (await graph(page)).find(n=>n.id===activity.id)?.owner).toBe(dest.id);
  await select(page,dest.id);
  await page.keyboard.press('Delete');
  const confirm=page.getByRole('dialog',{name:/Remove Engineering/});
  await expect(confirm.getByRole('button',{name:'Keep lane'})).toBeFocused();
  await confirm.getByRole('radio',{name:'Keep activities on canvas'}).check();
  await confirm.getByRole('button',{name:'Remove lane',exact:true}).click();
  await expect.poll(async()=> (await graph(page)).find(n=>n.id===dest.id)).toBeUndefined();
  expect((await graph(page)).find(n=>n.id===activity.id)?.owner).toBeUndefined();
  await expect(confirm).toBeHidden();
  await expect(page.getByRole('dialog', { name: 'Diagrams', exact: true })).toBeHidden();
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  await expect.poll(async()=> (await graph(page)).find(n=>n.id===activity.id)?.owner).toBe(dest.id);
  expect((await graph(page)).some(n=>n.id===dest.id)).toBe(true);
});
test('dragging either connector endpoint preserves its identity and label, including after an empty drop', async ({ page }) => {
  await example(page,'Product flow','Request approval');
  const initial = await graph(page);
  const edge = initial.find(n => n.label === 'Yes')!, newSource = initial.find(n => n.label === 'Review request')!;
  const newTarget = initial.find(n => n.label === 'Revise')!;
  await page.getByRole('button',{name:'Diagrams',exact:true}).click();
  const panel = page.getByRole('dialog',{name:'Diagrams',exact:true});
  await panel.getByRole('button',{name:'Properties',exact:true}).click();
  await panel.getByLabel('Diagram object',{exact:true}).selectOption(edge.id);
  await panel.getByRole('button',{name:/Close/}).click();
  const moveEnd = async (part: 'start' | 'end', position: {cx:number;cy:number}) => {
    await page.locator('edgeless-connector-handle .line-'+part).hover();
    await page.mouse.down(); await page.mouse.move(position.cx,position.cy,{steps:10}); await page.mouse.up();
  };
  const ends = async () => {
    const current = (await graph(page)).find(n => n.id === edge.id)!;
    return [current.source,current.target,current.label];
  };
  await moveEnd('end',{cx:96,cy:150});
  await expect.poll(ends).toEqual([edge.source,edge.target,'Yes']);
  // A reflected local endpoint precedes acknowledgement; the next gesture starts after the edit releases its lease.
  const lease = page.waitForResponse(response => response.url().endsWith('/live/reserve') && response.ok() && response.request().postDataJSON().objectIds.includes(edge.id))
    .then(response => response.json() as Promise<{token:string}>);
  const release = page.waitForResponse(async response => response.url().endsWith('/live/release') && response.ok() && response.request().postDataJSON().token === (await lease).token);
  await Promise.all([moveEnd('start',newSource), release]);
  await expect.poll(ends).toEqual([newSource.id,edge.target,'Yes']);
  await moveEnd('end',newTarget);
  await expect.poll(ends).toEqual([newSource.id,newTarget.id,'Yes']);
});
test.describe('uncertain native edit acknowledgement', () => {
  test.use({ expectErrors: ['503 (Service Unavailable)', '503 (Synthetic lost reply)', 'status of 503'] });
  test('checks the submitted change against the board before permitting another connection', async ({ page }) => {
    await example(page, 'Product flow', 'Request approval');
    const initial = await graph(page), source = initial.find(n => n.label === 'Start')!, target = initial.find(n => n.label === 'Complete')!;
    await select(page, source.id);
    let receivedToken = '', lost = 0;
    await page.route('**/live/reserve', async route => {
      const body = route.request().postDataJSON() as {objectIds:string[]};
      const reply = await route.fetch();
      if (body.objectIds.includes(source.id) && body.objectIds.includes(target.id) && body.objectIds.some(id => id.startsWith('$dali:create:'))) {
        receivedToken = (await reply.json()).token;
      }
      await route.fulfill({response:reply});
    });
    await page.route('**/live/release', async route => {
      if (!receivedToken || route.request().postDataJSON().token !== receivedToken || lost) { await route.continue(); return; }
      const accepted = await route.fetch();
      expect(accepted.ok()).toBe(true);
      lost++;
      await route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({code:'SYNTHETIC_LOST_REPLY'})});
    });
    await side(page).hover(); await page.mouse.down(); await page.mouse.move(target.cx,target.cy,{steps:8}); await page.mouse.up();
    const check = page.getByRole('button', {name:'Check status',exact:true});
    await expect(check).toBeVisible();
    expect(lost).toBe(1);
    await check.click(); await expect(check).toBeHidden();
    await expect.poll(async () => (await graph(page)).filter(n => n.source===source.id && n.target===target.id).length).toBe(1);
    await page.reload();
    await expect.poll(async () => (await graph(page)).filter(n => n.source===source.id && n.target===target.id).length).toBe(1);
  });
});

async function selectObjects(page: Page, ids: string[]) {
  await page.locator('affine-edgeless-root').evaluate((el, ids) => {
    (el as HTMLElement & {gfx:GfxController}).gfx.selection.set({elements:ids,editing:false});
    el.closest<HTMLElement>('editor-host')!.focus({preventScroll:true});
  }, ids);
  await expect.poll(async () => (await graph(page,true)).filter(row => row.selected).map(row => row.id).sort()).toEqual([...ids].sort());
}
async function confirmedEdit(page: Page, ids: string[], action: () => Promise<void>) {
  const reserved = page.waitForResponse(response => response.url().endsWith('/live/reserve') && response.ok() &&
    ids.every(id => response.request().postDataJSON().objectIds.includes(id))).then(response => response.json() as Promise<{token:string}>);
  const released = page.waitForResponse(async response => response.url().endsWith('/live/release') &&
    response.request().postDataJSON().token === (await reserved).token);
  await action();
  expect((await released).ok()).toBe(true);
}

test('compound selections move and delete diagram descendants and ordinary shapes together', async ({page}) => {
  await example(page,'Sequence','Client and service');
  await page.getByRole('button',{name:'Shapes',exact:true}).click();
  await page.getByRole('dialog',{name:'Shapes palette'}).getByRole('button',{name:'Square / rectangle',exact:true}).click();
  await page.mouse.move(140,180); await page.mouse.down(); await page.mouse.move(180,220,{steps:5}); await page.mouse.up();
  await expect.poll(async () => (await graph(page,true)).filter(n => n.role==='ordinary').length).toBe(1);
  await page.getByRole('button',{name:'Select',exact:true}).click();
  const rows = await graph(page,true), participant = rows.find(n => n.label==='Client')!, ordinary = rows.find(n=>n.role==='ordinary')!;
  const lifeline = rows.find(n => n.owner===participant.id)!, other = rows.find(n => n.label==='Service')!;
  const ids = [participant.id,ordinary.id];
  await selectObjects(page,ids);
  const positions = async () => {
    const current = await graph(page,true);
    return [participant,lifeline,ordinary,other].map(n => (current.find(row => row.id===n.id)?.x ?? NaN)-n.x);
  };
  await confirmedEdit(page,ids,() => page.keyboard.press('Shift+ArrowRight'));
  await expect.poll(positions).toEqual([10,10,10,0]);
  const client = (await graph(page)).find(n => n.id===participant.id)!;
  await confirmedEdit(page,ids,async () => {
    await page.mouse.move(client.cx,client.cy); await page.mouse.down(); await page.mouse.move(client.cx+40,client.cy,{steps:8}); await page.mouse.up();
  });
  await expect.poll(async () => (await positions())[0]).toBeGreaterThan(20);
  const dx = (await positions())[0]!;
  for (const x of (await positions()).slice(0,3)) expect(x).toBeCloseTo(dx,2);
  expect((await positions())[3]).toBe(0);
  await confirmedEdit(page,ids,() => page.keyboard.press('Delete'));
  const removed = rows.filter(n => n.id===ordinary.id || n.id===participant.id || n.id===lifeline.id || n.source===lifeline.id || n.target===lifeline.id);
  const removedIds = new Set(removed.map(n => n.id));
  await expect.poll(async () => (await graph(page,true)).map(n=>n.id).sort()).toEqual(rows.filter(n => !removedIds.has(n.id)).map(n=>n.id).sort());
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  await expect.poll(async () => (await graph(page,true)).map(n=>n.id).sort()).toEqual(rows.map(n=>n.id).sort());
});
test('native Cut preserves a condition on the clipboard and guards its final section', async ({page,context,browserName}, info) => {
  await prepareClipboard(page,context,browserName,info,[]);
  await example(page,'Sequence','Client and service');
  const rows=await graph(page), frame=rows.find(n=>n.role==='condition')!, sections=rows.filter(n=>n.owner===frame.id);
  await selectObjects(page,[sections[0]!.id]);
  await page.keyboard.press('Delete');
  await expect.poll(async () => (await graph(page)).filter(n => n.owner===frame.id).length).toBe(1);
  const cut = async () => {
    if(browserName==='chromium') await page.keyboard.press('ControlOrMeta+x');
    else await page.locator('editor-host').evaluate(el=>el.dispatchEvent(new ClipboardEvent('cut',{bubbles:true,composed:true,cancelable:true})));
  };
  await selectObjects(page,[sections[1]!.id]); await cut();
  await expect(page.getByText('Keep at least one section in this frame.',{exact:true})).toBeVisible();
  await selectObjects(page,[frame.id]); await cut();
  await expect.poll(async () => (await graph(page)).filter(n => n.id===frame.id || n.owner===frame.id).length).toBe(0);
  const copied = await page.locator('editor-host').evaluate(async el => {
    const item = (await navigator.clipboard.read()).find(item=>item.types.includes('text/html'))!;
    const data = new DataTransfer();
    data.setData('text/html',await (await item.getType('text/html')).text());
    const clipboard = (el as EditorHost).std.clipboard.readFromClipboard(data);
    const payload = JSON.parse(clipboard['blocksuite/surface']) as {snapshot: {id:string;daliDiagramOwner?:string}[]};
    return payload.snapshot.map(row => [row.id,row.daliDiagramOwner ?? '']);
  });
  expect(copied.sort()).toEqual([[frame.id,''],[sections[1]!.id,frame.id]].sort());
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  await expect.poll(async () => (await graph(page)).filter(n => n.id===frame.id || n.owner===frame.id).length).toBe(2);
});
test('eraser removes a participant and attached content atomically', async ({page}) => {
  await example(page,'Sequence','Client and service');
  const rows = await graph(page), participant=rows.find(n=>n.label==='Client')!, line=rows.find(n=>n.owner===participant.id)!;
  await page.getByRole('button',{name:'Freehand',exact:true}).click(); await page.getByRole('button',{name:'Eraser',exact:true}).click();
  const x = participant.cx-participant.w*participant.zoom/2;
  await page.mouse.move(x-10,participant.cy); await page.mouse.down(); await page.mouse.move(x+15,participant.cy,{steps:8}); await page.mouse.up();
  const gone = [participant.id,line.id,...rows.filter(n => n.source===line.id || n.target===line.id).map(n=>n.id)];
  await expect.poll(async () => (await graph(page)).map(n=>n.id).sort()).toEqual(rows.filter(row=>!gone.includes(row.id)).map(n=>n.id).sort());
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  await expect.poll(async () => (await graph(page)).map(n=>n.id).sort()).toEqual(rows.map(n=>n.id).sort());
});

test('a mixed lane selection asks for disposition with no partial edits', async ({page}) => {
  await example(page,'Swimlanes','Design handoff');
  const rows=await graph(page), lanes=rows.filter(n=>n.role==='lane'), task=rows.find(n=>n.label==='Draft')!, edge=rows.find(n=>n.role==='crossing-arrow')!;
  await selectObjects(page,lanes.map(n=>n.id));
  await page.keyboard.press('Delete');
  await expect(page.getByText(/Remove populated lanes one at a time/)).toBeVisible();
  expect((await graph(page)).map(n=>n.id).sort()).toEqual(rows.map(n=>n.id).sort());
  await selectObjects(page,[lanes.find(l=>l.id===task.owner)!.id,edge.id]);
  await page.keyboard.press('Delete');
  const confirm=page.getByRole('dialog',{name:/Remove Design/});
  await expect(confirm.getByText('Also removes 1 other selected object.')).toBeVisible();
  await confirm.getByRole('radio',{name:'Keep activities on canvas'}).check();
  await confirm.getByRole('button',{name:'Remove lane',exact:true}).click();
  await expect.poll(async () => (await graph(page)).filter(n=>n.id===edge.id || n.id===task.owner).length).toBe(0);
  expect((await graph(page)).find(n=>n.id===task.id)?.owner).toBeUndefined();
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  await expect.poll(async () => (await graph(page)).map(n=>n.id).sort()).toEqual(rows.map(n=>n.id).sort());
  expect((await graph(page)).find(n=>n.id===task.id)?.owner).toBe(task.owner);
});
