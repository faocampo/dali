import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts, syntheticCanaries } from './access-fixtures';
import { seedCollaborationShapes, moveNativeShape, shapeBounds } from './collaboration-fixtures';
import { journalRows } from './recovery-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';

for (const pending of ['gesture', 'image'] as const) test(`@05-07-01 active downgrade preserves pending ${pending} while Viewer receives latest changes`, async ({ browser, baseURL }) => {
  const service = await acceptanceService(baseURL!); const actors = await createIdentityContexts(browser, service.origin);
  let failure: unknown; let release = () => {};
  try {
    const owner = actors.contexts.owner.pages()[0]!; const editor = actors.contexts.editor.pages()[0]!;
    const account = (await (await owner.request.get('/api/session')).json()).accountId;
    const editorAccount = (await (await editor.request.get('/api/session')).json()).accountId;
    const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) };
    const created = await owner.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic access transitions' } });
    expect(created.status()).toBe(201); const board = (await created.json()).summary.id;
    service.database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board, editorAccount, 'editor');
    const [first, second] = await seedCollaborationShapes(owner, service.database, board);
    for (const page of [owner, editor]) { await page.goto(`/?board=${board}`); await expect(page.locator('editor-host')).toBeVisible(); }
    let entered!: () => void; const waiting = new Promise<void>(resolve => { entered = resolve; }); const held = new Promise<void>(resolve => { release = resolve; });
    await editor.route('**/docs/*/push', async route => { entered(); await held; await route.fulfill({ status: 200, contentType: 'application/json', body: '{' }); });
    await editor.route('**/blobs/*', async route => { if (route.request().method() !== 'PUT') { await route.continue(); return; } entered(); await held; await route.fulfill({ status: 200, contentType: 'application/json', body: '{' }); });
    if (pending === 'gesture') { await moveNativeShape(editor, first!, 70); await waiting; }
    else {
      await editor.locator('input[type=file][accept="image/*"]').setInputFiles({ name: 'Synthetic pending.png', mimeType: 'image/png', buffer: syntheticCanaries().imageBytes });
      await waiting;
      await expect.poll(() => editor.evaluate(() => new Promise<boolean>((resolve, reject) => {
        const request = indexedDB.open('dali-account-recovery-v1', 2); request.onerror = () => reject(request.error);
        request.onsuccess = () => { const db = request.result; const tx = db.transaction('journal'); const rows = tx.objectStore('journal').getAll(); tx.oncomplete = () => { db.close(); resolve(rows.result.some(row => row.kind === 'blob')); }; };
      }))).toBe(true);
    }
    await expect.poll(async () => (await journalRows(editor)).length).toBeGreaterThan(0);
    const retained = await journalRows(editor);
    const grants = await (await owner.request.get(`/api/boards/${board}/grants`, { headers })).json();
    const grant = grants.grants.find((row: { memberId: string }) => row.memberId === editorAccount);
    expect((await owner.request.patch(`/api/boards/${board}/grants/${grant.id}`, { headers, data: { operationId: randomUUID(), revision: grant.revision, role: 'viewer' } })).status()).toBe(200);
    await expect(editor.getByText('Your access is now read-only. Local changes are kept in this browser until editing access is restored.', { exact: true })).toBeVisible();
    release(); await expect(editor.locator('editor-host')).toBeVisible();
    expect(await shapeBounds(editor, first!)).toBe('[0,0,160,120]');
    expect(await journalRows(editor)).toEqual(expect.arrayContaining(retained));
    await expect(editor.getByRole('button', { name: 'Create private copy', exact: true })).toHaveCount(0);
    const released = owner.waitForResponse(response => response.url().endsWith('/live/release') && response.ok());
    await moveNativeShape(owner, second!, 45); await released;
    await expect.poll(() => shapeBounds(editor, second!)).toBe('[445,40,160,120]');
    expect(await journalRows(editor)).toEqual(expect.arrayContaining(retained));
    expect(actors.runtimeErrors).toEqual([]);
  } catch (error) { failure = error; throw error; }
  finally { release(); try { await actors.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});

