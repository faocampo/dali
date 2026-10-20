import { test, expect } from './fixtures';
import { setupFollowBoard, follow, setNativeCamera, readNativeCamera, expectCameraCenter } from './follow-me-fixtures';

test('@06-02-01 D-01 D-02 D-04 D-06 Viewer source, contain camera, Stop and revision invariance', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!);
  try {
    const { owner, viewer } = h.pages; const revision = h.revision();
    await viewer.setViewportSize({ width: 900, height: 650 }); await owner.setViewportSize({ width: 1200, height: 800 });
    await setNativeCamera(viewer, 600, 200, 0.8); await follow(owner, 'Synthetic Viewer'); await expectCameraCenter(owner, 600);
    const source = await readNativeCamera(viewer), target = await readNativeCamera(owner);
    expect(target.width).toBeGreaterThanOrEqual(source.width - 1); expect(target.height).toBeGreaterThanOrEqual(source.height - 1);
    await owner.getByRole('button', { name: 'Stop following', exact: true }).click();
    // Let native resize observers run before comparing the full pre-Stop view.
    await owner.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    expect(await readNativeCamera(owner)).toEqual(target);
    await setNativeCamera(viewer, 1200);
    await expectCameraCenter(viewer, 1200); expect(await readNativeCamera(owner)).toEqual(target);
    await expect(owner.getByRole('button', { name: 'Follow Synthetic Viewer', exact: true }).first()).toBeFocused();
    await follow(viewer, 'Synthetic Owner'); await setNativeCamera(owner, 900); await expectCameraCenter(viewer, 900);
    expect(h.revision()).toBe(revision);
  } finally { await h.close(); }
});

test('@06-02-01 D-04 Stop retains the complete view around status-strip layout boundaries', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!);
  try {
    const { owner, viewer } = h.pages;
    const name = 'Synthetic participant with a long display name';
    h.service.database.prepare('UPDATE members SET display_name=? WHERE id=?').run(name, h.accounts.viewer);
    await viewer.mouse.move(430, 410);
    for (const width of [320, 390, 479, 480, 481, 900, 901, 1200]) {
      await owner.setViewportSize({ width, height: 800 });
      await setNativeCamera(viewer, width);
      await follow(owner, name);
      await expectCameraCenter(owner, width);
      await owner.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      const before = await readNativeCamera(owner);
      const viewport = owner.locator('.affine-edgeless-viewport');
      const bounds = await viewport.boundingBox();
      await owner.getByRole('button', { name: 'Stop following', exact: true }).click();
      await owner.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      expect(await viewport.boundingBox(), `canvas bounds at ${width}px`).toEqual(bounds);
      expect(await readNativeCamera(owner), `complete camera at ${width}px`).toEqual(before);
      await expect(owner.getByRole('button', { name: `Follow ${name}`, exact: true }).first()).toBeFocused();
    }
  } finally { await h.close(); }
});

