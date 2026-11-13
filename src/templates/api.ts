import type { PendingStore, TemplatePending } from './pending';
import { pendingTemplateManagement } from './pending';
import type { TemplateEnvelope } from './types';
import type { TemplateCapture } from './capture';
import { getSessionState } from '../auth/session';
export function templateAccountAuthority(accountId: string) {
  const revision = getSessionState().revision;
  return () => {
    const session = getSessionState();
    if (session.phase !== 'authenticated' || session.revision !== revision || session.member?.accountId !== accountId || session.member.expiresAt <= Date.now())
      throw new Error('Template access changed. Reopen your templates.');
  };
}
export type TemplateCaptureDraft = {
  accountId: string; boardId: string; epoch: string; selection: readonly string[];
  name: string; capture?: TemplateCapture; url?: string; summary: string; acknowledged: boolean;
  replacement?: { id: string; name: string; revision: number };
};
export type TemplateDraftMemory = { current?: TemplateCaptureDraft };
export function clearTemplateDraft(memory: TemplateDraftMemory) {
  if (memory.current?.url) URL.revokeObjectURL(memory.current.url);
  memory.current = undefined;
}
export type TemplateSaved = { acknowledged: true; operationId: string; templateId: string; revision: number };
export class TemplatePendingConflict extends Error {
  readonly pending: TemplatePending;
  constructor(pending: TemplatePending) {
    super('Another tab owns this template action. Check its status before making another change.');
    this.pending = Object.freeze(structuredClone(pending));
  }
}
export type TemplateGalleryHandoff = { tab: 'mine'; templateId: string; revision: number };
export function validTemplateName(name: string) { const length = [...name.trim()].length; return length >= 1 && length <= 120; }
function canonical(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.entries(value).sort(([a],[b]) => a.localeCompare(b)).map(([key,item]) => JSON.stringify(key)+':'+canonical(item)).join(',') + '}';
  return JSON.stringify(value);
}
export async function prepareTemplateCreate(accountId: string, sourceBoardId: string, sourceRevision: number, epoch: string, name: string, envelope: TemplateEnvelope, replacement?: { targetId: string; expectedRevision: number }) {
  if (!validTemplateName(name)) throw new Error('Enter a template name from 1 to 120 characters.');
  const content = {version:envelope.version,serializer:envelope.serializer,objects:envelope.objects,assets:envelope.assets.map(asset => ({key:asset.key,mime:asset.mime,size:asset.bytes.length}))};
  // Native optional properties can exist as undefined. Hash the exact JSON wire
  // representation, which is also the server's immutable admission input.
  const intent = JSON.parse(JSON.stringify({operationId:crypto.randomUUID(),kind:replacement ? 'replace' : 'create',sourceBoardId,sourceRevision,epoch,...(replacement ?? {name:name.trim()}),envelope:content})) as {operationId:string;kind:'create'|'replace';sourceBoardId:string;sourceRevision:number;epoch:string;name?:string;envelope:typeof content};
  const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(intent)));
  const pending: TemplatePending = {version:1,accountId,operationId:intent.operationId,kind:intent.kind,sourceBoardId,sourceRevision,epoch,...replacement,digest:[...new Uint8Array(hash)].map(byte => byte.toString(16).padStart(2,'0')).join('')};
  return {pending,body:intent,assets:envelope.assets};
}
export async function prepareTemplateManagement(accountId: string, targetId: string, expectedRevision: number, epoch: string, kind: 'rename' | 'delete', name?: string) {
  if (kind === 'rename' && !validTemplateName(name ?? '')) throw new Error('Enter a template name from 1 to 120 characters.');
  const body = { operationId: crypto.randomUUID(), kind, targetId, expectedRevision, epoch, ...(kind === 'rename' ? { name: name!.trim() } : {}) };
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical(body)));
  const { name: _name, ...identity } = body;
  const pending: TemplatePending = { version: 1, accountId, ...identity, digest: [...new Uint8Array(hash)].map(byte => byte.toString(16).padStart(2, '0')).join('') };
  return { body, pending };
}
export class TemplateOperation {
  state: 'preparing' | 'submitting' | 'unknown' | 'acknowledged' | 'definitivelyRejected' = 'preparing';
  readonly pending: TemplatePending;
  result?: TemplateSaved;
  private started = false;
  private readonly assertCurrent: () => void;
  constructor(pending: TemplatePending, private store: PendingStore, private transport: typeof fetch = fetch, assertCurrent: () => void = () => {}, private lifecycle?: AbortSignal) {
    this.pending = Object.freeze(structuredClone(pending));
    const account = templateAccountAuthority(pending.accountId);
    this.assertCurrent = () => {lifecycle?.throwIfAborted();account();assertCurrent();};
  }
  private async request(path: string, init: RequestInit = {}) {
    this.assertCurrent(); const controller = new AbortController(); const timer = setTimeout(() => controller.abort(),15000);
    const abort = () => controller.abort(this.lifecycle?.reason);
    this.lifecycle?.addEventListener('abort', abort, { once: true });
    try {
      const response = await this.transport(path,{...init,signal:controller.signal,credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','X-Dali-Request':'1','X-Dali-Account':this.pending.accountId,'X-Dali-Recovery-Epoch':this.pending.epoch,...init.headers}});
      controller.signal.throwIfAborted(); this.assertCurrent(); if (!response.ok) throw new Error('This template action could not be confirmed. Check status before trying again.');
      const value: unknown = await response.json(); controller.signal.throwIfAborted(); this.assertCurrent(); return value;
    } finally { clearTimeout(timer); this.lifecycle?.removeEventListener('abort', abort); }
  }
  private async accept(raw: unknown) {
    this.assertCurrent();
    const outer = raw as {status?:string; result?:unknown};
    const result = (outer?.result ?? raw) as Partial<Omit<TemplateSaved,'acknowledged'>> & {acknowledged?:boolean;code?:string};
    if (result?.operationId === this.pending.operationId && result.acknowledged === true && typeof result.templateId === 'string' && result.templateId.length > 0 && Number.isSafeInteger(result.revision) && result.revision! > 0 &&
        (!this.pending.targetId || result.templateId === this.pending.targetId && result.revision === this.pending.expectedRevision! + 1)) {
      await this.store.resolve(this.pending); this.assertCurrent(); this.result = result as TemplateSaved; this.state = 'acknowledged'; return this.result;
    }
    if (result?.operationId === this.pending.operationId && (outer?.status === 'rejected' || outer?.status === 'expired') && result.acknowledged === false && ['TEMPLATE_NOT_APPLIED','TEMPLATE_STAGE_EXPIRED'].includes(result.code ?? '')) {
      await this.store.resolve(this.pending); this.assertCurrent(); this.state = 'definitivelyRejected'; return;
    }
    this.state = 'unknown';
  }
  async submit(body: unknown, assets: TemplateEnvelope['assets'] = []) {
    if (this.started || this.state !== 'preparing') throw new Error('Check the original template action before submitting again.');
    const wire = JSON.stringify(body); const pixels = structuredClone(assets);
    this.started = true;
    try {
      this.assertCurrent();
      if (!await this.store.claim(this.pending)) {
        const previous = ['rename','replace','delete'].includes(this.pending.kind)
          ? await pendingTemplateManagement(this.store,this.pending.accountId,this.pending.targetId!)
          : await this.store.read(this.pending.accountId,this.pending.kind,this.pending.sourceBoardId!);
        this.assertCurrent();
        if (previous) throw new TemplatePendingConflict(previous);
        throw new Error('The other template action finished. Review your template before trying again.');
      }
    }
    catch (error) { this.started = false; throw error; }
    this.state = 'submitting';
    try {
      if (pixels.length) {
        const stage = await this.request('/api/templates/stages',{method:'POST',body:wire}) as {status?:string;operationId?:string;digest?:string};
        if (stage.status !== 'staging') return await this.accept(stage);
        if (stage.operationId !== this.pending.operationId || stage.digest !== this.pending.digest) throw new Error('Template stage identity changed.');
        for (const asset of pixels) await this.request(`/api/templates/stages/${encodeURIComponent(this.pending.operationId)}/media/${encodeURIComponent(asset.key)}`,{method:'PUT',headers:{'Content-Type':asset.mime},body:new Blob([new Uint8Array(asset.bytes)],{type:asset.mime})});
        return await this.accept(await this.request(`/api/templates/stages/${encodeURIComponent(this.pending.operationId)}/commit`,{method:'POST',body:'{}'}));
      }
      return await this.accept(await this.request('/api/templates',{method:'POST',body:wire}));
    } catch (error) { this.state = 'unknown'; throw error; }
  }
  async check(fence = false) {
    this.assertCurrent();
    const {version: _version, accountId: _account, docId: _doc, ...identity} = this.pending;
    try {
      return await this.accept(await this.request(fence ? '/api/templates/reconcile' : `/api/templates/operations/${encodeURIComponent(this.pending.operationId)}?digest=${this.pending.digest}`,
        fence ? {method:'POST',body:JSON.stringify(identity)} : {}));
    } catch (error) { this.state = 'unknown'; throw error; }
  }
}
