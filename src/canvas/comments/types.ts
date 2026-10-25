export type CommentScope = { accountId: string; boardId: string; docId: string; entityId: string; generation: number };
export type CommentDraft = { text: string; version: number; tabId: string };
export type CommentAction = 'send' | 'edit' | 'delete' | 'resolve' | 'reopen';
export type CommentMessage = { id: string; threadId: string; sequence: number; body: string; version: number; deleted: boolean; author: { name: string } | null; trustedAuthorId?: string | null; createdAt: number; editedAt?: number };
export type CommentThread = { id: string; version: number; resolved: boolean | number; entityId?: string; messages?: CommentMessage[] };
export type CommentOperation = { scope: CommentScope; tabId: string; operationId: string; epoch: string; action: CommentAction; body: string; expectedVersion: number | null; messageId?: string; digest: string; draftVersion: number; draftTabId?: string };
export type CommentResult = { acknowledged?: boolean; rejected?: boolean; code?: string; operationId: string; threadId?: string; thread?: CommentThread; message?: CommentMessage; revision?: number };
export type CommentReceipt = { status: 'pending' | 'acknowledged' | 'rejected' | 'unknown'; result?: CommentResult };
export type CommentRecoveryThread = CommentThread & { entityId: string; anchorState: 'live' | 'hidden'; messages: CommentMessage[] };
export type CommentRecoveryDraft = CommentDraft & { scope: CommentScope; saved: boolean };
export type CommentRecoveryEnvelope = { schemaVersion: 1; source: { accountId: string; boardId: string; docId: string }; capturedRevision: number; coverage: 'complete' | 'partial' | 'unavailable'; threads: CommentRecoveryThread[]; anchorMap: Record<string, string>; privateDrafts: CommentRecoveryDraft[]; privateSubmissions: CommentOperation[] };
export function semanticPayload(operation: Omit<CommentOperation, 'digest'> | CommentOperation) {
  const { scope, operationId, tabId, epoch, action, body, expectedVersion, messageId } = operation;
  return { boardId: scope.boardId, entityId: scope.entityId, docId: scope.docId, operationId, tabId, epoch, action, body, expectedVersion, ...(messageId ? { messageId } : {}) };
}
export async function commentDigest(operation: Omit<CommentOperation, 'digest'> | CommentOperation) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(semanticPayload(operation))));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}
