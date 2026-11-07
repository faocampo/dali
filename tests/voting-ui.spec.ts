import { votingActionName } from './voting-accessible-names';
import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';
import type { GfxController } from '@blocksuite/affine/std/gfx';
import * as Y from 'yjs';
import type { MindmapElementModel } from '@blocksuite/affine/model';
import { follow, readNativeCamera } from './follow-me-fixtures';
import { observeVotingState as observe } from './voting-ui-matrix-support';
import { readRecoveryEpoch } from '../server/storage/recovery-state';
import { shapeBounds } from './collaboration-fixtures';

type VotingHarness = Awaited<ReturnType<typeof setupFollowBoard>>;
async function leaveVotingBoard(h: VotingHarness, page: VotingHarness['pages']['owner']) {
  if (!await page.locator('affine-edgeless-root').count()) return;
  const live = (h.service.database.prepare('SELECT live_enabled FROM boards WHERE id=?').get(h.boardId) as { live_enabled: number }).live_enabled;
  if (live) await expect(page.getByRole('group', { name: /^Board participants:/ })).toHaveCount(1);
  const library = page.waitForResponse(response => new URL(response.url()).pathname === '/api/boards' && response.request().method() === 'GET', { timeout: 10000 });
  const disconnected = live ? page.waitForResponse(response => response.url().endsWith(`/api/boards/${h.boardId}/live/disconnect`), { timeout: 10000 }) : Promise.resolve(undefined);
  const [response, disconnect] = await Promise.all([library, disconnected, page.getByRole('link', { name: 'Dalí', exact: true }).click()]);
  expect(response.status()).toBe(200);
  if (disconnect) expect(disconnect.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Your boards', exact: true })).toBeVisible({ timeout: 10000 });
  await expect(page.getByRole('status').filter({ hasText: 'Loading your boards…' })).toHaveCount(0, { timeout: 10000 });
}
async function openVotingBoard(h: VotingHarness, page: VotingHarness['pages']['owner']) {
  await leaveVotingBoard(h, page); await h.open(page);
}

test('@09-10 matrix unknown authority delegates each unavailable surface to loading and recovery', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  let release = () => {}, releaseLive = () => {}, releaseRetry = () => {};
  try {
    const page = h.pages.owner;
    await leaveVotingBoard(h, page);
    const gate = new Promise<void>(resolve => { release = resolve; });
    const liveGate = new Promise<void>(resolve => { releaseLive = resolve; });
    await page.route(`**/api/boards/${h.boardId}/live/poll`, async route => { await liveGate; await route.continue(); });
    await page.route(`**/api/boards/${h.boardId}/voting`, async route => { await gate; await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }); });
    await openVotingBoard(h, page);
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    const panel = page.getByRole('region', { name: 'Voting controls', exact: true });
    await observe('UI-E1-loading', 'The single trigger preserves its loading status and expanded state', async () => {
      await expect(page.getByRole('button', { name: 'Voting', exact: true })).toHaveAttribute('title', 'Loading voting…');
      await expect(page.getByRole('button', { name: 'Voting', exact: true })).toHaveCount(1);
    });
    await observe('UI-E2-loading', 'Unknown session authority never offers setup submission', async () => { await expect(panel.getByRole('button', { name: 'Start voting', exact: true })).toHaveCount(0); });
    await observe('UI-E3-loading', 'An unresolved invitation never offers a speculative join', async () => { await expect(panel.getByRole('button', { name: 'Join voting', exact: true })).toHaveCount(0); });
    await observe('UI-E4-loading', 'An unresolved ballot never fabricates confirmed own counts', async () => { await expect(panel.getByText(/^Your votes:/)).toHaveCount(0); });
    await observe('UI-E5-loading', 'Unknown recipient authority renders no canvas badge', async () => { await expect(page.locator('[data-voting-badge]')).toHaveCount(0); });
    await observe('UI-E6-loading', 'Missing session authority offers no end or cancel confirmation', async () => { await expect(panel.getByText('Manage voting', { exact: true })).toHaveCount(0); });
    await observe('UI-E6-empty', 'Absent session data shows recovery instead of an empty destructive dialog', async () => { await expect(page.locator('.voting-confirmation')).toHaveCount(0); await expect(panel.getByText('Loading voting…', { exact: true })).toBeVisible(); });
    await observe('UI-E7-loading', 'Unresolved results never flash the zero-votes summary', async () => { await expect(panel.getByText('No votes were cast.', { exact: true })).toHaveCount(0); });
    await observe('UI-E8-loading', 'The recovery surface explicitly identifies unresolved voting data', async () => { await expect(panel.getByText('Loading voting…', { exact: true })).toBeVisible(); });
    release();
    await expect(panel.getByText('Voting could not be loaded. Retry loading to get the latest session.', { exact: true })).toBeVisible();
    await expect.soft(panel.getByText('Loading voting…', { exact: true })).toHaveCount(0);
    await expect.soft(page.getByRole('button', { name: 'Voting', exact: true })).toHaveAttribute('title', 'Voting unavailable');
    await observe('UI-E1-error', 'The failed-load entry remains a single reachable voting trigger', async () => { await expect(page.getByRole('button', { name: 'Voting', exact: true })).toBeEnabled(); });
    await observe('UI-E2-error', 'Failed session data cannot enable a new setup submission', async () => { await expect(panel.getByRole('button', { name: 'Start voting', exact: true })).toHaveCount(0); });
    await observe('UI-E3-error', 'Failed invitation data cannot offer an unauthorized join', async () => { await expect(panel.getByRole('button', { name: 'Join voting', exact: true })).toHaveCount(0); });
    await observe('UI-E4-error', 'Failed ballot authority cannot offer an add-vote action', async () => { await expect(panel.getByRole('button', { name: /^Add vote:/ })).toHaveCount(0); });
    await observe('UI-E5-error', 'Failed recipient authority leaves no potentially private overlay', async () => { await expect(page.locator('[data-voting-badge]')).toHaveCount(0); });
    await observe('UI-E6-error', 'Failed session authority cannot expose destructive confirmation', async () => { await expect(page.getByRole('dialog', { name: 'End voting and reveal results?', exact: true })).toHaveCount(0); });
    await observe('UI-E7-error', 'Failed result authority never claims no votes were cast', async () => { await expect(panel.getByText('No votes were cast.', { exact: true })).toHaveCount(0); });
    await observe('UI-E8-error', 'Load rejection provides explicit retry without fabricating success', async () => { await expect(panel.getByRole('button', { name: 'Retry loading', exact: true })).toBeEnabled(); });
    await page.setViewportSize({ width: 320, height: 480 });
    const sheet = page.getByRole('dialog', { name: 'Voting controls', exact: true });
    await observe('UI-E8-overflow', 'Recovery status and retry remain inside the narrow visual viewport', async () => { expect(await sheet.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true); await expect(sheet.getByRole('button', { name: 'Retry loading', exact: true })).toBeVisible(); });
    await observe('UI-E8-long-text', 'The complete load-error sentence wraps inside its narrow container', async () => {
      const message = sheet.getByText('Voting could not be loaded. Retry loading to get the latest session.', { exact: true });
      await expect(message).toBeVisible(); expect(await message.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    });
    const retryGate = new Promise<void>(resolve => { releaseRetry = resolve; });
    await page.route(`**/api/boards/${h.boardId}/voting`, async route => { await retryGate; await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }); }, { times: 1 });
    await sheet.getByRole('button', { name: 'Retry loading', exact: true }).click();
    await expect(sheet.getByText('Loading voting…', { exact: true })).toBeVisible();
    await expect(sheet.getByRole('button', { name: 'Retry loading', exact: true })).toHaveCount(0);
    await expect(sheet.getByText('Voting could not be loaded. Retry loading to get the latest session.', { exact: true })).toHaveCount(0);
    await expect(page.locator('.voting-tool__trigger')).toHaveAttribute('title', 'Loading voting…');
    releaseRetry();
    await expect(sheet.getByRole('button', { name: 'Retry loading', exact: true })).toBeVisible();
  } finally { release(); releaseLive(); releaseRetry(); await h.pages.owner.unrouteAll({ behavior: 'wait' }); await h.close(); }
});

