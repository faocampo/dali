import { votingActionName } from './voting-accessible-names';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';
import * as Y from 'yjs';

test('@09-02 offline roster filtering retains explicit invitations and invalid allowance strings', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner;
    await page.goto('/');
    h.service.database.prepare('UPDATE boards SET live_enabled=0 WHERE id=?').run(h.boardId);
    for (let i = 0; i < 9; i++) {
      const id = `synthetic-offline-${i}`;
      h.service.database.prepare('INSERT INTO members(id,issuer,subject,email,canonical_email,display_name) VALUES(?,?,?,?,?,?)').run(id,'https://issuer.example.org',id,`${id}@example.org`,`${id}@example.org`,i === 8 ? '' : `Synthetic Offline ${i}`);
      h.service.database.prepare("INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,'editor')").run(h.boardId,id);
    }
    await h.open(page);
    await page.getByRole('button', { name: 'Add sticky note', exact: true }).click();
    await page.getByRole('dialog', { name: 'Note colors', exact: true }).getByRole('button', { name: 'Yellow note', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await page.locator('affine-edgeless-root').evaluate(element => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      gfx.selection.set({ elements: gfx.gfxElements.filter(m => 'flavour' in m && m.flavour === 'affine:note').map(m => m.id), editing: false });
    });
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    const panel = page.getByRole('region', { name: 'Voting controls' });
    await expect(panel.getByRole('button', { name: 'Start voting', exact: true })).toBeDisabled();
    await expect(panel.getByRole('checkbox', { name: 'Invite Participant unavailable', exact: true })).toBeDisabled();
    const filter = panel.getByRole('searchbox', { name: 'Filter participants' });
    await filter.fill('Offline 0');
    await panel.getByRole('checkbox', { name: 'Invite Synthetic Offline 0', exact: true }).check();
    const allowance = panel.getByRole('spinbutton', { name: 'Votes for Synthetic Offline 0', exact: true });
    await expect(allowance).toHaveValue('5');
    for (const value of ['', '0', '100', '1.5']) {
      await allowance.fill(value);
      await expect(allowance).toHaveValue(value);
      await expect(allowance).toHaveAttribute('aria-invalid','true');
      await expect(panel.getByText('Enter a whole number from 1 to 99.', { exact: true })).toBeVisible();
      await expect(panel.getByRole('button', { name: 'Start voting', exact: true })).toBeDisabled();
    }
    await allowance.fill('99');
    await filter.fill('no matching participant');
    await expect(panel.getByText('No participants match this name. Clear the filter to see everyone.', { exact: true })).toBeVisible();
    await expect(panel.getByText('Invited: 1', { exact: true })).toBeVisible();
    await filter.fill('Offline 0');
    await expect(allowance).toHaveValue('99');
    await expect(panel.getByRole('checkbox', { name: 'Invite Synthetic Offline 0', exact: true })).toBeChecked();
    await panel.getByRole('button', { name: 'Start voting', exact: true }).click();
    await expect(panel.getByText('You are observing this vote', { exact: true })).toBeVisible();
    expect(h.service.database.prepare('SELECT account_id,allowance,joined FROM voting_participants').all()).toEqual([{ account_id: 'synthetic-offline-0', allowance: 99, joined: 0 }]);
  } finally { await h.close(); }
});

