import { test, expect } from './fixtures';
import { setupFollowBoard, follow, setNativeCamera, readNativeCamera, expectCameraCenter, fullscreen, refuseFullscreen } from './follow-me-fixtures';
import { shapeBounds } from './collaboration-fixtures';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import type { ShapeElementModel } from '@blocksuite/affine/model';
import type { Page } from '@playwright/test';

/** Hold a successful real admission response, so cancel races its late delivery. */
async function holdAdmissionResponse(page: Page, action: 'start' | 'join') {
  let release!: () => void, arrived!: () => void, finished!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const ready = new Promise<void>(resolve => { arrived = resolve; });
  const done = new Promise<void>(resolve => { finished = resolve; });
  await page.route(`**/live/presentation/${action}`, async route => {
    const response = await route.fetch(); expect(response.status()).toBe(200);
    arrived(); await gate; await route.fulfill({ response }); finished();
  }, { times: 1 });
  return { arrived: ready, release, done };
}

test('review CR-01: failed Stop retries cleanup while polling stays healthy', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor', 'viewer']);
  try {
    const { owner, editor, viewer } = h.pages;
    await owner.getByRole('button', { name: 'Start presenting', exact: true }).click();
    await viewer.getByRole('button', { name: 'Join', exact: true }).click();
    await expect(viewer.getByRole('button', { name: 'Leave presentation', exact: true })).toBeVisible();
    await owner.evaluate(() => {
      const original = window.fetch.bind(window); let cancels = 0;
      window.fetch = (input, init) => {
        if (String(input).endsWith('/presentation/stop') || (String(input).endsWith('/presentation/cancel') && ++cancels <= 2))
          return Promise.reject(new Error('Synthetic cleanup transport failure'));
        return original(input, init);
      };
    });
    const acknowledged = owner.waitForResponse(response => response.url().endsWith('/presentation/cancel') && response.status() === 200);
    await owner.getByRole('button', { name: 'Stop presenting', exact: true }).click();
    await expect.poll(() => fullscreen(owner)).toBe(false);
    const cleanup = await acknowledged;
    expect(cleanup.request().postDataJSON().attemptId).toMatch(/^ordered:1:/);
    await expect.poll(() => fullscreen(viewer)).toBe(false);
    await expect(editor.getByRole('button', { name: 'Start presenting', exact: true })).toBeEnabled();
    await editor.getByRole('button', { name: 'Start presenting', exact: true }).click();
    await expect(editor.getByRole('button', { name: 'Stop presenting', exact: true })).toBeVisible();
    await expect(owner.getByText('Synthetic Editor is presenting', { exact: true })).toBeVisible();
    await expect(viewer.getByRole('button', { name: 'Join', exact: true })).toBeVisible();
    expect(await fullscreen(viewer)).toBe(false);
  } finally { await h.close(); }
});

test('review CR-02: rejected camera admission rolls Join back before reporting Following', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!);
  try {
    const { owner, viewer } = h.pages;
    await owner.getByRole('button', { name: 'Start presenting', exact: true }).click();
    await expect(viewer.getByRole('button', { name: 'Join', exact: true })).toBeVisible();
    const camera = await readNativeCamera(viewer);
    await viewer.evaluate(() => {
      const original = window.fetch.bind(window); let failed = false;
      window.fetch = (input, init) => {
        if (!failed && String(input).endsWith('/presence') && typeof init?.body === 'string' && JSON.parse(init.body).presence?.follow?.targetConnectionId) {
          failed = true; return Promise.reject(new Error('Synthetic camera transport failure'));
        }
        return original(input, init);
      };
    });
    const acknowledged = viewer.waitForResponse(response => response.url().endsWith('/presentation/cancel') && response.status() === 200);
    await viewer.getByRole('button', { name: 'Join', exact: true }).click();
    await expect(viewer.getByText('The presentation could not be joined. Check your connection and try again.', { exact: true })).toBeVisible();
    await acknowledged;
    await expect.poll(() => fullscreen(viewer)).toBe(false);
    await expect(viewer.getByRole('button', { name: 'Leave presentation', exact: true })).toHaveCount(0);
    expect(await readNativeCamera(viewer)).toEqual(camera);
    await viewer.getByRole('button', { name: 'Join', exact: true }).click();
    await expect(viewer.getByRole('button', { name: 'Leave presentation', exact: true })).toBeVisible();
    await setNativeCamera(owner, 990); await expectCameraCenter(viewer, 990);
  } finally { await h.close(); }
});

