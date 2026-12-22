import type { ShapeElementModel, NoteBlockModel } from '@blocksuite/affine/model';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { expect, test } from './fixtures';
import { addStickyNote } from './sticky-tool';
import { documentResponseBarrier } from './save-status-fixtures';

test.use({ actionTimeout: 15000 });

test('floating tool groups stay separate, keyboard accessible and inside the board', async ({ page }, info) => {
  await page.goto('/');
  const tools = page.getByRole('toolbar', { name: 'Insert into board' });
  const templates = tools.getByRole('button', { name: 'Templates', exact: true });
  await expect(tools.getByRole('button')).toHaveCount(5);
  await templates.press('ArrowRight');
  await expect(tools.getByRole('button', { name: 'Diagrams', exact: true })).toBeFocused();
  await page.keyboard.press('End');
  await expect(tools.getByRole('button', { name: 'Add mind map' })).toBeFocused();
  for (const [width, height] of [[1456, 910], [1280, 800], [768, 700], [745, 700], [640, 480], [390, 720], [320, 568]] as const) {
    await page.setViewportSize({ width, height });
    await expect(tools).toBeInViewport({ ratio: 1 });
    const overlaps = await page.evaluate(() => {
      const groups = [...document.querySelectorAll('.canvas-history,.canvas-grid-toggle,.canvas-zoom,.board-action-panel,.canvas-insert-tools')]
        .filter(group => group.getClientRects().length);
      return groups.flatMap((group, index) => {
        const a = group.getBoundingClientRect();
        const issues = [];
        if (a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight) issues.push(group.className);
        for (const other of groups.slice(index + 1)) {
          const b = other.getBoundingClientRect();
          if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
            issues.push([group.className, other.className]);
        }
        return issues;
      });
    });
    expect(overlaps, 'width ' + width).toEqual([]);
    await templates.click();
    const menu = page.getByRole('dialog', { name: 'Template tools' });
    await expect(menu).toBeInViewport({ ratio: 1 });
    const bounds = (await menu.boundingBox())!;
    expect(bounds.y + bounds.height).toBeLessThanOrEqual((await tools.boundingBox())!.y);
    if (width === 390) await page.screenshot({path: info.outputPath('mobile.png')});
    await page.keyboard.press('Escape');
    await expect(templates).toBeFocused();
  }
});

test('grid shortcut shares the saved view preference and the paper behind the header', async ({ page }, info) => {
  await page.goto('/');
  const root = page.locator('affine-edgeless-root');
  await page.getByRole('button', { name: 'Grid: dots. Switch to lines' }).click();
  await page.reload();
  await expect(root).toHaveAttribute('data-grid-style', 'lines');
  await expect(page.locator('.djai-header')).toHaveCSS('background-image', /linear-gradient/);
  await page.screenshot({path: info.outputPath('lines.png')});
  await page.getByRole('button', { name: 'Grid: lines. Switch to off' }).click();
  await expect(page.locator('.djai-header')).toHaveCSS('background-image', 'none');
  await page.getByRole('button', { name: 'Grid: off. Switch to dots' }).click();
  await expect(root).toHaveAttribute('data-grid-style', 'dots');
});