for (const scenario of ['unchanged', 'changed', 'check-error', 'revoked-again'] as const) test(`@05-07-02 revoked access hides content and explicitly recovers ${scenario}`, async ({ browser, baseURL }) => {
  const service = await acceptanceService(baseURL!); const actors = await createIdentityContexts(browser, service.origin);
  let failure: unknown; let release = () => {};
  try {
    const owner = actors.contexts.owner.pages()[0]!; const editor = actors.contexts.editor.pages()[0]!;
    const account = (await (await owner.request.get('/api/session')).json()).accountId;
    const editorAccount = (await (await editor.request.get('/api/session')).json()).accountId;
    const headers = { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': account, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) };
    const created = await owner.request.post('/api/boards', { headers, data: { operationId: randomUUID(), title: 'Synthetic access restoration' } });
    expect(created.status()).toBe(201); const board = (await created.json()).summary.id;
    service.database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board, editorAccount, 'editor');
    const deniedErrors: string[] = [];
    editor.on('console', message => {
      if (message.type() === 'error' && message.text() === 'Failed to load resource: the server responded with a status of 404 (Not Found)' &&
          message.location().url.startsWith(`${service.origin}/api/boards/${board}/live/`)) deniedErrors.push(`editor: ${message.text()}`);
    });
    const [first, second] = await seedCollaborationShapes(owner, service.database, board);
    for (const page of [owner, editor]) { await page.goto(`/?board=${board}`); await expect(page.locator('editor-host')).toBeVisible(); }
    let entered!: () => void; const waiting = new Promise<void>(resolve => { entered = resolve; }); const held = new Promise<void>(resolve => { release = resolve; });
    let finished!: () => void; const handled = new Promise<void>(resolve => { finished = resolve; });
    await editor.route('**/docs/*/push', async route => { entered(); await held; try { await route.fulfill({ status: 200, contentType: 'application/json', body: '{' }); } finally { finished(); } });
    await moveNativeShape(editor, first!, 70); await waiting; const retained = await journalRows(editor); expect(retained.length).toBeGreaterThan(0);
    const grants = await (await owner.request.get(`/api/boards/${board}/grants`, { headers })).json();
    const grant = grants.grants.find((row: { memberId: string }) => row.memberId === editorAccount);
    expect((await owner.request.delete(`/api/boards/${board}/grants/${grant.id}`, { headers, data: { operationId: randomUUID(), revision: grant.revision } })).status()).toBe(200);
    const heading = editor.getByRole('heading', { name: 'Your access to this board has been removed', exact: true });
    await expect(heading).toBeVisible(); await expect(heading).toBeFocused();
    await expect(editor.locator('editor-host')).toHaveCount(0); await expect(editor.getByRole('dialog')).toHaveCount(0);
    await expect(editor.getByRole('button', { name: /Download|Create private copy/ })).toHaveCount(0);
    expect(await journalRows(editor)).toEqual(expect.arrayContaining(retained));
    release(); await handled; await editor.unroute('**/docs/*/push');
    if (scenario === 'check-error') {
      let finishCheck!: () => void; const checkHeld = new Promise<void>(resolve => { finishCheck = resolve; });
      await editor.route(`**/api/boards/${board}`, async route => { await checkHeld; await route.fulfill({ status: 200, contentType: 'application/json', body: '{' }); });
      await editor.getByRole('button', { name: 'Check access', exact: true }).click();
      await expect(editor.getByRole('button', { name: 'Check access', exact: true })).toBeDisabled();
      await expect(editor.getByRole('status')).toHaveText('Checking access…');
      await editor.setViewportSize({ width: 320, height: 568 });
      expect(await editor.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      finishCheck();
      await expect(editor.getByRole('alert')).toContainText('Access could not be checked');
      expect(await journalRows(editor)).toEqual(expect.arrayContaining(retained));
      await editor.unroute(`**/api/boards/${board}`);
    }
    if (scenario === 'changed') { const done = owner.waitForResponse(r => r.url().endsWith('/live/release') && r.ok()); await moveNativeShape(owner, second!, 45); await done; }
    const current = await (await owner.request.get(`/api/boards/${board}/grants`, { headers })).json();
    expect((await owner.request.post(`/api/boards/${board}/grants`, { headers, data: { operationId: randomUUID(), revision: current.revision, memberId: editorAccount, role: 'editor' } })).status()).toBe(200);
    await editor.getByRole('button', { name: scenario === 'check-error' ? 'Try checking again' : 'Check access', exact: true }).click();
    const dialog = editor.getByRole('dialog', { name: scenario === 'changed' ? 'This board changed while you were away' : 'Editing access restored', exact: true });
    await expect(dialog).toBeVisible(); expect(await journalRows(editor)).toEqual(expect.arrayContaining(retained));
    expect(await shapeBounds(owner, first!)).toBe('[0,0,160,120]');
    if (scenario === 'revoked-again') {
      const active = await (await owner.request.get(`/api/boards/${board}/grants`, { headers })).json();
      const restoredGrant = active.grants.find((row: { memberId: string }) => row.memberId === editorAccount);
      expect((await owner.request.patch(`/api/boards/${board}/grants/${restoredGrant.id}`, { headers, data: { operationId: randomUUID(), revision: restoredGrant.revision, role: 'viewer' } })).status()).toBe(200);
      await expect(dialog).toHaveCount(0);
      await expect(editor.getByText('Your access is now read-only. Local changes are kept in this browser until editing access is restored.', { exact: true })).toBeVisible();
      expect(await journalRows(editor)).toEqual(expect.arrayContaining(retained));
    } else if (scenario !== 'changed') {
      await dialog.getByRole('button', { name: 'Restore pending edits', exact: true }).click();
      await expect.poll(() => shapeBounds(owner, first!)).toBe('[70,40,160,120]');
    } else await expect(dialog.getByRole('button', { name: 'Create private copy', exact: true })).toBeVisible();
    for (const expected of deniedErrors) { const index = actors.runtimeErrors.indexOf(expected); expect(index).toBeGreaterThanOrEqual(0); actors.runtimeErrors.splice(index, 1); }
    expect(actors.runtimeErrors).toEqual([]);
  } catch (error) { failure = error; throw error; }
  finally { release(); try { await actors.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});
