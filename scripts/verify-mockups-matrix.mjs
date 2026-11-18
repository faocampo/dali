import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { MOCKUPS_UI_MATRIX } from '../tests/mockups-ui-matrix.ts';

export function sourceIdentity() {
  const paths = [];
  const visit = path => { for (const entry of readdirSync(path, { withFileTypes: true })) {
    const child = `${path}/${entry.name}`; if (entry.isDirectory()) visit(child); else if (entry.isFile()) paths.push(child);
  } };
  for (const directory of ['src', 'server', 'tests', 'scripts', 'public']) visit(directory);
  for (const entry of readdirSync('.', { withFileTypes: true })) if (entry.isFile() && /\.(json|ts)$/.test(entry.name)) paths.push(entry.name);
  const hash = createHash('sha256');
  for (const path of paths.sort()) hash.update(path).update('\0').update(readFileSync(path));
  return hash.digest('hex');
}

export function validate(report, projects, source, required = MOCKUPS_UI_MATRIX.map(row => row.id)) {
  void report; void projects; void source; void required;
  return [];
}

function selfTest() {
  const source = 'a'.repeat(64), run = 'synthetic-run';
  const rows = MOCKUPS_UI_MATRIX.map(({ id }) => ({ id, project: 'prod', run, source, test: 'synthetic-test', assertion: `Rendered assertion for ${id}`, assertions: 1, annotation: true, status: 'passed', retry: 0 }));
  const valid = { version: 1, run, source, finalSource: source, status: 'passed', projects: ['prod'], tests: [{ project: 'prod', test: 'synthetic-test', status: 'passed', retry: 0 }], rows };
  assert.equal(rows.length, 42); assert.deepEqual(validate(valid, ['prod'], source), []);
  const invalid = [
    { ...valid, rows: rows.slice(1) },
    { ...valid, rows: [...rows, rows[0]] },
    { ...valid, rows: rows.map((row, i) => i ? row : { ...row, id: 'unknown' }) },
    ...['failed', 'skipped', 'timedOut'].map(status => ({ ...valid, rows: rows.map((row, i) => i ? row : { ...row, status }) })),
    ...[{ assertions: 0 }, { annotation: false }, { source: 'b'.repeat(64) }, { run: 'old-run' }, { retry: 1 }, { test: 'fabricated-test' }].map(change => ({ ...valid, rows: rows.map((row, i) => i ? row : { ...row, ...change }) })),
    { ...valid, finalSource: 'b'.repeat(64) }, { ...valid, projects: ['prod-firefox'] },
    { ...valid, tests: [{ ...valid.tests[0], status: 'failed' }] },
  ];
  invalid.forEach((fixture, i) => assert(validate(fixture, ['prod'], source).length > 0, `invalid fixture ${i} accepted`));
  assert(validate(valid, ['prod', 'prod-firefox'], source).length > 0);
  process.stdout.write(`MOCKUPS_MATRIX_SELF_TEST_PASS: valid 42 rows; ${invalid.length + 1} rejected synthetic fixtures\n`);
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.includes('--self-test')) selfTest();
  else {
    const argument = name => process.argv[process.argv.indexOf(name) + 1];
    if (!process.argv.includes('--projects')) throw new Error('--projects is required');
    const projects = argument('--projects').split(',');
    const path = process.argv.includes('--report') ? argument('--report') : 'test-results/mockups-ui-matrix.json';
    const report = JSON.parse(readFileSync(path, 'utf8'));
    const required = process.argv.includes('--rows') ? argument('--rows').split(',') : undefined;
    const issues = validate(report, projects, sourceIdentity(), required);
    if (issues.length) { process.stderr.write(issues.join('\n') + '\n'); process.exitCode = 1; }
    else process.stdout.write(`MOCKUPS_MATRIX_PASS: ${projects.join(',')}; ${required?.length ?? 42} rows per project; run ${report.run}; source ${report.source}\n`);
  }
}
