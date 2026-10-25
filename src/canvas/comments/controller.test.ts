import { BoardLiveSource } from '../account/live-source';
import { expect, it, vi } from 'vitest';
import * as recoveryController from './controller';
import { CommentController, type CommentTransport } from './controller';
import { COMMENT_STORAGE_ERROR } from './storage';
import type { CommentDraft, CommentOperation, CommentReceipt } from './types';
const scope = { accountId: 'synthetic', boardId: 'board', docId: 'doc', entityId: 'entity', generation: 1 };
const message = { id: 'message', threadId: 'thread', sequence: 1, body: 'Original', version: 1, deleted: false, author: { name: 'Synthetic' }, createdAt: 1000 };
it('@07-09-03 private restore requires verified same-account origin and current authorization without publishing', async () => {
 const restore = (recoveryController as unknown as { restoreCommentDrafts(input: { scope: typeof scope; packet: { accountId: string; boardId: string; docId: string; operationId: string; provenance: string }; storage: { restoreRecovery: (...args: unknown[]) => Promise<void> }; authorize: () => Promise<void>; current: () => boolean }): Promise<void> }).restoreCommentDrafts;
 expect(typeof restore).toBe('function');
 const f = setup(); await f.controller.selectEntity(scope); let current = true;
 const storage = { restoreRecovery: vi.fn(async () => {}) }; const authorize = vi.fn(async () => {});
 const packet = { accountId: scope.accountId, boardId: scope.boardId, docId: scope.docId, operationId: 'retained-import', provenance: 'local' };
 await restore({ scope, packet, storage, authorize, current: () => current }); expect(storage.restoreRecovery).toHaveBeenCalledOnce(); expect(authorize).toHaveBeenCalledOnce(); expect(f.transport.submit).not.toHaveBeenCalled();
 storage.restoreRecovery.mockClear(); authorize.mockClear();
 await expect(restore({ scope, packet: { ...packet, accountId: 'foreign' }, storage, authorize, current: () => current })).rejects.toThrow(); expect(storage.restoreRecovery).not.toHaveBeenCalled(); expect(authorize).not.toHaveBeenCalled();
 await expect(restore({ scope, packet: { ...packet, provenance: 'unverified' }, storage, authorize, current: () => current })).rejects.toThrow();
 authorize.mockImplementation(async () => { current = false; }); await expect(restore({ scope, packet, storage, authorize, current: () => current })).rejects.toThrow(); expect(storage.restoreRecovery).not.toHaveBeenCalled(); expect(f.transport.submit).not.toHaveBeenCalled();
 f.controller.dispose();
});
it('@07-05-02 partial page failure retains readable rows and exact retry copy', async () => {
 const f = setup(); f.transport.history = vi.fn(async () => ({ messages: [message], nextCursor: 'next' }));
 await f.controller.selectEntity(scope); await f.controller.setDraft('Still composing');
 f.transport.history = vi.fn(async () => { throw new Error('later page unavailable'); });
 await f.controller.loadMore();
 expect(f.controller.getState()).toMatchObject({ messages: [message], draft: 'Still composing', nextCursor: 'next', error: 'Some comments could not be loaded. Try again to load the rest.' });
});
it('@07-05-02 overlapping older pages merge by stable identity and newest version in chronological order', async () => {
 const f = setup(); const later = { ...message, id: 'later', sequence: 2 };
 f.transport.history = vi.fn(async () => ({ messages: [later], nextCursor: 'older' })); await f.controller.selectEntity(scope);
 f.transport.history = vi.fn(async () => ({ messages: [{ ...later, version: 2, body: 'Updated' }, message], nextCursor: null }));
 await f.controller.loadMore(); expect(f.controller.getState().messages).toEqual([message, { ...later, version: 2, body: 'Updated' }]);
});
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
it('@07-09-03 activation freezes one operation and requires matching live authority for explicit continuation', async () => {
 const f = setup(); await f.controller.selectEntity(scope); await f.controller.setDraft('Explicit frozen text'); f.setConnected(false);
 const operation = await f.controller.prepareActivationSend(); expect(operation).toBeDefined(); expect(f.transport.submit).not.toHaveBeenCalled();
 await f.controller.setDraft('Newer local text'); expect(await f.controller.prepareActivationSend()).toEqual(operation); expect(f.storage.writeSubmission).toHaveBeenCalledOnce();
 await f.controller.continueExplicitSend(operation!); expect(f.transport.submit).not.toHaveBeenCalled(); f.setConnected(true);
 await f.controller.continueExplicitSend(operation!); expect(f.transport.submit).not.toHaveBeenCalled(); f.options.transportTabId = () => operation!.tabId;
 f.setAllowed(false); await f.controller.continueExplicitSend(operation!); expect(f.transport.submit).not.toHaveBeenCalled(); expect(f.controller.getState().scope).toBeUndefined(); f.setAllowed(true); await f.controller.selectEntity(scope);
 await f.controller.continueExplicitSend(operation!); expect(f.transport.submit).toHaveBeenCalledExactlyOnceWith(operation); expect(f.controller.getState().draft).toBe('Newer local text');
 await f.controller.continueExplicitSend(operation!); expect(f.transport.submit).toHaveBeenCalledOnce(); f.controller.dispose();
});
it('@07-05-02 older readers retain anchor and one unseen batch through edits, tombstones and receipt reconciliation', async () => {
 const f = setup(); let rows = [message];
 f.transport.history = vi.fn(async () => ({ messages: rows, nextCursor: null })); await f.controller.selectEntity(scope);
 f.controller.setReading({ messageId: message.id, offset: -12, atEnd: false }); await f.controller.setDraft('Pending text');
 f.transport.submit = vi.fn(async () => ({ status: 'unknown' as const })); await f.controller.send(); const pending = f.controller.getState().pending!;
 await f.controller.setDraft('Continued composing');
 const reply = { ...message, id: 'reply', sequence: 2 }; rows = [{ ...message, version: 2, body: '', deleted: true }, reply];
 await f.controller.applySnapshot({ revision: 1 }); await f.controller.applySnapshot({ revision: 2 });
 expect(f.controller.getNewReplies()).toEqual(['reply']); expect(f.controller.getReading()).toEqual({ messageId: message.id, offset: -12, atEnd: false });
 expect(f.controller.getState()).toMatchObject({ draft: 'Continued composing', pending, messages: rows });
 f.transport.check = vi.fn(async () => ({ status: 'acknowledged' as const, result: { acknowledged: true, operationId: pending.operationId, message: reply } }));
 await f.controller.checkOperation(); expect(f.controller.getState().messages).toHaveLength(2); expect(f.controller.getState().draft).toBe('Continued composing');
 f.controller.revealNewReplies(); expect(f.controller.getNewReplies()).toEqual([]); expect(f.controller.getReading()).toEqual({ messageId: 'reply', offset: 0, atEnd: false });
 await f.controller.selectEntity({ ...scope, entityId: 'another' }); expect(f.controller.getReading().atEnd).toBe(true);
 await f.controller.selectEntity(scope); expect(f.controller.getReading().messageId).toBe('reply');
 f.controller.clearProtected(); expect(f.controller.getReading().messageId).toBeUndefined(); expect(f.controller.getNewReplies()).toEqual([]);
});
it('@07-05-02 bottom readers stay pinned without unseen badges and stale receipt versions cannot replace live edits', async () => {
 const f = setup(); f.transport.history = vi.fn(async () => ({ messages: [message], nextCursor: null })); await f.controller.selectEntity(scope);
 f.transport.history = vi.fn(async () => ({ messages: [message, { ...message, id: 'second', sequence: 2 }], nextCursor: null })); await f.controller.applySnapshot({ revision: 1 });
 expect(f.controller.getReading().atEnd).toBe(true); expect(f.controller.getNewReplies()).toEqual([]);
 f.transport.submit = vi.fn(async op => {
  f.transport.history = vi.fn(async () => ({ messages: [{ ...message, version: 3, body: 'Newer edit' }], nextCursor: null }));
  await f.controller.applySnapshot({ revision: 2 });
  return { status: 'acknowledged' as const, result: { acknowledged: true, operationId: op.operationId, message: { ...message, version: 2 } } };
 });
 await f.controller.send('edit', { body: 'Older edit', messageId: message.id, expectedVersion: 1 });
 expect(f.controller.getState().messages[0]).toMatchObject({ version: 3, body: 'Newer edit' });
});
it('@07-05-02 returning to a paged conversation restores the authorized page containing its anchor', async () => {
 const f = setup(); const second = { ...message, id: 'second-page', sequence: 2 };
 f.transport.history = vi.fn(async (_scope, cursor) => cursor ? { messages: [second], nextCursor: null } : { messages: [message], nextCursor: 'next' });
 await f.controller.selectEntity(scope); await f.controller.loadMore(); f.controller.setReading({ messageId: second.id, offset: -8, atEnd: false });
 await f.controller.selectEntity({ ...scope, entityId: 'other' }); await f.controller.selectEntity(scope);
 expect(f.controller.getState().messages).toEqual([message, second]); expect(f.controller.getReading()).toEqual({ messageId: second.id, offset: -8, atEnd: false });
});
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

