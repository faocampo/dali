import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { RecoveryOutcome } from './account/recovery';
import type { RecoveryDownloadState } from './save-status';
import { getActiveAccessScope, getRecoveryRuntime, subscribeAccessScope } from './runtime';
import { accessScopeCurrent } from './account/mutation-guard';
import { CommentStorage, type RecoveredCommentPacket } from './comments/storage';
import { restoreCommentDrafts, subscribeCommentRecovery } from './comments/controller';

/** Measured recovery scope and explicit private actions share the existing recovery surfaces. */
export function RecoveryCommentDetails() {
  const scope = useSyncExternalStore(subscribeAccessScope, getActiveAccessScope); const [version, setVersion] = useState(0);
  const [packets, setPackets] = useState<RecoveredCommentPacket[]>([]); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  useEffect(() => subscribeCommentRecovery(() => setVersion(value => value + 1)), []);
  const current = (write = false) => { const now = getActiveAccessScope(); return !!scope && !!now && now.accountId === scope.accountId && now.boardId === scope.boardId && now.generation === scope.generation && accessScopeCurrent(now, write); };
  useEffect(() => {
    let disposed = false; setPackets([]); setError(''); if (!scope || !current()) return;
    void new CommentStorage().readRecovery(scope.accountId, scope.boardId).then(rows => { if (!disposed && current()) setPackets(rows); }).catch(() => { if (!disposed && current()) setError('Private recovery information could not be read on this device. Keep the original copy.'); });
    return () => { disposed = true; };
  }, [scope?.accountId, scope?.boardId, scope?.generation, version]);
  if (!scope || !current()) return null;
  let captured; let docId: string;
  try { const recovery = getRecoveryRuntime(); captured = recovery.captureCommentsForRecovery(); docId = recovery.runtime.descriptor.contentDocId; } catch { return null; }
  const count = (value: number, singular: string, plural = `${singular}s`) => `${value} ${value === 1 ? singular : plural}`;
  const acknowledged = captured.threads.reduce((total, thread) => total + thread.messages.length, 0);
  const authorize = async (write: boolean, source?: RecoveredCommentPacket) => {
    if (!current(write)) throw new Error('Recovery access changed');
    const boardId = source?.envelope.source.boardId ?? scope.boardId;
    const response = await fetch(`/api/boards/${encodeURIComponent(boardId)}`, { cache: 'no-store', credentials: 'same-origin', headers: { 'X-Dali-Account': scope.accountId } });
    if (!response.ok) { if ((!source || [401, 409].includes(response.status)) && [401, 403, 404, 409].includes(response.status)) getRecoveryRuntime().runtime.rejectAccess?.(response.status); throw new Error('Recovery access could not be verified'); }
    if (!current(write)) throw new Error('Recovery access could not be verified'); const board = await response.json();
    if (!source && write && board.summary?.role === 'viewer') { getRecoveryRuntime().runtime.rejectAccess?.(403, 'viewer'); throw new Error('Recovery access changed'); }
    if (board.summary?.accountId !== scope.accountId || board.summary?.id !== boardId || !board.capabilities?.includes(source ? 'read' : write ? 'write' : 'read') || (source && board.contentDocId !== source.envelope.source.docId) || !current(write)) throw new Error('Recovery access changed');
  };
  const run = async (packet: RecoveredCommentPacket, action: 'restore' | 'check') => {
    if (busy) return; setBusy(true); setError(''); const storage = new CommentStorage();
    try {
      await authorize(action === 'restore'); if (packet.provenance === 'unverified' || packet.accountId !== scope.accountId || packet.envelope.source.accountId !== scope.accountId) throw new Error('Private recovery origin is unavailable');
      if (packet.provenance === 'source' || action === 'check') await authorize(false, packet);
      if (action === 'restore') await restoreCommentDrafts({ scope: { ...scope, docId, entityId: 'recovery' }, packet, storage, authorize: () => authorize(true), current: () => current(true) });
      else for (const operation of storage.unresolved(packet)) {
        const query = new URLSearchParams({ tabId: operation.tabId, epoch: operation.epoch, digest: operation.digest });
        const response = await fetch(`/api/boards/${encodeURIComponent(operation.scope.boardId)}/comments/operations/${encodeURIComponent(operation.operationId)}?${query}`, { credentials: 'same-origin', cache: 'no-store', headers: { 'X-Dali-Account': scope.accountId } });
        if (!response.ok || !current()) throw new Error('Source outcome is still unknown'); const receipt = await response.json();
        if (receipt.status === 'acknowledged' || receipt.status === 'rejected') { await storage.writeSubmission(operation); if (!current()) throw new Error('Recovery access changed'); await storage.reconcileSubmission(operation, receipt); await storage.markRecoveredReconciled(packet, operation); }
      }
      if (current()) setVersion(value => value + 1);
    } catch { if (current()) setError('Private recovery could not be completed. Your drafts and unresolved source submissions are still kept separately. Try again after access and storage are available.'); }
    finally { setBusy(false); }
  };
  return <section aria-label="Comment recovery scope">
    <details>
      <summary>Comments in the recovery copy</summary>
      <p>{captured.coverage === 'unavailable' ? 'Comment history is unavailable for this copy.' : captured.coverage === 'partial' ? 'This copy includes only part of the comment history.' : 'This copy includes the full captured comment history.'}</p>
      {acknowledged > 0 && <p>{count(acknowledged, 'saved comment')}</p>}
    </details>
    {captured.privateDrafts.length > 0 && <p>{count(captured.privateDrafts.length, 'local draft')} awaiting review.</p>}
    {captured.privateSubmissions.length > 0 && <p>{count(captured.privateSubmissions.length, 'unresolved submission')} awaiting confirmation.</p>}
    {packets.map(packet => <div key={packet.operationId}>
      <p>{count(packet.envelope.threads.reduce((total, thread) => total + thread.messages.length, 0), 'recovered acknowledged comment')}; {packet.envelope.coverage} history.</p>
      {packet.provenance === 'unverified' ? (packet.envelope.privateDrafts.length + packet.envelope.privateSubmissions.length > 0 && <><p>Private recovery information is unavailable for this account. Keep the original archive.</p><p>This browser has no matching local recovery record to verify the private content.</p></>) : <>
        <p>{count(packet.envelope.privateDrafts.length, 'recovered draft')}; {count(new CommentStorage().unresolved(packet).length, 'unresolved source submission')}. Drafts require explicit Send.</p>
        {packet.restored && <p>Drafts restored privately. Select the original object and choose its recovered draft.</p>}
        {!packet.restored && packet.envelope.privateDrafts.length > 0 && current(true) && <button type="button" disabled={busy} onClick={() => void run(packet, 'restore')}>Restore private drafts</button>}
        {new CommentStorage().unresolved(packet).length > 0 && <button type="button" disabled={busy} onClick={() => void run(packet, 'check')}>Check original submissions</button>}
      </>}
    </div>)}
    {busy && <p role="status">Checking private recovery…</p>}{error && <p role="alert">{error}</p>}
  </section>;
}

