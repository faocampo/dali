import { randomUUID } from 'node:crypto';
import type { Browser, BrowserContext, Page, Request, Route } from '@playwright/test';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import { acceptanceService, accessIdentityLabels } from './access-fixtures';
import { seedCollaborationShapes } from './collaboration-fixtures';
import { readRecoveryEpoch } from '../server/storage/recovery-state';
import { expect } from './fixtures';

export type FollowRole = 'owner' | 'editor' | 'viewer';
/** Each scenario owns just its chosen accounts, all authenticated through synthetic OIDC. */
export async function setupFollowBoard(browser: Browser, baseURL: string, roles: FollowRole[] = ['owner', 'viewer'], agentClients?: string) {
  const service = await acceptanceService(baseURL, agentClients);
  const contexts = {} as Record<FollowRole, BrowserContext>;
  const pages = {} as Record<FollowRole, Page>;
  const accounts = {} as Record<FollowRole, string>;
  const errors: { page: Page; text: string; resourceUrl?: string }[] = [];
  const expectedConflicts: { page: Page; url: string; after: number }[] = [];
  const deniedThumbnails: { page: Page; url: string; after: number }[] = [];
  const revokedReads: { page: Page; url: string; after: number }[] = [];
  const revokedPolls: { page: Page; url: string; after: number }[] = [];
  const revokedSessions: { page: Page; url: string; after: number }[] = [];
  const barriers: { dispose(): Promise<void> }[] = [];
  const revokedReadPages = new Set<Page>();
  const close = async () => {
    try {
      await Promise.all(barriers.map(barrier => barrier.dispose()));
      await Promise.all([...revokedReadPages].map(page => page.unrouteAll({ behavior: 'wait' })));
      await Promise.all(Object.values(contexts).map(context => context.close()));
    } finally { await service.close(); }
    const unexpected = errors.filter((error, index) => {
      const expired = revokedPolls.findIndex(item => index >= item.after && error.page === item.page && error.resourceUrl === item.url && error.text === 'Failed to load resource: the server responded with a status of 409 (Conflict)');
      if (expired >= 0) { revokedPolls.splice(expired, 1); return false; }
      const session = revokedSessions.findIndex(item => index >= item.after && error.page === item.page && error.resourceUrl === item.url && error.text === 'Failed to load resource: the server responded with a status of 401 (Unauthorized)');
      if (session >= 0) { revokedSessions.splice(session,1);return false; }
      const allowed = expectedConflicts.findIndex(item => index >= item.after && error.page === item.page &&
        error.resourceUrl === item.url && error.text === 'Failed to load resource: the server responded with a status of 409 (Conflict)');
      if (allowed < 0) {
        const denied = deniedThumbnails.findIndex(item => index >= item.after && error.page === item.page && error.resourceUrl === item.url && error.text === 'Failed to load resource: the server responded with a status of 403 (Forbidden)');
        if (denied < 0) {
          const revoked = revokedReads.findIndex(item => index >= item.after && error.page === item.page && error.resourceUrl === item.url && error.text === 'Failed to load resource: the server responded with a status of 404 (Not Found)');
          if (revoked < 0) return true;
          revokedReads.splice(revoked, 1); return false;
        }
        deniedThumbnails.splice(denied, 1); return false;
      }
      expectedConflicts.splice(allowed, 1); // At most one browser message per proved rejected request.
      return false;
    });
    expect(unexpected.map(({ text, resourceUrl }) => ({ text, resourceUrl })), 'unexpected console/page errors in owned contexts').toEqual([]);
  };
  try {
    for (const role of roles) {
      const context = await browser.newContext({ baseURL: service.origin }); contexts[role] = context;
      context.on('page', page => {
        page.on('pageerror', error => errors.push({ page, text: error.message }));
        page.on('console', message => { if (message.type() === 'error') errors.push({ page, text: message.text(), resourceUrl: message.location().url }); });
      });
      const page = await context.newPage(); pages[role] = page;
      await page.goto('/auth/start');
      await page.getByRole('link', { name: accessIdentityLabels[role], exact: true }).click();
      await page.waitForURL(url => url.origin === service.origin && !url.pathname.startsWith('/auth/'));
      // Opening a board replaces the sign-in destination. Let the authenticated
      // library finish loading its typefaces before leaving that document.
      await expect(page.getByRole('heading', { name: 'Your boards', exact: true })).toBeVisible();
      await expect(page.getByText('Loading your boards…', { exact: true })).toHaveCount(0);
      await page.evaluate(() => document.fonts.ready);
      const session = await context.request.get('/api/session'); expect(session.status(), 'fixture authenticated session').toBe(200);
      accounts[role] = (await session.json()).accountId;
    }
    const response = await contexts.owner.request.post('/api/boards', {
      headers: { Origin: service.origin, 'X-Dali-Request': '1', 'X-Dali-Account': accounts.owner, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(service.database) },
      data: { operationId: randomUUID(), title: 'Synthetic follow board' },
    });
    expect(response.status(), 'fixture board creation').toBe(201);
    const board = await response.json() as { summary: { id: string } };
    for (const role of roles.filter(role => role !== 'owner'))
      service.database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board.summary.id, accounts[role], role);
    const shapeIds = await seedCollaborationShapes(pages.owner, service.database, board.summary.id);
    const open = async (page: Page) => { await page.goto(`/?board=${board.summary.id}`); await expect(page.locator('affine-edgeless-root')).toBeVisible(); };
    for (const role of roles) await open(pages[role]);
    /** Only D11's deliberate cancel-before-start may produce this resource error. */
    const expectRetiredPresentationStart = async (request: Request) => {
      const page = request.frame().page(), url = `${service.origin}/api/boards/${board.summary.id}/live/presentation/start`;
      expect(page).toBe(pages.owner); expect(request.url()).toBe(url); expect(request.method()).toBe('POST');
      const after = errors.length;
      const response = await page.waitForResponse(value => value.request() === request);
      expect(response.status()).toBe(409);
      expect(await response.json()).toEqual({ code: 'PRESENTATION_RETIRED' });
      await response.finished();
      expectedConflicts.push({ page, url, after });
    };
    // Consume at most one browser resource error, after proving a denial on this exact object.
    const expectReservationConflict = async (objectId: string) => {
      const page = pages.editor;
      const url = service.origin + '/api/boards/' + board.summary.id + '/live/reserve';
      const after = errors.length;
      const response = await page.waitForResponse(value => value.url() === url && value.request().method() === 'POST');
      expect(response.request().headers()['x-dali-account']).toBe(accounts.editor);
      expect(response.request().postDataJSON().objectIds).toEqual([objectId]);
      expect(response.status()).toBe(409);
      expect(await response.json()).toEqual({ code: 'OBJECT_RESERVED', editor: accessIdentityLabels.owner });
      await response.finished();
      expectedConflicts.push({ page, url, after });
    };
    const expectThumbnailRevocation = async (page: Page) => {
      expect(page).toBe(pages.editor);
      const url = `${service.origin}/api/boards/${board.summary.id}/thumbnail`, after = errors.length;
      const observe = async (route: Route) => {
        const response = await route.fetch();
        if (route.request().method() === 'PUT' && response.status() === 403) {
          const grant = service.database.prepare('SELECT role FROM board_grants WHERE board_id=? AND member_id=?').get(board.summary.id, accounts.editor) as { role: string } | undefined;
          expect(grant?.role).toBe('viewer');
          expect(route.request().headers()['x-dali-account']).toBe(accounts.editor);
          expect(await response.json()).toEqual({ code: 'CAPABILITY_REQUIRED' });
          deniedThumbnails.push({ page, url, after });
        }
        await route.fulfill({ response });
      };
      await page.route(url, observe);
      return () => page.unroute(url, observe);
    };
    const denialBarrier = async (page: Page, status: 401 | 404, holdPoll = true) => {
      const role = roles.find(role => pages[role] === page); expect(role).toBeDefined();
      revokedReadPages.add(page);
      const after = errors.length;
      const urls = ['timer','live/poll','live/disconnect'].map(suffix => `${service.origin}/api/boards/${board.summary.id}/${suffix}`);
      let arrived!: () => void, release!: () => void, delivered!: () => void;
      const entered = new Promise<void>(resolve => { arrived = resolve; });
      const gate = new Promise<void>(resolve => { release = resolve; });
      const delivery = new Promise<void>(resolve => { delivered = resolve; });
      let originalPoll: { connectionId: string; epoch: string } | undefined;
      const observe = async (route: Route) => {
        if (route.request().url() === urls[1]) {
          if (holdPoll && status === 404 && !originalPoll) {
            const body = route.request().postDataJSON();
            expect(typeof body.connectionId).toBe('string'); expect(body.connectionId.length).toBeGreaterThan(0);
            expect(body.epoch).toBe(readRecoveryEpoch(service.database));
            expect(service.database.prepare('SELECT role FROM board_grants WHERE board_id=? AND member_id=?').get(board.summary.id, accounts[role!])).toEqual({ role: 'viewer' });
            originalPoll = { connectionId: body.connectionId, epoch: body.epoch };
          }
          arrived();
        }
        await gate;
        const response = await route.fetch();
        if (holdPoll && status === 404 && route.request().url() === urls[1] && response.status() === 409) {
          // Another revoked read can retire this exact original connection
          // before its held poll is delivered. Other conflicts remain failures.
          expect(originalPoll).toBeDefined();
          const body = route.request().postDataJSON();
          expect({ connectionId: body.connectionId, epoch: body.epoch }).toEqual(originalPoll);
          expect(route.request().method()).toBe('POST');
          expect(route.request().headers()['x-dali-account']).toBe(accounts[role!]);
          expect(response.url()).toBe(urls[1]);
          expect(service.database.prepare('SELECT role FROM board_grants WHERE board_id=? AND member_id=?').get(board.summary.id, accounts[role!])).toBeUndefined();
          expect(await response.json()).toEqual({ code: 'CONNECTION_EXPIRED' });
          revokedPolls.push({ page, url: urls[1]!, after });
        }
        if (response.status() === status) {
          expect(route.request().headers()['x-dali-account']).toBe(accounts[role!]);
          expect(response.url()).toBe(route.request().url());
          if (status === 404) {
            expect(service.database.prepare('SELECT role FROM board_grants WHERE board_id=? AND member_id=?').get(board.summary.id, accounts[role!])).toBeUndefined();
          }
          expect(await response.json()).toEqual({ code: status === 404 ? 'BOARD_UNAVAILABLE' : 'SESSION_REQUIRED' });
          (status === 404 ? revokedReads : revokedSessions).push({page,url:response.url(),after});
        }
        await route.fulfill({response});
        if (route.request().url() === urls[1]) delivered();
      };
      for (const url of urls) await page.route(url, observe);
      barriers.push({ async dispose() { release(); } });
      if (holdPoll) await entered; else release();
      return async () => { release(); await delivery; };
    };
    const expectBoardReadRevocation = async (page: Page, holdPoll = false) => {
      expect(page).toBe(pages.viewer);
      return denialBarrier(page,404,holdPoll);
    };
    const expectSessionRevocation = (page: Page) => denialBarrier(page,401);
    return { service, contexts, pages, accounts, boardId: board.summary.id, shapeIds, close, open, expectThumbnailRevocation, expectBoardReadRevocation, expectSessionRevocation,
      expectRetiredPresentationStart, expectReservationConflict,
      revision: () => readBoardRevision(service.database, board.summary.id),
      barrier: async (page: Page, suffix: string) => { const value = await deferredLiveRequest(page, suffix); barriers.push(value); return value; } };
  } catch (error) { await close(); throw error; }
}
export function readBoardRevision(database: Awaited<ReturnType<typeof acceptanceService>>['database'], boardId: string) {
  const row = database.prepare('SELECT revision FROM boards WHERE id=?').get(boardId) as { revision: number } | undefined;
  if (!row) throw new Error('Fixture board missing'); return row.revision;
}
export async function readNativeCamera(page: Page) {
  return page.locator('affine-edgeless-root').evaluate(element => {
    const viewport = (element as HTMLElement & { gfx: GfxController }).gfx.viewport;
    return { centerX: viewport.center.x, centerY: viewport.center.y, zoom: viewport.zoom,
      width: viewport.width / viewport.zoom / viewport.viewScale, height: viewport.height / viewport.zoom / viewport.viewScale };
  });
}
export async function setNativeCamera(page: Page, centerX: number, centerY = 200, zoom = 1) {
  await page.locator('affine-edgeless-root').evaluate((element, value) => {
    (element as HTMLElement & { gfx: GfxController }).gfx.viewport.setViewport(value.zoom, [value.centerX, value.centerY], false);
  }, { centerX, centerY, zoom });
}
/** A request barrier signals arrival independently of release; no sleep-based race setup. */
export async function deferredLiveRequest(page: Page, suffix: string) {
  let entered!: (request: Request) => void, release!: () => void;
  const arrived = new Promise<Request>(resolve => { entered = resolve; });
  const gate = new Promise<void>(resolve => { release = resolve; });
  const pattern = `**/live/${suffix}`;
  const handler = async (route: Route) => { entered(route.request()); await gate; await route.continue(); };
  await page.route(pattern, handler);
  return { arrived, release, async dispose() { release(); await page.unroute(pattern, handler); } };
}
export async function follow(page: Page, name: string) {
  const avatars = page.getByRole('button', { name: `Follow ${name}`, exact: true });
  const overflow = page.getByRole('button', { name: /^\d+ more participants$/ });
  await expect.poll(async () => await avatars.first().isVisible() || await overflow.isVisible(), 'wait for the participant projection before choosing an avatar or overflow').toBe(true);
  if (!await avatars.first().isVisible()) await overflow.click();
  const trigger = avatars.filter({ visible: true }).first();
  await expect(trigger, 'D-01 avatar follow capability').toBeVisible(); await trigger.click();
  await expect(page.getByRole('button', { name: 'Stop following', exact: true })).toBeFocused();
}
export async function expectCameraCenter(page: Page, centerX: number, centerY = 200) {
  await expect.poll(async () => { const c = await readNativeCamera(page); return [Math.round(c.centerX!), Math.round(c.centerY!)]; }).toEqual([centerX, centerY]);
}
export const fullscreen = (page: Page) => page.evaluate(() => document.fullscreenElement !== null);
/** Explicitly mocked-fullscreen cases exercise refusal only; they never establish native activation evidence. */
export async function refuseFullscreen(page: Page) {
  await page.evaluate(() => { Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Synthetic fullscreen refusal', 'NotAllowedError')); });
}
