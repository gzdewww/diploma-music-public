export const DARK_THEME_NAME = 'dark' as const;

export type ThemeName = typeof DARK_THEME_NAME;

export const darkThemeTokens: Record<`--${string}`, string> = {
  '--color-primary': '#7c3aed',
  '--color-primary-variant': '#9333ea',
  '--color-accent': '#22d3ee',
  '--color-bg': '#0b0714',
  '--color-surface': '#14102a',
  '--color-surface-soft': '#1d1540',
  '--color-text-primary': '#f5f3ff',
  '--color-text-secondary': '#c4b5fd',
  '--color-border': '#3b2f5e',
  '--color-success': '#22c55e',
  '--color-warning': '#f59e0b',
  '--color-error': '#f43f5e',
  '--color-focus-ring': '#22d3ee52',
  '--color-header-bg': '#14102aeb',
  '--color-mini-player-bg': '#100b22',
  '--color-mini-player-border': '#3b2f5e',
  '--color-brand': '#7c3aed',
  '--color-brand-strong': '#9333ea',
  '--color-brand-soft': '#281a4e',
  '--color-danger': '#f43f5e',
};

export const themeTokensByName: Record<ThemeName, Record<`--${string}`, string>> = {
  dark: darkThemeTokens,
};
