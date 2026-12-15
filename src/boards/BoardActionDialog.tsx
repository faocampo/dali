import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { BoardSummary, BoardDescriptor } from './BoardLibrary';
import { AccountBoardAction, BoardActionError, validateBoardTitle } from './operations';

export function BoardActionDialog({ board, kind, onClose, onComplete }: {
  board: BoardSummary; kind: 'rename' | 'duplicate' | 'delete'; onClose: () => void;
  onComplete: (result: BoardDescriptor & { deleted?: boolean; boardId?: string }) => void;
}) {
  const panel = useRef<HTMLDialogElement>(null); const initial = useRef<HTMLButtonElement>(null);
  const action = useRef<AccountBoardAction>(undefined); const submitting = useRef(false);
  const [draft, setDraft] = useState(kind === 'duplicate' ? board.title + ' (copy)' : board.title);
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [uncertain, setUncertain] = useState(false);
  useEffect(() => { const dialog = panel.current!; const previous = document.activeElement; dialog.showModal(); if (kind === 'delete') initial.current?.focus();
    return () => { dialog.close(); if (previous instanceof HTMLElement && previous.isConnected) previous.focus(); }; }, [kind]);
  const submit = async () => {
    if (submitting.current) return;
    submitting.current = true; setBusy(true); setError('');
    try {
      if (!action.current) { if (kind !== 'delete') validateBoardTitle(draft, board.title); action.current = new AccountBoardAction(board.accountId, board.id, kind); }
      if (uncertain) {
        const known = await action.current.check();
        if (known.status === 'completed') { onComplete(known.result!); return; }
        setUncertain(false); setError('No completed change was found. You can retry this request.'); return;
      }
      onComplete(await action.current.run(draft));
    } catch (cause) {
      const unknown = cause instanceof BoardActionError && cause.uncertain; setUncertain(unknown);
      if (!unknown) action.current = undefined;
      setError(cause instanceof Error ? cause.message : 'This change could not be saved. Try again.');
    } finally { submitting.current = false; setBusy(false); }
  };
  const heading = kind === 'delete' ? 'Delete board' : kind === 'rename' ? 'Rename board' : 'Duplicate board';
  const pending = busy || uncertain;
  const requestClose = () => { if (!pending && !submitting.current) onClose(); };
  return createPortal(<dialog ref={panel} className="board-action-dialog" aria-labelledby="board-action-heading" aria-describedby={uncertain ? 'board-action-pending' : undefined} onCancel={event => { event.preventDefault(); requestClose(); }}>
    <form onSubmit={event => { event.preventDefault(); void submit(); }}>
      <h2 id="board-action-heading">{heading}</h2><p>{board.title}</p>
      {kind === 'delete' ? <p>Delete “{board.title}”? This removes the board and its access grants for everyone. This cannot be undone.</p> : <label>Board name<input aria-label="Board name" aria-describedby={error ? 'board-action-error' : undefined} value={draft} disabled={busy || uncertain} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.nativeEvent.isComposing && event.key === 'Enter') event.preventDefault(); }} /></label>}
      {busy && <p role="status">{kind === 'rename' ? 'Saving name…' : kind === 'delete' ? 'Deleting board…' : 'Copying board…'}</p>}
      {error && <p id="board-action-error" role="alert">{error}</p>}
      {uncertain && <p id="board-action-pending" role="status">This change may already be saved. Choose Check again to confirm the result before closing this dialog.</p>}
      <div className="board-action-dialog__actions"><button ref={initial} type="button" disabled={pending} onClick={requestClose}>{kind === 'rename' ? 'Keep name' : 'Keep board'}</button>
        <button className={kind === 'delete' ? 'access-destructive' : 'djai-primary'} aria-describedby={error ? 'board-action-error' : undefined} type="submit" disabled={busy}>{uncertain ? 'Check again' : kind === 'rename' ? 'Save name' : heading}</button></div>
    </form>
  </dialog>, document.body);
}
