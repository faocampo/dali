import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures';
import { acceptanceService, createIdentityContexts } from './access-fixtures';
import { seedCollaborationShapes } from './collaboration-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';

for (const scenario of ['tracer', 'tabs', 'layout', 'roster-resize', 'idle', 'failure', 'many', 'loading', 'partial'] as const) test(`${scenario === 'tracer' ? '@05-03-01' : '@05-03-02'} participant presence: ${scenario}`, async ({ browser, baseURL }) => {
  const service = await acceptanceService(baseURL!);
  const identities = await createIdentityContexts(browser, service.origin);
  let failure: unknown;
  let releaseConnect = () => {};
  let releasePresence = () => {};
  const extraContexts: import('@playwright/test').BrowserContext[] = [];
  const extraPolls: Promise<void>[] = []; const extraPollErrors: string[] = []; let stopExtraPolls = false;
  try {
    const accounts = Object.fromEntries(await Promise.all(['owner', 'editor', 'viewer'].map(async role => {
      const context = identities.contexts[role as 'owner' | 'editor' | 'viewer'];
      return [role, (await (await context.request.get('/api/session')).json()).accountId];
    })));
    const response = await identities.contexts.owner.request.post('/api/boards', {
      headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': accounts.owner, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) },
      data: { operationId: randomUUID(), title: 'Synthetic presence board' },
    });
    expect(response.status()).toBe(201); const board = await response.json();
    for (const role of ['editor', 'viewer']) service.database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board.summary.id, accounts[role], role);
    const owner = identities.contexts.owner.pages()[0]!;
    const editor = identities.contexts.editor.pages()[0]!;
    const viewer = identities.contexts.viewer.pages()[0]!;
    await seedCollaborationShapes(owner, service.database, board.summary.id);
    if (scenario === 'loading') {
      const gate = new Promise<void>(resolve => { releaseConnect = resolve; });
      await owner.route('**/live/poll', async route => { await gate; await route.continue(); });
    }
    for (const page of [owner, editor, viewer]) {
      await page.goto(`/?board=${board.summary.id}`);
      if (scenario === 'loading' && page === owner) {
        await expect(owner.getByRole('status', { name: 'Participants loading', exact: true })).toBeVisible();
        releaseConnect();
      }
      await expect(page.locator('affine-edgeless-root')).toBeVisible();
      if (page === owner) {
        await expect(owner.getByRole('group', { name: 'Board participants: 1', exact: true })).toBeAttached();
        await expect(owner.locator('.participants-avatars button')).toHaveCount(0);
      }
    }
    const avatars = owner.locator('.participants-avatars');
    const roster = owner.getByRole('dialog', { name: 'People on this board', exact: true });
    await expect(avatars.getByRole('button', { name: 'Follow Synthetic Editor', exact: true })).toBeVisible();
    await expect(avatars.getByRole('button', { name: 'Follow Synthetic Viewer', exact: true })).toBeVisible();
    await expect(owner.getByRole('button', { name: /^People on this board:/ })).toHaveCount(0);
    await editor.bringToFront(); const pointerPacket = editor.waitForRequest(request => request.url().endsWith('/live/presence') && request.postDataJSON()?.presence?.cursor != null);
    await editor.mouse.move(400, 350);
    const transmittedPoint = (await pointerPacket).postDataJSON().presence.cursor as { x: number; y: number };
    await expect(owner.locator('.participant-cursor').filter({ hasText: 'Synthetic Editor' })).toBeVisible();
    await viewer.bringToFront(); await viewer.mouse.move(420, 360);
    await expect(owner.locator('.participant-cursor').filter({ hasText: 'Synthetic Viewer' })).toHaveCount(0);
    await editor.bringToFront(); await editor.locator('editor-host').focus(); await editor.keyboard.press('ControlOrMeta+a');
    await expect(owner.locator('.participant-selection')).toHaveCount(2);
    await expect(viewer.locator('.participant-selection')).toHaveCount(2);
    // Read refreshing overlay children atomically; a saved element handle can
    // detach between lookup and Playwright's separate bounding-box query.
    const cursorX = () => owner.evaluate(() => {
      const node = [...document.querySelectorAll('.participant-cursor')].find(node => node.textContent?.includes('Synthetic Editor'));
      return node ? Math.round(node.getBoundingClientRect().x) : null;
    });
    if (scenario === 'tracer') {
      // Use the point sent by the actual pointer event. Focusing the native
      // editor can subsequently scroll its viewport without moving the pointer.
      const modelPoint = [transmittedPoint.x, transmittedPoint.y];
      const assertProjection = async () => {
        await expect.poll(() => owner.locator('affine-edgeless-root').evaluate((element, point) => {
          const gfx = (element as HTMLElement & { gfx: import('@blocksuite/affine/std/gfx').GfxController }).gfx;
          const [x, y] = gfx.viewport.toViewCoord(point[0]!, point[1]!);
          // Native focus may scroll the shell without a resize or pointer
          // event. Compare against its actual on-screen origin, not cached top.
          const shell = element.closest('.affine-edgeless-viewport')!.getBoundingClientRect();
          const cursor = [...document.querySelectorAll('.participant-cursor')].find(node => node.textContent?.includes('Synthetic Editor'))?.getBoundingClientRect();
          return cursor ? [Math.round(cursor.x - x - shell.left), Math.round(cursor.y - y - shell.top)] : null;
        }, modelPoint)).toEqual([0, 0]);
        await expect(owner.locator('.participant-overlays')).toHaveCSS('pointer-events', 'none');
      };
      await assertProjection();
      await owner.getByRole('button', { name: /^Zoom, current/ }).click();
      await owner.getByRole('menuitemradio', { name: '50%', exact: true }).click();
      await expect(owner.getByRole('button', { name: 'Zoom, current 50%', exact: true })).toBeVisible();
      await assertProjection();
      const before = await cursorX(); expect(before).not.toBeNull();
      await owner.getByRole('button', { name: 'Hand', exact: true }).click();
      await owner.mouse.move(900, 550); await owner.mouse.down(); await owner.mouse.move(1000, 600, { steps: 8 }); await owner.mouse.up();
      await expect.poll(cursorX).toBeGreaterThan(before! + 50);
      await assertProjection();
      await owner.screenshot({ path: '/tmp/dali-presence-projection.png' });
    }
    if (scenario === 'tabs') {
      const second = await identities.contexts.editor.newPage(); await second.goto(`/?board=${board.summary.id}`);
      await expect(second.locator('affine-edgeless-root')).toBeVisible();
      await second.mouse.move(500, 400);
      const cursor = owner.locator('.participant-cursor').filter({ hasText: 'Synthetic Editor' });
      await expect.poll(cursorX).toBe(500);
      await expect(owner.getByRole('group', { name: 'Board participants: 3', exact: true })).toBeAttached();
      await editor.mouse.move(450, 380);
      await expect.poll(cursorX).toBe(450);
      await second.close();
      await expect(owner.getByRole('group', { name: 'Board participants: 3', exact: true })).toBeAttached();
      await expect(cursor).toHaveCount(1);
    }
    if (scenario === 'layout') {
      const longName = 'Synthetic participant with a deliberately long display name '.repeat(4).trim();
      service.database.prepare('UPDATE members SET display_name=? WHERE id=?').run(longName, accounts.editor);
      for (const width of [390, 1280, 640]) {
        await owner.setViewportSize({ width, height: 740 });
        const more = owner.getByRole('button', { name: 'More board actions', exact: true, expanded: false });
        if (await more.isVisible()) await more.click();
        const avatar = avatars.getByRole('button', { name: `Follow ${longName}`, exact: true });
        await avatar.hover(); const tooltip = avatar.getByRole('tooltip');
        await expect(tooltip).toContainText(longName);
        const bounds = (await tooltip.boundingBox())!;
        expect(bounds.x).toBeGreaterThanOrEqual(16); expect(bounds.x + bounds.width).toBeLessThanOrEqual(width - 16);
        expect(await owner.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      }
      await owner.setViewportSize({ width: 1280, height: 800 });
    }
    if (scenario === 'roster-resize') {
      // Three peers fit on desktop and expose the overflow trigger at 640px.
      const fourth = identities.contexts.nonMember.pages()[0]!;
      const session = await fourth.request.get('/api/session');
      expect(session.status()).toBe(200);
      const { accountId } = await session.json();
      service.database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board.summary.id, accountId, 'viewer');
      await fourth.goto(`/?board=${board.summary.id}`);
      await expect(owner.getByRole('group', { name: 'Board participants: 4', exact: true })).toBeVisible();
      await expect(avatars.getByRole('button')).toHaveCount(3);
      await owner.bringToFront(); await owner.setViewportSize({ width: 640, height: 400 });
      await owner.getByRole('button', { name: 'More board actions', exact: true }).press('Enter');
      const overflow = owner.getByRole('button', { name: /^1 more participants?$/ });
      await overflow.press('Enter');
      await expect(roster.getByRole('listitem')).toHaveCount(3);
      const bounds = await roster.boundingBox();
      expect(bounds).not.toBeNull();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(640);
      expect(await roster.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
      await owner.keyboard.press('Escape');
      await expect(roster).toBeHidden();
      await expect(overflow).toBeFocused();
      expect(identities.runtimeErrors).toEqual([]);
      return;
    }
    if (scenario === 'partial') {
      service.database.prepare("UPDATE members SET display_name='' WHERE id=?").run(accounts.editor);
      const avatar = avatars.getByRole('button', { name: 'Follow Participant', exact: true });
      await expect(avatar).toBeVisible(); await avatar.hover();
      await expect(avatar.getByRole('tooltip')).not.toContainText(accounts.editor);
      await expect(avatar.getByRole('tooltip')).not.toContainText('editor@example.org');
    }
    if (scenario === 'idle') {
      const avatar = avatars.getByRole('button', { name: 'Follow Synthetic Editor', exact: true });
      await expect(avatar).toHaveAttribute('data-idle', 'true', { timeout: 40000 });
      await expect(avatar.locator('.participant-avatar')).toHaveCSS('opacity', '0.55');
      await editor.mouse.move(420, 370); await expect(avatar).not.toHaveAttribute('data-idle', 'true');
      await expect(avatar.locator('.participant-avatar')).toHaveCSS('opacity', '1');
    }
    if (scenario === 'failure') {
      let recovering = false;
      const publication = new Promise<void>(resolve => { releasePresence = resolve; });
      await owner.route('**/live/presence', async route => {
        if (!recovering) { await route.fulfill({ status: 200, contentType: 'application/json', body: '{' }); return; }
        await publication; await route.continue();
      });
      await owner.mouse.move(550, 450);
      const retry = owner.getByRole('button', { name: 'Retry presence', exact: true });
      await expect(retry).toBeVisible();
      const healthyPoll = owner.waitForResponse(response => response.url().endsWith('/live/poll') && response.ok());
      await editor.mouse.move(480, 380);
      await healthyPoll;
      await expect(retry).toBeVisible();
      await retry.focus();
      await expect(retry).toBeFocused();
      // Keep the actual successful publication behind the complete keyboard
      // action. An immediate response removes the button during locator.press,
      // causing Playwright to retry a control that has correctly disappeared.
      recovering = true;
      await retry.press('Enter');
      releasePresence();
      await expect(owner.getByRole('group', { name: 'Board participants: 3', exact: true })).toBeAttached();
      await owner.unroute('**/live/presence');
      await owner.keyboard.press('Escape');
    }
    if (scenario === 'many') {
      for (let i = 0; i < 18; i++) {
        service.provider.setFaults({ claims: { sub: `synthetic-presence-${i}`, name: `Synthetic Participant ${i}`, email: `participant-${i}@example.org` } });
        const context = await browser.newContext({ baseURL: service.origin }); extraContexts.push(context);
        context.on('page', page => { page.on('pageerror', error => identities.runtimeErrors.push(error.message)); page.on('console', message => { if (message.type() === 'error') identities.runtimeErrors.push(message.text()); }); });
        const page = await context.newPage(); await page.goto('/auth/start');
        await page.getByRole('link', { name: 'Synthetic Editor', exact: true }).click();
        await page.waitForURL(url => url.origin === service.origin && !url.pathname.startsWith('/auth/'));
        service.provider.setFaults({});
        const accountId = (await (await context.request.get('/api/session')).json()).accountId;
        service.database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board.summary.id, accountId, 'viewer');
        const joined = await context.request.post(`/api/boards/${board.summary.id}/live/connect`, { headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': accountId, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) }, data: { tabId: randomUUID() } });
        expect(joined.status()).toBe(200);
        const connection = await joined.json() as { connectionId: string; revision: number; epoch: string; presenceVersion?: string };
        // These roster-only clients must maintain their real authenticated
        // connections while later identities complete sign-in. Bare connects
        // correctly expire after 30 seconds on slower browser runs.
        extraPolls.push((async () => {
          let cursor = connection;
          try {
            while (!stopExtraPolls) {
              const polled = await context.request.post(`/api/boards/${board.summary.id}/live/poll`, {
                headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': accountId, 'X-Dali-Recovery-Epoch': connection.epoch },
                data: { connectionId: connection.connectionId, revision: cursor.revision, epoch: connection.epoch, presenceVersion: cursor.presenceVersion, waitMs: 1000 },
              });
              if (stopExtraPolls) break;
              if (polled.status() !== 200) throw new Error(`Synthetic participant poll returned ${polled.status()}`);
              cursor = await polled.json();
            }
          } catch (error) { if (!stopExtraPolls) extraPollErrors.push(String(error)); }
        })());
        if (i === 16) await expect(owner.getByRole('group', { name: 'Board participants: 20', exact: true })).toBeAttached();
      }
      await expect(owner.getByRole('group', { name: 'Board participants: 21', exact: true })).toBeAttached();
      await owner.getByRole('button', { name: '17 more participants', exact: true }).click();
      await expect(roster.getByRole('listitem')).toHaveCount(20);
      await expect(owner.locator('.participants-avatars')).toContainText('+17');
      expect(await roster.evaluate(element => element.scrollHeight > element.clientHeight)).toBe(true);
      await owner.screenshot({ path: '/tmp/dali-presence-many.png' });
      await owner.bringToFront(); await owner.setViewportSize({ width: 640, height: 700 });
      const bounds = (await roster.boundingBox())!; expect(bounds.x).toBeGreaterThanOrEqual(16); expect(bounds.x + bounds.width).toBeLessThanOrEqual(624);
      await owner.keyboard.press('Escape');
      await expect(owner.getByRole('button', { name: '18 more participants', exact: true })).toBeFocused();
      // This is roster projection coverage; concurrent native editing is the later load plan.
      expect(extraPollErrors).toEqual([]); expect(identities.runtimeErrors).toEqual([]); return;
    }
    const disconnected = service.acknowledgedDisconnects(accounts.editor!);
    await editor.goto('/');
    await expect.poll(() => service.acknowledgedDisconnects(accounts.editor!)).toBeGreaterThan(disconnected);
    await expect(owner.getByRole('group', { name: 'Board participants: 2', exact: true })).toBeAttached();
    await expect(owner.locator('.participant-cursor').filter({ hasText: 'Synthetic Editor' })).toHaveCount(0);
    expect(identities.runtimeErrors).toEqual([]);
  } catch (error) { failure = error; throw error; }
  finally { releaseConnect(); releasePresence(); stopExtraPolls = true; await Promise.all(extraContexts.map(context => context.close())); await Promise.all(extraPolls); try { await identities.close(); } catch (error) { if (!failure) throw error; } finally { await service.close(); } }
});
