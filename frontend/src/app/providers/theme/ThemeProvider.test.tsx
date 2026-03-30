import { render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/app/providers/theme/ThemeProvider';

describe('ThemeProvider', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sets dark data-theme and applies CSS variables with style.setProperty', async () => {
    const setPropertySpy = vi.spyOn(document.documentElement.style, 'setProperty');

    render(
      <ThemeProvider>
        <div>theme target</div>
      </ThemeProvider>,
    );

    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    });

    expect(setPropertySpy).toHaveBeenCalled();
    expect(setPropertySpy).toHaveBeenCalledWith('--color-primary', '#c7a36a');
  });
});