test('@09-02 mixed native selection preserves an explicit draft across close and reopen', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner;
    await page.goto('/');
    const binding = h.service.database.prepare('SELECT content_doc_id FROM boards WHERE id=?').get(h.boardId) as { content_doc_id: string };
    const stored = h.service.database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(binding.content_doc_id) as { update_bytes: Buffer };
    const doc = new Y.Doc();
    try {
      Y.applyUpdate(doc, stored.update_bytes);
      const blocks = doc.getMap<Y.Map<unknown>>('blocks');
      const surface = [...blocks.values()].find(b => b.get('sys:flavour') === 'affine:surface')!;
      const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>;
      elements.get(h.shapeIds[0]!)!.set('text', new Y.Text('Synthetic shape'));
      elements.get(h.shapeIds[1]!)!.set('text', new Y.Text('Synthetic topic'));
      h.service.database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)), binding.content_doc_id);
    } finally { doc.destroy(); }
    h.service.database.prepare("UPDATE boards SET live_enabled=0 WHERE id=?").run(h.boardId);
    await h.open(page);
    await page.getByRole("button", { name: "Add sticky note", exact: true }).click();
    await page.getByRole("dialog", { name: "Note colors", exact: true }).getByRole("button", { name: "Yellow note", exact: true }).click();
    await page.locator("affine-edgeless-note").dblclick();
    await page.keyboard.type("Synthetic sticky"); await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Add mind map", exact: true }).click();
    await page.keyboard.type("Synthetic topic"); await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Saved, Open save details", exact: true })).toBeVisible();
    const native = await page.locator("affine-edgeless-root").evaluate(element => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const map = gfx.surface!.elementModels.find(m => m.type === "mindmap") as unknown as { id: string; children: Map<string, unknown> };
      const note = gfx.gfxElements.find(m => "flavour" in m && m.flavour === "affine:note")!;
      return { note: note.id, map: map.id, topic: [...map.children.keys()][0]! };
    });
    const select = (ids: string[]) => page.locator('affine-edgeless-root').evaluate((element, ids) => {
      (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: ids, editing: false });
    }, ids);
    await select([h.shapeIds[0]!, native.note, native.topic, native.map]);
    const nativeOrder = await page.locator('affine-edgeless-root').evaluate((element, ids) =>
      (element as HTMLElement & { gfx: GfxController }).gfx.selection.selectedElements.map(model => model.id).filter(id => ids.includes(id)),
    [h.shapeIds[0]!, native.note, native.topic]);
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByText('3 cards selected', { exact: true })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Voting controls' }).locator('summary').filter({ hasText: 'Synthetic sticky' })).toBeVisible();
    await expect(page.getByText('1 unsupported object was excluded. Choose sticky notes, shapes with text, or mind-map topics.', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Close voting controls' }).click();
    await select([]);
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByText('3 cards selected', { exact: true })).toBeVisible();
    await page.getByRole('checkbox', { name: 'Invite Synthetic Owner', exact: true }).check();
    await page.getByRole('button', { name: 'Start voting', exact: true }).click();
    await expect(page.getByText('Join to use your 5 votes. You can change your votes until voting ends.', { exact: true })).toBeVisible();
    expect(h.service.database.prepare('SELECT card_id FROM voting_cards ORDER BY position').all()).toEqual(nativeOrder.map(card_id => ({ card_id })));
  } finally { await h.close(); }
});

test('@09-01 selected native card starts a durable invitation without joining', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor', 'viewer']);
  try {
    const page = h.pages.owner;
    for (const actor of Object.values(h.pages)) await actor.goto('/');
    const binding = h.service.database.prepare('SELECT content_doc_id FROM boards WHERE id=?').get(h.boardId) as { content_doc_id: string };
    const stored = h.service.database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(binding.content_doc_id) as { update_bytes: Buffer };
    const doc = new Y.Doc();
    try {
      Y.applyUpdate(doc,stored.update_bytes);
      const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
      const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>;
      elements.get(h.shapeIds[0]!)!.set('text',new Y.Text('Synthetic voting card'));
      h.service.database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)),binding.content_doc_id);
    } finally { doc.destroy(); }
    for (const actor of Object.values(h.pages)) await h.open(actor);
    const point = await page.locator('affine-edgeless-root').evaluate((element, id) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const model = gfx.getElementById(id)!;
      if (!('elementBound' in model)) throw new Error('Missing native card bounds');
      const b = model.elementBound, rect = element.getBoundingClientRect();
      const [x, y] = gfx.viewport.toViewCoord(b.x + b.w / 2, b.y + b.h / 2);
      return { x: rect.left + x, y: rect.top + y };
    }, h.shapeIds[0]!);
    await page.mouse.click(point.x, point.y);
    await expect(page.getByRole('button', { name: 'Voting', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Voting controls' }).locator('summary').filter({ hasText: 'Synthetic voting card' })).toBeVisible();
    const invite = page.getByRole('checkbox', { name: 'Invite Synthetic Owner', exact: true });
    await expect(invite).not.toBeChecked();
    await invite.check();
    await expect(page.getByRole('spinbutton', { name: 'Votes for Synthetic Owner', exact: true })).toHaveValue('5');
    await page.getByRole('button', { name: 'Start voting', exact: true }).click();
    await expect(page.getByText('Join to use your 5 votes. You can change your votes until voting ends.', { exact: true })).toBeVisible();
    const before = h.service.database.prepare('SELECT id FROM voting_sessions WHERE board_id=?').get(h.boardId);
    expect(h.service.database.prepare('SELECT allowance,joined FROM voting_participants WHERE board_id=?').all(h.boardId)).toEqual([{ allowance: 5, joined: 0 }]);
    await page.reload();
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByText('Join to use your 5 votes. You can change your votes until voting ends.', { exact: true })).toBeVisible();
    expect(h.service.database.prepare('SELECT id FROM voting_sessions WHERE board_id=?').get(h.boardId)).toEqual(before);
    await h.pages.viewer.reload();
    await h.pages.viewer.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(h.pages.viewer.getByText('You are observing this vote', { exact: true })).toBeVisible();
    await expect(h.pages.viewer.getByRole('button', { name: 'Start voting', exact: true })).toHaveCount(0);
  } finally { await h.close(); }
});

