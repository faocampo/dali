import { setBackupHealthPolicy, unavailableBackupHealth } from "../storage/backup-scheduler.js";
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

const resultOf = (response:{json:()=>{result:{content:{text:string}[];isError?:boolean}}}) => {
  const {result}=response.json();
  expect(result.isError,result.content[0]!.text).toBeFalsy();
  return JSON.parse(result.content[0]!.text);
};
const canvas = async(token:string)=>resultOf(await call(token));
const batch=(revision:number, changes:object[])=>({revision,operationId:randomUUID(),changes});
const shape={kind:'shape',text:'First',bounds:[10,20,180,80],fill:'#eceaff'};
it('creates editable native flows and topic trees together, deduplicates and undoes', async()=>{
  const token=await tokenFor('editor');
  const initial=await canvas(token);
  const input=batch(initial.revision,[shape,{kind:'decision',bounds:[300,0,160,140],text:'Ready?'},
    {kind:'link',source:0,target:1,text:'Review'},{kind:'mindmap',text:'Plan',bounds:[0,240,180,70],topics:['Now','Later']}]);
  const applied=resultOf(await call(token,'edit_canvas',input));
  expect(resultOf(await call(token,'edit_canvas',input))).toEqual(applied);
  expect((await call(token,'edit_canvas',{...input,changes:[shape]})).json().result.isError).toBe(true);
  const after=await canvas(token);
  expect(after.objects).toHaveLength(7);
  expect(after.objects).toContainEqual(expect.objectContaining({type:'mindmap',members:expect.arrayContaining([expect.objectContaining({parent:expect.any(String)})])}));
  expect(after.objects).toContainEqual(expect.objectContaining({type:'connector',source:applied.ids[0],target:applied.ids[1]}));
  const agent=(await status('editor')).json().agents[0];
  expect(agent.undo.revision).toBe(after.revision);
  expect((await manage('undo',{id:agent.id,revision:after.revision},'editor')).statusCode).toBe(200);
  expect((await canvas(token)).objects).toEqual([]);
});
it('blocks reserved changes and writes to stale revisions, restores the previous label',async()=>{
  const token=await tokenFor();
  const first=resultOf(await call(token,'edit_canvas',batch((await canvas(token)).revision,[shape])));
  const id=first.ids[0];
  const connectionId=(await app.inject({method:'POST',url:'/api/boards/'+board.summary.id+'/live/connect',headers:headers('editor'),payload:{tabId:randomUUID()}})).json().connectionId;
  const reservation=await app.inject({method:'POST',url:'/api/boards/'+board.summary.id+'/live/reserve',headers:headers('editor'),payload:{connectionId,objectIds:[id]}});
  expect(reservation.json().token).toBeTruthy();
  const update=batch(first.revision,[{kind:'update',id,text:'Updated',fill:'#cafefe',bounds:[25,45,180,70]}]);
  expect((await call(token,'edit_canvas',update)).json().result.isError).toBe(true);
  expect((await canvas(token)).objects[0].text).toBe('First');
  now+=31000;
  const result=resultOf(await call(token,'edit_canvas',update));
  expect((await canvas(token)).objects[0].text).toBe('Updated');
  expect((await call(token,'edit_canvas',batch(first.revision,[shape]))).json().result.isError).toBe(true);
  const agent=(await status()).json().agents[0];
  expect((await manage('undo',{id:agent.id,revision:result.revision})).statusCode).toBe(200);
  expect((await canvas(token)).objects[0].text).toBe('First');
});
it('previews deletion of the exact shape and dependent connector, only the delegator can approve',async()=>{
  const token=await tokenFor('editor');
  const first=resultOf(await call(token,'edit_canvas',batch((await canvas(token)).revision,[shape,{...shape,bounds:[300,20,180,80]},{kind:'link',source:0,target:1}])));
  const operationId=randomUUID();
  const input={revision:first.revision,operationId,ids:[first.ids[0]]};
  expect(resultOf(await call(token,'request_deletion',input)).status).toBe('pending');
  const agent=(await status('editor')).json().agents[0];
  expect(agent.review.objects).toHaveLength(2);
  expect((await canvas(token)).objects).toHaveLength(3);
  expect((await manage('approve',{id:agent.id,operationId})).statusCode).toBe(403);
  expect((await manage('approve',{id:agent.id,operationId},'editor')).statusCode).toBe(200);
  expect((await canvas(token)).objects).toHaveLength(1);
  expect(resultOf(await call(token,'request_deletion',input)).status).toBe('approved');
  expect((await manage('approve',{id:agent.id,operationId},'editor')).statusCode).toBe(409);
});
it('rejects invalid batches atomically and refuses stale or revoked review',async()=>{
  const token=await tokenFor();
  const original=await canvas(token);
  for(const bad of [{kind:'delete'}, {...shape,bounds:[0,0,-1,2]}, {...shape, raw:{private:'x'}}, {kind:'link',source:0,target:2}]) {
    const response=(await call(token,'edit_canvas',batch(original.revision,[shape,bad]))).json();
    expect(response.error || response.result.isError).toBeTruthy();
  }
  expect(await canvas(token)).toEqual(original);
  const first=resultOf(await call(token,'edit_canvas',batch(original.revision,[shape])));
  const operationId=randomUUID();
  resultOf(await call(token,'request_deletion',{revision:first.revision,operationId,ids:first.ids}));
  const agent=(await status()).json().agents[0];
  const other=await tokenFor('editor');
  resultOf(await call(other,'edit_canvas',batch(first.revision,[shape])));
  expect((await manage('approve',{id:agent.id,operationId})).statusCode).toBe(409);
  expect((await canvas(token)).objects).toHaveLength(2);
  await manage('disable');
  expect((await call(token)).statusCode).toBe(401);
  expect((await call(other)).statusCode).toBe(401);
});
it('rechecks authority after a delayed request and honors the durability fence',async()=>{
  const token=await tokenFor('editor');
  const observer=await tokenFor();
  const initial=await canvas(token);
  const input=batch(initial.revision,[shape]);
  barrier=async()=>{ database.prepare("UPDATE board_grants SET role='viewer',revision=revision+1 WHERE member_id=?").run(actors.editor!.accountId); };
  expect((await call(token,'edit_canvas',input)).statusCode).toBe(401);
  barrier=async()=>{};
  expect(await canvas(observer)).toEqual(initial);
  setBackupHealthPolicy(database,unavailableBackupHealth);
  expect((await call(observer,'edit_canvas',input)).json().result.isError).toBe(true);
  expect(await canvas(observer)).toEqual(initial);
  database.prepare('DELETE FROM sessions WHERE member_id=?').run(actors.owner!.accountId);
  expect((await call(observer)).statusCode).toBe(401);
});
it('declines an exact review and treats decline as final on replay',async()=>{
  const token=await tokenFor();
  const initial=await canvas(token);
  const first=resultOf(await call(token,'edit_canvas',batch(initial.revision,[shape])));
  const input={operationId:randomUUID(),ids:first.ids,revision:first.revision};
  resultOf(await call(token,'request_deletion',input));
  const agent=(await status()).json().agents[0];
  expect((await manage('decline',{id:agent.id,operationId:input.operationId})).statusCode).toBe(200);
  expect(resultOf(await call(token,'request_deletion',input)).status).toBe('declined');
  expect((await canvas(token)).objects).toHaveLength(1);
});