test('native review: leaving clears exit notice and keeps the invitation aligned', async ({ browser, baseURL }, testInfo) => {
  const h = await setupFollowBoard(browser, baseURL!);
  try {
    const { owner, viewer } = h.pages;
    await owner.getByRole('button', { name: 'Start presenting', exact: true }).click();
    const invitation = viewer.getByRole('group', { name: 'Presentation invitation', exact: true });
    await expect(invitation).toBeVisible(); const before = (await invitation.boundingBox())!;
    await viewer.getByRole('button', { name: 'Join', exact: true }).click();
    await expect(viewer.getByRole('button', { name: 'Leave presentation', exact: true })).toBeVisible();
    await viewer.evaluate(() => {
      const original = document.exitFullscreen.bind(document);
      (window as Window & { restoreExit?: () => void }).restoreExit = () => { document.exitFullscreen = original; };
      document.exitFullscreen = async () => { throw new Error('Synthetic exit refusal'); };
    });
    await viewer.getByRole('button', { name: 'Leave presentation', exact: true }).click();
    await expect(viewer.getByText('Full screen is still open.', { exact: true })).toBeVisible();
    await viewer.evaluate(() => (window as Window & { restoreExit?: () => void }).restoreExit?.());
    await viewer.getByRole('button', { name: 'Exit full screen', exact: true }).click();
    await expect.poll(() => fullscreen(viewer)).toBe(false);
    await expect(invitation).toBeVisible();
    await expect(viewer.locator('.presentation-notice')).toHaveCount(0);
    await expect(viewer.getByRole('button', { name: 'Join', exact: true })).toBeFocused();
    const after = (await invitation.boundingBox())!;
    expect(after.x).toBeCloseTo(before.x, 0); expect(after.y).toBeCloseTo(before.y, 0);
    await viewer.screenshot({ path: testInfo.outputPath('clean-invitation.png') });
    await viewer.getByRole('button', { name: 'Join', exact: true }).click();
    await viewer.getByRole('button', { name: 'Leave presentation', exact: true }).click();
    await expect.poll(() => fullscreen(viewer)).toBe(false);
    await expect(viewer.locator('.presentation-notice')).toHaveCount(0);
  } finally { await h.close(); }
});

test('@06-04-01 D-05 D-06 D-07 D-08 D-09 native Start and opt-in Viewer Join', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor', 'viewer']);
  try {
    const { owner, editor, viewer } = h.pages;
    const independent = await readNativeCamera(viewer), independentEditor = await readNativeCamera(editor), revision = h.revision();
    await expect(viewer.getByRole('button', { name: 'Start presenting', exact: true })).toHaveCount(0);
    await viewer.getByRole('button', { name: 'Follow Synthetic Owner', exact: true }).focus();
    const focus = await viewer.evaluate(() => document.activeElement?.getAttribute('aria-label'));
    await owner.getByRole('button', { name: 'Start presenting', exact: true }).click();
    await expect.poll(() => fullscreen(owner)).toBe(true);
    await expect(owner.getByRole('button', { name: 'Stop presenting', exact: true })).toBeVisible();
    await expect(editor.getByRole('button', { name: 'Start presenting', exact: true })).toBeDisabled();
    await expect(viewer.getByText('Synthetic Owner is presenting', { exact: true })).toBeVisible();
    await viewer.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    expect(await readNativeCamera(viewer)).toEqual(independent); expect(await fullscreen(viewer)).toBe(false);
    expect(await readNativeCamera(editor)).toEqual(independentEditor); expect(await fullscreen(editor)).toBe(false);
    expect(await viewer.evaluate(() => document.activeElement?.getAttribute('aria-label'))).toBe(focus);
    await viewer.getByRole('button', { name: 'Join', exact: true }).click(); await expect.poll(() => fullscreen(viewer)).toBe(true);
    await expect(viewer.getByRole('button', { name: 'Leave presentation', exact: true })).toBeVisible();
    await setNativeCamera(owner, 950); await expectCameraCenter(viewer, 950);
    await viewer.getByRole('button', { name: 'Leave presentation', exact: true }).click(); await expect.poll(() => fullscreen(viewer)).toBe(false);
    await expect(owner.getByRole('button', { name: 'Stop presenting', exact: true })).toBeVisible();
    await owner.getByRole('button', { name: 'Stop presenting', exact: true }).click(); await expect.poll(() => fullscreen(owner)).toBe(false);
    expect(h.revision()).toBe(revision);
  } finally { await h.close(); }
});