test('@09-03 invited Editor joins, repeats, refunds and resumes while Owner and Viewer observe', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor', 'viewer']);
  try {
    const page = h.pages.owner;
    for (const actor of Object.values(h.pages)) await actor.goto('/');
    const binding = h.service.database.prepare('SELECT content_doc_id FROM boards WHERE id=?').get(h.boardId) as { content_doc_id: string };
    const stored = h.service.database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(binding.content_doc_id) as { update_bytes: Buffer };
    const doc = new Y.Doc();
    try {
      Y.applyUpdate(doc,stored.update_bytes);
      const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
      const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>;
      elements.get(h.shapeIds[0]!)!.set('text',new Y.Text('Synthetic voting card'));
      h.service.database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)),binding.content_doc_id);
    } finally { doc.destroy(); }
    for (const actor of Object.values(h.pages)) await h.open(actor);
    const point = await page.locator('affine-edgeless-root').evaluate((element, id) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const model = gfx.getElementById(id)!;
      if (!('elementBound' in model)) throw new Error('Missing native card bounds');
      const b = model.elementBound, rect = element.getBoundingClientRect();
      const [x, y] = gfx.viewport.toViewCoord(b.x + b.w / 2, b.y + b.h / 2);
      return { x: rect.left + x, y: rect.top + y };
    }, h.shapeIds[0]!);
    await page.mouse.click(point.x, point.y);
    await expect(page.getByRole('button', { name: 'Voting', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Voting controls' }).locator('summary').filter({ hasText: 'Synthetic voting card' })).toBeVisible();
    await page.getByRole('checkbox', { name: 'Invite Synthetic Editor', exact: true }).check();
    await page.getByRole('button', { name: 'Start voting', exact: true }).click();
    await expect(page.getByText('You are observing this vote', { exact: true })).toBeVisible();
    const editor = h.pages.editor;
    await editor.getByRole('button', { name: 'Voting', exact: true }).click();
    await editor.getByRole('button', { name: 'Join voting', exact: true }).click();
    await expect(editor.getByText('5 of 5 votes remaining', { exact: true })).toBeVisible();
    const add = editor.getByRole('button', { name: votingActionName('Add vote: Synthetic voting card') });
    await add.click();
    await expect(editor.getByText('4 of 5 votes remaining', { exact: true })).toBeVisible();
    await add.click();
    await expect(editor.getByText('3 of 5 votes remaining', { exact: true })).toBeVisible();
    await editor.getByRole('button', { name: votingActionName('Remove vote: Synthetic voting card') }).click();
    await expect(editor.getByText('4 of 5 votes remaining', { exact: true })).toBeVisible();
    await editor.reload();
    await editor.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(editor.getByText('4 of 5 votes remaining', { exact: true })).toBeVisible();
    for (const observer of [page, h.pages.viewer]) {
      await observer.reload();
      await observer.getByRole('button', { name: 'Voting', exact: true }).click();
      await expect(observer.getByText('You are observing this vote', { exact: true })).toBeVisible();
      await expect(observer.getByRole('button', { name: 'Join voting', exact: true })).toHaveCount(0);
      await expect(observer.getByText(/votes remaining/)).toHaveCount(0);
    }
    expect(h.service.database.prepare('SELECT count FROM voting_ballots').all()).toEqual([{ count: 1 }]);
  } finally { await h.close(); }
});

