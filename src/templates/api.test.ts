import { expect, it, vi } from 'vitest';
import { TemplateOperation } from './api';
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
  const send = vi.fn(async () => new Response(JSON.stringify({status:'unknown'})));
  const operation = new TemplateOperation(intent(),journal,send);
  await operation.check();
  expect(send).toHaveBeenCalledTimes(1); expect(send.mock.calls[0]?.length).toBeGreaterThan(0);
  expect(operation.state).toBe('unknown'); expect(await journal.read('actor','create','board')).toEqual(intent());
});
