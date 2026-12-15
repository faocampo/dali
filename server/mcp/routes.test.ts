import { afterEach, beforeEach, expect, it } from 'vitest';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildApp } from '../app.js';
import { openDatabase, type AccountDatabase } from '../storage/database.js';
import { readRecoveryEpoch } from '../storage/recovery-state.js';
import { createOidcProvider, IDENTITY_COOKIE } from '../../tests/oidc-provider.js';
import type { FastifyInstance } from 'fastify';
import * as Y from 'yjs';

let directory: string, database: AccountDatabase, app: FastifyInstance;
let provider: Awaited<ReturnType<typeof createOidcProvider>>;
let config: Record<string, string>, now: number;
let board: { summary: { id: string }; recoveryEpoch: string; contentDocId: string };
let actors: Record<string, { cookie: string; accountId: string }>;
let barrier: () => Promise<void>;
const origin = 'http://127.0.0.1:5499';
const headers = (actor = 'owner') => ({ cookie: actors[actor]!.cookie, 'x-dali-account': actors[actor]!.accountId,
  'x-dali-request': '1', origin, 'x-dali-recovery-epoch': board?.recoveryEpoch ?? readRecoveryEpoch(database) });
const startApp = () => buildApp({ database, config, now: () => now, storagePolicy: { kind: 'fixture' }, beforeCommit: () => barrier() });
export async function signInActor(target: FastifyInstance, identity: string) {
  const cookieOf = (v: string | string[] | undefined) => (Array.isArray(v) ? v.at(-1) : v)!.split(';')[0]!;
  const start = await target.inject('/auth/start');
  const auth = await fetch(start.headers.location!, { redirect: 'manual', headers: { cookie: `${IDENTITY_COOKIE}=${identity}` } });
  const callback = new URL(auth.headers.get('location')!);
  const reply = await target.inject({ url: callback.pathname + callback.search, headers: { cookie: cookieOf(start.headers['set-cookie']) } });
  const cookie = cookieOf(reply.headers['set-cookie']);
  const session = await target.inject({ url: '/api/session', headers: { cookie } });
  expect(session.statusCode).toBe(200);
  return { cookie, accountId: session.json().accountId as string };
}
beforeEach(async () => {
  now = Date.now(); barrier = async () => {}; board = undefined!;
  directory = await mkdtemp(join(tmpdir(), 'dali-agent-'));
  const client = { clientId: 'synthetic-agent', clientSecret: randomBytes(32).toString('hex'), redirectUri: origin + '/auth/callback' };
  provider = await createOidcProvider({ port: 0, clients: [client] });
  database = openDatabase(join(directory, 'live.sqlite'));
  config = { DALI_MCP_CLIENTS_JSON: JSON.stringify([clientInfo]), DALI_ORIGIN: origin, DALI_DATABASE_PATH: database.name, DALI_SESSION_SECRET: randomBytes(32).toString('hex'), DALI_SESSION_TTL_MS: '86400000',
    DALI_OIDC_ISSUER: provider.issuer, DALI_OIDC_CLIENT_ID: client.clientId, DALI_OIDC_CLIENT_SECRET: client.clientSecret, DALI_OIDC_CALLBACK_URL: client.redirectUri,
    DALI_INTERNAL_CLAIM: 'membership', DALI_INTERNAL_VALUES_JSON: '["internal"]', DALI_INTERNAL_EMAIL_DOMAINS_JSON: '["example.org"]' };
  app = await startApp(); actors = {};
  for (const identity of ['owner', 'editor', 'viewer', 'nonMember']) actors[identity] = await signInActor(app,identity);
  const created = await app.inject({ method: 'POST', url: '/api/boards', headers: headers(), payload: { operationId: randomUUID(), title: 'Synthetic agent' } });
  expect(created.statusCode).toBe(201); board = created.json();
  for (const role of ['editor', 'viewer']) database.prepare('INSERT INTO board_grants(board_id,member_id,role) VALUES(?,?,?)').run(board.summary.id, actors[role]!.accountId, role);
});
afterEach(async () => { await app?.close(); if (database?.open) database.close(); await provider?.close(); if (directory) await rm(directory, { recursive: true, force: true }); });

const clientInfo = { id: 'studio', name: 'Sketch partner', redirect: 'https://agent.example.org/return' };
const resource = origin + '/api/mcp';
const verifier = 'v'.repeat(50);
const authUrl = (overrides = {}) => '/auth/mcp/authorize?' + new URLSearchParams({
  response_type: 'code', client_id: clientInfo.id, redirect_uri: clientInfo.redirect, resource,
  state: 'client-state', code_challenge_method: 'S256', code_challenge: createHash('sha256').update(verifier).digest('base64url'), ...overrides,
});
const manage = (action: string, fields = {}, actor = 'owner') => app.inject({ method: 'POST', url: '/api/boards/' + board.summary.id + '/agents',
  headers: headers(actor), payload: { action, ...fields } });
const status = (actor = 'owner') => app.inject({ url: '/api/boards/' + board.summary.id + '/agents', headers: headers(actor) });
const consent = (ticket: string, actor: string, approve = true) => app.inject({ method: 'POST', url: '/api/agents/consent/' + ticket,
  headers: headers(actor), payload: { boardId: board.summary.id, approve } });
const exchange = (code: string, changes = {}) => app.inject({ method:'POST', url:'/auth/mcp/token',
  headers: { 'content-type':'application/x-www-form-urlencoded' }, payload: new URLSearchParams({
    grant_type:'authorization_code', client_id:clientInfo.id, redirect_uri:clientInfo.redirect, resource, code, code_verifier:verifier, ...changes }).toString() });