test('@09-10 matrix retained eligibility uses kind fallbacks through invitation ballot and results', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner;
    await selectCards(h, ['Synthetic fallback card']);
    await leaveVotingBoard(h, page); h.service.database.prepare('UPDATE boards SET live_enabled=0 WHERE id=?').run(h.boardId); await openVotingBoard(h, page);
    await page.locator('affine-edgeless-root').evaluate((element, id) => { (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: [id], editing: false }); }, h.shapeIds[0]!);
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Invite Synthetic Owner' }).check();
    await page.getByRole('button', { name: 'Start voting', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Join voting', exact: true })).toBeVisible();
    await page.locator('affine-edgeless-root').evaluate((element, id) => {
      const model = (element as HTMLElement & { gfx: GfxController }).gfx.surface!.getElementById(id) as unknown as { text: Y.Text };
      model.text.delete(0, model.text.length);
    }, h.shapeIds[0]!);
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await observe('UI-E3-partial', 'An invited frozen card with erased text retains its kind fallback', async () => { await expect(page.getByRole('button', { name: 'Locate card: Untitled shape', exact: true })).toBeEnabled(); await expect(page.getByRole('button', { name: 'Join voting', exact: true })).toBeEnabled(); });
    await page.getByRole('button', { name: 'Join voting', exact: true }).click();
    await observe('UI-E4-partial', 'Missing card text preserves frozen ballot eligibility and own confirmed zero', async () => { await expect(page.getByRole('button', { name: votingActionName('Add vote: Untitled shape') })).toBeEnabled(); await expect(page.getByRole('button', { name: /^Add vote:.*, Your votes: 0$/ })).toBeVisible(); });
    await page.getByText('Manage voting', { exact: true }).click(); await page.getByRole('button', { name: 'End voting', exact: true }).click(); await page.getByRole('button', { name: 'End and show results', exact: true }).click();
    await observe('UI-E7-partial', 'Completed results retain the missing-text kind fallback and real zero total', async () => { await expect(page.getByRole('listitem', { name: 'Rank 1, Untitled shape, 0 votes', exact: true })).toBeVisible(); await expect(page.getByText('No votes were cast.', { exact: true })).toBeVisible(); });
  } finally { await h.close(); }
});

test('@09-10 matrix all-card deletion and a peer ending voting replace stale confirmation', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
  try {
    const page = h.pages.owner, peer = h.pages.editor;
    await selectCards(h, ['Synthetic removable vote']);
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Invite Synthetic Owner' }).check();
    await page.getByRole('button', { name: 'Start voting', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Join voting', exact: true })).toBeVisible();
    await page.locator('editor-host').focus(); await page.keyboard.press('Delete');
    await observe('UI-E3-empty', 'Deletion of every frozen card keeps the unjoined session explicit and manageable', async () => { await expect(page.getByText('All eligible cards were deleted. An Owner or Editor can end or cancel voting.', { exact: true })).toBeVisible(); await expect(page.getByRole('button', { name: /^Locate card:/ })).toHaveCount(0); });
    await page.getByRole('button', { name: 'Join voting', exact: true }).click();
    await observe('UI-E4-empty', 'A joined ballot with every card deleted preserves allowance without add controls', async () => { await expect(page.getByText('5 of 5 votes remaining', { exact: true })).toBeVisible(); await expect(page.getByRole('button', { name: /^Add vote:/ })).toHaveCount(0); });
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await page.getByText('Manage voting', { exact: true }).click(); await page.getByRole('button', { name: 'End voting', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'End voting and reveal results?', exact: true })).toBeVisible();
    await peer.getByRole('button', { name: 'Voting', exact: true }).click();
    await peer.getByText('Manage voting', { exact: true }).click(); await peer.getByRole('button', { name: 'End voting', exact: true }).click(); await peer.getByRole('button', { name: 'End and show results', exact: true }).click();
    await observe('UI-E6-partial', 'A peer ending the session removes the stale local confirmation', async () => { await expect(page.getByRole('dialog', { name: 'End voting and reveal results?', exact: true })).toHaveCount(0); await expect(page.getByRole('heading', { name: 'Voting results', exact: true })).toBeVisible(); });
    await observe('UI-E7-empty', 'Ending after all cards are deleted shows the dedicated no-result-cards state', async () => { await expect(page.getByText('No cards remain in these results. Start a new voting session to choose cards.', { exact: true })).toBeVisible(); await expect(page.getByRole('button', { name: 'New voting session', exact: true })).toBeEnabled(); });
  } finally { await h.close(); }
});

