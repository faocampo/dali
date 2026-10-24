import { expect, it, vi } from 'vitest';
import { CommentController, type CommentTransport } from './controller';
import { COMMENT_STORAGE_ERROR } from './storage';
import type { CommentDraft, CommentOperation, CommentReceipt } from './types';
const scope = { accountId: 'synthetic', boardId: 'board', docId: 'doc', entityId: 'entity', generation: 1 };
const message = { id: 'message', threadId: 'thread', sequence: 1, body: 'Original', version: 1, deleted: false, author: { name: 'Synthetic' }, createdAt: 1000 };
function setup() {
  let drafts: CommentDraft[] = []; let operations: CommentOperation[] = []; let allowed = true; let connected = true; let epoch = 'epoch';
  const storage = {
    writeDraft: vi.fn(async (_scope: unknown, draft: CommentDraft) => { drafts = [...drafts.filter(d => d.tabId !== draft.tabId), structuredClone(draft)]; }),
    readDraft: vi.fn(async () => drafts[0]), readDrafts: vi.fn(async () => structuredClone(drafts)),
    writeSubmission: vi.fn(async (op: CommentOperation) => { operations.push(structuredClone(op)); }), readSubmissions: vi.fn(async () => structuredClone(operations)),
    reconcileSubmission: vi.fn(async (op: CommentOperation, receipt: CommentReceipt) => { if (['acknowledged', 'rejected'].includes(receipt.status)) operations = operations.filter(value => value.operationId !== op.operationId); }),
  };
  const transport: CommentTransport = { history: vi.fn(async () => ({ messages: [], nextCursor: null })), submit: vi.fn(async (op: CommentOperation) => ({ status: 'acknowledged' as const, result: { acknowledged: true, operationId: op.operationId, message: { ...message, body: op.body } } })), check: vi.fn(async () => ({ status: 'unknown' as const })) };
  const options = { storage, transport, authority: () => allowed, connected: () => connected, epoch: () => epoch, transportTabId: () => 'transport-tab', tabId: 'draft-tab' };
  return { storage, transport, options, controller: new CommentController(options), setAllowed: (value: boolean) => { allowed = value; }, setConnected: (value: boolean) => { connected = value; }, setEpoch: (value: string) => { epoch = value; } };
}
it('@07-03-03 only acknowledged immutable submission produces sent and preserves newer typing', async () => {
  const f = setup(); await f.controller.selectEntity(scope); await f.controller.setDraft('Original');
  f.transport.submit = vi.fn(async (op: CommentOperation) => { expect(f.storage.writeSubmission).toHaveBeenCalledWith(op); await f.controller.setDraft('Newer'); return { status: 'acknowledged' as const, result: { acknowledged: true, operationId: op.operationId, message } }; });
  await f.controller.send(); expect(f.transport.submit).toHaveBeenCalledTimes(1); expect(f.controller.getState()).toMatchObject({ draft: 'Newer', status: 'acknowledged' as const, notice: 'Comment sent', messages: [message] });
});
it('@07-03-03 storage failure retains memory text and issues zero mutation requests', async () => {
  const f = setup(); await f.controller.selectEntity(scope); await f.controller.setDraft('Keep me'); f.storage.writeSubmission.mockRejectedValue(new Error('quota'));
  await f.controller.send(); expect(f.transport.submit).not.toHaveBeenCalled(); expect(f.controller.getState()).toMatchObject({ draft: 'Keep me', error: COMMENT_STORAGE_ERROR });
});
it('@07-03-03 unknown survives reload and reconciles original identity without resubmission or epoch replacement', async () => {
  const f = setup(); await f.controller.selectEntity(scope); await f.controller.setDraft('Original'); f.transport.submit = vi.fn(async () => { throw new Error('lost response'); });
  await f.controller.send(); const original = f.controller.getState().pending; expect(original).toBeTruthy(); expect(f.controller.getState().status).toBe('unknown');
  f.controller.dispose(); f.setEpoch('new-epoch'); const reopened = new CommentController(f.options); await reopened.selectEntity({ ...scope, generation: 2 });
  expect(reopened.getState().pending).toEqual(original); expect(f.transport.submit).toHaveBeenCalledTimes(1);
  f.transport.check = vi.fn(async (op: CommentOperation) => ({ status: 'acknowledged' as const, result: { acknowledged: true, operationId: op.operationId, message } }));
  await reopened.checkOperation(); expect(f.transport.check).toHaveBeenCalledWith(original); expect(f.transport.submit).toHaveBeenCalledTimes(1); expect(reopened.getState().draft).toBe('');
});
it('@07-03-03 reconnect and selection changes never publish private drafts', async () => {
  const f = setup(); await f.controller.selectEntity(scope); await f.controller.setDraft('Private'); f.setConnected(false); await f.controller.send(); f.setConnected(true); f.controller.refreshAuthority();
  expect(f.controller.getState().notice).toContain('Draft ready'); expect(f.transport.submit).not.toHaveBeenCalled();
  await f.controller.selectEntity({ ...scope, entityId: 'other' }); expect(f.transport.submit).not.toHaveBeenCalled();
});
it('@07-03-03 authority loss hides protected content and fences late acknowledgment', async () => {
  const f = setup(); await f.controller.selectEntity(scope); await f.controller.setDraft('Private');
  f.transport.submit = vi.fn(async (op: CommentOperation) => { f.setAllowed(false); return { status: 'acknowledged' as const, result: { acknowledged: true, operationId: op.operationId, message } }; });
  await f.controller.send(); expect(f.controller.getState().draft).toBe(''); expect(f.controller.getState().messages).toEqual([]); expect(f.controller.getState().notice).toBeUndefined();
});
for (const action of ['send', 'edit', 'delete', 'resolve', 'reopen'] as const) it(`@07-03-03 ${action} shares unknown and terminal rejection lifecycle`, async () => {
  const f = setup(); await f.controller.selectEntity(scope); await f.controller.setDraft('Original'); f.transport.submit = vi.fn(async () => ({ status: 'unknown' as const }));
  await f.controller.send(action); expect(f.controller.getState().pending?.action).toBe(action);
  f.transport.check = vi.fn(async (op: CommentOperation) => ({ status: 'rejected' as const, result: { rejected: true, operationId: op.operationId, code: 'COMMENT_CANCELLED' } }));
  await f.controller.checkOperation(); expect(f.controller.getState()).toMatchObject({ draft: 'Original', status: 'rejected' as const }); expect(f.controller.getState().pending).toBeUndefined(); expect(f.transport.submit).toHaveBeenCalledTimes(1);
});

it('@07-03-03 typing during final receipt storage read cannot be cleared by older acknowledgment', async () => {
  const f = setup(); await f.controller.selectEntity(scope); await f.controller.setDraft('Original');
  f.storage.readSubmissions.mockImplementationOnce(async () => { await f.controller.setDraft('Typed during reconciliation'); return []; });
  await f.controller.send(); expect(f.controller.getState()).toMatchObject({ draft: 'Typed during reconciliation', status: 'acknowledged' });
});