it('@07-05-01 live cursor precedes native early return and stale or missing delivery requests resync', async () => {
 let polls = 0; const revisions: number[] = []; const native = vi.fn();
 const snapshots = [{ commentRevision: 1, commentThreads: [], commentReset: false }, { commentRevision: 0, commentThreads: [], commentReset: false }, {}];
 const fetcher = vi.fn<typeof fetch>(async (url, init) => {
  if (String(url).endsWith('/connect')) return Response.json({ connectionId: 'live', epoch: 'epoch', revision: 4, commentRevision: 0, commentThreads: [], commentReset: false });
  if (String(url).endsWith('/poll') && polls < snapshots.length) return Response.json({ epoch: 'epoch', revision: 4, ...snapshots[polls++] });
  if (String(url).endsWith('/disconnect')) return Response.json({ acknowledged: true });
  return new Promise((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('aborted')), { once: true }));
 });
 const live = new BoardLiveSource({ accountId: 'account', boardId: 'board', rootDocId: 'root', contentDocId: 'content', generation: 1, getRecoveryEpoch: () => 'epoch', fetch: fetcher });
 const stop = live.subscribeComments(() => { const snapshot = live.getCommentSnapshot(); if (snapshot) revisions.push(snapshot.revision); });
 try { await live.start(native, () => {}); await vi.waitFor(() => expect(revisions).toEqual([0,1,1,1])); expect(live.getCommentSnapshot()?.resync).toBe(true); expect(native).not.toHaveBeenCalled(); } finally { stop(); live.dispose(); }
});
it('@07-05-01 account generation replacement during response decode cannot deliver protected metadata', async () => {
 let current = true; let calls = 0; const changed = vi.fn();
 const fetcher = vi.fn<typeof fetch>(async url => {
  if (String(url).endsWith('/disconnect')) return Response.json({ acknowledged: true });
  const response = Response.json({ connectionId: 'live', epoch: 'epoch', revision: 1, commentRevision: calls++, commentThreads: [], commentReset: false });
  if (calls > 1) { const json = response.json.bind(response); response.json = async () => { current = false; return json(); }; }
  return response;
 });
 const live = new BoardLiveSource({ accountId: 'account', boardId: 'board', rootDocId: 'root', contentDocId: 'content', generation: 1, getRecoveryEpoch: () => 'epoch', isCurrent: () => current, fetch: fetcher });
 const stop = live.subscribeComments(changed);
 try { await live.start(() => {}, () => {}); await vi.waitFor(() => expect(current).toBe(false)); expect(changed).toHaveBeenCalledTimes(1); expect(live.getCommentSnapshot()?.revision).toBe(0); } finally { stop(); live.dispose(); }
});
