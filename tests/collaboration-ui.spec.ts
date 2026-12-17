import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import { seedCollaborationShapes } from './collaboration-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { shapeBounds } from './collaboration-fixtures';

test('@05-09-02 reservation progress and long conflict feedback remain readable at 320px', async ({ browser, baseURL }) => {
  const service = await acceptanceService(baseURL!);
  const actors = await createIdentityContexts(browser, service.origin);
  let release = () => {};
  let failure: unknown;
  try {
    const owner = actors.contexts.owner.pages()[0]!;
    const editor = actors.contexts.editor.pages()[0]!;
    const account = (await (await owner.request.get('/api/session')).json()).accountId;
    const editorAccount = (await (await editor.request.get('/api/session')).json()).accountId;
    const name = 'Synthetic collaborator with a deliberately long display name '.repeat(3).trim();
    service.database.prepare('UPDATE members SET display_name=? WHERE id=?').run(name, account);
    const created = await owner.request.post('/api/boards', {
      headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) },
      data: { operationId: randomUUID(), title: 'Synthetic reservation feedback' },
    });
    expect(created.status()).toBe(201); const board = (await created.json()).summary.id;
    const expectedConflicts: string[] = [];
    editor.on('console', message => {
      if (message.type() === 'error' && message.location().url === `${service.origin}/api/boards/${board}/live/reserve` &&
          message.text() === 'Failed to load resource: the server responded with a status of 409 (Conflict)') expectedConflicts.push(`editor: ${message.text()}`);
    });
    service.database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board, editorAccount, 'editor');
    const [shape] = await seedCollaborationShapes(owner, service.database, board);
    for (const page of [owner, editor]) { await page.goto(`/?board=${board}`); await expect(page.locator('affine-edgeless-root')).toBeVisible(); }
    const point = (page: typeof owner) => page.locator('affine-edgeless-root').evaluate((element, id) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const model = gfx.getElementById(id!)!;
      if (!('elementBound' in model)) throw new Error('Missing native shape');
      const bound = model.elementBound; const [x, y] = gfx.viewport.toViewCoord(bound.x + bound.w / 2, bound.y + bound.h / 2);
      const rect = element.getBoundingClientRect(); return { x: x + rect.left, y: y + rect.top };
    }, shape);
    await owner.bringToFront();
    const ownerPoint = await point(owner); await owner.mouse.dblclick(ownerPoint.x, ownerPoint.y);
    await expect(owner.locator('edgeless-shape-text-editor [contenteditable=true]')).toBeFocused();
    await owner.keyboard.insertText('Held synthetic text');
    const before = await shapeBounds(editor, shape!);
    const held = new Promise<void>(resolve => { release = resolve; });
    await editor.route('**/live/reserve', async route => { await held; await route.continue(); });
    const editorPoint = await point(editor); await editor.mouse.move(editorPoint.x, editorPoint.y); await editor.mouse.down();
    const waiting = editor.getByRole('status').filter({ hasText: 'Waiting for editing access' });
    await expect(waiting).toBeVisible(); expect(await shapeBounds(editor, shape!)).toBe(before);
    release();
    const conflict = editor.getByRole('status').filter({ hasText: `${name} is editing this object` });
    await expect(conflict).toBeVisible(); await editor.mouse.up();
    await editor.setViewportSize({ width: 320, height: 700 });
    const bounds = await conflict.boundingBox(); expect(bounds).not.toBeNull();
    expect(bounds!.x).toBeGreaterThanOrEqual(0); expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320);
    expect(await conflict.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(await shapeBounds(editor, shape!)).toBe(before);
    expect(actors.runtimeErrors).toEqual(expectedConflicts); actors.runtimeErrors.length = 0;
  } catch (error) { failure = error; throw error; }
  finally { release(); try { await actors.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

test('@05-09-01 compact participant roster preserves keyboard focus with reduced motion', async ({ browser, baseURL }) => {
  const service = await acceptanceService(baseURL!);
  const actors = await createIdentityContexts(browser, service.origin);
  try {
    const owner = actors.contexts.owner.pages()[0]!;
    const editor = actors.contexts.editor.pages()[0]!;
    const account = (await (await owner.request.get('/api/session')).json()).accountId;
    const editorAccount = (await (await editor.request.get('/api/session')).json()).accountId;
    const created = await owner.request.post('/api/boards', {
      headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) },
      data: { operationId: randomUUID(), title: 'Synthetic compact collaboration' },
    });
    expect(created.status()).toBe(201); const board = (await created.json()).summary.id;
    service.database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board, editorAccount, 'editor');
    await seedCollaborationShapes(owner, service.database, board);
    await owner.setViewportSize({ width: 320, height: 700 }); await owner.emulateMedia({ reducedMotion: 'reduce' });
    await owner.goto(`/?board=${board}`); await expect(owner.locator('affine-edgeless-root')).toBeVisible();
    await owner.bringToFront();
    await owner.getByRole('button', { name: 'More board actions', exact: true }).press('Enter');
    await expect(owner.getByRole('group', { name: 'Board participants: 1', exact: true })).toBeAttached();
    await expect(owner.locator('.participants-avatars button')).toHaveCount(0);
    await editor.goto(`/?board=${board}`); await expect(editor.locator('affine-edgeless-root')).toBeVisible();
    const avatar = owner.getByRole('button', { name: 'Follow Synthetic Editor', exact: true });
    await owner.bringToFront();
    await avatar.focus(); await expect(avatar).toBeFocused(); await avatar.hover();
    await expect(avatar.getByRole('tooltip')).toContainText('Synthetic Editor');
    const box = await avatar.getByRole('tooltip').boundingBox(); expect(box).not.toBeNull(); expect(box!.x).toBeGreaterThanOrEqual(0); expect(box!.x + box!.width).toBeLessThanOrEqual(320);
    await expect(owner.getByRole('button', { name: /^People on this board/ })).toHaveCount(0);
    expect(actors.runtimeErrors).toEqual([]);
  } finally { await actors.close(); await service.close(); }
});