for (const gesture of ['wheel', 'hand', 'space-drag', 'middle-drag', 'zoom-control', 'fit-control', 'keyboard-reset', 'native-keyboard-fit', 'touch-pan', 'touch-pinch'] as const)
  test(`@06-02-02 D-03 ${gesture} detaches before its first camera delta`, async ({ browser, baseURL }) => {
    const h = await setupFollowBoard(browser, baseURL!);
    try {
      const { owner, viewer } = h.pages; await setNativeCamera(viewer, 500, 200, 0.8); await follow(owner, 'Synthetic Viewer'); await expectCameraCenter(owner, 500);
      const before = await readNativeCamera(owner), revision = h.revision();
      await owner.mouse.move(700, 500);
      if (gesture === 'wheel') await owner.mouse.wheel(0, 120);
      if (gesture === 'zoom-control') {
        await owner.getByRole('button', { name: /^Zoom, current/ }).click();
        await owner.getByRole('menuitemradio', { name: '50%', exact: true }).click();
      }
      if (gesture === 'fit-control') await owner.getByRole('button', { name: 'Fit to screen', exact: true }).click();
      if (gesture === 'keyboard-reset') await owner.keyboard.press('ControlOrMeta+0');
      if (gesture === 'native-keyboard-fit') { await owner.mouse.click(700, 500); await owner.keyboard.press('Alt+1'); }
      if (gesture.startsWith('touch-')) {
        const cdp = await owner.context().newCDPSession(owner);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 600, y: 450, id: 1 }, { x: 750, y: 450, id: 2 }] });
        for (let step = 1; step <= 5; step++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove',
          touchPoints: [{ x: 600 + (gesture === 'touch-pan' ? 15 : -15) * step, y: 450, id: 1 }, { x: 750 + 15 * step, y: 450, id: 2 }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await cdp.detach();
      }
      if (gesture.includes('drag') || gesture === 'hand') {
        if (gesture === 'hand') { await owner.getByRole('button', { name: 'Hand', exact: true }).click(); await owner.mouse.move(700, 500); }
        if (gesture === 'space-drag') await owner.keyboard.down('Space');
        const button = gesture === 'middle-drag' ? 'middle' : 'left';
        await owner.mouse.down({ button }); await owner.mouse.move(760, 540, { steps: 5 }); await owner.mouse.up({ button });
        if (gesture === 'space-drag') await owner.keyboard.up('Space');
      }
      await expect(owner.getByRole('button', { name: 'Stop following', exact: true })).toHaveCount(0);
      await expect.poll(() => readNativeCamera(owner)).not.toEqual(before);
      // Native smoothZoom runs ten animation steps. Check its actual final
      // target before testing that later remote packets leave it unchanged.
      if (gesture === 'zoom-control') await expect.poll(async () => (await readNativeCamera(owner)).zoom).toBe(0.5);
      if (gesture === 'keyboard-reset') await expect.poll(async () => (await readNativeCamera(owner)).zoom).toBe(1);
      const independent = await readNativeCamera(owner); await setNativeCamera(viewer, 1600); await expectCameraCenter(viewer, 1600);
      expect(await readNativeCamera(owner)).toEqual(independent); expect(h.revision()).toBe(revision);
    } finally { await h.close(); }
  });

test('@06-02-02 remote updates, resize, outer scale and People scrolling retain following', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!);
  try {
    const { owner, viewer } = h.pages;
    await setNativeCamera(viewer, 500); await follow(owner, 'Synthetic Viewer'); await expectCameraCenter(owner, 500);
    await owner.setViewportSize({ width: 1100, height: 850 });
    await owner.locator('.affine-edgeless-viewport').evaluate(element => { (element as HTMLElement).style.zoom = '1.25'; });
    await setNativeCamera(viewer, 650); await expectCameraCenter(owner, 650);
    const source = await readNativeCamera(viewer), contained = await readNativeCamera(owner);
    expect(contained.width).toBeGreaterThanOrEqual(source.width - 1); expect(contained.height).toBeGreaterThanOrEqual(source.height - 1);
    await owner.getByRole('button', { name: /^People on this board:/ }).click();
    await owner.getByRole('dialog', { name: 'People on this board', exact: true }).hover(); await owner.mouse.wheel(0, 100);
    await expect(owner.getByRole('button', { name: 'Stop following', exact: true })).toBeVisible();
    await owner.keyboard.press('Escape');
    await setNativeCamera(viewer, 750); await expectCameraCenter(owner, 750);
  } finally { await h.close(); }
});

