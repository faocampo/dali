import type * as Y from 'yjs';
import { nativeReservationTargets } from '../../../server/boards/change-footprint';

/** Native note multi-click may focus its host before placing the text caret. */
export function retainsNativeNoteLease({ host, focused, writable, editing, selected, doc, allows }: {
  host: HTMLElement; focused: Element | null; writable: boolean; editing: boolean;
  selected: readonly { id: string }[]; doc: Y.Doc; allows(id: string): boolean;
}): boolean {
  const note = selected[0];
  if (!writable || focused !== host || !editing || selected.length !== 1 || !note || !('flavour' in note) || note.flavour !== 'affine:note') return false;
  const ids = nativeReservationTargets(doc, [note.id]);
  return !!ids && ids.every(allows);
}
