import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { MOCKUPS_UI_MATRIX } from '../tests/mockups-ui-matrix.ts';

export function sourceIdentity() {
  const paths = [];
  const visit = path => { for (const entry of readdirSync(path, { withFileTypes: true })) {
    const child = `${path}/${entry.name}`; if (entry.isDirectory()) visit(child); else if (entry.isFile()) paths.push(child);
  } };
  for (const directory of ['src', 'server', 'tests', 'scripts', 'public']) if (existsSync(directory)) visit(directory);
  for (const entry of readdirSync('.', { withFileTypes: true })) if (entry.isFile() && /\.(json|ts)$/.test(entry.name)) paths.push(entry.name);
  const hash = createHash('sha256');
  for (const path of paths.sort()) hash.update(path).update('\0').update(readFileSync(path));
  return hash.digest('hex');
}

function deferredNativeZoom(row, test) {
  const engine = { 'prod-firefox': 'firefox', 'prod-webkit': 'webkit' }[row.project];
  if (!engine || !['E2-overflow', 'E3-overflow', 'E4-overflow', 'E5-overflow'].includes(row.id) || row.status !== 'uncheckable') return false;
  const limitations = test?.evidence?.filter(item => item.name === 'native-zoom-limitation') ?? [];
  const mechanisms = test?.evidence?.filter(item => item.name === 'browser-zoom-mechanism') ?? [];
  if (limitations.length !== 1 || mechanisms.length !== 1 || row.limitation !== limitations[0].text) return false;
  const match = row.limitation?.match(/^(firefox|webkit): six native zoom shortcut attempts did not establish 200% page zoom; baseline=(\{.*\}), observed=(\{.*\})\. Narrow viewport assertions run; zoom rows remain uncheckable\.$/);
  try {
    if (!match || match[1] !== engine) return false;
    const baseline = JSON.parse(match[2]), observed = JSON.parse(match[3]), mechanism = JSON.parse(mechanisms[0].text);
    const measurement = value => value && Number.isFinite(value.width) && value.width > 0 && Number.isFinite(value.ratio) && value.ratio > 0;
    return measurement(baseline) && measurement(observed) && measurement(mechanism.observed) &&
      mechanism.engine === engine && mechanism.mechanism === 'Native zoom uncheckable' &&
      mechanism.baseline?.width === baseline.width && mechanism.baseline?.ratio === baseline.ratio &&
      mechanism.observed.cssZoom === '1' && mechanism.observed.visualScale === 1 &&
      !(Math.abs(observed.ratio / baseline.ratio - 2) < 0.01 && observed.width <= Math.ceil(baseline.width / 2));
  } catch { return false; }
}

