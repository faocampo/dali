const all = ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8'];
const categories: Record<string, string[]> = {
  empty: ['E2', 'E3', 'E4', 'E6', 'E7'],
  loading: all, error: all, overflow: all, 'long-text': all,
  populated: ['E2', 'E3', 'E4', 'E7'],
  partial: ['E2', 'E3', 'E4', 'E6', 'E7'],
  'zero-one-many': ['E2', 'E3', 'E4', 'E7'],
};
export const VOTING_UI_ROWS = Object.entries(categories).flatMap(([category, elements]) => elements.map(element => `UI-${element}-${category}`));
export const VOTING_PROJECTS = ['prod', 'prod-firefox', 'prod-webkit'];
export const VOTING_STEP_PREFIX = 'voting-criterion:';

/** The reporter verifies an executed expect step; metadata alone earns no coverage. */
export async function observeVotingState(id: string, assertion: string, verify: () => Promise<void>) {
  if (!VOTING_UI_ROWS.includes(id) || assertion.trim().length < 12) throw new Error(`Invalid voting criterion ${id}`);
  const { test } = await import('./fixtures');
  await test.step(`${VOTING_STEP_PREFIX}${JSON.stringify({ id, assertion })}`, verify);
}
