export type TemplatePending = {
  version: 1; accountId: string; operationId: string;
  kind: 'create' | 'rename' | 'replace' | 'delete' | 'insert';
  epoch: string; digest: string; sourceBoardId?: string; sourceRevision?: number;
  targetId?: string; expectedRevision?: number; docId?: string;
};
export interface PendingStore {
  read(accountId: string, kind: TemplatePending['kind'], destination: string): Promise<TemplatePending | undefined>;
  claim(pending: TemplatePending): Promise<boolean>;
  resolve(pending: TemplatePending): Promise<void>;
}
export class TemplatePendingStore implements PendingStore {
  async read(): Promise<TemplatePending | undefined> { return undefined; }
  async claim(_pending: TemplatePending) { return false; }
  async resolve(_pending: TemplatePending) {}
}