async function begin() {
  const res = await app.inject(authUrl());
  expect(res.statusCode).toBe(302);
  return new URL(res.headers.location!, origin).searchParams.get('agent')!;
}
async function codeFor(actor = 'owner') {
  const connected = await app.inject({method:'POST', url:'/api/boards/' + board.summary.id + '/live/connect', headers:headers(), payload:{tabId:randomUUID(),activate:true}});
  expect(connected.statusCode).toBe(200);
  expect((await manage('enable')).statusCode).toBe(200);
  const ticket = await begin();
  const info = await app.inject({url:'/api/agents/consent/' + ticket,headers:headers(actor)});
  expect(info.json().boards).toEqual([{id:board.summary.id,title:'Synthetic agent'}]);
  const res = await consent(ticket, actor);
  expect(res.statusCode).toBe(200);
  const redirect = new URL(res.json().redirect);
  expect(redirect.searchParams.get('state')).toBe('client-state');
  expect((await consent(ticket,actor)).statusCode).toBe(410);
  return redirect.searchParams.get('code')!;
}
async function tokenFor(actor = 'owner') {
  const res = await exchange(await codeFor(actor));
  expect(res.statusCode).toBe(200);
  return res.json().access_token as string;
}
const rpc = (token: string, method: string, params: object, extra = {}) => app.inject({method:'POST',url:'/api/mcp',
  headers:{ authorization:'Bearer ' + token, accept:'application/json, text/event-stream', 'mcp-protocol-version':'2025-11-25', ...extra },
  payload:{jsonrpc:'2.0',id:1,method,params}});
const call = (token:string, name='read_canvas', args={}) => rpc(token,'tools/call',{name,arguments:args});
it('requires an active session, exact callback, owner opt-in and explicit consent', async () => {
  expect((await app.inject('/.well-known/oauth-protected-resource/api/mcp')).json().resource).toBe(resource);
  expect((await app.inject('/.well-known/oauth-authorization-server')).json().code_challenge_methods_supported).toEqual(['S256']);
  expect((await app.inject(authUrl({redirect_uri:'https://other.example.org/return'}))).statusCode).toBe(400);
  expect((await app.inject(authUrl({resource:origin}))).statusCode).toBe(400);
  expect((await app.inject(authUrl({code_challenge_method:'plain'}))).statusCode).toBe(400);
  expect((await manage('enable',{},'editor')).statusCode).toBe(403);
  expect((await consent(await begin(),'editor')).statusCode).toBe(403);
  expect((await consent(await begin(),'owner',false)).json().redirect).toContain('error=access_denied');
  expect((await call('invalid')).statusCode).toBe(401);
  const code = await codeFor();
  expect((await consent(await begin(),'viewer')).statusCode).toBe(403);
  expect((await exchange(code,{code_verifier:'x'.repeat(50)})).statusCode).toBe(400);
  expect((await exchange(await codeFor(),{resource:origin})).statusCode).toBe(400);
  const good = await codeFor();
  expect((await exchange(good)).statusCode).toBe(200);
  expect((await exchange(good)).statusCode).toBe(400);
});
it('negotiates MCP and returns only canvas data, then fences a demoted editor',async()=>{
  const token = await tokenFor('editor');
  expect((await rpc(token,'initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'test',version:'1'}})).json().result.protocolVersion).toBe('2025-11-25');
  expect((await rpc(token,'tools/list',{})).json().result.tools[0].name).toBe('read_canvas');
  expect((await rpc(token,'tools/list',{}, {origin:'https://other.example.org'})).statusCode).toBe(403);
  expect((await call(token,'read_canvas',{boardId:randomUUID()})).json().error.code).toBe(-32602);
  const bytes = database.prepare('SELECT update_bytes FROM board_documents WHERE doc_id=?').get(board.contentDocId) as {update_bytes:Buffer};
  const doc=new Y.Doc();
  Y.applyUpdate(doc,bytes.update_bytes);
  const surface=[...doc.getMap<Y.Map<unknown>>('blocks').values()].find(b=>b.get('sys:flavour')==='affine:surface')!;
  const items=(surface.get('prop:elements') as Y.Map<unknown>).get('value') as Y.Map<unknown>;
  items.set('box',new Y.Map<unknown>([['type','shape'],['text',new Y.Text('Read me')],['secret','HIDDEN'],['fillColor',{private:'HIDDEN'}]]));
  doc.getMap('meta').set('private','HIDDEN');
  database.prepare('UPDATE board_documents SET update_bytes=? WHERE doc_id=?').run(Buffer.from(Y.encodeStateAsUpdate(doc)), board.contentDocId);
  doc.destroy();
  const read = await call(token);
  expect(read.body).toContain('Read me');
  expect(read.body).not.toMatch(/HIDDEN|@example|memberId|accountId|boardId/);
  database.prepare("UPDATE board_grants SET role='viewer' WHERE member_id=?").run(actors.editor!.accountId);
  expect((await call(token)).statusCode).toBe(401);
});
it('lists authorized agents, rejects cross-account revocation and expires credentials',async()=>{
  const token=await tokenFor();
  const agent=(await status()).json().agents[0];
  expect(agent.name).toBe(clientInfo.name);
  expect((await manage('revoke',{id:agent.id},'editor')).statusCode).toBe(403);
  expect((await manage('revoke',{id:agent.id})).statusCode).toBe(200);
  expect((await call(token)).statusCode).toBe(401);
  const next=await tokenFor();
  now+=3600001;
  expect((await call(next)).statusCode).toBe(401);
});