test('@09-06 private live state converges across tabs and observer DOM stays identical', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor', 'viewer']);
  try {
    const page = h.pages.owner;
    for (const actor of Object.values(h.pages)) await actor.goto('/');
    const binding = h.service.database.prepare('SELECT content_doc_id FROM boards WHERE id=?').get(h.boardId) as { content_doc_id: string };
    const stored = h.service.database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(binding.content_doc_id) as { update_bytes: Buffer };
    const doc = new Y.Doc();
    try {
      Y.applyUpdate(doc,stored.update_bytes);
      const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
      const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>;
      elements.get(h.shapeIds[0]!)!.set('text',new Y.Text('Synthetic voting card'));
      h.service.database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)),binding.content_doc_id);
    } finally { doc.destroy(); }
    for (const actor of Object.values(h.pages)) await h.open(actor);
    const point = await page.locator('affine-edgeless-root').evaluate((element, id) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const model = gfx.getElementById(id)!;
      if (!('elementBound' in model)) throw new Error('Missing native card bounds');
      const b = model.elementBound, rect = element.getBoundingClientRect();
      const [x, y] = gfx.viewport.toViewCoord(b.x + b.w / 2, b.y + b.h / 2);
      return { x: rect.left + x, y: rect.top + y };
    }, h.shapeIds[0]!);
    await page.mouse.click(point.x, point.y);
    await expect(page.getByRole('button', { name: 'Voting', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Voting controls' }).locator('summary').filter({ hasText: 'Synthetic voting card' })).toBeVisible();
    await page.getByRole('checkbox', { name: 'Invite Synthetic Editor', exact: true }).check();
    await page.getByRole('button', { name: 'Start voting', exact: true }).click();
    await expect(page.getByText('You are observing this vote', { exact: true })).toBeVisible();
    const editor = h.pages.editor;
    await editor.getByRole('button', { name: 'Voting', exact: true }).click();
    const viewer = h.pages.viewer;
    await viewer.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(viewer.getByText('You are observing this vote', { exact: true })).toBeVisible();
    const before = await Promise.all([page,viewer].map(p => p.getByRole('region',{ name: 'Voting controls' }).innerHTML()));
    const other = await browser.newContext({ baseURL: h.service.origin, storageState: await h.contexts.editor.storageState() });
    try {
      const tab = await other.newPage(); await h.open(tab);
      await tab.getByRole('button',{ name: 'Voting', exact: true }).click();
      await expect(tab.getByRole('button',{ name: 'Join voting', exact: true })).toBeEnabled();
      await tab.route('**/voting',route => route.abort());
      await editor.getByRole('button',{ name: 'Join voting', exact: true }).click();
      await expect(tab.getByText('5 of 5 votes remaining',{ exact: true })).toBeVisible();
      await editor.getByRole('button',{ name: votingActionName('Add vote: Synthetic voting card') }).click();
      await expect(tab.getByText('4 of 5 votes remaining',{ exact: true })).toBeVisible();
      await editor.getByRole('button',{ name: votingActionName('Remove vote: Synthetic voting card') }).click();
      await expect(tab.getByText('5 of 5 votes remaining',{ exact: true })).toBeVisible();
      for (const [index,observer] of [page,viewer].entries()) {
        expect(await observer.getByRole('region',{ name: 'Voting controls' }).innerHTML()).toBe(before[index]);
        await expect(observer.getByText(/votes remaining|Your votes:/)).toHaveCount(0);
      }
    } finally { await other.close(); }
  } finally { await h.close(); }
});