test('properties edit the selected shape, preserve focus and support Undo and reload', async ({ page }, info) => {
  await page.setViewportSize({width: 1280, height: 800});
  await page.goto('/');
  const root = page.locator('affine-edgeless-root');
  const read = () => root.evaluate(el => {
    const gfx = (el as HTMLElement & {gfx:GfxController}).gfx;
    const shape = gfx.gfxElements.find(m => 'type' in m && m.type === 'shape') as ShapeElementModel | undefined;
    return shape && { fill: shape.fillColor, width: shape.strokeWidth, radius: shape.radius };
  });
  await page.getByRole('button', {name:'Shapes', exact:true}).click();
  await page.getByRole('button', {name:'Rounded rectangle', exact:true}).click();
  await page.mouse.move(490, 310);
  await page.mouse.down();
  await page.mouse.move(790, 458, {steps:8});
  await page.mouse.up();
  await expect.poll(read).toMatchObject({width: 1.5, radius: 0.1});
  await root.evaluate(el => {
    const gfx = (el as HTMLElement & {gfx:GfxController}).gfx;
    const shape = gfx.gfxElements.find(m => 'type' in m && m.type === 'shape')!;
    gfx.selection.set({elements:[shape.id], editing:false});
  });
  const trigger = page.getByRole('button', {name:'Shape properties', exact:true});
  await trigger.click({timeout:5000});
  const panel = page.getByRole('dialog', {name:'Shape properties', exact:true});
  await expect(panel).toBeInViewport({ratio:1});
  await expect(panel.getByRole('button', {name:'Mint'})).toHaveAttribute('aria-pressed','true');
  await page.mouse.move(90,90);
  await expect(page.locator('editor-toolbar[data-open]').first()).toHaveCSS('opacity', '1');
  await page.screenshot({path: info.outputPath('properties.png')});
  await panel.getByRole('button', {name:'Peach'}).click();
  await expect.poll(read).toMatchObject({fill:'#ffd6c4ff'});
  const slider = panel.getByRole('slider', {name:'Fill opacity'});
  await slider.press('ArrowLeft');
  await expect.poll(read).toMatchObject({fill:'#ffd6c4fc'});
  await expect(slider).toBeFocused();
  await panel.getByRole('button', {name:'3 pixel outline'}).click();
  await expect.poll(read).toMatchObject({width:3});
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  const result = {width:1.5, radius:0.1, fill:'#ffd6c4fc'};
  await expect.poll(read).toEqual(result);
  await expect(page.getByRole('button',{name:'Saved, Open save details'})).toBeVisible();
  await page.reload();
  await expect.poll(read).toEqual(result);
});

test('compact canvas keeps shape properties reachable and protects the selected geometry', async ({ page }, info) => {
  await page.setViewportSize({width: 320, height: 620});
  await page.goto('/');
  await page.getByRole('button', {name:'Shapes', exact:true}).click();
  await page.getByRole('button', {name:'Rounded rectangle', exact:true}).click();
  await page.mouse.move(120, 280);
  await page.mouse.down();
  await page.mouse.move(270, 390, {steps:8});
  await page.mouse.up();
  const trigger = page.getByRole('button', {name:'Shape properties', exact:true});
  await expect(trigger).toBeInViewport({ratio:1});
  const contextual = page.locator('editor-toolbar[data-open]').first();
  await expect(contextual).toBeInViewport({ratio:1});
  const bar = (await contextual.boundingBox())!;
  expect(bar.width).toBeGreaterThan(4 * bar.height);
  await trigger.click();
  const panel = page.getByRole('dialog', {name:'Shape properties'});
  await expect(panel).toBeInViewport({ratio:1});
  const checkClearance = async () => {
    await expect(contextual).toBeHidden();
    const box = (await panel.boundingBox())!;
    expect(box.height).toBeLessThanOrEqual(120);
    expect(box.y + box.height).toBeLessThanOrEqual(bar.y);
    const rail = (await page.locator('.board-action-panel').boundingBox())!;
    expect(box.x).toBeGreaterThan(rail.x + rail.width);
  };
  await checkClearance();
  await page.screenshot({path: info.outputPath('compact-fill.png')});
  await panel.getByRole('button', {name:'Outline', exact:true}).click();
  await checkClearance();
  const dashed = panel.getByRole('button', {name:'Dashed outline'});
  const saved = page.getByRole('button',{name:'Saved, Open save details'});
  await expect(saved).toBeVisible();
  // Hold two genuine server receipts in sequence. An edit during the first
  // save must neither fail it nor be marked as saved by the earlier receipt.
  const barrier = await documentResponseBarrier(page);
  const statuses = await saved.evaluateHandle(el => {
    const labels: string[] = [];
    const observer = new MutationObserver(() => labels.push(el.getAttribute('aria-label') ?? ''));
    observer.observe(el, {attributes:true, attributeFilter:['aria-label']});
    return {labels, observer};
  });
  try {
    await dashed.click();
    await expect(dashed).toHaveAttribute('aria-pressed','true');
    await expect.poll(barrier.held).toBe(1);
    await panel.getByRole('button', {name:'Opacity', exact:true}).click();
    await checkClearance();
    const slider = panel.getByRole('slider', {name:'Fill opacity'});
    const track = (await slider.boundingBox())!;
    await page.mouse.click(track.x + track.width / 2, track.y + track.height / 2);
    await expect(slider).toHaveValue('50');
    await barrier.release(0);
    await expect.poll(barrier.held).toBe(2);
    await expect(page.getByRole('button',{name:'Saving…, Open save details'})).toBeVisible();
    const labels = await statuses.evaluate(s => s.labels);
    expect(labels.length).toBeGreaterThan(0);
    expect(new Set(labels)).toEqual(new Set(['Saving…, Open save details']));
  } finally {
    await barrier.releaseAll();
  }
  await expect(saved).toBeVisible();
  expect(await statuses.evaluate(s => {
    s.observer.disconnect();
    return s.labels.some(label => label.startsWith('Save failed'));
  })).toBe(false);
  await page.screenshot({path: info.outputPath('compact-properties.png')});
  await panel.getByRole('button', {name:'Opacity', exact:true}).click();
  expect((await panel.boundingBox())!.height).toBeLessThanOrEqual(48);
  await page.mouse.click(80,460);
  await expect(panel).toBeHidden();
  await page.reload();
  await expect.poll(() => page.locator('affine-edgeless-root').evaluate(el => {
    const gfx = (el as HTMLElement & {gfx:GfxController}).gfx;
    const shape = gfx.gfxElements.find(m => 'type' in m && m.type === 'shape') as ShapeElementModel;
    return {width: shape.w, height: shape.h, fill: shape.fillColor, stroke: shape.strokeStyle};
  })).toEqual({width:150, height:110, fill:'#c4f3e580', stroke:'dash'});
});

