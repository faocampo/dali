import { beforeEach, expect, it, vi } from 'vitest';
const session = vi.hoisted(() => ({ phase: 'authenticated', revision: 1, member: { accountId: 'actor', expiresAt: Number.MAX_SAFE_INTEGER } }));
vi.mock('../auth/session', () => ({ getSessionState: () => session }));
beforeEach(() => { session.phase = 'authenticated'; session.revision = 1; session.member.accountId = 'actor'; });
import { prepareTemplateCreate, TemplateOperation } from './api';
import { createHash } from 'node:crypto';
import type { PendingStore, TemplatePending } from './pending';
const intent = (): TemplatePending => ({version:1, accountId:'actor', operationId:'original', kind:'create', epoch:'epoch', sourceBoardId:'board', sourceRevision:1, digest:'a'.repeat(64)});
function store(): PendingStore {
  let owner: TemplatePending | undefined;
  return { read: async () => owner, claim: async value => { if (owner) return false; owner = structuredClone(value); return true; }, resolve: async () => { owner = undefined; } };
}
it('@10-05 two tabs send exactly one original mutation', async () => {
  const journal = store(); const send = vi.fn(async () => { throw new Error('lost response'); });
  const first = new TemplateOperation(intent(),journal,send);
  const second = new TemplateOperation({...intent(),operationId:'other'},journal,send);
  await Promise.allSettled([first.submit({name:'Memory only'}),second.submit({name:'Other'})]);
  expect(send).toHaveBeenCalledTimes(1); expect(first.state).toBe('unknown');
});
it('@10-05 storage abort prevents transport', async () => {
  const journal = store(); journal.claim = async () => { throw new Error('storage abort'); };
  const send = vi.fn(); const operation = new TemplateOperation(intent(),journal,send);
  await expect(operation.submit({})).rejects.toThrow('storage abort'); expect(send).not.toHaveBeenCalled();
});
it('@10-05 status refresh preserves unknown journal without submitting', async () => {
  const journal = store(); await journal.claim(intent());
  const send = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({status:'unknown'})));
  const operation = new TemplateOperation(intent(),journal,send);
  await operation.check();
  expect(send).toHaveBeenCalledTimes(1); expect(send.mock.calls[0]?.[1]?.method).toBeUndefined();
  expect(operation.state).toBe('unknown'); expect(await journal.read('actor','create','board')).toEqual(intent());
});
it('@10-05 only an exact terminal receipt releases ownership', async () => {
  const journal = store(); await journal.claim(intent());
  const send = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({status:'committed',result:{acknowledged:true,operationId:'other',templateId:'saved',revision:1}})))
    .mockResolvedValueOnce(new Response(JSON.stringify({status:'committed',result:{acknowledged:true,operationId:'original',templateId:'saved',revision:1}})));
  const operation = new TemplateOperation(intent(),journal,send);
  await operation.check(); expect(operation.state).toBe('unknown'); expect(await journal.read('actor','create','board')).toBeDefined();
  await operation.check(); expect(operation.result?.templateId).toBe('saved'); expect(await journal.read('actor','create','board')).toBeUndefined();
});
it('@10-05 deliberate check sends only minimal exact identity and accepts durable rejection', async () => {
  const journal = store(); await journal.claim(intent());
  const send = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({status:'rejected',result:{acknowledged:false,operationId:'original',code:'TEMPLATE_NOT_APPLIED'}})));
  const operation = new TemplateOperation(intent(),journal,send); await operation.check(true);
  expect(send.mock.calls[0]?.[0]).toBe('/api/templates/reconcile');
  expect(JSON.parse(send.mock.calls[0]?.[1]?.body as string)).toEqual({operationId:'original',kind:'create',epoch:'epoch',sourceBoardId:'board',sourceRevision:1,digest:'a'.repeat(64)});
  expect(operation.state).toBe('definitivelyRejected'); expect(await journal.read('actor','create','board')).toBeUndefined();
});
it('@10-05 changed account rejects late result and retains original journal', async () => {
  const journal = store(); let active = true;
  const send = vi.fn(async () => { active = false; return new Response(JSON.stringify({acknowledged:true,operationId:'original',templateId:'saved',revision:1})); });
  const operation = new TemplateOperation(intent(),journal,send,() => { if (!active) throw new Error('account changed'); });
  await expect(operation.submit({})).rejects.toThrow('account changed'); expect(operation.result).toBeUndefined();
  expect(await journal.read('actor','create','board')).toBeDefined();
});
it('@10-05 uncertain submit never sends a second mutation', async () => {
  const journal = store(); const send = vi.fn(async () => {throw new Error('lost');}); const operation = new TemplateOperation(intent(),journal,send);
  await expect(operation.submit({})).rejects.toThrow('lost'); await expect(operation.submit({})).rejects.toThrow('original'); expect(send).toHaveBeenCalledTimes(1);
});
it('@10-05 native undefined properties are omitted from both wire body and receipt digest', async () => {
  const prepared=await prepareTemplateCreate('actor','board',1,'epoch','Captured shape',{version:1,serializer:'blocksuite-0.22.4',objects:[{id:'shape',kind:'shape',props:{xywh:'[0,0,100,100]',text:undefined}}],assets:[]});
  expect(Object.hasOwn(prepared.body.envelope.objects[0]!.props,'text')).toBe(false);
  const canonical=(value:unknown):string => Array.isArray(value) ? '['+value.map(canonical).join(',')+']' : value && typeof value==='object' ? '{'+Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([key,item])=>JSON.stringify(key)+':'+canonical(item)).join(',')+'}' : JSON.stringify(value);
  expect(prepared.pending.digest).toBe(createHash('sha256').update(canonical(JSON.parse(JSON.stringify(prepared.body)))).digest('hex'));
});
it('@10-09 direct operation rejects a late receipt after same-account session generation changes', async () => {
  const journal = store();
  const send = vi.fn(async () => {
    session.revision++;
    return new Response(JSON.stringify({ acknowledged:true, operationId:'original', templateId:'saved', revision:1 }));
  });
  const operation = new TemplateOperation(intent(), journal, send);
  await expect(operation.submit({})).rejects.toThrow('access changed');
  expect(operation.result).toBeUndefined();
  expect(await journal.read('actor','create','board')).toBeDefined();
});
it('@10-09 direct status refuses another account before reading protected outcomes', async () => {
  const journal = store(); await journal.claim(intent());
  const send = vi.fn(); const operation = new TemplateOperation(intent(), journal, send);
  session.member.accountId = 'other';
  await expect(operation.check()).rejects.toThrow('access changed');
  expect(send).not.toHaveBeenCalled();
  expect(await journal.read('actor','create','board')).toBeDefined();
});
it('@10-12 aborting an owned status read retains identity and rejects its late receipt', async () => {
  const journal = store(); await journal.claim(intent());
  const lifetime = new AbortController(); let release!: (response: Response) => void;
  let requestSignal: AbortSignal | undefined;
  const send = vi.fn((_url: RequestInfo | URL, init?: RequestInit) => {
    requestSignal = init?.signal as AbortSignal;
    return new Promise<Response>(resolve => { release = resolve; });
  });
  const operation = new TemplateOperation(intent(), journal, send, () => {}, lifetime.signal);
  const result = operation.check(); const rejected = expect(result).rejects.toThrow();
  lifetime.abort();
  release(new Response(JSON.stringify({ acknowledged:true, operationId:'original', templateId:'saved', revision:1 })));
  await rejected;
  expect(requestSignal?.aborted).toBe(true);
  expect(operation.state).toBe('unknown'); expect(operation.result).toBeUndefined();
  expect(await journal.read('actor','create','board')).toEqual(intent());
  expect(send).toHaveBeenCalledTimes(1); expect(send.mock.calls[0]?.[1]?.method).toBeUndefined();
});
it('@10-12 cancellation during status decoding cannot release ownership or accept success', async () => {
  const journal = store(); await journal.claim(intent());
  const lifetime = new AbortController(); let decode!: (value: unknown) => void, started!: () => void;
  const decoding = new Promise<void>(resolve => { started = resolve; });
  const response = new Response('{}'); response.json = () => { started(); return new Promise(resolve => { decode = resolve; }); };
  const send = vi.fn(async () => response);
  const operation = new TemplateOperation(intent(), journal, send, () => {}, lifetime.signal);
  const result = operation.check(); const rejected = expect(result).rejects.toThrow();
  await decoding; lifetime.abort();
  decode({ acknowledged:true, operationId:'original', templateId:'saved', revision:1 });
  await rejected;
  expect(operation.state).toBe('unknown'); expect(operation.result).toBeUndefined();
  expect(await journal.read('actor','create','board')).toEqual(intent());
});
it('@10-12 cancellation while claiming ownership preserves the original intent for a fresh status check', async () => {
  const journal = store(), claim = journal.claim;
  let release!: () => void, entered!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  const started = new Promise<void>(resolve => { entered = resolve; });
  journal.claim = async pending => { entered(); await held; return claim(pending); };
  const lifetime = new AbortController();
  const send = vi.fn(async () => new Response(JSON.stringify({ status:'unknown' })));
  const original = new TemplateOperation(intent(), journal, send, () => {}, lifetime.signal);
  const submitting = original.submit({}); const rejected = expect(submitting).rejects.toThrow();
  await started; expect(original.state).toBe('preparing'); lifetime.abort(); release(); await rejected;
  expect(send).not.toHaveBeenCalled(); expect(original.result).toBeUndefined();
  expect(await journal.read('actor','create','board')).toEqual(intent());
  const restored = new TemplateOperation(original.pending, journal, send, () => {}, new AbortController().signal);
  restored.state = 'unknown'; await restored.check();
  expect(send).toHaveBeenCalledTimes(1); expect(restored.state).toBe('unknown');
  expect(await journal.read('actor','create','board')).toEqual(intent());
});
