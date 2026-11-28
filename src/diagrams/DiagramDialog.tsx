import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

const surfaces: HTMLDialogElement[] = [];

/** Moving an open native dialog between fullscreen roots removes it from the top layer. */
export function DiagramDialog({ title, onClose, children, confirmation = false }: {
  title: string; onClose(): void; children: ReactNode; confirmation?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const lastFocused = useRef<HTMLElement | null>(null);
  const close = useRef(onClose); close.current = onClose;
  const [portal] = useState(() => document.createElement('div'));
  useLayoutEffect(() => {
    const dialog = ref.current!;
    surfaces.push(dialog);
    let fullscreenRoot = document.fullscreenElement;
    const mount = () => {
      const previousRoot = fullscreenRoot;
      fullscreenRoot = document.fullscreenElement;
      // Some engines reserve Escape in fullscreen and only deliver fullscreenchange.
      // Dismiss the top surface once; a lane confirmation leaves its palette available.
      if (previousRoot && !fullscreenRoot && surfaces.at(-1) === dialog) {
        close.current();
        return;
      }
      const focus = dialog.contains(document.activeElement) ? document.activeElement as HTMLElement : lastFocused.current;
      dialog.close();
      (document.fullscreenElement ?? document.body).append(portal);
      dialog.showModal();
      (focus ?? dialog.querySelector<HTMLElement>('[data-initial-focus]'))?.focus({ preventScroll: true });
    };
    mount();
    document.addEventListener('fullscreenchange', mount);
    return () => {
      document.removeEventListener('fullscreenchange', mount);
      surfaces.splice(surfaces.indexOf(dialog), 1);
      dialog.close(); portal.remove();
    };
  }, [portal]);
  return createPortal(<dialog ref={ref} aria-label={title} aria-modal="true"
    className={confirmation ? 'diagram-dialog diagram-confirm' : 'diagram-dialog'}
    onFocusCapture={event => { if (event.target instanceof HTMLElement) lastFocused.current = event.target; }}
    onCancel={event => { event.preventDefault(); event.stopPropagation(); onClose(); }}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.key === 'Escape') { event.preventDefault(); onClose(); }
      if (event.key === 'Tab') {
        const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]')]
          .filter(control => control.tabIndex >= 0 && control.getClientRects().length);
        const first = controls[0], last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    }} onKeyUp={event => event.stopPropagation()} onKeyPress={event => event.stopPropagation()}>
    <header className="diagram-heading"><h2>{title}</h2>
      <button type="button" className="diagram-close" aria-label={confirmation ? 'Close lane confirmation' : 'Close diagrams'} title="Close" onClick={onClose}>
        <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="m4 4 12 12M16 4 4 16"/></svg>
      </button>
    </header>
    {children}
  </dialog>, portal);
}
