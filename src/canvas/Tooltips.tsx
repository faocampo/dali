import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export function Tooltips() {
  const [tip, setTip] = useState<{ label: string; x: number; y: number; above: boolean } | null>(null);
  useEffect(() => {
    let current: HTMLElement | null = null;
    let title = '';
    const hide = () => { if (current && title && !current.hasAttribute('title')) current.title = title; current = null; title = ''; setTip(null); };
    const show = (event: Event) => {
      const button = (event.target as HTMLElement)?.closest<HTMLElement>('.canvas-tool-button,.board-control');
      if (button === current) return;
      hide();
      if (!button || button.closest('.template-tool-menu')) return;
      current = button; title = button.title;
      const bounds = button.getBoundingClientRect();
      const above = !!button.closest('.canvas-insert-tools');
      setTip({ label: title || button.getAttribute('aria-label') || '', above,
        x: above ? Math.max(68, Math.min(innerWidth - 68, bounds.left + bounds.width / 2)) : bounds.right + 10,
        y: above ? bounds.top - 12 : bounds.top + bounds.height / 2 });

      button.removeAttribute('title');
    };
    const leave = (event: Event) => { if (current && !current.contains((event as MouseEvent).relatedTarget as Node)) hide(); };
    document.addEventListener('pointerover', show);
    document.addEventListener('focusin', show);
    document.addEventListener('pointerout', leave);
    document.addEventListener('focusout', hide);
    document.addEventListener('pointerdown', hide);
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') hide(); };
    document.addEventListener('keydown', key);
    return () => { hide(); document.removeEventListener('pointerover', show); document.removeEventListener('focusin', show); document.removeEventListener('pointerout', leave); document.removeEventListener('focusout', hide); document.removeEventListener('pointerdown', hide); document.removeEventListener('keydown', key); };
  }, []);
  return tip && createPortal(<div role="tooltip" className="canvas-tooltip" style={{ left: tip.x, top: tip.y, transform: tip.above ? 'translate(-50%, -100%)' : undefined }}>{tip.label}</div>, document.fullscreenElement ?? document.body);
}