test('@06-04-02 D-10 native editor completion retains pending content before presentation', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
  try {
    const { owner, editor } = h.pages;
    // Edit a real native shape text before entry; browser tests retain the native save boundary.
    const id = h.shapeIds[0]!;
    const point = await owner.locator('affine-edgeless-root').evaluate((element, id) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const shape = gfx.getElementById(id) as ShapeElementModel;
      const [x, y] = gfx.viewport.toViewCoord(shape.x + shape.w / 2, shape.y + shape.h / 2);
      const rect = element.closest('.affine-edgeless-viewport')!.getBoundingClientRect();
      return { x: x + rect.left, y: y + rect.top };
    }, id);
    await owner.mouse.dblclick(point.x, point.y);
    await expect(owner.locator('edgeless-shape-text-editor [contenteditable=true]')).toBeFocused();
    await owner.keyboard.insertText('Synthetic pending presentation note');
    await owner.getByRole('button', { name: 'Start presenting', exact: true }).click();
    await expect.poll(() => fullscreen(owner)).toBe(true);
    await expect(owner.getByRole('button', { name: 'Stop presenting', exact: true })).toBeVisible();
    await expect(owner.getByRole('button', { name: 'Rectangle', exact: true })).toHaveCount(0);
    const before = await shapeBounds(owner, id);
    expect(await shapeBounds(owner, id)).toBe(before);
    await owner.getByRole('button', { name: 'Stop presenting', exact: true }).click();
    await expect.poll(() => fullscreen(owner)).toBe(false);
    await expect(owner.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await editor.reload();
    await expect.poll(() => editor.locator('affine-edgeless-root').evaluate((element, id) =>
      ((element as HTMLElement & { gfx: GfxController }).gfx.getElementById(id) as ShapeElementModel).text?.toString(), id)).toBe('Synthetic pending presentation note');
  } finally { await h.close(); }
});

test('@06-05-01 D-11 native fullscreen exit during pending admission cannot activate later', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!);
  try {
    const { owner } = h.pages; const held = await h.barrier(owner, 'presentation/start');
    await owner.getByRole('button', { name: 'Start presenting', exact: true }).click(); const start = await held.arrived;
    await expect.poll(() => fullscreen(owner)).toBe(true);
    await expect(owner.getByRole('button', { name: 'Cancel presentation start', exact: true })).toBeVisible();
    const cancelled = owner.waitForResponse(response => response.url() === `${h.service.origin}/api/boards/${h.boardId}/live/presentation/cancel` &&
      response.request().method() === 'POST');
    await owner.evaluate(() => document.exitFullscreen()); await expect.poll(() => fullscreen(owner)).toBe(false);
    const cancellation = await cancelled;
    expect(cancellation.status()).toBe(200);
    expect(cancellation.request().postDataJSON()).toEqual(start.postDataJSON());
    const rejected = h.expectRetiredPresentationStart(start);
    held.release(); await rejected;
    expect(await fullscreen(owner)).toBe(false);
    await expect(owner.getByRole('button', { name: 'Start presenting', exact: true })).toBeEnabled();
    await expect(owner.getByRole('button', { name: 'Stop presenting', exact: true })).toHaveCount(0);
  } finally { await h.close(); }
});

test('@06-05-01 D-09 mocked-fullscreen refusal preserves ordinary following and never auto-retries', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor', 'viewer']);
  try {
    const { owner, editor, viewer } = h.pages;
    await setNativeCamera(editor, 700); await follow(viewer, 'Synthetic Editor'); await expectCameraCenter(viewer, 700);
    await owner.getByRole('button', { name: 'Start presenting', exact: true }).click(); await expect.poll(() => fullscreen(owner)).toBe(true);
    await refuseFullscreen(viewer); await viewer.getByRole('button', { name: 'Join', exact: true }).click();
    await expect(viewer.getByText('Full screen could not start. Allow full screen in your browser, then try again.', { exact: true })).toBeVisible();
    await expect(viewer.getByRole('button', { name: 'Try again', exact: true })).toBeVisible();
    await setNativeCamera(editor, 800); await expectCameraCenter(viewer, 800);
    await expect(viewer.getByRole('button', { name: 'Leave presentation', exact: true })).toHaveCount(0);
    expect(await fullscreen(viewer)).toBe(false);
  } finally { await h.close(); }
});