test('@05-09-02 connection failure and held reconnect preserve readable status and prevent duplicate requests', async ({ browser, baseURL }) => {
  const service = await acceptanceService(baseURL!);
  const actors = await createIdentityContexts(browser, service.origin);
  let interrupt = () => {}; let release = () => {};
  try {
    const owner = actors.contexts.owner.pages()[0]!;
    const account = (await (await owner.request.get('/api/session')).json()).accountId;
    const created = await owner.request.post('/api/boards', {
      headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) },
      data: { operationId: randomUUID(), title: 'Synthetic connection status' },
    });
    expect(created.status()).toBe(201); const board = (await created.json()).summary.id;
    await seedCollaborationShapes(owner, service.database, board);
    const pollHeld = new Promise<void>(resolve => { interrupt = resolve; });
    await owner.route('**/live/poll', async route => { await pollHeld; await route.fulfill({ status: 200, contentType: 'application/json', body: '{' }); });
    await owner.goto(`/?board=${board}`); await expect(owner.locator('affine-edgeless-root')).toBeVisible();
    interrupt();
    const reconnect = owner.getByRole('button', { name: 'Reconnect', exact: true });
    await expect(reconnect).toBeVisible();
    await owner.setViewportSize({ width: 320, height: 700 });
    const status = owner.locator('.board-connection');
    expect(await status.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await expect(status).toContainText('Disconnected');
    await owner.unroute('**/live/poll');
    const checkHeld = new Promise<void>(resolve => { release = resolve; }); let requests = 0;
    await owner.route(`**/api/boards/${board}/live/connect`, async route => { requests++; await checkHeld; await route.continue(); });
    await reconnect.click(); await expect(reconnect).toBeDisabled();
    await expect(status).toContainText('Checking access');
    await expect.poll(() => requests).toBe(1);
    await reconnect.evaluate(el => (el as HTMLButtonElement).click());
    expect(requests).toBe(1);
    release(); await expect(status).toHaveCount(0);
    await owner.getByRole('button', { name: 'More board actions', exact: true }).click();
    await expect(owner.getByRole('group', { name: 'Board participants: 1', exact: true })).toBeAttached();
    expect(actors.runtimeErrors).toEqual([]);
  } finally { interrupt(); release(); await actors.close(); await service.close(); }
});