test('@09-07 confirmed end retains results through refresh and deliberate fresh cancellation', async ({ browser, baseURL }, info) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor', 'viewer']);
  let releaseEnd = () => {};
  try {
    const page = h.pages.owner;
    for (const actor of Object.values(h.pages)) await actor.goto('/');
    const binding = h.service.database.prepare('SELECT content_doc_id FROM boards WHERE id=?').get(h.boardId) as { content_doc_id: string };
    const stored = h.service.database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(binding.content_doc_id) as { update_bytes: Buffer };
    const doc = new Y.Doc();
    try {
      Y.applyUpdate(doc,stored.update_bytes);
      const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface')!;
      const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>;
      elements.get(h.shapeIds[0]!)!.set('text',new Y.Text('Synthetic voting card'));
      h.service.database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)),binding.content_doc_id);
    } finally { doc.destroy(); }
    for (const actor of Object.values(h.pages)) await h.open(actor);
    const point = await page.locator('affine-edgeless-root').evaluate((element, id) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const model = gfx.getElementById(id)!;
      if (!('elementBound' in model)) throw new Error('Missing native card bounds');
      const b = model.elementBound, rect = element.getBoundingClientRect();
      const [x, y] = gfx.viewport.toViewCoord(b.x + b.w / 2, b.y + b.h / 2);
      return { x: rect.left + x, y: rect.top + y };
    }, h.shapeIds[0]!);
    await page.mouse.click(point.x, point.y);
    const nativeSelection = () => page.locator('affine-edgeless-root').evaluate(element => { const gfx = (element as HTMLElement & { gfx: GfxController }).gfx; return { ids: gfx.selection.selectedElements.map(model => model.id), editing: gfx.selection.editing }; });
    await info.attach('native-selection-before-voting', { body: JSON.stringify(await nativeSelection()), contentType: 'application/json' });
    await expect.poll(nativeSelection).toEqual({ ids: [h.shapeIds[0]], editing: false });
    await expect(page.getByRole('button', { name: 'Voting', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Voting controls' }).locator('summary').filter({ hasText: 'Synthetic voting card' })).toBeVisible();
    await page.getByRole('checkbox', { name: 'Invite Synthetic Editor', exact: true }).check();
    await page.getByRole('button', { name: 'Start voting', exact: true }).click();
    await expect(page.getByText('You are observing this vote', { exact: true })).toBeVisible();

    const editor = h.pages.editor, viewer = h.pages.viewer;
    await editor.getByRole('button',{ name: 'Voting', exact: true }).click();
    await editor.getByRole('button',{ name: 'Join voting', exact: true }).click();
    await editor.getByRole('button',{ name: votingActionName('Add vote: Synthetic voting card') }).click();
    await expect(editor.getByText('4 of 5 votes remaining',{ exact: true })).toBeVisible();
    await page.getByText('Manage voting',{ exact: true }).click();
    await page.getByRole('button',{ name: 'End voting', exact: true }).click();
    const confirmation = page.getByRole('dialog',{ name: 'End voting and reveal results?' });
    await expect(confirmation.getByRole('button',{ name: 'Keep voting' })).toBeFocused();
    await page.keyboard.press('Escape'); await expect(confirmation).toHaveCount(0);
    await page.getByRole('button',{ name: 'End voting', exact: true }).click();
    let received!: () => void;
    const acknowledged = new Promise<void>(resolve => { received = resolve; });
    const gate = new Promise<void>(resolve => { releaseEnd = resolve; });
    let endRequests = 0;
    await page.route('**/voting/actions',async route => {
      if (route.request().postDataJSON().action !== 'end') { await route.continue(); return; }
      endRequests++; const response = await route.fetch(); expect(response.ok()).toBe(true); received(); await gate; await route.fulfill({ response });
    });
    await confirmation.getByRole('button',{ name: 'End and show results' }).click();
    await acknowledged;
    await expect(confirmation.getByRole('button',{ name: 'End and show results' })).toBeDisabled();
    await page.keyboard.press('Escape'); await expect(confirmation).toHaveCount(0);
    await expect(page.getByRole('button',{ name: 'End voting', exact: true })).toBeDisabled();
    await page.getByRole('button',{ name: 'Close voting controls' }).click();
    releaseEnd();
    expect(endRequests).toBe(1);
    await expect(page.getByRole('heading',{ name: 'Voting results', exact: true })).toBeVisible();
    await expect(page.getByRole('listitem',{ name: 'Rank 1, Synthetic voting card, 1 vote', exact: true })).toBeVisible();
    expect(h.service.database.prepare('SELECT * FROM voting_ballots').all()).toEqual([]);
    await expect(viewer.getByRole('region',{ name: 'Voting controls' })).toHaveCount(0);
    await viewer.getByRole('button',{ name: 'Voting', exact: true }).click();
    await expect(viewer.getByRole('heading',{ name: 'Voting results', exact: true })).toBeVisible();
    await expect(viewer.getByRole('button',{ name: 'New voting session' })).toHaveCount(0);
    await page.reload(); await page.getByRole('button',{ name: 'Voting', exact: true }).click();
    await expect(page.getByRole('listitem',{ name: 'Rank 1, Synthetic voting card, 1 vote', exact: true })).toBeVisible();
    await page.getByRole('button',{ name: 'New voting session' }).click();
    await expect(page.getByRole('checkbox',{ name: 'Invite Synthetic Editor', exact: true })).not.toBeChecked();
    await page.getByRole('button',{ name: 'Back to results' }).click();
    await expect(page.getByRole('heading',{ name: 'Voting results', exact: true })).toBeVisible();
    await page.getByRole('button',{ name: 'Close voting controls' }).click();
    await page.mouse.click(point.x,point.y);
    await expect(page.locator('editor-toolbar').getByRole('button', { name: /^(Add comment|Open comments)$/, exact: true })).toBeVisible();
    const position = () => page.locator('affine-edgeless-root').evaluate((element,id) => {
      const model = (element as HTMLElement & { gfx: GfxController }).gfx.getElementById(id)!;
      return 'xywh' in model ? model.xywh : '';
    },h.shapeIds[0]!);
    const beforeMove = await position();
    await page.locator('editor-host').focus(); await page.keyboard.press('ArrowRight');
    await expect.poll(position).not.toBe(beforeMove);
    await expect(page.getByRole('button',{ name: 'Saved, Open save details', exact: true })).toBeVisible();
    await page.locator('editor-toolbar').getByRole('button', { name: /^(Add comment|Open comments)$/, exact: true }).click();
    await page.getByRole('textbox',{ name: 'Write a comment', exact: true }).fill('Synthetic discussion after voting');
    await page.getByRole('button',{ name: 'Send comment', exact: true }).click();
    await expect(page.getByTestId('comment-message')).toHaveText('Synthetic discussion after voting');
    await page.getByRole('button',{ name: 'Close comments', exact: true }).click();
    await page.getByRole('button',{ name: 'Voting', exact: true }).click();
    await page.getByRole('button',{ name: 'New voting session' }).click();
    await page.getByRole('checkbox',{ name: 'Invite Synthetic Owner', exact: true }).check();
    await expect(page.getByRole('spinbutton',{ name: 'Votes for Synthetic Owner', exact: true })).toHaveValue('5');
    await page.getByRole('button',{ name: 'Start voting', exact: true }).click();
    await page.getByText('Manage voting',{ exact: true }).click();
    await page.getByRole('button',{ name: 'Cancel voting', exact: true }).click();
    const cancel = page.getByRole('dialog',{ name: 'Cancel this voting session?' });
    await expect(cancel.getByRole('button',{ name: 'Keep voting' })).toBeFocused();
    await cancel.getByRole('button',{ name: 'Cancel voting', exact: true }).click();
    await expect(page.getByRole('heading',{ name: 'Voting canceled', exact: true })).toBeVisible();
    await expect(page.getByRole('listitem',{ name: /^Rank/ })).toHaveCount(0);
    expect(h.service.database.prepare('SELECT state FROM voting_sessions ORDER BY created_at').all()).toEqual([{ state: 'ended' },{ state: 'canceled' }]);
  } catch (error) {
    await info.attach('primary-failure', { body: String(error), contentType: 'text/plain' });
    if (!h.pages.owner.isClosed()) {
      await info.attach('owner-before-teardown', { body: await h.pages.owner.screenshot(), contentType: 'image/png' });
      await info.attach('owner-native-state', { body: JSON.stringify(await h.pages.owner.evaluate(() => {
        const root = document.querySelector('affine-edgeless-root') as (HTMLElement & { gfx?: GfxController }) | null;
        return { root: !!root, editing: root?.gfx?.selection.editing, selected: root?.gfx?.selection.selectedElements.map(model => model.id), text: document.body.innerText };
      })), contentType: 'application/json' });
    }
    throw error;
  } finally { releaseEnd(); await h.close(); }
});
