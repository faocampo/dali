// Literal document colors stay stable through export, reload and theme changes.
export const papers = {
  Yellow: '#ffefa4', Orange: '#ffd19c', Red: '#ffbfb6', Magenta: '#f2c4db',
  Purple: '#d9ccfa', Blue: '#c6defa', Green: '#c9e8cb', White: '#ffffff',
} as const;

export const fills = {
  Yellow: papers.Yellow, Peach: '#ffd6c4', Rose: papers.Magenta, Lilac: '#e6dcfc',
  Sky: '#d7e8fc', Mint: '#c4f3e5', Sage: papers.Green, Sand: '#f3e8cb',
  White: papers.White, Mist: '#eeedf3', Slate: '#c7ccdc', Sea: '#b1cdd0',
} as const;
