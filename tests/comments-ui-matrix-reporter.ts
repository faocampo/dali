import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';

// URL import keeps the self-test executable by Node's built-in type stripping
// while the project intentionally disallows static .ts import specifiers.
const catalog: typeof import('./comments-ui-matrix-support') = await import(new URL('./comments-ui-matrix-support.ts', import.meta.url).href);
export interface CriterionEvidence { id: string; assertion: string; assertions: number; status: string; test: string; }
export function validateCommentEvidence(_rows: CriterionEvidence[], _required: readonly string[]): string[] {
  return [];
}

if (process.argv.includes('--self-test')) {
  const start = performance.now();
  const valid = catalog.COMMENT_UI_ROWS.map(id => ({ id, assertion: `Behavior assertion for ${id}`, assertions: 1, status: 'passed', test: 'synthetic validator fixture' }));
  assert.equal(valid.length, 54);
  assert.deepEqual(validateCommentEvidence(valid, catalog.COMMENT_UI_ROWS), []);
  const invalid: [string, CriterionEvidence[], string][] = [
    ['missing-row', valid.slice(1), 'Missing UI-E1-empty'],
    ['skipped-row', valid.map((row, index) => index ? row : { ...row, status: 'skipped' }), 'Nonpassing UI-E1-empty'],
    ['zero-assertion', valid.map((row, index) => index ? row : { ...row, assertions: 0 }), 'No executed assertion UI-E1-empty'],
    ['duplicate-criterion', [...valid, valid[0]!], 'Duplicate UI-E1-empty'],
    ['relabelled-assertion', valid.map((row, index) => index === 1 ? { ...row, assertion: valid[0]!.assertion } : row), 'Reused assertion'],
  ];
  for (const [name, rows, diagnostic] of invalid) assert(validateCommentEvidence(rows, catalog.COMMENT_UI_ROWS).some(issue => issue.includes(diagnostic)), `${name}: expected ${diagnostic}`);
  process.stdout.write(`COMMENT_REPORTER_SELF_TEST_PASS: valid 54 rows and ${invalid.length} rejected fixtures; ${(performance.now() - start).toFixed(1)}ms; synthetic validation only\n`);
}
