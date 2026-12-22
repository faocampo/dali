import { EditorIconButton, EditorToolbar, Tooltip } from '@blocksuite/affine-components/toolbar';
import { css } from 'lit';

let installed = false;
/** Native toolbars declare a separate app-theme palette on their own host. */
export function installFormattingTheme() {
  if (installed) return;
  installed = true;
  EditorIconButton.addInitializer(button => {
    // WebKit can retarget the synthesized click to a nearby selection handle.
    // Complete a single tap on the original button and leave drags alone.
    if (!(button instanceof EditorIconButton)) return;
    let listeners: AbortController | undefined;
    button.addController({
      hostConnected() {
        if (button.dataset.testid !== 'shape-properties') return;
        listeners = new AbortController();
        const {signal} = listeners;
        let tap: Touch | undefined;
        button.addEventListener('touchstart', event => {
          tap = event.touches.length === 1 ? event.touches[0] : undefined;
        }, {signal, passive:true});
        button.addEventListener('touchcancel', () => { tap = undefined; }, {signal});
        button.addEventListener('touchend', event => {
          const start = tap, end = event.changedTouches[0];
          tap = undefined;
          if (!start || !end || !event.cancelable || event.touches.length || start.identifier !== end.identifier ||
              Math.hypot(end.clientX - start.clientX, end.clientY - start.clientY) > 8) return;
          event.preventDefault();
          button.click();
        }, {signal, passive:false});
      },
      hostDisconnected() { listeners?.abort(); },
    });
  });
  Tooltip.addInitializer(tip => {
    if (!(tip instanceof Tooltip)) return;
    tip.addController({ hostConnected() {
      const owner = (tip.getRootNode() as ShadowRoot).host;
      if (owner?.getAttribute('data-testid') !== 'shape-properties') return;
      // The portal otherwise wraps to the remaining space at the right edge.
      // Repositioning it then changes its width and triggers another resize.
      tip.autoShift = true;
      tip.tooltipStyle = css`:host {
        width: max-content;
        visibility: var(--shape-properties-tip, visible);
      }`;
    } });
  });
  EditorToolbar.addInitializer(toolbar => {
    toolbar.addController({ hostConnected() {
      const colors = {
        '--affine-v2-icon-primary': '--dali-ink',
        '--affine-v2-layer-background-overlayPanel': '--dali-surface',
        '--affine-v2-layer-insideBorder-border': '--dali-line',
        '--affine-border-color': '--dali-line',
        '--affine-divider-color': '--dali-line',
        '--affine-v2-icon-secondary': '--dali-muted',
        '--affine-icon-color': '--dali-ink',
        '--affine-icon-secondary': '--dali-muted',
        '--affine-text-primary-color': '--dali-ink',
        '--affine-hover-color': '--dali-hover-overlay',
      };
      toolbar.style.borderRadius = 'var(--dali-radius-panel)';
      toolbar.style.fontFamily = 'var(--dali-font)';
      if (!toolbar.hasAttribute('data-without-bg')) {
        // Tighten the gaps on phones without clipping native submenus.
        toolbar.style.columnGap = 'clamp(0rem, (100dvw - 20rem) / 20, var(--spacing-2))';
        toolbar.style.boxShadow = 'var(--canvas-shadow)';
        toolbar.style.borderColor = 'transparent';
      }
      for (const [native, token] of Object.entries(colors)) toolbar.style.setProperty(native, `var(${token})`);
    } });
  });
}
