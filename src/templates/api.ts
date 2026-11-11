import type { PendingStore, TemplatePending } from './pending';
export class TemplateOperation {
  state: 'preparing' | 'submitting' | 'unknown' | 'acknowledged' | 'definitivelyRejected' = 'preparing';
  constructor(readonly pending: TemplatePending, private store: PendingStore, private transport: typeof fetch = fetch, private assertCurrent: () => void = () => {}) {}
  async submit(_body: unknown) { void this.store; void this.transport; void this.assertCurrent; return undefined; }
  async check(_fence = false) { return undefined; }
}