test('@09-10 matrix setup invitation ballot confirmation and ranked results render long content', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner, label = 'SyntheticLongUnbrokenVotingCard'.repeat(10);
    await selectCards(h, [label, 'Synthetic second card']);
    await page.setViewportSize({ width: 320, height: 800 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    if (page.viewportSize()!.width < 1100) await page.getByRole('button', { name: 'More board actions', exact: true }).click();
    const trigger = page.getByRole('button', { name: 'Voting', exact: true });
    await trigger.click();
    const panel = page.getByRole('dialog', { name: 'Voting controls', exact: true });
    const fits = async () => { expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true); expect((await panel.boundingBox())!.width).toBe(288); };
    await observe('UI-E1-overflow', 'The compact voting entry remains inside the narrow header', async () => { const b = (await trigger.boundingBox())!; expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(320); });
    await observe('UI-E1-long-text', 'The entry retains its complete concise accessible name without card text', async () => { await expect(trigger).toHaveAccessibleName('Voting'); await expect(trigger).toHaveAttribute('title', 'Voting'); });
    await observe('UI-E2-empty', 'An empty invitation selection keeps Start unavailable with explicit guidance', async () => { await expect(panel.getByText('Choose at least one participant to invite.', { exact: true })).toBeVisible(); await expect(panel.getByRole('button', { name: 'Start voting', exact: true })).toBeDisabled(); });
    await panel.getByRole('checkbox', { name: 'Invite Synthetic Owner', exact: true }).check();
    await observe('UI-E2-populated', 'Explicit selected cards and invitation allowance remain readable', async () => { await expect(panel.getByText('2 cards selected', { exact: true })).toBeVisible(); await expect(panel.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' })).toHaveValue('5'); });
    await panel.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' }).fill('100');
    await observe('UI-E2-partial', 'Invalid allowance keeps the attempted value and blocks submission', async () => { await expect(panel.getByRole('spinbutton')).toHaveValue('100'); await expect(panel.getByText('Enter a whole number from 1 to 99.', { exact: true })).toBeVisible(); await expect(panel.getByRole('button', { name: 'Start voting', exact: true })).toBeDisabled(); });
    await panel.getByRole('spinbutton').fill('5');
    await observe('UI-E2-overflow', 'Populated setup scrolls within the narrow viewport', fits);
    await observe('UI-E2-long-text', 'Unbroken card text is readable once without a disclosure', async () => { await expect(panel.locator('.voting-label').filter({ hasText: label })).toHaveCount(1); await expect(panel.locator('.voting-label').filter({ hasText: label })).toBeVisible(); await expect(panel.locator('summary')).toHaveCount(0); await fits(); });
    await observe('UI-E2-zero-one-many', 'Multiple explicitly selected cards retain individual remove actions', async () => { await expect(panel.getByRole('button', { name: /^Remove card from session:/ })).toHaveCount(2); });
    await panel.getByRole('button', { name: 'Start voting', exact: true }).click();
    await observe('UI-E3-populated', 'An invitation requires explicit join with the frozen allowance', async () => { await expect(panel.getByRole('button', { name: 'Join voting', exact: true })).toBeEnabled(); await expect(panel.getByText('Join to use your 5 votes. You can change your votes until voting ends.', { exact: true })).toBeVisible(); });
    await expect.soft(panel.getByText('2 eligible cards', { exact: true })).toBeVisible();
    await expect.soft(panel.getByText('Your votes stay private until voting ends.', { exact: true })).toBeVisible();
    await observe('UI-E3-zero-one-many', 'The invited two-card list contains only readable card actions', async () => { await expect(panel.getByRole('button', { name: /^Locate card:/ })).toHaveCount(2); await expect(panel.getByRole('button', { name: /^Add vote:/ })).toHaveCount(0); });
    await observe('UI-E3-overflow', 'Invitation content preserves narrow panel bounds', fits);
    await observe('UI-E3-long-text', 'Invitation locate names retain the complete unbroken card label', async () => { await expect(panel.getByRole('button', { name: `Locate card: ${label}`, exact: true })).toBeEnabled(); await fits(); });
    await panel.getByRole('button', { name: 'Join voting', exact: true }).click();
    await observe('UI-E4-populated', 'The joined ballot exposes only confirmed own counts and remaining allowance', async () => { await expect(panel.getByText('5 of 5 votes remaining', { exact: true })).toBeVisible(); await expect(panel.getByRole('button', { name: /^Add vote:.*, Your votes: 0$/ })).toHaveCount(2); });
    await expect.soft(panel.getByRole('button', { name: /^Add vote:/ }).first()).toHaveAccessibleName(`Add vote: ${label}, Your votes: 0`);
    await expect.soft(panel.getByRole('button', { name: /^Remove vote:/ }).first()).toHaveAccessibleName(`Remove vote: ${label}, Your votes: 0`);
    await observe('UI-E4-zero-one-many', 'Zero own counts keep removal disabled across multiple ballot rows', async () => { const remove = panel.getByRole('button', { name: /^Remove vote:/ }); await expect(remove).toHaveCount(2); await expect(remove.nth(0)).toBeDisabled(); await expect(remove.nth(1)).toBeDisabled(); });
    await observe('UI-E4-overflow', 'Ballot actions remain contained in the narrow panel', fits);
    await observe('UI-E4-long-text', 'Voting controls retain the full unbroken label in their accessible name', async () => { await expect(panel.getByRole('button', { name: votingActionName(`Add vote: ${label}`) })).toBeEnabled(); await fits(); });
    await panel.getByRole('button', { name: `Locate card: ${label}`, exact: true }).click();
    await observe('UI-E5-long-text', 'The canvas badge retains the full recipient-safe accessible name', async () => { await expect(page.getByRole('button', { name: `${label}, Your votes: 0`, exact: true })).toHaveCount(1); });
    await observe('UI-E5-overflow', 'Badge target geometry remains bounded at the narrow viewport', async () => { const b = (await page.locator('[data-voting-badge]').first().boundingBox())!; expect(b.width).toBeGreaterThanOrEqual(40); expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(320); });
    await panel.getByRole('button', { name: votingActionName(`Add vote: ${label}`) }).click();
    await expect(panel.getByText('4 of 5 votes remaining', { exact: true })).toBeVisible();
    await expect.soft(panel.getByRole('button', { name: /^Add vote:/ }).first()).toHaveAccessibleName(`Add vote: ${label}, Your votes: 1`);
    await expect.soft(panel.getByRole('button', { name: /^Remove vote:/ }).first()).toHaveAccessibleName(`Remove vote: ${label}, Your votes: 1`);
    await panel.getByText('Manage voting', { exact: true }).click();
    await panel.getByRole('button', { name: 'End voting', exact: true }).click();
    const confirmation = page.getByRole('dialog', { name: 'End voting and reveal results?', exact: true });
    await observe('UI-E6-overflow', 'The consequence dialog and actions fit the narrow viewport', async () => { expect((await confirmation.boundingBox())!.width).toBeLessThanOrEqual(288); expect(await confirmation.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true); await expect(confirmation.getByRole('button', { name: 'Keep voting' })).toBeFocused(); });
    await observe('UI-E6-long-text', 'The full end consequence wraps without losing its finality explanation', async () => { await expect(confirmation.getByText('Voting will close for everyone. Aggregate totals will be visible to everyone with board access. Votes cannot be changed afterward.', { exact: true })).toBeVisible(); });
    await confirmation.getByRole('button', { name: 'End and show results', exact: true }).click();
    await observe('UI-E7-populated', 'Completed results rank aggregate totals and retain zero-vote cards', async () => { await expect(panel.getByRole('listitem', { name: `Rank 1, ${label}, 1 vote`, exact: true })).toBeVisible(); await expect(panel.getByRole('listitem', { name: 'Rank 2, Synthetic second card, 0 votes', exact: true })).toBeVisible(); });
    await observe('UI-E7-zero-one-many', 'The ranked list preserves both positive and zero totals', async () => { await expect(panel.getByRole('listitem')).toHaveCount(2); await expect(panel.getByText('Rank 2 · 0 votes', { exact: true })).toBeVisible(); });
    await observe('UI-E7-overflow', 'Ranked result rows and navigation fit the narrow viewport', fits);
    await observe('UI-E7-long-text', 'The result row accessible name retains full text and aggregate count', async () => { await expect(panel.getByRole('listitem', { name: `Rank 1, ${label}, 1 vote`, exact: true })).toHaveCount(1); await fits(); });
  } finally { await h.close(); }
});

test('@09-10 locate refuses implicit follow exit', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
  try {
    const page = h.pages.owner;
    page.setDefaultTimeout(10000);
    await selectCards(h, ['Synthetic followed card']);
    await follow(page, 'Synthetic Editor');
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    const before = await readNativeCamera(page);
    await test.step('Request locate while following', () => page.getByRole('button', { name: 'Locate card: Synthetic followed card', exact: true }).click());
    await expect(page.getByText('Stop following to locate this card.', { exact: true })).toBeVisible();
    expect(await readNativeCamera(page)).toEqual(before);
    await test.step('Explicitly stop following before locate', () => page.getByRole('region', { name: 'Voting controls' }).getByRole('button', { name: 'Stop following', exact: true }).click());
    await expect(page.getByText('Stop following to locate this card.', { exact: true })).toHaveCount(0);
  } finally { await h.close(); }
});

test('@09-10 locate reveals a collapsed native topic without shared writes and cleans up on close', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
  try {
    const page = h.pages.owner;
    await leaveVotingBoard(h, page); await leaveVotingBoard(h, h.pages.editor);
    h.service.database.prepare('UPDATE boards SET live_enabled=0 WHERE id=?').run(h.boardId);
    await openVotingBoard(h, page);
    await page.getByRole('button', { name: 'Add mind map', exact: true }).click(); await page.keyboard.press('Escape');
    const ids = await page.locator('affine-edgeless-root').evaluate(element => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const map = gfx.surface!.elementModels.find(model => model.type === 'mindmap') as MindmapElementModel;
      const branch = map.addNode(map.tree.id, undefined, 'after', { text: 'Synthetic ancestor' });
      const leaf = map.addNode(branch, undefined, 'after', { text: 'Synthetic hidden vote' }); map.layout();
      gfx.selection.set({ elements: [leaf], editing: false });
      return { map: map.id, branch, leaf };
    });
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await leaveVotingBoard(h, page);
    h.service.database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(h.boardId);
    await openVotingBoard(h, page); await openVotingBoard(h, h.pages.editor);
    await page.locator('affine-edgeless-root').evaluate((element, id) => { (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: [id], editing: false }); }, ids.leaf);
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Invite Synthetic Owner' }).check();
    await page.getByRole('button', { name: 'Start voting', exact: true }).click();
    await page.getByRole('button', { name: 'Join voting', exact: true }).click();
    await page.locator('affine-edgeless-root').evaluate((element, ids) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const map = gfx.getElementById(ids.map) as MindmapElementModel;
      map.toggleCollapse(map.getNode(ids.branch)!, { layout: false });
    }, ids);
    await expect(page.locator(`[data-voting-badge="${ids.leaf}"]`)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    const binding = h.service.database.prepare('SELECT content_doc_id FROM boards WHERE id=?').get(h.boardId) as { content_doc_id: string };
    const stored = () => (h.service.database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(binding.content_doc_id) as { update_bytes: Buffer }).update_bytes;
    const before = Buffer.from(stored());
    const documentBefore = await page.locator('affine-edgeless-root').evaluate(element => JSON.stringify((element as HTMLElement & { gfx: GfxController }).gfx.doc.spaceDoc.toJSON()));
    await page.getByRole('button', { name: 'Locate card: Synthetic hidden vote', exact: true }).click();
    await expect(page.locator(`[data-voting-badge="${ids.leaf}"]`)).toBeVisible();
    expect(await page.locator('affine-edgeless-root').evaluate((element, id) => (element as HTMLElement & { gfx: GfxController }).gfx.surface!.getElementById(id)!.hidden, ids.leaf)).toBe(false);
    expect(await page.locator('affine-edgeless-root').evaluate(element => JSON.stringify((element as HTMLElement & { gfx: GfxController }).gfx.doc.spaceDoc.toJSON()))).toBe(documentBefore);
    expect(stored()).toEqual(before);
    const peer = h.pages.editor;
    const toggle = () => peer.locator('affine-edgeless-root').evaluate((element, ids) => { const map = (element as HTMLElement & { gfx: GfxController }).gfx.getElementById(ids.map) as MindmapElementModel; map.toggleCollapse(map.getNode(ids.branch)!, { layout: false }); }, ids);
    await expect.poll(() => peer.locator('affine-edgeless-root').evaluate((element, ids) => ((element as HTMLElement & { gfx: GfxController }).gfx.getElementById(ids.map) as MindmapElementModel).children.get(ids.branch)?.collapsed, ids)).toBe(true);
    await toggle();
    await expect.poll(() => page.locator('affine-edgeless-root').evaluate((element, id) => Object.hasOwn((element as HTMLElement & { gfx: GfxController }).gfx.surface!.getElementById(id)!, 'hidden'), ids.leaf)).toBe(false);
    await expect.poll(() => peer.locator('affine-edgeless-root').evaluate((element, ids) => ((element as HTMLElement & { gfx: GfxController }).gfx.getElementById(ids.map) as MindmapElementModel).children.get(ids.branch)?.collapsed, ids)).toBe(false);
    await toggle();
    await expect.poll(() => page.locator('affine-edgeless-root').evaluate((element, ids) => ((element as HTMLElement & { gfx: GfxController }).gfx.getElementById(ids.map) as MindmapElementModel).children.get(ids.branch)?.collapsed, ids)).toBe(true);
    await page.getByRole('button', { name: 'Locate card: Synthetic hidden vote', exact: true }).click();
    await expect(page.locator(`[data-voting-badge="${ids.leaf}"]`)).toBeVisible();
    await page.getByRole('button', { name: 'Close voting controls', exact: true }).click();
    expect(await page.locator('affine-edgeless-root').evaluate((element, id) => (element as HTMLElement & { gfx: GfxController }).gfx.surface!.getElementById(id)!.hidden, ids.leaf)).toBe(true);
    expect(await page.locator('affine-edgeless-root').evaluate((element, id) => Object.hasOwn((element as HTMLElement & { gfx: GfxController }).gfx.surface!.getElementById(id)!, 'hidden'), ids.leaf)).toBe(false);
    const retain = () => page.locator('affine-edgeless-root').evaluate((element, ids) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      const topic = gfx.surface!.getElementById(ids.leaf)!;
      const node = (gfx.getElementById(ids.map) as MindmapElementModel).getNode(ids.branch)!;
      (window as unknown as { votingRevealProbe: unknown }).votingRevealProbe = { topic, node, detail: node.detail, gfx };
    }, ids);
    const restored = () => page.evaluate(() => {
      const probe = (window as unknown as { votingRevealProbe: { topic: object; node: { detail: unknown }; detail: unknown } }).votingRevealProbe;
      return { ownHidden: Object.hasOwn(probe.topic, 'hidden'), originalDetail: probe.node.detail === probe.detail };
    });
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await retain();
    await page.getByRole('button', { name: 'Locate card: Synthetic hidden vote', exact: true }).click();
    expect(await restored()).toEqual({ ownHidden: true, originalDetail: false });
    const [library] = await Promise.all([page.waitForResponse(response => new URL(response.url()).pathname === '/api/boards' && response.request().method() === 'GET'), page.getByRole('link', { name: 'Dalí', exact: true }).click()]);
    expect(library.status()).toBe(200); await library.finished();
    await expect(page.getByRole('heading', { name: 'Your boards', exact: true })).toBeVisible();
    await expect.poll(restored).toEqual({ ownHidden: false, originalDetail: true });
    await expect(page.locator('[data-voting-badge]')).toHaveCount(0);
    await openVotingBoard(h, page);
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await retain();
    await page.getByRole('button', { name: 'Locate card: Synthetic hidden vote', exact: true }).click();
    expect(await restored()).toEqual({ ownHidden: true, originalDetail: false });
    await peer.locator('affine-edgeless-root').evaluate((element, ids) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
      gfx.selection.set({ elements: [ids.leaf], editing: false });
    }, ids);
    await peer.locator('editor-host').focus(); await peer.keyboard.press('Delete');
    await expect(peer.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await expect.poll(() => peer.locator('affine-edgeless-root').evaluate((element, id) => !!(element as HTMLElement & { gfx: GfxController }).gfx.surface!.getElementById(id), ids.leaf)).toBe(false);
    await expect(page.locator(`[data-voting-badge="${ids.leaf}"]`)).toHaveCount(0);
    await expect.poll(restored).toEqual({ ownHidden: false, originalDetail: true });
    await expect(page.getByRole('button', { name: 'Locate card: Synthetic hidden vote', exact: true })).toHaveCount(0);
  } finally { await h.close(); }
});

