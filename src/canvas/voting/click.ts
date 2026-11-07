// BlockSuite 0.22.4's ClickController recognizes a second pointer-down within 500ms.
export const VOTING_CLICK_DELAY_MS = 510;

export function votingClick(start: { x: number; y: number; pointerId: number } | undefined, end: { clientX: number; clientY: number; pointerId: number; button: number }, editing: boolean) {
  return !!start && !editing && end.button === 0 && start.pointerId === end.pointerId && Math.hypot(end.clientX - start.x, end.clientY - start.y) <= 4;
}