test('@06-03-01 D-02 pinned tabs and canonical three-person chain', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor', 'viewer']);
  try {
    const { owner, editor, viewer } = h.pages;
    await editor.setViewportSize({ width: 800, height: 600 }); await viewer.setViewportSize({ width: 1100, height: 700 });
    await setNativeCamera(viewer, 700); await follow(editor, 'Synthetic Viewer'); await expectCameraCenter(editor, 700);
    await follow(owner, 'Synthetic Editor'); await expectCameraCenter(owner, 700);
    const second = await h.contexts.editor.newPage(); await h.open(second); await setNativeCamera(second, 1900); await second.mouse.move(450, 400);
    await expectCameraCenter(second, 1900); await expectCameraCenter(owner, 700);
    await setNativeCamera(viewer, 800); await expectCameraCenter(editor, 800); await expectCameraCenter(owner, 800);
    await editor.goto('/'); await expect(owner.getByRole('button', { name: 'Stop following', exact: true })).toHaveCount(0);
    await expect(owner.getByText("This participant's view is unavailable. Try following them again.", { exact: true })).toBeVisible();
  } finally { await h.close(); }
});

test('@06-03-02 D-13 D-14 target loss and reconnect retain view and require explicit re-entry', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!);
  try {
    const { owner, viewer } = h.pages; await setNativeCamera(viewer, 700); await follow(owner, 'Synthetic Viewer'); await expectCameraCenter(owner, 700);
    const before = await readNativeCamera(owner); await viewer.goto('/');
    await expect(owner.getByText('Synthetic Viewer left the board. You are navigating independently.', { exact: true })).toBeVisible();
    expect(await readNativeCamera(owner)).toEqual(before);
    await h.open(viewer); await setNativeCamera(viewer, 1200); await expectCameraCenter(viewer, 1200);
    await expect(owner.getByRole('button', { name: 'Stop following', exact: true })).toHaveCount(0);
    expect(await readNativeCamera(owner)).toEqual(before);
  } finally { await h.close(); }
});