test('@09-10 recipient and observer overlays reveal only final aggregate totals and clear on read loss', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor', 'viewer']);
  try {
    await h.expectBoardReadRevocation(h.pages.viewer);
    await selectCards(h, ['Synthetic private card']);
    for (const role of ['editor', 'viewer'] as const) await openVotingBoard(h, h.pages[role]);
    const owner = h.pages.owner;
    await owner.getByRole('button', { name: 'Voting', exact: true }).click();
    for (const name of ['Synthetic Owner', 'Synthetic Editor']) await owner.getByRole('checkbox', { name: `Invite ${name}`, exact: true }).check();
    await owner.getByRole('button', { name: 'Start voting', exact: true }).click();
    await owner.getByRole('button', { name: 'Join voting', exact: true }).click();
    await owner.getByRole('button', { name: votingActionName('Add vote: Synthetic private card') }).click();
    for (const role of ['editor', 'viewer'] as const) await h.pages[role].getByRole('button', { name: 'Voting', exact: true }).click();
    await h.pages.editor.getByRole('button', { name: 'Join voting', exact: true }).click();
    for (let i = 0; i < 2; i++) {
      await h.pages.editor.getByRole('button', { name: votingActionName('Add vote: Synthetic private card') }).click();
      await expect(h.pages.editor.getByRole('button', { name: new RegExp(`^Add vote:.*, Your votes: ${i + 1}$`) })).toBeVisible();
    }
    for (const role of ['owner', 'editor', 'viewer'] as const) {
      const page = h.pages[role];
      await page.getByRole('button', { name: 'Locate card: Synthetic private card', exact: true }).click();
      const label = role === 'viewer' ? 'Eligible card' : `Your votes: ${role === 'owner' ? 1 : 2}`;
      await expect(page.getByRole('button', { name: `Synthetic private card, ${label}`, exact: true })).toBeVisible();
      await expect(page.locator('[data-voting-badge]')).toHaveCount(1);
      expect(await page.locator('.voting-badges').textContent()).not.toContain('Total');
      const response = await h.contexts[role].request.get(`/api/boards/${h.boardId}/voting`, { headers: { 'X-Dali-Account': h.accounts[role], 'X-Dali-Recovery-Epoch': readRecoveryEpoch(h.service.database) } });
      expect(response.status()).toBe(200);
      const snapshot = await response.json();
      expect(snapshot.session).not.toHaveProperty('results');
      if (role === 'viewer') expect(snapshot.invitation).toBeNull();
      else expect(snapshot.invitation.counts).toEqual([{ cardId: h.shapeIds[0], count: role === 'owner' ? 1 : 2 }]);
    }
    await owner.getByText('Manage voting', { exact: true }).click();
    await owner.getByRole('button', { name: 'End voting', exact: true }).click();
    await owner.getByRole('button', { name: 'End and show results', exact: true }).click();
    for (const role of ['owner', 'editor', 'viewer'] as const) {
      await expect(h.pages[role].getByRole('button', { name: 'Synthetic private card, Total votes: 3', exact: true })).toBeVisible();
      await expect(h.pages[role].getByRole('listitem', { name: 'Rank 1, Synthetic private card, 3 votes', exact: true })).toBeVisible();
      await expect(h.pages[role].getByRole('button', { name: /Synthetic private card, Your votes:/ })).toHaveCount(0);
    }
    h.service.database.prepare('DELETE FROM board_grants WHERE board_id=? AND member_id=?').run(h.boardId, h.accounts.viewer);
    await expect(h.pages.viewer.locator('[data-voting-badge]')).toHaveCount(0);
  } finally { await h.close(); }
});

