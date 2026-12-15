import { defineTheme } from '@astryxdesign/core/theme';
import { themes as installed, defaultThemeSlug } from '../astryx-themes';

// Keep the CLI registry replaceable. Only the app chrome inherits these
// choices. The native editor owns its paper, swatches, and document fonts.
export { defaultThemeSlug };
export const themes = {
  [defaultThemeSlug]: defineTheme({
    name: 'dali-studio',
    extends: installed[defaultThemeSlug],
    tokens: {
      '--color-text-primary': ['#231937', '#fff9f1'],
      '--color-text-secondary': ['#574e69', '#cec4df'],
      '--color-background-body': ['#faf8f3', '#18132b'],
      '--color-background-muted': ['#f4efff', '#332a42'],
      '--color-background-purple': ['#d4cbff', '#b8a8ff'],
      '--color-background-green': ['#d3f876', '#d3f876'],
      '--color-background-pink': ['#ffb5ce', '#ffb5ce'],
      '--color-accent': ['#5832d6', '#b9afff'],
      '--color-text-accent': ['#41249f', '#d4cbff'],
      '--color-accent-muted': ['#e8e2ff', '#392f68'],
      '--color-border': ['#d6cfe2', '#504561'],
      '--color-border-control': ['#847797', '#9688ad'],
      '--radius-element': '0.625rem',
      '--radius-container': '0.875rem',
      '--radius-full': '100rem',
      '--size-element-md': '2.75rem',
      '--spacing-1': '0.25rem',
      '--spacing-2': '0.5rem',
      '--spacing-3': '0.75rem',
      '--spacing-4': '1rem',
    },
    components: {
      button: {
        base: { borderRadius: 'var(--radius-element)', fontWeight: '600' },
        'variant:primary': {
          color: 'var(--color-background-surface)', backgroundColor: 'var(--color-accent)',
          borderColor: 'var(--color-accent)',
        },
        'variant:secondary': {
          color: 'var(--color-text-primary)', backgroundColor: 'var(--color-background-surface)',
          borderColor: 'var(--color-text-primary)',
        },
      },
    },
  }),
};
