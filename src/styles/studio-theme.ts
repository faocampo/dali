import { defineTheme } from '@astryxdesign/core/theme';
import { themes as installed, defaultThemeSlug } from '../astryx-themes';

// Lilac Haze
// Keep the CLI registry replaceable. Only the app chrome inherits these
// choices. The native editor owns its paper, swatches, and document fonts.
export { defaultThemeSlug };
export const themes = {
  [defaultThemeSlug]: defineTheme({
    name: 'dali-studio',
    extends: installed[defaultThemeSlug],
    tokens: {
      '--color-text-primary': ['#291e3b', '#fff9f1'],
      '--color-text-secondary': ['#615470', '#cec4df'],
      '--color-background-body': ['#f9f7fd', '#18132b'],
      '--color-background-muted': ['#f3eefb', '#332a42'],
      '--color-background-purple': ['#e6dcfb', '#b8a8ff'],
      '--color-background-green': ['#cbb4fa', '#cbb4fa'],
      '--color-background-pink': ['#f1cbea', '#f1cbea'],
      '--color-accent': ['#693bb8', '#b9afff'],
      '--color-text-accent': ['#50258d', '#e6dcfb'],
      '--color-accent-muted': ['#eee4ff', '#392f68'],
      '--color-border': ['#ddd3eb', '#504561'],
      '--color-border-control': ['#89799e', '#9688ad'],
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