test('@09-10 recipient badges cast votes, track geometry and persist on close', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner;
    await selectCards(h, ['Synthetic badge card']);
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Invite Synthetic Owner' }).check();
    await page.getByRole('button', { name: 'Start voting', exact: true }).click();
    await page.getByRole('button', { name: 'Join voting', exact: true }).click();
    await page.getByRole('button', { name: 'Locate card: Synthetic badge card', exact: true }).click();
    const badge = page.getByRole('button', { name: 'Synthetic badge card, Your votes: 0', exact: true });
    await expect(badge).toBeVisible();
    await badge.click();

    await expect(page.getByRole('button', { name: 'Synthetic badge card, Your votes: 1', exact: true })).toBeVisible();
    const geometry = async () => page.locator('affine-edgeless-root').evaluate((element, id) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx, b = gfx.surface!.getElementById(id)!.elementBound;
      const [x, y] = gfx.viewport.toViewCoord(b.x + b.w, b.y + b.h);
      return { x: Math.max(0, Math.min(gfx.viewport.width - 104, x + 8)), y: Math.max(0, Math.min(gfx.viewport.height - 40, y + 32)) };
    }, h.shapeIds[0]!);
    await expect.poll(async () => {
      const expected = await geometry(), actual = await page.locator('[data-voting-badge]').evaluate(el => ({ x: parseFloat((el.parentElement as HTMLElement).style.left), y: parseFloat((el.parentElement as HTMLElement).style.top) }));
      return Math.abs(expected.x - actual.x) + Math.abs(expected.y - actual.y);
    }).toBeLessThan(2);
    await page.locator('affine-edgeless-root').evaluate(element => { const gfx = (element as HTMLElement & { gfx: GfxController }).gfx; gfx.viewport.setViewport(.7, [200, 150], false); });
    await expect.poll(async () => {
      const expected = await geometry(), actual = await page.locator('[data-voting-badge]').evaluate(el => ({ x: parseFloat((el.parentElement as HTMLElement).style.left), y: parseFloat((el.parentElement as HTMLElement).style.top) }));
      return Math.abs(expected.x - actual.x) + Math.abs(expected.y - actual.y);
    }).toBeLessThan(2);
    await page.locator('affine-edgeless-root').evaluate(element => { (element as HTMLElement & { gfx: GfxController }).gfx.viewport.setCenter(100000, 100000); });
    await expect(page.locator('[data-voting-badge]')).toHaveCount(0);
    await page.getByRole('button', { name: 'Locate card: Synthetic badge card', exact: true }).click();
    await expect(page.locator('[data-voting-badge]')).toBeVisible();
    const beforeMove = await shapeBounds(page, h.shapeIds[0]!);
    const position = await page.locator('affine-edgeless-root').evaluate((element, id) => {
      const gfx = (element as HTMLElement & { gfx: GfxController }).gfx, b = gfx.surface!.getElementById(id)!.elementBound;
      const [x, y] = gfx.viewport.toViewCoord(b.x + b.w / 2, b.y + b.h / 2), rect = element.getBoundingClientRect();
      return { x: x + rect.left, y: y + rect.top };
    }, h.shapeIds[0]!);
    let releaseReservation = () => {};
    const reservationGate = new Promise<void>(resolve => { releaseReservation = resolve; });
    await page.route(`**/api/boards/${h.boardId}/live/reserve`, async route => { await reservationGate; await route.continue(); }, { times: 1 });
    await page.mouse.move(position.x, position.y); await page.mouse.down();
    try {
      await expect(page.getByRole('status').filter({ hasText: 'Waiting for editing access' })).toBeVisible();
      releaseReservation();
      await expect(page.getByRole('status').filter({ hasText: 'Waiting for editing access' })).toBeHidden();
      await expect(page.getByText('Editing access could not be checked. Try again.', { exact: true })).toHaveCount(0);
      await page.mouse.move(position.x + 70, position.y + 45, { steps: 8 });
    } finally { releaseReservation(); await page.mouse.up(); }
    await expect.poll(() => shapeBounds(page, h.shapeIds[0]!)).not.toBe(beforeMove);
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    expect(await shapeBounds(page, h.shapeIds[0]!)).not.toBe(beforeMove);
    await expect(page.locator('[data-voting-badge]')).toBeVisible();
    const handle = page.locator('.handle[aria-label="bottom-right"] .resize');
    await expect(handle).toBeVisible();
    const grip = (await handle.boundingBox())!, beforeResize = await shapeBounds(page, h.shapeIds[0]!);
    let releaseResize = () => {};
    const resizeGate = new Promise<void>(resolve => { releaseResize = resolve; });
    await page.route(`**/api/boards/${h.boardId}/live/reserve`, async route => { await resizeGate; await route.continue(); }, { times: 1 });
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2); await page.mouse.down();
    try {
      await expect(page.getByRole('status').filter({ hasText: 'Waiting for editing access' })).toBeVisible();
      releaseResize();
      await expect(page.getByRole('status').filter({ hasText: 'Waiting for editing access' })).toBeHidden();
      await page.mouse.move(grip.x + 50, grip.y + 35, { steps: 10 });
    } finally { releaseResize(); await page.mouse.up(); }
    await expect.poll(() => shapeBounds(page, h.shapeIds[0]!)).not.toBe(beforeResize);
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    expect(await shapeBounds(page, h.shapeIds[0]!)).not.toBe(beforeResize);
    await expect(page.locator('[data-voting-badge]')).toBeVisible();
    await page.locator('[data-voting-badge]').click();
    await expect(page.locator('[data-voting-badge]')).toHaveAttribute('aria-label', 'Synthetic badge card, Your votes: 2');
    await page.getByRole('button', { name: 'Close voting controls', exact: true }).click();
    await expect(page.locator('[data-voting-badge]')).toBeVisible();
  } finally { await h.close(); }
});