export { RecoveryVersionDialog as RecoveryVersionChoice } from './RecoveryVersionDialog';

export function RecoveryStateView({ state, retry, openRestored, download, downloadStatus, compact = false }: {
  state: RecoveryOutcome; retry?: () => void | Promise<unknown>; openRestored?: () => void; download?: () => Promise<unknown>; compact?: boolean;
  downloadStatus?: RecoveryDownloadState;
}) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [expanded, setExpanded] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  if (state === 'saved') return null;
  const title = state === 'storage-paused' ? 'Editing paused' : ['corrupt', 'epoch-mismatch'].includes(state) ? 'Recovery needs attention' : state === 'denied' ? 'Your access has changed' : state === 'pending' ? 'Changes waiting to save' : 'Recovering changes…';
  const message = state === 'storage-paused' ? 'This browser cannot preserve more changes. Keep this tab open. Download a recovery copy, allow storage for this site, then retry saving.' : state === 'epoch-mismatch' ? 'The server copy changed after a restore. Pending changes have been kept separately. Download a recovery copy before continuing with the restored board.' : state === 'corrupt' ? "These pending changes could not be opened safely. Keep this browser's data and contact your operator for recovery help." : state === 'denied' ? 'Your access has changed. Pending changes have not been applied. Contact the board owner to restore editing access.' : 'Changes are being kept for this account while saving is retried.';
  const run = async (action: () => void | Promise<unknown>) => { if (busy) return; setBusy(true); setError(''); try { await action(); } catch { setError('Changes still cannot be preserved or saved. Keep this tab open and download a recovery copy.'); } finally { setBusy(false); } };
  return <section className={compact ? 'board-recovery board-recovery--compact' : 'board-recovery'} aria-label="Board recovery" onKeyDown={event => {
    if (event.key === 'Escape' && compact && expanded) { event.preventDefault(); event.stopPropagation(); setExpanded(false); trigger.current?.focus(); }
  }}>
    {compact ? <button ref={trigger} className="djai-ghost" aria-expanded={expanded} aria-controls="board-recovery-details" onClick={() => setExpanded(value => !value)}>{title}</button> : <h1>{title}</h1>}
    <div id="board-recovery-details" hidden={compact && !expanded}>
      <p role="status">{message}</p>{error && <p role="alert">{error}</p>}
      <RecoveryCommentDetails />
      {downloadStatus && <p role={downloadStatus.phase === 'error' ? 'alert' : 'status'} style={{ overflowWrap: 'anywhere' }}>{downloadStatus.label}{downloadStatus.message && ` ${downloadStatus.message}`}</p>}
      <div className="board-recovery__actions">
        {retry && !['corrupt', 'epoch-mismatch', 'denied'].includes(state) && <button disabled={busy} onClick={() => { void run(retry); }}>{state === 'storage-paused' ? 'Retry saving' : 'Retry now'}</button>}
        {download && <button disabled={downloadStatus?.phase === 'preparing'} onClick={() => { void download().catch(() => undefined); }}>Download recovery copy</button>}
        {state === 'epoch-mismatch' && openRestored && <button disabled={busy} onClick={openRestored}>Open restored board</button>}
        {!compact && <a href="/">Back to your boards</a>}
      </div>
    </div>
  </section>;
}
