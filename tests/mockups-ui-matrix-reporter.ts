import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { relative } from 'node:path';
import type { FullConfig, FullResult, Reporter, Suite, TestCase, TestResult, TestStep } from '@playwright/test/reporter';
import { MOCKUP_STEP_PREFIX, MOCKUPS_UI_MATRIX } from './mockups-ui-matrix';

const verifier: { sourceIdentity(): string } = await import(new URL('../scripts/verify-mockups-matrix.mjs', import.meta.url).href);
function assertions(step: TestStep): number { return (step.category === 'expect' && !step.error ? 1 : 0) + step.steps.reduce((sum, child) => sum + assertions(child), 0); }
export default class MockupsMatrixReporter implements Reporter {
  private run = randomUUID();
  private startedAt = new Date().toISOString();
  private source = '';
  private projects: string[] = [];
  private rows: Record<string, unknown>[] = [];
  private tests: Record<string, unknown>[] = [];
  onBegin(_config: FullConfig, suite: Suite) {
    this.source = verifier.sourceIdentity();
    this.projects = [...new Set(suite.allTests().map(test => test.parent.project()!.name))];
  }
  onTestEnd(test: TestCase, result: TestResult) {
    const project = test.parent.project()!.name;
    const identity = `${relative(process.cwd(), test.location.file)}:${test.location.line}:${test.title}`;
    const evidence = result.attachments.filter(item => ['native-zoom-limitation', 'browser-zoom-mechanism'].includes(item.name)).map(item => ({ name: item.name, text: item.body?.toString() ?? '', path: item.path ? relative(process.cwd(), item.path) : undefined }));
    this.tests.push({ project, test: identity, status: result.status, retry: result.retry, duration: result.duration, evidence, errors: result.errors.map(error => error.message) });
    const visit = (step: TestStep, nested = false) => {
      if (step.title.startsWith(MOCKUP_STEP_PREFIX)) {
        const data = JSON.parse(step.title.slice(MOCKUP_STEP_PREFIX.length));
        const annotation = test.annotations.some(item => item.type === 'mockup-row' && item.description === JSON.stringify(data));
        const limitation = evidence.find(item => item.name === 'native-zoom-limitation');
        const unavailable = limitation && ['E2-overflow', 'E3-overflow', 'E4-overflow', 'E5-overflow'].includes(data.id);
        const status = result.status !== 'passed' ? result.status : step.error ? 'failed' : unavailable ? 'uncheckable' : 'passed';
        this.rows.push({ ...data, project, test: identity, run: this.run, source: this.source, annotation, assertions: nested ? 0 : assertions(step), status, limitation: unavailable ? limitation.text : undefined, retry: result.retry });
        nested = true;
      }
      step.steps.forEach(child => visit(child, nested));
    };
    result.steps.forEach(step => visit(step));
  }
  onEnd(result: FullResult) {
    mkdirSync('test-results', { recursive: true });
    const coverage = this.projects.flatMap(project => MOCKUPS_UI_MATRIX.map(({ id, truth }) => {
      const rows = this.rows.filter(row => row.project === project && row.id === id);
      return { project, id, truth, status: rows.length === 0 ? 'unrun' : rows.length > 1 ? 'duplicate' : rows[0]!.status, limitation: rows[0]?.limitation };
    }));
    writeFileSync('test-results/mockups-ui-matrix.json', JSON.stringify({ version: 1, run: this.run, startedAt: this.startedAt, finishedAt: new Date().toISOString(), source: this.source, finalSource: verifier.sourceIdentity(), status: result.status, projects: this.projects, tests: this.tests, rows: this.rows, coverage }, null, 2));
  }
}
