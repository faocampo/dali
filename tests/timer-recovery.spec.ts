import { test, expect } from './fixtures';
import { setupFollowBoard } from './follow-me-fixtures';

for (const committed of [false, true]) {
  test(`@08-03 lost timer response ${committed ? 'after' : 'before'} commit reconciles without replay`, async ({ browser, baseURL }) => {
    const h = await setupFollowBoard(browser, baseURL!, ['owner', 'editor']);
    try {
      const { owner, editor } = h.pages;
      let posts = 0, receipts = 0;
      owner.on('request', request => {
        if (request.url().includes('/timer/actions')) posts++;
        if (request.url().includes('/timer/receipts/')) receipts++;
      });
      await owner.route('**/timer/actions', async route => {
        if (committed) { const response = await route.fetch(); expect(response.status()).toBe(200); }
        // Deliver an unusable acknowledgement without manufacturing browser console errors.
        await route.fulfill({ status: 200, contentType: 'application/json', body: '{' });
      }, { times: 1 });
      await owner.getByRole('button', { name: 'Timer', exact: true }).click();
      await owner.getByRole('button', { name: 'Start timer', exact: true }).click();
      await expect.poll(() => receipts).toBe(1);
      if (committed) {
        await expect(owner.getByRole('button', { name: 'Pause', exact: true })).toBeEnabled();
        await expect(editor.getByRole('button', { name: /Timer: 0[45]:/ })).toBeVisible();
        await owner.close();
        await editor.getByRole('button', { name: /Timer: 0[45]:/ }).click();
        await editor.getByRole('button', { name: 'Pause', exact: true }).click();
        await expect(editor.getByRole('button', { name: 'Resume', exact: true })).toBeEnabled();
        await editor.reload();
        await editor.getByRole('button', { name: /Timer: 0[45]:/ }).click();
        await expect(editor.getByRole('button', { name: 'Resume', exact: true })).toBeEnabled();
      } else {
        await expect(owner.getByText('Timer update unconfirmed. Review the current timer before trying again.', { exact: true })).toBeVisible();
        await expect(owner.getByRole('button', { name: 'Start timer', exact: true })).toBeEnabled();
        expect(h.service.database.prepare('SELECT revision FROM board_timers WHERE board_id=?').get(h.boardId)).toBeUndefined();
      }
      expect(posts).toBe(1);
    } finally { await h.close(); }
  });
}
