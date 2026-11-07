import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import type { FullConfig, FullResult, Reporter, Suite, TestCase, TestResult, TestStep } from '@playwright/test/reporter';
const { VOTING_UI_ROWS, VOTING_PROJECTS, VOTING_STEP_PREFIX }: typeof import('./voting-ui-matrix-support') = await import(new URL('./voting-ui-matrix-support.ts', import.meta.url).href);

type Evidence = { id: string; assertion: string; assertions: number; passed: boolean; test: string };
const countAssertions = (step: TestStep): number => (step.category === 'expect' && !step.error ? 1 : 0) + step.steps.reduce((sum, child) => sum + countAssertions(child), 0);
function fingerprint() {
  const paths = execFileSync('git', ['ls-files', '-z', 'src', 'server', 'tests', 'package.json', 'package-lock.json', 'playwright.config.ts'], { encoding: 'utf8' }).split('\0').filter(Boolean);
  const hash = createHash('sha256');
  for (const path of [...new Set([...paths, 'src/canvas/voting/VotingBadges.tsx', 'tests/voting-ui-matrix-support.ts', 'tests/voting-ui-matrix-reporter.ts'])].sort()) hash.update(path).update('\0').update(readFileSync(path));
  return hash.digest('hex');
}
export function validateVotingEvidence(rows: Evidence[]) {
  const issues: string[] = [], descriptions = new Map<string, string>();
  for (const row of rows) {
    const key = `${row.test}:${row.assertion}`;
    if (!VOTING_UI_ROWS.includes(row.id)) issues.push(`Unexpected ${row.id}`);
    if (descriptions.has(key) && descriptions.get(key) !== row.id) issues.push(`Reused assertion ${row.id}`);
    descriptions.set(key, row.id);
    if (!row.passed || !row.assertions) issues.push(`Unproved ${row.id}`);
  }
  for (const id of VOTING_UI_ROWS) if (!rows.some(row => row.id === id && row.passed && row.assertions > 0)) issues.push(`Missing ${id}`);
  return issues;
}

export default class VotingMatrixReporter implements Reporter {
  private issues: string[] = [];
  private rows = new Map<string, Evidence[]>();
  private revision = '';
  private source = '';
  private fullscreenExits: { project: string; outcome: string; passed: boolean }[] = [];
  onBegin(_config: FullConfig, suite: Suite) {
    this.revision = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    this.source = fingerprint();
    const selected = new Set(suite.allTests().map(test => test.parent.project()!.name));
    if (VOTING_UI_ROWS.length !== 50 || new Set(VOTING_UI_ROWS).size !== 50) this.issues.push('Invalid 50-state catalog');
    for (const project of VOTING_PROJECTS) if (!selected.has(project)) this.issues.push(`Missing project ${project}`);
    for (const project of selected) if (!VOTING_PROJECTS.includes(project)) this.issues.push(`Unexpected project ${project}`);
  }
  onError(error: { message?: string }) { this.issues.push(error.message ?? 'Unexpected runner error'); }
  onTestEnd(test: TestCase, result: TestResult) {
    const project = test.parent.project()!.name, rows = this.rows.get(project) ?? [];
    for (const annotation of test.annotations.filter(item => item.type === 'fullscreen-exit')) this.fullscreenExits.push({ project, outcome: annotation.description ?? '', passed: result.status === 'passed' && result.retry === 0 });
    if (result.status !== 'passed' || result.retry !== 0) this.issues.push(`${project}: ${test.title}: ${result.status}, retry ${result.retry}`);
    const visit = (step: TestStep, inside = false) => {
      const criterion = step.title.startsWith(VOTING_STEP_PREFIX);
      if (criterion) {
        try {
          if (inside) throw new Error('Nested criterion');
          const { id, assertion } = JSON.parse(step.title.slice(VOTING_STEP_PREFIX.length));
          if (!VOTING_UI_ROWS.includes(id) || typeof assertion !== 'string' || assertion.trim().length < 12) throw new Error('Invalid criterion metadata');
          rows.push({ id, assertion, assertions: countAssertions(step), passed: result.status === 'passed' && result.retry === 0 && !step.error, test: test.title });
        } catch { this.issues.push(`${project}: invalid criterion in ${test.title}`); }
      }
      for (const child of step.steps) visit(child, inside || criterion);
    };
    result.steps.forEach(step => visit(step)); this.rows.set(project, rows);
    process.stdout.write(`${project}: ${result.status}: ${test.title}\n`);
  }
  async onEnd(result: FullResult): Promise<{ status: 'failed' } | void> {
    for (const project of VOTING_PROJECTS) {
      for (const issue of validateVotingEvidence(this.rows.get(project) ?? [])) this.issues.push(`${project}: ${issue}`);
    }
    if (fingerprint() !== this.source) this.issues.push('Source changed during the matrix');
    const passed = result.status === 'passed' && !this.issues.length;
    mkdirSync('test-results', { recursive: true });
    writeFileSync('test-results/voting-ui-matrix.json', JSON.stringify({ status: passed ? 'passed' : 'failed', revision: this.revision, source: this.source, obligations: 150, projects: Object.fromEntries(this.rows), fullscreenExits: this.fullscreenExits, issues: this.issues }, null, 2) + '\n');
    if (!passed) { process.stderr.write(`VOTING_MATRIX_FAILED\n${this.issues.join('\n')}\n`); return { status: 'failed' }; }
    process.stdout.write('VOTING_MATRIX_PASSED: 150 observed state/project obligations\n');
  }
}

if (process.argv.includes('--self-test')) {
  assert.equal(VOTING_UI_ROWS.length, 50); assert.equal(new Set(VOTING_UI_ROWS).size, 50);
  const rows = VOTING_UI_ROWS.map(id => ({ id, assertion: `Synthetic validation ${id}`, assertions: 1, passed: true, test: 'reporter fixture' }));
  assert.deepEqual(validateVotingEvidence(rows), []);
  assert(validateVotingEvidence(rows.slice(1)).some(issue => issue.startsWith('Missing')));
  assert(validateVotingEvidence(rows.map((row, i) => i ? row : { ...row, passed: false })).some(issue => issue.startsWith('Unproved')));
  assert(validateVotingEvidence(rows.map((row, i) => i ? row : { ...row, assertions: 0 })).some(issue => issue.startsWith('Unproved')));
  assert(validateVotingEvidence(rows.map((row, i) => i === 1 ? { ...row, assertion: rows[0]!.assertion } : row)).some(issue => issue.startsWith('Reused')));
  process.stdout.write('VOTING_REPORTER_SELF_TEST_PASS: 50 expected rows; missing, failed, declaration-only and reused assertions rejected. Synthetic validator evidence only.\n');
}
