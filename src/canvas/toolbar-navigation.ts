/** One tab stop per toolbar, including asynchronously mounted tool triggers. */
export function installToolbarNavigation(root: HTMLElement) {
  let current: HTMLButtonElement | undefined;
  const vertical = root.classList.contains('board-action-panel');
  const buttons = () => Array.from(root.querySelectorAll('button')).filter(button =>
    !button.closest('.rail-more,[role="menu"],[role="dialog"],dialog') && button.getClientRects().length);
  const sync = () => {
    const items = buttons();
    if (!current || !items.includes(current) || current.disabled) current = items.find(item => !item.disabled);
    for (const item of items) item.tabIndex = item === current ? 0 : -1;
  };
  const focus = (event: FocusEvent) => {
    if (event.target instanceof HTMLButtonElement && buttons().includes(event.target)) {
      current = event.target;
      sync();
    }
  };
  const move = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const keys = vertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
    if (![...keys, 'Home', 'End'].includes(event.key)) return;
    const items = buttons().filter(item => !item.disabled);
    const index = items.findIndex(item => item === event.target);
    if (index < 0) return;
    event.preventDefault();
    event.stopPropagation();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 :
      (index + (event.key === keys[0] ? -1 : 1) + items.length) % items.length;
    items[next]?.focus();
  };
  const observer = new MutationObserver(sync);
  observer.observe(root, {childList:true, subtree:true, attributeFilter:['disabled','hidden']});
  root.addEventListener('focusin', focus);
  root.addEventListener('keydown', move, true);
  sync();
  return () => {
    observer.disconnect();
    root.removeEventListener('focusin', focus);
    root.removeEventListener('keydown', move, true);
  };
}
