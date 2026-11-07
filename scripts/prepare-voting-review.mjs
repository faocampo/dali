import { chromium, expect } from '@playwright/test';
import { randomBytes, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtempSync, openSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import * as Y from 'yjs';
import { buildApp } from '../.gsd/access-build/server/app.js';
import { openDatabase } from '../.gsd/access-build/server/storage/database.js';
import { readRecoveryEpoch } from '../.gsd/access-build/server/storage/recovery-state.js';
import { proxyApplicationAssets } from '../.gsd/access-build/server/testing/application-assets.js';
import { createOidcProvider } from '../.gsd/access-build/tests/oidc-provider.js';

// Local disposable fixture only. Build server and UI before starting this script.
const output = mkdtempSync(join(tmpdir(), 'dali-voting-review-'));
async function freePort() {
  const server = createServer();
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}
const assetPort = await freePort(), port = await freePort();
const assets = `http://127.0.0.1:${assetPort}`, origin = `http://127.0.0.1:${port}`;
const preview = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(assetPort), '--strictPort'], { stdio: ['ignore', openSync(join(output, 'assets.log'), 'a'), 'inherit'] });
const registration = { clientId: 'synthetic-native-review', clientSecret: randomBytes(32).toString('hex'), redirectUri: origin + '/auth/callback' };
const provider = await createOidcProvider({ clients: [registration] });
const database = openDatabase(':memory:');
const app = await buildApp({ storagePolicy: { kind: 'fixture' }, database, config: {
  DALI_ORIGIN: origin, DALI_DATABASE_PATH: ':memory:', DALI_SESSION_SECRET: randomBytes(32).toString('hex'), DALI_SESSION_TTL_MS: '86400000',
  DALI_OIDC_ISSUER: provider.issuer, DALI_OIDC_CLIENT_ID: registration.clientId, DALI_OIDC_CLIENT_SECRET: registration.clientSecret,
  DALI_OIDC_CALLBACK_URL: registration.redirectUri, DALI_INTERNAL_CLAIM: 'membership', DALI_INTERNAL_VALUES_JSON: '["internal"]', DALI_INTERNAL_EMAIL_DOMAINS_JSON: '["example.org"]',
} });
const closeProxy = proxyApplicationAssets(app, assets);
let seeder, native, closing = false;
async function close() {
  if (closing) return; closing = true;
  native?.kill('SIGTERM'); await seeder?.close(); closeProxy(); await app.close(); database.close(); await provider.close(); preview.kill('SIGTERM');
}
process.once('SIGINT', () => void close()); process.once('SIGTERM', () => void close());
try {
  await expect.poll(async () => { try { return (await fetch(assets)).status; } catch { return 0; } }, { timeout: 20000 }).toBe(200);
  await app.listen({ host: '127.0.0.1', port });
  seeder = await chromium.launch();
  const actors = {};
  for (const role of ['owner', 'editor', 'viewer']) {
    const context = await seeder.newContext({ baseURL: origin }), page = await context.newPage();
    await page.goto('/auth/start');
    await page.getByRole('link', { name: `Synthetic ${role[0].toUpperCase()}${role.slice(1)}`, exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Your boards', exact: true })).toBeVisible();
    const session = await (await context.request.get('/api/session')).json();
    actors[role] = { context, page, accountId: session.accountId, tabId: randomUUID() };
  }
  const headers = role => ({ Origin: origin, 'X-Dali-Request': '1', 'X-Dali-Account': actors[role].accountId, 'X-Dali-Recovery-Epoch': readRecoveryEpoch(database) });
  async function read(board, role) {
    const response = await actors[role].context.request.get(`/api/boards/${board.id}/voting`, { headers: headers(role) });
    expect(response.status()).toBe(200); return response.json();
  }
  async function action(board, role, name, cardIndex) {
    const view = await read(board, role);
    const input = { action: name, boardId: board.id, docId: board.docId, epoch: view.epoch, tabId: actors[role].tabId, operationId: randomUUID(), expectedRevision: view.revision };
    if (name === 'start') Object.assign(input, { cardIds: board.cards, participants: [{ accountId: actors.owner.accountId, allowance: 5 }, { accountId: actors.editor.accountId, allowance: 3 }] });
    else {
      input.sessionId = view.session.id;
      if (['join', 'add', 'remove'].includes(name)) input.privateRevision = view.invitation.revision;
      if (['add', 'remove'].includes(name)) Object.assign(input, { cardId: board.cards[cardIndex], generation: view.session.cards.find(card => card.id === board.cards[cardIndex]).generation });
    }
    const response = await actors[role].context.request.post(`/api/boards/${board.id}/voting/actions`, { headers: headers(role), data: input });
    expect(response.status()).toBe(200); expect((await response.json()).acknowledged).toBe(true);
  }
  async function create(title) {
    const response = await actors.owner.context.request.post('/api/boards', { headers: headers('owner'), data: { operationId: randomUUID(), title } });
    expect(response.status()).toBe(201); const descriptor = await response.json(), id = descriptor.summary.id;
    for (const role of ['editor', 'viewer']) database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(id, actors[role].accountId, role);
    const page = actors.owner.page;
    await page.goto(`/?board=${id}`); await expect(page.locator('affine-edgeless-root')).toBeVisible();
    const cards = await page.locator('affine-edgeless-root').evaluate(element => [0, 240, 480].map(x => element.gfx.surface.addElement({ type: 'shape', shapeType: 'rect', xywh: `[${x},0,180,120]`, shapeStyle: 'General', filled: true, fillColor: '#f5cf67', strokeColor: '#211830', strokeWidth: 2 })));
    await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
    await page.goto('/'); await expect(page.getByRole('heading', { name: 'Your boards', exact: true })).toBeVisible();
    const { content_doc_id: docId } = database.prepare('SELECT content_doc_id FROM boards WHERE id=?').get(id);
    const stored = database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(docId);
    const doc = new Y.Doc();
    try {
      Y.applyUpdate(doc, stored.update_bytes);
      const surface = [...doc.getMap('blocks').values()].find(block => block.get('sys:flavour') === 'affine:surface');
      const elements = surface.get('prop:elements').get('value');
      ['Synthetic research', 'Synthetic prototype', 'Synthetic delivery'].forEach((label, index) => elements.get(cards[index]).set('text', new Y.Text(label)));
      database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)), docId);
    } finally { doc.destroy(); }
    database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(id);
    return { id, docId, cards, title, url: `${origin}/?board=${id}` };
  }
  const active = await create('Voting review — invitation and private ballot');
  await action(active, 'owner', 'start'); await action(active, 'owner', 'join'); await action(active, 'owner', 'add', 0);
  const results = await create('Voting review — completed tied results');
  await action(results, 'owner', 'start');
  for (const role of ['owner', 'editor']) { await action(results, role, 'join'); await action(results, role, 'add', 0); await action(results, role, 'add', 1); }
  await action(results, 'owner', 'end');
  expect((await read(results, 'viewer')).session.results.map(row => [row.rank, row.total])).toEqual([[1, 2], [1, 2], [3, 0]]);
  const recovery = await create('Voting review — retry feedback');
  await action(recovery, 'owner', 'start'); await action(recovery, 'owner', 'join');
  for (const board of [results, recovery]) {
    await actors.owner.page.goto(board.url); await expect(actors.owner.page.locator('affine-edgeless-root')).toBeVisible();
    await actors.owner.page.getByRole('button', { name: 'Voting', exact: true }).click();
    if (board === results) await expect(actors.owner.page.getByText('Rank 1 · 2 votes', { exact: true })).toHaveCount(2);
    else await expect(actors.owner.page.getByText('5 of 5 votes remaining', { exact: true })).toBeVisible();
    await actors.owner.page.screenshot({ path: join(output, board === results ? 'prepared-results.png' : 'prepared-recovery-ballot.png') });
  }
  await seeder.close(); seeder = undefined;
  const manifest = { origin, output, boards: { active, results, recovery }, recoveryFixture: 'A separate Owner tab renders invalid voting-read responses while live refresh is held. After the error is visible, Retry loading restores real reads and releases live delivery.' };
  writeFileSync(join(output, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`Review manifest: ${join(output, 'manifest.json')}`);
  for (const [name, board] of Object.entries(manifest.boards)) console.log(`${name}: ${board.url}`);
  native = spawn(process.execPath, ['scripts/open-native-review.mjs'], { stdio: 'inherit', env: { ...process.env, DALI_REVIEW_URL: active.url, DALI_REVIEW_VOTING: '1', DALI_REVIEW_RECOVERY_BOARD: recovery.id, DALI_REVIEW_OUTPUT_DIR: output } });
  native.once('exit', code => { if (code) console.error(`Native windows closed with status ${code}; fixture service remains available for reopening.`); });
  console.log(`Synthetic service remains available until this process receives SIGINT. Reopen with DALI_REVIEW_URL=${active.url} node scripts/open-native-review.mjs`);
} catch (error) { await close(); throw error; }
