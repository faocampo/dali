import type { CommentScope, CommentDraft, CommentOperation, CommentReceipt } from './types';
// Initial contract scaffold: the RED test establishes the missing durable implementation.
export class CommentStorage {
  async writeDraft(_scope: CommentScope, _draft: CommentDraft): Promise<void> {}
  async readDraft(_scope: CommentScope, _tab: string): Promise<CommentDraft | undefined> { return undefined; }
  async readDrafts(_scope: CommentScope): Promise<CommentDraft[]> { return []; }
  async writeSubmission(_operation: CommentOperation): Promise<void> {}
  async readSubmissions(_scope: CommentScope): Promise<CommentOperation[]> { return []; }
  async reconcileSubmission(_operation: CommentOperation, _receipt: CommentReceipt): Promise<void> {}
}
