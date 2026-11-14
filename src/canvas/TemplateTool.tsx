import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './template-tool.css';

export function TemplateTool({ children }: { children: React.ReactNode }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number }>();
  useEffect(() => {
    if (!position) return;
    panel.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    const outside = (event: PointerEvent) => {
      if (!panel.current?.contains(event.target as Node) && !trigger.current?.contains(event.target as Node)) setPosition(undefined);
    };
    const close = () => setPosition(undefined);
    document.addEventListener('pointerdown', outside);
    window.addEventListener('resize', close);
    document.addEventListener('fullscreenchange', close);
    return () => { document.removeEventListener('pointerdown', outside); window.removeEventListener('resize', close); document.removeEventListener('fullscreenchange', close); };
  }, [position]);
  return <>
    <button ref={trigger} type="button" className="board-control template-tool" aria-label="Templates" title="Templates" aria-haspopup="dialog" aria-expanded={!!position} onClick={() => {
      if (position) { setPosition(undefined); return; }
      const rect = trigger.current!.getBoundingClientRect();
      setPosition({ left: Math.max(8, Math.min(rect.right + 12, innerWidth - 240)), top: Math.max(8, Math.min(rect.top, innerHeight - 112)) });
    }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 3h8v8H3zM14 3h7v8h-7zM3 14h8v7H3zM14 14h7v7h-7z" stroke="currentColor" strokeWidth="1.6" /></svg></button>
    {position && createPortal(<div ref={panel} role="dialog" aria-label="Template tools" className="template-tool-menu" style={position} onKeyDown={event => {
      event.stopPropagation();
      if (event.key === 'Escape') { event.preventDefault(); setPosition(undefined); trigger.current?.focus(); }
    }} onClick={() => { setPosition(undefined); }} onClickCapture={() => { trigger.current?.focus(); }}>{children}</div>, document.fullscreenElement ?? document.body)}
  </>;
}