test('properties remain usable while moving the selected shape across a narrow board', async ({ page }, info) => {
  await page.setViewportSize({width:320, height:568});
  await page.goto('/');
  await page.getByRole('button', {name:'Shapes', exact:true}).click();
  await page.getByRole('button', {name:'Rounded rectangle', exact:true}).click();
  const drag = async (x:number,y:number,dx:number,dy:number) => {
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+dx,y+dy,{steps:12});
    // Let the native editor paint the final pointer position before release.
    await page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
    await page.mouse.up();
  };
  await drag(106,286,144,74);
  await page.getByRole('button', {name:'Shape properties', exact:true}).click();
  const panel = page.getByRole('dialog', {name:'Shape properties'});
  const shape = () => page.locator('affine-edgeless-root').evaluate(el => {
    const gfx = (el as HTMLElement & {gfx:GfxController}).gfx;
    const model = gfx.gfxElements.find(m => 'type' in m && m.type === 'shape') as ShapeElementModel;
    const [x,y,w,h] = gfx.viewport.toViewBound(model.elementBound).toXYWH();
    const box = el.getBoundingClientRect();
    return {left:box.left+x,top:box.top+y,w,h,fill:model.fillColor};
  });
  await expect(panel).toBeVisible();
  const first = await shape();
  const top = (await panel.boundingBox())!;
  expect(top.y + top.height).toBeLessThan(first.top);
  await drag(first.left + first.w / 2, first.top + first.h / 2, 10, -130);
  await expect(panel).toBeVisible();
  await expect.poll(async () => (await shape()).top).toBeCloseTo(first.top - 130, 0);
  const moved = await shape();
  const bottom = (await panel.boundingBox())!;
  expect(bottom.y).toBeGreaterThan(moved.top + moved.h);
  expect(bottom.y + bottom.height).toBeLessThan((await page.locator('.canvas-insert-tools').boundingBox())!.y);
  await panel.getByRole('button', {name:'Peach'}).click();
  await expect.poll(shape).toEqual({...moved, fill:'#ffd6c4ff'});
  await expect(page.getByRole('button',{name:'Saved, Open save details'})).toBeVisible();
  await page.screenshot({path:info.outputPath('compact-moved.png')});
  await panel.getByRole('button',{name:'Close shape properties'}).click();
  await expect(panel).toBeHidden();
  await expect(page.getByRole('button', {name:'Shape properties', exact:true})).toBeFocused();
});

