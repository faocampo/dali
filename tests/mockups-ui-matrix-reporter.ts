import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { relative } from 'node:path';
import type { FullConfig, FullResult, Reporter, Suite, TestCase, TestResult, TestStep } from '@playwright/test/reporter';
import { MOCKUP_STEP_PREFIX } from './mockups-ui-matrix';

const verifier: { sourceIdentity(): string } = await import(new URL('../scripts/verify-mockups-matrix.mjs', import.meta.url).href);
function assertions(step: TestStep): number { return (step.category === 'expect' && !step.error ? 1 : 0) + step.steps.reduce((sum, child) => sum + assertions(child), 0); }
export default class MockupsMatrixReporter implements Reporter {
  private run = randomUUID();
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
    this.tests.push({ project, test: identity, status: result.status, retry: result.retry, duration: result.duration });
    const visit = (step: TestStep, nested = false) => {
      if (step.title.startsWith(MOCKUP_STEP_PREFIX)) {
        const data = JSON.parse(step.title.slice(MOCKUP_STEP_PREFIX.length));
        const annotation = test.annotations.some(item => item.type === 'mockup-row' && item.description === JSON.stringify(data));
        this.rows.push({ ...data, project, test: identity, run: this.run, source: this.source, annotation, assertions: nested ? 0 : assertions(step), status: step.error ? 'failed' : result.status, retry: result.retry });
        nested = true;
      }
      step.steps.forEach(child => visit(child, nested));
    };
    result.steps.forEach(step => visit(step));
  }
  onEnd(result: FullResult) {
    mkdirSync('test-results', { recursive: true });
    writeFileSync('test-results/mockups-ui-matrix.json', JSON.stringify({ version: 1, run: this.run, source: this.source, finalSource: verifier.sourceIdentity(), status: result.status, projects: this.projects, tests: this.tests, rows: this.rows }, null, 2));
  }
}
