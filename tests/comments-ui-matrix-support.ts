/** Exact applicable UI categories from the approved Phase 7 contract. */
const categories = ['empty', 'loading', 'error', 'populated', 'partial', 'overflow', 'zero-one-many', 'long-text'];
export const COMMENT_UI_ROWS = Array.from({ length: 7 }, (_, index) =>
  categories.filter(category => index !== 0 || !['partial', 'zero-one-many'].includes(category))
    .map(category => `UI-E${index + 1}-${category}`)).flat();
export const COMMENT_DECISIONS = Array.from({ length: 12 }, (_, index) => `D-${String(index + 1).padStart(2, '0')}`);
export const COMMENT_EDGES = ['adjacency', 'empty', 'encoding', 'ordering', 'idempotency', 'concurrency'].map(value => `EDGE-${value}`);
export const COMMENT_CRITERIA = [...COMMENT_UI_ROWS, ...COMMENT_DECISIONS, ...COMMENT_EDGES];
export const COMMENT_STEP_PREFIX = 'comment-criterion:';

/** One criterion, one named behavioral assertion scope. Setup alone earns no evidence. */
export async function annotateCommentCriteria(id: string, assertion: string, verify: () => Promise<void>) {
  if (!COMMENT_CRITERIA.includes(id) || assertion.trim().length < 12) throw new Error(`Invalid comment criterion ${id}`);
  const { test } = await import('./fixtures');
  await test.step(`${COMMENT_STEP_PREFIX}${JSON.stringify({ id, assertion })}`, verify);
  test.info().annotations.push({ type: 'comment-criterion', description: `${id}: ${assertion}` });
}