async function selectCards(h: Awaited<ReturnType<typeof setupFollowBoard>>, labels: string[], overlap = false) {
  const page = h.pages.owner;
  await leaveVotingBoard(h, page);
  const binding = h.service.database.prepare('SELECT content_doc_id FROM boards WHERE id=?').get(h.boardId) as { content_doc_id: string };
  const stored = h.service.database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(binding.content_doc_id) as { update_bytes: Buffer };
  const doc = new Y.Doc();
  try {
    Y.applyUpdate(doc, stored.update_bytes);
    const surface = [...doc.getMap<Y.Map<unknown>>('blocks').values()].find(b => b.get('sys:flavour') === 'affine:surface')!;
    const elements = (surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<Y.Map<unknown>>;
    labels.forEach((label, index) => elements.get(h.shapeIds[index]!)!.set('text', new Y.Text(label)));
    if (overlap) elements.get(h.shapeIds[1]!)!.set('xywh', elements.get(h.shapeIds[0]!)!.get('xywh'));
    h.service.database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)), binding.content_doc_id);
  } finally { doc.destroy(); }
  await openVotingBoard(h, page);
  await page.locator('affine-edgeless-root').evaluate((element, ids) => {
    (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: ids, editing: false });
  }, h.shapeIds.slice(0, labels.length));
}

test('@09-10 overlapping badges prioritize native selection and leave comments reachable', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner; page.setDefaultTimeout(10000);
    await selectCards(h, ['Synthetic overlap first', 'Synthetic overlap second'], true);
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Invite Synthetic Owner', exact: true }).check();
    await page.getByRole('button', { name: 'Start voting', exact: true }).click();
    await page.getByRole('button', { name: 'Join voting', exact: true }).click();
    await page.getByRole('button', { name: 'Locate card: Synthetic overlap first', exact: true }).click();
    for (const id of h.shapeIds) {
      await page.locator('affine-edgeless-root').evaluate((element, id) => { (element as HTMLElement & { gfx: GfxController }).gfx.selection.set({ elements: [id], editing: false }); }, id);
      await expect.poll(async () => {
        const b = (await page.locator(`[data-voting-badge="${id}"]`).boundingBox())!;
        return page.evaluate(({ x, y }) => document.elementFromPoint(x + 20, y + 20)?.closest('[data-voting-badge]')?.getAttribute('data-voting-badge'), b);
      }).toBe(id);
      await page.locator(`[data-voting-badge="${id}"]`).click();
      await expect(page.locator(`[data-voting-badge="${id}"]`)).toHaveAttribute('aria-label', /Your votes: 1$/);
    }
    await page.locator('editor-toolbar').getByRole('button', { name: /^(Add comment|Open comments)$/ }).focus(); await page.keyboard.press('Enter');
    await page.getByRole('textbox', { name: 'Write a comment', exact: true }).fill('Synthetic concurrent discussion');
    await page.getByRole('button', { name: 'Send comment', exact: true }).click();
    await expect(page.getByTestId('comment-message')).toHaveText('Synthetic concurrent discussion');
    await expect(page.getByTestId('comment-message')).toBeVisible();
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    const comment = page.locator(`[data-comment-marker="${h.shapeIds[1]}"]`);
    await expect(comment).toBeVisible();
    const a = (await comment.boundingBox())!, b = (await page.locator(`[data-voting-badge="${h.shapeIds[1]}"]`).boundingBox())!;
    expect(a.y + a.height <= b.y || b.y + b.height <= a.y || a.x + a.width <= b.x || b.x + b.width <= a.x).toBe(true);
    await comment.click(); await expect(page.getByRole('dialog', { name: 'Comments', exact: true })).toBeVisible();
  } finally { await h.close(); }
});