// The twelve E1/E2 state pairs each have a discoverable acceptance case.
const ordinaryStates = ['E1 empty', 'E1 loading', 'E1 error', 'E1 populated', 'E1 partial', 'E1 overflow', 'E1 zero-one-many', 'E1 long-text', 'E2 loading', 'E2 error', 'E2 overflow', 'E2 long-text'] as const;
for (const state of ordinaryStates) test(`@06-06-01 ${state}`, async ({ browser, baseURL }, testInfo) => {
  const many = state === 'E1 zero-one-many' || state === 'E1 overflow';
  const h = await setupFollowBoard(browser, baseURL!, many ? ['owner', 'editor', 'viewer'] : ['owner', 'viewer']);
  try {
    const { owner, viewer } = h.pages;
    let cameraBarrier: Awaited<ReturnType<typeof h.barrier>> | undefined;
    if (state === 'E2 loading') {
      await viewer.goto('/');
      await expect(owner.getByRole('button', { name: 'People on this board: 1', exact: true })).toBeVisible();
      cameraBarrier = await h.barrier(viewer, 'presence'); await h.open(viewer);
    }
    if (state === 'E1 empty' || state === 'E1 zero-one-many') {
      if (many) await h.pages.editor.goto('/');
      await viewer.goto('/'); await owner.getByRole('button', { name: 'People on this board: 1', exact: true }).click();
      await expect(owner.getByText('Only you are here', { exact: true })).toBeVisible(); await owner.keyboard.press('Escape');
      if (state === 'E1 zero-one-many') {
        await h.open(viewer); await expect(owner.getByRole('button', { name: 'Follow Synthetic Viewer', exact: true })).toBeVisible();
        await h.open(h.pages.editor); await owner.getByRole('button', { name: 'People on this board: 3', exact: true }).click();
        await expect(owner.getByRole('dialog', { name: 'People on this board', exact: true }).getByRole('button', { name: /^Follow / })).toHaveCount(2);
      }
    } else if (state === 'E1 loading') {
      await viewer.goto('/'); const barrier = await h.barrier(owner, 'poll'); await owner.reload(); await barrier.arrived;
      await owner.getByRole('button', { name: 'People loading', exact: true }).click();
      await expect(owner.getByText('Only you are here', { exact: true })).toHaveCount(0);
      await expect(owner.locator('.participant-placeholder')).toHaveCount(3);
      await expect(owner.getByRole('button', { name: /^Follow / })).toHaveCount(0); barrier.release();
      await expect(owner.getByRole('button', { name: 'People on this board: 1', exact: true })).toBeVisible();
    } else if (state === 'E1 error') {
      await owner.route('**/live/presence', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{' }));
      await owner.mouse.move(450, 400); await owner.getByRole('button', { name: 'People unavailable', exact: true }).click();
      await expect(owner.getByRole('button', { name: 'Retry presence', exact: true })).toBeVisible();
      await expect(owner.getByRole('button', { name: /^Follow / })).toHaveCount(0);
    } else if (state === 'E1 partial') {
      h.service.database.prepare("UPDATE members SET display_name='' WHERE id=?").run(h.accounts.viewer);
      await viewer.mouse.move(430, 410); await expect(owner.getByRole('button', { name: 'Follow Participant', exact: true }).first()).toBeVisible();
    } else {
      if (state.includes('long-text')) {
        const name = 'Synthetic participant with a long display name '.repeat(4).trim();
        h.service.database.prepare('UPDATE members SET display_name=? WHERE id=?').run(name, h.accounts.viewer);
        await viewer.mouse.move(430, 410); await expect(owner.getByRole('button', { name: `Follow ${name}`, exact: true }).first()).toBeVisible();
      }
      if (state.includes('overflow') || state.includes('long-text')) await owner.setViewportSize({ width: 390, height: 740 });
      await owner.getByRole('button', { name: `People on this board: ${many ? 3 : 2}`, exact: true }).click();
      const roster = owner.getByRole('dialog', { name: 'People on this board', exact: true });
      await expect(roster).toContainText('You'); await expect(roster).toContainText('Viewer');
      const target = roster.getByRole('button', { name: /^Follow / }).first(); await expect(target).toBeVisible();
      if (state === 'E1 populated') {
        await expect(target).toContainText('Synthetic Viewer');
        await target.focus();
        await expect(target).toBeFocused();
        expect((await target.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        await expect(roster.locator('button button')).toHaveCount(0);
      }
      if (state.startsWith('E2')) {
        await target.click(); await expect(owner.getByRole('button', { name: 'Stop following', exact: true })).toBeFocused();
        if (state === 'E2 loading') {
          await owner.getByRole('button', { name: 'Stop following', exact: true }).hover();
          await expect(owner.getByRole('button', { name: 'Stop following', exact: true }).getByRole('tooltip')).toBeVisible();
        }
        if (state === 'E2 error') { await viewer.goto('/'); await expect(owner.getByText('Synthetic Viewer left the board. You are navigating independently.', { exact: true })).toBeVisible(); }
        cameraBarrier?.release();
        if (cameraBarrier) await expect(owner.getByRole('button', { name: 'Stop following', exact: true })).toContainText('Following Synthetic Viewer');
      }
      if (/overflow|long-text/.test(state)) for (const width of [320, 390, 640, 1280]) {
        await owner.setViewportSize({ width, height: 900 });
        const surface = state.startsWith('E1') ? roster : owner.getByRole('button', { name: 'Stop following', exact: true });
        await expect(surface).toBeVisible();
        const bounds = (await surface.boundingBox())!;
        expect(bounds.x).toBeGreaterThanOrEqual(15); expect(bounds.x + bounds.width).toBeLessThanOrEqual(width - 15);
        expect(await surface.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
        if (state.startsWith('E2')) await owner.getByRole('button', { name: 'Hand', exact: true }).click({ trial: true });
        await owner.screenshot({ path: testInfo.outputPath(`${state.replaceAll(' ', '-')}-${width}.png`) });
      }
      if (state === 'E1 populated') {
        await target.press('Enter');
        await expect(owner.getByRole('button', { name: 'Stop following', exact: true })).toBeFocused();
        await owner.keyboard.press('Enter');
        await expect(owner.getByRole('button', { name: 'Follow Synthetic Viewer', exact: true })).toBeFocused();
      } else if (state.startsWith('E1')) await owner.keyboard.press('Escape');
    }
    expect(h.revision()).toBeGreaterThan(0);
  } finally { await h.close(); }
});
