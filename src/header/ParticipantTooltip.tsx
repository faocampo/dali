import { useEffect, useId, useRef, type ReactNode } from 'react';

/** Keep avatar help inside the viewport, including narrow/fullscreen windows. */
export function ParticipantTooltip({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const id = useId();
  useEffect(() => {
    const tooltip = ref.current, trigger = tooltip?.parentElement;
    if (!tooltip || !trigger) return;
    trigger.setAttribute('aria-describedby', [trigger.getAttribute('aria-describedby'), id].filter(Boolean).join(' '));
    const place = () => {
      const rect = trigger.getBoundingClientRect();
      const width = tooltip.offsetWidth || Math.min(280, innerWidth - 32);
      const height = tooltip.offsetHeight || 36;
      tooltip.style.left = `${Math.max(16, Math.min(rect.right - width, innerWidth - width - 16))}px`;
      tooltip.style.top = `${Math.max(16, Math.min(rect.bottom + 8, innerHeight - height - 16))}px`;
    };
    place();
    trigger.addEventListener('mouseenter', place); trigger.addEventListener('focus', place);
    window.addEventListener('resize', place); window.addEventListener('scroll', place, true);
    return () => {
      const remaining = trigger.getAttribute('aria-describedby')?.split(' ').filter(value => value !== id).join(' ');
      if (remaining) trigger.setAttribute('aria-describedby', remaining); else trigger.removeAttribute('aria-describedby');
      trigger.removeEventListener('mouseenter', place); trigger.removeEventListener('focus', place);
      window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true);
    };
  }, [children, id]);
  return <span ref={ref} id={id} className="participant-tooltip" role="tooltip">{children}</span>;
}
