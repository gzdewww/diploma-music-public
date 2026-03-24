import { useEffect, type PropsWithChildren } from 'react';
import { DARK_THEME_NAME, type ThemeName, themeTokensByName } from '@/app/providers/theme/theme.tokens';

interface ThemeProviderProps extends PropsWithChildren {
  theme?: ThemeName;
}

export const ThemeProvider = ({ theme = DARK_THEME_NAME, children }: ThemeProviderProps) => {
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);

    const activeTokens = themeTokensByName[theme];
    Object.entries(activeTokens).forEach(([tokenName, tokenValue]) => {
      root.style.setProperty(tokenName, tokenValue);
    });
  }, [theme]);

  return <>{children}</>;
};