it('limits the HTTP transport to tool requests and rejects invalid scope, version and origin',async()=>{
  const denied=await app.inject(authUrl({scope:'canvas.edit board.share'}));
  expect(denied.statusCode).toBe(400);
  const token=await tokenFor();
  expect((await app.inject('/api/mcp')).statusCode).toBe(405);
  expect((await rpc(token,'tools/list',{}, {'mcp-protocol-version':'invalid'})).statusCode).toBe(400);
  expect((await rpc(token,'resources/list',{})).json().error.code).toBe(-32601);
  expect((await call(token,'delete_board')).json().error.code).toBe(-32602);
  const notify=await app.inject({method:'POST',url:'/api/mcp',headers:{authorization:'Bearer '+token},
    payload:{jsonrpc:'2.0',method:'notifications/initialized'}});
  expect(notify.statusCode).toBe(202);
  const foreign=await app.inject({method:'POST',url:'/api/boards/'+board.summary.id+'/agents',
    headers:{...headers(),origin:'https://other.example.org'},payload:{action:'disable'}});
  expect(foreign.statusCode).toBe(403);
  expect((await call(token)).statusCode).toBe(200);
});

it('invalidates an outstanding consent code on disable and fences code and ticket timeouts',async()=>{
  const first=await codeFor();
  await manage('disable');
  await manage('enable');
  expect((await exchange(first)).statusCode).toBe(400);
  const second=await codeFor();
  now+=60000;
  expect((await exchange(second)).statusCode).toBe(400);
  const pending=await begin();
  now+=300000;
  expect((await consent(pending,'owner')).statusCode).toBe(410);
});
