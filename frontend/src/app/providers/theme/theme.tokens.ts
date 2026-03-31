export const DARK_THEME_NAME = 'dark' as const;

export type ThemeName = typeof DARK_THEME_NAME;

export const darkThemeTokens: Record<`--${string}`, string> = {
  '--font-ui': "'Manrope Variable', 'Manrope', 'Segoe UI', system-ui, -apple-system, sans-serif",
  '--font-display': "'Unbounded Variable', 'Unbounded', 'Segoe UI', system-ui, -apple-system, sans-serif",
  '--font-family-base': 'var(--font-ui)',

  '--background': '#090909',
  '--surface': '#121214',
  '--card': '#1a1b1f',
  '--primary-accent': '#c7a36a',
  '--soft-accent': '#e7d2ae',
  '--primary-text': '#f5f1ea',
  '--secondary-text': '#9a9186',
  '--border': '#2a2c31',
  '--success': '#40d6a3',
  '--danger': '#cc2f26',

  '--color-primary': '#c7a36a',
  '--color-primary-variant': '#e7d2ae',
  '--color-accent': '#c7a36a',
  '--color-bg': '#090909',
  '--color-bg-alt': '#0b0b0c',
  '--color-surface': '#121214',
  '--color-surface-soft': '#161719',
  '--color-surface-elevated': '#1a1b1f',
  '--color-text-primary': '#f5f1ea',
  '--color-text-secondary': '#9a9186',
  '--color-border': '#2a2c31',
  '--color-border-soft': '#3a3d45',
  '--color-success': '#40d6a3',
  '--color-warning': '#b18a56',
  '--color-error': '#cc2f26',
  '--color-danger': '#cc2f26',
  '--color-brand': '#c7a36a',
  '--color-brand-strong': '#e7d2ae',
  '--color-brand-soft': '#2b261d',

  '--focus-ring': '#c7a36a59',
  '--color-focus-ring': '#c7a36a59',
  '--overlay-backdrop': '#070707cc',
  '--color-overlay': '#070707cc',
  '--color-header-bg': '#101113f2',
  '--color-mini-player-bg': '#101113',
  '--color-mini-player-border': '#2a2c31',
  '--color-tooltip-bg': '#111214',
  '--color-tooltip-text': '#f5f1ea',
  '--color-nav-active': '#f5f1ea',
  '--color-player-rail': '#2b2d34',
  '--color-player-fill': '#c7a36a',
  '--color-player-thumb': '#e7d2ae',
};

export const themeTokensByName: Record<ThemeName, Record<`--${string}`, string>> = {
  dark: darkThemeTokens,
};
