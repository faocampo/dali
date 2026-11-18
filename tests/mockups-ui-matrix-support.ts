import { test } from './fixtures';
import { MOCKUPS_UI_MATRIX, MOCKUP_STEP_PREFIX, type MockupUiId } from './mockups-ui-matrix';

/** An annotation is emitted only after its distinct rendered assertion completes. */
export async function mockupRow(id: MockupUiId, assertion: string, verify: () => Promise<void>) {
  if (!MOCKUPS_UI_MATRIX.some(row => row.id === id) || assertion.length < 12) throw new Error('Invalid mockup row');
  await test.step(`${MOCKUP_STEP_PREFIX}${JSON.stringify({ id, assertion })}`, verify);
  test.info().annotations.push({ type: 'mockup-row', description: JSON.stringify({ id, assertion }) });
}