for (const width of [1440, 707, 390, 320]) {
  test(`@09-09 setup geometry and keyboard focus at ${width}px`, async ({ browser, baseURL }, info) => {
    const h = await setupFollowBoard(browser, baseURL!, ['owner']);
    try {
      const page = h.pages.owner;
      await page.setViewportSize({ width, height: 800 });
      if (width < 1100) await page.getByRole('button', { name: 'More board actions', exact: true }).click();
      const trigger = page.getByRole('button', { name: 'Voting', exact: true });
      await trigger.focus(); await page.keyboard.press('Enter');
      const panel = page.getByRole(width < 600 ? 'dialog' : 'region', { name: 'Voting controls', exact: true });
      await expect(panel).toBeVisible();
      await expect(panel.getByRole('heading', { name: 'Voting', exact: true })).toBeFocused();
      const bounds = await panel.boundingBox();
      expect(bounds!.width).toBeCloseTo(width < 600 ? width - 32 : 360, 2);
      expect(bounds!.x).toBeGreaterThanOrEqual(15.99);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width - 15.99);
      expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      expect(await trigger.locator('svg').evaluate(el => el.getBoundingClientRect().width)).toBe(18);
      await panel.getByRole('checkbox', { name: 'Invite Synthetic Owner' }).check();
      const input = panel.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' });
      expect((await input.boundingBox())!.height).toBe(44);
      const contrast = await input.evaluate(el => {
        const luminance = (color: string) => {
          const rgb = color.match(/[\d.]+/g)!.slice(0, 3).map(Number).map(n => { const c = n / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
          return .2126 * rgb[0]! + .7152 * rgb[1]! + .0722 * rgb[2]!;
        };
        const style = getComputedStyle(el), bg = luminance(style.backgroundColor);
        const ratio = (color: string) => { const fg = luminance(color); return (Math.max(fg, bg) + .05) / (Math.min(fg, bg) + .05); };
        return { text: ratio(style.color), boundary: ratio(style.borderTopColor) };
      });
      expect(contrast.text).toBeGreaterThanOrEqual(4.5); expect(contrast.boundary).toBeGreaterThanOrEqual(3);
      await input.fill('100');
      await panel.getByRole('button', { name: 'Review allowances' }).click();
      await expect(input).toBeFocused(); await expect(input).toHaveValue('100');
      if (width < 600) {
        expect(await panel.evaluate(el => el.matches(':modal'))).toBe(true);
        for (let i = 0; i < 15; i++) { await page.keyboard.press('Tab'); expect(await panel.evaluate(el => el.contains(document.activeElement))).toBe(true); }
      }
      await page.screenshot({ path: info.outputPath(`voting-${width}.png`) });
      await page.keyboard.press('Escape');
      await expect(panel).toHaveCount(0);
      if (width < 1100) {
        const overflow = page.getByRole('button', { name: 'More board actions', exact: true });
        await expect(overflow).toBeFocused(); await overflow.click();
      } else await expect(trigger).toBeFocused();
      await trigger.click(); await expect(page.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' })).toHaveValue('100');
    } finally { await h.close(); }
  });
}

test('@09-09 long labels, singular allowance, private ballot and nested confirmation focus', async ({ browser, baseURL }, info) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner, label = 'SyntheticUnbrokenCardLabel'.repeat(12);
    await selectCards(h, [label]);
    await page.setViewportSize({ width: 390, height: 800 });
    await page.getByRole('button', { name: 'More board actions', exact: true }).click();
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    const panel = page.getByRole('dialog', { name: 'Voting controls', exact: true });
    await expect(panel.getByText('1 card selected', { exact: true })).toBeVisible();
    await expect(panel.locator('summary')).toHaveCount(0);
    const reservations: string[] = [];
    page.on('request', request => { if (request.url().endsWith('/live/reserve')) reservations.push(request.url()); });
    await expect(panel.locator('.voting-label').filter({ hasText: label })).toHaveCount(1);
    await expect(panel.getByText(label, { exact: true }).last()).toBeVisible();
    expect(reservations).toEqual([]);
    expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await panel.getByRole('checkbox', { name: 'Invite Synthetic Owner' }).check();
    await panel.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' }).fill('1');
    await panel.getByRole('button', { name: 'Start voting', exact: true }).click();
    await expect(panel.getByText('Join to use your 1 vote. You can change your votes until voting ends.', { exact: true })).toBeVisible();
    await panel.getByRole('button', { name: 'Join voting', exact: true }).click();
    await expect(panel.getByText('1 of 1 vote remaining', { exact: true })).toBeVisible();
    await panel.getByRole('button', { name: votingActionName(`Add vote: ${label}`) }).click();
    await expect(panel.getByText('0 of 1 vote remaining', { exact: true })).toBeVisible();
    await panel.getByText('Manage voting', { exact: true }).click();
    const end = panel.getByRole('button', { name: 'End voting', exact: true });
    await end.click();
    const confirmation = page.getByRole('dialog', { name: 'End voting and reveal results?', exact: true });
    await expect(confirmation.getByRole('button', { name: 'Keep voting' })).toBeFocused();
    expect((await confirmation.boundingBox())!.width).toBeLessThanOrEqual(358);
    await page.keyboard.press('Escape');
    await expect(confirmation).toHaveCount(0); await expect(panel).toBeVisible(); await expect(end).toBeFocused();
    await end.click(); await confirmation.getByRole('button', { name: 'End and show results' }).click();
    await expect(panel.getByRole('listitem', { name: `Rank 1, ${label}, 1 vote` })).toBeVisible();
    await page.screenshot({ path: info.outputPath('voting-results-narrow.png') });
  } finally { await h.close(); }
});

test('@09-09 local tools yield their visible slot and preserve voting timer and comment drafts', async ({ browser, baseURL }) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner;
    await selectCards(h, ['Synthetic tool coexistence']);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => {
      const events: unknown[] = [];
      (window as unknown as { toolEvents: unknown[] }).toolEvents = events;
      window.addEventListener('dali:board-tool-open', event => events.push((event as CustomEvent).detail));
    });
    await page.getByRole('button', { name: 'Timer', exact: true }).click();
    await page.getByRole('spinbutton', { name: 'Minutes', exact: true }).fill('12');
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Timer controls' })).toHaveCount(0);
    await page.getByRole('checkbox', { name: 'Invite Synthetic Owner' }).check();
    await page.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' }).fill('7');
    await page.getByRole('button', { name: 'Timer', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Voting controls' })).toHaveCount(0);
    await expect(page.getByRole('spinbutton', { name: 'Minutes', exact: true })).toHaveValue('12');
    await page.keyboard.press('Escape');
    const comment = page.locator('editor-toolbar').getByRole('button', { name: 'Add comment', exact: true });
    await comment.click({ timeout: 10_000 });
    const composer = page.getByRole('textbox', { name: 'Write a comment', exact: true });
    await composer.fill('Synthetic preserved discussion draft');
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Comments', exact: true })).toHaveCount(0);
    await expect(page.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' })).toHaveValue('7');
    await page.evaluate(() => {
      const last = (window as unknown as { toolEvents: { boardId: string; generation: number }[] }).toolEvents.at(-1)!;
      window.dispatchEvent(new CustomEvent('dali:board-tool-open', { detail: { ...last, generation: last.generation - 1, tool: 'timer' } }));
      window.dispatchEvent(new CustomEvent('dali:board-tool-open', { detail: { ...last, boardId: 'synthetic-other-board', tool: 'timer' } }));
    });
    await expect(page.getByRole('region', { name: 'Voting controls' })).toBeVisible();
    await page.locator('editor-toolbar').getByRole('button', { name: /^(Add comment|Open comments)$/, exact: true }).focus(); await page.keyboard.press('Enter');
    await expect(page.getByRole('region', { name: 'Voting controls' })).toHaveCount(0);
    await expect(composer).toHaveValue('Synthetic preserved discussion draft');
    expect(await page.evaluate(() => (window as unknown as { toolEvents: object[] }).toolEvents.every(event => Object.keys(event).sort().join(',') === 'boardId,generation,tool'))).toBe(true);
  } finally { await h.close(); }
});