test.describe('narrow touch controls', () => {
  test.use({hasTouch:true, viewport:{width:320, height:620}});
  test('one tap opens properties and a clean session sees the saved edits', async ({ page, browser }) => {
    await page.goto('/');
    const saved = page.getByRole('button', {name:'Saved, Open save details'});
    await expect(saved).toBeVisible();
    const failures = await saved.evaluateHandle(element => {
      const labels: string[] = [];
      new MutationObserver(() => {
        const label = element.getAttribute('aria-label') ?? '';
        if (/Save failed|Recovering changes/.test(label)) labels.push(label);
      }).observe(element, {attributes:true, attributeFilter:['aria-label']});
      return labels;
    });
    await page.getByRole('button', {name:'Shapes', exact:true}).click();
    await page.getByRole('button', {name:'Rounded rectangle', exact:true}).click();
    await page.mouse.move(120, 280);
    await page.mouse.down();
    await page.mouse.move(270, 390, {steps:8});
    await page.mouse.up();
    await page.getByRole('button', {name:'Shape properties', exact:true}).tap();
    const panel = page.getByRole('dialog', {name:'Shape properties'});
    await expect(panel).toBeInViewport({ratio:1});
    await panel.getByRole('button', {name:'Outline', exact:true}).tap();
    const dashed = panel.getByRole('button', {name:'Dashed outline'});
    await dashed.tap();
    await expect(dashed).toHaveAttribute('aria-pressed','true');
    await panel.getByRole('button', {name:'Opacity', exact:true}).tap();
    const slider = panel.getByRole('slider', {name:'Fill opacity'});
    await slider.tap();
    await expect(slider).toHaveValue('50');
    await expect(saved).toBeVisible();
    expect(await failures.jsonValue()).toEqual([]);

    // Share only the synthetic session cookies, with no local recovery journal.
    const reader = await browser.newContext({storageState:{cookies:await page.context().cookies(), origins:[]}});
    try {
      const clean = await reader.newPage();
      await clean.goto(page.url());
      await expect(clean.getByRole('button',{name:'Saved, Open save details'})).toBeVisible();
      await expect.poll(() => clean.locator('affine-edgeless-root').evaluate(el => {
        const gfx = (el as HTMLElement & {gfx:GfxController}).gfx;
        return gfx.gfxElements.filter(m => 'type' in m && m.type === 'shape').map(model => {
          const shape = model as ShapeElementModel;
          return {width:shape.w, height:shape.h, stroke:shape.strokeStyle, fill:shape.fillColor};
        });
      })).toEqual([{width:150, height:110, stroke:'dash', fill:'#c4f3e580'}]);
    } finally { await reader.close(); }
  });
});

test('the paper swatch matches the editable note on the board and after reload', async ({ page }) => {
  await page.goto('/');
  await addStickyNote(page, 'Purple');
  const note = page.locator('affine-edgeless-note');
  await expect(note).toBeVisible();
  const color = () => page.locator('affine-edgeless-root').evaluate(el => {
    const store = (el as HTMLElement & {gfx:GfxController}).gfx.doc;
    return (store.getBlocksByFlavour('affine:note')[0]!.model as NoteBlockModel).props.background;
  });
  await expect.poll(color).toBe('#d9ccfa');
  await note.dblclick();
  await page.keyboard.insertText('Check the route');
  await page.keyboard.press('Escape');
  await expect(note).toContainText('Check the route');
  await expect(page.getByRole('button',{name:'Saved, Open save details'})).toBeVisible();
  await page.reload();
  await expect(note).toContainText('Check the route');
  await expect.poll(color).toBe('#d9ccfa');
  await expect(page.locator('edgeless-note-background')).not.toHaveCSS('box-shadow','none');
});
