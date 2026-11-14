import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { setViewPreferences, useViewPreferences } from '../canvas/view-preferences';
import { getActiveAccessScope, subscribeAccessScope } from '../canvas/runtime';
import { getCommentMarkerPreference, setCommentMarkerPreference, subscribeCommentMarkerPreference } from '../canvas/comments/CommentMarkers';

const paths = {
  grid: 'M4 4h16v16H4ZM4 9h16M4 15h16M9 4v16M15 4v16',
  dimensions: 'M4 8V4h16v4M4 16v4h16v-4M4 12h16m-3-3 3 3-3 3M7 9l-3 3 3 3',
  distances: 'M4 4v16M20 4v16M7 12h10m-3-3 3 3-3 3M10 9l-3 3 3 3',
  back: 'm10 6-6 6 6 6M4 12h16',
  comments: 'M4 4h16v12H9l-5 4V4Z',
  fullscreen: 'M14 3h7v7M21 3l-7 7M10 21H3v-7M3 21l7-7',
  exitFullscreen: 'M3 8h5V3M21 8h-5V3M8 21v-5H3M16 21v-5h5',
};
function Icon({ name }: { name: keyof typeof paths }) {
  return <svg className="dali-menu-icon" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"><path d={paths[name]} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export function ViewMenu({ children, onFullscreen }: { children: React.ReactNode; onFullscreen?: () => void }) {
  const prefs = useViewPreferences();
  const [fullscreen, setFullscreen] = useState(!!document.fullscreenElement);
  const [fullscreenError, setFullscreenError] = useState('');
  useEffect(() => {
    const changed = () => { setFullscreen(!!document.fullscreenElement); setFullscreenError(''); };
    document.addEventListener('fullscreenchange', changed);
    return () => document.removeEventListener('fullscreenchange', changed);
  }, []);
  const toggleFullscreen = (button: HTMLButtonElement) => {
    setFullscreenError('');
    const root = button.closest('.djai-app')?.querySelector<HTMLElement>('[data-presentation-root]');
    if (!root) return;
    const change = document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen({ navigationUI: 'hide' });
    void change.then(() => onFullscreen?.()).catch(() => setFullscreenError('Full screen could not be changed. Try again or use your browser’s fullscreen control.'));
  };
  const scope = useSyncExternalStore(subscribeAccessScope, getActiveAccessScope);
  const markers = useSyncExternalStore(subscribeCommentMarkerPreference, () => getCommentMarkerPreference(scope?.accountId));
  const [gridOpen, setGridOpen] = useState(false);
  const gridButton = useRef<HTMLButtonElement>(null);
  const gridMenu = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (gridOpen) gridMenu.current?.querySelector<HTMLElement>('[role="menuitemradio"][aria-checked="true"]')?.focus();
    else gridButton.current?.focus();
  }, [gridOpen]);
  const back = () => setGridOpen(false);
  if (gridOpen) return <div ref={gridMenu} role="menu" aria-label="Grid" className="dali-grid-menu" onKeyDown={event => {
    if (event.key === 'Escape' || event.key === 'ArrowLeft') { event.preventDefault(); event.stopPropagation(); back(); }
  }}>
    <button role="menuitem" tabIndex={-1} onClick={back}><Icon name="back" /><span className="dali-menu-label">View</span></button>
    <div role="group" aria-label="Grid style">
    <div className="dali-menu-section-label">Grid style</div>
    {(['off', 'dots', 'lines'] as const).map(style => <button key={style} role="menuitemradio" aria-checked={prefs.grid === style} tabIndex={-1} onClick={() => setViewPreferences({ grid: style })}>
      <span className={`grid-preview grid-preview--${style}`} aria-hidden="true" /><span className="dali-menu-label">{style === 'off' ? 'Off' : style === 'dots' ? 'Dots' : 'Lines'}</span><span aria-hidden="true">{prefs.grid === style ? '✓' : ''}</span>
    </button>)}
    </div>
    <div role="separator" className="dali-menu-separator" />
    <div role="group" aria-label="Grid spacing">
    <div className="dali-menu-section-label">Grid spacing</div>
    {([20, 40, 80] as const).map(spacing => <button key={spacing} role="menuitemradio" aria-checked={prefs.spacing === spacing} tabIndex={-1} onClick={() => setViewPreferences({ spacing })}><Icon name="distances" /><span className="dali-menu-label">{spacing} px</span><span aria-hidden="true">{prefs.spacing === spacing ? '✓' : ''}</span></button>)}
    </div>
  </div>;
  return <>
    <button ref={gridButton} role="menuitem" tabIndex={-1} aria-haspopup="menu" aria-expanded={false} onClick={() => setGridOpen(true)} onKeyDown={event => {
      if (event.key === 'ArrowRight') { event.preventDefault(); event.stopPropagation(); setGridOpen(true); }
    }}><Icon name="grid" /><span className="dali-menu-label">Grid</span><span className="dali-menu-value" aria-hidden="true">{prefs.grid === 'off' ? 'Off' : prefs.grid === 'dots' ? 'Dots' : 'Lines'}</span><span aria-hidden="true">›</span></button>
    {(['dimensions', 'distances'] as const).map(key => <button key={key} role="menuitemcheckbox" aria-checked={prefs[key]} tabIndex={-1} onClick={() => setViewPreferences({ [key]: !prefs[key] })}>
      <Icon name={key} /><span className="dali-menu-label">{key === 'dimensions' ? 'Object dimensions' : 'Distances'}</span><span className="dali-menu-switch" aria-hidden="true" />
    </button>)}
    <div role="separator" className="dali-menu-separator" />
    <button role="menuitem" tabIndex={-1} disabled={!document.fullscreenEnabled && !fullscreen} onClick={event => toggleFullscreen(event.currentTarget)}><Icon name={fullscreen ? 'exitFullscreen' : 'fullscreen'} /><span className="dali-menu-label">{fullscreen ? 'Exit full screen' : 'Full screen'}</span></button>
    {fullscreenError && <p role="alert">{fullscreenError}</p>}
    {children}
    <button role="menuitemcheckbox" aria-checked={markers} disabled={!scope?.accountId} tabIndex={-1} onClick={() => { if (scope?.accountId) setCommentMarkerPreference(scope.accountId, !markers); }}><Icon name="comments" /><span className="dali-menu-label">Comment markers</span><span className="dali-menu-switch" aria-hidden="true" /></button>
  </>;
}