test('@06-05-01 D-03 D-12 native manual leave preserves its gesture and ordinary followers survive Stop', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor', 'viewer']);
  try {
    const { owner, editor, viewer } = h.pages;
    await follow(editor, 'Synthetic Owner');
    await owner.getByRole('button', { name: 'Start presenting', exact: true }).click();
    await expect(owner.getByRole('button', { name: 'Stop presenting', exact: true })).toBeVisible();
    await viewer.getByRole('button', { name: 'Join', exact: true }).click();
    await expect(viewer.getByRole('button', { name: 'Leave presentation', exact: true })).toBeVisible();
    await setNativeCamera(owner, 510); await expectCameraCenter(viewer, 510);
    await viewer.mouse.move(600, 450); await viewer.mouse.wheel(180, 90);
    await expect(viewer.getByRole('button', { name: 'Leave presentation', exact: true })).toHaveCount(0);
    await expect.poll(() => fullscreen(viewer)).toBe(false);
    await expect.poll(async () => Math.round((await readNativeCamera(viewer)).centerX!)).not.toBe(510);
    const detached = await readNativeCamera(viewer);
    await owner.getByRole('button', { name: 'Stop presenting', exact: true }).click();
    await expect.poll(() => fullscreen(owner)).toBe(false);
    await setNativeCamera(owner, 910); await expectCameraCenter(editor, 910);
    expect(await readNativeCamera(viewer)).toEqual(detached);
    await expect(editor.getByRole('button', { name: 'Stop following', exact: true })).toBeVisible();
  } finally { await h.close(); }
});

test('@06-05-02 D-13 D-14 presenter permission loss releases followers and does not re-enroll', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor', 'viewer']);
  try {
    const { editor, viewer } = h.pages;
    await editor.getByRole('button', { name: 'Start presenting', exact: true }).click(); await expect.poll(() => fullscreen(editor)).toBe(true);
    await viewer.getByRole('button', { name: 'Join', exact: true }).click(); await expect.poll(() => fullscreen(viewer)).toBe(true);
    await setNativeCamera(editor, 500); await expectCameraCenter(viewer, 500);
    const stopObservingThumbnailRejection = await h.expectThumbnailRevocation(editor);
    h.service.database.prepare("UPDATE board_grants SET role='viewer' WHERE board_id=? AND member_id=?").run(h.boardId, h.accounts.editor);
    await expect(viewer.getByRole('button', { name: 'Leave presentation', exact: true })).toHaveCount(0);
    await expect.poll(() => fullscreen(viewer)).toBe(false); await expectCameraCenter(viewer, 500);
    await expect(editor.getByRole('button', { name: 'Stop presenting', exact: true })).toHaveCount(0);
    // Removing the presentation controls precedes the asynchronous authority
    // reload. Observe the completed downgrade before restoring the grant.
    await expect(editor.getByRole('status').filter({ hasText: 'Your access is now read-only.' })).toBeVisible();
    await expect(editor.locator('affine-edgeless-root')).toBeVisible();
    await stopObservingThumbnailRejection();
    h.service.database.prepare("UPDATE board_grants SET role='editor' WHERE board_id=? AND member_id=?").run(h.boardId, h.accounts.editor);
    await h.open(editor); await expect(viewer.getByRole('button', { name: 'Leave presentation', exact: true })).toHaveCount(0);
    expect(await fullscreen(viewer)).toBe(false);
  } finally { await h.close(); }
});

