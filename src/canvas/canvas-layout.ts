/** Visible space taken by the bottom controls, including the second row on narrow boards. */
export function bottomControlsInset(root: Element) {
  const { bottom } = root.getBoundingClientRect();
  let inset = 0;
  for (const controls of root.querySelectorAll('.canvas-viewport-controls, .canvas-insert-tools')) {
    if (controls.getClientRects().length) inset = Math.max(inset, bottom - controls.getBoundingClientRect().top);
  }
  return inset;
}
