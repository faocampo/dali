import type { CommentScope, CommentOperation, CommentReceipt, CommentMessage, CommentDraft, CommentAction } from './types';
import type { CommentStorage } from './storage';
export type CommentHistory = { messages: CommentMessage[]; nextCursor: string | null; thread?: unknown; revision?: number };
export type CommentTransport = { history(scope: CommentScope, cursor?: string): Promise<CommentHistory>; submit(operation: CommentOperation): Promise<CommentReceipt>; check(operation: CommentOperation): Promise<CommentReceipt> };
export type CommentControllerOptions = { storage: CommentStorage; transport: CommentTransport; authority(scope: CommentScope, write?: boolean): boolean; connected(): boolean; epoch(): string; transportTabId(): string; tabId: string };
export type CommentState = { scope?: CommentScope; draft: string; draftVersion: number; saved: boolean; savedTabs: CommentDraft[]; loaded: boolean; loading: boolean; messages: CommentMessage[]; nextCursor: string | null; status: 'draft' | 'submitting' | 'acknowledged' | 'rejected' | 'unknown'; pending?: CommentOperation; error?: string; notice?: string };
export const emptyCommentState = (): CommentState => ({ draft: '', draftVersion: 0, saved: false, savedTabs: [], loaded: false, loading: false, messages: [], nextCursor: null, status: 'draft' });
export class CommentAccessError extends Error {}
// Loadable contract scaffold for behavioral RED evidence.
export class CommentController {
  private state = emptyCommentState();
  constructor(readonly options: CommentControllerOptions) {}
  getState = () => this.state;
  subscribe = (_listener: () => void) => () => {};
  async selectEntity(scope: CommentScope): Promise<void> { this.state = { ...emptyCommentState(), scope }; }
  async setDraft(text: string): Promise<void> { this.state = { ...this.state, draft: text, draftVersion: this.state.draftVersion + 1 }; }
  async send(_action: CommentAction = 'send', _payload?: Partial<Pick<CommentOperation, 'body' | 'expectedVersion' | 'messageId'>>): Promise<void> {}
  async checkOperation(): Promise<void> {}
  async loadMore(): Promise<void> {}
  refreshAuthority(): void {}
  dispose(): void {}
}