const presentationStates = ['E3 loading', 'E3 error', 'E3 overflow', 'E3 long-text', 'E4 loading', 'E4 error', 'E4 overflow', 'E4 long-text', 'E5 loading', 'E5 error', 'E5 overflow', 'E5 long-text'] as const;
for (const state of presentationStates) test(`@06-06-02 ${state}${state === 'E3 error' ? ' mocked-fullscreen refusal' : /loading|error/.test(state) && !state.startsWith('E3') ? ' mocked-fullscreen exit recovery' : ''}`, async ({ browser, baseURL }, testInfo) => {
  const h = await setupFollowBoard(browser, baseURL!);
  try {
    const { owner, viewer } = h.pages;
    if (state.includes('long-text')) {
      const name = 'Synthetic presenter with a long display name '.repeat(4).trim();
      h.service.database.prepare('UPDATE members SET display_name=? WHERE id=?').run(name, h.accounts.owner);
      await owner.mouse.move(450, 400);
      await expect(viewer.getByRole('button', { name: `Follow ${name}`, exact: true }).first()).toBeVisible();
    }
    if (state.includes('overflow') || state.includes('long-text')) await viewer.setViewportSize({ width: 390, height: 740 });
    if (state === 'E3 loading') {
      const barrier = await holdAdmissionResponse(owner, 'start');
      await owner.getByRole('button', { name: 'Start presenting', exact: true }).click(); await barrier.arrived;
      await expect(owner.getByText('Starting presentation…', { exact: true })).toBeVisible();
      await expect(owner.getByRole('button', { name: 'Cancel presentation start', exact: true })).toBeFocused();
      await owner.screenshot({ path: testInfo.outputPath('pending-start.png') });
      await owner.getByRole('button', { name: 'Cancel presentation start', exact: true }).click(); barrier.release(); await barrier.done;
      await expect.poll(() => fullscreen(owner)).toBe(false);
      await expect(owner.getByRole('button', { name: 'Stop presenting', exact: true })).toHaveCount(0);
      await owner.getByRole('button', { name: 'Start presenting', exact: true }).click();
      await expect(owner.getByRole('button', { name: 'Stop presenting', exact: true })).toBeVisible();
      const joining = await holdAdmissionResponse(viewer, 'join');
      await viewer.getByRole('button', { name: 'Join', exact: true }).click(); await joining.arrived;
      await expect(viewer.getByText('Joining presentation…', { exact: true })).toBeVisible();
      await expect(viewer.getByRole('button', { name: 'Cancel joining', exact: true })).toBeFocused();
      await viewer.screenshot({ path: testInfo.outputPath('pending-join.png') });
      await viewer.getByRole('button', { name: 'Cancel joining', exact: true }).click(); joining.release(); await joining.done;
      await expect.poll(() => fullscreen(viewer)).toBe(false);
      await expect(viewer.getByRole('button', { name: 'Join', exact: true })).toBeFocused();
    } else if (state === 'E3 error') {
      await refuseFullscreen(owner); await owner.getByRole('button', { name: 'Start presenting', exact: true }).click();
      await expect(owner.getByText('Full screen could not start. Allow full screen in your browser, then try again.', { exact: true })).toBeVisible();
      await expect(owner.getByRole('button', { name: 'Try again', exact: true })).toBeVisible();
      await owner.screenshot({ path: testInfo.outputPath('refused.png') });
      await owner.evaluate(() => { Object.defineProperty(Element.prototype, 'requestFullscreen', { configurable: true, value: undefined }); });
      await owner.getByRole('button', { name: 'Try again', exact: true }).click();
      await expect(owner.getByText('This browser cannot enter full screen. Use a browser that supports full screen to present or join.', { exact: true })).toBeVisible();
      await expect(owner.getByRole('button', { name: 'Try again', exact: true })).toHaveCount(0);
    } else {
      if (state === 'E3 overflow') await follow(viewer, 'Synthetic Owner');
      await owner.getByRole('button', { name: 'Start presenting', exact: true }).click(); await expect.poll(() => fullscreen(owner)).toBe(true);
      const join = viewer.getByRole('button', { name: 'Join', exact: true }); await expect(join).toBeVisible();
      if (state.startsWith('E3')) {
        await expect(viewer.getByText(/is presenting$/, { exact: false })).toBeVisible();
        if (state === 'E3 overflow') {
          const ordinary = (await viewer.getByRole('button', { name: 'Stop following', exact: true }).boundingBox())!;
          const invitation = (await viewer.locator('.presentation-invitation').boundingBox())!;
          expect(ordinary.y + ordinary.height <= invitation.y || invitation.y + invitation.height <= ordinary.y ||
            ordinary.x + ordinary.width <= invitation.x || invitation.x + invitation.width <= ordinary.x,
          'simultaneous follow and invitation groups must not overlap').toBe(true);
        }
      } else {
        await join.click(); await expect.poll(() => fullscreen(viewer)).toBe(true);
        const leave = viewer.getByRole('button', { name: 'Leave presentation', exact: true }); await expect(leave).toBeVisible();
        if (/loading|error/.test(state)) {
          // Deliberately injected exit failure; actual fullscreen root remains observable.
          await viewer.evaluate(pending => {
            document.exitFullscreen = () => pending ? new Promise<void>(() => {}) : Promise.reject(new Error('Synthetic exit refusal'));
          }, state.includes('loading'));
          if (state.startsWith('E5')) await owner.goto('/');
          else await leave.click();
          await expect(leave).toHaveCount(0);
          await expect(viewer.getByText(state.includes('loading') ? 'Leaving presentation…' : 'Full screen is still open.', { exact: true })).toBeVisible();
          await expect(viewer.getByRole('button', { name: 'Exit full screen', exact: true })).toBeVisible();
          expect(await fullscreen(viewer)).toBe(true);
        } else if (state.startsWith('E5')) {
          await owner.goto('/'); await expect(leave).toHaveCount(0);
          await expect(viewer.getByText('The presentation ended. You are navigating independently.', { exact: true })).toBeVisible();
        }
      }
      if (/overflow|long-text/.test(state)) for (const width of [320, 390, 640, 1280]) {
        if (state.startsWith('E4')) {
          await viewer.getByRole('button', { name: 'Leave presentation', exact: true }).click();
          await expect.poll(() => fullscreen(viewer)).toBe(false);
        }
        await viewer.setViewportSize({ width, height: 900 });
        await expect.poll(() => viewer.evaluate(() => [innerWidth, innerHeight])).toEqual([width, 900]);
        if (state.startsWith('E4')) {
          await viewer.getByRole('button', { name: 'Join', exact: true }).click();
          await expect(viewer.getByRole('button', { name: 'Leave presentation', exact: true })).toBeFocused();
          await expect.poll(() => fullscreen(viewer)).toBe(true);
          await expect(viewer.locator('.presentation-person .participant-avatar')).toHaveText(state.includes('long-text') ? 'SP' : 'SO');
        }
        const surface = state.startsWith('E3') ? viewer.locator('.presentation-invitation') :
          state.startsWith('E5') ? viewer.locator('.presentation-notice') : viewer.locator('.presentation-fullscreen');
        await expect(surface).toBeVisible();
        const geometry = await surface.evaluate(element => ({
          inner: { width: innerWidth, height: innerHeight },
          root: { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight },
          screen: { width: screen.width, height: screen.height },
          fullscreen: document.fullscreenElement?.getBoundingClientRect().toJSON() ?? null,
          fullscreenContainsControls: document.fullscreenElement?.contains(element) ?? false,
          bounds: element.getBoundingClientRect().toJSON(),
          fitsContent: element.scrollWidth <= element.clientWidth,
        }));
        await testInfo.attach(`${state.replaceAll(' ', '-')}-${width}-geometry`, {
          body: JSON.stringify({ requested: viewer.viewportSize(), ...geometry }), contentType: 'application/json',
        });
        expect(geometry.root).toEqual(geometry.inner);
        if (state.startsWith('E4')) {
          // Native fullscreen may replace the emulated viewport (Firefox). Measure it;
          // these cases claim only the attached actual dimensions, not the requested width.
          expect(geometry.fullscreenContainsControls).toBe(true);
          expect(geometry.fullscreen).toMatchObject({ x: 0, y: 0, ...geometry.inner });
          expect(geometry.bounds.y).toBeGreaterThanOrEqual(15);
          expect(geometry.bounds.bottom).toBeLessThanOrEqual(geometry.inner.height - 15);
        } else {
          // Ordinary invitation/end states retain actual narrow-width coverage.
          expect(geometry.inner).toEqual({ width, height: 900 });
        }
        expect(geometry.bounds.x).toBeGreaterThanOrEqual(15);
        expect(geometry.bounds.right).toBeLessThanOrEqual(geometry.inner.width - 15);
        expect(geometry.fitsContent).toBe(true);
        if (state === 'E3 long-text') {
          await viewer.locator('.presentation-invitation .follow-status-name').hover();
          const tooltip = viewer.locator('.presentation-invitation [role=tooltip]');
          await expect(tooltip).toBeVisible();
          const tip = (await tooltip.boundingBox())!;
          expect(tip.x).toBeGreaterThanOrEqual(16); expect(tip.x + tip.width).toBeLessThanOrEqual(width - 16);
        }
        await viewer.screenshot({ path: testInfo.outputPath(`${state.replaceAll(' ', '-')}-${width}.png`) });
      }
    }
    await (state === 'E3 loading' || state === 'E3 error' ? owner : viewer).screenshot({ path: testInfo.outputPath('state.png') });
  } finally { await h.close(); }
});