for (const width of [1440, 320]) test(`@09-09 actual fullscreen preserves one voting controller and draft at ${width}px`, async ({ browser, baseURL }, info) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  const trace: unknown[] = [], pending = new Set<Promise<void>>();
  const page = h.pages.owner;
  const responseTrace = (response: import('@playwright/test').Response) => {
    const path = new URL(response.url()).pathname;
    if (!/\/live\/(poll|presentation\/)/.test(path)) return;
    const entry: Record<string, unknown> = { at: Date.now(), path, status: response.status() };
    trace.push(entry);
    const read = response.json().then(body => { entry.presentation = body.presentation; entry.claim = body.claim; entry.code = body.code; }).catch(error => { entry.readError = String(error); }).finally(() => { pending.delete(read); });
    pending.add(read);
  };
  page.on('response', responseTrace);
  try {
    page.setDefaultTimeout(10000);
    await selectCards(h, ['Synthetic fullscreen card']);
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    if (page.viewportSize()!.width < 1100) await page.getByRole('button', { name: 'More board actions', exact: true }).click();
    const trigger = page.getByRole('button', { name: 'Voting', exact: true });
    await trigger.click();
    await page.getByRole('checkbox', { name: 'Invite Synthetic Owner' }).check();
    await page.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' }).fill('7');
    if (width === 320) {
      await page.setViewportSize({ width, height: 480 });
      const sheet = page.getByRole('dialog', { name: 'Voting controls', exact: true });
      await expect.poll(async () => (await sheet.boundingBox())!.height).toBeLessThanOrEqual(448);
      await sheet.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' }).scrollIntoViewIfNeeded();
      expect(await sheet.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    await page.keyboard.press('Escape');
    if (width < 1100) await page.getByRole('button', { name: 'More board actions', exact: true }).click();
    await page.getByRole('button', { name: 'Start presenting', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Stop presenting', exact: true })).toBeVisible();
    await expect(trigger).toHaveCount(1); await expect(trigger).toBeVisible();
    expect(await trigger.evaluate(el => document.fullscreenElement?.contains(el))).toBe(true);
    const timer = page.getByRole('button', { name: 'Timer', exact: true });
    const controls = await Promise.all([trigger, timer, page.getByRole('button', { name: 'Stop presenting', exact: true })].map(el => el.boundingBox()));
    for (let a = 0; a < controls.length; a++) for (let b = a + 1; b < controls.length; b++) {
      const x = controls[a]!, y = controls[b]!;
      expect(x.x + x.width <= y.x || y.x + y.width <= x.x || x.y + x.height <= y.y || y.y + y.height <= x.y).toBe(true);
    }
    await trigger.click();
    const viewport = await page.evaluate(() => ({ width: visualViewport?.width ?? innerWidth, height: visualViewport?.height ?? innerHeight }));
    const panel = page.getByRole(viewport.width < 600 ? 'dialog' : 'region', { name: 'Voting controls', exact: true });
    await info.attach('fullscreen-viewport.json', { body: JSON.stringify({ requestedWidth: width, actual: viewport }), contentType: 'application/json' });
    expect(await panel.evaluate(el => document.fullscreenElement?.contains(el))).toBe(true);
    await expect(panel.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' })).toHaveValue('7');
    expect(await panel.evaluate(el => getComputedStyle(el).animationName)).toBe('none');
    if (viewport.width < 600) {
      await expect.poll(async () => (await panel.boundingBox())!.height).toBeLessThanOrEqual(viewport.height - 96);
      await panel.getByRole('spinbutton', { name: 'Votes for Synthetic Owner' }).scrollIntoViewIfNeeded();
      expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    await panel.getByRole('button', { name: 'Start voting', exact: true }).click();
    await panel.getByRole('button', { name: 'Join voting', exact: true }).click();
    await expect(panel.getByText('7 of 7 votes remaining', { exact: true })).toBeVisible();
    const sessions = h.service.database.prepare('SELECT id FROM voting_sessions').all();
    if (width === 1440) await expect.poll(async () => {
      const native = (await page.locator('.affine-edgeless-selected-rect').boundingBox())!;
      const badge = (await page.locator('.voting-badge-group').boundingBox())!;
      return Math.max(Math.abs(badge.x - native.x - native.width - 8), Math.abs(badge.y - native.y - native.height - 32));
    }).toBeLessThanOrEqual(0.01);
    await page.screenshot({ path: info.outputPath(`voting-fullscreen-${width}.png`) });
    await panel.getByRole('button', { name: 'Close voting controls', exact: true }).click();
    await page.getByRole('button', { name: 'Stop presenting', exact: true }).click();
    if (width < 1100) await page.getByRole('button', { name: 'More board actions', exact: true }).click();
    await expect(trigger).toHaveCount(1); await trigger.click();
    await expect(page.getByText('7 of 7 votes remaining', { exact: true })).toBeVisible();
    expect(h.service.database.prepare('SELECT id FROM voting_sessions').all()).toEqual(sessions);
    expect(h.service.database.prepare('SELECT COUNT(*) AS count FROM voting_participants').get()).toEqual({ count: 1 });
  } catch (error) {
    await info.attach('primary-failure', { body: String(error), contentType: 'text/plain' });
    await info.attach('fullscreen-before-teardown', { body: JSON.stringify(await page.evaluate(() => ({ fullscreen: !!document.fullscreenElement, text: document.body.innerText }))), contentType: 'application/json' });
    throw error;
  } finally {
    page.off('response', responseTrace); await Promise.all(pending);
    await info.attach('presentation-response-order', { body: JSON.stringify(trace), contentType: 'application/json' });
    await h.close();
  }
});

test('@09-10 fullscreen exit retains confirmed voting and records native Escape outcome', async ({ browser, baseURL }, info) => {
  const h = await setupFollowBoard(browser, baseURL!, ['owner']);
  try {
    const page = h.pages.owner; page.setDefaultTimeout(10000);
    await selectCards(h, ['Synthetic Escape card']);
    await page.getByRole('button', { name: 'Voting', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Invite Synthetic Owner', exact: true }).check();
    await page.getByRole('button', { name: 'Start voting', exact: true }).click();
    await page.getByRole('button', { name: 'Join voting', exact: true }).click();
    await expect(page.getByText('5 of 5 votes remaining', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Close voting controls', exact: true }).click();
    const sessions = h.service.database.prepare('SELECT id FROM voting_sessions').all();
    await page.getByRole('button', { name: 'Start presenting', exact: true }).click();
    await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
    const before = await readNativeCamera(page);
    await page.keyboard.press('Escape');
    const nativeExited = await page.evaluate(() => new Promise<boolean>(resolve => {
      if (!document.fullscreenElement) { resolve(true); return; }
      const changed = () => { if (!document.fullscreenElement) { clearTimeout(timer); document.removeEventListener('fullscreenchange', changed); resolve(true); } };
      const timer = setTimeout(() => { document.removeEventListener('fullscreenchange', changed); resolve(!document.fullscreenElement); }, 1500);
      document.addEventListener('fullscreenchange', changed);
    }));
    const outcome = nativeExited ? 'Native Escape exited fullscreen; cleanup verified' : 'Native keyboard exit unverified: harness Escape retained fullscreen; API exit cleanup verified separately';
    info.annotations.push({ type: 'fullscreen-exit', description: outcome });
    console.log('fullscreen-exit', info.project.name, outcome);
    if (!nativeExited) {
      await expect(page.getByRole('button', { name: 'Stop presenting', exact: true })).toBeVisible();
      const retained = await readNativeCamera(page);
      expect([retained.centerX, retained.centerY, retained.zoom]).toEqual([before.centerX, before.centerY, before.zoom]);
      await page.evaluate(() => document.exitFullscreen());
    }
    await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
    await expect(page.getByRole('button', { name: 'Start presenting', exact: true })).toBeVisible();
    const after = await readNativeCamera(page);
    expect([after.centerX, after.centerY, after.zoom]).toEqual([before.centerX, before.centerY, before.zoom]);
    const trigger = page.getByRole('button', { name: 'Voting', exact: true }); await expect(trigger).toHaveCount(1); await trigger.click();
    await expect(page.getByText('5 of 5 votes remaining', { exact: true })).toBeVisible();
    expect(h.service.database.prepare('SELECT id FROM voting_sessions').all()).toEqual(sessions);
    expect(h.service.database.prepare('SELECT COUNT(*) AS count FROM voting_participants').get()).toEqual({ count: 1 });
  } finally { await h.close(); }
});