export function validate(report, projects, source, required = MOCKUPS_UI_MATRIX.map(row => row.id), { allowDeferredNativeZoom = false } = {}) {
  const issues = [], known = MOCKUPS_UI_MATRIX.map(row => row.id);
  if (report.version !== 1 || !report.run || report.status !== 'passed') issues.push('Invalid or nonpassing run');
  if (report.source !== source || report.finalSource !== source) issues.push('Stale or changed source');
  if (new Set(projects).size !== projects.length || projects.some(p => !['prod', 'prod-firefox', 'prod-webkit'].includes(p))) issues.push('Invalid requested projects');
  if (JSON.stringify([...report.projects].sort()) !== JSON.stringify([...projects].sort())) issues.push('Project mismatch');
  if (required.some(id => !known.includes(id))) issues.push('Unknown required row');
  const keys = new Set(), assertions = new Set();
  for (const row of report.rows) {
    const key = `${row.project}:${row.id}`, assertionKey = `${row.project}:${row.test}:${row.assertion}`;
    if (!known.includes(row.id) || !projects.includes(row.project)) issues.push(`Unknown row/project ${key}`);
    if (keys.has(key)) issues.push(`Duplicate ${key}`); keys.add(key);
    if (assertions.has(assertionKey)) issues.push(`Reused assertion ${key}`); assertions.add(assertionKey);
    if (row.run !== report.run || row.source !== source) issues.push(`Mixed identity ${key}`);
    const boundTest = report.tests.find(test => test.project === row.project && test.test === row.test);
    const acceptedDeferral = allowDeferredNativeZoom === true && deferredNativeZoom(row, boundTest);
    if ((row.status !== 'passed' && !acceptedDeferral) || row.retry !== 0 || !row.annotation || !Number.isInteger(row.assertions) || row.assertions < 1 || row.assertion.trim().length < 12) issues.push(`Invalid runtime assertion ${key}`);
    if (!report.tests.some(test => test.project === row.project && test.test === row.test && test.status === 'passed' && test.retry === 0)) issues.push(`Unbound test ${key}`);
  }
  for (const test of report.tests) if (test.status !== 'passed' || test.retry !== 0) issues.push(`Nonpassing test ${test.test}`);
  for (const project of projects) for (const id of required) if (!keys.has(`${project}:${id}`)) issues.push(`Missing ${project}:${id}`);
  return issues;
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
    ...['failed', 'skipped', 'timedOut', 'uncheckable'].map(status => ({ ...valid, rows: rows.map((row, i) => i ? row : { ...row, status }) })),
    ...[{ assertions: 0 }, { annotation: false }, { source: 'b'.repeat(64) }, { run: 'old-run' }, { retry: 1 }, { test: 'fabricated-test' }].map(change => ({ ...valid, rows: rows.map((row, i) => i ? row : { ...row, ...change }) })),
    { ...valid, finalSource: 'b'.repeat(64) }, { ...valid, projects: ['prod-firefox'] },
    { ...valid, tests: [{ ...valid.tests[0], status: 'failed' }] },
  ];
  invalid.forEach((fixture, i) => assert(validate(fixture, ['prod'], source).length > 0, `invalid fixture ${i} accepted`));
  assert(validate(valid, ['prod', 'prod-firefox'], source).length > 0);
  let deferralChecks = 0;
  for (const engine of ['firefox', 'webkit']) {
    const project = `prod-${engine}`, baseline = { width: 1280, ratio: 1 }, observed = { width: 1280, ratio: 1 };
    const limitation = `${engine}: six native zoom shortcut attempts did not establish 200% page zoom; baseline=${JSON.stringify(baseline)}, observed=${JSON.stringify(observed)}. Narrow viewport assertions run; zoom rows remain uncheckable.`;
    const evidence = [{ name: 'native-zoom-limitation', text: limitation }, { name: 'browser-zoom-mechanism', text: JSON.stringify({ engine, mechanism: 'Native zoom uncheckable', baseline, observed: { ...observed, cssZoom: '1', visualScale: 1 } }) }];
    const deferred = { ...valid, projects: [project], tests: [{ ...valid.tests[0], project, evidence }], rows: rows.map(row => ({ ...row, project, ...(['E2-overflow', 'E3-overflow', 'E4-overflow', 'E5-overflow'].includes(row.id) ? { status: 'uncheckable', limitation } : {}) })) };
    const check = fixture => validate(fixture, fixture.projects, source, undefined, { allowDeferredNativeZoom: true });
    assert(validate(deferred, [project], source).length > 0, 'strict default accepted deferral');
    assert.deepEqual(check(deferred), []); deferralChecks += 2;
    const mutateRow = change => ({ ...deferred, rows: deferred.rows.map(row => row.id === 'E2-overflow' ? { ...row, ...change } : row) });
    const rejected = [
      ...['failed', 'skipped', 'timedOut'].map(status => mutateRow({ status })),
      ...[{ assertions: 0 }, { annotation: false }, { retry: 1 }, { limitation: 'All overflow checks deferred' }, { source: 'stale' }, { run: 'stale' }, { test: 'unbound' }].map(mutateRow),
      { ...deferred, rows: deferred.rows.filter(row => row.id !== 'E2-overflow') },
      { ...deferred, rows: [...deferred.rows, deferred.rows.find(row => row.id === 'E2-overflow')] },
      { ...deferred, rows: deferred.rows.map(row => row.id === 'E6-overflow' ? { ...row, status: 'uncheckable', limitation } : row) },
      { ...deferred, status: 'failed' },
      ...['failed', 'skipped'].map(status => ({ ...deferred, tests: [{ ...deferred.tests[0], status }] })),
      ...[[], [evidence[0]], [evidence[1]], [...evidence, evidence[0]], [evidence[0], { ...evidence[1], text: '{}' }]].map(evidence => ({ ...deferred, tests: [{ ...deferred.tests[0], evidence }] })),
      ...[{ engine: 'chromium' }, { mechanism: 'CSS zoom' }, { baseline: { width: 640, ratio: 1 } }, { observed: { ...observed, cssZoom: '2', visualScale: 1 } }].map(change => ({ ...deferred, tests: [{ ...deferred.tests[0], evidence: [evidence[0], { ...evidence[1], text: JSON.stringify({ ...JSON.parse(evidence[1].text), ...change }) }] }] })),
      { ...deferred, projects: ['prod'], tests: deferred.tests.map(test => ({ ...test, project: 'prod' })), rows: deferred.rows.map(row => ({ ...row, project: 'prod' })) },
    ];
    rejected.forEach((fixture, i) => assert(check(fixture).length > 0, `${engine} broad deferral ${i} accepted`));
    deferralChecks += rejected.length;
  }
  process.stdout.write(`MOCKUPS_MATRIX_SELF_TEST_PASS: valid 42 rows; ${invalid.length + 1} rejected synthetic fixtures\n`);
  process.stdout.write(`MOCKUPS_ZOOM_DEFERRAL_SELF_TEST_PASS: ${deferralChecks} narrow acceptance and rejection checks\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.includes('--self-test')) selfTest();
  else {
    const argument = name => process.argv[process.argv.indexOf(name) + 1];
    if (!process.argv.includes('--projects')) throw new Error('--projects is required');
    const projects = argument('--projects').split(',');
    const path = process.argv.includes('--report') ? argument('--report') : 'test-results/mockups-ui-matrix.json';
    const report = JSON.parse(readFileSync(path, 'utf8'));
    const required = process.argv.includes('--rows') ? argument('--rows').split(',') : undefined;
    const allowDeferredNativeZoom = process.argv.includes('--allow-deferred-native-zoom');
    const issues = validate(report, projects, sourceIdentity(), required, { allowDeferredNativeZoom });
    if (issues.length) { process.stderr.write(issues.join('\n') + '\n'); process.exitCode = 1; }
    else process.stdout.write(`MOCKUPS_MATRIX_PASS: ${projects.join(',')}; ${required?.length ?? 42} rows per project; run ${report.run}; source ${report.source}; deferred native zoom rows ${allowDeferredNativeZoom ? report.rows.filter(row => row.status === 'uncheckable').length : 0}\n`);
  }
}
